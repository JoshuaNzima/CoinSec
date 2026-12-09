<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Models\Guards\Attendance;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\PayProfile;
use App\Models\PayrollEntry;
use App\Models\PayrollRun;
use App\Models\Setting;
use App\Models\User;
use App\Services\Finance\PayrollLocationAllocator;
use App\Services\Finance\WorkbookPayrollCalculator;
use App\Support\Finance\PayrollGroups;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class PayrollRunController extends Controller
{
    public function index(Request $request)
    {
        $mode = $this->payrollMode($request);
        $payeeType = $mode === 'staff' ? 'user' : 'guard';
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'status' => ['nullable', Rule::in(['draft', 'processed', 'cancelled'])],
            'group' => ['nullable', Rule::in([...PayrollGroups::keys(), 'all'])],
        ]);
        $search = trim($filters['search'] ?? '');
        $matchingGroupKeys = collect(PayrollGroups::options() + ['all' => 'Legacy combined run'])
            ->filter(fn (string $label): bool => str_contains(mb_strtolower($label), mb_strtolower($search)))
            ->keys()
            ->all();
        $groupLabels = PayrollGroups::options();

        $runs = PayrollRun::query()
            ->withCount('entries')
            ->where(function ($query) use ($payeeType): void {
                $query->where('payee_type', $payeeType);
                if ($payeeType === 'guard') {
                    $query->orWhereNull('payee_type');
                }
            })
            ->when($search !== '', function ($query) use ($search, $matchingGroupKeys): void {
                $query->where(function ($query) use ($search, $matchingGroupKeys): void {
                    $query->where('id', 'like', "%{$search}%")
                        ->orWhere('payroll_group', 'like', "%{$search}%")
                        ->orWhere('period_start', 'like', "%{$search}%")
                        ->orWhere('period_end', 'like', "%{$search}%")
                        ->orWhereIn('payroll_group', $matchingGroupKeys);
                });
            })
            ->when($filters['status'] ?? null, fn ($query, string $status) => $query->where('status', $status))
            ->when($filters['group'] ?? null, fn ($query, string $group) => $query->where('payroll_group', $group))
            ->orderByDesc('created_at')
            ->paginate(15)
            ->through(function (PayrollRun $run) use ($groupLabels): PayrollRun {
                $run->setAttribute('payroll_group_label', $groupLabels[$run->payroll_group]
                    ?? PayrollGroups::label($run->payroll_group));

                return $run;
            })
            ->withQueryString();

        return Inertia::render('Finance/Payroll/Index', [
            'runs' => $runs,
            'canManagePayProfiles' => $this->canManagePayProfiles(),
            'payrollGroups' => PayrollGroups::options(),
            'filters' => [
                'search' => $search,
                'status' => $filters['status'] ?? '',
                'group' => $filters['group'] ?? '',
                'mode' => $mode,
            ],
        ]);
    }

    public function create(Request $request)
    {
        $mode = $this->payrollMode($request);
        $payeeType = $mode === 'staff' ? 'user' : 'guard';
        $payeeCounts = $this->profilesForPayroll(null, $payeeType)->countBy('payroll_group');

        return Inertia::render('Finance/Payroll/Create', [
            'payrollGroups' => collect(PayrollGroups::options())
                ->map(fn (string $label, string $value): array => [
                    'value' => $value,
                    'label' => $label,
                    'payee_count' => (int) ($payeeCounts[$value] ?? 0),
                ])
                ->values(),
            'mode' => $mode,
        ]);
    }

    public function profiles(Request $request)
    {
        $groupDefinitions = PayrollGroups::definitions();
        $profiles = PayProfile::query()
            ->get()
            ->keyBy(fn (PayProfile $profile): string => "{$profile->payee_type}:{$profile->payee_id}");
        $linkedUserProfileEmployeeIds = User::query()
            ->whereIn('employee_id', Guard::withTrashed()->whereNotNull('employee_id')->select('employee_id'))
            ->whereIn('id', PayProfile::query()->where('payee_type', 'user')->select('payee_id'))
            ->pluck('employee_id')
            ->flip();
        $view = $request->input('view') === 'inactive' ? 'inactive' : 'active';
        $mode = $this->payrollMode($request);

        $payees = $mode === 'guards'
            ? Guard::withTrashed()
                ->with(['zone:id,name', 'currentAssignmentRelation.clientSite.zone'])
                ->orderBy('name')
                ->get()
                ->map(function (Guard $guard) use ($profiles, $groupDefinitions, $linkedUserProfileEmployeeIds): array {
                    $profile = $profiles->get("guard:{$guard->id}");
                    $payrollGroup = $profile?->payroll_group ?? PayrollGroups::forGuard($guard->employee_role, $guard->position);
                    $salary = (float) ($profile?->monthly_salary ?? 0);

                    return [
                        'payee_type' => 'guard',
                        'payee_id' => $guard->id,
                        'name' => $guard->name,
                        'employee_id' => $guard->employee_id,
                        'status' => $guard->trashed() ? 'deleted' : $guard->status,
                        'is_inactive' => $guard->trashed() || ! in_array($guard->status, Guard::ACTIVE_STATUSES, true),
                        'employee_role' => $guard->employee_role,
                        'guard_type' => $guard->guard_type,
                        'position' => $guard->position,
                        'site_name' => $guard->currentAssignmentRelation?->clientSite?->name,
                        'zone_name' => $guard->zone?->name ?? $guard->currentAssignmentRelation?->clientSite?->zone?->name,
                        'monthly_salary' => $salary,
                        'group_base_salary' => (float) ($groupDefinitions[$payrollGroup]['base_salary'] ?? 0),
                        'payroll_group' => $payrollGroup,
                        'has_linked_user_profile' => $guard->employee_id !== null
                            && $linkedUserProfileEmployeeIds->has($guard->employee_id),
                    ];
                })
            : $this->staffUsersQuery()
                ->where(function (Builder $query): void {
                    $query->whereNull('employee_id')
                        ->orWhereNotIn('employee_id', Guard::withTrashed()
                            ->whereNotNull('employee_id')
                            ->select('employee_id'));
                })
                ->orderBy('name')
                ->get()
                ->map(function (User $user) use ($profiles, $groupDefinitions): array {
                    $profile = $profiles->get("user:{$user->id}");
                    $payrollGroup = $profile?->payroll_group
                        ?? PayrollGroups::forUser($user->hasAnyRole(['sergeant', 'supervisor']));
                    $salary = (float) ($profile?->monthly_salary ?? 0);

                    return [
                        'payee_type' => 'user',
                        'payee_id' => $user->id,
                        'name' => $user->name,
                        'employee_id' => $user->employee_id,
                        'status' => $user->status,
                        'is_inactive' => $user->status !== 'active',
                        'employee_role' => null,
                        'guard_type' => null,
                        'position' => null,
                        'site_name' => null,
                        'zone_name' => null,
                        'monthly_salary' => $salary,
                        'group_base_salary' => (float) ($groupDefinitions[$payrollGroup]['base_salary'] ?? 0),
                        'payroll_group' => $payrollGroup,
                    ];
                });

        $allPayees = $payees->values();
        $filteredPayees = $allPayees
            ->filter(fn (array $payee): bool => $view === 'inactive'
                ? $payee['is_inactive']
                : ! $payee['is_inactive'])
            ->values();

        return Inertia::render('Finance/Payroll/Profiles', [
            'payees' => $filteredPayees,
            'filters' => ['view' => $view],
            'mode' => $mode,
            'counts' => [
                'active' => $allPayees->where('is_inactive', false)->count(),
                'inactive' => $allPayees->where('is_inactive', true)->count(),
            ],
            'payrollGroups' => PayrollGroups::options(),
            'groupBaseSalaries' => collect($groupDefinitions)
                ->map(fn (array $definition): float => $definition['base_salary']),
            'canManage' => $request->routeIs('hr.payroll.profiles')
                && (($request->user()?->hasAnyRole(['hr', 'hr_manager', 'super_admin']) ?? false)
                    || ($request->user()?->can('hr.employees.manage') ?? false)),
            'routePrefix' => $request->routeIs('hr.payroll.profiles')
                ? 'hr.payroll.profiles'
                : 'finance.payroll.profiles',
            'backRouteName' => $request->routeIs('hr.payroll.profiles')
                ? 'hr.compensation.index'
                : 'finance.payroll.index',
        ]);
    }

    public function updateProfile(string $payeeType, int $payeeId, Request $request)
    {
        abort_unless(
            $request->user()?->hasAnyRole(['hr', 'hr_manager', 'super_admin'])
                || $request->user()?->can('hr.employees.manage'),
            403,
        );

        abort_unless(in_array($payeeType, ['guard', 'user'], true), 404);

        $data = $request->validate([
            'monthly_salary' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
            'payroll_group' => ['required', 'string', Rule::in(PayrollGroups::keys())],
        ]);

        $payeeExists = $payeeType === 'guard'
            ? Guard::withTrashed()->whereKey($payeeId)->exists()
            : $this->staffUsersQuery()->whereKey($payeeId)->exists();

        if (! $payeeExists) {
            throw ValidationException::withMessages([
                'payee' => 'The selected payee could not be found.',
            ]);
        }

        if ($payeeType === 'user' && User::query()
            ->whereKey($payeeId)
            ->whereNotNull('employee_id')
            ->whereIn('employee_id', Guard::withTrashed()->whereNotNull('employee_id')->select('employee_id'))
            ->exists()) {
            throw ValidationException::withMessages([
                'payee' => 'This account is linked to a Guard profile. Update the Guard payroll profile instead.',
            ]);
        }

        PayProfile::query()->updateOrCreate(
            ['payee_type' => $payeeType, 'payee_id' => $payeeId],
            [
                'monthly_salary' => $data['monthly_salary'],
                'payroll_group' => $data['payroll_group'],
            ],
        );

        return back()->withSuccess('Base salary and payroll group updated.');
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'period_start' => 'required|date',
            'period_end' => 'required|date|after_or_equal:period_start',
            'payroll_group' => ['required', 'string', 'in:'.implode(',', PayrollGroups::keys())],
            'payee_type' => ['nullable', Rule::in(['guard', 'user'])],
        ]);
        $payeeType = $data['payee_type'] ?? 'guard';

        if ($this->profilesForPayroll($data['payroll_group'], $payeeType)->isEmpty()) {
            throw ValidationException::withMessages([
                'payroll_group' => 'No active payees are assigned to this group and payroll mode.',
            ]);
        }

        $run = PayrollRun::create([
            'period_start' => $data['period_start'],
            'period_end' => $data['period_end'],
            'payroll_group' => $data['payroll_group'],
            'payee_type' => $payeeType,
            'status' => 'draft',
            'created_by' => Auth::id(),
        ]);

        return redirect()->route('finance.payroll.show', [
            'payroll' => $run,
            'mode' => $payeeType === 'user' ? 'staff' : 'guards',
        ]);
    }

    public function show(PayrollRun $payroll, Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'type' => ['nullable', Rule::in(['guard', 'user'])],
        ]);
        $allEntriesCount = $payroll->entries()->count();
        $search = trim($filters['search'] ?? '');
        $entriesQuery = $payroll->entries();

        if ($search !== '') {
            $matchingUserIds = User::query()
                ->where(fn ($query) => $query
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%"))
                ->pluck('id');
            $matchingGuardIds = Guard::withTrashed()
                ->where(fn ($query) => $query
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('employee_id', 'like', "%{$search}%"))
                ->pluck('id');

            $entriesQuery->where(function ($query) use ($matchingUserIds, $matchingGuardIds): void {
                $query->where(fn ($query) => $query
                    ->where('payee_type', 'user')
                    ->whereIn('payee_id', $matchingUserIds))
                    ->orWhere(fn ($query) => $query
                        ->where('payee_type', 'guard')
                        ->whereIn('payee_id', $matchingGuardIds));
            });
        }

        $entriesQuery->when($filters['type'] ?? null, fn ($query, string $type) => $query->where('payee_type', $type));
        $locationEntries = (clone $entriesQuery)->orderBy('id')->get();
        $entries = $entriesQuery
            ->orderBy('id')
            ->paginate(15)
            ->withQueryString();
        $guardIds = $entries->getCollection()->where('payee_type', 'guard')->pluck('payee_id')->unique();
        $userIds = $entries->getCollection()->where('payee_type', 'user')->pluck('payee_id')->unique();
        $users = User::query()->whereIn('id', $userIds)->get(['id', 'name', 'employee_id'])->keyBy('id');
        $guards = Guard::withTrashed()->whereIn('id', $guardIds)->get(['id', 'name', 'employee_id'])->keyBy('id');

        $entries->getCollection()->each(function (PayrollEntry $entry) use ($users, $guards): void {
            $payees = $entry->payee_type === 'guard' ? $guards : $users;
            $payee = $payees->get($entry->payee_id);
            $entry->setAttribute('payee_name', $payee?->name);
            $entry->setAttribute('employee_id', $payee?->employee_id);
        });

        $payroll->setRelation('entries', $entries);
        $payroll->setAttribute('entries_count', $allEntriesCount);
        $payroll->setAttribute('payroll_group_label', PayrollGroups::label($payroll->payroll_group));

        return Inertia::render('Finance/Payroll/Show', [
            'run' => $payroll,
            'locationSummary' => $this->locationSummary($locationEntries),
            'canManagePayProfiles' => $this->canManagePayProfiles(),
            'canEditPayroll' => $payroll->status === 'draft' || $this->isSuperAdmin(),
            'filters' => [
                'search' => $search,
                'type' => $filters['type'] ?? '',
            ],
        ]);
    }

    public function export(PayrollRun $payroll)
    {
        $payroll->load('entries');
        $entries = $payroll->entries;
        $users = User::query()
            ->whereIn('id', $entries->where('payee_type', 'user')->pluck('payee_id')->unique())
            ->get(['id', 'name', 'employee_id'])
            ->keyBy('id');
        $guards = Guard::withTrashed()
            ->whereIn('id', $entries->where('payee_type', 'guard')->pluck('payee_id')->unique())
            ->get(['id', 'name', 'employee_id'])
            ->keyBy('id');

        $entries->each(function (PayrollEntry $entry) use ($users, $guards): void {
            $payees = $entry->payee_type === 'guard' ? $guards : $users;
            $payee = $payees->get($entry->payee_id);
            $entry->setAttribute('payee_name', $payee?->name);
            $entry->setAttribute('employee_id', $payee?->employee_id);
        });
        $locationGroups = $this->locationRegisterGroups($entries);

        $filename = sprintf(
            'payroll-%s-%s.pdf',
            $payroll->id,
            $payroll->period_start->format('Y-m'),
        );

        return Pdf::loadView('pdf.finance-payroll', [
            'run' => $payroll,
            'entries' => $entries,
            'locationGroups' => $locationGroups,
            'groupLabel' => PayrollGroups::label($payroll->payroll_group),
        ])->setPaper('a4', 'landscape')->download($filename);
    }

    public function process(PayrollRun $payroll)
    {
        abort_if($payroll->status !== 'draft' && ! $this->isSuperAdmin(), 403);

        if ($payroll->payroll_group !== 'all') {
            return $this->processWorkbookRun($payroll);
        }

        return $this->processLegacyRun($payroll);
    }

    public function finalize(PayrollRun $payroll)
    {
        abort_if($payroll->status !== 'draft', 403, 'Only draft payrolls can be processed.');

        if (! $payroll->entries()->exists()) {
            throw ValidationException::withMessages([
                'payroll' => 'Generate payroll entries and review them before processing salary.',
            ]);
        }

        $payroll->update(['status' => 'processed']);

        return back()->withSuccess('Salary processed. This payroll is now locked for editing.');
    }

    private function processWorkbookRun(PayrollRun $payroll)
    {
        $profiles = $this->profilesForPayroll($payroll->payroll_group, $payroll->payee_type);

        if ($profiles->isEmpty()) {
            throw ValidationException::withMessages([
                'payroll_group' => 'No active payees are assigned to this group. Assign payees in Manage base salaries before generating the run.',
            ]);
        }

        $start = $payroll->period_start;
        $end = $payroll->period_end;
        $periodWorkedDays = $start->day === 1 && $end->day === $end->daysInMonth
            ? 31.0
            : (float) min(31, $start->diffInDays($end) + 1);
        $guardIds = $profiles->where('payee_type', 'guard')->pluck('payee_id')->unique();
        $attendanceByGuard = collect();
        $assignmentsByGuard = collect();

        if ($guardIds->isNotEmpty()) {
            $attendanceByGuard = Attendance::query()
                ->whereIn('guard_id', $guardIds)
                ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
                ->with(['clientSite.client:id,name', 'clientSite.zone:id,name'])
                ->get(['guard_id', 'date', 'status', 'client_site_id'])
                ->groupBy('guard_id');

            $assignmentsByGuard = GuardAssignment::query()
                ->whereIn('guard_id', $guardIds)
                ->where('start_date', '<=', $end->toDateString())
                ->where(fn ($query) => $query
                    ->whereNull('end_date')
                    ->orWhere('end_date', '>=', $start->toDateString()))
                ->with(['clientSite.client:id,name', 'clientSite.zone:id,name'])
                ->orderByDesc('start_date')
                ->get()
                ->groupBy('guard_id');
        }

        $defaults = Setting::getValue('finance.payroll.defaults', []);
        $defaults = is_array($defaults) ? $defaults : [];
        $defaults = array_merge([
            'guard_absence_deduction_per_day' => 0,
            'staff_absence_deduction_per_day' => 0,
        ], $defaults);
        $calculator = new WorkbookPayrollCalculator;
        $locationAllocator = new PayrollLocationAllocator;

        $groupDefinitions = PayrollGroups::definitions();
        $entries = $profiles->map(function (PayProfile $profile) use ($attendanceByGuard, $assignmentsByGuard, $defaults, $calculator, $locationAllocator, $groupDefinitions, $periodWorkedDays): array {
            $daysWorked = $profile->payee_type === 'user' ? $periodWorkedDays : 0.0;
            $absentDays = 0.0;
            $locationDays = [];

            if ($profile->payee_type === 'guard') {
                foreach ($attendanceByGuard->get($profile->payee_id, collect()) as $day) {
                    if (in_array($day->status, ['present', 'late'], true)) {
                        $daysWorked += 1;
                        $site = $day->clientSite ?? $this->assignedSiteForDate(
                            $assignmentsByGuard->get($profile->payee_id, collect()),
                            $day->date->toDateString(),
                        );
                        $location = $this->payrollLocation($site);
                        $key = $location['site_id'] === null ? 'unassigned' : 'site:'.$location['site_id'];
                        if (! isset($locationDays[$key])) {
                            $locationDays[$key] = $location + ['days_worked' => 0.0];
                        }
                        $locationDays[$key]['days_worked'] += 1;
                    } elseif ($day->status === 'absent') {
                        $absentDays += 1;
                    }
                }
            }

            $monthlySalary = $this->monthlySalaryFor($profile, $groupDefinitions);
            $dailyRate = $calculator->dailyRate($monthlySalary);
            $holidayDays = 0.0;
            $overtimeDays = 0.0;
            $basePay = $calculator->dayPay($dailyRate, $daysWorked, $holidayDays, $overtimeDays);
            $taskAllowances = $profile->allowances ?? [];
            $allowanceTotal = $this->sumTaskAllowances($taskAllowances);
            $absenceRate = (float) ($profile->absence_deduction_per_day
                ?: ($profile->payee_type === 'guard'
                    ? $defaults['guard_absence_deduction_per_day']
                    : $defaults['staff_absence_deduction_per_day']));
            $advance = (float) ($profile->advance_amount ?: 0);
            $absenceDeduction = $calculator->absenceDeduction($absentDays, $absenceRate);
            $gross = round($basePay + $allowanceTotal, 2);
            $net = round($gross - $advance - $absenceDeduction, 2);
            $locationAllocations = $locationAllocator->allocate(
                array_values($locationDays),
                $daysWorked,
                $basePay,
                $gross - $basePay,
                $gross - $net,
                $gross,
                $net,
            );

            return [
                'payee_type' => $profile->payee_type,
                'payee_id' => $profile->payee_id,
                'base_amount' => round($basePay, 2),
                'days_worked' => $daysWorked,
                'holiday_days' => $holidayDays,
                'overtime_days' => $overtimeDays,
                'absent_days' => $absentDays,
                'daily_rate' => $dailyRate,
                'absence_deduction_per_day' => $absenceRate,
                'allowances' => [
                    'task_allowances' => $taskAllowances,
                    'overtime' => 0,
                    'manual_additions' => [],
                ],
                'deductions' => [
                    'advance' => round($advance, 2),
                    'absence' => $absenceDeduction,
                    'lecture_absence' => 0,
                    'uniform_deposit' => 0,
                    'manual_deductions' => [],
                ],
                'gross' => $gross,
                'net' => $net,
                'notes' => null,
                'location_allocations' => $locationAllocations,
            ];
        });

        DB::transaction(function () use ($payroll, $entries): void {
            $payroll->entries()->delete();

            foreach ($entries as $entry) {
                $payroll->entries()->create($entry);
            }

            $this->refreshRunTotals($payroll);
        });

        return back()->withSuccess('Payroll entries generated as a draft. Review and edit the entries, then process salary to lock the run.');
    }

    private function profilesForPayroll(?string $payrollGroup = null, ?string $payeeType = null): Collection
    {
        $activeGuardIds = Guard::query()
            ->whereIn('status', Guard::ACTIVE_STATUSES)
            ->pluck('id')
            ->map(static fn ($id): int => (int) $id);
        $activeStaffUserIds = $this->staffUsersQuery()
            ->where('status', 'active')
            ->where(function (Builder $query): void {
                $query->whereNull('employee_id')
                    ->orWhereNotIn('employee_id', Guard::withTrashed()
                        ->whereNotNull('employee_id')
                        ->select('employee_id'));
            })
            ->pluck('id')
            ->map(static fn ($id): int => (int) $id);
        $allProfiles = PayProfile::query()
            ->get()
            ->filter(fn (PayProfile $profile): bool => match ($profile->payee_type) {
                'guard' => $activeGuardIds->contains((int) $profile->payee_id),
                'user' => $activeStaffUserIds->contains((int) $profile->payee_id),
                default => false,
            })
            ->keyBy(fn (PayProfile $profile): string => "{$profile->payee_type}:{$profile->payee_id}");
        $profiles = $payrollGroup === null && $payeeType === null
            ? $allProfiles->values()
            : $allProfiles->filter(fn (PayProfile $profile): bool => ($payrollGroup === null || $profile->payroll_group === $payrollGroup)
                && ($payeeType === null || $profile->payee_type === $payeeType))
                ->values();

        Guard::query()
            ->whereIn('status', Guard::ACTIVE_STATUSES)
            ->get(['id', 'employee_role', 'position'])
            ->each(function (Guard $guard) use ($allProfiles, $profiles, $payrollGroup, $payeeType): void {
                if ($payeeType !== null && $payeeType !== 'guard') {
                    return;
                }
                if ($allProfiles->has("guard:{$guard->id}")) {
                    return;
                }

                $group = PayrollGroups::forGuard($guard->employee_role, $guard->position);
                if ($payrollGroup !== null && $group !== $payrollGroup) {
                    return;
                }

                $profiles->push(new PayProfile([
                    'payee_type' => 'guard',
                    'payee_id' => $guard->id,
                    'payroll_group' => $group,
                    'monthly_salary' => 0,
                    'allowances' => [],
                ]));
            });

        $this->staffUsersQuery()
            ->where('status', 'active')
            ->where(function (Builder $query): void {
                $query->whereNull('employee_id')
                    ->orWhereNotIn('employee_id', Guard::withTrashed()
                        ->whereNotNull('employee_id')
                        ->select('employee_id'));
            })
            ->with('roles')
            ->get()
            ->each(function (User $user) use ($allProfiles, $profiles, $payrollGroup, $payeeType): void {
                if ($payeeType !== null && $payeeType !== 'user') {
                    return;
                }
                if ($allProfiles->has("user:{$user->id}")) {
                    return;
                }

                $group = PayrollGroups::forUser($user->hasAnyRole(['sergeant', 'supervisor']));
                if ($payrollGroup !== null && $group !== $payrollGroup) {
                    return;
                }

                $profiles->push(new PayProfile([
                    'payee_type' => 'user',
                    'payee_id' => $user->id,
                    'payroll_group' => $group,
                    'monthly_salary' => 0,
                    'allowances' => [],
                ]));
            });

        return $profiles;
    }

    private function staffUsersQuery(): Builder
    {
        $excludedRoles = ['admin', 'super_admin', 'client'];

        return User::query()
            ->whereDoesntHave('roles', fn ($query) => $query->whereIn('name', $excludedRoles))
            ->whereHas('roles', fn ($query) => $query->whereNotIn('name', $excludedRoles));
    }

    private function payrollMode(Request $request): string
    {
        return $request->query('mode') === 'staff' ? 'staff' : 'guards';
    }

    private function assignedSiteForDate($assignments, string $date): ?ClientSite
    {
        foreach ($assignments as $assignment) {
            $start = $assignment->start_date?->toDateString();
            $end = $assignment->end_date?->toDateString();

            if ($start !== null && $start <= $date && ($end === null || $end >= $date)) {
                return $assignment->clientSite;
            }
        }

        return null;
    }

    /**
     * @return array{zone_id: int|null, zone_name: string|null, client_id: int|null, client_name: string|null, site_id: int|null, site_name: string|null}
     */
    private function payrollLocation(?ClientSite $site): array
    {
        return [
            'zone_id' => $site?->zone_id ? (int) $site->zone_id : null,
            'zone_name' => $site?->zone?->name,
            'client_id' => $site?->client_id ? (int) $site->client_id : null,
            'client_name' => $site?->client?->name,
            'site_id' => $site?->id ? (int) $site->id : null,
            'site_name' => $site?->name,
        ];
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function locationSummary(Collection $entries): array
    {
        $summary = [];
        $guardIds = $entries->where('payee_type', 'guard')->pluck('payee_id')->unique();
        $userIds = $entries->where('payee_type', 'user')->pluck('payee_id')->unique();
        $payeesByType = [
            'guard' => Guard::withTrashed()->whereIn('id', $guardIds)->get(['id', 'name', 'employee_id'])->keyBy('id'),
            'user' => User::query()->whereIn('id', $userIds)->get(['id', 'name', 'employee_id'])->keyBy('id'),
        ];

        foreach ($entries as $entry) {
            $allocations = is_array($entry->location_allocations) && $entry->location_allocations !== []
                ? $entry->location_allocations
                : [[
                    'zone_id' => null,
                    'zone_name' => null,
                    'client_id' => null,
                    'client_name' => null,
                    'site_id' => null,
                    'site_name' => null,
                    'days_worked' => (float) $entry->days_worked,
                    'gross' => (float) $entry->gross,
                    'deductions' => (float) $entry->gross - (float) $entry->net,
                    'net' => (float) $entry->net,
                ]];

            foreach ($allocations as $allocation) {
                $key = implode(':', [
                    $allocation['zone_id'] ?? '',
                    $allocation['client_id'] ?? '',
                    $allocation['site_id'] ?? '',
                ]);
                if (! isset($summary[$key])) {
                    $summary[$key] = [
                        'zone_id' => $allocation['zone_id'] ?? null,
                        'zone_name' => $allocation['zone_name'] ?? null,
                        'client_id' => $allocation['client_id'] ?? null,
                        'client_name' => $allocation['client_name'] ?? null,
                        'site_id' => $allocation['site_id'] ?? null,
                        'site_name' => $allocation['site_name'] ?? null,
                        'payee_count' => 0,
                        'payees' => [],
                        'days_worked' => 0.0,
                        'gross' => 0.0,
                        'deductions' => 0.0,
                        'net' => 0.0,
                    ];
                }

                $payee = $payeesByType[$entry->payee_type]->get($entry->payee_id);
                $payeeKey = "{$entry->payee_type}:{$entry->payee_id}";
                $summary[$key]['payees'][$payeeKey] ??= [
                    'payee_type' => $entry->payee_type,
                    'payee_id' => (int) $entry->payee_id,
                    'payee_name' => $payee?->name,
                    'employee_id' => $payee?->employee_id,
                    'entry' => [
                        'id' => (int) $entry->id,
                        'payee_type' => $entry->payee_type,
                        'payee_id' => (int) $entry->payee_id,
                        'payee_name' => $payee?->name,
                        'employee_id' => $payee?->employee_id,
                        'base_amount' => $entry->base_amount,
                        'days_worked' => $entry->days_worked,
                        'holiday_days' => $entry->holiday_days,
                        'overtime_days' => $entry->overtime_days,
                        'absent_days' => $entry->absent_days,
                        'daily_rate' => $entry->daily_rate,
                        'allowances' => $entry->allowances,
                        'deductions' => $entry->deductions,
                        'gross' => $entry->gross,
                        'net' => $entry->net,
                        'notes' => $entry->notes,
                    ],
                    'days_worked' => 0.0,
                    'gross' => 0.0,
                    'deductions' => 0.0,
                    'net' => 0.0,
                ];
                foreach (['days_worked', 'gross', 'deductions', 'net'] as $amount) {
                    $value = $amount === 'deductions'
                        ? (float) ($allocation['deductions'] ?? 0)
                        : (float) ($allocation[$amount] ?? 0);
                    $summary[$key]['payees'][$payeeKey][$amount] += $value;
                    $summary[$key][$amount] += $value;
                }
            }
        }

        $summary = array_values($summary);
        foreach ($summary as &$location) {
            $location['payees'] = array_values($location['payees']);
            $location['payee_count'] = count($location['payees']);
            usort($location['payees'], static fn (array $a, array $b): int => [
                $a['payee_name'] ?? '',
                $a['employee_id'] ?? '',
                $a['payee_id'],
            ] <=> [
                $b['payee_name'] ?? '',
                $b['employee_id'] ?? '',
                $b['payee_id'],
            ]);
        }
        unset($location);
        usort($summary, static fn (array $a, array $b): int => [
            $a['zone_name'] ?? 'Unassigned',
            $a['client_name'] ?? 'Unassigned',
            $a['site_name'] ?? 'Unassigned',
        ] <=> [
            $b['zone_name'] ?? 'Unassigned',
            $b['client_name'] ?? 'Unassigned',
            $b['site_name'] ?? 'Unassigned',
        ]);

        return $summary;
    }

    /**
     * @param  \Illuminate\Support\Collection<int, PayrollEntry>  $entries
     * @return array<int, array<string, mixed>>
     */
    private function locationRegisterGroups($entries): array
    {
        $groups = [];

        foreach ($entries as $entry) {
            $allocations = is_array($entry->location_allocations) && $entry->location_allocations !== []
                ? $entry->location_allocations
                : [[
                    'zone_name' => null,
                    'client_name' => null,
                    'site_name' => null,
                    'days_worked' => (float) $entry->days_worked,
                    'gross' => (float) $entry->gross,
                    'deductions' => (float) $entry->gross - (float) $entry->net,
                    'net' => (float) $entry->net,
                ]];
            $deductionComponents = $this->payrollDeductionComponents($entry);
            $totalLocationDays = array_sum(array_map(
                static fn (array $allocation): float => max(0, (float) ($allocation['days_worked'] ?? 0)),
                $allocations,
            ));
            $allocatedComponents = [];

            foreach ($allocations as $allocationIndex => $allocation) {
                $location = [
                    'zone_id' => $allocation['zone_id'] ?? null,
                    'zone_name' => $allocation['zone_name'] ?? null,
                    'client_id' => $allocation['client_id'] ?? null,
                    'client_name' => $allocation['client_name'] ?? null,
                    'site_id' => $allocation['site_id'] ?? null,
                    'site_name' => $allocation['site_name'] ?? null,
                ];
                $zoneKey = $location['zone_id'] === null ? 'unassigned' : 'zone:'.$location['zone_id'];
                $locationKey = json_encode([
                    'client_id' => $location['client_id'],
                    'site_id' => $location['site_id'],
                ], JSON_THROW_ON_ERROR);
                $groups[$zoneKey] ??= [
                    'zone_id' => $location['zone_id'],
                    'zone_name' => $location['zone_name'],
                    'locations' => [],
                    'days_worked' => 0.0,
                    'gross' => 0.0,
                    'deductions' => 0.0,
                    'net' => 0.0,
                ];
                $groups[$zoneKey]['locations'][$locationKey] ??= [
                    'client_name' => $location['client_name'],
                    'site_name' => $location['site_name'],
                    'rows' => [],
                ];

                $deductionBreakdown = [];
                foreach ($deductionComponents as $componentKey => $component) {
                    $share = $allocationIndex === array_key_last($allocations)
                        ? round($component['amount'] - ($allocatedComponents[$componentKey] ?? 0), 2)
                        : ($totalLocationDays > 0
                            ? round($component['amount'] * max(0, (float) ($allocation['days_worked'] ?? 0)) / $totalLocationDays, 2)
                            : ($allocationIndex === 0 ? $component['amount'] : 0.0));
                    $allocatedComponents[$componentKey] = ($allocatedComponents[$componentKey] ?? 0) + $share;
                    if ($share > 0) {
                        $deductionBreakdown[] = [
                            'label' => $component['label'],
                            'amount' => $share,
                        ];
                    }
                }

                $row = [
                    'payee_name' => $entry->payee_name,
                    'payee_id' => (int) $entry->payee_id,
                    'employee_id' => $entry->employee_id,
                    'payee_type' => $entry->payee_type,
                    'days_worked' => (float) ($allocation['days_worked'] ?? 0),
                    'gross' => (float) ($allocation['gross'] ?? 0),
                    'deductions' => (float) ($allocation['deductions'] ?? 0),
                    'deduction_breakdown' => $deductionBreakdown,
                    'net' => (float) ($allocation['net'] ?? 0),
                ];
                $groups[$zoneKey]['locations'][$locationKey]['rows'][] = $row;
                foreach (['days_worked', 'gross', 'deductions', 'net'] as $amount) {
                    $groups[$zoneKey][$amount] += $row[$amount];
                }
            }
        }

        $groups = array_values($groups);
        foreach ($groups as &$zone) {
            $zone['locations'] = array_values($zone['locations']);
            foreach ($zone['locations'] as &$location) {
                usort($location['rows'], static fn (array $a, array $b): int => [
                    $a['payee_name'] ?? '',
                    $a['employee_id'] ?? '',
                    $a['payee_id'],
                ] <=> [
                    $b['payee_name'] ?? '',
                    $b['employee_id'] ?? '',
                    $b['payee_id'],
                ]);
            }
            unset($location);
            usort($zone['locations'], static fn (array $a, array $b): int => [
                $a['client_name'] ?? '',
                $a['site_name'] ?? '',
            ] <=> [
                $b['client_name'] ?? '',
                $b['site_name'] ?? '',
            ]);
        }
        unset($zone);
        usort($groups, static fn (array $a, array $b): int => ($a['zone_name'] ?? 'Unassigned') <=> ($b['zone_name'] ?? 'Unassigned'));

        return $groups;
    }

    /**
     * @return array<string, array{label: string, amount: float}>
     */
    private function payrollDeductionComponents(PayrollEntry $entry): array
    {
        $deductions = is_array($entry->deductions) ? $entry->deductions : [];
        $components = [];
        foreach ([
            'absence' => 'Absenteeism',
            'lecture_absence' => 'Training lectures',
            'uniform_deposit' => 'Uniform deposit (refundable)',
            'advance' => 'Advance pay',
        ] as $key => $label) {
            $amount = (float) ($deductions[$key] ?? 0);
            if ($amount > 0) {
                $components[$key] = ['label' => $label, 'amount' => $amount];
            }
        }

        $manualDeductions = is_array($deductions['manual_deductions'] ?? null)
            ? $deductions['manual_deductions']
            : [];
        foreach ($manualDeductions as $index => $line) {
            $amount = (float) ($line['amount'] ?? 0);
            if ($amount > 0) {
                $key = 'manual_'.$index;
                $components[$key] = [
                    'label' => trim((string) ($line['label'] ?? '')) ?: 'Other deduction',
                    'amount' => $amount,
                ];
            }
        }

        $unclassifiedAmount = max(
            0,
            round((float) $entry->gross - (float) $entry->net - array_sum(array_column($components, 'amount')), 2),
        );
        if ($unclassifiedAmount > 0) {
            $components['other'] = ['label' => 'Other deductions', 'amount' => $unclassifiedAmount];
        }

        return $components;
    }

    private function processLegacyRun(PayrollRun $payroll)
    {
        // Clear existing entries to allow re-processing
        $payroll->entries()->delete();

        $start = $payroll->period_start ?: now()->startOfMonth();
        $end = $payroll->period_end ?: now()->endOfMonth();
        $daysInPeriod = $start->diffInDays($end) + 1;

        $grossTotal = 0;
        $netTotal = 0;
        $deductionsTotal = 0;

        // Load payroll defaults for fallbacks
        $defaults = [
            'overtime_multiplier_default' => 1.5,
            'guard_absence_deduction_per_day' => 0,
            'staff_absence_deduction_per_day' => 0,
        ];
        $storedDefaults = Setting::getValue('finance.payroll.defaults', []);
        if (is_array($storedDefaults)) {
            $defaults = array_merge($defaults, $storedDefaults);
        }

        // Include active employees without profiles so configured group salaries apply.
        $groupDefinitions = PayrollGroups::definitions();
        $profiles = $this->profilesForPayroll();
        foreach ($profiles as $profile) {
            $payeeType = $profile->payee_type; // 'guard' | 'user'
            $payeeId = $profile->payee_id;
            $monthly = $this->monthlySalaryFor($profile, $groupDefinitions);
            $otMultiplier = (float) ($profile->overtime_multiplier ?: ($defaults['overtime_multiplier_default'] ?? 1.5));
            $advance = (float) ($profile->advance_amount ?: 0);
            $allowancesRaw = $profile->allowances ?? [];
            $absenceDeductionPerDay = (float) (
                $profile->absence_deduction_per_day
                    ?: (
                        $payeeType === 'guard'
                            ? ($defaults['guard_absence_deduction_per_day'] ?? 0)
                            : ($defaults['staff_absence_deduction_per_day'] ?? 0)
                    )
            );

            // Compute allowances sum (support array or map)
            $allowancesSum = 0.0;
            if (is_array($allowancesRaw)) {
                if (array_is_list($allowancesRaw)) {
                    foreach ($allowancesRaw as $a) {
                        if (is_array($a) && isset($a['amount'])) {
                            $allowancesSum += (float) $a['amount'];
                        } elseif (is_numeric($a)) {
                            $allowancesSum += (float) $a;
                        }
                    }
                } else {
                    foreach ($allowancesRaw as $k => $v) {
                        if (is_numeric($v)) {
                            $allowancesSum += (float) $v;
                        } elseif (is_array($v) && isset($v['amount'])) {
                            $allowancesSum += (float) $v['amount'];
                        }
                    }
                }
            }

            $dayHours = $payeeType === 'guard' ? 12 : 8; // per requirements
            $standardHours = max(1, $dayHours * $daysInPeriod);
            $hourlyRate = $monthly / $standardHours;

            $overtimeHours = 0.0;
            $absentDays = 0;
            if ($payeeType === 'guard') {
                $overtimeHours = (float) Attendance::where('guard_id', $payeeId)
                    ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
                    ->sum('overtime_hours');
                $absentDays = (int) Attendance::where('guard_id', $payeeId)
                    ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
                    ->where('status', 'absent')
                    ->count();
            } else {
                // Staff overtime not tracked yet; default to 0 (can be edited manually later)
                $overtimeHours = 0.0;
            }

            $overtimeAmount = $overtimeHours * $hourlyRate * $otMultiplier;
            $absenceDeduction = $absentDays * $absenceDeductionPerDay;

            $gross = $monthly + $allowancesSum + $overtimeAmount;
            $deductions = $advance + $absenceDeduction;
            $net = $gross - $deductions;

            $entry = $payroll->entries()->create([
                'payee_type' => $payeeType,
                'payee_id' => $payeeId,
                'base_amount' => $monthly,
                'allowances' => [
                    'task_allowances' => $allowancesRaw,
                    'overtime' => round($overtimeAmount, 2),
                    'manual_additions' => [],
                ],
                'deductions' => [
                    'advance' => round($advance, 2),
                    'absence' => round($absenceDeduction, 2),
                    'lecture_absence' => 0,
                    'uniform_deposit' => 0,
                    'manual_deductions' => [],
                ],

                'gross' => round($gross, 2),
                'net' => round($net, 2),
                'notes' => null,
            ]);

            $grossTotal += (float) $entry->gross;
            $netTotal += (float) $entry->net;
            $deductionsTotal += (float) (($entry->deductions['advance'] ?? 0) + ($entry->deductions['absence'] ?? 0));
        }

        $payroll->update([
            'gross_total' => round($grossTotal, 2),
            'deductions_total' => round($deductionsTotal, 2),
            'net_total' => round($netTotal, 2),
        ]);

        return back()->withSuccess('Payroll entries generated as a draft. Review and edit the entries, then process salary to lock the run.');
    }

    public function updateEntry(PayrollEntry $entry, Request $request)
    {
        $run = $entry->run;
        abort_if($run->status !== 'draft' && ! $this->isSuperAdmin(), 403);

        $data = $request->validate([
            'overtime_amount' => 'nullable|numeric|min:0',
            'days_worked' => 'nullable|integer|min:0',
            'holiday_days' => 'nullable|integer|min:0',
            'overtime_days' => 'nullable|integer|min:0',
            'absent_days' => 'nullable|integer|min:0',
            'advance_amount' => 'nullable|numeric|min:0',
            'lecture_deduction' => 'nullable|numeric|min:0',
            'uniform_deduction' => 'nullable|numeric|min:0',
            'manual_additions' => 'nullable|array',
            'manual_additions.*.label' => 'nullable|string|max:255',
            'manual_additions.*.amount' => 'nullable|numeric|min:0',
            'manual_deductions' => 'nullable|array',
            'manual_deductions.*.label' => 'nullable|string|max:255',
            'manual_deductions.*.amount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        if ($run->payroll_group !== 'all') {
            return $this->updateWorkbookEntry($entry, $run, $data);
        }

        $allowances = $entry->allowances ?? [];
        if (! is_array($allowances)) {
            $allowances = [];
        }
        $taskAllowances = $allowances['task_allowances'] ?? [];

        $overtimeAmount = isset($data['overtime_amount'])
            ? (float) $data['overtime_amount']
            : (float) ($allowances['overtime'] ?? 0);

        $manualAdditions = $this->normalizeManualLines($data['manual_additions'] ?? []);

        $allowances['overtime'] = round($overtimeAmount, 2);
        $allowances['manual_additions'] = $manualAdditions;
        if (! isset($allowances['task_allowances'])) {
            $allowances['task_allowances'] = $taskAllowances;
        }

        $allowancesSum = $this->sumTaskAllowances($taskAllowances);
        $allowancesSum += $overtimeAmount;
        $allowancesSum += array_sum(array_column($manualAdditions, 'amount'));

        $base = (float) $entry->base_amount;
        $deductions = $entry->deductions ?? [];
        if (! is_array($deductions)) {
            $deductions = [];
        }
        $advance = isset($data['advance_amount'])
            ? (float) $data['advance_amount']
            : (float) ($deductions['advance'] ?? 0);
        $absence = (float) ($deductions['absence'] ?? 0);
        $lectureAbsence = round(isset($data['lecture_deduction'])
            ? (float) $data['lecture_deduction']
            : (float) ($deductions['lecture_absence'] ?? 0), 2);
        $uniformDeposit = round(isset($data['uniform_deduction'])
            ? (float) $data['uniform_deduction']
            : (float) ($deductions['uniform_deposit'] ?? 0), 2);

        $manualDeductions = $this->normalizeManualLines($data['manual_deductions'] ?? []);
        $deductions['advance'] = round($advance, 2);
        $deductions['lecture_absence'] = round($lectureAbsence, 2);
        $deductions['uniform_deposit'] = round($uniformDeposit, 2);
        $deductions['manual_deductions'] = $manualDeductions;

        $manualDeductionsSum = array_sum(array_column($manualDeductions, 'amount'));
        $deductionsTotal = $advance + $absence + $lectureAbsence + $uniformDeposit + $manualDeductionsSum;

        $gross = $base + $allowancesSum;
        $net = $gross - $deductionsTotal;

        $entry->update([
            'allowances' => $allowances,
            'deductions' => $deductions,
            'gross' => round($gross, 2),
            'net' => round($net, 2),
            'notes' => $data['notes'] ?? $entry->notes,
        ]);

        $this->refreshRunTotals($run);

        return back()->withSuccess('Entry updated.');
    }

    private function updateWorkbookEntry(PayrollEntry $entry, PayrollRun $run, array $data)
    {
        $daysWorked = (float) ($data['days_worked'] ?? $entry->days_worked);
        $holidayDays = (float) ($data['holiday_days'] ?? $entry->holiday_days);
        $overtimeDays = (float) ($data['overtime_days'] ?? $entry->overtime_days);
        $absentDays = (float) ($data['absent_days'] ?? $entry->absent_days);
        $dailyRate = (float) $entry->daily_rate;
        $calculator = new WorkbookPayrollCalculator;
        $basePay = $calculator->dayPay($dailyRate, $daysWorked, $holidayDays, $overtimeDays);

        $allowances = $entry->allowances ?? [];
        if (! is_array($allowances)) {
            $allowances = [];
        }
        $taskAllowances = $allowances['task_allowances'] ?? [];
        $manualAdditions = $this->normalizeManualLines($data['manual_additions'] ?? []);
        $allowances['task_allowances'] = $taskAllowances;
        $allowances['overtime'] = round($overtimeDays * $dailyRate, 2);
        $allowances['manual_additions'] = $manualAdditions;
        $gross = $basePay
            + $this->sumTaskAllowances($taskAllowances)
            + array_sum(array_column($manualAdditions, 'amount'));

        $deductions = $entry->deductions ?? [];
        if (! is_array($deductions)) {
            $deductions = [];
        }
        $advance = isset($data['advance_amount'])
            ? (float) $data['advance_amount']
            : (float) ($deductions['advance'] ?? 0);
        $lectureAbsence = round(isset($data['lecture_deduction'])
            ? (float) $data['lecture_deduction']
            : (float) ($deductions['lecture_absence'] ?? 0), 2);
        $uniformDeposit = round(isset($data['uniform_deduction'])
            ? (float) $data['uniform_deduction']
            : (float) ($deductions['uniform_deposit'] ?? 0), 2);
        $absenceRate = (float) $entry->absence_deduction_per_day;
        $absence = $calculator->absenceDeduction($absentDays, $absenceRate);
        $manualDeductions = $this->normalizeManualLines($data['manual_deductions'] ?? []);
        $deductions['absence'] = $absence;
        $deductions['advance'] = round($advance, 2);
        $deductions['lecture_absence'] = round($lectureAbsence, 2);
        $deductions['uniform_deposit'] = round($uniformDeposit, 2);
        $deductions['manual_deductions'] = $manualDeductions;
        $net = $gross - $advance - $absence - $lectureAbsence - $uniformDeposit
            - array_sum(array_column($manualDeductions, 'amount'));

        $updates = [
            'base_amount' => round($basePay, 2),
            'days_worked' => $daysWorked,
            'holiday_days' => $holidayDays,
            'overtime_days' => $overtimeDays,
            'absent_days' => $absentDays,
            'allowances' => $allowances,
            'deductions' => $deductions,
            'gross' => round($gross, 2),
            'net' => round($net, 2),
            'notes' => $data['notes'] ?? $entry->notes,
        ];
        if (is_array($entry->location_allocations) && $entry->location_allocations !== []) {
            $updates['location_allocations'] = (new PayrollLocationAllocator)->allocate(
                $entry->location_allocations,
                $daysWorked,
                $basePay,
                $gross - $basePay,
                $gross - $net,
                $gross,
                $net,
            );
        }

        $entry->update($updates);

        $this->refreshRunTotals($run);

        return back()->withSuccess('Entry updated.');
    }

    private function refreshRunTotals(PayrollRun $run): void
    {
        $entries = $run->entries()->get(['gross', 'net', 'deductions']);
        $deductionsTotal = 0.0;

        foreach ($entries as $entry) {
            $deductions = is_array($entry->deductions) ? $entry->deductions : [];
            $deductionsTotal += (float) ($deductions['advance'] ?? 0);
            $deductionsTotal += (float) ($deductions['absence'] ?? 0);
            $deductionsTotal += (float) ($deductions['lecture_absence'] ?? 0);
            $deductionsTotal += (float) ($deductions['uniform_deposit'] ?? 0);
            $manualDeductions = $deductions['manual_deductions'] ?? [];
            if (is_array($manualDeductions)) {
                $deductionsTotal += (float) array_sum(array_column($manualDeductions, 'amount'));
            }
        }

        $run->update([
            'gross_total' => round((float) $entries->sum('gross'), 2),
            'deductions_total' => round($deductionsTotal, 2),
            'net_total' => round((float) $entries->sum('net'), 2),
        ]);
    }

    /**
     * Normalize manual addition/deduction line items, dropping completely empty rows.
     */
    private function normalizeManualLines(array $lines): array
    {
        $result = [];
        foreach ($lines as $line) {
            if (! is_array($line)) {
                continue;
            }
            $label = trim((string) ($line['label'] ?? ''));
            $amount = (float) ($line['amount'] ?? 0);
            if ($label === '' && $amount <= 0) {
                continue;
            }
            $result[] = [
                'label' => $label !== '' ? $label : 'Manual',
                'amount' => round($amount, 2),
            ];
        }

        return $result;
    }

    /**
     * Sum task allowances supporting list or key/value shapes.
     */
    private function sumTaskAllowances($taskAllowances): float
    {
        $sum = 0.0;
        if (! is_array($taskAllowances)) {
            return $sum;
        }
        if (array_is_list($taskAllowances)) {
            foreach ($taskAllowances as $a) {
                if (is_array($a) && isset($a['amount'])) {
                    $sum += (float) $a['amount'];
                } elseif (is_numeric($a)) {
                    $sum += (float) $a;
                }
            }
        } else {
            foreach ($taskAllowances as $k => $v) {
                if (is_numeric($v)) {
                    $sum += (float) $v;
                } elseif (is_array($v) && isset($v['amount'])) {
                    $sum += (float) $v['amount'];
                }
            }
        }

        return $sum;
    }

    private function canManagePayProfiles(): bool
    {
        return Auth::user()?->hasAnyRole([
            'super_admin',
            'finance_officer',
            'accountant',
            'finance',
            'accounting',
            'finance_manager',
        ]) ?? false;
    }

    /**
     * Paygroup settings provide the default rate; a saved positive profile salary is an explicit override.
     *
     * @param  array<string, array{label: string, base_salary: float, is_position: bool, hierarchy: string|null, level: int|null}>  $groupDefinitions
     */
    private function monthlySalaryFor(PayProfile $profile, array $groupDefinitions): float
    {
        $individualOverride = (float) $profile->monthly_salary;

        return $individualOverride > 0
            ? $individualOverride
            : (float) ($groupDefinitions[$profile->payroll_group]['base_salary'] ?? 0);
    }

    private function isSuperAdmin(): bool
    {
        return Auth::user()?->hasRole('super_admin') ?? false;
    }
}
