<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Models\Guards\Guard;
use App\Models\PayrollRun;
use App\Models\PayProfile;
use App\Models\Setting;
use App\Support\Finance\PayrollGroups;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class FinanceSettingsController extends Controller
{
    public function updatePayrollDefaults(Request $request): RedirectResponse
    {
        $defaults = $request->validate([
            'guard_absence_deduction_per_day' => ['required', 'numeric', 'min:0'],
            'staff_absence_deduction_per_day' => ['required', 'numeric', 'min:0'],
            'overtime_multiplier_default' => ['required', 'numeric', 'min:1', 'max:10'],
        ]);

        Setting::setValue('finance.payroll.defaults', $defaults, 'finance');

        return back()->withSuccess('Payroll defaults updated.');
    }

    public function updateInvoiceDefaults(Request $request): RedirectResponse
    {
        $defaults = $request->validate([
            'default_tax_percentage' => ['required', 'numeric', 'min:0', 'max:100'],
            'payment_terms_days' => ['required', 'integer', 'min:0', 'max:365'],
        ]);

        Setting::setValue('finance.invoice.defaults', $defaults, 'finance');

        return back()->withSuccess('Invoice defaults updated.');
    }

    public function updatePayrollGroups(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'groups' => ['required', 'array', 'min:1', 'max:50'],
            'groups.*.key' => ['nullable', 'string', 'max:64', 'regex:/^[a-z0-9_]+$/'],
            'groups.*.label' => ['required', 'string', 'max:120'],
            'groups.*.base_salary' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
            'groups.*.is_position' => ['sometimes', 'boolean'],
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

            $submittedKeys[] = $key;
            $groups[$key] = [
                'label' => trim($group['label']),
                'base_salary' => (float) $group['base_salary'],
                'is_position' => (bool) ($group['is_position'] ?? false),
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

        return back()->withSuccess('Payroll groups and base salaries updated.');
    }
}
