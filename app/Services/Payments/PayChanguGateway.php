<?php

namespace App\Services\Payments;

use App\Contracts\Payments\PaymentGatewayContract;
use App\Models\Invoice;
use App\Services\PayChanguService;
use Illuminate\Http\Request;

/**
 * PayChangu implementation of {@see PaymentGatewayContract} (Phase 10.5).
 *
 * All PayChangu-specific knowledge (signature header, field names, status
 * vocabulary, tx_ref format) lives here rather than in the webhook controller.
 */
class PayChanguGateway implements PaymentGatewayContract
{
    /** Canonical statuses understood by the finance module. */
    public const STATUS_SUCCESS = 'success';
    public const STATUS_PENDING = 'pending';
    public const STATUS_FAILED = 'failed';
    public const STATUS_UNKNOWN = 'unknown';

    public function __construct(private readonly PayChanguService $service)
    {
    }

    public function name(): string
    {
        return 'paychangu';
    }

    public function isConfigured(): bool
    {
        return $this->service->isConfigured();
    }

    public function isWebhookConfigured(): bool
    {
        return config('services.paychangu.webhook_secret') !== null
            && config('services.paychangu.webhook_secret') !== '';
    }

    public function verifyWebhookSignature(Request $request): bool
    {
        $signature = (string) $request->header('Signature', '');
        if ($signature === '') {
            return false;
        }

        $secret = (string) config('services.paychangu.webhook_secret', '');
        if ($secret === '') {
            return false;
        }

        $computed = hash_hmac('sha256', $request->getContent(), $secret);

        return hash_equals($computed, $signature);
    }

    public function mapWebhookPayload(Request $request): array
    {
        $raw = $request->getContent();
        $payload = json_decode($raw, true) ?? [];

        return [
            'reference' => isset($payload['reference']) ? (string) $payload['reference'] : null,
            'transaction_id' => isset($payload['charge_id']) ? (string) $payload['charge_id'] : null,
            'status' => $this->normalizeStatus($payload['status'] ?? null),
            'amount' => (float) ($payload['amount'] ?? 0),
            'currency' => (string) ($payload['currency'] ?? ''),
            'raw' => $raw,
        ];
    }

    public function verifyTransaction(string $reference): array
    {
        $response = $this->service->verifyTransaction($reference);
        $data = $response['data'] ?? [];

        return [
            'reference' => isset($data['tx_ref']) ? (string) $data['tx_ref'] : $reference,
            'transaction_id' => isset($data['charge_id'])
                ? (string) $data['charge_id']
                : (isset($data['id']) ? (string) $data['id'] : null),
            'status' => $this->normalizeStatus($data['status'] ?? null),
            'amount' => (float) ($data['amount'] ?? 0),
            'currency' => (string) ($data['currency'] ?? ''),
        ];
    }

    public function validate(array $canonical, float $expectedAmount, string $expectedCurrency): array
    {
        $result = $this->service->validateVerificationResponse(
            [
                'data' => [
                    'status' => $canonical['status'] ?? '',
                    'amount' => $canonical['amount'] ?? 0,
                    'currency' => $canonical['currency'] ?? '',
                ],
            ],
            $expectedAmount,
            $expectedCurrency,
        );

        return [
            'valid' => (bool) ($result['valid'] ?? false),
            'errors' => $result['errors'] ?? [],
        ];
    }

    public function extractInvoiceNumber(string $reference): ?string
    {
        return PayChanguService::extractInvoiceNumberFromTxRef($reference);
    }

    public function buildCheckoutParams(Invoice $invoice, string $customerEmail): array
    {
        return $this->service->buildInlineCheckoutParams($invoice, $customerEmail);
    }

    /**
     * Map the gateway's status vocabulary onto our canonical set.
     */
    private function normalizeStatus(mixed $status): string
    {
        $value = strtolower((string) $status);

        return match ($value) {
            'success', 'succeeded', 'paid', 'completed' => self::STATUS_SUCCESS,
            'pending', 'processing' => self::STATUS_PENDING,
            'failed', 'failure', 'cancelled', 'canceled', 'declined' => self::STATUS_FAILED,
            default => $value === '' ? self::STATUS_UNKNOWN : $value,
        };
    }
}
