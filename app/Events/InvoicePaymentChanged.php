<?php

namespace App\Events;

use App\Models\Invoice;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * Dispatched whenever an invoice's payment state changes and the client
 * payment ledger needs to be reconciled.
 *
 * This is the single convergence point for all payment paths:
 *   - Manual finance actions (markPaid, recordPayment, cancel)
 *   - Payment gateway webhooks (PayChangu, etc.)
 *   - Background verification jobs
 *   - Client portal callbacks
 *
 * @param string $operation 'add' when a payment is applied, 'remove' when reverted.
 */
class InvoicePaymentChanged
{
    use Dispatchable, SerializesModels;

    public function __construct(
        public Invoice $invoice,
        public string $operation = 'add',
    ) {}
}
