<?php

namespace App\Services\Finance;

final class WorkbookPayrollCalculator
{
    public function dailyRate(float $monthlySalary): float
    {
        return $monthlySalary / 31;
    }

    public function dayPay(float $dailyRate, float $workedDays, float $holidayDays, float $overtimeDays): float
    {
        return round($dailyRate * ($workedDays + $holidayDays + $overtimeDays), -3);
    }

    public function absenceDeduction(float $absentDays, float $deductionPerDay): float
    {
        return round($absentDays * $deductionPerDay, 2);
    }
}
