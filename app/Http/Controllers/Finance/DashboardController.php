<?php

namespace App\Http\Controllers\Finance;

use App\Http\Controllers\Controller;
use App\Mail\FinanceReportMail;
use App\Models\Budget;
use App\Models\Expense;
use App\Models\IncentiveProfile;
use App\Models\IncentiveRecord;
use App\Models\Invoice;
use App\Models\PayrollRun;
use App\Models\User;
use App\Services\FinanceMetricsService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Mail;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

class DashboardController extends Controller
{
    public function __construct(private readonly FinanceMetricsService $metrics)
    {
    }

    /**
     * Dashboard overview — simplified to only overview data.
     */
    public function index(Request $request): InertiaResponse
    {
        $invoicesSummary = $this->metrics->invoicesSummary();
        $expensesSummary = $this->metrics->expensesSummary();

        $paidTotal = $invoicesSummary['paid'];
        $approvedExpensesTotal = $expensesSummary['approved'];
        $netCashflow = $paidTotal - $approvedExpensesTotal;

        $recent = $this->recentActivity();

        return Inertia::render('Finance/Dashboard', [
            'invoicesSummary' => $invoicesSummary,
            'expensesSummary' => $expensesSummary,
            'netCashflow' => $netCashflow,
            'recent' => $recent,
            'myRequisitions' => $this->myRequisitions(),
            'lastPayroll' => $this->lastPayroll(),
            'incentiveSummary' => $this->incentiveSummary(),
            'auth' => $this->authPayload(),
        ]);
    }

    /**
     * Analytics page — chart + budget + aging data.
     */
    public function analytics(Request $request): InertiaResponse
    {
        $series = $this->metrics->monthlySeries(12);

        return Inertia::render('Finance/Analytics', [
            'months' => $series['months'],
            'monthlyRevenue' => $series['revenue'],
            'monthlyExpenses' => $series['expenses'],
            'monthlyPendingExpenses' => $series['pending_expenses'],
            'budgets' => $this->activeBudgets(),
            'kpis' => $this->metrics->kpis(),
            'aging' => $this->metrics->agingBuckets(),
            'topCategories' => $this->metrics->topCategories(5),
            'paymentMethodBreakdown' => $this->metrics->paymentMethodBreakdown(),
            'auth' => $this->authPayload(),
        ]);
    }

    /**
     * Reports page — custom date range reporting.
     */
    public function reports(Request $request): InertiaResponse
    {
        $year = (int) $request->input('year', now()->year);
        $month = $request->input('month');
        $month = $month !== null && $month !== '' ? (int) $month : null;
        $dateFrom = (string) $request->input('date_from', "$year-01-01");
        $dateTo = (string) $request->input('date_to', "$year-12-31");

        $report = $this->metrics->buildReport($dateFrom, $dateTo, $year, $month);

        return Inertia::render('Finance/Reports', array_merge($report, [
            'auth' => $this->authPayload(),
        ]));
    }

    /**
     * Reports — PDF export (Phase 6.2).
     *
     * Streams the exact figures shown on the Reports page as an A4 PDF.
     */
    public function export(Request $request): HttpResponse
    {
        $year = (int) $request->input('year', now()->year);
        $month = $request->input('month');
        $month = $month !== null && $month !== '' ? (int) $month : null;
        $dateFrom = (string) $request->input('date_from', "$year-01-01");
        $dateTo = (string) $request->input('date_to', "$year-12-31");

        $report = $this->metrics->buildReport($dateFrom, $dateTo, $year, $month);

        $pdf = Pdf::loadView('pdf.finance-report', array_merge($report, [
            'appName' => config('app.name'),
        ]))->setPaper('a4', 'portrait');

        return $pdf->download("finance-report-{$dateFrom}-to-{$dateTo}.pdf");
    }

