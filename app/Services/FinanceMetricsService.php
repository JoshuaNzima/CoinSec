<?php

namespace App\Services;

use App\Models\Budget;
use App\Models\ClientPayment;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Shared finance reporting metrics (Phase 3.2).
 *
 * Single source of truth for the revenue/expense/aging/budget figures used by
 * the Finance dashboard, analytics, reports, PDF export and the emailed report.
 * Keeping the queries here stops the three controller methods drifting apart.
 */
class FinanceMetricsService
{
    /**
     * Revenue vs expense totals for an arbitrary date range.
     *
     * @return array{total_revenue: float, total_expenses: float, net: float, revenue_count: int, expense_count: int}
     */
    public function summary(Carbon $dateFrom, Carbon $dateTo): array
    {
        // ClientPayment stores the period as year + month only, so the revenue
        // window is approximated at month granularity.
        $totalRevenue = (float) ClientPayment::whereBetween('year', [$dateFrom->year, $dateTo->year])
            ->whereBetween('month', [$dateFrom->month, $dateTo->month])
            ->sum('amount_paid');

        $totalExpenses = (float) Expense::whereBetween('expense_date', [$dateFrom, $dateTo])
            ->approved()
            ->sum('amount');

        return [
            'total_revenue' => $totalRevenue,
            'total_expenses' => $totalExpenses,
            'net' => $totalRevenue - $totalExpenses,
            'revenue_count' => (int) Invoice::paid()->whereBetween('invoice_date', [$dateFrom, $dateTo])->count(),
            'expense_count' => (int) Expense::approved()->whereBetween('expense_date', [$dateFrom, $dateTo])->count(),
        ];
    }

    /**
     * Budgeted vs spent figures for every active budget.
     *
     * @return array<int, array<string, mixed>>
     */
    public function budgetUtilization(): array
    {
        return Budget::active()->get()->map(function ($budget) {
            $spent = (float) $budget->getTotalSpent();
            $committed = (float) $budget->getTotalCommitted();
            $budgeted = (float) $budget->budgeted_amount;

            return [
                'budget_name' => $budget->name,
                'category' => $budget->category,
                'budgeted' => $budgeted,
                'spent' => $spent,
                'committed' => $committed,
                'used' => $spent + $committed,
                'remaining' => (float) $budget->getRemainingBudget(),
                'percentage' => $budgeted > 0 ? round((($spent + $committed) / $budgeted) * 100, 2) : 0,
            ];
        })->values()->all();
    }

    /**
     * Raw A/R aging buckets keyed by bucket name (amounts only).
     *
     * @return array{current: float, one_to_30: float, thirty_one_to_60: float, sixty_one_to_90: float, over_90: float}
     */
    public function agingBuckets(): array
    {
        $buckets = [
            'current' => 0.0,
            'one_to_30' => 0.0,
            'thirty_one_to_60' => 0.0,
            'sixty_one_to_90' => 0.0,
            'over_90' => 0.0,
        ];

        $unpaid = Invoice::whereIn('status', ['draft', 'sent', 'overdue'])
            ->select('total_amount', 'due_date')
            ->get();

        $now = now();
        foreach ($unpaid as $invoice) {
            if (! $invoice->due_date || $invoice->due_date >= $now) {
                $buckets['current'] += (float) $invoice->total_amount;
                continue;
            }

            $days = $invoice->due_date->diffInDays($now);
            if ($days <= 30) {
                $buckets['one_to_30'] += (float) $invoice->total_amount;
            } elseif ($days <= 60) {
                $buckets['thirty_one_to_60'] += (float) $invoice->total_amount;
            } elseif ($days <= 90) {
                $buckets['sixty_one_to_90'] += (float) $invoice->total_amount;
            } else {
                $buckets['over_90'] += (float) $invoice->total_amount;
            }
        }

        return $buckets;
    }

