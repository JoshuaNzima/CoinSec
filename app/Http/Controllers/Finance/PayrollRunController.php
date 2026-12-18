<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Mail\PayrollPayslipMail;
use App\Models\Guards\Attendance;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Guards\GuardAssignment;
use App\Models\PayProfile;
use App\Models\PayrollApproval;
use App\Models\PayrollEntry;
use App\Models\PayrollRun;
use App\Models\Setting;
use App\Models\User;
use App\Services\Finance\MalawiPayeCalculator;
use App\Services\Finance\PayrollLocationAllocator;
use App\Services\Finance\PayrollPayslipService;
use App\Services\Finance\WorkbookPayrollCalculator;
use App\Support\Finance\PayrollGroups;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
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

    public function approvalQueue(Request $request)
    {
        abort_unless($this->isHrApprover() || $this->isFinalAdmin(), 403);
        $approvalStatus = $this->isFinalAdmin() ? 'awaiting_admin' : 'awaiting_hr';

        $runs = PayrollRun::query()
            ->where('approval_status', $approvalStatus)
            ->withCount('entries')
            ->with('creator:id,name')
            ->orderBy('period_start')
            ->orderBy('id')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('Finance/Payroll/ApprovalQueue', [
            'runs' => $runs,
            'approvalStatus' => $approvalStatus,
            'routePrefix' => 'hr.payroll.approvals',
        ]);
    }

    public function create(Request $request)
    {
        $mode = $this->payrollMode($request);
        $payeeType = $mode === 'staff' ? 'user' : 'guard';
        $payeeProfiles = $this->profilesForPayroll(null, $payeeType);
        $payeeCounts = $payeeProfiles->countBy('payroll_group');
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
                        'payroll_eligible' => $profile?->payroll_eligible ?? true,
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
                        'department' => $user->department,
                        'status' => $user->status,
                        'is_inactive' => $user->status !== 'active',
                        'employee_role' => null,
                        'guard_type' => null,
                        'position' => null,
                        'site_name' => null,
                        'zone_name' => null,
                        'monthly_salary' => $salary,
                        'payroll_eligible' => $profile?->payroll_eligible ?? true,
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
            'payroll_eligible' => ['sometimes', 'boolean'],
            'salary_basis' => ['sometimes', Rule::in(['gross', 'net'])],
            'department' => ['sometimes', 'nullable', 'string', 'max:255'],
        ]);
        $grossSalary = (float) $data['monthly_salary'];
        if (($data['salary_basis'] ?? 'gross') === 'net') {
            if ($grossSalary <= 0) {
                throw ValidationException::withMessages([
                    'monthly_salary' => 'Enter a target net salary greater than zero.',
                ]);
            }

            $grossSalary = (new MalawiPayeCalculator)->calculateGrossFromNetMonthly($grossSalary);
            if ($grossSalary > 9_999_999_999.99) {
                throw ValidationException::withMessages([
                    'monthly_salary' => 'The target net salary exceeds the maximum supported gross salary.',
                ]);
            }
        }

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
                'monthly_salary' => $grossSalary,
                'payroll_group' => $data['payroll_group'],
                'payroll_eligible' => $data['payroll_eligible'] ?? true,
            ],
        );
        if ($payeeType === 'user' && array_key_exists('department', $data)) {
            User::query()->whereKey($payeeId)->update(['department' => $data['department']]);
        }

        $message = ($data['salary_basis'] ?? 'gross') === 'net'
            ? sprintf('Target net salary grossed up for PAYE only; gross monthly salary saved as MWK %s.', number_format($grossSalary, 2))
            : 'Base salary and payroll group updated.';

        return back()->withSuccess($message);
    }

    public function assignPayrollGroup(Request $request): RedirectResponse
    {
        abort_unless(
            $request->user()?->hasAnyRole(['hr', 'hr_manager', 'super_admin'])
                || $request->user()?->can('hr.employees.manage'),
            403,
        );

        $data = $request->validate([
            'mode' => ['required', Rule::in(['guards', 'staff'])],
            'payroll_group' => ['required', 'string', Rule::in(PayrollGroups::keys())],
            'payee_ids' => ['required', 'array', 'min:1'],
            'payee_ids.*' => ['required', 'integer', 'min:1', 'distinct'],
        ]);
        $payeeType = $data['mode'] === 'staff' ? 'user' : 'guard';
        $payeeIds = collect($data['payee_ids'])
            ->map(static fn ($id): int => (int) $id)
            ->unique()
            ->values();

        $eligiblePayeeIds = $payeeType === 'guard'
            ? Guard::withTrashed()->whereIn('id', $payeeIds)->pluck('id')->map(static fn ($id): int => (int) $id)
            : $this->staffUsersQuery()
                ->whereIn('id', $payeeIds)
                ->where(function (Builder $query): void {
                    $query->whereNull('employee_id')
                        ->orWhereNotIn('employee_id', Guard::withTrashed()
                            ->whereNotNull('employee_id')
                            ->select('employee_id'));
                })
                ->pluck('id')
                ->map(static fn ($id): int => (int) $id);

        if ($eligiblePayeeIds->count() !== $payeeIds->count()) {
            throw ValidationException::withMessages([
                'payee_ids' => 'Choose only eligible payees from the selected payroll mode.',
            ]);
        }

        DB::transaction(function () use ($eligiblePayeeIds, $payeeType, $data): void {
            foreach ($eligiblePayeeIds as $payeeId) {
                PayProfile::query()->updateOrCreate(
                    ['payee_type' => $payeeType, 'payee_id' => $payeeId],
                    [
                        'payroll_group' => $data['payroll_group'],
                        'payroll_eligible' => true,
                    ],
                );
            }
        });

        $groupLabel = PayrollGroups::label($data['payroll_group']);
        $count = $eligiblePayeeIds->count();

        return back()->withSuccess(
            "{$count} ".($count === 1 ? 'payee' : 'payees')." assigned to {$groupLabel}. Their previous group membership was removed.",
        );
    }

    public function resetProfileSalaries(Request $request): RedirectResponse
    {
        abort_unless(
            $request->user()?->hasAnyRole(['hr', 'hr_manager', 'super_admin'])
                || $request->user()?->can('hr.employees.manage'),
            403,
        );

        $data = $request->validate([
            'mode' => ['required', Rule::in(['guards', 'staff'])],
        ]);
        $payeeType = $data['mode'] === 'staff' ? 'user' : 'guard';
        $payees = $payeeType === 'guard'
            ? Guard::withTrashed()->select('id')
            : $this->staffUsersQuery()
                ->where(function (Builder $query): void {
                    $query->whereNull('employee_id')
                        ->orWhereNotIn('employee_id', Guard::withTrashed()
                            ->whereNotNull('employee_id')
                            ->select('employee_id'));
                })
                ->select('id');
        $resetCount = PayProfile::query()
            ->where('payee_type', $payeeType)
            ->whereIn('payee_id', $payees)
            ->where('monthly_salary', '>', 0)
            ->update([
                'monthly_salary' => 0,
                'updated_at' => now(),
            ]);

        $modeLabel = $data['mode'] === 'staff' ? 'staff' : 'Guard';
        $overrideLabel = $resetCount === 1 ? 'salary override' : 'salary overrides';
        $message = $resetCount > 0
            ? "{$resetCount} {$modeLabel} {$overrideLabel} reset; pay-group defaults now apply."
            : "No {$modeLabel} salary overrides needed resetting.";

        return back()->withSuccess($message);
    }

    public function store(Request $request)
    {
        abort_unless($this->isFinanceOfficer(), 403, 'Only Finance Officers can prepare payroll runs.');

        $data = $request->validate([
            'period_start' => 'required|date',
            'period_end' => 'required|date|after_or_equal:period_start',
            'payroll_group' => ['required', 'string', 'in:'.implode(',', PayrollGroups::keys())],
            'payee_type' => ['nullable', Rule::in(['guard', 'user'])],
        ]);
        $payeeType = $data['payee_type'] ?? 'guard';

        if ($this->profilesForPayroll($data['payroll_group'], $payeeType)->isEmpty()) {
            throw ValidationException::withMessages([
                'payroll_group' => 'No active eligible payees are assigned to this group. Ask HR to review payroll group membership.',
            ]);
        }

        $run = PayrollRun::create([
            'period_start' => $data['period_start'],
            'period_end' => $data['period_end'],
            'payroll_group' => $data['payroll_group'],
            'payee_type' => $payeeType,
            'payee_ids' => null,
            'status' => 'draft',
            'approval_status' => 'draft',
            'created_by' => Auth::id(),
        ]);

        return redirect()->route('finance.payroll.show', [
            'payroll' => $run,
            'mode' => $payeeType === 'user' ? 'staff' : 'guards',
        ]);
    }

    public function show(PayrollRun $payroll, Request $request)
    {
        $isHrApprovalRoute = $request->routeIs('hr.payroll.approvals.show');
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
        $payroll->load([
            'approvals.actor:id,name',
            'paidBy:id,name',
        ]);
        $payroll->setAttribute('approval_history', $payroll->approvals->map(fn (PayrollApproval $approval): array => [
            'id' => $approval->id,
            'stage' => $approval->stage,
            'action' => $approval->action,
            'actor_name' => $approval->actor_name,
            'actor_role' => $approval->actor_role,
            'note' => $approval->note,
            'created_at' => $approval->created_at?->toIso8601String(),
        ])->all());

        $workflowRun = $payroll->approval_status !== null;
        $canEditWorkflow = $workflowRun
            && $payroll->status === 'draft'
            && in_array($payroll->approval_status, ['draft', 'returned_to_finance'], true)
            && $this->isFinanceOfficer();
        $canReviewHr = $this->isHrApprover() && $payroll->approval_status === 'awaiting_hr';
        $canReviewAdmin = $this->isFinalAdmin() && $payroll->approval_status === 'awaiting_admin';
        $canMarkPaid = $this->canRecordPayrollPayment()
            && $payroll->approval_status === 'approved'
            && $payroll->status === 'processed'
            && $payroll->payment_status !== 'paid';
        $canDownloadPayslips = $payroll->approval_status === 'approved'
            && $payroll->status === 'processed'
            && $this->canViewPayrollDocuments();

        return Inertia::render('Finance/Payroll/Show', [
            'run' => $payroll,
            'locationSummary' => $this->locationSummary($locationEntries),
            'departmentSummary' => $payroll->payee_type === 'user'
                ? $this->departmentSummary($locationEntries)
                : [],
            'canManagePayProfiles' => $this->canManagePayProfiles(),
            'canEditPayroll' => $workflowRun
                ? $canEditWorkflow
                : ($payroll->status === 'draft' || $this->isSuperAdmin()),
            'canFinanceSign' => $workflowRun
                && $this->isFinanceOfficer()
                && $payroll->status === 'draft'
                && in_array($payroll->approval_status, ['draft', 'returned_to_finance'], true)
                && $allEntriesCount > 0,
            'canReviewHr' => $canReviewHr,
            'canReviewAdmin' => $canReviewAdmin,
            'canMarkPaid' => $canMarkPaid,
            'canDownloadPayslips' => $canDownloadPayslips,
            'routePrefix' => $isHrApprovalRoute ? 'hr.payroll.approvals' : 'finance.payroll',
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
        $departmentGroups = $payroll->payee_type === 'user'
            ? $this->departmentSummary($entries)
            : [];

        $filename = sprintf(
            'payroll-%s-%s.pdf',
            $payroll->id,
            $payroll->period_start->format('Y-m'),
        );

        return Pdf::loadView('pdf.finance-payroll', [
            'run' => $payroll,
            'entries' => $entries,
            'totalPayout' => round($entries->sum(fn (PayrollEntry $entry): float => (float) $entry->net), 2),
            'locationGroups' => $locationGroups,
            'departmentGroups' => $departmentGroups,
            'groupLabel' => PayrollGroups::label($payroll->payroll_group),
        ])->setPaper('a4', 'landscape')->download($filename);
    }

    public function process(PayrollRun $payroll)
    {
        return DB::transaction(function () use ($payroll) {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($payroll->id);

            if ($run->approval_status !== null) {
                abort_unless(
                    $this->isFinanceOfficer()
                        && $run->status === 'draft'
                        && in_array($run->approval_status, ['draft', 'returned_to_finance'], true),
                    403,
                    'Only Finance can generate or update payroll entries before sign-off.',
                );
            }

            abort_if($run->status !== 'draft' && ! $this->isSuperAdmin(), 403);

            if ($run->payroll_group !== 'all') {
                return $this->processWorkbookRun($run);
            }

            return $this->processLegacyRun($run);
        });
    }

    public function finalize(PayrollRun $payroll)
    {
        DB::transaction(function () use ($payroll): void {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($payroll->id);
            abort_if($run->approval_status !== null, 403, 'Use the required payroll approval stages to process this run.');
            abort_if($run->status !== 'draft', 403, 'Only draft payrolls can be processed.');

            if (! $run->entries()->exists()) {
                throw ValidationException::withMessages([
                    'payroll' => 'Generate payroll entries and review them before processing salary.',
                ]);
            }

            $run->update(['status' => 'processed']);
        });

        return back()->withSuccess('Salary processed. This payroll is now locked for editing.');
    }

    public function signFinance(Request $request, PayrollRun $payroll)
    {
        abort_unless($this->isFinanceOfficer(), 403);

        DB::transaction(function () use ($request, $payroll): void {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($payroll->id);
            abort_unless(
                $run->status === 'draft'
                    && in_array($run->approval_status, ['draft', 'returned_to_finance'], true),
                409,
                'This payroll is not awaiting Finance sign-off.',
            );
            if (! $run->entries()->exists()) {
                throw ValidationException::withMessages([
                    'payroll' => 'Generate payroll entries and review them before signing.',
                ]);
            }

            $run->update(['approval_status' => 'awaiting_hr']);
            $this->recordPayrollApproval($run, 'finance', 'signed', $request);
        });

        return back()->withSuccess('Finance sign-off recorded and payroll sent to HR for review.');
    }

    public function reviewHr(Request $request, PayrollRun $payroll)
    {
        abort_unless($this->isHrApprover(), 403);
        $data = $request->validate([
            'action' => ['required', Rule::in(['sign', 'return'])],
            'note' => ['nullable', 'required_if:action,return', 'string', 'min:5', 'max:2000'],
        ]);

        DB::transaction(function () use ($request, $payroll, $data): void {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($payroll->id);
            abort_unless(
                $run->status === 'draft' && $run->approval_status === 'awaiting_hr',
                409,
                'This payroll is not awaiting HR review.',
            );

            $returnToFinance = $data['action'] === 'return';
            $run->update([
                'approval_status' => $returnToFinance ? 'returned_to_finance' : 'awaiting_admin',
            ]);
            $this->recordPayrollApproval(
                $run,
                'hr',
                $returnToFinance ? 'returned_to_finance' : 'signed',
                $request,
                $data['note'] ?? null,
            );
        });

        return back()->withSuccess($data['action'] === 'return'
            ? 'Payroll returned to Finance with your review note.'
            : 'HR sign-off recorded and payroll sent to Admin for final review.');
    }

    public function reviewAdmin(Request $request, PayrollRun $payroll, PayrollPayslipService $payslips)
    {
        abort_unless($this->isFinalAdmin(), 403);
        $data = $request->validate([
            'action' => ['required', Rule::in(['sign', 'return'])],
            'note' => ['nullable', 'required_if:action,return', 'string', 'min:5', 'max:2000'],
        ]);

        DB::transaction(function () use ($request, $payroll, $data): void {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($payroll->id);
            abort_unless(
                $run->status === 'draft' && $run->approval_status === 'awaiting_admin',
                409,
                'This payroll is not awaiting Admin review.',
            );

            $returnToFinance = $data['action'] === 'return';
            $run->update($returnToFinance
                ? ['approval_status' => 'returned_to_finance']
                : ['approval_status' => 'approved', 'status' => 'processed']);
            $this->recordPayrollApproval(
                $run,
                'admin',
                $returnToFinance ? 'returned_to_finance' : 'signed',
                $request,
                $data['note'] ?? null,
            );
        });

        if ($data['action'] === 'return') {
            return back()->withSuccess('Payroll returned to Finance with your review note.');
        }

        $delivery = $this->queuePayslips($payroll->fresh(), $payslips);
        $message = "Final Admin sign-off recorded. {$delivery['queued']} payslip email(s) queued; "
            ."{$delivery['without_email']} skipped because no valid email address is recorded.";

        if ($delivery['failed'] > 0) {
            return back()->with('warning', "{$message} {$delivery['failed']} email(s) could not be queued.");
        }

        return back()->withSuccess($message);
    }

    public function markPaid(Request $request, PayrollRun $payroll)
    {
        abort_unless($this->canRecordPayrollPayment(), 403);
        $data = $request->validate([
            'payment_reference' => ['nullable', 'string', 'max:120'],
        ]);

        DB::transaction(function () use ($request, $payroll, $data): void {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($payroll->id);
            abort_unless(
                $run->approval_status === 'approved'
                    && $run->status === 'processed'
                    && $run->payment_status !== 'paid',
                409,
                'Only an approved, unpaid payroll can be marked as paid.',
            );

            $run->update([
                'payment_status' => 'paid',
                'paid_by' => $request->user()->id,
                'paid_at' => now(),
                'payment_reference' => $data['payment_reference'] ?? null,
            ]);
            $this->recordPayrollApproval($run, 'payment', 'marked_paid', $request, $data['payment_reference'] ?? null);
        });

        return back()->withSuccess('Payroll marked as paid.');
    }

    public function payslipsPdf(PayrollRun $payroll, PayrollPayslipService $payslips)
    {
        abort_unless($this->canDownloadRunPayslips($payroll), 403);
        $filename = sprintf('payslips-%s-%s.pdf', $payroll->id, $payroll->period_start->format('Y-m'));

        return response($payslips->pdf($payroll, $payslips->payslips($payroll)), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    public function entryPayslipPdf(PayrollRun $payroll, PayrollEntry $entry, PayrollPayslipService $payslips)
    {
        abort_unless($this->canDownloadRunPayslips($payroll), 403);
        abort_unless($entry->payroll_run_id === $payroll->id, 404);
        $payslip = collect($payslips->payslips($payroll))->firstWhere('entry_id', $entry->id);
        abort_if($payslip === null, 404);
        $filename = sprintf('payslip-%s-%s.pdf', $payroll->id, $entry->id);

        return response($payslips->pdf($payroll, [$payslip]), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="'.$filename.'"',
        ]);
    }

    /**
     * @return array{queued: int, without_email: int, failed: int}
     */
    private function queuePayslips(PayrollRun $run, PayrollPayslipService $payslips): array
    {
        $queued = 0;
        $withoutEmail = 0;
        $failed = 0;
        $periodLabel = $run->period_start->format('F Y');

        foreach ($payslips->payslips($run) as $payslip) {
            $email = trim((string) ($payslip['employee_email'] ?? ''));
            if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $withoutEmail++;

                continue;
            }

            try {
                $pdf = $payslips->pdf($run, [$payslip]);
                Mail::to($email)->queue(new PayrollPayslipMail(
                    $payslip['employee_name'],
                    $periodLabel,
                    $pdf,
                    sprintf('payslip-%s-%s.pdf', $run->id, $payslip['entry_id']),
                ));
                $queued++;
            } catch (\Throwable $exception) {
                $failed++;
                Log::error('Could not queue an approved payroll payslip.', [
                    'payroll_run_id' => $run->id,
                    'payroll_entry_id' => $payslip['entry_id'],
                    'exception' => $exception,
                ]);
            }
        }

        $run->update([
            'payslips_queued_count' => $queued,
            'payslips_queue_failures' => $failed,
        ]);

        return ['queued' => $queued, 'without_email' => $withoutEmail, 'failed' => $failed];
    }

    private function processWorkbookRun(PayrollRun $payroll)
    {
        $profiles = $this->profilesForPayroll(
            is_array($payroll->payee_ids) ? null : $payroll->payroll_group,
            $payroll->payee_type,
        );
        if (is_array($payroll->payee_ids)) {
            $selectedPayeeIds = collect($payroll->payee_ids)
                ->map(static fn ($id): int => (int) $id);
            $profiles = $profiles->filter(
                static fn (PayProfile $profile): bool => $selectedPayeeIds->contains((int) $profile->payee_id),
            )->values();
        }

        if ($profiles->isEmpty()) {
            throw ValidationException::withMessages([
                'payroll_group' => 'No active payees are assigned to this group. Assign payees in Manage base salaries before generating the run.',
            ]);
        }

        $start = $payroll->period_start;
        $end = $payroll->period_end;
        $periodDays = (float) min(31, $start->diffInDays($end) + 1);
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
        $payeCalculator = new MalawiPayeCalculator;
        $locationAllocator = new PayrollLocationAllocator;

        $groupDefinitions = PayrollGroups::definitions();
        $usersById = User::query()
            ->whereIn('id', $profiles->where('payee_type', 'user')->pluck('payee_id')->unique())
            ->with('roles')
            ->get(['id', 'department'])
            ->keyBy('id');
        $entries = $profiles->map(function (PayProfile $profile) use ($attendanceByGuard, $assignmentsByGuard, $defaults, $calculator, $payeCalculator, $locationAllocator, $groupDefinitions, $periodDays, $start, $usersById): array {
            $user = $profile->payee_type === 'user' ? $usersById->get($profile->payee_id) : null;
            $offDaysPerWeek = $groupDefinitions[$profile->payroll_group]['off_days_per_week'] ?? null;
            $monthlyWorkingDays = $offDaysPerWeek !== null
                ? $calculator->monthlyWorkingDaysForOffDays($offDaysPerWeek)
                : ($profile->payee_type === 'guard'
                    ? WorkbookPayrollCalculator::GUARD_MONTHLY_WORKING_DAYS
                    : $this->staffMonthlyWorkingDays($user?->roles->pluck('name')->all() ?? []));
            $daysWorked = $profile->payee_type === 'user'
                ? round($monthlyWorkingDays * $periodDays / $start->daysInMonth, 2)
                : 0.0;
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
            $dailyRate = $calculator->dailyRate($monthlySalary, $monthlyWorkingDays);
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
            $gross = round($basePay, 2);
            $paye = $payeCalculator->calculateMonthly($gross);
            $deductionsTotal = $advance + $absenceDeduction + $paye;
            $net = round($gross - $deductionsTotal + $allowanceTotal, 2);
            $locationAllocations = $locationAllocator->allocate(
                array_values($locationDays),
                $daysWorked,
                $basePay,
                $allowanceTotal,
                $deductionsTotal,
                $gross,
                $net,
                $paye,
            );

            return [
                'payee_type' => $profile->payee_type,
                'payee_id' => $profile->payee_id,
                'department' => $profile->payee_type === 'user'
                    ? $user?->department
                    : null,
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
                    'paye' => $paye,
                    'paye_taxable_income' => $gross,
                    'paye_tax_treatment' => PayrollEntry::PAYE_TAX_TREATMENT_POST_TAX_ADDITIONS,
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

        $nextStep = $payroll->approval_status !== null
            ? 'Review and edit the entries, then sign the payroll to send it for approval.'
            : 'Review and edit the entries, then process salary to lock the run.';

        return back()->withSuccess("Payroll entries generated as a draft. {$nextStep}");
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
        $profiles = $allProfiles
            ->filter(fn (PayProfile $profile): bool => ($profile->payroll_eligible ?? true)
                && ($payrollGroup === null || $profile->payroll_group === $payrollGroup)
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

    /**
     * @param  array<int, string>  $roles
     */
    private function staffMonthlyWorkingDays(array $roles): int
    {
        $guardBasisRoles = [
            'zone_commander',
            'sergeant',
            'supervisor',
            'control_room_operator',
            'driver',
            'front_office',
            'executive_assistant',
            'personal_assistant',
            'receptionist',
        ];

        return array_intersect($guardBasisRoles, $roles) !== []
            ? WorkbookPayrollCalculator::GUARD_MONTHLY_WORKING_DAYS
            : WorkbookPayrollCalculator::OFFICER_MONTHLY_WORKING_DAYS;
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
            $additionComponents = $this->payrollAdditionComponents($entry);
            $deductionComponents = $this->payrollDeductionComponents($entry);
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
                    'additions' => array_sum(array_column($additionComponents, 'amount')),
                    'deductions' => array_sum(array_column($deductionComponents, 'amount')),
                    'paye' => (float) (($entry->deductions['paye'] ?? 0)),
                    'net' => (float) $entry->net,
                ]];
            $additionBreakdowns = $this->allocatePayrollComponents($additionComponents, $allocations);
            $deductionBreakdowns = $this->allocatePayrollComponents($deductionComponents, $allocations);

            foreach ($allocations as $allocationIndex => $allocation) {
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
                        'additions' => 0.0,
                        'paye' => 0.0,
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
                    'additions' => 0.0,
                    'addition_breakdown' => [],
                    'paye' => 0.0,
                    'deductions' => 0.0,
                    'deduction_breakdown' => [],
                    'net' => 0.0,
                ];
                foreach (['days_worked', 'gross', 'paye', 'deductions', 'net'] as $amount) {
                    $value = $amount === 'deductions'
                        ? (float) ($allocation['deductions'] ?? 0)
                        : (float) ($allocation[$amount] ?? 0);
                    $summary[$key]['payees'][$payeeKey][$amount] += $value;
                    $summary[$key][$amount] += $value;
                }
                $additionAmount = array_sum(array_column($additionBreakdowns[$allocationIndex], 'amount'));
                $summary[$key]['payees'][$payeeKey]['additions'] += $additionAmount;
                $summary[$key]['additions'] += $additionAmount;
                $summary[$key]['payees'][$payeeKey]['addition_breakdown'] = [
                    ...$summary[$key]['payees'][$payeeKey]['addition_breakdown'],
                    ...$additionBreakdowns[$allocationIndex],
                ];
                $summary[$key]['payees'][$payeeKey]['deduction_breakdown'] = [
                    ...$summary[$key]['payees'][$payeeKey]['deduction_breakdown'],
                    ...$deductionBreakdowns[$allocationIndex],
                ];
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
     * @return array<int, array<string, mixed>>
     */
    private function departmentSummary(Collection $entries): array
    {
        $users = User::query()
            ->whereIn('id', $entries->where('payee_type', 'user')->pluck('payee_id')->unique())
            ->get(['id', 'name'])
            ->keyBy('id');
        $summary = [];

        foreach ($entries as $entry) {
            $user = $users->get($entry->payee_id);
            $department = trim((string) $entry->department);
            $key = strtolower($department);
            $deductions = is_array($entry->deductions) ? $entry->deductions : [];
            $paye = (float) ($deductions['paye'] ?? 0);
            $additionBreakdown = array_values($this->payrollAdditionComponents($entry));
            $deductionBreakdown = array_values($this->payrollDeductionComponents($entry));
            $additions = array_sum(array_column($additionBreakdown, 'amount'));
            $deductionTotal = array_sum(array_column($deductionBreakdown, 'amount'));

            if (! isset($summary[$key])) {
                $summary[$key] = [
                    'department_name' => $department !== '' ? $department : null,
                    'payees' => [],
                    'payee_count' => 0,
                    'days_worked' => 0.0,
                    'gross' => 0.0,
                    'additions' => 0.0,
                    'paye' => 0.0,
                    'deductions' => 0.0,
                    'net' => 0.0,
                ];
            }

            $summary[$key]['payees'][] = [
                'payee_type' => $entry->payee_type,
                'payee_id' => (int) $entry->payee_id,
                'payee_name' => $entry->payee_name ?? $user?->name,
                'entry' => [
                    'id' => (int) $entry->id,
                    'payee_type' => $entry->payee_type,
                    'payee_id' => (int) $entry->payee_id,
                    'payee_name' => $entry->payee_name ?? $user?->name,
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
                'days_worked' => (float) $entry->days_worked,
                'gross' => (float) $entry->gross,
                'additions' => $additions,
                'addition_breakdown' => $additionBreakdown,
                'paye' => $paye,
                'deductions' => $deductionTotal,
                'net' => (float) $entry->net,
                'deduction_breakdown' => $deductionBreakdown,
            ];

            $summary[$key]['payee_count']++;
            $summary[$key]['days_worked'] += (float) $entry->days_worked;
            $summary[$key]['gross'] += (float) $entry->gross;
            $summary[$key]['additions'] += $additions;
            $summary[$key]['paye'] += $paye;
            $summary[$key]['deductions'] += $deductionTotal;
            $summary[$key]['net'] += (float) $entry->net;
        }

        $summary = array_values($summary);
        usort($summary, static fn (array $a, array $b): int => [
            $a['department_name'] === null ? 1 : 0,
            $a['department_name'] ?? '',
        ] <=> [
            $b['department_name'] === null ? 1 : 0,
            $b['department_name'] ?? '',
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
            $additionComponents = $this->payrollAdditionComponents($entry);
            $deductionComponents = $this->payrollDeductionComponents($entry);
            $allocations = is_array($entry->location_allocations) && $entry->location_allocations !== []
                ? $entry->location_allocations
                : [[
                    'zone_name' => null,
                    'client_name' => null,
                    'site_name' => null,
                    'days_worked' => (float) $entry->days_worked,
                    'gross' => (float) $entry->gross,
                    'additions' => array_sum(array_column($additionComponents, 'amount')),
                    'deductions' => array_sum(array_column($deductionComponents, 'amount')),
                    'net' => (float) $entry->net,
                ]];
            $additionBreakdowns = $this->allocatePayrollComponents($additionComponents, $allocations);
            $deductionBreakdowns = $this->allocatePayrollComponents($deductionComponents, $allocations);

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
                    'additions' => 0.0,
                    'deductions' => 0.0,
                    'net' => 0.0,
                ];
                $groups[$zoneKey]['locations'][$locationKey] ??= [
                    'client_name' => $location['client_name'],
                    'site_name' => $location['site_name'],
                    'rows' => [],
                ];

                $row = [
                    'payee_name' => $entry->payee_name,
                    'payee_id' => (int) $entry->payee_id,
                    'employee_id' => $entry->employee_id,
                    'payee_type' => $entry->payee_type,
                    'days_worked' => (float) ($allocation['days_worked'] ?? 0),
                    'gross' => (float) ($allocation['gross'] ?? 0),
                    'additions' => array_sum(array_column($additionBreakdowns[$allocationIndex], 'amount')),
                    'addition_breakdown' => $additionBreakdowns[$allocationIndex],
                    'deductions' => (float) ($allocation['deductions'] ?? 0),
                    'deduction_breakdown' => $deductionBreakdowns[$allocationIndex],
                    'net' => (float) ($allocation['net'] ?? 0),
                ];
                $groups[$zoneKey]['locations'][$locationKey]['rows'][] = $row;
                foreach (['days_worked', 'gross', 'additions', 'deductions', 'net'] as $amount) {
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
            'paye' => 'PAYE income tax',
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

        foreach ($this->payrollNamedComponents($deductions['manual_deductions'] ?? [], 'Other deduction') as $index => $line) {
            if ($line['amount'] > 0) {
                $components['manual_'.$index] = $line;
            }
        }

        $unclassifiedTotal = (float) $entry->gross - (float) $entry->net;
        if (($deductions['paye_tax_treatment'] ?? null) === PayrollEntry::PAYE_TAX_TREATMENT_POST_TAX_ADDITIONS) {
            $unclassifiedTotal += array_sum(array_column($this->payrollAdditionComponents($entry), 'amount'));
        }
        $unclassifiedAmount = max(
            0,
            round($unclassifiedTotal - array_sum(array_column($components, 'amount')), 2),
        );
        if ($unclassifiedAmount > 0) {
            $components['other'] = ['label' => 'Other deductions', 'amount' => $unclassifiedAmount];
        }

        return $components;
    }

    /**
     * @return array<int, array{label: string, amount: float}>
     */
    private function payrollAdditionComponents(PayrollEntry $entry): array
    {
        $allowances = is_array($entry->allowances) ? $entry->allowances : [];

        return [
            ...$this->payrollNamedComponents($allowances['task_allowances'] ?? [], 'Allowance'),
            ...$this->payrollNamedComponents($allowances['manual_additions'] ?? [], 'Addition'),
        ];
    }

    /**
     * @return array<int, array{label: string, amount: float}>
     */
    private function payrollNamedComponents(mixed $items, string $fallback): array
    {
        if (! is_array($items)) {
            return [];
        }

        $components = [];
        foreach ($items as $key => $item) {
            if (is_array($item) && is_numeric($item['amount'] ?? null)) {
                $amount = (float) $item['amount'];
                $label = trim((string) ($item['label'] ?? $item['name'] ?? ''));
            } elseif (is_numeric($item)) {
                $amount = (float) $item;
                $label = is_string($key) ? str_replace('_', ' ', ucfirst($key)) : '';
            } else {
                continue;
            }

            if ($amount !== 0.0) {
                $components[] = [
                    'label' => $label !== '' ? $label : $fallback,
                    'amount' => $amount,
                ];
            }
        }

        return $components;
    }

    /**
     * @param  array<int, array{label: string, amount: float}>  $components
     * @param  array<int, array<string, mixed>>  $allocations
     * @return array<int, array<int, array{label: string, amount: float}>>
     */
    private function allocatePayrollComponents(array $components, array $allocations): array
    {
        $breakdowns = array_fill(0, count($allocations), []);
        if ($allocations === []) {
            return $breakdowns;
        }

        $weights = array_map(
            static fn (array $allocation): float => max(0, (float) ($allocation['days_worked'] ?? 0)),
            $allocations,
        );
        $totalDays = array_sum($weights);

        foreach ($components as $component) {
            $allocated = 0.0;
            foreach ($allocations as $index => $allocation) {
                $share = $index === array_key_last($allocations)
                    ? round($component['amount'] - $allocated, 2)
                    : ($totalDays > 0
                        ? round($component['amount'] * $weights[$index] / $totalDays, 2)
                        : ($index === 0 ? $component['amount'] : 0.0));
                $allocated += $share;
                if ($share !== 0.0) {
                    $breakdowns[$index][] = [
                        'label' => $component['label'],
                        'amount' => $share,
                    ];
                }
            }
        }

        return $breakdowns;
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
        $departmentByUserId = User::query()
            ->whereIn('id', $profiles->where('payee_type', 'user')->pluck('payee_id')->unique())
            ->pluck('department', 'id');
        $payeCalculator = new MalawiPayeCalculator;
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

            $gross = round($monthly + $overtimeAmount, 2);
            $paye = $payeCalculator->calculateMonthly($gross);
            $deductions = $advance + $absenceDeduction + $paye;
            $net = round($gross - $deductions + $allowancesSum, 2);

            $entry = $payroll->entries()->create([
                'payee_type' => $payeeType,
                'payee_id' => $payeeId,
                'department' => $payeeType === 'user' ? $departmentByUserId->get($payeeId) : null,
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
                    'paye' => $paye,
                    'paye_taxable_income' => round($gross, 2),
                    'paye_tax_treatment' => PayrollEntry::PAYE_TAX_TREATMENT_POST_TAX_ADDITIONS,
                ],

                'gross' => round($gross, 2),
                'net' => round($net, 2),
                'notes' => null,
            ]);

            $grossTotal += (float) $entry->gross;
            $netTotal += (float) $entry->net;
            $deductionsTotal += (float) (
                ($entry->deductions['advance'] ?? 0)
                + ($entry->deductions['absence'] ?? 0)
                + ($entry->deductions['paye'] ?? 0)
            );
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
        return DB::transaction(function () use ($entry, $request) {
            $run = PayrollRun::query()->lockForUpdate()->findOrFail($entry->payroll_run_id);
            $entry = PayrollEntry::query()->lockForUpdate()->findOrFail($entry->id);
            if ($run->approval_status !== null) {
                abort_unless(
                    $this->isFinanceOfficer()
                        && $run->status === 'draft'
                        && in_array($run->approval_status, ['draft', 'returned_to_finance'], true),
                    403,
                    'Only Finance can edit entries before sign-off or after a return.',
                );
            } else {
                abort_if($run->status !== 'draft' && ! $this->isSuperAdmin(), 403);
            }

            $data = $request->validate([
                'overtime_amount' => 'nullable|numeric|min:0',
                'days_worked' => 'nullable|numeric|min:0|max:31',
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

            $postTaxAdditions = $this->sumTaskAllowances($taskAllowances)
                + array_sum(array_column($manualAdditions, 'amount'));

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
            $gross = round($base + $overtimeAmount, 2);
            if (array_key_exists('paye', $deductions)) {
                $deductions['paye_taxable_income'] = round($gross, 2);
                $deductions['paye'] = (new MalawiPayeCalculator)->calculateMonthly($gross);
            }
            $deductions['paye_tax_treatment'] = PayrollEntry::PAYE_TAX_TREATMENT_POST_TAX_ADDITIONS;
            $paye = (float) ($deductions['paye'] ?? 0);
            $deductionsTotal = $advance + $absence + $lectureAbsence + $uniformDeposit + $manualDeductionsSum + $paye;
            $net = round($gross - $deductionsTotal + $postTaxAdditions, 2);

            $entry->update([
                'allowances' => $allowances,
                'deductions' => $deductions,
                'gross' => round($gross, 2),
                'net' => round($net, 2),
                'notes' => $data['notes'] ?? $entry->notes,
            ]);

            $this->refreshRunTotals($run);

            return back()->withSuccess('Entry updated.');
        });
    }

    private function updateWorkbookEntry(PayrollEntry $entry, PayrollRun $run, array $data)
    {
        $daysWorked = (float) ($data['days_worked'] ?? $entry->days_worked);
        $holidayDays = (float) ($data['holiday_days'] ?? $entry->holiday_days);
        $overtimeDays = (float) ($data['overtime_days'] ?? $entry->overtime_days);
        $absentDays = (float) ($data['absent_days'] ?? $entry->absent_days);
        $dailyRate = (float) $entry->daily_rate;
        $calculator = new WorkbookPayrollCalculator;
        $basePay = $calculator->dayPay($dailyRate, $daysWorked, $holidayDays, 0);
        $overtimeAmount = round($overtimeDays * $dailyRate, 2);

        $allowances = $entry->allowances ?? [];
        if (! is_array($allowances)) {
            $allowances = [];
        }
        $taskAllowances = $allowances['task_allowances'] ?? [];
        $manualAdditions = $this->normalizeManualLines($data['manual_additions'] ?? []);
        $postTaxAdditions = $this->sumTaskAllowances($taskAllowances)
            + array_sum(array_column($manualAdditions, 'amount'));
        $allowances['task_allowances'] = $taskAllowances;
        $allowances['overtime'] = $overtimeAmount;
        $allowances['manual_additions'] = $manualAdditions;
        $gross = round($basePay + $overtimeAmount, 2);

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
        $deductions['paye_tax_treatment'] = PayrollEntry::PAYE_TAX_TREATMENT_POST_TAX_ADDITIONS;
        if (array_key_exists('paye', $deductions)) {
            $deductions['paye_taxable_income'] = round($gross, 2);
            $deductions['paye'] = (new MalawiPayeCalculator)->calculateMonthly($gross);
        }
        $paye = (float) ($deductions['paye'] ?? 0);
        $deductionsTotal = $advance + $absence + $lectureAbsence + $uniformDeposit + $paye
            + array_sum(array_column($manualDeductions, 'amount'));
        $net = round($gross - $deductionsTotal + $postTaxAdditions, 2);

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
                $overtimeAmount + $postTaxAdditions,
                $deductionsTotal,
                $gross,
                $net,
                $paye,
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
            $deductionsTotal += (float) ($deductions['paye'] ?? 0);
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

    private function isFinanceOfficer(): bool
    {
        return Auth::user()?->hasRole('finance_officer') ?? false;
    }

    private function isHrApprover(): bool
    {
        return Auth::user()?->hasAnyRole(['hr', 'hr_manager', 'human_resources']) ?? false;
    }

    private function isFinalAdmin(): bool
    {
        $user = Auth::user();

        return ($user?->hasRole('admin') ?? false)
            && ! ($user?->hasRole('super_admin') ?? false);
    }

    private function canRecordPayrollPayment(): bool
    {
        return $this->isHrApprover()
            || (Auth::user()?->hasAnyRole([
                'finance_officer',
                'accountant',
                'finance',
                'accounting',
                'finance_manager',
            ]) ?? false);
    }

    private function canViewPayrollDocuments(): bool
    {
        return $this->isHrApprover()
            || $this->isFinalAdmin()
            || (Auth::user()?->hasAnyRole([
                'finance_officer',
                'accountant',
                'finance',
                'accounting',
                'finance_manager',
            ]) ?? false);
    }

    private function canDownloadRunPayslips(PayrollRun $payroll): bool
    {
        return $payroll->approval_status === 'approved'
            && $payroll->status === 'processed'
            && $this->canViewPayrollDocuments();
    }

    private function recordPayrollApproval(
        PayrollRun $run,
        string $stage,
        string $action,
        Request $request,
        ?string $note = null,
    ): void {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);

        $actorRoles = $actor->getRoleNames()->all();
        $stageRole = match ($stage) {
            'finance' => 'finance_officer',
            'hr' => collect($actorRoles)->first(fn (string $role): bool => in_array(
                $role,
                ['hr', 'hr_manager', 'human_resources'],
                true,
            )),
            'admin' => 'admin',
            'payment' => collect($actorRoles)->first(fn (string $role): bool => in_array(
                $role,
                [
                    'hr',
                    'hr_manager',
                    'human_resources',
                    'finance_officer',
                    'accountant',
                    'finance',
                    'accounting',
                    'finance_manager',
                ],
                true,
            )),
            default => null,
        };

        PayrollApproval::create([
            'payroll_run_id' => $run->id,
            'stage' => $stage,
            'action' => $action,
            'actor_id' => $actor->id,
            'actor_name' => $actor->name,
            'actor_role' => $stageRole ?? 'unknown',
            'note' => $note,
            'ip_address' => $request->ip(),
        ]);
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
