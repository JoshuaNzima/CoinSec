<?php

namespace App\Services;

use App\Exceptions\PayChanguException;
use App\Models\Invoice;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class PayChanguService
{
    private string $secretKey;
    private string $publicKey;
    private string $baseUrl;
    private string $currency;

    public function __construct()
    {
        $this->secretKey = (string) config('services.paychangu.secret_key', '');
        $this->publicKey = (string) config('services.paychangu.public_key', '');
        $this->baseUrl   = (string) config('services.paychangu.base_url', 'https://api.paychangu.com');
        $this->currency  = (string) config('services.paychangu.currency', 'MWK');
    }

    /**
     * Check whether PayChangu is configured (keys present).
     */
    public function isConfigured(): bool
    {
        return ! empty($this->secretKey) && ! empty($this->publicKey);
    }

    /**
     * Get the public key (safe for client-side use).
     */
    public function getPublicKey(): string
    {
        return $this->publicKey;
    }

    /**
     * Generate a unique transaction reference for an invoice.
     *
     * The invoice number already starts with "INV-", so we append the random
     * suffix directly. Resulting format: "INV-202509-0001-ABC12345".
     */
    public function generateTxRef(Invoice $invoice): string
    {
        $base = $invoice->invoice_number ?: ('INV-' . $invoice->id);

        return $base . '-' . Str::upper(Str::random(8));
    }

    /**
     * Extract the invoice number from a PayChangu tx_ref.
     *
     * New format:  "INV-202509-0001-ABC12345"  => "INV-202509-0001"
     * Legacy format produced by the old generateTxRef():
     *              "INV-INV-202509-0001-ABC12345" => "INV-202509-0001"
     */
    public static function extractInvoiceNumberFromTxRef(string $txRef): ?string
    {
        if (empty($txRef)) {
            return null;
        }

        // Strip the trailing random segment (last dash-delimited token).
        $lastDash = strrpos($txRef, '-');
        if ($lastDash === false) {
            return null;
        }

        $candidate = substr($txRef, 0, $lastDash);

        // Normalise the legacy double "INV-" prefix that the old formatter produced.
        if (str_starts_with($candidate, 'INV-INV-')) {
            $candidate = substr($candidate, 4);
        }

        if (! str_starts_with($candidate, 'INV-')) {
            return null;
        }

        return $candidate;
    }

    /**
     * Build checkout parameters for the frontend Inline Checkout popup.
     *
     * Returns all fields needed by the PaychanguCheckout() JS function.
     * The frontend passes this object directly to the popup.
     */
    public function buildInlineCheckoutParams(Invoice $invoice, string $customerEmail): array
    {
        $txRef = $this->generateTxRef($invoice);
        $callbackUrl = route('client.invoices.payment-callback');
        $returnUrl = route('client.invoices');

        $client = $invoice->client;
        $customerName = $client?->contact_person ?? $client?->name ?? 'Client';
        $nameParts = explode(' ', $customerName, 2);

        return [
            'public_key'   => $this->publicKey,
            'tx_ref'       => $txRef,
            'amount'       => (float) $invoice->total_amount,
            'currency'     => $this->currency,
            'callback_url' => $callbackUrl,
            'return_url'   => $returnUrl,
            'customer'     => [
                'email'      => $customerEmail,
                'first_name' => $nameParts[0] ?? 'Client',
                'last_name'  => $nameParts[1] ?? '',
            ],
            'customization' => [
                'title'       => 'Coin Security Payment',
                'description' => 'Payment for ' . $invoice->invoice_number,
            ],
            'meta' => [
                'invoice_id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
            ],
        ];
    }

    /**
     * Verify a transaction by tx_ref (server-side, called on callback).
     *
     * Docs: GET /verify-payment/{tx_ref}
     * Returns the full verification response data.
     *
     * @throws PayChanguException
     */
    public function verifyTransaction(string $txRef): array
    {
        if (empty($this->secretKey)) {
            throw new PayChanguException('PayChangu secret key is not configured.');
        }

        try {
            $response = Http::withToken($this->secretKey)
                ->withHeaders(['Accept' => 'application/json'])
                ->timeout(30)
                ->get("{$this->baseUrl}/verify-payment/{$txRef}");

            $body = $response->json();

            if (! $response->successful()) {
                throw new PayChanguException(
                    message: "PayChangu verification failed: {$response->statusCode()}",
                    httpStatus: $response->statusCode(),
                    apiMessage: $body['message'] ?? null,
                    rawResponse: $body,
                );
            }

            return $body;
        } catch (PayChanguException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::error('PayChangu verification request failed', [
                'tx_ref' => $txRef,
                'error'  => $e->getMessage(),
            ]);
            throw new PayChanguException(
                message: 'PayChangu verification request failed: ' . $e->getMessage(),
                previous: $e,
            );
        }
    }

    /**
     * Validate a successful verification response.
     *
     * Returns true if the transaction is valid, status is success,
     * amount >= expected, and currency matches.
     */
    public function validateVerificationResponse(
        array $verificationData,
        float $expectedAmount,
        string $expectedCurrency,
    ): array {
        $data = $verificationData['data'] ?? [];
        $status = strtolower($data['status'] ?? '');
        $amount = (float) ($data['amount'] ?? 0);
        $currency = $data['currency'] ?? '';

        $errors = [];

        if ($status !== 'success') {
            $errors[] = "Transaction status is '{$status}', expected 'success'.";
        }

        if ($currency !== $expectedCurrency) {
            $errors[] = "Currency mismatch: received '{$currency}', expected '{$expectedCurrency}'.";
        }

        if ($amount < $expectedAmount) {
            $errors[] = "Amount mismatch: received {$amount}, expected at least {$expectedAmount}.";
        }

        return [
            'valid'  => empty($errors),
            'errors' => $errors,
            'data'   => $data,
        ];
    }

    /**
     * Initiate a Standard Checkout session (fallback for browsers that block popups).
     * POST /payment
     *
     * @return array{checkout_url: string, tx_ref: string}
     * @throws PayChanguException
     */
    public function initiateCheckout(array $params): array
    {
        if (empty($this->secretKey)) {
            throw new PayChanguException('PayChangu secret key is not configured.');
        }

        try {
            $response = Http::withToken($this->secretKey)
                ->withHeaders(['Accept' => 'application/json'])
                ->timeout(30)
                ->post("{$this->baseUrl}/payment", $params);

            $body = $response->json();

            if (! $response->successful() || ($body['status'] ?? '') !== 'success') {
                throw new PayChanguException(
                    message: 'PayChangu checkout initiation failed: ' . ($body['message'] ?? 'Unknown error'),
                    httpStatus: $response->statusCode(),
                    apiMessage: $body['message'] ?? null,
                    rawResponse: $body,
                );
            }

            return [
                'checkout_url' => $body['data']['checkout_url'] ?? '',
                'tx_ref'       => $body['data']['data']['tx_ref'] ?? ($params['tx_ref'] ?? ''),
            ];
        } catch (PayChanguException $e) {
            throw $e;
        } catch (\Throwable $e) {
            Log::error('PayChangu checkout request failed', [
                'params' => $params,
                'error'  => $e->getMessage(),
            ]);
            throw new PayChanguException(
                message: 'PayChangu checkout request failed: ' . $e->getMessage(),
                previous: $e,
            );
        }
    }
}