    /**
     * Reports — email delivery (Phase 6.2).
     *
     * Sends the same report (with the PDF attached) to the requesting user.
     */
    public function email(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'date_from' => 'required|date',
            'date_to' => 'required|date|after_or_equal:date_from',
        ]);

        $user = Auth::user();

        if (! $user || ! $user->email) {
            return back()->withErrors(['email' => 'No recipient email address is available for your account.']);
        }

        $report = $this->metrics->buildReport($validated['date_from'], $validated['date_to']);

        try {
            Mail::to($user->email)->send(new FinanceReportMail($report, $validated['date_from'], $validated['date_to']));
        } catch (\Throwable $e) {
            report($e);

            return back()->withErrors(['email' => 'Failed to send the report email. Please try again later.']);
        }

        return back()->withSuccess('Report sent successfully to ' . $user->email . '.');
    }
/**
     * Finance settings — payment gateway config visibility (Phase 10.3).
     *
     * Only non-secret gateway config is exposed to the frontend. Secret keys live
     * in config/services.php (from .env) and are never sent to the browser.
     */
    public function settings(Request $request): InertiaResponse
    {
        $paychangu = config('services.paychangu', []);

        $publicKey = (string) ($paychangu['public_key'] ?? '');
        $secretKey = (string) ($paychangu['secret_key'] ?? '');
        $configured = $publicKey !== '' && $secretKey !== '';

        $payrollDefaults = \App\Models\Setting::getValue('finance.payroll.defaults', [
            'guard_absence_deduction_per_day' => 0,
            'staff_absence_deduction_per_day' => 0,
            'overtime_multiplier_default' => 1.5,
        ]);
        $invoiceDefaults = \App\Models\Setting::getValue('finance.invoice.defaults', [
            'default_tax_percentage' => \App\Services\Finance\MalawiInvoiceTaxCalculator::STANDARD_VAT_RATE,
            'payment_terms_days' => 30,
        ]);
        if (! is_array($invoiceDefaults)) {
            $invoiceDefaults = [];
        }
        $invoiceDefaults = array_merge([
            'default_tax_percentage' => \App\Services\Finance\MalawiInvoiceTaxCalculator::STANDARD_VAT_RATE,
            'payment_terms_days' => 30,
        ], $invoiceDefaults);
        if ((float) $invoiceDefaults['default_tax_percentage'] <= 0) {
            $invoiceDefaults['default_tax_percentage'] = \App\Services\Finance\MalawiInvoiceTaxCalculator::STANDARD_VAT_RATE;
        }

        return Inertia::render('Finance/Settings', [
            'payrollDefaults' => is_array($payrollDefaults) ? $payrollDefaults : [],
            'payrollGroups' => \App\Support\Finance\PayrollGroups::definitions(),
            'invoiceDefaults' => $invoiceDefaults,
            'gateway' => [
                'name' => 'PayChangu',
                'configured' => $configured,
                'checkout_mode' => (string) ($paychangu['checkout_mode'] ?? 'inline'),
                'currency' => (string) ($paychangu['currency'] ?? 'MWK'),
                'public_key' => $publicKey,
                'has_public_key' => $publicKey !== '',
                'base_url' => (string) ($paychangu['base_url'] ?? 'https://api.paychangu.com'),
                'webhook_url' => url('/finance/payments/webhook/paychangu'),
                'background_verify' => (bool) ($paychangu['background_verify'] ?? true),
            ],
            'auth' => $this->authPayload(),
        ]);
    }

    /**
     * Return drill-down data for a specific month (year, month).
     */
    public function monthDrilldown(int $year, int $month): JsonResponse
    {
        Gate::authorize('finance.access');

        $invoices = Invoice::whereYear('invoice_date', $year)
            ->whereMonth('invoice_date', $month)
            ->with('user')
            ->get()
            ->map(fn ($invoice) => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number ?? null,
                'amount' => (float) $invoice->total_amount,
                'status' => $invoice->status,
                'date' => optional($invoice->invoice_date)->toDateString(),
                'user' => $invoice->user?->name ?? null,
            ]);

        $expenses = Expense::whereYear('expense_date', $year)
            ->whereMonth('expense_date', $month)
            ->with('user')
            ->get()
            ->map(fn ($expense) => [
                'id' => $expense->id,
                'amount' => (float) $expense->amount,
                'category' => $expense->category,
                'status' => $expense->status,
                'date' => optional($expense->expense_date)->toDateString(),
                'user' => $expense->user?->name ?? null,
            ]);

        return response()->json([
            'success' => true,
            'year' => $year,
            'month' => $month,
            'invoices' => $invoices,
            'expenses' => $expenses,
            'requisitions' => $budget->requisitions()
                ->whereIn('status', ['approved', 'pending_disbursement', 'pending_funding', 'disbursed'])
                ->with('requestedBy')
                ->get()
                ->map(fn ($requisition) => [
                    'id' => $requisition->id,
                    'amount' => (float) $requisition->amount,
                    'date' => optional($requisition->needed_by)->toDateString() ?? $requisition->created_at?->toDateString(),
                    'user' => $requisition->requestedBy?->name,
                    'title' => $requisition->title,
                    'status' => $requisition->status,
                ]),
            'totals' => [
                'invoices_total' => (float) $invoices->sum('amount'),
                'expenses_total' => (float) $expenses->sum('amount'),
            ],
        ]);
    }

    /**
     * Return drill-down data for expenses and requisitions explicitly assigned to a budget.
     */
    public function budgetDrilldown(Budget $budget): JsonResponse
    {
        Gate::authorize('finance.access');

        $expenses = $budget->expenses()
            ->approved()
            ->with('user')
            ->get()
            ->map(fn ($expense) => [
                'id' => $expense->id,
                'amount' => (float) $expense->amount,
                'date' => optional($expense->expense_date)->toDateString(),
                'user' => $expense->user?->name ?? null,
                'notes' => $expense->notes ?? null,
            ]);

        return response()->json([
            'success' => true,
            'budget' => [
                'id' => $budget->id,
                'name' => $budget->name,
                'category' => $budget->category,
                'budgeted_amount' => (float) $budget->budgeted_amount,
                'spent' => (float) $budget->getTotalSpent(),
                'committed' => (float) $budget->getTotalCommitted(),
                'remaining' => (float) $budget->getRemainingBudget(),
                'percentageSpent' => (float) $budget->getPercentageSpent(),
            ],
            'expenses' => $expenses,
            'requisitions' => $budget->requisitions()
                ->whereIn('status', ['approved', 'pending_disbursement', 'pending_funding', 'disbursed'])
                ->with('requestedBy')
                ->get()
                ->map(fn ($requisition) => [
                    'id' => $requisition->id,
                    'amount' => (float) $requisition->amount,
                    'date' => optional($requisition->needed_by)->toDateString() ?? $requisition->created_at?->toDateString(),
                    'user' => $requisition->requestedBy?->name,
                    'title' => $requisition->title,
                    'status' => $requisition->status,
                ]),
        ]);
    }

    /**
     * Combined recent expense + invoice activity for the dashboard.
     *
     * @return array<int, array<string, mixed>>
     */
    private function recentActivity(): array
    {
        $recentExpenses = Expense::with('user')
            ->latest('expense_date')
            ->take(5)
            ->get()
            ->map(fn ($expense) => [
                'type' => 'expense',
                'id' => $expense->id,
                'amount' => (float) $expense->amount,
                'category' => $expense->category,
                'status' => $expense->status,
                'date' => optional($expense->expense_date)->toDateString(),
                'user' => $expense->user?->name ?? null,
            ]);

        $recentInvoices = Invoice::with('user')
            ->latest('invoice_date')
            ->take(5)
            ->get()
            ->map(fn ($invoice) => [
                'type' => 'invoice',
                'id' => $invoice->id,
                'amount' => (float) $invoice->total_amount,
                'status' => $invoice->status,
                'date' => optional($invoice->invoice_date)->toDateString(),
                'user' => $invoice->user?->name ?? null,
            ]);

        return $recentExpenses->concat($recentInvoices)
            ->sortByDesc('date')
            ->values()
            ->take(10)
            ->all();
    }

    /**
     * Current user's requisition summary for the dashboard card.
     *
     * @return array<string, mixed>|null
     */
    private function myRequisitions(): ?array
    {
        $me = Auth::user();

        if (! $me) {
            return null;
        }

        return [
            'this_month_total' => (float) Expense::where('user_id', $me->id)
                ->whereYear('expense_date', now()->year)
                ->whereMonth('expense_date', now()->month)
                ->sum('amount'),
            'pending_count' => (int) Expense::where('user_id', $me->id)->pending()->count(),
            'approved_count' => (int) Expense::where('user_id', $me->id)->approved()->count(),
            'rejected_count' => (int) Expense::where('user_id', $me->id)->rejected()->count(),
        ];
    }

    /**
     * Most recent payroll run summary for the dashboard card.
     *
     * @return array<string, mixed>|null
     */
    private function lastPayroll(): ?array
    {
        $payroll = PayrollRun::orderByDesc('created_at')->first();

        if (! $payroll) {
            return null;
        }

        return [
            'id' => $payroll->id,
            'period_start' => optional($payroll->period_start)->toDateString(),
            'period_end' => optional($payroll->period_end)->toDateString(),
            'status' => $payroll->status,
            'gross_total' => (float) ($payroll->gross_total ?? 0),
            'net_total' => (float) ($payroll->net_total ?? 0),
        ];
    }

    /**
     * Users holding a role, counted without requiring the role row to exist.
     * `User::role('x')` throws RoleDoesNotExist when the role was never created,
     * which took the whole finance dashboard down on a fresh or partly seeded install.
     */
    private function usersWithRole(string $role): int
    {
        return User::query()->whereHas('roles', fn ($query) => $query->where('name', $role))->count();
    }

    /**
     * Incentive summary for the current month.
     *
     * @return array<string, mixed>
     */
    private function incentiveSummary(): array
    {
        $year = now()->year;
        $month = now()->month;

        return [
            'total_supervisors' => $this->usersWithRole('supervisor'),
            'total_sergeants' => $this->usersWithRole('sergeant'),
            'active_profiles' => IncentiveProfile::where('is_active', true)->count(),
            'pending_count' => IncentiveRecord::forPeriod($year, $month)->where('status', 'pending')->count(),
            'approved_count' => IncentiveRecord::forPeriod($year, $month)->where('status', 'approved')->count(),
            'paid_count' => IncentiveRecord::forPeriod($year, $month)->where('status', 'paid')->count(),
            'total_paid_amount' => IncentiveRecord::forPeriod($year, $month)->where('status', 'paid')->sum('final_amount'),
            'pending_amount' => IncentiveRecord::forPeriod($year, $month)->where('status', 'pending')->sum('final_amount'),
            'by_role' => [
                'supervisor' => IncentiveRecord::forPeriod($year, $month)
                    ->whereHas('user.roles', fn ($query) => $query->where('name', 'supervisor'))
                    ->sum('final_amount'),
                'sergeant' => IncentiveRecord::forPeriod($year, $month)
                    ->whereHas('user.roles', fn ($query) => $query->where('name', 'sergeant'))
                    ->sum('final_amount'),
            ],
        ];
    }

    /**
     * Active budgets mapped for the analytics page.
     *
     * @return array<int, array<string, mixed>>
     */
    private function activeBudgets(): array
    {
        return Budget::active()->get()->map(fn ($budget) => [
            'id' => $budget->id,
            'name' => $budget->name,
            'category' => $budget->category,
            'budgeted_amount' => (float) $budget->budgeted_amount,
            'spent' => (float) $budget->getTotalSpent(),
            'committed' => (float) $budget->getTotalCommitted(),
            'used' => (float) $budget->getTotalUsed(),
            'remaining' => (float) $budget->getRemainingBudget(),
            'percentageSpent' => (float) $budget->getPercentageSpent(),
            'isExceeded' => $budget->isExceeded(),
        ])->values()->all();
    }

    /**
     * Shared auth payload for every finance Inertia page.
     *
     * @return array<string, mixed>
     */
    private function authPayload(): array
    {
        $user = Auth::user();

        return [
            'user' => [
                'id' => $user?->id,
                'name' => $user?->name,
                'email' => $user?->email,
                'roles' => $user?->getRoleNames()->all() ?? [],
                'permissions' => $user?->getAllPermissions()->pluck('name')->all() ?? [],
            ],
        ];
    }
}
