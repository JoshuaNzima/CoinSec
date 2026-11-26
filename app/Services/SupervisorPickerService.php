<?php

namespace App\Services;

use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\User;

/**
 * The picker payloads every supervisor surface shares.
 *
 * Supervisor Improvement Plan, Phase 3. The incident log form (Phase 2) and the
 * shift form (Phase 3) must offer exactly the same guard pool and the same site
 * list, so both read them from here instead of each controller building its own.
 * One definition also means decision 3 of the plan ("nobody outside the pool is
 * selectable") holds on every screen at once.
 */
class SupervisorPickerService
{
    public function __construct(
        private readonly GuardScopingService $scopingService,
    ) {}

    /**
     * The supervisor's own guard pool - the only guards they may schedule or
     * report against.
     *
     * @return array<int, array<string, mixed>>
     */
    public function managedGuards(?User $user = null): array
    {
        $guardIds = $this->managedGuardIds($user);

        if ($guardIds === []) {
            return [];
        }

        return Guard::query()
            ->whereIn('id', $guardIds)
            ->where('status', 'active')
            ->orderBy('name')
            ->get(['id', 'name', 'employee_id'])
            ->map(fn (Guard $guard) => [
                'id' => $guard->id,
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'label' => trim(
                    $guard->name . ($guard->employee_id ? " ({$guard->employee_id})" : '')
                ),
            ])
            ->all();
    }

    /**
     * The IDs of the supervisor's own guard pool. The one place the pool is
     * resolved to plain IDs, so the picker, the write guards and the scoped
     * queries cannot disagree about who is in scope.
     *
     * @return array<int, int>
     */
    public function managedGuardIds(?User $user = null): array
    {
        return array_map(
            static fn ($id): int => (int) $id,
            $this->scopingService->getManagedGuardIds($user)
        );
    }

    /**
     * The site IDs inside the supervisor's managed clients.
     *
     * This is the strict rule: a brand-new guard assignment may only ever point
     * at one of these.
     *
     * @return array<int, int>
     */
    public function managedSiteIds(?User $user = null): array
    {
        return array_map(
            static fn ($id): int => (int) $id,
            $this->scopingService->getManagedSiteIds($user)
        );
    }

    /**
     * Every site ID a supervisor may act on: their managed sites plus any site
     * one of their guards is already posted to.
     *
     * The second half matters. A guard can be posted to a site outside the
     * supervisor's own client list (Control Room assigns those), and the
     * supervisor still has to be able to schedule that guard there. Without it,
     * tightening the write rules in Phase 3 would make those guards
     * unschedulable on the new surface.
     *
     * @return array<int, int>
     */
    public function schedulableSiteIds(?User $user = null): array
    {
        return array_values(array_unique(array_merge(
            $this->managedSiteIds($user),
            $this->sitesWithManagedGuards($user)
        )));
    }

    /**
     * The sites a supervisor may act on, ready for a picker.
     *
     * @return array<int, array<string, mixed>>
     */
    public function managedSites(?User $user = null): array
    {
        $siteIds = $this->schedulableSiteIds($user);

        if ($siteIds === []) {
            return [];
        }

        return ClientSite::query()
            ->whereIn('id', $siteIds)
            ->with('client:id,name')
            ->orderBy('name')
            ->get()
            ->map(fn (ClientSite $site) => [
                'id' => $site->id,
                'name' => $site->name,
                'client_id' => $site->client_id,
                'client_name' => $site->client?->name,
                'label' => trim(
                    ($site->client?->name ? $site->client->name . ' - ' : '') . $site->name
                ),
            ])
            ->all();
    }

    /**
     * Site IDs where a managed guard is actively posted right now.
     *
     * @return array<int, int>
     */
    private function sitesWithManagedGuards(?User $user): array
    {
        $guardIds = $this->scopingService->getManagedGuardIds($user);

        if ($guardIds === []) {
            return [];
        }

        return GuardAssignment::query()
            ->whereIn('guard_id', $guardIds)
            ->where('is_active', true)
            ->pluck('client_site_id')
            ->map(static fn ($id): int => (int) $id)
            ->unique()
            ->values()
            ->all();
    }
}
