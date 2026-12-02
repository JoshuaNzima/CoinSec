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
        $settings = $request->validate([
            'probation_months' => ['nullable', 'integer', 'min:0', 'max:24'],
            'annual_leave_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'sick_leave_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'require_leave_reason' => ['required', 'boolean'],
            'dashboard_window' => ['required', Rule::in(['7d', '30d', '90d'])],
            'employee_page_size' => ['required', Rule::in([10, 20, 50])],
            'roster_week_start' => ['required', Rule::in(['sunday', 'monday'])],
        ]);

        HRSettings::save($settings);

        return back()->with('success', 'HR settings saved.');
    }
}
