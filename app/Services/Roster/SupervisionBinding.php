<?php

namespace App\Services\Roster;

use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Who supervises a guard, kept as ONE fact instead of four that drift apart.
 *
 * A supervisor or sergeant exists in two places: a guard record (position
 * supervisor / sergeant, the person on the payroll) and a user account (the
 * login that decides what they can see). HR promotion links them by a shared
 * `employee_id`; nothing resolved that link until now.
 *
 * A guard's supervision is stored twice, and both halves must agree:
 *   - `guards.reports_to_guard_id`  the leader guard (the chain incentives count)
 *   - `guards.supervisor_id`        the leader's user account (what scopes the
 *                                   guard into that supervisor's screens)
 * Every action that puts a guard under someone goes through here so it writes
 * both. Before this, each screen wrote one half and the other went stale.
 *
 * `client_site_id`-level `sergeant_id` is retired and deliberately ignored.
 */
final class SupervisionBinding
{
    /** The login account behind a guard record (shared employee_id). */
    public function accountFor(Guard $guard): ?User
    {
        $employeeId = trim((string) $guard->employee_id);

        return $employeeId === '' ? null : User::query()->where('employee_id', $employeeId)->first();
    }

    /** The guard record behind a login account. */
    public function guardFor(User $user): ?Guard
    {
        $employeeId = trim((string) $user->employee_id);

        return $employeeId === '' ? null : Guard::query()->where('employee_id', $employeeId)->first();
    }

    /**
     * Put guards under a leader guard: the chain, plus the leader's account if
     * they have one so the guards actually appear in the leader's screens.
     *
     * @param  list<int>  $guardIds
     */
    public function assignToLeader(Guard $leader, array $guardIds): int
    {
        $values = ['reports_to_guard_id' => $leader->id];

        $account = $this->accountFor($leader);
        if ($account !== null) {
            $values['supervisor_id'] = $account->id;
        }

        return Guard::query()->whereIn('id', $guardIds)->where('id', '!=', $leader->id)->update($values);
    }

    /**
     * Put guards under a supervisor account: the account, plus the chain if the
     * account belongs to a supervisor or sergeant guard.
     *
     * @param  list<int>  $guardIds
     */
    public function assignToAccount(User $supervisor, array $guardIds): int
    {
        $values = ['supervisor_id' => $supervisor->id];

        $leader = $this->guardFor($supervisor);
        if ($leader !== null && $leader->isLeader()) {
            $values['reports_to_guard_id'] = $leader->id;
        }

        $query = Guard::query()->whereIn('id', $guardIds);
        if ($leader !== null) {
            $query->where('id', '!=', $leader->id);
        }

        return $query->update($values);
    }

    /**
     * Take guards out from under their leader entirely - both halves, so they do
     * not stay visible to the supervisor they were just removed from.
     *
     * @param  list<int>  $guardIds
     */
    public function unassign(array $guardIds): int
    {
        return Guard::query()->whereIn('id', $guardIds)->update([
            'reports_to_guard_id' => null,
            'supervisor_id' => null,
        ]);
    }

    /**
     * A guard posted at a site follows the site's client supervisor - but only if
     * they have none. An existing supervisor is never overwritten here.
     */
    public function fillSupervisorFromSite(Guard $guard, int $siteId): void
    {
        $current = Guard::query()->whereKey($guard->id)->first(['id', 'supervisor_id']);
        if ($current === null || $current->supervisor_id !== null) {
            return;
        }

        $supervisorId = ClientSite::query()->with('client:id,supervisor_id')->find($siteId)?->client?->supervisor_id;
        $supervisor = $supervisorId ? User::query()->find($supervisorId) : null;

        if ($supervisor !== null) {
            $this->assignToAccount($supervisor, [(int) $guard->id]);
        }
    }

    /**
     * A client's supervisor changed: the guards posted at its sites who were
     * following the old supervisor (or had none) follow the new one. Guards with a
     * different, deliberate supervisor are left alone.
     */
    public function clientSupervisorChanged(int $clientId, ?int $oldSupervisorId, ?int $newSupervisorId): int
    {
        $newSupervisor = $newSupervisorId ? User::query()->find($newSupervisorId) : null;
        if ($newSupervisor === null) {
            return 0;
        }

        $siteIds = ClientSite::query()->where('client_id', $clientId)->pluck('id');
        $postedGuardIds = GuardAssignment::query()
            ->whereIn('client_site_id', $siteIds)
            ->where('is_active', true)
            ->whereNull('end_date')
            ->pluck('guard_id')
            ->unique();

        $followers = Guard::query()
            ->whereIn('id', $postedGuardIds)
            ->where('status', 'active')
            ->where('guard_type', 'permanent')
            ->where(function ($query) use ($oldSupervisorId): void {
                $query->whereNull('supervisor_id');
                if ($oldSupervisorId !== null) {
                    $query->orWhere('supervisor_id', $oldSupervisorId);
                }
            })
            ->pluck('id')
            ->map(fn ($id) => (int) $id)
            ->all();

        return $followers === [] ? 0 : $this->assignToAccount($newSupervisor, $followers);
    }

