<?php

namespace App\Services\Finance;

final class MalawiInvoiceTaxCalculator
{
    public const STANDARD_VAT_RATE = 17.5;

    /**
     * @param  array<int, array{description: string, quantity: int|float|string, unit_price: int|float|string, tax_category?: string|null, price_includes_vat?: bool|string|int|null}>  $items
     * @return array{subtotal: float, tax_amount: float, total_amount: float, tax_percentage: float, line_items: array<int, array<string, mixed>>}
     */
    public function calculate(array $items, float $discountAmount, float $standardVatRate): array
    {
        $lineTotals = [];
        $taxableLineCents = [];
        foreach ($items as $item) {
            $lineTotal = round((float) $item['quantity'] * (float) $item['unit_price'], 2);
            $lineTotalCents = (int) round($lineTotal * 100);
            $category = $item['tax_category'] ?? 'standard';
            $includesVat = $category === 'standard'
                && filter_var($item['price_includes_vat'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $includedTaxCents = $includesVat
                ? (int) round($lineTotalCents * $standardVatRate / (100 + $standardVatRate))
                : 0;

            $lineTotals[] = $lineTotal;
            $taxableLineCents[] = $lineTotalCents - $includedTaxCents;
        }
        $subtotalCents = array_sum($taxableLineCents);
        $subtotal = (float) ($subtotalCents / 100);
        $discount = round($discountAmount, 2);
        $discountCents = (int) round($discount * 100);

        $cumulativeLineCents = 0;
        $allocatedDiscountCents = 0;
        $taxTotal = 0.0;
        $lineItems = [];

        foreach ($items as $index => $item) {
            $lineCents = $taxableLineCents[$index];
            $cumulativeLineCents += $lineCents;
            $isLastLine = $index === array_key_last($items);
            $cumulativeDiscountCents = $isLastLine
                ? $discountCents
                : ($subtotalCents > 0
                    ? (int) floor($discountCents * $cumulativeLineCents / $subtotalCents)
                    : 0);
            $discountShareCents = $cumulativeDiscountCents - $allocatedDiscountCents;
            $allocatedDiscountCents = $cumulativeDiscountCents;

            $category = $item['tax_category'] ?? 'standard';
            $rate = $category === 'standard' ? $standardVatRate : 0.0;
            $taxableAmount = max(0, ($lineCents - $discountShareCents) / 100);
            $lineTax = round($taxableAmount * $rate / 100, 2);
            $taxTotal += $lineTax;
            $includesVat = $category === 'standard'
                && filter_var($item['price_includes_vat'] ?? false, FILTER_VALIDATE_BOOLEAN);

            $lineItems[] = [
                'description' => $item['description'],
                'quantity' => $item['quantity'],
                'unit_price' => round((float) $item['unit_price'], 2),
                'line_total' => $lineTotals[$index],
                'tax_category' => $category,
                'tax_rate' => $rate,
                'tax_amount' => $lineTax,
                'price_includes_vat' => $includesVat,
            ];
        }

        $taxTotal = round($taxTotal, 2);

        return [
            'subtotal' => $subtotal,
            'tax_amount' => $taxTotal,
            'total_amount' => round($subtotal - $discount + $taxTotal, 2),
            'tax_percentage' => $standardVatRate,
            'line_items' => $lineItems,
        ];
    }
}
