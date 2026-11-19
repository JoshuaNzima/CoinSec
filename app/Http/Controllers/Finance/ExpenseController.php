<?php

namespace App\Http\Controllers\Finance;

use App\Models\Expense;
use App\Models\Budget;
use App\Models\Requisition;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use App\Services\RequisitionApprovalService;

class ExpenseController extends Controller
{
    /**
     * Display a listing of expenses
     */
    public function index(Request $request): InertiaResponse
    {
        $query = Expense::with(['user', 'budget', 'requisition'])
            ->orderBy('expense_date', 'desc');

        // Filter by category
        if ($request->filled('category')) {
            $query->byCategory($request->category);
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->byStatus($request->status);
        }

        // Filter by date range
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $query->byDateRange($request->start_date, $request->end_date);
        }

        // Filter by payment method
        if ($request->filled('payment_method')) {
            $query->where('payment_method', $request->payment_method);
        }

        // Restrict visibility to own requisitions unless user can approve/manage
        $user = Auth::user();
        $canApprove = false;
        if ($user) {
            try {
                $canApprove = $user->hasAnyRole(['admin','super_admin','finance_officer','accountant','asset_manager'])
                    || $user->can('approve_expense')
                    || $user->can('manage_expense')
                    || $user->can('finance.approvals');
            } catch (\Throwable $e) {
                $canApprove = false;
            }
        }

        if (! $canApprove && $user) {
            $query->where('user_id', $user->id);
        }

        $expenses = $query->paginate(15)->withQueryString();