    /**
     * Every place the supervision links disagree with each other.
     *
     * @return list<array<string, mixed>> each with type, severity, guard/client, detail, fixable
     */
    public function report(): array
    {
        return array_map(function (array $issue): array {
            unset($issue['fix']);

            return $issue;
        }, $this->issues());
    }

    /**
     * Apply the fixes that only fill a gap. Anything where two links disagree
     * about who the supervisor is stays for a person to decide.
     *
     * @return array{fixed: int, remaining: int}
     */
    public function repair(bool $dryRun = false): array
    {
        $issues = $this->issues();
        $fixed = 0;
        $touched = [];

        foreach ($issues as $issue) {
            $fix = $issue['fix'] ?? null;
            if ($fix === null) {
                continue;
            }

            $key = $fix['table'].':'.$fix['id'];
            if (isset($touched[$key])) {
                continue; // one fix per row per run; the next run picks up anything left
            }
            $touched[$key] = true;

            if (! $dryRun) {
                DB::table($fix['table'])->where('id', $fix['id'])->update($fix['values']);
            }
            $fixed++;
        }

        return ['fixed' => $fixed, 'remaining' => count($issues) - $fixed];
    }

    /** @return list<array<string, mixed>> */
    private function issues(): array
    {
        $issues = [];

        $leaders = Guard::query()
            ->where('status', 'active')
            ->whereIn('position', ['supervisor', 'sergeant'])
            ->get(['id', 'name', 'employee_id']);

        $accountIds = User::query()
            ->whereIn('employee_id', $leaders->pluck('employee_id')->filter()->all())
            ->pluck('id', 'employee_id');

        $accountOfLeader = [];
        $leaderOfAccount = [];
        foreach ($leaders as $leader) {
            $accountId = $leader->employee_id ? ($accountIds[$leader->employee_id] ?? null) : null;
            $accountOfLeader[(int) $leader->id] = $accountId === null ? null : (int) $accountId;

            if ($accountId === null) {
                $issues[] = [
                    'type' => 'leader_without_account', 'severity' => 'info', 'fixable' => false,
                    'guard_id' => (int) $leader->id, 'guard_name' => $leader->name, 'client_name' => null,
                    'detail' => 'Has no login account (no user shares their employee ID), so nobody can sign in as them.',
                ];
            } else {
                $leaderOfAccount[(int) $accountId] = (int) $leader->id;
            }
        }

        $guards = Guard::query()->where('status', 'active')->get(['id', 'name', 'guard_type', 'supervisor_id', 'reports_to_guard_id']);
        $userNames = User::query()->pluck('name', 'id');
        $leaderNames = $leaders->pluck('name', 'id');

        foreach ($guards as $guard) {
            $gid = (int) $guard->id;
            $reportsTo = $guard->reports_to_guard_id === null ? null : (int) $guard->reports_to_guard_id;
            $supervisorId = $guard->supervisor_id === null ? null : (int) $guard->supervisor_id;

            if ($reportsTo !== null) {
                $leaderAccount = $accountOfLeader[$reportsTo] ?? null;

                if ($leaderAccount !== null && $supervisorId === null) {
                    $issues[] = [
                        'type' => 'supervisor_account_missing', 'severity' => 'warning', 'fixable' => true,
                        'guard_id' => $gid, 'guard_name' => $guard->name, 'client_name' => null,
                        'detail' => sprintf('Reports to %s but has no supervisor account, so %s cannot see them.', $leaderNames[$reportsTo] ?? 'their leader', $leaderNames[$reportsTo] ?? 'the leader'),
                        'fix' => ['table' => 'guards', 'id' => $gid, 'values' => ['supervisor_id' => $leaderAccount]],
                    ];
                } elseif ($leaderAccount !== null && $supervisorId !== $leaderAccount) {
                    $issues[] = [
                        'type' => 'supervisor_conflict', 'severity' => 'warning', 'fixable' => false,
                        'guard_id' => $gid, 'guard_name' => $guard->name, 'client_name' => null,
                        'detail' => sprintf('Reports to %s, but their supervisor account is %s.', $leaderNames[$reportsTo] ?? 'a leader', $userNames[$supervisorId] ?? 'someone else'),
                    ];
                }
            } elseif ($supervisorId !== null && isset($leaderOfAccount[$supervisorId]) && $leaderOfAccount[$supervisorId] !== $gid) {
                $issues[] = [
                    'type' => 'leader_chain_missing', 'severity' => 'warning', 'fixable' => true,
                    'guard_id' => $gid, 'guard_name' => $guard->name, 'client_name' => null,
                    'detail' => sprintf('Supervised by %s\'s account but not on their reporting line, so leader incentives miss them.', $leaderNames[$leaderOfAccount[$supervisorId]] ?? 'a leader'),
                    'fix' => ['table' => 'guards', 'id' => $gid, 'values' => ['reports_to_guard_id' => $leaderOfAccount[$supervisorId]]],
                ];
            }
        }

        // Site level: where each permanent guard is posted, against that client's supervisor.
        $postedSite = GuardAssignment::query()
            ->where('is_active', true)->whereNull('end_date')
            ->orderByDesc('id')->get(['guard_id', 'client_site_id'])
            ->unique('guard_id')->pluck('client_site_id', 'guard_id');
        $sites = ClientSite::query()->with('client:id,name,supervisor_id')->whereIn('id', $postedSite->unique()->values())->get()->keyBy('id');

        $postedByClient = [];
        foreach ($guards->where('guard_type', 'permanent') as $guard) {
            $site = $sites->get($postedSite->get($guard->id));
            $client = $site?->client;
            if ($client === null) {
                continue;
            }

            $gid = (int) $guard->id;
            $supervisorId = $guard->supervisor_id === null ? null : (int) $guard->supervisor_id;
            $clientSupervisor = $client->supervisor_id === null ? null : (int) $client->supervisor_id;
            $postedByClient[(int) $client->id]['client'] = $client;
            $postedByClient[(int) $client->id]['supervisors'][] = $supervisorId;

            if ($clientSupervisor === null) {
                continue;
            }

            if ($supervisorId === null) {
                $issues[] = [
                    'type' => 'supervisor_missing', 'severity' => 'warning', 'fixable' => true,
                    'guard_id' => $gid, 'guard_name' => $guard->name, 'client_name' => $client->name,
                    'detail' => sprintf('Posted at %s, whose supervisor is %s, but has no supervisor of their own.', $client->name, $userNames[$clientSupervisor] ?? 'set'),
                    'fix' => ['table' => 'guards', 'id' => $gid, 'values' => ['supervisor_id' => $clientSupervisor]],
                ];
            } elseif ($supervisorId !== $clientSupervisor) {
                $issues[] = [
                    'type' => 'site_supervisor_differs', 'severity' => 'info', 'fixable' => false,
                    'guard_id' => $gid, 'guard_name' => $guard->name, 'client_name' => $client->name,
                    'detail' => sprintf('Supervised by %s, but %s\'s supervisor is %s.', $userNames[$supervisorId] ?? 'someone', $client->name, $userNames[$clientSupervisor] ?? 'someone else'),
                ];
            }
        }

        foreach ($postedByClient as $clientId => $entry) {
            $client = $entry['client'];
            if ($client->supervisor_id !== null) {
                continue;
            }

            $distinct = array_values(array_unique(array_filter($entry['supervisors'], fn ($id) => $id !== null)));

            if (count($distinct) === 1) {
                $issues[] = [
                    'type' => 'client_supervisor_missing', 'severity' => 'warning', 'fixable' => true,
                    'guard_id' => null, 'guard_name' => null, 'client_name' => $client->name,
                    'detail' => sprintf('Has no supervisor, but every supervised guard posted there reports to %s.', $userNames[$distinct[0]] ?? 'one supervisor'),
                    'fix' => ['table' => 'clients', 'id' => (int) $clientId, 'values' => ['supervisor_id' => $distinct[0]]],
                ];
            } else {
                $issues[] = [
                    'type' => 'client_without_supervisor', 'severity' => 'info', 'fixable' => false,
                    'guard_id' => null, 'guard_name' => null, 'client_name' => $client->name,
                    'detail' => $distinct === []
                        ? 'Has no supervisor and none of its guards has one.'
                        : 'Has no supervisor and its guards report to different supervisors, so pick one.',
                ];
            }
        }

        return $issues;
    }
}
