<?php

namespace App\Services;

use App\Models\User;
use Carbon\Carbon;

/**
 * When the Control Room may change attendance for a past day.
 *
 * The rule, as ControlRoom\AttendanceController enforces it inline on edit and update:
 * a Control Room user may only edit on a Tuesday, and only records from the previous
 * Monday to Sunday. A super admin may always edit. The catch-up screen reads the same
 * rule from here so the two cannot drift apart.
 */
final class AttendanceEditWindow
{
    public function isSuperAdmin(?User $user): bool
    {
        return $user !== null && $user->hasRole('super_admin');
    }

    /** Whether any past day can be edited right now. */
    public function isOpen(?User $user): bool
    {
        return $this->isSuperAdmin($user) || Carbon::today()->isTuesday();
    }

    /** The previous Monday to Sunday. @return array{start: Carbon, end: Carbon} */
    public function previousWeek(): array
    {
        $today = Carbon::today();

        return [
            'start' => $today->copy()->subWeek()->startOfWeek(),
            'end' => $today->copy()->subWeek()->endOfWeek(),
        ];
    }

    /** Whether this user may record or change attendance for the given day. */
    public function allows(?User $user, Carbon|string $date): bool
    {
        if ($this->isSuperAdmin($user)) {
            return true;
        }

        if (! Carbon::today()->isTuesday()) {
            return false;
        }

        $day = Carbon::parse($date)->startOfDay();
        $week = $this->previousWeek();

        return $day->greaterThanOrEqualTo($week['start']->copy()->startOfDay())
            && $day->lessThanOrEqualTo($week['end']->copy()->endOfDay());
    }
}
