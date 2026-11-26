<?php

namespace App\Http\Controllers\Guards;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardGrade;
use App\Models\Zone;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DirectoryController extends Controller
{
    public function index(Request $request)
    {
        abort_if($request->user()->isClient(), 403);

        $perPage = (int) $request->input('per_page', 20);
        $perPage = max(5, min($perPage, 100));

        $allowedSorts = ['name', 'employee_id', 'status', 'zone_id', 'supervisor_id'];
        $sort = $request->input('sort', 'name');
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = 'name';
        }
        $dir = strtolower((string) $request->input('dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        $guards = Guard::where('status', 'active')
            ->with(['supervisor', 'todayAttendance', 'activeAssignments.clientSite.client'])
            ->when($request->input('search'), function ($q, $search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when($request->input('status'), function ($q, $status) {
                $q->where('status', $status);
            })
            ->when($request->input('zone_id'), function ($q, $zoneId) {
                $q->where('zone_id', (int) $zoneId);
            })
            ->when($request->input('grade_id'), function ($q, $gradeId) {
                $q->where('guard_grade_id', (int) $gradeId);
            })
            ->when(in_array($request->input('on_duty'), ['1', 1, true, 'true'], true), function ($q) {
                $q->onDuty();
            })
            ->orderBy($sort, $dir)
            ->paginate($perPage)
            ->withQueryString()
            ->through(function ($g) {
                return [
                    'id' => $g->id,
                    'name' => $g->name,
                    'employee_id' => $g->employee_id,
                    'status' => $g->status,
                    // The shared Guards page narrows by guard type in the browser,
                    // because this read-only list does not filter it in SQL.
                    'guard_type' => $g->guard_type ?? 'permanent',
                    'supervisor' => $g->supervisor ? ['id' => $g->supervisor->id, 'name' => $g->supervisor->name] : null,
                    'today_attendance' => $g->todayAttendance?->first() ? [
                        'check_in' => optional($g->todayAttendance->first()->check_in_time)->format('H:i'),
                        'check_out' => optional($g->todayAttendance->first()->check_out_time)->format('H:i'),
                    ] : null,
                    'active_assignment' => (function() use ($g) {
                        $a = $g->activeAssignments->first();
                        if (!$a || !$a->clientSite) return null;
                        return [
                            'site_id' => $a->clientSite->id ?? null,
                            'site_name' => $a->clientSite->name ?? null,
                            'client_name' => optional($a->clientSite->client)->name,
                        ];
                    })(),
                ];
            });

        // Calculate stats for ALL guards (not just paginated)
        $statsQuery = Guard::query()
            ->where('status', 'active')
            ->when($request->input('search'), function ($q, $search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when($request->input('status'), function ($q, $status) {
                $q->where('status', $status);
            })
            ->when($request->input('zone_id'), function ($q, $zoneId) {
                $q->where('zone_id', (int) $zoneId);
            })
            ->when($request->input('grade_id'), function ($q, $gradeId) {
                $q->where('guard_grade_id', (int) $gradeId);
            });

        $totalGuards = $statsQuery->count();
        $activeGuards = (clone $statsQuery)->where('status', 'active')->count();
        $onDutyGuards = (clone $statsQuery)->onDuty()->count();
        $offDutyGuards = $totalGuards - $onDutyGuards;

        return Inertia::render('Guards/Index', [
            'guards' => $guards,
            'mode' => 'view-only',
            'sites' => [],
            'activeScan' => null,
            'requireSiteScan' => false,
            'clients' => [],
            'supervisors' => [],
            'leaders' => [],
            'filters' => (object) $request->only(['search','status','zone_id','grade_id','on_duty','sort','dir','per_page']),
            'grades' => GuardGrade::orderBy('name')->get(['id','code','name']),
            'zones' => Zone::orderBy('name')->get(['id','name']),
            'stats' => [
                'total' => $totalGuards,
                'active' => $activeGuards,
                'on_duty' => $onDutyGuards,
                'off_duty' => $offDutyGuards,
            ],
        ]);
    }

    public function showJson(Request $request, Guard $guard)
    {
        abort_if($request->user()->isClient(), 403);
        abort_unless(in_array($guard->status, Guard::ACTIVE_STATUSES, true), 404);

        $guard->load(['supervisor', 'zone', 'grade', 'activeAssignments', 'assignments.clientSite.client']);

        return response()->json([
            'success' => true,
            'id' => $guard->id,
            'employee_id' => $guard->employee_id,
            'name' => $guard->name,
            'phone' => $guard->phone,
            'email' => $guard->email,
            'status' => $guard->status,
            'guard_type' => $guard->guard_type,
            'hire_date' => optional($guard->hire_date)->format('Y-m-d'),
            'zone' => $guard->zone ? ['id' => $guard->zone->id, 'name' => $guard->zone->name] : null,
            'grade' => $guard->grade ? ['id' => $guard->grade->id, 'name' => $guard->grade->name, 'code' => $guard->grade->code ?? null] : null,
            'supervisor' => $guard->supervisor ? ['id' => $guard->supervisor->id, 'name' => $guard->supervisor->name] : null,
            'photo_url' => $guard->photo ? url('storage/'.$guard->photo) : null,
            'assignments' => $guard->assignments->map(function ($a) {
                return [
                    'id' => $a->id,
                    'site' => $a->clientSite ? [
                        'id' => $a->clientSite->id,
                        'name' => $a->clientSite->name,
                        'client' => $a->clientSite->client ? [
                            'id' => $a->clientSite->client->id,
                            'name' => $a->clientSite->client->name,
                        ] : null,
                    ] : null,
                    'start_date' => $a->start_date,
                    'end_date' => $a->end_date,
                    'is_active' => (bool) $a->is_active,
                ];
            }),
        ]);
    }

    /**
     * Dashboard for guard role users (their own profile/summary)
     */
    public function myDashboard(Request $request)
    {
        $user = $request->user();
        $guard = Guard::where('user_id', $user->id)->first();

        if (!$guard) {
            return Inertia::render('Guards/Index', [
                'guards' => [],
                'filters' => [],
                'grades' => GuardGrade::orderBy('name')->get(['id','code','name']),
                'zones' => Zone::orderBy('name')->get(['id','name']),
                'stats' => ['total' => 0, 'active' => 0, 'on_duty' => 0, 'off_duty' => 0],
            ]);
        }

        // Redirect to profile page for guards
        return redirect()->route('guard.profile');
    }
}
