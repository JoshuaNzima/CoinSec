<?php

namespace App\Events;

use App\Models\Expense;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Dispatched when an expense/requisition is fully approved (reaches the
 * complete stage). Side-effects such as petty-cash ledger sync should be
 * handled by listeners rather than inline in the controller/service.
 *
 * @param int|null $approvedBy The user who performed the final approval.
 */
class ExpenseApproved
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public Expense $expense,
        public ?int $approvedBy = null,
    ) {}
}
