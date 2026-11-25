<?php

namespace App\Http\Controllers\Budgets;

use App\Http\Controllers\Controller;
use App\Models\Budget;
use App\Models\BudgetRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class BudgetApprovalController extends Controller
{
    public function approve(Request $request, BudgetRequest $budget): RedirectResponse
    {
        $data = $request->validate([
            'notes_admin' => ['nullable', 'string'],
            'items' => ['sometimes', 'required', 'array', 'min:1', 'max:50'],
            'items.*.id' => ['required_with:items', 'integer', 'distinct'],
            'items.*.accepted' => ['required_with:items', 'boolean'],
            'items.*.priority' => ['required_with:items', Rule::in(['low', 'med', 'high'])],
        ]);

        $user = $request->user();
        abort_unless($user->hasAnyRole(['admin', 'super_admin']), 403);

        DB::transaction(function () use ($budget, $user, $data): void {
            $budgetRequest = BudgetRequest::query()->lockForUpdate()->findOrFail($budget->id);
            if (! in_array($budgetRequest->status, ['pending_admin', 'pending_release'], true)) {
                return;
            }

            $items = $budgetRequest->items()->lockForUpdate()->get();
            $finalAmount = (string) $budgetRequest->amount;

            if ($items->isNotEmpty()) {
                $decisions = collect($data['items'] ?? [])->keyBy('id');
                $itemIds = $items->pluck('id')->sort()->values()->all();
                $decisionIds = $decisions->keys()->map(fn ($id) => (int) $id)->sort()->values()->all();

                if ($itemIds !== $decisionIds) {
                    throw ValidationException::withMessages([
                        'items' => 'Submit an acceptance decision and priority for every budget item.',
                    ]);
                }

                $acceptedCents = 0;
                foreach ($items as $item) {
                    $decision = $decisions->get($item->id);
                    $item->accepted = filter_var($decision['accepted'], FILTER_VALIDATE_BOOLEAN);
                    $item->admin_priority = $decision['priority'];
                    $item->save();

                    if ($item->accepted) {
                        $acceptedCents += (int) round((float) $item->estimated_cost * 100);
                    }
                }

                if ($acceptedCents < 1) {
                    throw ValidationException::withMessages([
                        'items' => 'Accept at least one item to approve this budget.',
                    ]);
                }

                $finalAmount = number_format($acceptedCents / 100, 2, '.', '');
                $budgetRequest->requested_amount ??= $budgetRequest->amount;
                $budgetRequest->amount = $finalAmount;
            }

            if (! $budgetRequest->financeBudget()->exists()) {
                $neededBy = $budgetRequest->needed_by
                    ? Carbon::parse($budgetRequest->needed_by)
                    : null;
                $category = $this->financeCategoryForRequest($budgetRequest->category);

                $financeBudget = Budget::create([
                    'name' => $budgetRequest->title,
                    'category' => $category,
                    'budgeted_amount' => $finalAmount,
                    'fiscal_year' => $neededBy?->year ?? now()->year,
                    'fiscal_month' => $neededBy?->month,
                    'user_id' => $user->id,
                    'description' => $budgetRequest->description,
                    'status' => 'active',
                ]);
                $budgetRequest->budget_id = $financeBudget->id;
            } elseif ($items->isNotEmpty()) {
                $budgetRequest->financeBudget()->update(['budgeted_amount' => $finalAmount]);
            }

            $budgetRequest->status = 'approved';
            $budgetRequest->approved_by = $user->id;
            $budgetRequest->notes_admin = $data['notes_admin'] ?? null;
            $budgetRequest->save();
        });

        return back();
    }

    public function decline(Request $request, BudgetRequest $budget): RedirectResponse
    {
        $data = $request->validate([
            'notes_admin' => ['nullable', 'string'],
        ]);

        $user = $request->user();
        abort_unless($user->hasAnyRole(['admin', 'super_admin']), 403);

        if (! in_array($budget->status, ['pending_admin', 'pending_release'], true)) {
            return back();
        }

        $budget->status = 'needs_revision';
        $budget->approved_by = $user->id;
        $budget->notes_admin = $data['notes_admin'] ?? null;
        $budget->save();

        return back();
    }

    private function financeCategoryForRequest(?string $category): string
    {
        $legacyMap = [
            'fuel' => 'travel',
            'vehicle_hire' => 'travel',
            'vehicle_maintenance' => 'maintenance',
            'it_equipment' => 'equipment',
        ];
        $category = $legacyMap[$category ?? ''] ?? $category;

        return in_array($category, Budget::CATEGORIES, true) ? $category : 'other';
    }
}
