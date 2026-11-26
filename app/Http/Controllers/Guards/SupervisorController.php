<?php

namespace App\Http\Controllers\Guards;

use App\Exceptions\AttendanceException;
use App\Http\Controllers\Controller;
use App\Models\Guards\{Guard, Attendance, ClientSite, Shift};
use App\Services\AttendanceService;
use App\Services\GuardScopingService;
use App\Services\SiteScanLockService;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response;

class SupervisorController extends Controller
{
    /** Columns `guards()` will sort on. Anything else falls back to `name`. */
    private const GUARD_LIST_SORTS = ['name', 'employee_id', 'status'];

    /** Page size for the guard list, and the bounds a request may ask for. */
    private const GUARD_LIST_PER_PAGE = 20;
    private const GUARD_LIST_MIN_PER_PAGE = 5;
    private const GUARD_LIST_MAX_PER_PAGE = 100;

    public function __construct(
        private readonly GuardScopingService $guardScopingService,
        private readonly SiteScanLockService $siteScanLockService,
        private readonly AttendanceService $attendanceService,
    ) {}

    /**
     * Get the guard query based on user role (supervisor or sergeant).
     * Delegates to GuardScopingService for unified logic.
     */
    protected function getManagedGuardQuery($user = null): \Illuminate\Database\Eloquent\Builder
    {
        return $this->guardScopingService->getManagedGuardQuery($user);
    }

    /**
     * Get guard IDs managed by the current user.
     * Delegates to GuardScopingService for unified logic.
     */
    protected function getManagedGuardIds($user = null): array
    {
        return $this->guardScopingService->getManagedGuardIds($user);
    }

    /**
     * Get user role type for the view.
     * Delegates to GuardScopingService for unified logic.
     */
    protected function getUserRoleType($user = null): string
    {
        return $this->guardScopingService->getRoleType($user);
    }

    public function attendance(Request $request): Response
    {
        $user = Auth::user();
        $date = $request->input('date', Carbon::today()->format('Y-m-d'));
        $status = $request->input('status');
        $search = $request->input('search');
        $guardIds = $this->getManagedGuardIds($user);

        $query = Attendance::whereDate('date', $date)
            ->whereIn('guard_id', $guardIds)
            ->with(['guardRelation', 'clientSite.client', 'supervisor']);

        if ($status) {
            $query->where('status', $status);
        }

        if ($search) {
            $query->whereHas('guardRelation', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('employee_id', 'like', "%{$search}%");
            });
        }

        $attendance = $query->orderBy('check_in_time', 'desc')
            ->paginate(20)
            ->through(fn($record) => [
                'id' => $record->id,
                'guard' => [
                    'id' => $record->guardRelation->id ?? null,
                    'name' => $record->guardRelation->name ?? 'Unknown',
                    'employee_id' => $record->guardRelation->employee_id ?? 'N/A',
                ],
                'site' => $record->clientSite ? [
                    'name' => $record->clientSite->name,
                    'client_name' => $record->clientSite->client?->name ?? 'Unknown',
                ] : null,
                'check_in_time' => $record->check_in_time ? Carbon::parse($record->check_in_time)->format('H:i') : null,
                'check_out_time' => $record->check_out_time ? Carbon::parse($record->check_out_time)->format('H:i') : null,
                'hours_worked' => $record->hours_worked,
                'overtime_hours' => $record->overtime_hours,
                'status' => $record->status,
                'supervisor' => $record->supervisor->name ?? 'Unknown',
                'notes' => trim(($record->check_in_notes ?? '') . ' ' . ($record->check_out_notes ?? '')),
            ]);

        // Single aggregated query for attendance stats instead of 4 separate COUNTs
        $statsQuery = Attendance::selectRaw("
                COUNT(*) as total,
                SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END) as late,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent
            ")
            ->whereDate('date', $date)
            ->whereIn('guard_id', $guardIds)
            ->first();

