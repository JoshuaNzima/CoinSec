<?php

namespace App\Jobs;

use App\Exceptions\PayChanguException;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Services\PayChanguService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class VerifyPayChanguTransactionJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    /**
     * Number of times the job may be attempted.
     */
    public int $tries = 5;

    /**
     * Seconds to wait before retrying (exponential: 60s, 120s, 240s, 480s, 960s).
     */
    public function backoff(): array
    {
        return [60, 120, 240, 480, 960];
    }

    public function __construct(
        private string $txRef,
        private int $invoiceId,
    ) {}

    public function handle(PayChanguService $service): void
    {
        $invoice = Invoice::find($this->invoiceId);

        if (! $invoice) {
            Log::warning('VerifyPayChanguTransactionJob: invoice not found', [
                'invoice_id' => $this->invoiceId,
                'tx_ref' => $this->txRef,
            ]);
            return;
        }

        // If invoice already marked paid (e.g. webhook arrived), no work needed.
        if ($invoice->status === 'paid') {
            Log::info('VerifyPayChanguTransactionJob: invoice already paid', [
                'invoice_id' => $this->invoiceId,
                'tx_ref' => $this->txRef,
            ]);
            return;
        }

        try {
            $verification = $service->verifyTransaction($this->txRef);
        } catch (PayChanguException $e) {
            Log::warning('VerifyPayChanguTransactionJob: verification request failed', [
                'tx_ref' => $this->txRef,
                'error' => $e->getMessage(),
            ]);
            // Let the job retry via backoff.
            throw $e;
        }

        $data = $verification['data'] ?? [];
        $status = strtolower($data['status'] ?? '');

        if ($status !== 'success') {
            Log::info('VerifyPayChanguTransactionJob: transaction not yet successful', [
                'tx_ref' => $this->txRef,
                'status' => $status,
            ]);
            // If still pending, release for retry. If failed, mark and stop.
            if ($status === 'failed') {
                $this->markPaymentFailed($invoice);
                return;
            }
            // Pending — release back to queue for retry.
            $this->release(120);
            return;
        }

        // Validate amount & currency
        $expectedAmount = (float) $invoice->total_amount;
        $expectedCurrency = config('services.paychangu.currency', 'MWK');
        $validation = $service->validateVerificationResponse($verification, $expectedAmount, $expectedCurrency);

        if (! $validation['valid']) {
            Log::error('VerifyPayChanguTransactionJob: validation failed', [
                'tx_ref' => $this->txRef,
                'errors' => $validation['errors'],
            ]);
            return;
        }

        // Success — update the pending attempt created when checkout was opened.
        $gatewayTransactionId = $data['reference'] ?? $this->txRef;

        $payment = InvoicePayment::where('invoice_id', $invoice->id)
            ->where('gateway_name', 'paychangu')
            ->where(function ($query): void {
                $query->where('gateway_reference', $this->txRef)
                    ->orWhere('gateway_transaction_id', $this->txRef);
            })
            ->first();

        if (! $payment) {
            $payment = new InvoicePayment([
                'invoice_id' => $invoice->id,
                'gateway_name' => 'paychangu',
                'recorded_by' => $invoice->user_id,
            ]);
        }

        $payment->fill([
            'amount' => (float) ($data['amount'] ?? $invoice->total_amount),
            'payment_date' => now(),
            'payment_method' => 'paychangu',
            'reference' => $this->txRef,
            'notes' => 'PayChangu inline checkout (background verification)',
            'gateway_transaction_id' => (string) $gatewayTransactionId,
            'gateway_status' => 'success',
            'gateway_reference' => $this->txRef,
            'gateway_payload' => json_encode($verification),
            'gateway_paid_at' => now(),
            'recorded_by' => $invoice->user_id,
        ]);
        $payment->save();

        // Mark invoice paid if not already. markAsPaid() dispatches
        // InvoicePaymentChanged, which syncs the client payment ledger.
        if ($invoice->status !== 'paid') {
            $invoice->markAsPaid();
        }

        Log::info('VerifyPayChanguTransactionJob: payment confirmed', [
            'invoice_id' => $invoice->id,
            'tx_ref' => $this->txRef,
            'amount' => $data['amount'] ?? null,
        ]);
    }

    /**
     * Mark the pending payment as failed.
     */
    private function markPaymentFailed(Invoice $invoice): void
    {
        InvoicePayment::where('invoice_id', $invoice->id)
            ->where('gateway_name', 'paychangu')
            ->where(function ($query): void {
                $query->where('gateway_reference', $this->txRef)
                    ->orWhere('gateway_transaction_id', $this->txRef);
            })
            ->where('gateway_status', 'pending')
            ->update([
                'gateway_status' => 'failed',
                'gateway_payload' => json_encode(['error' => 'Transaction failed per PayChangu verification']),
            ]);

        Log::info('VerifyPayChanguTransactionJob: marked payment failed', [
            'invoice_id' => $invoice->id,
            'tx_ref' => $this->txRef,
        ]);
    }
}
