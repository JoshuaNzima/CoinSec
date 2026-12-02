<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroup;
use App\Models\Roster\ReliefGroupMember;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Sets and ends a permanent guard's weekly schedule, then brings the roster and
 * everything that restates the post into line.
 *
 * This is the only way a permanent guard's site, shift or off day changes. The
 * planner calls it directly; the guard form, the Assignments screen and the
 * client-supervisor screens call the helper methods below, so none of them can
 * leave the schedule, the assignment and the legacy off day saying different things.
 */
final class GuardScheduleService
{
    public function __construct(
        private readonly RosterGenerator $generator,
        private readonly ReliefGroupService $relief,
        private readonly GuardPostSync $sync,
    ) {}

    /**
     * Put the guard on a site, shift and weekly off day from today.
     *
     * History is kept: a change closes the current row and opens a new one,
     * unless the current row only started today, in which case it is corrected
     * in place so two rows never claim the same day.
     *
     * Even when nothing changed, the assignment and legacy off day are re-synced,
     * so saving a guard in the planner repairs any drift that built up before.
     */
    public function set(Guard $guard, int $siteId, int $templateId, ?int $offWeekday, ?int $userId = null): RosterReport
    {
        $today = Carbon::today();

        DB::transaction(function () use ($guard, $siteId, $templateId, $offWeekday, $userId, $today): void {
            $current = $this->currentSchedule((int) $guard->id);

            $values = [
                'client_site_id' => $siteId,
                'schedule_shift_id' => $templateId,
                'off_weekday' => $offWeekday,
            ];

            if ($current === null) {
                $this->open($guard, $values, $today, $userId);
            } else {
                $unchanged = (int) $current->client_site_id === $siteId
                    && (int) $current->schedule_shift_id === $templateId
                    && ($current->off_weekday === null ? null : (int) $current->off_weekday) === $offWeekday;

                if (! $unchanged) {
                    if ($current->effective_from->toDateString() >= $today->toDateString()) {
                        $current->update($values);
                    } else {
                        $current->update(['effective_to' => $today->copy()->subDay()->toDateString()]);
                        $this->open($guard, $values, $today, $userId);
                    }
                }
            }

            $this->assertGroupStillValid((int) $guard->id);
            $this->sync->afterPostSet($guard, $siteId, $offWeekday, $userId);
        });

        return $this->generator->regenerateFor([(int) $guard->id]);
    }

    /** Take the guard off their post from today. */
    public function end(GuardSchedule $schedule): RosterReport
    {
        $today = Carbon::today();

        if ($schedule->effective_from->toDateString() >= $today->toDateString()) {
            $schedule->delete();
        } else {
            $schedule->update(['effective_to' => $today->copy()->subDay()->toDateString()]);
        }

        $this->sync->afterPostEnded((int) $schedule->guard_id);

        return $this->generator->regenerateFor([(int) $schedule->guard_id]);
    }

    /** The schedule in force for the guard today, if they are on a post. */
    public function currentSchedule(int $guardId): ?GuardSchedule
    {
        return GuardSchedule::query()
            ->where('guard_id', $guardId)
            ->covering(Carbon::today()->toDateString())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->first();
    }

    /**
     * The guard form changed the off day (legacy 0 = Sunday numbering). If the
     * guard is on a post the change goes through the schedule; if not, there is
     * nothing to keep in step and the caller just saves the column.
     */
    public function changeOffDay(Guard $guard, ?int $legacyOffDay, ?int $userId = null): ?RosterReport
    {
        $current = $this->currentSchedule((int) $guard->id);
        if ($current === null) {
            return null;
        }

        return $this->set(
            $guard,
            (int) $current->client_site_id,
            (int) $current->schedule_shift_id,
            GuardPostSync::isoOffDay($legacyOffDay),
            $userId,
        );
    }

    /**
     * A screen assigned the guard to a site. A permanent posting moves the guard's
     * schedule to that site (keeping shift and off day); a guard with no schedule
     * yet can only inherit the site's supervisor - there is no shift or off day to invent.
     */
    public function siteAssigned(Guard $guard, int $siteId, string $assignmentType, ?int $userId = null): ?RosterReport
    {
        if ($assignmentType === 'temporary' || $guard->guard_type !== 'permanent') {
            return null;
        }

        $current = $this->currentSchedule((int) $guard->id);
        if ($current === null) {
            app(SupervisionBinding::class)->fillSupervisorFromSite($guard, $siteId);

            return null;
        }

        return $this->set(
            $guard,
            $siteId,
            (int) $current->schedule_shift_id,
            $current->off_weekday === null ? null : (int) $current->off_weekday,
            $userId,
        );
    }

    /** A screen unassigned the guard from their site: the post ends with it. */
    public function siteUnassigned(Guard $guard): ?RosterReport
    {
        $current = $this->currentSchedule((int) $guard->id);

        return $current === null ? null : $this->end($current);
    }

    /** @param array<string, mixed> $values */
    private function open(Guard $guard, array $values, Carbon $from, ?int $userId): void
    {
        GuardSchedule::create($values + [
            'guard_id' => $guard->id,
            'effective_from' => $from->toDateString(),
            'created_by' => $userId,
        ]);
    }

    /**
     * A guard in a relief group must keep the group valid: same shift as the
     * group, and an off day no other member shares. Thrown inside the caller's
     * transaction, so a refused change is rolled back whole.
     */
    private function assertGroupStillValid(int $guardId): void
    {
        $membership = ReliefGroupMember::query()->where('guard_id', $guardId)->first();
        if ($membership === null) {
            return;
        }

        $group = ReliefGroup::query()->with('members')->find($membership->relief_group_id);
        if ($group === null) {
            return;
        }

        $problems = $this->relief->problems(
            (int) $group->reliever_guard_id,
            $group->members->pluck('guard_id')->map(fn ($id) => (int) $id)->all(),
            (int) $group->schedule_shift_id,
            (int) $group->id,
        );

        if ($problems !== []) {
            throw ValidationException::withMessages([
                'relief' => [implode(' ', $problems).' Move the guard out of the relief group first, or pick a different day or shift.'],
            ]);
        }
    }
}
