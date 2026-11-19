<?php

namespace App\Listeners;

use App\Events\InvoicePaymentChanged;
use App\Models\ClientPayment;
use App\Models\Guards\Client as GuardClient;
use Illuminate\Support\Facades\Log;

/**
 * Reconciles the denormalised ClientPayment ledger with an invoice's payment
 * state. This is the ONE shared path used by every payment source so the
 * ledger can never drift from the InvoicePayment records.
 */
class SyncClientPaymentLedger
{
    public function handle(InvoicePaymentChanged $event): void
    {
        $invoice = $event->invoice;
        $operation = $event->operation;

        try {
            // Determine guarding client
            $clientId = $invoice->client_id;

            if (! $clientId && $invoice->client_name) {
                $client = GuardClient::where('name', $invoice->client_name)->first();
                if ($client) {
                    $clientId = $client->id;

                    // Persist back-link for future syncs
                    if (! $invoice->client_id) {
                        $invoice->client_id = $clientId;
                        $invoice->save();
                    }
                }
            }

            if (! $clientId) {
                return; // Cannot map this invoice to a guarding client
            }

            $client = GuardClient::find($clientId);
            if (! $client) {
                return;
            }

            // Determine billing period – prefer explicit fields, fall back to invoice_date
            $date = $invoice->invoice_date ?? now();
            $year = $invoice->billing_year ?: (int) $date->year;
            $month = $invoice->billing_month ?: (int) $date->month;

            if ($year <= 0 || $month < 1 || $month > 12) {
                return;
            }

            $amountDue = $client->getMonthlyDueAmount();

            $payment = ClientPayment::firstOrCreate(
                [
                    'client_id' => $clientId,
                    'year' => $year,
                    'month' => $month,
                ],
                [
                    'paid' => false,
                    'amount_due' => $amountDue,
                    'amount_paid' => 0,
                    'prepaid_amount' => 0,
                ]
            );

            if (! $payment->amount_due) {
                $payment->amount_due = $amountDue;
            }

            if ($operation === 'add') {
                $payment->amount_paid = (float) $payment->amount_paid + (float) $invoice->total_amount;
            } elseif ($operation === 'remove') {
                $payment->amount_paid = max(0, (float) $payment->amount_paid - (float) $invoice->total_amount);
            }

            // Recalculate paid status
            if ($payment->amount_due > 0 && $payment->amount_paid >= $payment->amount_due) {
                $payment->paid = true;
            } else {
                $payment->paid = false;
            }

            $payment->save();
        } catch (\Throwable $e) {
            Log::warning('Failed to sync invoice payment into client payments', [
                'invoice_id' => $invoice->id,
                'operation' => $operation,
                'message' => $e->getMessage(),
            ]);
        }
    }
}