        return Inertia::render('Attendance/Index', [
            'mode' => 'supervisor',
            'attendance' => $attendance,
            'filters' => [
                'date' => $date,
                'status' => $status,
                'search' => $search,
            ],
            'stats' => [
                'total' => (int) ($statsQuery->total ?? 0),
                'present' => (int) ($statsQuery->present ?? 0),
                'late' => (int) ($statsQuery->late ?? 0),
                'absent' => (int) ($statsQuery->absent ?? 0),
            ],
            'activeScan' => $this->siteScanLockService->getActiveLock(Auth::id()),
            'roleType' => $this->getUserRoleType($user),
            'isSergeant' => $user->isSergeant(),
        ]);
    }

    // shifts() was removed in Phase 3 of the Supervisor Improvement Plan: it
    // rendered `Guards/Shifts/Index`, a page that does not exist, so
    // `supervisor.shifts` returned a 500 (break B2). The surface now lives in
    // App\Http\Controllers\Supervisor\ShiftController.

    public function checkIn(Request $request)
    {
        try {
            $result = $this->attendanceService->checkIn($request);
            return back()->with('success', $result['success']);
        } catch (AttendanceException $e) {
            return back()->withErrors($e->errors ?: ['message' => $e->getMessage()]);
        }
    }

    public function checkOut(Request $request)
    {
        try {
            $result = $this->attendanceService->checkOut($request);
            return back()->with('success', $result['success']);
        } catch (AttendanceException $e) {
            return back()->withErrors($e->errors ?: ['message' => $e->getMessage()]);
        }
    }

    public function bulkCheckIn(Request $request)
    {
        try {
            $result = $this->attendanceService->bulkCheckIn($request);
            return back()->with('success', $result['success']);
        } catch (AttendanceException $e) {
            return back()->withErrors($e->errors ?: ['message' => $e->getMessage()]);
        }
    }

    public function bulkCheckOut(Request $request)
    {
        try {
            $result = $this->attendanceService->bulkCheckOut($request);
            return back()->with('success', $result['success']);
        } catch (AttendanceException $e) {
            return back()->withErrors($e->errors ?: ['message' => $e->getMessage()]);
        }
    }

    public function manualAttendance(Request $request)
    {
        try {
            $result = $this->attendanceService->manualAttendance($request);
            return back()->with('success', $result['success']);
        } catch (AttendanceException $e) {
            return back()->withErrors($e->errors ?: ['message' => $e->getMessage()]);
        }
    }

    /**
     * Build the 6 guard-type stats blocks shared between overview() and analytics().
     * Uses a single aggregated SELECT with SUM(CASE...) instead of 6 separate COUNTs.
     */
    private function buildGuardStats($user): array
    {
        $query = $this->getManagedGuardQuery($user);
        $oneYearAgo = now()->subYear();

        $row = $query->selectRaw("
                SUM(CASE WHEN status = 'active' AND guard_type = 'permanent' THEN 1 ELSE 0 END) as active_permanent,
                SUM(CASE WHEN status = 'active' AND guard_type = 'reliever' THEN 1 ELSE 0 END) as active_reliever,
                SUM(CASE WHEN status = 'active' AND guard_type = 'standby' THEN 1 ELSE 0 END) as active_standby,
                SUM(CASE WHEN status = 'inactive' AND updated_at >= ? THEN 1 ELSE 0 END) as resigned_count,
                SUM(CASE WHEN status = 'dismissed' AND updated_at >= ? THEN 1 ELSE 0 END) as dismissed_count,
                SUM(CASE WHEN status = 'absconded' AND updated_at >= ? THEN 1 ELSE 0 END) as absconded_count
            ", [$oneYearAgo, $oneYearAgo, $oneYearAgo])
            ->first();

        // `color` is one of the `Components/ui/StatCard` accents and `icon` is a
        // lucide icon name rendered through `IconMapper`. Neither is an emoji:
        // the UI contract for this module forbids emoji as UI markers
        // (Supervisor Improvement Plan, sections 3.2 and 5.3).
        return [
            'active_guards' => [
                'label' => 'My Guards',
                'count' => (int) ($row->active_permanent ?? 0),
                'description' => 'Permanent',
                'color' => 'green',
                'badge' => 'Permanent',
                'icon' => 'Shield',
            ],
            'relief_guards' => [
                'label' => 'Relief Guards',
                'count' => (int) ($row->active_reliever ?? 0),
                'description' => 'Available',
                'color' => 'blue',
                'badge' => 'Reliever',
                'icon' => 'RefreshCw',
            ],
            'standby_guards' => [
                'label' => 'Standby Guards',
                'count' => (int) ($row->active_standby ?? 0),
                'description' => 'On Standby',
                'color' => 'cyan',
                'badge' => 'Standby',
                'icon' => 'Pause',
            ],
            'resigned' => [
                'label' => 'Resigned',
                'count' => (int) ($row->resigned_count ?? 0),
                'description' => 'Past 12 months',
                'color' => 'indigo',
                'badge' => 'Resigned',
                'icon' => 'ClipboardList',
            ],
            'dismissed' => [
                'label' => 'Dismissed',
                'count' => (int) ($row->dismissed_count ?? 0),
                'description' => 'Past 12 months',
                'color' => 'amber',
                'badge' => 'Dismissed',
                'icon' => 'AlertTriangle',
            ],
            'absconded' => [
                'label' => 'Absconded',
                'count' => (int) ($row->absconded_count ?? 0),
                'description' => 'Past 12 months',
                'color' => 'red',
                'badge' => 'Absconded',
                'icon' => 'XCircle',
            ],
        ];
    }

    /**
     * Get the attendance trend data for the past 7 days (filtered by supervisor).
     * Uses a single batch query instead of 21 individual queries (7 days × 3).
     */
    private function getAttendanceTrend($endDate, $supervisorGuardIds): array
    {
        $startDate = $endDate->copy()->subDays(6)->format('Y-m-d');
        $end = $endDate->format('Y-m-d');

        $totalActive = Guard::active()->whereIn('id', $supervisorGuardIds)->count();

        // One grouped query returning both totals and on-duty counts per day
        // (previously two nearly identical grouped queries).
        $rows = Attendance::query()->toBase()
            ->selectRaw("
                date,
                COUNT(*) as total,
                SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NULL THEN 1 ELSE 0 END) as on_duty
            ")
            ->whereBetween('date', [$startDate, $end])
            ->whereIn('guard_id', $supervisorGuardIds)
            ->groupBy('date')
            ->orderBy('date')
            ->get()
            ->keyBy('date');

        $trend = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = $endDate->copy()->subDays($i);
            $dateStr = $date->format('Y-m-d');
            $day = $rows->get($dateStr);
            $present = (int) ($day->total ?? 0);
            $trend[] = [
                'date' => $date->format('M d'),
                'present' => $present,
                'on_duty' => (int) ($day->on_duty ?? 0),
                'absent' => max(0, $totalActive - $present),
            ];
        }
        return $trend;
    }

    /**
     * Get the reliever availability trend data for the past 7 days (filtered by managed guards)
     */
    private function getRelieverTrend($endDate, $user): array
    {
        $managedGuardIds = $this->getManagedGuardIds($user);
        $trend = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = $endDate->copy()->subDays($i);
            $trend[] = [
                'date' => $date->format('M d'),
                'available' => Guard::active()
                    ->whereIn('id', $managedGuardIds)
                    ->where('guard_type', 'reliever')
                    ->whereDoesntHave('attendance', function($q) use ($date) {
                        $q->whereDate('date', $date);
                    })
                    ->count(),
            ];
        }
        return $trend;
    }

    public function guards(Request $request)
    {
        $user = Auth::user();
        $date = Carbon::today();
        $filters = $this->guardListFilters($request);

        // One page of the supervisor's own guard pool. The page reads
        // `guards.data` plus the paginator's own `current_page` / `last_page`
        // keys, so the query has to be paginated - handing the page a plain
        // array left the list blank and the pagination invisible.
        // Only today's attendance is eager-loaded, which keeps the row count
        // bounded instead of pulling every attendance row per guard in memory.
        $guards = $this->applyGuardListFilters($this->getManagedGuardQuery($user), $request, $date)
            ->with(['todayAttendance' => fn ($q) => $q->whereDate('date', $date)->with('clientSite')])
            ->orderBy($filters['sort'], $filters['dir'])
            ->paginate($filters['per_page'])
            ->withQueryString()
            ->through(function ($guard) {
                $attendance = $guard->todayAttendance->first();
                return [
                    'id' => $guard->id,
                    'employee_id' => $guard->employee_id,
                    'name' => $guard->name,
                    'phone' => $guard->phone,
                    'status' => $guard->status,
                    'guard_type' => $guard->guard_type ?? 'permanent',
                    'is_on_duty' => $guard->is_on_duty ?? false,
                    'attendance' => $attendance ? [
                        'id' => $attendance->id,
                        'check_in_time' => $attendance->check_in_time ? Carbon::parse($attendance->check_in_time)->format('H:i') : null,
                        'check_out_time' => $attendance->check_out_time ? Carbon::parse($attendance->check_out_time)->format('H:i') : null,
                        'status' => $attendance->status,
                        'site' => $attendance->clientSite?->name,
                        'hours_worked' => $attendance->hours_worked,
                    ] : null,
                ];
            });

        // KPI tiles for the page's StatGrid. Counted across the whole managed
        // pool rather than the visible page, so the figures do not change when
        // the caller moves to page 2.
        $statsQuery = $this->getManagedGuardQuery($user);
        $total = (clone $statsQuery)->count();
        $onDuty = (clone $statsQuery)->whereHas('todayAttendance', function ($q) use ($date) {
            $q->whereDate('date', $date)
              ->whereNotNull('check_in_time')
              ->whereNull('check_out_time');
        })->count();

        // Get sites based on user role — unified through GuardScopingService
        $managedClientIds = $this->guardScopingService->getManagedClientIds($user);
        $sites = ClientSite::active()
            ->when(!empty($managedClientIds), fn($q) => $q->whereIn('client_id', $managedClientIds))
            ->with('client')
            ->get()
            ->map(fn($site) => [
                'id' => $site->id,
                'name' => $site->name,
                'client_name' => $site->client?->name ?? 'Unknown',
                'full_name' => ($site->client?->name ?? 'Unknown') . ' - ' . $site->name,
            ]);

        return Inertia::render('Guards/Index', [
            'guards' => $guards,
            'sites' => $sites,
            'stats' => [
                'total' => $total,
                'active' => (clone $statsQuery)->where('status', 'active')->count(),
                'on_duty' => $onDuty,
                'off_duty' => max(0, $total - $onDuty),
            ],
            'filters' => $filters,
            'mode' => 'attendance-full',
            'activeScan' => $this->siteScanLockService->getActiveLock(Auth::id()),
            'roleType' => $this->getUserRoleType($user),
            'isSergeant' => $user->isSergeant(),
            'requireSiteScan' => \App\Models\Setting::requireSiteScan(),
        ]);
    }

    /**
     * The normalised list query for `guards()`, in the shape the page reads
     * back out of its `filters` prop. Every value is coercible and safe to
     * echo into the query string, so `Pagination` can carry it to page 2.
     *
     * @return array{search: string, status: string, guard_type: string, on_duty: bool, sort: string, dir: string, per_page: int}
     */
    private function guardListFilters(Request $request): array
    {
        $sort = (string) $request->input('sort', 'name');

        return [
            'search' => trim((string) $request->input('search', '')),
            'status' => (string) $request->input('status', ''),
            'guard_type' => (string) $request->input('guard_type', ''),
            'on_duty' => $request->boolean('on_duty'),
            'sort' => in_array($sort, self::GUARD_LIST_SORTS, true) ? $sort : 'name',
            'dir' => strtolower((string) $request->input('dir')) === 'desc' ? 'desc' : 'asc',
            'per_page' => max(self::GUARD_LIST_MIN_PER_PAGE, min((int) $request->input('per_page', self::GUARD_LIST_PER_PAGE), self::GUARD_LIST_MAX_PER_PAGE)),
        ];
    }

    /**
     * Apply the `guards()` filter set to a managed-guard query.
     *
     * Only columns the guard table actually carries are sorted on - a request
     * cannot order by an arbitrary column.
     */
    private function applyGuardListFilters(Builder $query, Request $request, Carbon $date): Builder
    {
        return $query
            ->where('status', 'active')
            ->when($request->input('search'), function (Builder $q, $search) {
                $q->where(function (Builder $qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when($request->input('status'), fn (Builder $q, $status) => $q->where('status', $status))
            ->when($request->input('guard_type'), fn (Builder $q, $type) => $q->where('guard_type', $type))
            ->when($request->boolean('on_duty'), fn (Builder $q) => $q->whereHas('todayAttendance', function ($a) use ($date) {
                $a->whereDate('date', $date)
                  ->whereNotNull('check_in_time')
                  ->whereNull('check_out_time');
            }));
    }

    public function overview(Request $request): Response
    {
        $user = Auth::user();
        $supervisorId = $user->id;
        $date = Carbon::today();
        $isSergeant = $user->isSergeant();

        // Guard Statistics with type breakdown — using shared method
        $supervisorGuardIds = $this->getManagedGuardIds($user);

        $stats = $this->buildGuardStats($user);

        // Today's attendance summary — single aggregated query instead of 4 separate COUNTs
        $attendanceTodayRow = Attendance::selectRaw("
                SUM(CASE WHEN status IN ('present','late') THEN 1 ELSE 0 END) as present,
                SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NULL THEN 1 ELSE 0 END) as on_duty,
                SUM(CASE WHEN check_in_time IS NOT NULL AND check_out_time IS NOT NULL THEN 1 ELSE 0 END) as completed,
                SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END) as absent
            ")
            ->whereDate('date', $date)
            ->whereIn('guard_id', $supervisorGuardIds)
            ->first();

        $attendanceToday = [
            'present' => (int) ($attendanceTodayRow->present ?? 0),
            'on_duty' => (int) ($attendanceTodayRow->on_duty ?? 0),
            'completed' => (int) ($attendanceTodayRow->completed ?? 0),
            'absent' => (int) ($attendanceTodayRow->absent ?? 0),
        ];

        // Analytics data - 7 day trends (filtered by supervisor)
        $attendanceTrend = $this->getAttendanceTrend($date, $supervisorGuardIds);

        // Shift statistics — single aggregated query instead of four separate COUNTs.
        $shiftTypeCounts = Shift::whereDate('date', $date)
            ->whereHas('guardRelation', fn($q) => $q->whereIn('id', $supervisorGuardIds))
            ->selectRaw("
                SUM(CASE WHEN shift_type = 'day' THEN 1 ELSE 0 END) as day_shifts,
                SUM(CASE WHEN shift_type = 'night' THEN 1 ELSE 0 END) as night_shifts,
                SUM(CASE WHEN shift_type = 'morning' THEN 1 ELSE 0 END) as morning_shifts,
                SUM(CASE WHEN shift_type = 'evening' THEN 1 ELSE 0 END) as evening_shifts
            ")
            ->first();

        $shiftStats = [
            ['type' => 'Day Shift', 'count' => (int) ($shiftTypeCounts->day_shifts ?? 0)],
            ['type' => 'Night Shift', 'count' => (int) ($shiftTypeCounts->night_shifts ?? 0)],
            ['type' => 'Morning', 'count' => (int) ($shiftTypeCounts->morning_shifts ?? 0)],
            ['type' => 'Evening', 'count' => (int) ($shiftTypeCounts->evening_shifts ?? 0)],
        ];

        return Inertia::render('Supervisor/Overview', [
            'stats' => $stats,
            'attendanceToday' => $attendanceToday,
            'attendanceTrend' => $attendanceTrend,
            'shiftStats' => $shiftStats,
            'activeGuards' => $this->getManagedGuardQuery($user)->where('status', 'active')->count(),
            'currentDate' => $date->format('l, F j, Y'),
            'roleType' => $this->getUserRoleType($user),
            'isSergeant' => $isSergeant,
        ]);
    }

    public function analytics(Request $request): Response
    {
        $user = Auth::user();
        $date = Carbon::today();
        $supervisorGuardIds = $this->getManagedGuardIds($user);

        // Stats — using shared method (supports both supervisor and sergeant)
        $stats = $this->buildGuardStats($user);

        // Guard Performance Metrics (30 days) — single aggregated query to eliminate N+1
        $thirtyDaysAgo = Carbon::today()->subDays(30)->format('Y-m-d');
        $today = Carbon::today()->format('Y-m-d');
        $sevenDaysAgo = Carbon::today()->subDays(7)->format('Y-m-d');
        $fourteenDaysAgo = Carbon::today()->subDays(14)->format('Y-m-d');

        // Use the managed guard query for performance data (supports both supervisor and sergeant)
        $managedQuery = $this->getManagedGuardQuery($user);
        $guardIds = (clone $managedQuery)->where('status', 'active')->pluck('id');

        $performanceRows = \Illuminate\Support\Facades\DB::table('guards as g')
            ->leftJoin('attendance as a', function ($join) use ($thirtyDaysAgo) {
                $join->on('a.guard_id', '=', 'g.id')
                     ->where('a.date', '>=', $thirtyDaysAgo);
            })
            ->whereIn('g.id', $guardIds)
            ->where('g.status', 'active')
            ->groupBy('g.id', 'g.name', 'g.employee_id')
            ->selectRaw('
                g.id,
                g.name,
                g.employee_id,
                COUNT(a.id) as total_days,
                SUM(CASE WHEN a.status IN (?, ?) THEN 1 ELSE 0 END) as present_count,
                SUM(CASE WHEN a.status = ? THEN 1 ELSE 0 END) as late_count,
                SUM(CASE WHEN a.status = ? THEN 1 ELSE 0 END) as absent_count,
                AVG(a.hours_worked) as avg_hours,
                AVG(CASE WHEN a.date >= ? THEN a.hours_worked ELSE NULL END) as last_7_avg,
                AVG(CASE WHEN a.date >= ? AND a.date < ? THEN a.hours_worked ELSE NULL END) as prev_7_avg
            ', ['present', 'late', 'late', 'absent', $sevenDaysAgo, $fourteenDaysAgo, $sevenDaysAgo])
            ->get();

        $guardPerformanceMetrics = $performanceRows
            ->map(function ($row) {
                $totalDays = (int) $row->total_days;
                $presentCount = (int) $row->present_count;
                $lateCount = (int) $row->late_count;
                $absentCount = (int) $row->absent_count;
                $avgHours = $totalDays > 0 ? round((float) ($row->avg_hours ?? 0), 1) : 0;
                $attendanceRate = $totalDays > 0 ? round(($presentCount / max($totalDays, 1)) * 100) : 0;

                $last7Avg = (float) ($row->last_7_avg ?? 0);
                $prev7Avg = (float) ($row->prev_7_avg ?? 0);

                $trend = 'stable';
                if ($last7Avg > $prev7Avg * 1.1) $trend = 'up';
                if ($last7Avg < $prev7Avg * 0.9) $trend = 'down';

                return [
                    'id' => (int) $row->id,
                    'name' => $row->name,
                    'employee_id' => $row->employee_id,
                    'attendance_rate' => $attendanceRate,
                    'late_count' => $lateCount,
                    'absent_count' => $absentCount,
                    'total_days' => $totalDays,
                    'avg_hours' => $avgHours,
                    'trend' => $trend,
                ];
            })
            ->sortByDesc('attendance_rate')
            ->values()
            ->toArray();

        // Relievers on duty — use managed query for role awareness
        $relieversOnDuty = (clone $managedQuery)
            ->where('status', 'active')
            ->where('guard_type', 'reliever')
            ->whereHas('todayAttendance', function($q) use ($date) {
                $q->whereDate('date', $date)
                  ->whereNotNull('check_in_time')
                  ->whereNull('check_out_time');
            })
            ->with(['todayAttendance' => function($q) use ($date) {
                $q->whereDate('date', $date);
            }, 'todayAttendance.clientSite'])
            ->get()
            ->map(function($guard) use ($date) {
                $attendance = $guard->todayAttendance->where('date', $date->format('Y-m-d'))->first();
                return [
                    'id' => $guard->id,
                    'name' => $guard->name,
                    'site_name' => $attendance?->clientSite?->name ?? 'Unknown',
                    'on_duty' => true,
                ];
            });

        // Trends
        $attendanceTrend = $this->getAttendanceTrend($date, $supervisorGuardIds);
        $relieverTrend = $this->getRelieverTrend($date, $user);

        // Site Coverage Status — use managed guard IDs for role awareness
        $siteAttendance = Attendance::whereDate('date', $date)
            ->whereNotNull('check_in_time')
            ->whereNull('check_out_time')
            ->whereIn('guard_id', $supervisorGuardIds)
            ->with('guardRelation', 'clientSite.client')
            ->get()
            ->groupBy('client_site_id');

        // Site coverage must always be constrained: without scoping, a user with
        // an empty client scope would see every active site system-wide.
        $managedClientIds = $this->guardScopingService->getManagedClientIds($user);
        $checkedInSiteIds = $siteAttendance->keys()->all();
        if (empty($managedClientIds) && empty($checkedInSiteIds)) {
            $siteCoverageStatus = [];
        } else {
        $siteCoverageStatus = ClientSite::active()
            ->where(function ($q) use ($managedClientIds, $checkedInSiteIds) {
                if (!empty($managedClientIds)) {
                    $q->whereIn('client_id', $managedClientIds);
                }
                // Also include any sites where the user's guards checked in today
                if (!empty($checkedInSiteIds)) {
                    $q->orWhereIn('id', $checkedInSiteIds);
                }
            })
            ->with(['client'])
            ->get()
            ->map(function ($site) use ($siteAttendance) {
                $attendancesAtSite = $siteAttendance->get($site->id, collect());
                $requiredGuards = $site->required_guards ?? 1;
                $checkedInCount = $attendancesAtSite->count();
                $coveragePercentage = $requiredGuards > 0 ? round(($checkedInCount / $requiredGuards) * 100) : 0;
                
                $status = 'uncovered';
                if ($coveragePercentage >= 100) $status = 'covered';
                elseif ($coveragePercentage > 0) $status = 'partial';
                
                return [
                    'site_id' => $site->id,
                    'site_name' => $site->name,
                    'client_name' => $site->client?->name ?? 'Unknown',
                    'required_guards' => $requiredGuards,
                    'checked_in_guards' => $checkedInCount,
                    'coverage_percentage' => $coveragePercentage,
                    'status' => $status,
                    'latitude' => $site->latitude ? (float) $site->latitude : null,
                    'longitude' => $site->longitude ? (float) $site->longitude : null,
                    'guards_on_site' => $attendancesAtSite->map(fn($att) => [
                        'id' => $att->guardRelation?->id,
                        'name' => $att->guardRelation?->name ?? 'Unknown',
                        'check_in_time' => $att->check_in_time ? Carbon::parse($att->check_in_time)->format('H:i') : null,
                    ])->values()->toArray(),
                ];
            })
            ->sortBy('coverage_percentage')
            ->values()
            ->toArray();
        }

        return Inertia::render('Supervisor/Analytics', [
            'stats' => $stats,
            'guardPerformanceMetrics' => $guardPerformanceMetrics,
            'relieversOnDuty' => $relieversOnDuty,
            'attendanceTrend' => $attendanceTrend,
            'relieverTrend' => $relieverTrend,
            'siteCoverageStatus' => $siteCoverageStatus,
        ]);
    }

    /**
     * Show guard details
     */
    public function showGuard(Guard $guard): Response
    {
        $user = Auth::user();
        
        abort_unless(in_array($guard->status, Guard::ACTIVE_STATUSES, true), 404);

        // Check if the supervisor manages this guard
        $managedGuardIds = $this->getManagedGuardIds($user);
        if (!in_array($guard->id, $managedGuardIds)) {
            abort(403, 'You do not have permission to view this guard.');
        }

        $guard->load(['currentAssignmentRelation.site.client', 'supervisor', 'grade', 'zone']);

        // Get recent attendance (last 30 days)
        $recentAttendance = Attendance::where('guard_id', $guard->id)
            ->whereDate('date', '>=', Carbon::today()->subDays(30))
            ->orderBy('date', 'desc')
            ->get()
            ->map(fn($att) => [
                'id' => $att->id,
                'date' => $att->date?->format('Y-m-d'),
                'check_in_time' => $att->check_in_time ? Carbon::parse($att->check_in_time)->format('H:i') : null,
                'check_out_time' => $att->check_out_time ? Carbon::parse($att->check_out_time)->format('H:i') : null,
                'status' => $att->status,
                'hours_worked' => $att->hours_worked,
                'site_name' => $att->clientSite?->name,
            ]);

        return Inertia::render('Supervisor/GuardShow', [
            'guard' => [
                'id' => $guard->id,
                'employee_id' => $guard->employee_id,
                'name' => $guard->name,
                'phone' => $guard->phone,
                'email' => $guard->email,
                'status' => $guard->status,
                'guard_type' => $guard->guard_type ?? 'permanent',
                'hire_date' => $guard->hire_date?->format('Y-m-d'),
                'supervisor' => $guard->supervisor?->name,
                'grade' => $guard->grade?->name,
                'zone' => $guard->zone?->name,
                'current_assignment' => $guard->currentAssignmentRelation ? [
                    'site_name' => $guard->currentAssignmentRelation->site?->name,
                    'client_name' => $guard->currentAssignmentRelation->site?->client?->name,
                    'start_date' => $guard->currentAssignmentRelation->start_date?->format('Y-m-d'),
                ] : null,
            ],
            'recentAttendance' => $recentAttendance,
            'roleType' => $this->getUserRoleType($user),
            'isSergeant' => $user->isSergeant(),
        ]);
    }

    /**
     * Attendance status summary grouped by status for a date range.
     * Shared by the reports screen, PDF export and email export.
     */
    private function attendanceRangeSummary(array $guardIds, string $from, string $to): array
    {
        return Attendance::whereIn('guard_id', $guardIds)
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status')
            ->toArray();
    }

    /**
     * Full attendance record rows mapped for PDF/email exports.
     * Shared builder keeps screen and export data from drifting apart.
     */
    private function attendanceExportRecords(array $guardIds, string $from, string $to): array
    {
        return Attendance::whereIn('guard_id', $guardIds)
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->with(['guardRelation', 'clientSite.client'])
            ->orderBy('date', 'desc')
            ->get()
            ->map(fn($record) => [
                'date' => $record->date?->format('Y-m-d'),
                'guard_name' => $record->guardRelation?->name ?? 'Unknown',
                'site_name' => $record->clientSite?->name ?? 'N/A',
                'check_in' => $record->check_in_time ? Carbon::parse($record->check_in_time)->format('H:i') : null,
                'check_out' => $record->check_out_time ? Carbon::parse($record->check_out_time)->format('H:i') : null,
                'hours' => $record->hours_worked,
                'status' => $record->status,
            ])
            ->toArray();
    }

    /**
     * Reports page for supervisor
     */
    public function reports(Request $request): Response
    {
        $user = Auth::user();
        $supervisorGuardIds = $this->getManagedGuardIds($user);

        // Date range from query params, default to last 30 days
        $to = $request->input('to', Carbon::today()->format('Y-m-d'));
        $from = $request->input('from', Carbon::parse($to)->subDays(30)->format('Y-m-d'));
        $date = Carbon::today();

        // Attendance summary for the range (shared builder)
        $attendanceSummary = $this->attendanceRangeSummary($supervisorGuardIds, $from, $to);

        // Guards with most absences in the range — single GROUP BY count query
        // instead of loading every guard plus their absent attendances into memory.
        $absenceLeaders = Attendance::query()
            ->join('guards', 'guards.id', '=', 'attendance.guard_id')
            ->whereIn('attendance.guard_id', $supervisorGuardIds)
            ->whereBetween('attendance.date', [$from, $to])
            ->where('attendance.status', 'absent')
            ->where('guards.status', 'active')
            ->selectRaw('guards.id, guards.name, guards.employee_id, COUNT(*) as absent_count')
            ->groupBy('guards.id', 'guards.name', 'guards.employee_id')
            ->orderByDesc('absent_count')
            ->limit(5)
            ->get()
            ->map(fn($row) => [
                'id' => (int) $row->id,
                'name' => $row->name,
                'employee_id' => $row->employee_id,
                'absent_count' => (int) $row->absent_count,
            ])
            ->values()
            ->toArray();

        // Full attendance records for the period (paginated)
        $attendanceRecords = Attendance::whereIn('guard_id', $supervisorGuardIds)
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->with(['guardRelation', 'clientSite.client', 'supervisor'])
            ->orderBy('date', 'desc')
            ->orderBy('check_in_time', 'desc')
            ->paginate(50)
            ->through(fn($record) => [
                'id' => $record->id,
                'date' => $record->date?->format('Y-m-d'),
                'guard_name' => $record->guardRelation->name ?? 'Unknown',
                'employee_id' => $record->guardRelation->employee_id ?? 'N/A',
                'site_name' => $record->clientSite?->name ?? 'N/A',
                'client_name' => $record->clientSite?->client?->name ?? 'N/A',
                'check_in' => $record->check_in_time ? Carbon::parse($record->check_in_time)->format('H:i') : null,
                'check_out' => $record->check_out_time ? Carbon::parse($record->check_out_time)->format('H:i') : null,
                'hours' => $record->hours_worked,
                'status' => $record->status,
                'supervisor' => $record->supervisor->name ?? 'Unknown',
            ]);

        // Site coverage stats — unified through GuardScopingService
        $managedClientIds = $this->guardScopingService->getManagedClientIds($user);
        $sitesCount = ClientSite::active()
            ->when(!empty($managedClientIds), fn($q) => $q->whereIn('client_id', $managedClientIds))
            ->count();

        $todayAttendanceCount = Attendance::whereDate('date', $date)
            ->whereIn('guard_id', $supervisorGuardIds)
            ->whereNotNull('check_in_time')
            ->count();

        // Phase 4 consolidation: render the unified Reports page in supervisor mode.
        return Inertia::render('Reports/Index', [
            'mode' => 'supervisor',
            'attendanceSummary' => $attendanceSummary,
            'absenceLeaders' => $absenceLeaders,
            'attendanceRecords' => $attendanceRecords,
            'sitesCount' => $sitesCount,
            'todayAttendanceCount' => $todayAttendanceCount,
            'totalGuards' => count($supervisorGuardIds),
            'dateRange' => ['from' => $from, 'to' => $to],
            'roleType' => $this->getUserRoleType($user),
            'isSergeant' => $user->isSergeant(),
        ]);
    }

    /**
     * Export attendance report as PDF
     */
    public function reportsPdf(Request $request)
    {
        $user = Auth::user();
        $supervisorGuardIds = $this->getManagedGuardIds($user);

        $to = $request->input('to', Carbon::today()->format('Y-m-d'));
        $from = $request->input('from', Carbon::parse($to)->subDays(30)->format('Y-m-d'));

        $attendanceSummary = $this->attendanceRangeSummary($supervisorGuardIds, $from, $to);
        $attendanceRecords = $this->attendanceExportRecords($supervisorGuardIds, $from, $to);

        $pdf = Pdf::loadView('pdfs.attendance-report', [
            'from' => $from,
            'to' => $to,
            'summary' => $attendanceSummary,
            'records' => $attendanceRecords,
            'generatedAt' => now()->format('Y-m-d H:i'),
            'supervisorName' => $user->name,
        ]);

        return $pdf->download("attendance-report-{$from}-to-{$to}.pdf");
    }

    /**
     * Export attendance report as CSV
     */
    public function reportsCsv(Request $request)
    {
        $user = Auth::user();
        $supervisorGuardIds = $this->getManagedGuardIds($user);

        $to = $request->input('to', Carbon::today()->format('Y-m-d'));
        $from = $request->input('from', Carbon::parse($to)->subDays(30)->format('Y-m-d'));

        $records = Attendance::whereIn('guard_id', $supervisorGuardIds)
            ->whereDate('date', '>=', $from)
            ->whereDate('date', '<=', $to)
            ->with(['guardRelation', 'clientSite.client'])
            ->orderBy('date', 'desc')
            ->get()
            ->map(fn($record) => [
                $record->date?->format('Y-m-d'),
                $record->guardRelation->name ?? 'Unknown',
                $record->guardRelation->employee_id ?? 'N/A',
                $record->clientSite?->name ?? 'N/A',
                $record->clientSite?->client?->name ?? 'N/A',
                $record->check_in_time ? Carbon::parse($record->check_in_time)->format('H:i') : '',
                $record->check_out_time ? Carbon::parse($record->check_out_time)->format('H:i') : '',
                $record->hours_worked ?? 0,
                $record->status,
            ]);

        $headers = ['Date', 'Guard Name', 'Employee ID', 'Site', 'Client', 'Check In', 'Check Out', 'Hours', 'Status'];
        // $records is an Illuminate Collection; convert to array and prepend the header row.
        $rows = $records->prepend($headers)->values()->all();

        $callback = function () use ($rows) {
            $file = fopen('php://output', 'w');
            // BOM for Excel compatibility
            fwrite($file, "\xEF\xBB\xBF");
            foreach ($rows as $row) {
                fputcsv($file, $row);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => "attachment; filename=attendance-report-{$from}-to-{$to}.csv",
        ]);
    }

    /**
     * Email attendance report
     */
    public function reportsEmail(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'from' => 'required|date',
            'to' => 'required|date|after_or_equal:from',
        ]);

        $user = Auth::user();
        $supervisorGuardIds = $this->getManagedGuardIds($user);

        $attendanceSummary = $this->attendanceRangeSummary($supervisorGuardIds, $validated['from'], $validated['to']);
        $attendanceRecords = $this->attendanceExportRecords($supervisorGuardIds, $validated['from'], $validated['to']);

        $pdf = Pdf::loadView('pdfs.attendance-report', [
            'from' => $validated['from'],
            'to' => $validated['to'],
            'summary' => $attendanceSummary,
            'records' => $attendanceRecords,
            'generatedAt' => now()->format('Y-m-d H:i'),
            'supervisorName' => $user->name,
        ]);

        Mail::send([], [], function ($message) use ($validated, $user, $pdf) {
            $message->to($validated['email'])
                ->subject("Attendance Report ({$validated['from']} to {$validated['to']})")
                ->from(config('mail.from.address'), config('mail.from.name'))
                ->replyTo($user->email, $user->name)
                ->attachData($pdf->output(), "attendance-report-{$validated['from']}-to-{$validated['to']}.pdf", [
                    'mime' => 'application/pdf',
                ]);
        });

        return back()->with('success', 'Report sent to ' . $validated['email']);
    }
}
