<?php

namespace App\Http\Controllers\ZoneCommander;

use App\Http\Controllers\Controller;
use App\Models\Guards\Attendance;
use App\Models\Guards\CheckpointScan;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Down;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ReportController extends Controller
{
    /**
     * Phase 4 consolidation: render the unified Reports page in
     * zone-commander mode. The zone quick stats (attendance this month,
     * patrol scans this week, open downs) feed the zone-commander stat
     * cards on the unified page; the shared custom report generator is
     * available below them (backend applies zone scoping on generate).
     */
    public function index()
    {
        $user = Auth::user();

        $attendanceSummary = Attendance::whereHas('clientSite', function($q) use ($user) {
                $q->where('zone_id', $user->zone_id);
            })
            ->thisMonth()
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count','status');

        $patrolsThisWeek = CheckpointScan::whereHas('checkpoint.clientSite', function($q) use ($user) {
                $q->where('zone_id', $user->zone_id);
            })
            ->whereBetween('scanned_at', [now()->startOfWeek(), now()->endOfWeek()])
            ->count();

        $downsOpen = Down::whereHas('clientSite', function($q) use ($user) {
                $q->where('zone_id', $user->zone_id);
            })
            ->where('status', '!=', 'resolved')
            ->count();

        $guards = Guard::query()
            ->where('status', 'active')
            ->select(['id', 'name'])
            ->orderBy('name')
            ->get();

        $sites = ClientSite::query()
            ->select(['id', 'name'])
            ->orderBy('name')
            ->get();

        return Inertia::render('Reports/Index', [
            'mode' => 'zone-commander',
            'reportTypes' => [
                ['id' => 'attendance', 'name' => 'Attendance Report'],
                ['id' => 'shifts', 'name' => 'Shifts Report'],
                ['id' => 'guard_performance', 'name' => 'Guard Performance'],
                ['id' => 'site_coverage', 'name' => 'Site Coverage'],
            ],
            'guards' => $guards,
            'sites' => $sites,
            // Zone-commander quick-report cards
            'attendanceSummary' => $attendanceSummary,
            'patrolsThisWeek' => $patrolsThisWeek,
            'downsOpen' => $downsOpen,
        ]);
    }
}
