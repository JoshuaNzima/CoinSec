<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Guards\{Guard, Attendance, Client, ClientSite, Shift};
use App\Models\ClientPayment;
use App\Models\User;
use App\Models\Core\Module;
use App\Models\Approval;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use App\Services\OperationalAnalyticsService;
use App\Services\KpiAggregationService;
use App\Services\FinanceMetricsService;
use App\Models\ScanTag;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Carbon;

class DashboardController extends Controller
{
    public function __construct(
        private readonly KpiAggregationService $kpis,
        private readonly FinanceMetricsService $financeMetrics,
    ) {}

    public function index(): \Inertia\Response
    {
        return Inertia::render('Admin/Dashboard', $this->overviewData());
    }

    public function operations(): \Inertia\Response
    {
        return Inertia::render('Admin/Operations', $this->operationsData());
    }

    public function hrMetrics(): \Inertia\Response
    {
        return Inertia::render('Admin/HrMetrics', [
            'kpis' => $this->kpis->adminHrKpis(),
            'auth' => $this->authData(),
        ]);
    }

    public function financeSnapshot(): \Inertia\Response
    {
        return Inertia::render('Admin/FinanceSnapshot', $this->financeSnapshotData());
    }

    public function controlRoomSnapshot(): \Inertia\Response
    {
        return Inertia::render('Admin/ControlRoomSnapshot', $this->controlRoomSnapshotData());
    }

    public function assetsOverview(): \Inertia\Response
    {
        return Inertia::render('Admin/AssetsOverview', [
            'kpis' => ['administration' => $this->kpis->adminAssetsKpis()],
            'auth' => $this->authData(),
        ]);
    }

    public function incentivesTab(): \Inertia\Response
    {
        return Inertia::render('Admin/IncentivesTab', [
            'kpis' => $this->kpis->adminIncentiveKpis(),
            'auth' => $this->authData(),
        ]);
    }

    public function analytics(): \Inertia\Response
    {
        return Inertia::render('Admin/Analytics', $this->analyticsData());
    }

    private function overviewData(): array
    {
        $today = today();
        $modules = Module::orderBy('sort_order')->get()->map(fn($m) => [
            'name' => $m->name,
            'display_name' => $m->display_name,
            'is_active' => $m->is_active,
            'color' => $m->color,
            'icon' => $m->icon,
        ]);
        $approvalsPending = (int) Approval::where('status', 'pending')->count();
        $paymentMetrics = $this->kpis->paymentsSummary();
        $recognizedRevenueYtd = $this->recognizedRevenueYtd();
        $stats = $this->overviewStats($today);

        return [
            'stats' => $stats,
            'ops_analytics' => $this->operationalAnalytics($today),
            'modules' => $modules,
            'recentActivity' => $this->getRecentActivity(),
            'attendanceTrend' => $this->kpis->attendanceTrend(),
            'coverageSummary' => $this->coverageSummary($today),
            'kpis' => $this->kpis->adminFinanceKpis($recognizedRevenueYtd),
            'paymentsSummary' => $this->paymentsSummaryPayload($paymentMetrics),
            'recognizedRevenueYtd' => $recognizedRevenueYtd,
            'systemHealth' => $this->systemHealth(),
            'approvalsPending' => $approvalsPending,
            'auth' => $this->authData(),
        ];
    }

    private function operationsData(): array
    {
        $today = today();
        $stats = $this->operationsStats($today);

        return [
            'stats' => $stats,
            'ops_analytics' => $this->operationalAnalytics($today),
            'attendanceTrend' => $this->kpis->attendanceTrend(),
            'coverageSummary' => $this->coverageSummary($today),
            'topGuards' => $this->getTopGuards(),
            'kpis' => $this->kpis->adminOperationsKpis($stats),
            'auth' => $this->authData(),
        ];
    }

    private function financeSnapshotData(): array
    {
        $recognizedRevenueYtd = $this->recognizedRevenueYtd();
        $paymentMetrics = $this->kpis->paymentsSummary();

        return [
            'kpis' => $this->kpis->adminFinanceKpis($recognizedRevenueYtd),
            'paymentsSummary' => $this->paymentsSummaryPayload($paymentMetrics),
            'invoicesSummary' => $this->financeMetrics->invoicesSummary(),
            'expensesSummary' => $this->financeMetrics->expensesSummary(),
            'recognizedRevenueYtd' => $recognizedRevenueYtd,
            'auth' => $this->authData(),
        ];
    }

