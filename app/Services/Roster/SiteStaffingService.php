<?php

namespace App\Services\Roster;

use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroup;
use App\Models\Roster\SiteShiftRequirement;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Answers "how many guards does this need, how many do we have, and how many
 * relievers does that imply" - always per shift, never as one flat number.
 */
final class SiteStaffingService
{
    /**
     * Required against staffed for each shift a site needs, on one date.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function siteSummary(int $siteId, ?Carbon $on = null): Collection
    {
        $date = ($on ?? Carbon::today())->toDateString();

        return SiteShiftRequirement::query()
            ->with('template:id,name')
            ->where('client_site_id', $siteId)
            ->activeOn($date)
            ->get()
            ->groupBy('schedule_shift_id')
            ->map(function (Collection $rows, $templateId) use ($siteId, $date): array {
                $required = (int) $rows->sum('guards_required');
                $staffed = $this->staffed($siteId, (int) $templateId, $date);

                return [
                    'schedule_shift_id' => (int) $templateId,
                    'shift_name' => $rows->first()->template?->name,
                    'guards_required' => $required,
                    'guards_staffed' => $staffed,
                    'gap' => max(0, $required - $staffed),
                ];
            })
            ->values();
    }

    /**
     * Relievers a zone (or the whole company) needs per shift.
     *
     * Every guard's weekly off day is one reliever-day, and a reliever supplies
     * `guards_per_reliever` of them, so the need is the pooled guard count divided
     * by that, rounded up. Pooling is per shift because a reliever works one shift
     * time, and across sites because a group may mix sites.
     *
     * @return Collection<int, array<string, mixed>>
     */
    public function reliefNeed(?int $zoneId = null, ?Carbon $on = null): Collection
    {
        $date = ($on ?? Carbon::today())->toDateString();
        $perReliever = max(1, (int) config('roster.guards_per_reliever', 6));

        return SiteShiftRequirement::query()
            ->with('template:id,name')
            ->activeOn($date)
            ->when($zoneId !== null, fn ($q) => $q->whereHas('site', fn ($s) => $s->where('zone_id', $zoneId)))
            ->get()
            ->groupBy('schedule_shift_id')
            ->map(function (Collection $rows, $templateId) use ($zoneId, $perReliever): array {
                $required = (int) $rows->sum('guards_required');
                $needed = (int) ceil($required / $perReliever);
                $assigned = ReliefGroup::query()
                    ->where('is_active', true)
                    ->where('schedule_shift_id', $templateId)
                    ->when($zoneId !== null, fn ($q) => $q->where('zone_id', $zoneId))
                    ->count();

                return [
                    'schedule_shift_id' => (int) $templateId,
                    'shift_name' => $rows->first()->template?->name,
                    'guards_required' => $required,
                    'relievers_needed' => $needed,
                    'relievers_assigned' => $assigned,
                    'shortfall' => max(0, $needed - $assigned),
                ];
            })
            ->values();
    }

    private function staffed(int $siteId, int $templateId, string $date): int
    {
        return GuardSchedule::query()
            ->where('client_site_id', $siteId)
            ->where('schedule_shift_id', $templateId)
            ->covering($date)
            ->whereHas('guardRelation', fn ($q) => $q->where('status', 'active')->where('guard_type', 'permanent'))
            ->count();
    }
}
