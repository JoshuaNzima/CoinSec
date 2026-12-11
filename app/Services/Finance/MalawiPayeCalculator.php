<?php

namespace App\Services\Finance;

final class MalawiPayeCalculator
{
    public function calculateMonthly(float $taxableIncome): float
    {
        $income = max(0, $taxableIncome);

        $tax = min($income, 170_000) * 0.0;
        $tax += min(max($income - 170_000, 0), 1_400_000) * 0.30;
        $tax += min(max($income - 1_570_000, 0), 8_430_000) * 0.35;
        $tax += max($income - 10_000_000, 0) * 0.40;

        return round($tax, 2);
    }

    public function calculateGrossFromNetMonthly(float $targetNet): float
    {
        $netCents = max(0, (int) round($targetNet * 100));
        $net = $netCents / 100;

        if ($net <= 170_000) {
            $gross = $net;
        } elseif ($net <= 1_150_000) {
            $gross = 170_000 + ($net - 170_000) / 0.70;
        } elseif ($net <= 6_629_500) {
            $gross = 1_570_000 + ($net - 1_150_000) / 0.65;
        } else {
            $gross = 10_000_000 + ($net - 6_629_500) / 0.60;
        }

        $grossCents = (int) round($gross * 100);
        while ($this->netCentsAfterPaye($grossCents) < $netCents) {
            $grossCents++;
        }
        while ($grossCents > 0 && $this->netCentsAfterPaye($grossCents - 1) >= $netCents) {
            $grossCents--;
        }

        return $grossCents / 100;
    }

    private function netCentsAfterPaye(int $grossCents): int
    {
        $payeCents = (int) round($this->calculateMonthly($grossCents / 100) * 100);

        return $grossCents - $payeCents;
    }
}