    private function controlRoomSnapshotData(): array
    {
        $today = today();
        $onDutyToday = $this->onDutyCount($today);
        $todayScansCount = ScanTag::whereDate('created_at', $today)->count();

        return [
            'stats' => ['on_duty_today' => $onDutyToday],
            'ops_analytics' => $this->operationalAnalytics($today),
            'recentQrScans' => $this->getRecentQrScans(),
            'kpis' => [
                'control_room' => $this->kpis->adminControlRoomKpis($onDutyToday, $todayScansCount, $today),
            ],
            'auth' => $this->authData(),
        ];
    }

    private function analyticsData(): array
    {
        $today = today();
        $stats = $this->analyticsStats($today);

        return [
            'stats' => $stats,
            'coverageSummary' => $this->coverageSummary($today),
            'kpis' => ['cross_module' => $this->kpis->adminAnalyticsKpis($stats)],
            'auth' => $this->authData(),
        ];
    }

    private function overviewStats(Carbon $today): array
    {
        return [
            'total_guards' => Guard::count(),
            'active_guards' => Guard::where('status', 'active')->count(),
            'on_duty_today' => $this->onDutyCount($today),
            'total_users' => User::count(),
            'active_clients' => Client::where('status', 'active')->count(),
            'total_sites' => ClientSite::count(),
            'shifts_today' => Shift::whereDate('date', $today)->count(),
            'attendance_rate' => $this->calculateAttendanceRate($today),
        ];
    }

    private function operationsStats(Carbon $today): array
    {
        return [
            'total_guards' => Guard::count(),
            'active_guards' => Guard::where('status', 'active')->count(),
            'on_duty_today' => $this->onDutyCount($today),
            'attendance_rate' => $this->calculateAttendanceRate($today),
        ];
    }

    private function analyticsStats(Carbon $today): array
    {
        return [
            'active_guards' => Guard::where('status', 'active')->count(),
            'on_duty_today' => $this->onDutyCount($today),
            'shifts_today' => Shift::whereDate('date', $today)->count(),
            'attendance_rate' => $this->calculateAttendanceRate($today),
        ];
    }

    private function onDutyCount(Carbon $today): int
    {
        return Attendance::whereDate('date', $today)
            ->onDutyNow()
            ->count();
    }

    private function coverageSummary(Carbon $today): array
    {
        // What the active sites need, not the zone total: zones are 0 for any site outside one.
        $totalRequiredGuards = (int) ClientSite::where('status', 'active')->sum('required_guards');
        $guardsDeployedToday = (int) Attendance::whereDate('date', $today)
            ->attended()
            ->distinct('guard_id')
            ->count('guard_id');
        $totalSites = (int) ClientSite::where('status', 'active')->count();
        $sitesCoveredToday = (int) Attendance::whereDate('date', $today)
            ->attended()
            ->whereNotNull('client_site_id')
            ->distinct('client_site_id')
            ->count('client_site_id');

        return [
            'guards_deployed_today' => $guardsDeployedToday,
            'guards_required_total' => $totalRequiredGuards,
            'sites_covered_today' => $sitesCoveredToday,
            'sites_total' => $totalSites,
            'guards_coverage_pct' => $totalRequiredGuards > 0
                ? round(($guardsDeployedToday / $totalRequiredGuards) * 100, 1)
                : 0,
            'sites_coverage_pct' => $totalSites > 0 ? round(($sitesCoveredToday / $totalSites) * 100, 1) : 0,
        ];
    }

    private function recognizedRevenueYtd(): float
    {
        return (float) ClientPayment::where('year', now()->year)
            ->where('month', '<=', now()->month)
            ->sum('amount_paid');
    }

    private function paymentsSummaryPayload(array $paymentMetrics): array
    {
        return [
            'total_clients' => $paymentMetrics['total_clients'],
            'clients_with_outstanding' => $paymentMetrics['clients_with_outstanding'],
            'outstanding_value' => $paymentMetrics['outstanding_value'],
            'collection_rate' => $paymentMetrics['collection_rate'],
        ];
    }

