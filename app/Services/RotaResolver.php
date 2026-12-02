<?php

namespace App\Services;

use App\Models\Guards\GuardOffDay;
use App\Models\Guards\Guard;
use App\Models\GuardRotaException;
use App\Models\Roster\GuardSchedule;
use App\Models\RotaTemplateDay;
use Carbon\Carbon;

class RotaResolver
{
    /**
     * Returns whether a guard is off on a given date based on:
     *  1) guard_rota_exceptions (via the simplified `intent` column)
     *  2) explicit guard_off_days
     *  3) guard's rota_template_id + rota_template_days
     *  4) the guard's own weekly `default_off_day`
     *
     * Valid intents: off, work, swap. "swap" is treated as off until duty-trade is fully implemented.
     */
    public function getDayStatus(int $guardId, string $date): array
    {
        $date = Carbon::parse($date)->toDateString();

        // 1) Exceptions override template. Uses the simplified `intent` column.
        //    The latest exception wins (by id).
        $exc = GuardRotaException::query()
            ->where('guard_id', $guardId)
            ->whereDate('start_date', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->whereNull('end_date')
                    ->orWhereDate('end_date', '>=', $date);
            })
            ->orderByDesc('id')
            ->first();

        if ($exc) {
            $intent = $exc->intent ?? 'off'; // fallback for rows migrated from pre-intent data
            $isOff = in_array($intent, ['off', 'swap'], true);
            return [
                'is_off' => (bool) $isOff,
                'reason' => "intent:{$intent}",
                'intent' => $intent,
            ];
        }

        return $this->getTemplateDayStatus($guardId, $date);
    }

    /**
     * Template/legacy-only day status (ignores GuardRotaException rows).
     * This is used so the weekly planner can reconcile exceptions deterministically.
     */
    public function getTemplateDayStatus(int $guardId, string $date): array
    {
        $date = Carbon::parse($date)->toDateString();
        $weekday = (int) (Carbon::parse($date)->dayOfWeekIso % 7); // 0=Sun..6=Sat

        $guard = Guard::query()->select(['id', 'rota_template_id', 'default_off_day'])->find($guardId);

        // 2) A dated off-day must override the guard's standing weekly rota.
        $legacyOff = GuardOffDay::query()
            ->where('guard_id', $guardId)
            ->whereDate('start_date', '<=', $date)
            ->where(function ($q) use ($date) {
                $q->whereNull('end_date')->orWhereDate('end_date', '>=', $date);
            })
            ->exists();

        if ($legacyOff) {
            return ['is_off' => true, 'reason' => 'legacy_off_day'];
        }

        // 2b) The Roster Planner's weekly schedule is the source of truth for a guard
        //     on a post. It outranks the legacy rota template and `default_off_day`,
        //     which can be stale, so a guard moved in the planner is never judged by
        //     the day they used to have off. Dated off-days and exceptions above still win.
        $schedule = GuardSchedule::query()
            ->where('guard_id', $guardId)
            ->covering($date)
            ->orderByDesc('effective_from')
            ->orderByDesc('id')
            ->first();

        if ($schedule !== null) {
            $isOff = $schedule->off_weekday !== null
                && (int) $schedule->off_weekday === Carbon::parse($date)->dayOfWeekIso;

            return [
                'is_off' => $isOff,
                'reason' => $isOff ? 'guard_schedule_off' : 'work',
            ];
        }

        // 3) Template.
        if ($guard && $guard->rota_template_id) {
            $templateDay = RotaTemplateDay::query()
                ->where('rota_template_id', $guard->rota_template_id)
                ->where('weekday', $weekday)
                ->first();

            $isOff = (bool) ($templateDay?->is_off ?? false);

            return [
                'is_off' => $isOff,
                'reason' => $isOff ? 'template_off' : 'work',
            ];
        }

        // 4) The guard's own weekly off day.
        //
        // `guards.default_off_day` is a weekday in the same 0=Sun..6=Sat
        // convention, and this resolver used to ignore it outright - so a guard
        // with no rota template and no legacy off-day row was reported available
        // seven days a week, and roster generation dutifully scheduled them. It
        // is consulted last, so a dated exception, off-day, or rota template wins.
        if ($guard && $guard->default_off_day !== null && (int) $guard->default_off_day === $weekday) {
            return ['is_off' => true, 'reason' => 'default_off_day'];
        }

        return ['is_off' => false, 'reason' => 'work'];
    }
}