    /**
     * A/R aging as a row-per-bucket table (amount + invoice count).
     *
     * @return array<int, array{bucket: string, amount: float, invoices_count: int}>
     */
    public function agingReport(): array
    {
        $rows = [
            ['bucket' => 'Current', 'key' => 'current', 'amount' => 0.0, 'invoices_count' => 0],
            ['bucket' => '1–30 days', 'key' => 'one_to_30', 'amount' => 0.0, 'invoices_count' => 0],
            ['bucket' => '31–60 days', 'key' => 'thirty_one_to_60', 'amount' => 0.0, 'invoices_count' => 0],
            ['bucket' => '61–90 days', 'key' => 'sixty_one_to_90', 'amount' => 0.0, 'invoices_count' => 0],
            ['bucket' => '90+ days', 'key' => 'over_90', 'amount' => 0.0, 'invoices_count' => 0],
        ];

        $now = now();
        $unpaid = Invoice::whereIn('status', ['draft', 'sent', 'overdue'])
            ->select('total_amount', 'due_date')
            ->get();

        foreach ($unpaid as $invoice) {
            $key = 'over_90';
            if (! $invoice->due_date || $invoice->due_date >= $now) {
                $key = 'current';
            } else {
                $days = $invoice->due_date->diffInDays($now);
                if ($days <= 30) {
                    $key = 'one_to_30';
                } elseif ($days <= 60) {
                    $key = 'thirty_one_to_60';
                } elseif ($days <= 90) {
                    $key = 'sixty_one_to_90';
                }
            }

            foreach ($rows as &$row) {
                if ($row['key'] === $key) {
                    $row['amount'] += (float) $invoice->total_amount;
                    $row['invoices_count']++;
                    break;
                }
            }
            unset($row);
        }

        return array_map(function ($row) {
            return [
                'bucket' => $row['bucket'],
                'amount' => round($row['amount'], 2),
                'invoices_count' => $row['invoices_count'],
            ];
        }, $rows);
    }

    /**
     * Month-by-month revenue/expense breakdown for a given year.
     *
     * @return array<int, array<string, mixed>>
     */
    public function monthlyBreakdown(int $year, ?int $month = null): array
    {
        $months = $month ? [$month] : range(1, 12);
        $rows = [];

        foreach ($months as $m) {
            $revenue = (float) ClientPayment::where('year', $year)->where('month', $m)->sum('amount_paid');
            $expenses = (float) Expense::whereYear('expense_date', $year)
                ->whereMonth('expense_date', $m)
                ->approved()
                ->sum('amount');

            $rows[] = [
                'month' => Carbon::create($year, $m, 1)->format('M Y'),
                'revenue' => $revenue,
                'expenses' => $expenses,
                'net' => $revenue - $expenses,
                'invoices_count' => (int) Invoice::whereYear('invoice_date', $year)->whereMonth('invoice_date', $m)->count(),
                'expenses_count' => (int) Expense::whereYear('expense_date', $year)->whereMonth('expense_date', $m)->approved()->count(),
            ];
        }

        return $rows;
    }

    /**
     * Full report payload shared by the reports page, the PDF export and the
     * emailed report so all three render the identical figures.
     *
     * @return array<string, mixed>
     */
    public function buildReport(string $dateFrom, string $dateTo, ?int $year = null, ?int $month = null): array
    {
        $dateFromObj = Carbon::parse($dateFrom)->startOfDay();
        $dateToObj = Carbon::parse($dateTo)->endOfDay();
        $year = $year ?? (int) $dateFromObj->year;

        return [
            'dateFrom' => $dateFrom,
            'dateTo' => $dateTo,
            'summary' => $this->summary($dateFromObj, $dateToObj),
            'monthlyData' => $this->monthlyBreakdown($year, $month),
            'budgetUtilization' => $this->budgetUtilization(),
            'agingReport' => $this->agingReport(),
            'years' => range(now()->subYears(5)->year, now()->addYear()->year),
        ];
    }

    /**
     * All-time invoice totals used by the dashboard overview.
     *
     * @return array{total: float, paid: float, unpaid: float, unpaid_count: int, overdue_count: int, overdue_amount: float}
     */
    public function invoicesSummary(): array
    {
        return [
            'total' => (float) Invoice::sum('total_amount'),
            'paid' => (float) Invoice::paid()->sum('total_amount'),
            'unpaid' => (float) Invoice::unpaid()->sum('total_amount'),
            'unpaid_count' => (int) Invoice::unpaid()->count(),
            'overdue_count' => (int) Invoice::overdue()->count(),
            'overdue_amount' => (float) Invoice::overdue()->sum('total_amount'),
        ];
    }

