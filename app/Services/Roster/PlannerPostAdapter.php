<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\GuardShiftPattern;
use App\Models\ReliefBundle;
use App\Models\Roster\GuardSchedule;
use App\Models\Roster\ReliefGroup;
use Carbon\Carbon;

/**
 * Presents a guard's Roster Planner post in the shape the older screens expect.
 *
 * Standby coverage still asks "what pattern or relief bundle is this guard on?" to work out the
 * site and shift to cover. Once the planner owns the roster those tables are not maintained, so
 * these build unsaved stand-ins from the planner's schedule and relief group. Nothing is written.
 */
final class PlannerPostAdapter
{
    /** The guard's current post as an unsaved shift pattern, or null if they are not on a post. */
    public function patternFor(Guard $guard): ?GuardShiftPattern
    {
        $schedule = GuardSchedule::query()
            ->with('template')
            ->where('guard_id', $guard->id)
            ->covering(Carbon::today()->toDateString())
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->first();

        if ($schedule === null || $schedule->template === null) {
            return null;
        }

        $pattern = (new GuardShiftPattern)->forceFill([
            'guard_id' => $guard->id,
            'schedule_shift_id' => $schedule->schedule_shift_id,
            'client_site_id' => $schedule->client_site_id,
            'shift_type' => $schedule->template->shift_type,
        ]);
        $pattern->setRelation('scheduleShift', $schedule->template);

        return $pattern;
    }

    /** A reliever's relief group as an unsaved bundle, or null if they lead none. */
    public function bundleFor(Guard $reliever): ?ReliefBundle
    {
        $group = ReliefGroup::query()
            ->with('template')
            ->where('reliever_guard_id', $reliever->id)
            ->where('is_active', true)
            ->first();

        if ($group === null || $group->template === null) {
            return null;
        }

        $bundle = (new ReliefBundle)->forceFill([
            'reliever_guard_id' => $reliever->id,
            'schedule_shift_id' => $group->schedule_shift_id,
        ]);
        $bundle->setRelation('shiftTime', $group->template);

        return $bundle;
    }
}
