<?php

namespace App\Http\Controllers\Budgets;

use App\Http\Controllers\Controller;
use App\Models\Budget;
use App\Models\BudgetRequest;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BudgetRequestController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isAdmin = $user->hasAnyRole(['admin', 'super_admin']);
        $isFinance = $user->hasAnyRole(['finance_officer', 'accountant', 'finance', 'accounting']);
        $mode = $isFinance
            ? ($request->query('mode') === 'mine' ? 'mine' : 'all')
            : ($isAdmin ? 'all' : 'mine');

        $query = BudgetRequest::query()->with(['requestedBy', 'approvedBy', 'releasedBy', 'financeBudget']);

        if ($isAdmin) {
            // Admins review all requests.
        } elseif ($isFinance) {
            if ($mode === 'mine') {
                $query->where('requested_by', $user->id);
            }
        } else {
            $query->where('requested_by', $user->id);
        }

        $summary = $this->buildSummary(clone $query);
        $budgets = $query->orderByDesc('created_at')->paginate(20)->withQueryString();

        return Inertia::render('Budgets/Index', [
            'budgets' => $budgets,
            'mode' => $mode,
            'categories' => Budget::CATEGORIES,
            'summary' => $summary,
            'auth' => [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'roles' => $user->getRoleNames(),
                ],
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        abort_unless(! $user->hasAnyRole(['finance_officer', 'accountant', 'finance', 'accounting']), 403);

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(Budget::CATEGORIES)],
            'description' => ['nullable', 'string'],
            'needed_by' => ['nullable', 'date'],
            'amount' => ['nullable', 'numeric', 'min:0.01', 'required_without:items'],
            'items' => ['nullable', 'array', 'min:1', 'max:50'],
            'items.*.description' => ['required_with:items', 'string', 'max:255'],
            'items.*.estimated_cost' => ['required_with:items', 'numeric', 'min:0.01'],
            'items.*.priority' => ['required_with:items', Rule::in(['low', 'med', 'high'])],
        ]);

        $items = $this->normalizeItems($data);
        $amount = $this->totalEstimatedCost($items);
        $data['requested_by'] = $user->id;
        $data['status'] = 'pending_admin';
        $data['amount'] = $amount;
        $data['requested_amount'] = $amount;
        unset($data['items']);

        DB::transaction(function () use ($data, $items): void {
            $budgetRequest = BudgetRequest::create($data);
            $budgetRequest->items()->createMany($items);
        });

        return redirect()->route('budgets.index');
    }

    public function show(Request $request, BudgetRequest $budget): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $user->id === $budget->requested_by
                || $user->hasAnyRole(['admin', 'super_admin', 'finance_officer', 'accountant', 'finance', 'accounting']),
            403,
        );
        $budget->load(['requestedBy', 'approvedBy', 'releasedBy', 'financeBudget', 'items']);

        $record = $budget->toArray();
        $record['items'] = $budget->items->map(fn ($item) => [
            'id' => $item->id,
            'description' => $item->description,
            'estimated_cost' => $item->estimated_cost,
            'priority' => $item->priority,
            'admin_priority' => $item->admin_priority,
            'accepted' => $item->accepted,
        ])->all();
        if ($budget->financeBudget) {
            $financeBudget = $budget->financeBudget;
            $record['finance_budget'] = [
                'id' => $financeBudget->id,
                'name' => $financeBudget->name,
                'category' => $financeBudget->category,
                'budgeted_amount' => $financeBudget->budgeted_amount,
                'fiscal_year' => $financeBudget->fiscal_year,
                'fiscal_month' => $financeBudget->fiscal_month,
                'status' => $financeBudget->status,
                'spent' => $financeBudget->getTotalSpent(),
                'committed' => $financeBudget->getTotalCommitted(),
                'remaining' => $financeBudget->getRemainingBudget(),
            ];
        }

        return response()->json($record);
    }

    public function resubmit(Request $request, BudgetRequest $budget): RedirectResponse
    {
        $this->authorizeOwner($request, $budget);
        abort_unless(! $request->user()->hasAnyRole(['finance_officer', 'accountant', 'finance', 'accounting']), 403);

        if ($budget->status !== 'needs_revision') {
            return back();
        }

        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', Rule::in(Budget::CATEGORIES)],
            'description' => ['nullable', 'string'],
            'needed_by' => ['nullable', 'date'],
            'amount' => ['nullable', 'numeric', 'min:0.01', 'required_without:items'],
            'items' => ['nullable', 'array', 'min:1', 'max:50'],
            'items.*.description' => ['required_with:items', 'string', 'max:255'],
            'items.*.estimated_cost' => ['required_with:items', 'numeric', 'min:0.01'],
            'items.*.priority' => ['required_with:items', Rule::in(['low', 'med', 'high'])],
        ]);

        $items = $this->normalizeItems($data);
        $amount = $this->totalEstimatedCost($items);
        unset($data['items']);
        DB::transaction(function () use ($budget, $data, $amount, $items): void {
            $budget->fill($data);
            $budget->amount = $amount;
            $budget->requested_amount = $amount;
            $budget->status = 'pending_admin';
            $budget->notes_admin = null;
            $budget->save();
            $budget->items()->delete();
            $budget->items()->createMany($items);
        });

        return back();
    }

    private function buildSummary(Builder $query): array
    {
        return [
            'pending_approval_count' => (clone $query)->whereIn('status', ['pending_admin', 'pending_release'])->count(),
            'pending_approval_amount' => (float) (clone $query)->whereIn('status', ['pending_admin', 'pending_release'])->sum('amount'),
            'needs_revision_count' => (clone $query)->where('status', 'needs_revision')->count(),
            'approved_count' => (clone $query)->whereIn('status', ['approved', 'released'])->count(),
            'approved_amount' => (float) (clone $query)->whereIn('status', ['approved', 'released'])->sum('amount'),
            'tracking_count' => (clone $query)->whereNotNull('budget_id')->count(),
        ];
    }

    /**
     * Keep older clients that submit a single amount working as a one-item request.
     *
     * @return array<int, array{description: string, estimated_cost: string, priority: string}>
     */
    private function normalizeItems(array $data): array
    {
        if (! empty($data['items'])) {
            return $data['items'];
        }

        return [[
            'description' => $data['title'],
            'estimated_cost' => (string) $data['amount'],
            'priority' => 'med',
        ]];
    }

    /**
     * Sum decimal amounts in cents to avoid float rounding errors.
     */
    private function totalEstimatedCost(array $items): string
    {
        $totalCents = array_sum(array_map(
            fn (array $item) => (int) round((float) $item['estimated_cost'] * 100),
            $items,
        ));

        return number_format($totalCents / 100, 2, '.', '');
    }

    protected function authorizeOwner(Request $request, BudgetRequest $budget): void
    {
        abort_unless($request->user()->id === $budget->requested_by, 403);
    }
}