    /**
     * All-time expense totals used by the dashboard overview.
     *
     * @return array{total: float, approved: float, pending: float, approved_count: int, pending_count: int}
     */
    public function expensesSummary(): array
    {
        return [
            'total' => (float) Expense::sum('amount'),
            'approved' => (float) Expense::approved()->sum('amount'),
            'pending' => (float) Expense::pending()->sum('amount'),
            'approved_count' => (int) Expense::approved()->count(),
            'pending_count' => (int) Expense::pending()->count(),
        ];
    }

    /**
     * Rolling N-month revenue/expense series for the analytics chart.
     *
     * @return array{months: array<int, string>, revenue: array<int, float>, expenses: array<int, float>, pending_expenses: array<int, float>}
     */
    public function monthlySeries(int $months = 12): array
    {
        $start = now()->subMonths($months - 1)->startOfMonth();
        $labels = [];
        $revenue = [];
        $expenses = [];
        $pendingExpenses = [];

        for ($i = 0; $i < $months; $i++) {
            $month = $start->copy()->addMonths($i);
            $labels[] = $month->format('M Y');

            $revenue[] = (float) ClientPayment::where('year', $month->year)
                ->where('month', $month->month)
                ->sum('amount_paid');

            $expenses[] = (float) Expense::whereYear('expense_date', $month->year)
                ->whereMonth('expense_date', $month->month)
                ->approved()
                ->sum('amount');
            $pendingExpenses[] = (float) Expense::whereYear('expense_date', $month->year)
                ->whereMonth('expense_date', $month->month)
                ->pending()
                ->sum('amount');
        }

        return [
            'months' => $labels,
            'revenue' => $revenue,
            'expenses' => $expenses,
            'pending_expenses' => $pendingExpenses,
        ];
    }

    /**
     * Headline KPIs for the analytics page.
     *
     * @return array{invoices_count: int, avg_invoice: float, collection_rate: float, upcoming_due_30d: float, pending_expenses_count: int, pending_expenses_amount: float, approved_expenses_count: int, approved_expenses_amount: float}
     */
    public function kpis(): array
    {
        $total = (float) Invoice::sum('total_amount');
        $paid = (float) Invoice::paid()->sum('total_amount');

        return [
            'invoices_count' => (int) Invoice::count(),
            'avg_invoice' => (float) (Invoice::avg('total_amount') ?? 0),
            'collection_rate' => $total > 0 ? ($paid / $total) : 0.0,
            'upcoming_due_30d' => (float) Invoice::whereIn('status', ['draft', 'sent', 'overdue'])
                ->whereBetween('due_date', [now(), now()->addDays(30)])
                ->sum('total_amount'),
            'pending_expenses_count' => (int) Expense::pending()->count(),
            'pending_expenses_amount' => (float) Expense::pending()->sum('amount'),
            'approved_expenses_count' => (int) Expense::approved()->count(),
            'approved_expenses_amount' => (float) Expense::approved()->sum('amount'),
        ];
    }

    /**
     * Top spending categories by approved expense total.
     *
     * @return array<int, array{category: string, total: float}>
     */
    public function topCategories(int $limit = 5): array
    {
        return Expense::approved()
            ->selectRaw('category, SUM(amount) as total')
            ->groupBy('category')
            ->orderByDesc('total')
            ->limit($limit)
            ->get()
            ->map(fn ($row) => [
                'category' => $row->category,
                'total' => (float) $row->total,
            ])
            ->values()
            ->all();
    }

    /**
     * Payment totals grouped by payment method (includes gateway methods).
     *
     * @return array<int, array{method: string, total: float}>
     */
    public function paymentMethodBreakdown(): array
    {
        return InvoicePayment::select('payment_method', DB::raw('SUM(amount) as total'))
            ->whereNotNull('payment_method')
            ->groupBy('payment_method')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'method' => $row->payment_method,
                'total' => (float) $row->total,
            ])
            ->values()
            ->all();
    }
}
