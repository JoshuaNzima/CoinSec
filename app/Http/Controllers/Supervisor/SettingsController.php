<?php

namespace App\Http\Controllers\Supervisor;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    /**
     * Show the supervisor settings page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();
        $attendance = Setting::getAttendanceMethods();

        $notifications = Setting::getValue('user.notifications.' . $user->id, [
            'email' => true,
            'downs' => true,
            'incentives' => true,
        ]);

        if (!is_array($notifications)) {
            $notifications = ['email' => true, 'downs' => true, 'incentives' => true];
        }

        return Inertia::render('Supervisor/Settings', [
            'attendance' => [
                'requireSiteScan' => (bool) ($attendance['require_site_scan'] ?? false),
            ],
            'notifications' => $notifications,
            'isSergeant' => $user->hasRole('sergeant'),
        ]);
    }

    /**
     * Update the supervisor's notification preferences.
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'notifications' => 'sometimes|array',
            'notifications.email' => 'sometimes|boolean',
            'notifications.downs' => 'sometimes|boolean',
            'notifications.incentives' => 'sometimes|boolean',
        ]);

        $defaults = [
            'email' => true,
            'downs' => true,
            'incentives' => true,
        ];

        $notifications = array_merge($defaults, $validated['notifications'] ?? []);

        Setting::setValue('user.notifications.' . $user->id, $notifications, 'user');

        return back()->with('success', 'Settings saved successfully.');
    }
}
