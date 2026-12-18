<?php

namespace App\Http\Controllers\ZoneCommander;

use App\Http\Controllers\Controller;
use App\Models\Down;
use App\Models\Guards\Guard;
use App\Models\User;
use App\Models\Zone;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $zone = $user->zone_id
            ? Zone::query()->withCount(['sites', 'guards'])->find($user->zone_id)
            : null;
        $zones = collect($zone ? [[
            'id' => $zone->id,
            'name' => $zone->name,
            'site_count' => $zone->sites_count,
            'supervisor_count' => User::query()
                ->whereHas('roles', fn ($query) => $query->whereIn('name', ['supervisor', 'sergeant']))
                ->where('zone_id', $zone->id)
                ->where('status', 'active')
                ->count(),
            'guard_count' => $zone->guards_count,
            'status' => $zone->status ?? 'active',
        ]] : []);
        $zoneIds = $zones->pluck('id');

        // Get recent down resolutions
        $recentResolutions = Down::whereHas('clientSite', fn ($query) => $query->whereIn('zone_id', $zoneIds))
            ->whereNotNull('resolved_at')
            ->orderByDesc('resolved_at')
            ->limit(10)
            ->with(['guardRelation', 'clientSite'])
            ->get()
            ->map(function ($down) {
                return [
                    'id' => $down->id,
                    'guard_name' => $down->guardRelation?->name ?? 'Unknown',
                    'site_name' => $down->clientSite?->name ?? 'Unknown',
                    'resolved_at' => $down->resolved_at->toISOString(),
                    'incentive_preserved' => $down->incentive_preserved ?? false,
                ];
            });

        // Get stats
        $stats = [
            'total_zones' => $zones->count(),
            'active_supervisors' => User::query()
                ->whereHas('roles', fn ($query) => $query->whereIn('name', ['supervisor', 'sergeant']))
                ->whereIn('zone_id', $zoneIds)
                ->where('status', 'active')
                ->count(),
            'total_guards' => Guard::whereIn('zone_id', $zoneIds)->count(),
            'downs_resolved_today' => Down::whereHas('clientSite', fn ($query) => $query->whereIn('zone_id', $zoneIds))
                ->whereDate('resolved_at', today())
                ->count(),
            'incentives_preserved' => Down::whereHas('clientSite', fn ($query) => $query->whereIn('zone_id', $zoneIds))
                ->whereDate('resolved_at', today())
                ->where('incentive_preserved', true)
                ->count(),
        ];

        return Inertia::render('ZoneCommander/Profile', [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'avatar_url' => $user->avatar_path ? asset('storage/'.ltrim($user->avatar_path, '/')) : null,
                'role' => 'zone_commander',
                'employee_id' => $user->employee_id,
                'department' => $user->department,
                'created_at' => $user->created_at->toISOString(),
            ],
            'zones' => $zones,
            'recent_resolutions' => $recentResolutions,
            'stats' => $stats,
        ]);
    }
}
