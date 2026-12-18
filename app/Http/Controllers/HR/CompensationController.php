<?php

namespace App\Http\Controllers\HR;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Models\HR\HrCompChange;
use App\Models\HR\HrSalaryBand;
use App\Models\PayProfile;
use App\Models\PayrollRun;
use App\Models\Setting;
use App\Support\Finance\PayrollGroups;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\DB;
use App\Notifications\GenericDbNotification;
use App\Models\User;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class CompensationController extends Controller
{
    public function index(Request $request): \Inertia\Response {
        $perPage = (int) $request->query('perPage', 15);
        $q = (string) $request->query('q', '');
        $active = $request->query('active');

        $bands = HrSalaryBand::query()
            ->when(strlen($q) > 0, function($qq) use ($q){
                $qq->where('title','like',"%$q%")
                   ->orWhere('code','like',"%$q%");
            })
            ->when($active !== null && $active !== '', function($qq) use ($active){
                $qq->where('active', filter_var($active, FILTER_VALIDATE_BOOLEAN));
            })
            ->orderBy('title')
            ->paginate($perPage)
            ->withQueryString();

        $availableBands = HrSalaryBand::query()
            ->where('active', true)
            ->where('currency', 'MWK')
            ->orderBy('title')
            ->get(['id', 'code', 'title', 'min_amount', 'mid_amount', 'max_amount']);

        $changes = HrCompChange::with(['guardRelation:id,name,employee_id','band:id,code,title'])
            ->orderByRaw("CASE WHEN status='pending' THEN 0 WHEN status='approved' THEN 1 ELSE 2 END")
            ->orderByDesc('effective_date')
            ->paginate(15)
            ->through(function($c){
                return [
                    'id' => $c->id,
                    'change_type' => $c->change_type,
                    'amount' => $c->amount,
                    'currency' => $c->currency,
                    'effective_date' => optional($c->effective_date)->toDateString(),
                    'status' => $c->status,
                    'reason' => $c->reason,
                    'band' => $c->band ? [
                        'id' => $c->band->id,
                        'code' => $c->band->code,
                        'title' => $c->band->title,
                    ] : null,
                    'guard' => $c->guardRelation ? [
                        'id' => $c->guardRelation->id,
                        'name' => $c->guardRelation->name,
                        'employee_id' => $c->guardRelation->employee_id,
                    ] : null,
                ];
            })
            ->withQueryString();

        $guards = Guard::query()->where('status','active')->orderBy('name')->get(['id','name','employee_id']);

        return Inertia::render('HR/Compensation', [
            'bands' => $bands,
            'availableBands' => $availableBands,
            'changes' => $changes,
            'guards' => $guards,
            'filters' => [ 'q' => $q, 'active' => $active, 'perPage' => $perPage ],
            'payrollGroups' => PayrollGroups::definitions(),
            'promotionRoles' => PayrollGroups::PROMOTION_ROLES,
            'canManagePayroll' => ($request->user()?->hasAnyRole(['hr', 'hr_manager', 'super_admin']) ?? false)
                || ($request->user()?->can('hr.employees.manage') ?? false),
        ]);
    }

    public function updatePayrollGroups(Request $request): \Illuminate\Http\RedirectResponse
    {
        abort_unless(
            $request->user()?->hasAnyRole(['hr', 'hr_manager', 'super_admin'])
                || $request->user()?->can('hr.employees.manage'),
            403,
        );

        $data = $request->validate([
            'groups' => ['required', 'array', 'min:1', 'max:50'],
            'groups.*.key' => ['nullable', 'string', 'max:64', 'regex:/^[a-z0-9_]+$/'],
            'groups.*.label' => ['required', 'string', 'max:120'],
            'groups.*.base_salary' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
            'groups.*.off_days_per_week' => ['nullable', 'integer', 'min:0', 'max:6'],
            'groups.*.is_position' => ['sometimes', 'boolean'],
            'groups.*.hierarchy' => ['nullable', 'string', 'max:80'],
            'groups.*.level' => ['nullable', 'integer', 'min:1', 'max:100'],
            'groups.*.access_role' => ['nullable', 'string', Rule::in(array_keys(PayrollGroups::PROMOTION_ROLES))],
        ]);

        $currentDefinitions = PayrollGroups::definitions();
        $currentKeys = array_keys($currentDefinitions);
        $submittedKeys = [];
        $groups = [];

        foreach ($data['groups'] as $index => $group) {
            $key = $group['key'] ?? null;
            if ($key !== null && ! in_array($key, $currentKeys, true)) {
                throw ValidationException::withMessages([
                    "groups.{$index}.key" => 'This payroll group is no longer available. Refresh and try again.',
                ]);
            }

            $key ??= PayrollGroups::keyForLabel($group['label'], array_merge($currentKeys, $submittedKeys));
            if (isset($groups[$key])) {
                throw ValidationException::withMessages([
                    "groups.{$index}.label" => 'This group name creates a duplicate group key.',
                ]);
            }

            $isPosition = (bool) ($group['is_position'] ?? false);
            $hierarchy = trim((string) ($group['hierarchy'] ?? ''));
            $level = $group['level'] ?? null;
            $accessRole = $group['access_role'] ?? null;
            if ($isPosition && ($hierarchy === '' || $level === null)) {
                throw ValidationException::withMessages([
                    "groups.{$index}.hierarchy" => 'Every position needs a hierarchy and level.',
                ]);
            }

            $submittedKeys[] = $key;
            $groups[$key] = [
                'label' => trim($group['label']),
                'base_salary' => (float) $group['base_salary'],
                'off_days_per_week' => isset($group['off_days_per_week'])
                    ? (int) $group['off_days_per_week']
                    : null,
                'is_position' => $isPosition,
                'hierarchy' => $isPosition ? $hierarchy : null,
                'level' => $isPosition ? (int) $level : null,
                'access_role' => $isPosition ? $accessRole : null,
            ];
        }

        $removedKeys = array_diff($currentKeys, array_keys($groups));
        foreach ($removedKeys as $key) {
            if (PayProfile::query()->where('payroll_group', $key)->exists()
                || PayrollRun::query()->where('payroll_group', $key)->exists()
                || Guard::query()->where('position_paygroup', $key)->exists()) {
                throw ValidationException::withMessages([
                    'groups' => 'Groups assigned to payees, guard positions, or existing payroll runs cannot be removed.',
                ]);
            }
        }

        foreach ($currentDefinitions as $key => $definition) {
            if ($definition['is_position']
                && ! ($groups[$key]['is_position'] ?? false)
                && Guard::query()->where('position_paygroup', $key)->exists()) {
                throw ValidationException::withMessages([
                    'groups' => 'A group assigned as a guard position cannot be changed to a non-position group.',
                ]);
            }
        }

        Setting::setValue('finance.payroll.groups', $groups, 'finance');

        return back()->withSuccess('Pay groups, workday rules, salaries, and position hierarchies updated.');
    }

    public function storeBand(Request $request): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'title' => ['required','string','max:255'],
            'min_amount' => ['required','numeric','min:0'],
            'mid_amount' => ['required','numeric','gte:min_amount'],
            'max_amount' => ['required','numeric','gte:mid_amount'],
            'currency' => ['required', Rule::in(['MWK'])],
            'active' => ['boolean'],
        ]);

        DB::transaction(function () use ($data): void {
            $band = HrSalaryBand::create([
                ...$data,
                'code' => 'PENDING-'.Str::uuid(),
            ]);
            $sequence = $band->id;
            do {
                $code = 'BAND-'.str_pad((string) $sequence, 6, '0', STR_PAD_LEFT);
                $sequence++;
            } while (HrSalaryBand::query()->where('code', $code)->where('id', '!=', $band->id)->exists());

            $band->code = $code;
            $band->save();
        });

        return back()->with('success', 'Salary band created');
    }

    public function updateBand(Request $request, HrSalaryBand $band): \Illuminate\Http\RedirectResponse {
        if ($band->currency !== 'MWK') {
            throw ValidationException::withMessages([
                'currency' => 'This legacy band is not in MWK. Create a new MWK band using verified converted values instead of relabelling it.',
            ]);
        }

        $data = $request->validate([
            'title' => ['required','string','max:255'],
            'min_amount' => ['required','numeric','min:0'],
            'mid_amount' => ['required','numeric','gte:min_amount'],
            'max_amount' => ['required','numeric','gte:mid_amount'],
            'currency' => ['required', Rule::in(['MWK'])],
            'active' => ['boolean'],
        ]);
        $band->update($data);
        return back()->with('success', 'Salary band updated');
    }

    public function destroyBand(HrSalaryBand $band): \Illuminate\Http\RedirectResponse {
        $band->delete();
        return back()->with('success', 'Salary band deleted');
    }

    public function requestChange(Request $request): \Illuminate\Http\RedirectResponse {
        $data = $request->validate([
            'guard_id' => ['required','exists:guards,id'],
            'hr_salary_band_id' => [
                'nullable',
                'required_if:change_type,band_change',
                Rule::exists('hr_salary_bands', 'id')->where('active', true)->where('currency', 'MWK'),
            ],
            'amount' => ['nullable','numeric'],
            'currency' => ['required', Rule::in(['MWK'])],
            'change_type' => ['required','in:adjustment,band_change'],
            'effective_date' => ['required','date'],
            'reason' => ['nullable','string'],
        ]);
        $data['status'] = 'pending';
        $data['created_by'] = optional($request->user())->id;
        $change = HrCompChange::create($data);

        // Notify approvers
        try {
            $recipients = User::permission('hr.compensation.approve')->get();
            if ($recipients->isEmpty()) {
                $recipients = User::role('super_admin')->get();
            }
            if ($recipients->isNotEmpty()) {
                $payload = [
                    'title' => 'Compensation change requested',
                    'message' => sprintf('Guard ID %d · Type: %s · Effective: %s', $data['guard_id'], $data['change_type'], $data['effective_date']),
                    'url' => route('hr.compensation.index'),
                ];
                Notification::send($recipients, new GenericDbNotification($payload));
            }
        } catch (\Throwable $e) { /* swallow */ }
        return back()->with('success', 'Compensation change requested');
    }

    public function approve(Request $request, HrCompChange $change): \Illuminate\Http\RedirectResponse {
        abort_unless($change->status === 'pending', 409, 'Only pending compensation changes can be approved.');

        $change->status = 'approved';
        $change->approved_by = optional($request->user())->id;
        $change->save();

        // Notify requester
        try {
            if ($change->creator) {
                $payload = [
                    'title' => 'Compensation change approved',
                    'message' => sprintf('Your request for Guard ID %d has been approved.', $change->guard_id),
                    'url' => route('hr.compensation.index'),
                ];
                $change->creator->notify(new GenericDbNotification($payload));
            }
        } catch (\Throwable $e) { /* swallow */ }
        return back()->with('success', 'Change approved');
    }

    public function decline(Request $request, HrCompChange $change): \Illuminate\Http\RedirectResponse {
        $change->status = 'declined';
        $change->approved_by = optional($request->user())->id;
        $change->save();

        // Notify requester
        try {
            if ($change->creator) {
                $payload = [
                    'title' => 'Compensation change declined',
                    'message' => sprintf('Your request for Guard ID %d has been declined.', $change->guard_id),
                    'url' => route('hr.compensation.index'),
                ];
                $change->creator->notify(new GenericDbNotification($payload));
            }
        } catch (\Throwable $e) { /* swallow */ }
        return back()->with('success', 'Change declined');
    }

    public function changesExport(Request $request): \Symfony\Component\HttpFoundation\StreamedResponse {
        $filename = 'hr_compensation_changes_' . now()->format('Ymd_His') . '.csv';
        $rows = [];
        $rows[] = ['ID','Guard','Employee ID','Type','Band','Amount','Currency','Effective Date','Status','Requested By'];

        $items = HrCompChange::with(['guardRelation:id,name,employee_id','band:id,code,title','creator:id,name'])
            ->orderByDesc('created_at')
            ->get();

        foreach ($items as $c) {
            $rows[] = [
                $c->id,
                optional($c->guardRelation)->name,
                optional($c->guardRelation)->employee_id,
                $c->change_type,
                $c->band ? ($c->band->title ?: $c->band->code) : null,
                $c->amount,
                $c->currency,
                optional($c->effective_date)->toDateString(),
                $c->status,
                optional($c->creator)->name,
            ];
        }

        $callback = function () use ($rows) {
            $FH = fopen('php://output', 'w');
            foreach ($rows as $r) fputcsv($FH, $r);
            fclose($FH);
        };

        return response()->streamDownload($callback, $filename, [
            'Content-Type' => 'text/csv',
        ]);
    }
}