        // Calculate totals from multiple sources
        // 1. Expense totals
        $base = Expense::query();
        if ($request->filled('category')) {
            $base->byCategory($request->category);
        }
        if ($request->filled('status')) {
            $base->byStatus($request->status);
        }
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $base->byDateRange($request->start_date, $request->end_date);
        }
        if ($request->filled('payment_method')) {
            $base->where('payment_method', $request->payment_method);
        }
        if (! $canApprove && $user) {
            $base->where('user_id', $user->id);
        }

        $expenseTotals = [
            'total' => (clone $base)->sum('amount'),
            'approved' => (clone $base)->approved()->sum('amount'),
            'pending' => (clone $base)->pending()->sum('amount'),
            'petty_cash' => (clone $base)->where('payment_method', 'cash')->sum('amount'),
        ];

        // 2. Approved Requisitions totals
        $requisitionQuery = Requisition::query();
        if ($request->filled('start_date') && $request->filled('end_date')) {
            $requisitionQuery->whereBetween('created_at', [$request->start_date, $request->end_date]);
        }
        if (! $canApprove && $user) {
            $requisitionQuery->where('requested_by', $user->id);
        }
        // Only count disbursed/approved requisitions
        $requisitionTotals = [
            'total' => (clone $requisitionQuery)->whereIn('status', ['disbursed', 'pending_disbursement'])->sum('amount'),
            'count' => (clone $requisitionQuery)->whereIn('status', ['disbursed', 'pending_disbursement'])->count(),
        ];

        // Combined totals for display
        $totals = [
            'total' => $expenseTotals['total'] + $requisitionTotals['total'],
            'approved' => $expenseTotals['approved'],
            'pending' => $expenseTotals['pending'],
            'petty_cash' => $expenseTotals['petty_cash'],
            'requisitions_total' => $requisitionTotals['total'],
            'requisitions_count' => $requisitionTotals['count'],
            'by_category' => (clone $base)->approved()
                ->selectRaw('category, SUM(amount) as total')
                ->groupBy('category')
                ->get(),
        ];

        return Inertia::render('Finance/Expenses/Index', [
            'expenses' => $expenses,
            'totals' => $totals,
            'budgets' => $this->activeBudgetOptions(),
            'requisitions' => $this->requisitionOptions(
                $expenses->getCollection()->pluck('requisition_id')->filter()->map(fn ($id) => (int) $id)->all(),
            ),
            'filters' => [
                'category' => $request->category,
                'status' => $request->status,
                'start_date' => $request->start_date,
                'end_date' => $request->end_date,
                'payment_method' => $request->payment_method,
            ],
        ]);
    }

    /**
     * Show the form for creating a new expense
     */
    public function create(): InertiaResponse
    {
        $categories = [
            'general',
            'office_supplies',
            'travel',
            'meals',
            'utilities',
            'maintenance',
            'marketing',
            'equipment',
            'other',
        ];

        $paymentMethods = ['cash', 'card', 'transfer', 'check'];

        return Inertia::render('Finance/Expenses/Create', [
            'categories' => $categories,
            'paymentMethods' => $paymentMethods,
            'budgets' => $this->activeBudgetOptions(),
            'requisitions' => $this->requisitionOptions(),
        ]);
    }

    /**
     * Store a newly created expense
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'budget_id' => ['required', 'integer', Rule::exists('budgets', 'id')->where('status', 'active')],
            'requisition_id' => ['nullable', 'integer', 'exists:requisitions,id'],
            'category' => 'required|string',
            'description' => 'nullable|string|max:255',
            'expense_date' => 'required|date',
            'account_id' => 'nullable',
            'payment_method' => 'required|in:cash,card,transfer,check',
            'notes' => 'nullable|string',
        ]);

        $budget = $this->budgetForDate((int) $validated['budget_id'], Carbon::parse($validated['expense_date']));
        $this->assertRequisitionBudget($validated['requisition_id'] ?? null, $budget->id);

        $expense = Expense::create([
            ...$validated,
            'user_id' => Auth::id(),
            'status' => 'pending', // start pending
            // first stage: admin approval (shared constant — see §8.4)
            'approval_stage' => RequisitionApprovalService::STAGE_ADMIN_PENDING,
        ]);

        return redirect()->route('finance.expenses.index')
            ->withSuccess('Expense created successfully. Awaiting approval.');
    }

    /**
     * Display a specific expense
     */
    public function show(Request $request, Expense $expense): JsonResponse|InertiaResponse
    {
        $expense->load(['user', 'budget', 'requisition']);

        // Restrict viewing to owner unless approver/manager
        $user = Auth::user();
        $canApprove = false;
        if ($user) {
            try {
                $canApprove = $user->hasAnyRole(['admin','super_admin','finance_officer','accountant'])
                    || $user->can('approve_expense')
                    || $user->can('manage_expense')
                    || $user->can('finance.approvals');
            } catch (\Throwable $e) {
                $canApprove = false;
            }
        }
        if (! $canApprove && $user && $expense->user_id !== $user->id) {
            abort(403);
        }

        if ($request->wantsJson() || $request->ajax()) {
            return response()->json($expense);
        }

        return Inertia::render('Finance/Expenses/Show', [
            'expense' => $expense,
        ]);
    }

    /**
     * Show the form for editing an expense
     */
    public function edit(Expense $expense): InertiaResponse
    {
        $this->authorize('update', $expense);

        $categories = [
            'general',
            'office_supplies',
            'travel',
            'meals',
            'utilities',
            'maintenance',
            'marketing',
            'equipment',
            'other',
        ];

        $paymentMethods = ['cash', 'card', 'transfer', 'check'];

        return Inertia::render('Finance/Expenses/Edit', [
            'expense' => $expense,
            'categories' => $categories,
            'paymentMethods' => $paymentMethods,
            'budgets' => $this->activeBudgetOptions($expense->budget_id),
            'requisitions' => $this->requisitionOptions($expense->requisition_id ? [(int) $expense->requisition_id] : []),
        ]);
    }

    /**
     * Update an expense
     */
    public function update(Request $request, Expense $expense): RedirectResponse
    {
        $this->authorize('update', $expense);

        $validated = $request->validate([
            'amount' => 'required|numeric|min:0.01',
            'budget_id' => ['required', 'integer', 'exists:budgets,id'],
            'requisition_id' => ['nullable', 'integer', 'exists:requisitions,id'],
            'category' => 'required|string',
            'description' => 'nullable|string|max:255',
            'expense_date' => 'required|date',
            'account_id' => 'nullable',
            'payment_method' => 'required|in:cash,card,transfer,check',
            'notes' => 'nullable|string',
        ]);

        $budget = $this->budgetForDate(
            (int) $validated['budget_id'],
            Carbon::parse($validated['expense_date']),
            (int) $expense->budget_id === (int) $validated['budget_id'],
        );
        $this->assertRequisitionBudget($validated['requisition_id'] ?? null, $budget->id);

        $expense->update($validated);

        return redirect()->route('finance.expenses.index')
            ->withSuccess('Expense updated successfully.');
    }

    /**
     * Delete an expense
     */
    public function destroy(Expense $expense): RedirectResponse
    {
        $this->authorize('delete', $expense);

        $expense->delete();

        return redirect()->route('finance.expenses.index')
            ->withSuccess('Expense deleted successfully.');
    }

    /**
     * Approve an expense (admin only)
     */
    public function approve(Expense $expense): RedirectResponse
    {
        $this->authorize('approve', $expense);

        $result = app(RequisitionApprovalService::class)->approve($expense);

        if (! $result['success']) {
            return back()->withErrors($result['message']);
        }

        return back()->withSuccess($result['message']);
    }

    /**
     * Reject an expense (admin only)
     */
    public function reject(Request $request, Expense $expense): RedirectResponse
    {
        $this->authorize('reject', $expense);

        $request->validate([
            'reason' => 'nullable|string',
        ]);

        app(RequisitionApprovalService::class)->reject($expense, $request->reason);

        return back()->withSuccess('Expense rejected.');
    }

    /**
     * Resubmit a rejected expense (requisition) back to Admin stage
     */
    public function resubmit(Request $request, Expense $expense): RedirectResponse
    {
        $this->authorize('resubmit', $expense);
        app(RequisitionApprovalService::class)->resubmit($expense);
        return back()->withSuccess('Expense resubmitted for approval.');
    }

    /**
     * @return array<int, array{id: int, name: string, category: string, budgeted_amount: float, fiscal_year: int, fiscal_month: ?int}>
     */
    private function activeBudgetOptions(?int $includeBudgetId = null): array
    {
        return Budget::query()
            ->where(function ($query) use ($includeBudgetId) {
                $query->where('status', 'active');
                if ($includeBudgetId) {
                    $query->orWhereKey($includeBudgetId);
                }
            })
            ->orderByDesc('fiscal_year')
            ->orderBy('fiscal_month')
            ->get(['id', 'name', 'category', 'budgeted_amount', 'fiscal_year', 'fiscal_month'])
            ->map(fn (Budget $budget) => [
                'id' => $budget->id,
                'name' => $budget->name,
                'category' => $budget->category,
                'budgeted_amount' => (float) $budget->budgeted_amount,
                'fiscal_year' => $budget->fiscal_year,
                'fiscal_month' => $budget->fiscal_month,
            ])
            ->all();
    }

    /**
     * @return array<int, array{id: int, title: string, budget_id: int, amount: float}>
     */
    private function requisitionOptions(array $includeIds = []): array
    {
        return Requisition::query()
            ->whereIn('status', ['approved', 'pending_disbursement', 'pending_funding', 'disbursed'])
            ->whereNotNull('budget_id')
            ->where(function ($query) use ($includeIds) {
                $query->whereDoesntHave('expenses', fn ($expenseQuery) => $expenseQuery->approved());
                if ($includeIds !== []) {
                    $query->orWhereIn('id', $includeIds);
                }
            })
            ->orderByDesc('created_at')
            ->get(['id', 'title', 'budget_id', 'amount'])
            ->map(fn (Requisition $requisition) => [
                'id' => $requisition->id,
                'title' => $requisition->title,
                'budget_id' => $requisition->budget_id,
                'amount' => (float) $requisition->amount,
            ])
            ->all();
    }

    private function budgetForDate(int $budgetId, Carbon $date, bool $allowInactive = false): Budget
    {
        $budget = Budget::query()->findOrFail($budgetId);

        if ((! $allowInactive && $budget->status !== 'active') || ! $budget->coversDate($date)) {
            throw ValidationException::withMessages([
                'budget_id' => 'Select an active budget covering the expense date.',
            ]);
        }

        return $budget;
    }

    private function assertRequisitionBudget(?int $requisitionId, int $budgetId): void
    {
        if ($requisitionId === null) {
            return;
        }

        $requisition = Requisition::findOrFail($requisitionId);
        if ((int) $requisition->budget_id !== $budgetId) {
            throw ValidationException::withMessages([
                'requisition_id' => 'The linked requisition must use the same budget as this expense.',
            ]);
        }
    }
}
