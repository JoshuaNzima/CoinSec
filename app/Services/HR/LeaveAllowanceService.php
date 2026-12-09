<?php

namespace App\Services\HR;

use App\Models\Guards\Guard;
use App\Models\HR\EmployeeLeave;
use App\Models\User;
use App\Support\HRSettings;
use Carbon\Carbon;

final class LeaveAllowanceService
{
    /**
     * @return array{segments: list<array{type: string, start_date: string, end_date: string}>, excess_days: int}
     */
    public function planApprovedLeave(
        string $employeeType,
        int $employeeId,
        string $leaveType,
        Carbon $start,
        Carbon $end,
        ?int $excludeLeaveId = null,
    ): array {
        $start = $start->copy()->startOfDay();
        $end = $end->copy()->startOfDay();
        $maximum = HRSettings::all()['leave_type_max_days'][$leaveType] ?? null;

        if ($maximum === null) {
            return [
                'segments' => [[
                    'type' => $leaveType,
                    'start_date' => $start->toDateString(),
                    'end_date' => $end->toDateString(),
                ]],
                'excess_days' => 0,
            ];
        }

        $rangeStart = $start->copy()->startOfYear();
        $rangeEnd = $end->copy()->endOfYear();
        $usedDates = [];

        EmployeeLeave::query()
            ->whereIn('employee_type', $this->employeeTypeAliases($employeeType))
            ->where('employee_id', $employeeId)
            ->where('type', $leaveType)
            ->where('status', 'approved')
            ->when($excludeLeaveId !== null, fn ($query) => $query->where('id', '!=', $excludeLeaveId))
            ->whereDate('start_date', '<=', $rangeEnd->toDateString())
            ->where(fn ($query) => $query->whereNull('end_date')
                ->orWhereDate('end_date', '>=', $rangeStart->toDateString()))
            ->get(['start_date', 'end_date'])
            ->each(function (EmployeeLeave $leave) use (&$usedDates, $rangeStart, $rangeEnd): void {
                $first = Carbon::parse($leave->start_date)->startOfDay();
                $last = $leave->end_date
                    ? Carbon::parse($leave->end_date)->startOfDay()
                    : $first->copy();
                $first = $first->greaterThan($rangeStart) ? $first : $rangeStart->copy();
                $last = $last->lessThan($rangeEnd) ? $last : $rangeEnd->copy();

                for ($day = $first; $day->lessThanOrEqualTo($last); $day->addDay()) {
                    $usedDates[$day->year][$day->toDateString()] = true;
                }
            });

        $limit = (int) $maximum;
        $segments = [];
        $excessDays = 0;

        for ($day = $start->copy(); $day->lessThanOrEqualTo($end); $day->addDay()) {
            $date = $day->toDateString();
            $year = $day->year;
            $alreadyCounted = isset($usedDates[$year][$date]);
            $yearUsage = count($usedDates[$year] ?? []);
            $exceeded = ! $alreadyCounted && $yearUsage >= $limit;
            $dayType = $exceeded && $leaveType !== 'unpaid_leave' ? 'unpaid_leave' : $leaveType;

            if ($exceeded) {
                $excessDays++;
            } elseif (! $alreadyCounted) {
                $usedDates[$year][$date] = true;
            }

            $lastIndex = count($segments) - 1;
            if ($lastIndex >= 0
                && $segments[$lastIndex]['type'] === $dayType
                && Carbon::parse($segments[$lastIndex]['end_date'])->addDay()->toDateString() === $date) {
                $segments[$lastIndex]['end_date'] = $date;
            } else {
                $segments[] = [
                    'type' => $dayType,
                    'start_date' => $date,
                    'end_date' => $date,
                ];
            }
        }

        return ['segments' => $segments, 'excess_days' => $excessDays];
    }

    /**
     * @return list<string>
     */
    private function employeeTypeAliases(string $employeeType): array
    {
        return match ($employeeType) {
            Guard::class => [Guard::class, 'guard', 'Guard'],
            User::class => [User::class, 'user', 'User'],
            default => [$employeeType],
        };
    }
}
