<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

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
            'default_tax_percentage' => ['required', 'numeric', 'min:0.01', 'max:100'],
            'payment_terms_days' => ['required', 'integer', 'min:0', 'max:365'],
        ]);

        Setting::setValue('finance.invoice.defaults', $defaults, 'finance');

        return back()->withSuccess('Invoice defaults updated.');
    }

}
