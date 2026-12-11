<?php

namespace App\Services\Finance;

final class WorkbookPayrollCalculator
{
    public const GUARD_MONTHLY_WORKING_DAYS = 26;

    public const OFFICER_MONTHLY_WORKING_DAYS = 22;

    public function dailyRate(
        float $monthlySalary,
        int $monthlyWorkingDays = self::GUARD_MONTHLY_WORKING_DAYS,
    ): float
    {
        if ($monthlyWorkingDays < 1) {
            throw new \InvalidArgumentException('Monthly working days must be greater than zero.');
        }

        return $monthlySalary / $monthlyWorkingDays;
    }

    public function dayPay(float $dailyRate, float $workedDays, float $holidayDays, float $overtimeDays): float
    {
        return round($dailyRate * ($workedDays + $holidayDays + $overtimeDays), 2);
    }

    public function absenceDeduction(float $absentDays, float $deductionPerDay): float
    {
        return round($absentDays * $deductionPerDay, 2);
    }
}
