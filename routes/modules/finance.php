<?php

use App\Http\Controllers\Admin\PaymentController;
use App\Http\Controllers\Finance\ApprovalController;
use App\Http\Controllers\Finance\AttendanceReadOnlyController;
use App\Http\Controllers\Finance\BudgetController;
use App\Http\Controllers\Finance\DashboardController;
use App\Http\Controllers\Finance\ExpenseController;
use App\Http\Controllers\Finance\FinanceSettingsController;
use App\Http\Controllers\Finance\InvoiceController;
use App\Http\Controllers\Finance\PaymentGatewayWebhookController;
use App\Http\Controllers\Finance\PayrollRunController;
use App\Http\Controllers\Finance\PettyCashController;
use App\Http\Controllers\Finance\ReconciliationController;
use App\Http\Controllers\Finance\RequisitionReadOnlyController;
use App\Http\Controllers\Profile\ProfileDashboardController;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Route;

// Configure rate limiters for invoice operations
RateLimiter::for('invoice-operations', function () {
    return Limit::perMinute(60)->by(request()->user()?->id ?: request()->ip());
});

RateLimiter::for('invoice-create', function () {
    return Limit::perMinute(10)->by(request()->user()?->id ?: request()->ip());
});

Route::prefix('finance')->name('finance.')->group(function () {
    // Payment gateway webhooks must be publicly accessible (gateway -> our server).
    // For real integrations, verify signatures using per-gateway secrets.
    Route::post('payments/webhook/{gateway}', [PaymentGatewayWebhookController::class, 'handle'])
        ->name('payments.webhook');

    // Finance module routes
    Route::middleware(['auth', 'role:super_admin|finance_officer|accountant|finance|accounting|finance_manager|asset_manager|guard|client'])
        ->group(function () {
            Route::get('/', [DashboardController::class, 'index'])
                ->name('dashboard');

            // Analytics & Reports
            Route::get('analytics', [DashboardController::class, 'analytics'])
                ->name('analytics');
            Route::get('reports', [DashboardController::class, 'reports'])
                ->name('reports');
            Route::get('reports/export', [DashboardController::class, 'export'])
                ->name('reports.export');
            Route::post('reports/email', [DashboardController::class, 'email'])
                ->name('reports.email');

            Route::middleware(['role:super_admin|finance_officer|accountant|finance|accounting|finance_manager'])
                ->group(function () {
                    Route::get('settings', [DashboardController::class, 'settings'])
                        ->name('settings');
                    Route::post('settings/payroll-defaults', [FinanceSettingsController::class, 'updatePayrollDefaults'])
                        ->name('settings.payroll-defaults');
                    Route::post('settings/invoice-defaults', [FinanceSettingsController::class, 'updateInvoiceDefaults'])
                        ->name('settings.invoice-defaults');
                });

            Route::get('me', [ProfileDashboardController::class, 'index'])->name('profile');

            Route::middleware(['role:super_admin|finance_officer|accountant|finance|accounting|finance_manager'])
                ->get('requisitions', [RequisitionReadOnlyController::class, 'index'])
                ->name('requisitions.index');
            Route::middleware(['role:super_admin|finance_officer|accountant|finance|accounting|finance_manager'])
                ->get('attendance', [AttendanceReadOnlyController::class, 'index'])
                ->name('attendance.index');

            // Drilldown API endpoints (returns JSON)
            Route::get('drilldown/month/{year}/{month}', [DashboardController::class, 'monthDrilldown'])
                ->name('drilldown.month');

            Route::get('drilldown/budget/{budget}', [DashboardController::class, 'budgetDrilldown'])
                ->name('drilldown.budget');

            // Expense Management
            Route::resource('expenses', ExpenseController::class);
            Route::post('expenses/{expense}/approve', [ExpenseController::class, 'approve'])
                ->name('expenses.approve')
                ->middleware('can:approve,expense');
            Route::post('expenses/{expense}/reject', [ExpenseController::class, 'reject'])
                ->name('expenses.reject')
                ->middleware('can:reject,expense');
            Route::post('expenses/{expense}/resubmit', [ExpenseController::class, 'resubmit'])
                ->name('expenses.resubmit')
                ->middleware('can:resubmit,expense');

            // Invoice Management (custom endpoints must come BEFORE the resource route)
            Route::middleware(['throttle:invoice-operations'])->group(function () {
                Route::get('invoices/next-number', [InvoiceController::class, 'nextNumber'])
                    ->name('invoices.next-number');
                Route::get('invoices/service-line-items', [InvoiceController::class, 'serviceLineItems'])
                    ->name('invoices.service-line-items');
                Route::get('invoices/{invoice}/pdf', [InvoiceController::class, 'pdf'])
                    ->name('invoices.pdf');
                Route::get('invoices/{invoice}/print', [InvoiceController::class, 'print'])
                    ->name('invoices.print');
                Route::get('invoices/{invoice}/audit-log', [InvoiceController::class, 'auditLog'])
                    ->name('invoices.audit-log')
                    ->middleware('can:view,invoice');
                Route::post('invoices/{invoice}/send', [InvoiceController::class, 'send'])
                    ->name('invoices.send');
                Route::post('invoices/{invoice}/mark-paid', [InvoiceController::class, 'markPaid'])
                    ->name('invoices.mark-paid');
                Route::post('invoices/{invoice}/cancel', [InvoiceController::class, 'cancel'])
                    ->name('invoices.cancel');
                Route::post('invoices/{invoice}/record-payment', [InvoiceController::class, 'recordPayment'])
                    ->name('invoices.record-payment');
            });

            // Invoice CRUD operations with stricter rate limit
            Route::middleware(['throttle:invoice-create'])->group(function () {
                Route::resource('invoices', InvoiceController::class)->except(['create']);
            });

            // Payroll
            Route::get('payroll', [PayrollRunController::class, 'index'])->name('payroll.index');
            Route::middleware(['role:super_admin|finance_officer|accountant|finance|accounting|finance_manager'])->group(function () {
                Route::get('payroll/profiles', [PayrollRunController::class, 'profiles'])->name('payroll.profiles');
                Route::get('payroll/{payroll}/pdf', [PayrollRunController::class, 'export'])->name('payroll.export');
            });
            Route::get('payroll/create', [PayrollRunController::class, 'create'])->name('payroll.create');
            Route::post('payroll', [PayrollRunController::class, 'store'])->name('payroll.store');
            Route::get('payroll/{payroll}/payslips', [PayrollRunController::class, 'payslipsPdf'])->name('payroll.payslips');
            Route::get('payroll/{payroll}/entries/{entry}/payslip', [PayrollRunController::class, 'entryPayslipPdf'])
                ->name('payroll.entries.payslip');
            Route::get('payroll/{payroll}', [PayrollRunController::class, 'show'])->name('payroll.show');
            Route::post('payroll/{payroll}/process', [PayrollRunController::class, 'process'])->name('payroll.process');
            Route::post('payroll/{payroll}/finalize', [PayrollRunController::class, 'finalize'])->name('payroll.finalize');
            Route::post('payroll/{payroll}/sign-finance', [PayrollRunController::class, 'signFinance'])
                ->name('payroll.sign-finance');
            Route::post('payroll/{payroll}/mark-paid', [PayrollRunController::class, 'markPaid'])
                ->name('payroll.mark-paid');
            Route::put('payroll/entries/{entry}', [PayrollRunController::class, 'updateEntry'])->name('payroll.entries.update');

            // Client Payments Checker (view in Finance, manage restricted)
            Route::get('payments', [PaymentController::class, 'index'])
                ->name('payments.index')
                ->middleware('permission:finance.view');
            Route::post('payments/toggle', [PaymentController::class, 'toggle'])
                ->name('payments.toggle')
                ->middleware('permission:finance.manage');

            // Gateway payment reconciliation (Phase 10.4)
            Route::prefix('reconciliation')->name('reconciliation.')->group(function () {
                Route::get('/', [ReconciliationController::class, 'index'])
                    ->name('index');
                Route::post('/{payment}/verify', [ReconciliationController::class, 'verify'])
                    ->name('verify');
                Route::post('/{payment}/mark-paid', [ReconciliationController::class, 'markPaid'])
                    ->name('mark-paid');
                Route::post('/{payment}/mark-failed', [ReconciliationController::class, 'markFailed'])
                    ->name('mark-failed');
            });

            // Petty Cash Management
            Route::prefix('petty-cash')->name('petty-cash.')->group(function () {
                Route::get('/', [PettyCashController::class, 'index'])->name('index');
                Route::post('/', [PettyCashController::class, 'store'])->name('store');
                Route::post('/{entry}/approve', [PettyCashController::class, 'approve'])->name('approve');
                Route::post('/{entry}/reject', [PettyCashController::class, 'reject'])->name('reject');
                Route::delete('/{entry}', [PettyCashController::class, 'destroy'])->name('destroy');
            });

        });

    Route::middleware([
        'auth',
        'role:super_admin|admin|finance_officer|accountant|finance|accounting|finance_manager|asset_manager|guard|client',
    ])->resource('budgets', BudgetController::class);

    // Keep administrator access scoped to approval workflows, not the full Finance module.
    Route::middleware(['auth', 'role:super_admin|admin'])->group(function () {
        Route::get('approvals', [ApprovalController::class, 'index'])
            ->name('approvals.index');
        Route::post('approvals', [ApprovalController::class, 'store'])
            ->name('approvals.store');
        Route::get('approvals/{approval}', [ApprovalController::class, 'show'])
            ->name('approvals.show');
        Route::post('approvals/{approval}/approve', [ApprovalController::class, 'approve'])
            ->name('approvals.approve');
        Route::post('approvals/{approval}/reject', [ApprovalController::class, 'reject'])
            ->name('approvals.reject');
    });
});
