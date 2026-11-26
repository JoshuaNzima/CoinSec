<?php

namespace App\Http\Controllers\ControlRoom;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardCoverageAssignment;
use App\Models\Guards\Attendance;
use App\Models\Guards\Client;
use App\Models\Guards\ClientSite;
use App\Models\Guards\GuardGrade;
use App\Models\PayProfile;
use App\Models\RelieverRotation;
use App\Models\User;
use App\Models\Zone;
use App\Services\RotaResolver;
use App\Support\Finance\PayrollGroups;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\StreamedResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class GuardsController extends Controller
{
    /**
     * The Control Room guard list.
     *
     * This renders the unified `Guards/Index` in `control-room` mode rather
     * than a Control-Room-only page. The mode is what decides the page's
     * controls and, through `guardActionRoutes`, which endpoints its buttons
     * post to - `control-room.attendance.mark-present` rather than the
     * supervisor attendance pipeline an operator is not allowed to reach.
     *
     * The payload is shaped for that page: rows carry the compact
     * `today_attendance` / `active_assignment` pair the page normalises, and
     * the KPI block counts the whole scope rather than the page.
     *
     * The `view` (active / inactive) split the old page carried is gone: the
     * unified page filters on the guard's own `status` column instead, and a
     * list defaulting to active guards would hide the suspended and dismissed
     * records its own status dropdown offers.
     */
    public function index(): InertiaResponse
    {
        $request = request();
        $perPage = (int) $request->input('per_page', 20);
        $perPage = max(5, min($perPage, 100));
        $view = $request->input('view') === 'inactive' ? 'inactive' : 'active';
        $viewStatuses = $view === 'inactive' ? Guard::INACTIVE_STATUSES : Guard::ACTIVE_STATUSES;
        $status = in_array($request->input('status'), $viewStatuses, true)
            ? $request->input('status')
            : null;

        $allowedSorts = ['name', 'employee_id', 'status', 'zone_id', 'supervisor_id'];
        $sort = $request->input('sort', 'name');
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = 'name';
        }
        $dir = strtolower((string) $request->input('dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        $query = Guard::query()
            ->with([
                'supervisor',
                'zone',
                'grade',
                'todayAttendance.clientSite.client',
                'todayShift' => fn ($q) => $q
                    ->with('clientSite.client')
                    ->whereNotIn('status', ['cancelled', 'missed'])
                    ->orderBy('start_time'),
                'activeAssignments.clientSite.client',
            ])
            ->where('employee_role', 'guard')
            ->when($request->input('search'), function ($q, $search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when($request->input('guard_type'), function ($q, $guardType) {
                $q->where('guard_type', $guardType);
            })
            ->profileStatus($request->input('profile_status'))
            ->when($request->input('zone_id'), function ($q, $zoneId) {
                $q->where('zone_id', (int) $zoneId);
            })
            ->when($request->input('client_id'), function ($q, $clientId) {
                $q->whereHas('activeAssignments.clientSite', function ($qq) use ($clientId) {
                    $qq->where('client_id', (int) $clientId);
                });
            })
            ->when($request->input('grade_id'), function ($q, $gradeId) {
                $q->where('guard_grade_id', (int) $gradeId);
            })
            ->when($request->input('supervisor_id'), function ($q, $supervisorId) {
                if ($supervisorId === 'unassigned') {
                    $q->whereNull('supervisor_id');
                } else {
                    $q->where('supervisor_id', (int) $supervisorId);
                }
            });

        $this->applyOnDutyFilter($query, $request->input('on_duty'));
        $statusCountsQuery = clone $query;
        $query->whereIn('status', $viewStatuses)->when($status, fn ($q) => $q->where('status', $status));

        $coverageCandidates = $this->coverageCandidates();
        $coverageAssignments = GuardCoverageAssignment::query()
            ->with(['coveringGuard:id,name', 'coveringGuard.todayAttendance'])
            ->whereDate('date', today())
            ->get()
            ->keyBy('covered_guard_id');
        $rotaResolver = app(RotaResolver::class);
        $guards = (clone $query)
            ->orderBy($sort, $dir)
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (Guard $guard) => $this->rowPayload(
                $guard,
                $coverageCandidates,
                $coverageAssignments,
                $rotaResolver,
            ));

        $total = (clone $query)->count();
        $onDuty = (clone $query)->onDuty()->count();

        return Inertia::render('Guards/Index', [
            'mode' => 'control-room',
            'guards' => $guards,
            'stats' => [
                'total' => $total,
                'active' => (clone $statusCountsQuery)->whereIn('status', Guard::ACTIVE_STATUSES)->count(),
                'inactive' => (clone $statusCountsQuery)->whereIn('status', Guard::INACTIVE_STATUSES)->count(),
                'on_duty' => $onDuty,
                // Off duty is the rest of the scoped total. Counting it directly
                // would miss a guard who checked in and out, and double-count one
                // whose only row is a check-in.
                'off_duty' => max(0, $total - $onDuty),
            ],
            'filters' => (object) [
                ...$request->only([
                    'search', 'guard_type', 'profile_status', 'zone_id', 'client_id',
                    'supervisor_id', 'grade_id', 'on_duty', 'sort', 'dir', 'per_page',
                ]),
                'status' => $status,
                'view' => $view,
            ],
            'zones' => Zone::orderBy('name')->get(['id', 'name']),
            'grades' => GuardGrade::orderBy('name')->get(['id', 'code', 'name']),
            'clients' => Client::orderBy('name')->get(['id', 'name']),
            'sites' => ClientSite::query()
                ->with('client:id,name')
                ->where('status', 'active')
                ->orderBy('name')
                ->get()
                ->map(fn (ClientSite $site) => [
                    'id' => $site->id,
                    'name' => $site->name,
                    'client_name' => $site->client?->name ?? 'Unknown',
                    'full_name' => ($site->client?->name ?? 'Unknown') . ' - ' . $site->name,
                ]),
            // `whereHas` rather than Spatie's `role()`: `role('sergeant')`
            // throws when the role has not been seeded, which would 500 the
            // whole page on a fresh install. A missing role must simply
            // contribute no candidates.
            'supervisors' => User::query()
                ->whereHas('roles', function ($q) {
                    $q->whereIn('name', ['supervisor', 'operations_officer', 'sergeant']);
                })
                ->where('status', 'active')
                ->orderBy('name')
                ->get(['id', 'name']),
            // A Control Room reports a guard to another guard, so its
            // assign-leader dialog picks from the guard table, not users.
            'leaders' => Guard::leaders()->where('status', 'active')->orderBy('name')->get(['id', 'name']),
            'standbyGuards' => Guard::query()
                ->where('guard_type', 'standby')
                ->where('status', 'active')
                ->orderBy('name')
                ->get(['id', 'name', 'employee_id']),
            'payrollGroups' => PayrollGroups::definitions(),
            'canManagePayrollGroup' => $request->user()->hasAnyRole([
                'super_admin',
                'finance_officer',
                'accountant',
                'finance',
                'accounting',
                'finance_manager',
            ]),
        ]);
    }

    /** Apply the "on duty" flag: checked in today with no check-out yet. */
    protected function applyOnDutyFilter($query, $onDuty): void
    {
        if (!in_array($onDuty, ['1', 1, true, 'true'], true)) {
            return;
        }

        $query->onDuty();
    }

    /**
     * One list row, in the shape the shared guards list reads.
     *
     * The page folds `today_attendance` into its own `attendance` field, so the
     * compact check-in / check-out / status triple is what it wants here - the
     * same columns the read-only directory sends.
     */
    protected function rowPayload(
        Guard $guard,
        array $coverageCandidates,
        $coverageAssignments,
        RotaResolver $rotaResolver,
    ): array
    {
        $today = $guard->todayAttendance?->first();
        $shift = $guard->todayShift?->first();
        $assignment = $guard->activeAssignments->first();
        $site = $today?->clientSite ?? $shift?->clientSite ?? $assignment?->clientSite;
        $onDuty = $today
            && !$today->check_out_time
            && ($today->check_in_time || in_array($today->status, ['present', 'late'], true));
        $isScheduledOff = ($guard->guard_type ?? 'permanent') === 'permanent'
            && !$onDuty
            && $rotaResolver->getDayStatus((int) $guard->id, today()->toDateString())['is_off'];
        $dutyStatus = $onDuty
            ? 'on_duty'
            : ($isScheduledOff ? 'scheduled_off' : ($today?->status === 'absent' ? 'absent' : 'off_duty'));
        $coverageRole = match ($dutyStatus) {
            'scheduled_off' => 'reliever',
            'absent' => 'standby',
            default => null,
        };
        $coverage = null;
        if ($coverageRole && $site) {
            $assignedCoverage = $dutyStatus === 'absent' ? $coverageAssignments->get($guard->id) : null;
            $coveringGuard = $assignedCoverage?->coveringGuard;
            $coveringAttendance = $coveringGuard?->todayAttendance?->first();
            $assignedOnDuty = $coveringAttendance
                && !$coveringAttendance->check_out_time
                && ($coveringAttendance->check_in_time || in_array($coveringAttendance->status, ['present', 'late'], true));
            $coverageGuards = $assignedCoverage && $coveringGuard
                ? [[
                    'id' => (int) $coveringGuard->id,
                    'name' => (string) $coveringGuard->name,
                    'status' => $assignedOnDuty ? 'on_duty' : 'scheduled',
                ]]
                : ($dutyStatus === 'scheduled_off' ? ($coverageCandidates[$coverageRole][$site->id] ?? []) : []);

            $coverage = [
                'role' => $coverageRole,
                'status' => $this->coverageStatus($coverageGuards),
                'guards' => $coverageGuards,
            ];
        }

        return [
            'id' => $guard->id,
            'name' => $guard->name,
            'employee_id' => $guard->employee_id,
            'phone' => $guard->phone,
            'status' => $guard->status,
            'guard_type' => $guard->guard_type ?? 'permanent',
            'is_on_duty' => (bool) $onDuty,
            'duty_status' => $dutyStatus,
            'coverage' => $coverage,
            'is_profile_complete' => (bool) $guard->is_profile_complete,
            'profile_missing_fields' => $guard->profile_missing_fields,
            'supervisor' => $guard->supervisor
                ? ['id' => $guard->supervisor->id, 'name' => $guard->supervisor->name]
                : null,
            'zone' => $guard->zone ? ['id' => $guard->zone->id, 'name' => $guard->zone->name] : null,
            'grade' => $guard->grade
                ? ['id' => $guard->grade->id, 'name' => $guard->grade->name]
                : null,
            'today_attendance' => $today ? [
                'check_in' => optional($today->check_in_time)->format('H:i'),
                'check_out' => optional($today->check_out_time)->format('H:i'),
                'status' => $today->status,
                'source' => $today->source,
                'site' => $today->clientSite?->name,
            ] : null,
            'active_assignment' => $site ? [
                'site_id' => $site->id,
                'site_name' => $site->name,
                'client_name' => optional($site->client)->name,
            ] : null,
        ];
    }

    /**
     * Find today's scheduled relief staff grouped by role and posting.
     *
     * Reliever rotations and shifts are planned cover. Standby attendance at
     * the same site confirms cover for an absent guard; an unassigned standby
     * remains a recommendation rather than being silently scheduled.
     *
     * @return array<string, array<int, array<int, array{id: int, name: string, status: string}>>>
     */
    private function coverageCandidates(): array
    {
        $staff = Guard::query()
            ->whereIn('guard_type', ['reliever', 'standby'])
            ->where('status', 'active')
            ->with([
                'todayAttendance.clientSite',
                'todayShift' => fn ($q) => $q
                    ->with('clientSite')
                    ->whereNotIn('status', ['cancelled', 'missed'])
                    ->orderBy('start_time'),
            ])
            ->get(['id', 'name', 'guard_type', 'status']);

        $relieverIds = $staff->where('guard_type', 'reliever')->pluck('id');
        $rotations = RelieverRotation::query()
            ->whereIn('guard_id', $relieverIds)
            ->whereDate('date', today())
            ->get(['guard_id', 'client_site_id'])
            ->keyBy('guard_id');

        $candidates = [];
        foreach ($staff as $guard) {
            $attendance = $guard->todayAttendance->first();
            $shift = $guard->todayShift->first();
            $rotation = $rotations->get($guard->id);
            $siteId = $shift?->client_site_id
                ?? ($guard->guard_type === 'reliever' ? $rotation?->client_site_id : null)
                ?? $attendance?->client_site_id;

            if (!$siteId || $attendance?->status === 'absent') {
                continue;
            }

            $isOnDuty = $attendance
                && !$attendance->check_out_time
                && ($attendance->check_in_time || in_array($attendance->status, ['present', 'late'], true));
            $isScheduled = $shift || ($guard->guard_type === 'reliever' && $rotation);

            if (!$isOnDuty && !$isScheduled) {
                continue;
            }

            $candidates[$guard->guard_type][$siteId][] = [
                'id' => (int) $guard->id,
                'name' => (string) $guard->name,
                'status' => $isOnDuty ? 'on_duty' : 'scheduled',
            ];
        }

        return $candidates;
    }

    /**
     * @param array<int, array{id: int, name: string, status: string}> $guards
     */
    private function coverageStatus(array $guards): string
    {
        if (collect($guards)->contains(fn (array $guard) => $guard['status'] === 'on_duty')) {
            return 'covered';
        }

        return $guards === [] ? 'needed' : 'scheduled';
    }

    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->input('q', ''));
        $limit = min(50, max(5, (int) $request->input('limit', 20)));

        $guards = Guard::query()
            ->when($q, function ($qq) use ($q) {
                $qq->where(function ($w) use ($q) {
                    $w->where('name', 'like', "%{$q}%")
                      ->orWhere('employee_id', 'like', "%{$q}%");
                });
            })
            ->orderBy('name')
            ->limit($limit)
            ->get(['id', 'name', 'employee_id', 'status']);

        return response()->json($guards->map(function ($g) {
            return [
                'id' => $g->id,
                'name' => $g->name,
                'employee_id' => $g->employee_id,
                'status' => $g->status,
            ];
        }));
    }

    public function export(): StreamedResponse
    {
        $request = request();

        $allowedSorts = ['name', 'employee_id', 'status', 'zone_id', 'supervisor_id'];
        $sort = $request->input('sort', 'name');
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = 'name';
        }
        $dir = strtolower((string) $request->input('dir', 'asc')) === 'desc' ? 'desc' : 'asc';

        $query = Guard::with(['supervisor', 'grade', 'activeAssignments.clientSite.client'])
            ->whereNotIn('status', ['dismissed', 'absconded'])
            ->when($request->input('search'), function ($q, $search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('employee_id', 'like', "%{$search}%");
                });
            })
            ->when($request->input('status'), function ($q, $status) {
                $q->where('status', $status);
            })
            ->when($request->input('employee_role'), function ($q, $role) {
                $q->where('employee_role', $role);
            })
            ->profileStatus($request->input('profile_status'))
            ->when($request->input('zone_id'), function ($q, $zoneId) {
                $q->where('zone_id', (int) $zoneId);
            })
            ->when($request->input('grade_id'), function ($q, $gradeId) {
                $q->where('guard_grade_id', (int) $gradeId);
            });

        $this->applyOnDutyFilter($query, $request->input('on_duty'));

        $guards = $query->orderBy($sort, $dir)->limit(2000)->get();

        $filename = 'guards_export_' . now()->format('Ymd_His') . '.csv';

        return response()->streamDownload(function () use ($guards) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Employee ID', 'Name', 'ID Number', 'Status', 'Grade', 'Supervisor', 'Client', 'Site']);
            foreach ($guards as $g) {
                $a = $g->activeAssignments->first();
                $clientName = $a && $a->clientSite && $a->clientSite->client ? $a->clientSite->client->name : null;
                $siteName = $a && $a->clientSite ? $a->clientSite->name : null;
                fputcsv($out, [
                    $g->id,
                    $g->employee_id,
                    $g->name,
                    $g->id_number,
                    $g->status,
                    optional($g->grade)->name,
                    optional($g->supervisor)->name,
                    $clientName,
                    $siteName,
                ]);
            }
            fclose($out);
        }, $filename, [
            'Content-Type' => 'text/csv',
        ]);
    }

    public function showJson(Guard $guard): JsonResponse
    {
        $guard->load(['supervisor', 'zone', 'grade', 'activeAssignments.clientSite.client', 'assignments.clientSite.client']);

        $monthStart = now()->startOfMonth()->toDateString();
        $monthEnd = now()->endOfMonth()->toDateString();

        $byStatus = Attendance::query()
            ->where('guard_id', $guard->id)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status')
            ->map(fn ($v) => (int) $v)
            ->all();

        $hoursRow = Attendance::query()
            ->where('guard_id', $guard->id)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->select(
                DB::raw('coalesce(sum(hours_worked), 0) as hours_worked'),
                DB::raw('coalesce(sum(overtime_hours), 0) as overtime_hours')
            )
            ->first();

        $currentAssignment = $guard->activeAssignments->first();

        $totalDays = array_sum($byStatus);
        $presentDays = ($byStatus['present'] ?? 0) + ($byStatus['late'] ?? 0);
        $ratePercent = $totalDays > 0 ? round(($presentDays / $totalDays) * 100) : null;

        return response()->json([
            'success' => true,
            'id' => $guard->id,
            'employee_id' => $guard->employee_id,
            'name' => $guard->name,
            'phone' => $guard->phone,
            'email' => $guard->email,
            'status' => $guard->status,
            'position' => $guard->position,
            'employee_role' => $guard->employee_role,
            'payroll_group' => PayProfile::query()
                ->where('payee_type', 'guard')
                ->where('payee_id', $guard->id)
                ->value('payroll_group') ?? PayrollGroups::forGuard($guard->employee_role, $guard->position),
            'guard_type' => $guard->guard_type,
            'hire_date' => optional($guard->hire_date)->format('Y-m-d'),
            'id_number' => $guard->id_number,
            'address' => $guard->address,
            'residence_address' => $guard->residence_address,
            'residence_city' => $guard->residence_city,
            'residence_district' => $guard->residence_district,
            'gender' => $guard->gender,
            'date_of_birth' => optional($guard->date_of_birth)->format('Y-m-d'),
            'marital_status' => $guard->marital_status,
            'spouse_name' => $guard->spouse_name,
            'spouse_phone' => $guard->spouse_phone,
            'emergency_contact_name' => $guard->emergency_contact_name,
            'emergency_contact_phone' => $guard->emergency_contact_phone,
            'next_of_kin_name' => $guard->next_of_kin_name,
            'next_of_kin_relationship' => $guard->next_of_kin_relationship,
            'next_of_kin_phone' => $guard->next_of_kin_phone,
            'education_level' => $guard->education_level,
            'qualifications' => $guard->qualifications,
            'languages' => $guard->languages,
            'dependents_count' => $guard->dependents_count,
            'children_names' => $guard->children_names,
            'home_village' => $guard->home_village,
            'home_ta' => $guard->home_ta,
            'home_district' => $guard->home_district,
            'notes' => $guard->notes,
            'supervisor_id' => $guard->supervisor_id,
            'guard_grade_id' => $guard->guard_grade_id,
            'position_paygroup' => $guard->position_paygroup,
            'client_id' => $guard->client_id,
            'default_off_day' => $guard->default_off_day,
            'zone' => $guard->zone ? ['id' => $guard->zone->id, 'name' => $guard->zone->name] : null,
            'grade' => $guard->grade ? ['id' => $guard->grade->id, 'name' => $guard->grade->name, 'code' => $guard->grade->code ?? null] : null,
            'supervisor' => $guard->supervisor ? ['id' => $guard->supervisor->id, 'name' => $guard->supervisor->name] : null,
            'photo_url' => $guard->photo ? url('storage/' . $guard->photo) : null,
            'edit_count' => $guard->edit_count ?? 0,
            'fingerprint_registered' => (bool) $guard->fingerprint_registered,
            'uniform_issued' => (bool) $guard->uniform_issued,
            'equipment_issued' => $guard->equipment_issued ?? [],
            'is_profile_complete' => (bool) $guard->is_profile_complete,
            'profile_missing_fields' => $guard->profile_missing_fields,
            'current_assignment' => $currentAssignment ? [
                'site' => $currentAssignment->clientSite ? [
                    'id' => $currentAssignment->clientSite->id,
                    'name' => $currentAssignment->clientSite->name,
                    'client' => $currentAssignment->clientSite->client ? [
                        'id' => $currentAssignment->clientSite->client->id,
                        'name' => $currentAssignment->clientSite->client->name,
                    ] : null,
                ] : null,
                'start_date' => $currentAssignment->start_date,
                'end_date' => $currentAssignment->end_date,
                'assignment_type' => $currentAssignment->assignment_type,
            ] : null,
            'attendance_tally' => [
                'range' => ['start' => $monthStart, 'end' => $monthEnd],
                'by_status' => $byStatus,
                'total' => $totalDays,
                'hours_worked' => (float) ($hoursRow->hours_worked ?? 0),
                'overtime_hours' => (float) ($hoursRow->overtime_hours ?? 0),
                'rate_percent' => $ratePercent,
            ],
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
}
