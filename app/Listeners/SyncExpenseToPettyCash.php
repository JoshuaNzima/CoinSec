<?php

namespace App\Listeners;

use App\Events\ExpenseApproved;
use App\Models\PettyCashEntry;
use App\Models\PettyCashBalance;
use Illuminate\Support\Facades\Log;

/**
 * Creates a petty-cash ledger entry for an approved cash expense and
 * recalculates the running balance. Moved out of the controller/service
 * so side-effects are event-driven and cannot be forgotten.
 */
class SyncExpenseToPettyCash
{
    public function handle(ExpenseApproved $event): void
    {
        $expense = $event->expense;

        try {
            // Only cash payments flow into the petty-cash ledger.
            if ($expense->payment_method !== 'cash') {
                return;
            }

            if ($expense->petty_cash_entry_id) {
                return;
            }

            $categoryMap = [
                'office_supplies' => 'office_supplies',
                'travel' => 'transport',
                'meals' => 'refreshments',
                'utilities' => 'maintenance',
                'maintenance' => 'maintenance',
                'marketing' => 'other',
                'equipment' => 'maintenance',
                'general' => 'other',
                'other' => 'other',
            ];

            $entry = PettyCashEntry::create([
                'user_id' => $expense->user_id,
                'budget_id' => $expense->budget_id,
                'date' => $expense->expense_date,
                'description' => $expense->description ?: 'Expense #' . $expense->id,
                'category' => $categoryMap[$expense->category] ?? 'other',
                'amount' => $expense->amount,
                'receipt_number' => null,
                'vendor' => null,
                'type' => 'expense',
                'status' => 'approved',
                'approved_by' => $event->approvedBy,
                'approved_at' => now(),
                'notes' => 'Auto-synced from approved expense #' . $expense->id,
                'synced_to_finance' => true,
                'synced_by' => $event->approvedBy,
                'synced_at' => now(),
            ]);
            $expense->update(['petty_cash_entry_id' => $entry->id]);

            $balance = PettyCashBalance::getCurrent();
            $balance->recalculate();
        } catch (\Throwable $e) {
            Log::warning('Failed to sync expense to petty cash', [
                'expense_id' => $expense->id,
                'message' => $e->getMessage(),
            ]);
        }
    }
}
