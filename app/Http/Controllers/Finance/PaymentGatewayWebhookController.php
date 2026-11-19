<?php

namespace App\Http\Controllers\Finance;

use App\Contracts\Payments\PaymentGatewayContract;
use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Services\Payments\PaymentGatewayManager;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

/**
 * Receives inbound payment-gateway webhooks/callbacks.
 *
 * All provider-specific behaviour (signature, field names, verification API,
 * status vocabulary) is delegated to a {@see PaymentGatewayContract} resolved by
 * {@see PaymentGatewayManager}, so this controller stays gateway-agnostic.
 */
class PaymentGatewayWebhookController extends Controller
{
    /**
     * Handle a gateway webhook/callback.
     *
     * Idempotency:
     * - Match an existing InvoicePayment by gateway_name + transaction id/reference.
     * - If the invoice is already paid, return 200 without duplicating side effects.
     */
    public function handle(Request $request, string $gateway): JsonResponse
    {
        $driver = app(PaymentGatewayManager::class)->driver($gateway);

        if ($driver) {
            return $this->handleViaGateway($driver, $request);
        }

        return $this->handleGeneric($gateway, $request);
    }

    /**
     * Process a webhook through a registered gateway driver.
     */
    private function handleViaGateway(PaymentGatewayContract $driver, Request $request): JsonResponse
    {
        $gatewayName = $driver->name();

        if (! $driver->isWebhookConfigured()) {
            Log::error('Payment webhook secret not configured', ['gateway' => $gatewayName]);

            return response()->json(['success' => false, 'error' => 'Webhook not configured'], 500);
        }

        if (! $driver->verifyWebhookSignature($request)) {
            Log::warning('Payment webhook signature invalid', ['gateway' => $gatewayName]);

            return response()->json(['success' => false, 'error' => 'Invalid signature'], 403);
        }

        $canonical = $driver->mapWebhookPayload($request);
        $reference = $canonical['reference'] ?? null;
        $transactionId = $canonical['transaction_id'] ?? null;

        $invoice = $this->resolveInvoice($gatewayName, $reference, $transactionId, $driver);

        if (! $invoice) {
            Log::warning('Payment webhook: invoice not found', [
                'gateway' => $gatewayName,
                'reference' => $reference,
                'transaction_id' => $transactionId,
            ]);

            return response()->json(['success' => false, 'error' => 'Invoice not found'], 404);
        }

        // Defence in depth: re-query the gateway when we have a reference, but
        // fall back to the (signed) payload if verification is unavailable.
        if ($reference) {
            try {
                $verified = $driver->verifyTransaction($reference);
                $canonical = array_merge($canonical, array_filter(
                    $verified,
                    fn ($value) => $value !== null && $value !== ''
                ));
            } catch (\Throwable $e) {
                Log::warning('Payment webhook: re-verification failed, using signed payload', [
                    'gateway' => $gatewayName,
                    'reference' => $reference,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        // Re-resolve if verification surfaced a different merchant reference.
        $verifiedReference = $canonical['reference'] ?? null;
        if ($verifiedReference && $verifiedReference !== $reference) {
            $resolved = $this->resolveInvoice(
                $gatewayName,
                $verifiedReference,
                $canonical['transaction_id'] ?? null,
                $driver
            );

            if ($resolved) {
                $invoice = $resolved;
                $reference = $verifiedReference;
            }
        }

        $status = (string) ($canonical['status'] ?? 'unknown');
        $isSucceeded = ($status === 'success');
        $amount = (float) ($canonical['amount'] ?? 0);

        // Validate amount & currency on success.
        if ($isSucceeded) {
            $expectedCurrency = (string) config('services.paychangu.currency', 'MWK');
            $validation = $driver->validate($canonical, (float) $invoice->total_amount, $expectedCurrency);

            if (! $validation['valid']) {
                Log::error('Payment webhook: amount/currency validation failed', [
                    'gateway' => $gatewayName,
                    'invoice_id' => $invoice->id,
                    'reference' => $reference,
                    'transaction_id' => $transactionId,
                    'received' => ['amount' => $amount, 'currency' => $canonical['currency'] ?? ''],
                    'expected' => ['amount' => (float) $invoice->total_amount, 'currency' => $expectedCurrency],
                    'errors' => $validation['errors'],
                ]);

                return response()->json(['success' => false, 'error' => 'Payment validation failed'], 422);
            }
        }

        // Converge callback + webhook deliveries onto a single InvoicePayment row.
        $gatewayTransactionId = (string) ($transactionId ?: $reference);

        $payment = InvoicePayment::where('invoice_id', $invoice->id)
            ->where('gateway_name', $gatewayName)
            ->where(function ($query) use ($gatewayTransactionId, $reference) {
                $query->where('gateway_transaction_id', $gatewayTransactionId);

                if ($reference) {
                    $query->orWhere('gateway_reference', $reference);
                }
            })
            ->first();

        if (! $payment) {
            $payment = InvoicePayment::create([
                'invoice_id' => $invoice->id,
                'gateway_name' => $gatewayName,
                'gateway_transaction_id' => $gatewayTransactionId,
                'amount' => $amount,
                'payment_date' => now(),
                'payment_method' => $gatewayName,
                'reference' => $reference ?: null,
                'notes' => 'Gateway payment via ' . $gatewayName,
                'gateway_status' => $status,
                'gateway_reference' => $reference ?: null,
                'gateway_payload' => $canonical['raw'] ?? null,
                'gateway_paid_at' => null,
                'recorded_by' => $invoice->user_id,
            ]);
        } else {
            $payment->amount = $amount > 0 ? $amount : $payment->amount;
            $payment->gateway_status = $status;
            $payment->gateway_reference = $reference ?: $payment->gateway_reference;
            $payment->gateway_payload = $canonical['raw'] ?? $payment->gateway_payload;

            if (empty($payment->gateway_transaction_id)) {
                $payment->gateway_transaction_id = $gatewayTransactionId;
            }

            $payment->save();
        }

        if ($isSucceeded && $invoice->status !== 'paid') {
            // markAsPaid() dispatches InvoicePaymentChanged, which syncs the
            // client payment ledger from a single code path (see §7.2).
            $invoice->markAsPaid();

            if (! $payment->gateway_paid_at) {
                $payment->gateway_paid_at = now();
                $payment->gateway_status = 'success';
                $payment->gateway_payload = $canonical['raw'] ?? $payment->gateway_payload;
                $payment->save();
            }
        }

        Log::info('Payment webhook processed', [
            'gateway' => $gatewayName,
            'invoice_id' => $invoice->id,
            'reference' => $reference,
            'transaction_id' => $transactionId,
            'status' => $status,
            'amount' => $amount,
        ]);

        return response()->json(['success' => true]);
    }

    /**
     * Fallback handling for gateways that are not yet registered as a driver.
     *
     * Expects a payload carrying invoice_id / invoice_number plus a transaction
     * id and status. Kept intentionally permissive for future integrations.
     */
    private function handleGeneric(string $gateway, Request $request): JsonResponse
    {
        $payload = $request->all();

        $gatewayTransactionId = $payload['transaction_id'] ?? $payload['id'] ?? null;
        $gatewayReference = $payload['reference'] ?? $payload['order_id'] ?? null;
        $gatewayStatus = $payload['status'] ?? $payload['payment_status'] ?? null;

        $invoiceId = $payload['invoice_id'] ?? null;
        $invoiceNumber = $payload['invoice_number'] ?? null;

        if (! $invoiceId && ! $invoiceNumber) {
            Log::warning('Payment webhook missing invoice identifiers', [
                'gateway' => $gateway,
                'payload' => $payload,
            ]);

            return response()->json(['success' => false, 'error' => 'Missing invoice identifier'], 422);
        }

        /** @var Invoice|null $invoice */
        $invoice = $invoiceId
            ? Invoice::find($invoiceId)
            : Invoice::where('invoice_number', $invoiceNumber)->first();

        if (! $invoice) {
            Log::warning('Payment webhook invoice not found', [
                'gateway' => $gateway,
                'invoice_id' => $invoiceId,
                'invoice_number' => $invoiceNumber,
            ]);

            return response()->json(['success' => false, 'error' => 'Invoice not found'], 404);
        }

        $gatewayTransactionId = (string) ($gatewayTransactionId ?? '');
        if ($gatewayTransactionId === '') {
            Log::warning('Payment webhook missing transaction id', [
                'gateway' => $gateway,
                'invoice_id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'payload' => $payload,
            ]);

            return response()->json(['success' => false, 'error' => 'Missing transaction id'], 422);
        }

        $normalizedStatus = is_string($gatewayStatus) ? strtolower($gatewayStatus) : '';
        $isSucceeded = in_array($normalizedStatus, ['succeeded', 'success', 'paid', 'completed'], true);

        $payment = InvoicePayment::firstOrCreate(
            [
                'invoice_id' => $invoice->id,
                'gateway_name' => $gateway,
                'gateway_transaction_id' => $gatewayTransactionId,
            ],
            [
                'amount' => (float) ($payload['amount'] ?? 0),
                'payment_date' => now(),
                'payment_method' => 'other',
                'reference' => $gatewayReference ? (string) $gatewayReference : null,
                'notes' => null,
                'gateway_status' => $normalizedStatus ?: null,
                'gateway_reference' => $gatewayReference ? (string) $gatewayReference : null,
                'gateway_payload' => json_encode($payload),
                'gateway_paid_at' => null,
                'recorded_by' => null,
            ]
        );

        if ($isSucceeded && $invoice->status !== 'paid') {
            $invoice->markAsPaid();

            if (! $payment->gateway_paid_at) {
                $payment->gateway_paid_at = now();
                $payment->gateway_status = $normalizedStatus ?: 'succeeded';
                $payment->gateway_payload = json_encode($payload);

                if ($gatewayReference) {
                    $payment->gateway_reference = (string) $gatewayReference;
                }

                $payment->save();
            }
        } else {
            $payment->gateway_status = $normalizedStatus ?: ($payment->gateway_status ?: null);

            if ($gatewayReference) {
                $payment->gateway_reference = (string) $gatewayReference;
            }

            $payment->gateway_payload = json_encode($payload);
            $payment->save();
        }

        Log::info('Payment webhook processed', [
            'gateway' => $gateway,
            'invoice_id' => $invoice->id,
            'transaction_id' => $gatewayTransactionId,
            'status' => $normalizedStatus,
        ]);

        return response()->json(['success' => true]);
    }

    /**
     * Resolve the invoice a webhook refers to.
     *
     * Tries, in order:
     *  1. An existing InvoicePayment matching gateway_transaction_id.
     *  2. An existing InvoicePayment matching gateway_reference.
     *  3. Parsing the reference for the invoice number (gateway-specific).
     */
    private function resolveInvoice(
        string $gatewayName,
        ?string $reference,
        ?string $transactionId,
        PaymentGatewayContract $driver
    ): ?Invoice {
        if ($transactionId) {
            $payment = InvoicePayment::where('gateway_name', $gatewayName)
                ->where('gateway_transaction_id', $transactionId)
                ->first();

            if ($payment) {
                return Invoice::find($payment->invoice_id);
            }
        }

        if ($reference) {
            $payment = InvoicePayment::where('gateway_name', $gatewayName)
                ->where('gateway_reference', $reference)
                ->first();

            if ($payment) {
                return Invoice::find($payment->invoice_id);
            }

            $invoiceNumber = $driver->extractInvoiceNumber($reference);
            if ($invoiceNumber) {
                $invoice = Invoice::where('invoice_number', $invoiceNumber)->first();
                if ($invoice) {
                    return $invoice;
                }
            }
        }

        return null;
    }
}
