<?php

namespace App\Services\Finance;

final class PayrollLocationAllocator
{
    /**
     * @param  array<int, array<string, mixed>>  $locations
     * @return array<int, array<string, mixed>>
     */
    public function allocate(
        array $locations,
        float $daysWorked,
        float $base,
        float $additions,
        float $deductions,
        float $gross,
        float $net,
        float $paye = 0.0,
    ): array
    {
        if ($locations === []) {
            $locations[] = [
                'zone_id' => null,
                'zone_name' => null,
                'client_id' => null,
                'client_name' => null,
                'site_id' => null,
                'site_name' => null,
                'days_worked' => 0,
            ];
        }

        $weights = array_map(
            static fn (array $location): float => max(0, (float) ($location['days_worked'] ?? 0)),
            $locations,
        );
        $weightTotal = array_sum($weights);
        if ($weightTotal <= 0) {
            $weights = array_fill(0, count($locations), 0.0);
            $weights[0] = 1.0;
            $weightTotal = 1.0;
        }

        $amounts = [
            'base_amount' => $this->splitAmount($base, $weights, $weightTotal),
            'additions' => $this->splitAmount($additions, $weights, $weightTotal),
            'deductions' => $this->splitAmount($deductions, $weights, $weightTotal),
            'gross' => $this->splitAmount($gross, $weights, $weightTotal),
            'net' => $this->splitAmount($net, $weights, $weightTotal),
            'paye' => $this->splitAmount($paye, $weights, $weightTotal),
        ];
        $dayShares = $this->splitDays($daysWorked, $weights, $weightTotal);

        foreach ($locations as $index => &$location) {
            $location['days_worked'] = $dayShares[$index];
            foreach ($amounts as $field => $shares) {
                $location[$field] = $shares[$index];
            }
        }
        unset($location);

        return $locations;
    }

    /**
     * @param  array<int, array<string, mixed>>  $locations
     * @return array<int, array<string, mixed>>
     */
    private function splitAmount(float $amount, array $weights, float $weightTotal): array
    {
        $totalCents = (int) round($amount * 100);
        $shares = [];
        $allocatedCents = 0;
        $lastIndex = count($weights) - 1;

        foreach ($weights as $index => $weight) {
            $cents = $index === $lastIndex
                ? $totalCents - $allocatedCents
                : (int) round($totalCents * $weight / $weightTotal);
            $shares[] = $cents / 100;
            $allocatedCents += $cents;
        }

        return $shares;
    }

    /**
     * @param  array<int, float>  $weights
     * @return array<int, float>
     */
    private function splitDays(float $days, array $weights, float $weightTotal): array
    {
        $shares = [];
        $allocatedDays = 0.0;
        $lastIndex = count($weights) - 1;

        foreach ($weights as $index => $weight) {
            $share = $index === $lastIndex
                ? round($days - $allocatedDays, 2)
                : round($days * $weight / $weightTotal, 2);
            $shares[] = $share;
            $allocatedDays += $share;
        }

        return $shares;
    }
}
