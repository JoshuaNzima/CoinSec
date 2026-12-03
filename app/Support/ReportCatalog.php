<?php

namespace App\Support;

final class ReportCatalog
{
    /**
     * @return array<int, array{id: string, name: string, description: string}>
     */
    public static function all(): array
    {
        return [
            [
                'id' => 'attendance',
                'name' => 'Attendance Report',
                'description' => 'Daily attendance records including check-in/out times and hours worked',
            ],
            [
                'id' => 'shifts',
                'name' => 'Shifts Report',
                'description' => 'Detailed shift assignments and completion status',
            ],
            [
                'id' => 'guard_performance',
                'name' => 'Guard Performance Report',
                'description' => 'Individual guard performance metrics including attendance rates and punctuality',
            ],
            [
                'id' => 'site_coverage',
                'name' => 'Site Coverage Report',
                'description' => 'Site-wise shift coverage and guard allocation analysis',
            ],
        ];
    }

    /**
     * @return array<int, string>
     */
    public static function ids(): array
    {
        return array_column(self::all(), 'id');
    }
}
