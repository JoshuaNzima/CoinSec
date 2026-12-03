<?php

namespace App\Services\Roster;

use App\Models\Guards\Guard;
use App\Models\Guards\GuardOffDay;
use App\Models\HR\EmployeeLeave;
use Carbon\Carbon;

final class LeaveCalendar
{
    /**
     * Approved leave dates keyed by guard ID and Y-m-d.
     *
     * @param  list<int>  $guardIds
     * @return array<int, array<string, true>>
     */
    public function days(Carbon $start, Carbon $end, array $guardIds): array
    {
        if ($guardIds === []) {
            return [];
        }

        $start = $start->copy()->startOfDay();
        $end = $end->copy()->startOfDay();
        $days = [];

        $offDays = GuardOffDay::query()
            ->whereIn('guard_id', $guardIds)
            ->whereDate('start_date', '<=', $end->toDateString())
            ->where(fn ($query) => $query->whereNull('end_date')->orWhereDate('end_date', '>=', $start->toDateString()))
            ->get(['guard_id', 'start_date', 'end_date']);

        foreach ($offDays as $offDay) {
            $this->addRange($days, (int) $offDay->guard_id, $offDay->start_date, $offDay->end_date, $start, $end);
        }

        $employeeLeaves = EmployeeLeave::query()
            ->whereIn('employee_type', [Guard::class, 'guard', 'Guard'])
            ->whereIn('employee_id', $guardIds)
            ->where('status', 'approved')
            ->whereDate('start_date', '<=', $end->toDateString())
            ->where(fn ($query) => $query->whereNull('end_date')->orWhereDate('end_date', '>=', $start->toDateString()))
            ->get(['employee_id', 'start_date', 'end_date']);

        foreach ($employeeLeaves as $leave) {
            $this->addRange($days, (int) $leave->employee_id, $leave->start_date, $leave->end_date, $start, $end);
        }

        return $days;
    }

    /**
     * @param  array<int, array<string, true>>  $days
     */
    private function addRange(array &$days, int $guardId, Carbon|string $leaveStart, Carbon|string|null $leaveEnd, Carbon $start, Carbon $end): void
    {
        $first = Carbon::parse($leaveStart)->startOfDay();
        $last = $leaveEnd === null ? $first->copy() : Carbon::parse($leaveEnd)->startOfDay();
        $first = $first->greaterThan($start) ? $first : $start->copy();
        $last = $last->lessThan($end) ? $last : $end->copy();

        for ($day = $first; $day->lessThanOrEqualTo($last); $day->addDay()) {
            $days[$guardId][$day->toDateString()] = true;
        }
    }
}
