<?php

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Support\HRSettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class HRSettingsController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('HR/Settings', [
            'settings' => HRSettings::all(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $rules = [
            'probation_months' => ['nullable', 'integer', 'min:0', 'max:24'],
            'leave_type_max_days' => ['sometimes', 'array:'.implode(',', HRSettings::LEAVE_TYPES)],
            'annual_leave_days' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:365'],
            'sick_leave_days' => ['sometimes', 'nullable', 'integer', 'min:0', 'max:365'],
            'require_leave_reason' => ['required', 'boolean'],
            'dashboard_window' => ['required', Rule::in(['7d', '30d', '90d'])],
            'employee_page_size' => ['required', Rule::in([10, 20, 50])],
            'roster_week_start' => ['required', Rule::in(['sunday', 'monday'])],
        ];

        foreach (HRSettings::LEAVE_TYPES as $leaveType) {
            $rules["leave_type_max_days.{$leaveType}"] = ['nullable', 'integer', 'min:0', 'max:365'];
        }

        $settings = $request->validate($rules);
        $leaveTypeMaxDays = array_replace(
            HRSettings::all()['leave_type_max_days'],
            $settings['leave_type_max_days'] ?? [],
        );
        if (! array_key_exists('leave_type_max_days', $settings)) {
            foreach ([
                'annual_leave' => 'annual_leave_days',
                'sick_leave' => 'sick_leave_days',
            ] as $leaveType => $legacyKey) {
                if (array_key_exists($legacyKey, $settings)) {
                    $leaveTypeMaxDays[$leaveType] = $settings[$legacyKey];
                }
            }
        }
        $settings['leave_type_max_days'] = $leaveTypeMaxDays;
        unset($settings['annual_leave_days'], $settings['sick_leave_days']);

        HRSettings::save($settings);

        return back()->with('success', 'HR settings saved.');
    }
}
