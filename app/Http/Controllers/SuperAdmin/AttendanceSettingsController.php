<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;

class AttendanceSettingsController extends Controller
{
    public function update(Request $request)
    {
        $request->validate([
            'auto_absent' => ['required', 'boolean'],
            'auto_present' => ['required', 'boolean'],
            'require_site_scan' => ['required', 'boolean'],
        ]);

        $autoAbsent = $request->boolean('auto_absent');
        $autoPresent = $request->boolean('auto_present');

        if ($autoAbsent && $autoPresent) {
            throw ValidationException::withMessages([
                'auto_present' => 'Choose either Auto-Present or Auto-Absent, not both.',
            ]);
        }

        Setting::setValue('attendance.methods', [
            'auto_absent' => $autoAbsent,
            'auto_present' => $autoPresent,
            'require_site_scan' => $request->boolean('require_site_scan'),
        ], 'attendance');

        return back()->with('success', 'Attendance methods updated.');
    }

    public function updateOperational(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'attendance.backdate.enabled' => ['required', 'boolean'],
            'attendance.backdate.cutoff' => ['required', 'date_format:H:i'],
            'attendance.alerts.overdue_checkout_hours' => ['required', 'integer', 'min:1', 'max:72'],
            'scanner.lock_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'scanner.require_gps' => ['required', 'boolean'],
            'scanner.site_radius_meters' => ['required', 'integer', 'min:1', 'max:5000'],
            'scanner.checkpoint_radius_meters' => ['required', 'integer', 'min:1', 'max:5000'],
            'scanner.recent_scans_hours' => ['required', 'integer', 'min:1', 'max:168'],
            'scanner.gps_mismatch_alert_threshold' => ['required', 'integer', 'min:1', 'max:100'],
            'scanner.gps_mismatch_alert_window_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
            'scanner.gps_accuracy_buffer_enabled' => ['required', 'boolean'],
            'scanner.gps_accuracy_max_meters' => ['required', 'numeric', 'min:1', 'max:1000'],
            'scanner.gps_accuracy_min_multiplier' => ['required', 'numeric', 'min:0', 'max:10'],
        ]);

        Setting::setValue(
            'system.operational',
            array_replace_recursive(Setting::getOperationalSettings(), $validated),
            'system',
        );

        return back()->with('success', 'Operational settings updated.');
    }
}