    private function operationalAnalytics($today): array
    {
        return app(OperationalAnalyticsService::class)->getSummary($today->toDateString());
    }

    private function systemHealth(): array
    {
        $health = [
            'database' => 'unavailable',
            'cache' => 'unavailable',
            'queue' => config('queue.default') ?: 'default',
            'storage' => null,
        ];

        try {
            DB::connection()->getPdo();
            $health['database'] = 'healthy';
        } catch (\Throwable $e) {
            $health['database'] = 'error';
        }
        try {
            $key = 'health_ping_' . uniqid();
            Cache::put($key, 'ok', 5);
            $health['cache'] = Cache::get($key) === 'ok' ? 'healthy' : 'error';
            Cache::forget($key);
        } catch (\Throwable $e) {
            $health['cache'] = 'error';
        }
        try {
            $root = base_path();
            $free = @disk_free_space($root);
            $total = @disk_total_space($root);
            $health['storage'] = ($free !== false && $total !== false && $total > 0)
                ? (int) round((($total - $free) / $total) * 100)
                : null;
        } catch (\Throwable $e) {
            $health['storage'] = null;
        }

        return $health;
    }

    private function authData(): array
    {
        $user = auth()->user();

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->getRoleNames()->all() ?: ['admin'],
                'permissions' => $user->getAllPermissions()->pluck('name')->all(),
            ],
        ];
    }

    /**
     * Guards who attended, as a share of the guards ROSTERED to work that day. This used to
     * divide by every active guard, so the guards who were off that day counted as absent and
     * a fully staffed day could never read 100%.
     */
    private function calculateAttendanceRate(Carbon $date): float
    {
        return (float) (app(\App\Services\Roster\AttendanceLedger::class)->forDay($date)['rate'] ?? 0);
    }

    private function getRecentActivity(): array
    {
        $activities = [];

        // Recent Check-ins
        $recentCheckIns = Attendance::whereDate('created_at', today())
            ->with('guardRelation')
            ->latest()
            ->take(5)
            ->get();

        foreach ($recentCheckIns as $attendance) {
            $activities[] = [
                'id' => 'check-in-' . $attendance->id,
                'type' => 'check_in',
                'message' => "{$attendance->guardRelation->name} checked in",
                'time' => $attendance->created_at->diffForHumans(),
                'icon' => 'LogIn',
                'color' => 'green',
            ];
        }

        // Recent User Logins (if you track this)
        // Add more activity types as needed

        return collect($activities)->sortByDesc('time')->take(10)->values()->toArray();
    }

    private function getTopGuards(): array
    {
        return Guard::active()
            ->withCount(['attendance' => function ($q) {
                $q->whereYear('date', now()->year)
                    ->whereMonth('date', now()->month)
                    ->attended();
            }])
            ->orderBy('attendance_count', 'desc')
            ->take(5)
            ->get()
            ->map(fn ($guard) => [
                'name' => $guard->name,
                'employee_id' => $guard->employee_id,
                'attendance_count' => $guard->attendance_count,
            ])
            ->toArray();
    }

    /**
     * Get recent QR scans for Control Room tab
     */
    private function getRecentQrScans(): array
    {
        try {
            return ScanTag::with(['checkpointScan.supervisor'])
                ->orderBy('created_at', 'desc')
                ->limit(10)
                ->get()
                ->map(function ($tag) {
                    $tags = $tag->tags ?? [];
                    return [
                        'id' => $tag->id,
                        'supervisor_name' => $tags['supervisor_name']
                            ?? $tag->checkpointScan?->supervisor?->name
                            ?? 'Unknown',
                        'site_name' => $tags['site_name'] ?? 'Unknown',
                        'client_name' => $tags['client_name'] ?? '',
                        'checkpoint_name' => $tags['checkpoint_name'] ?? '',
                        'scanned_at' => $tags['scanned_at'] ?? $tag->created_at?->toIso8601String(),
                        'location_quality' => $tags['location_quality'] ?? 'unknown',
                        'location_verified' => $tags['location_verified'] ?? false,
                        'gps_distance' => $tags['gps_distance_m'] ?? null,
                    ];
                })
                ->toArray();
        } catch (\Throwable $e) {
            Log::warning('Failed to load recent QR scans: ' . $e->getMessage());

            return [];
        }
    }
}
