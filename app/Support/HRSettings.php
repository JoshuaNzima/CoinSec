<?php

namespace App\Support;

use App\Models\Setting;

final class HRSettings
{
    public const KEY = 'hr.preferences';

    public const LEAVE_TYPES = [
        'off_day',
        'sick_leave',
        'annual_leave',
        'unpaid_leave',
        'maternity_leave',
        'paternity_leave',
        'bereavement_leave',
    ];

    public const DEFAULTS = [
        'probation_months' => null,
        'leave_type_max_days' => [
            'off_day' => null,
            'sick_leave' => null,
            'annual_leave' => null,
            'unpaid_leave' => null,
            'maternity_leave' => null,
            'paternity_leave' => null,
            'bereavement_leave' => null,
        ],
        'require_leave_reason' => false,
        'dashboard_window' => '30d',
        'employee_page_size' => 20,
        'roster_week_start' => 'monday',
    ];

    public static function all(): array
    {
        $stored = Setting::getValue(self::KEY, []);
        $stored = is_array($stored) ? $stored : [];
        $settings = array_replace(self::DEFAULTS, $stored);
        $leaveTypeMaxDays = is_array($stored['leave_type_max_days'] ?? null)
            ? $stored['leave_type_max_days']
            : [];

        foreach ([
            'annual_leave' => 'annual_leave_days',
            'sick_leave' => 'sick_leave_days',
        ] as $leaveType => $legacyKey) {
            if (! array_key_exists($leaveType, $leaveTypeMaxDays) && array_key_exists($legacyKey, $stored)) {
                $leaveTypeMaxDays[$leaveType] = $stored[$legacyKey];
            }
        }

        $settings['leave_type_max_days'] = array_replace(
            self::DEFAULTS['leave_type_max_days'],
            $leaveTypeMaxDays,
        );
        $settings['annual_leave_days'] = $settings['leave_type_max_days']['annual_leave'];
        $settings['sick_leave_days'] = $settings['leave_type_max_days']['sick_leave'];

        return $settings;
    }

    public static function save(array $settings): void
    {
        $settings = array_replace(self::DEFAULTS, $settings);
        unset($settings['annual_leave_days'], $settings['sick_leave_days']);

        Setting::setValue(self::KEY, $settings, 'hr');
    }
}
