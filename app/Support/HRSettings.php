<?php

namespace App\Support;

use App\Models\Setting;

final class HRSettings
{
    public const KEY = 'hr.preferences';

    public const DEFAULTS = [
        'probation_months' => null,
        'annual_leave_days' => null,
        'sick_leave_days' => null,
        'require_leave_reason' => false,
        'dashboard_window' => '30d',
        'employee_page_size' => 20,
        'roster_week_start' => 'monday',
    ];

    public static function all(): array
    {
        $stored = Setting::getValue(self::KEY, []);

        return array_replace(self::DEFAULTS, is_array($stored) ? $stored : []);
    }

    public static function save(array $settings): void
    {
        Setting::setValue(self::KEY, array_replace(self::DEFAULTS, $settings), 'hr');
    }
}
