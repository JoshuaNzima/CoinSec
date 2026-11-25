<?php

namespace App\Http\Controllers\Finance;

use App\Models\Budget;
use App\Models\PettyCashEntry;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class BudgetController extends Controller
{
    /**
     * Display a listing of budgets
     */
    public function index(Request $request)
    {
        $this->authorize('viewAny', Budget::class);

        $fiscalYear = (int) $request->input('fiscal_year', now()->year);
        $query = Budget::with('user')
            ->orderBy('fiscal_year', 'desc')
            ->orderBy('fiscal_month', 'desc');

        // Filter by fiscal year
        if ($request->filled('fiscal_year')) {
            $query->byFiscalYear($fiscalYear);
        } else {
            // Default to current year
            $query->byFiscalYear($fiscalYear);
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->byStatus($request->status);
        }

        $summaryBudgets = (clone $query)->get();
        $budgets = $query->paginate(20);

        // Calculate summary
        $summary = [
            'total_budgeted' => (float) $summaryBudgets->sum('budgeted_amount'),
            'total_spent' => (float) $summaryBudgets->sum(fn (Budget $budget) => $budget->getTotalSpent()),
            'total_committed' => (float) $summaryBudgets->sum(fn (Budget $budget) => $budget->getTotalCommitted()),
            'budgets_exceeded' => $summaryBudgets->filter(fn (Budget $budget) => $budget->isExceeded())->count(),
        ];

        return Inertia::render('Finance/Budgets/Index', [
            'budgets' => $budgets,
            'summary' => $summary,
            'filters' => [
                'fiscal_year' => $fiscalYear,
                'status' => $request->status,
            ],
            'years' => range(now()->year - 3, now()->year + 1),
            'categories' => Budget::CATEGORIES,
            'currentYear' => now()->year,
        ]);
    }

    /**
     * Show the form for creating a new budget
     */
    public function create()
    {
        $this->authorize('create', Budget::class);

        // Deprecated: redirect to index with modal trigger
        return redirect()->route('finance.budgets.index', ['show_add' => 1]);
    }

    /**
     * Store a newly created budget
     */
    public function store(Request $request)
    {
        $this->authorize('create', Budget::class);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => ['required', Rule::in(Budget::CATEGORIES)],
            'budgeted_amount' => 'required|numeric|min:0.01',
            'fiscal_year' => 'required|integer|min:2000|max:2100',
            'fiscal_month' => 'nullable|integer|min:1|max:12',
            'description' => 'nullable|string',
        ]);

        $normalized = $validated;
        $normalized['fiscal_year'] = isset($normalized['fiscal_year']) ? (int) $normalized['fiscal_year'] : now()->year;
        $normalized['fiscal_month'] = $request->filled('fiscal_month') ? (int) $normalized['fiscal_month'] : null;
        $normalized['budgeted_amount'] = isset($normalized['budgeted_amount']) ? (float) $normalized['budgeted_amount'] : 0;

        $budget = Budget::create([
            ...$normalized,
            'user_id' => Auth::id(),
            'status' => 'active',
        ]);

        return redirect()->route('finance.budgets.show', $budget)
            ->withSuccess('Budget created successfully.');
    }

    /**
     * Display a specific budget
     */
    public function show(Budget $budget)
    {
        $this->authorize('view', $budget);

        $budget->load(['user', 'budgetRequest.requestedBy']);

        return Inertia::render('Finance/Budgets/Show', [
            'budget' => $budget,
            'categories' => Budget::CATEGORIES,
            'spent' => $budget->getTotalSpent(),
            'remaining' => $budget->getRemainingBudget(),
            'committed' => $budget->getTotalCommitted(),
            'percentageSpent' => $budget->getPercentageSpent(),
            'isExceeded' => $budget->isExceeded(),
            'isCriticallyLow' => $budget->isCriticallyLow(),
        ]);
    }

    /**
     * Show the form for editing a budget
     */
    public function edit(Budget $budget)
    {
        $this->authorize('update', $budget);

        return Inertia::render('Finance/Budgets/Edit', [
            'budget' => $budget,
            'categories' => Budget::CATEGORIES,
        ]);
    }

    /**
     * Update a budget
     */
    public function update(Request $request, Budget $budget)
    {
        $this->authorize('update', $budget);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'category' => ['required', Rule::in(Budget::CATEGORIES)],
            'budgeted_amount' => 'required|numeric|min:0.01',
            'fiscal_year' => 'required|integer|min:2000|max:2100',
            'fiscal_month' => 'nullable|integer|min:1|max:12',
            'description' => 'nullable|string',
            'status' => 'required|in:active,inactive,archived',
        ]);

        if (
            ((int) $validated['fiscal_year'] !== (int) $budget->fiscal_year
                || ($validated['fiscal_month'] ?? null) != $budget->fiscal_month)
            && (
                $budget->expenses()->exists()
                || $budget->requisitions()->exists()
                || $budget->budgetRequest()->exists()
                || PettyCashEntry::where('budget_id', $budget->id)->exists()
            )
        ) {
            return back()->withErrors([
                'fiscal_year' => 'The fiscal period cannot change while requests, expenses, requisitions, or petty-cash entries are linked to this budget.',
            ]);
        }

        $budget->update($validated);

        return redirect()->route('finance.budgets.show', $budget)
            ->withSuccess('Budget updated successfully.');
    }

    /**
     * Delete a budget
     */
    public function destroy(Budget $budget)
    {
        $this->authorize('delete', $budget);

        if (
            $budget->expenses()->exists()
            || $budget->requisitions()->exists()
            || $budget->budgetRequest()->exists()
            || PettyCashEntry::where('budget_id', $budget->id)->exists()
        ) {
            return redirect()->route('finance.budgets.index')
                ->withErrors(['budget' => 'This budget has linked expenses, requisitions, or petty-cash entries and cannot be deleted. Archive it instead.']);
        }

        $budget->delete();

        return redirect()->route('finance.budgets.index')
            ->withSuccess('Budget deleted successfully.');
    }
}
