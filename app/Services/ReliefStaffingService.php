<?php

namespace App\Services;

use App\Models\Guards\ClientSite;
use App\Models\ReliefBundle;
use Illuminate\Support\Collection;

class ReliefStaffingService
{
    /**
     * @param Collection<int, ClientSite> $sites
     * @return array{
     *   recommended_radius_m: ?int,
     *   geocoded_site_count: int,
     *   required_relief_guards: int,
     *   assigned_relief_guards: int,
     *   relief_shortfall: int,
     *   groups: array<int, array{site_ids: array<int, int>, site_names: array<int, string>, required_guards: int, required_relief_guards: int, remainder_guards: int, location_available: bool}>
     * }
     */
    public function summarize(Collection $sites): array
    {
        $geocoded = $sites->filter(fn (ClientSite $site): bool => $this->hasCoordinates($site))->values();
        $radius = $this->recommendedRadius($geocoded);
        $groups = [];
        $remaining = $geocoded->keyBy('id');

        while ($remaining->isNotEmpty()) {
            $seed = $remaining->shift();
            $group = [$seed];
            $queue = [$seed];

            while ($queue !== []) {
                $current = array_shift($queue);
                foreach ($remaining->all() as $id => $candidate) {
                    if ($radius !== null && $this->distanceMeters($current, $candidate) <= $radius) {
                        $group[] = $candidate;
                        $queue[] = $candidate;
                        $remaining->forget($id);
                    }
                }
            }

            $groups[] = $this->makeGroup($group, true);
        }

        $unlocated = $sites->reject(fn (ClientSite $site): bool => $this->hasCoordinates($site));
        foreach ($unlocated as $site) {
            $groups[] = $this->makeGroup([$site], false);
        }

        $requiredRelief = array_sum(array_column($groups, 'required_relief_guards'));
        $assignedRelief = ReliefBundle::query()
            ->whereHas('reliever', fn ($query) => $query
                ->where('guard_type', 'reliever')
                ->where('status', 'active'))
            ->whereHas('sites.site', fn ($query) => $query->where('status', 'active'))
            ->distinct()
            ->count('reliever_guard_id');

        if (\App\Services\Roster\RosterEngine::isPlanner()) {
            // Relief bundles are no longer maintained: the need is the planner's per-shift batches of
            // six, and what is assigned is its active relief groups.
            $requiredRelief = (int) app(\App\Services\Roster\SiteStaffingService::class)->reliefNeed()->sum('relievers_needed');
            $assignedRelief = \App\Models\Roster\ReliefGroup::query()
                ->where('is_active', true)
                ->whereHas('reliever', fn ($query) => $query->where('guard_type', 'reliever')->where('status', 'active'))
                ->distinct()
                ->count('reliever_guard_id');
        }

        return [
            'recommended_radius_m' => $radius,
            'geocoded_site_count' => $geocoded->count(),
            'required_relief_guards' => $requiredRelief,
            'assigned_relief_guards' => $assignedRelief,
            'relief_shortfall' => max(0, $requiredRelief - $assignedRelief),
            'groups' => $groups,
        ];
    }

    private function recommendedRadius(Collection $sites): ?int
    {
        if ($sites->count() < 3) {
            return null;
        }

        $nearestDistances = $sites->map(function (ClientSite $site) use ($sites): float {
            return $sites
                ->reject(fn (ClientSite $candidate): bool => $candidate->id === $site->id)
                ->map(fn (ClientSite $candidate): float => $this->distanceMeters($site, $candidate))
                ->min();
        })->sort()->values();

        $middle = (int) floor($nearestDistances->count() / 2);
        $median = $nearestDistances->count() % 2 === 0
            ? ($nearestDistances[$middle - 1] + $nearestDistances[$middle]) / 2
            : $nearestDistances[$middle];

        return max(50, (int) (round(($median * 1.5) / 50) * 50));
    }

    /**
     * @param array<int, ClientSite> $sites
     * @return array{site_ids: array<int, int>, site_names: array<int, string>, required_guards: int, required_relief_guards: int, remainder_guards: int, location_available: bool}
     */
    private function makeGroup(array $sites, bool $locationAvailable): array
    {
        $requiredGuards = array_sum(array_map(
            fn (ClientSite $site): int => max(0, (int) ($site->required_guards ?? 0)),
            $sites,
        ));

        return [
            'site_ids' => array_map(fn (ClientSite $site): int => (int) $site->id, $sites),
            'site_names' => array_map(
                fn (ClientSite $site): string => ($site->client?->name ? $site->client->name . ' - ' : '') . $site->name,
                $sites,
            ),
            'required_guards' => $requiredGuards,
            'required_relief_guards' => intdiv($requiredGuards, 6),
            'remainder_guards' => $requiredGuards % 6,
            'location_available' => $locationAvailable,
        ];
    }

    private function hasCoordinates(ClientSite $site): bool
    {
        return $site->latitude !== null
            && $site->longitude !== null
            && is_numeric($site->latitude)
            && is_numeric($site->longitude);
    }

    private function distanceMeters(ClientSite $first, ClientSite $second): float
    {
        $latitude1 = deg2rad((float) $first->latitude);
        $latitude2 = deg2rad((float) $second->latitude);
        $latitudeDelta = $latitude2 - $latitude1;
        $longitudeDelta = deg2rad((float) $second->longitude - (float) $first->longitude);
        $haversine = sin($latitudeDelta / 2) ** 2
            + cos($latitude1) * cos($latitude2) * sin($longitudeDelta / 2) ** 2;

        return 6_371_000 * 2 * atan2(sqrt($haversine), sqrt(1 - $haversine));
    }
}
