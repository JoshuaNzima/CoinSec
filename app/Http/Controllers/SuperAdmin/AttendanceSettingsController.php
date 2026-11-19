<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;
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
}
