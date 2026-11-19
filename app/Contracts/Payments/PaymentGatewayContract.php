<?php

namespace App\Contracts\Payments;

use App\Models\Invoice;
use Illuminate\Http\Request;

/**
 * Contract implemented by every payment gateway integration (Phase 10.5).
 *
 * The webhook controller and the client portal resolve a gateway through
 * PaymentGatewayManager and only ever talk to this interface, so adding a new
 * provider (e.g. Flutterwave) never requires duplicating controller logic.
 */
interface PaymentGatewayContract
{
    /**
     * Machine name of the gateway as used in routes/config (e.g. "paychangu").
     */
    public function name(): string;

    /**
     * Whether the gateway credentials required to talk to the API are present.
     */
    public function isConfigured(): bool;

    /**
     * Whether the inbound-webhook secret is configured.
     */
    public function isWebhookConfigured(): bool;

    /**
     * Validate the signature of an inbound webhook request.
     */
    public function verifyWebhookSignature(Request $request): bool;

    /**
     * Normalise a raw webhook request into a canonical payload:
     *
     * [
     *   'reference'      => ?string,  // merchant reference (our tx_ref)
     *   'transaction_id' => ?string,  // gateway charge / transaction id
     *   'status'         => string,   // success|pending|failed|unknown
     *   'amount'         => float,
     *   'currency'       => string,
     *   'raw'            => string,   // raw request body
     * ]
     *
     * @return array{reference: ?string, transaction_id: ?string, status: string, amount: float, currency: string, raw: string}
     */
    public function mapWebhookPayload(Request $request): array;

    /**
     * Re-query the gateway server-side for the authoritative transaction state.
     * Returns a canonical payload (same shape as mapWebhookPayload, without "raw").
     *
     * @return array{reference: ?string, transaction_id: ?string, status: string, amount: float, currency: string}
     */
    public function verifyTransaction(string $reference): array;

    /**
     * Validate that a canonical success payload matches the expected amount/currency.
     *
     * @return array{valid: bool, errors: array<int, string>}
     */
    public function validate(array $canonical, float $expectedAmount, string $expectedCurrency): array;

    /**
     * Extract our invoice number from a gateway merchant reference (when possible).
     */
    public function extractInvoiceNumber(string $reference): ?string;

    /**
     * Build the parameters the client portal needs to launch an inline checkout.
     */
    public function buildCheckoutParams(Invoice $invoice, string $customerEmail): array;
}
