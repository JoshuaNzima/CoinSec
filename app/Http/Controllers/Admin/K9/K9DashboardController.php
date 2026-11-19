<?php

namespace App\Http\Controllers\Admin\K9;

use App\Http\Controllers\Controller;
use App\Models\K9\K9Certification;
use App\Models\K9\K9Deployment;
use App\Models\K9\K9Dog;
use App\Models\K9\K9Handler;
use Inertia\Inertia;

/**
 * The K9 unit's dashboard.
 *
 * Every figure is a query, not a placeholder: the page previously rendered four
 * hardcoded zeros, so the unit had no way to see its own state. The two lists -
 * what is coming up, and what is about to lapse - are the two things an
 * operations officer needs to act on.
 */
class K9DashboardController extends Controller
{
    /** How far ahead the dashboard looks for a lapsing certification. */
    private const EXPIRY_WINDOW_DAYS = 60;

    /** How many rows each list on the dashboard shows. */
    private const LIST_LIMIT = 6;

    public function index(): \Inertia\Response
    {
        $monthStart = now()->startOfMonth();
        $monthEnd = now()->copy()->endOfMonth();

        $stats = [
            'dogs_total' => K9Dog::count(),
            'dogs_active' => K9Dog::whereIn('status', ['active', 'on_patrol'])->count(),
            'dogs_on_patrol' => K9Dog::where('status', 'on_patrol')->count(),
            'handlers_total' => K9Handler::count(),
            'handlers_active' => K9Handler::where('status', 'active')->count(),
            'deployments_month' => K9Deployment::whereBetween('starts_at', [$monthStart, $monthEnd])->count(),
            'deployments_active' => K9Deployment::where('status', 'active')->count(),
            'certifications_expiring' => K9Certification::expiringWithin(self::EXPIRY_WINDOW_DAYS)->count(),
            'certifications_expired' => K9Certification::expired()->count(),
        ];

        $upcoming = K9Deployment::with(['dog:id,name', 'handler:id,name', 'site:id,name', 'event:id,title'])
            ->where('starts_at', '>=', now())
            ->whereIn('status', ['planned', 'active'])
            ->orderBy('starts_at')
            ->limit(self::LIST_LIMIT)
            ->get()
            ->map(fn (K9Deployment $deployment) => [
                'id' => $deployment->id,
                'place' => $deployment->placeName(),
                'dog' => $deployment->dog?->name,
                'handler' => $deployment->handler?->name,
                'starts_at' => optional($deployment->starts_at)->toDateTimeString(),
                'status' => $deployment->status,
            ]);

        $expiringCertifications = K9Certification::with('dog:id,name')
            ->expiringWithin(self::EXPIRY_WINDOW_DAYS)
            ->orderBy('expires_at')
            ->limit(self::LIST_LIMIT)
            ->get()
            ->map(fn (K9Certification $certification) => [
                'id' => $certification->id,
                'dog_id' => $certification->k9_dog_id,
                'dog' => $certification->dog?->name,
                'name' => $certification->name,
                'expires_at' => optional($certification->expires_at)->toDateString(),
                'days_left' => $certification->expires_at
                    ? (int) now()->startOfDay()->diffInDays($certification->expires_at->startOfDay(), false)
                    : null,
            ]);

        return Inertia::render('K9/Dashboard', [
            'stats' => $stats,
            'upcoming' => $upcoming,
            'expiringCertifications' => $expiringCertifications,
            'expiryWindowDays' => self::EXPIRY_WINDOW_DAYS,
        ]);
    }
}
