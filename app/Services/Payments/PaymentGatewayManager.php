<?php

namespace App\Services\Payments;

use App\Contracts\Payments\PaymentGatewayContract;

/**
 * Resolves a payment gateway implementation by its route/config name (Phase 10.5).
 *
 * Register future gateways here (e.g. 'flutterwave' => FlutterwaveGateway::class)
 * and the webhook controller + portal will pick them up with no further changes.
 */
class PaymentGatewayManager
{
    /** @var array<string, class-string<PaymentGatewayContract>> */
    private array $drivers = [
        'paychangu' => PayChanguGateway::class,
    ];

    /**
     * Resolve a gateway driver, or null when the name is unknown.
     */
    public function driver(string $name): ?PaymentGatewayContract
    {
        $name = strtolower($name);

        if (! isset($this->drivers[$name])) {
            return null;
        }

        return app($this->drivers[$name]);
    }

    /**
     * Whether a gateway with the given name is registered.
     */
    public function has(string $name): bool
    {
        return isset($this->drivers[strtolower($name)]);
    }

    /**
     * Registered gateway names.
     *
     * @return array<int, string>
     */
    public function names(): array
    {
        return array_keys($this->drivers);
    }
}
