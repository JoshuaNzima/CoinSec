<?php

namespace Database\Seeders;

use App\Models\ClientLoyaltyTransaction;
use App\Models\ClientLoyaltyRedemption;
use App\Models\ClientPayment;
use App\Models\Guards\Client;
use App\Models\LoyaltyReward;
use App\Models\Setting;
use App\Models\User;
use App\Services\LoyaltyPointsService;
use Illuminate\Database\Seeder;

class ClientPortalLoyaltySeeder extends Seeder
{
    public function run(): void
    {
        // Admin-configurable master switch — the client dashboard reads this.
        Setting::setValue('loyalty.enabled', true, 'loyalty');

        $client = Client::where('name', ClientPortalDemoSeeder::DEMO_CLIENT)->first();
        if (!$client) {
            return;
        }

        $admin = User::where('email', 'admin@coinsec.com')->first();
        if (!$admin) {
            return;
        }

        $this->awardEarnedPoints($client, $admin);
        $this->seedRedemptions($client, $admin);
    }

    /**
     * Earned points matching the billing seeder's paid history:
     * 7 paid months × 495,000 MWK = 3,465,000 → 34,650 pts (10 pts / 1,000 MWK),
     * plus a contract-longevity bonus and a referral bonus.
     */
    private function awardEarnedPoints(Client $client, User $admin): void
    {
        // 1. Payment points — reference the most recent paid ClientPayment row.
        $paidPayment = ClientPayment::where('client_id', $client->id)
            ->where('paid', true)
            ->orderByDesc('year')
            ->orderByDesc('month')
            ->first();

        $paidMonths = ClientPayment::where('client_id', $client->id)
            ->where('paid', true)
            ->count();

        $paidTotal = (float) ClientPayment::where('client_id', $client->id)
            ->where('paid', true)
            ->sum('amount_paid');

        if ($paidMonths > 0 && $paidTotal > 0) {
            // 10 points per MWK 1,000 paid; $paidTotal is the full paid total.
            $paymentPoints = (int) round(($paidTotal / 1000) * 10);
            $reason = "Loyalty points for {$paidMonths} paid monthly invoices totaling MWK " . number_format($paidTotal, 2);

            if ($paidPayment && ! ClientLoyaltyTransaction::query()
                ->where('client_id', $client->id)
                ->where('related_type', 'ClientPayment')
                ->where('related_id', $paidPayment->id)
                ->exists()) {
                LoyaltyPointsService::awardPoints(
                    $client,
                    $paymentPoints,
                    $reason,
                    'earned',
                    $paidPayment->id,
                    'ClientPayment',
                    $admin,
                    ['amount_paid' => $paidTotal, 'paid_months' => $paidMonths]
                );
            }
        }

        // 2. Contract longevity bonus (10-month contract).
        $this->awardBonusOnce(
            $client,
            $admin,
            'Contract longevity bonus — 1 year of continuous service',
            ['contract_years' => 1],
        );

        // 3. Referral bonus.
        $this->awardBonusOnce(
            $client,
            $admin,
            'Referral bonus — successful introduction of Capital Office Park',
            ['referred_client' => ClientPortalDemoSeeder::DEMO_CLIENT_SECONDARY],
            500,
        );
    }

    private function awardBonusOnce(Client $client, User $admin, string $reason, array $metadata, int $points = 100): void
    {
        $exists = ClientLoyaltyTransaction::query()
            ->where('client_id', $client->id)
            ->where('type', 'bonus')
            ->where('reason', $reason)
            ->exists();

        if (! $exists) {
            LoyaltyPointsService::awardPoints($client, $points, $reason, 'bonus', causable: $admin, metadata: $metadata);
        }
    }

    /**
     * Two completed redemptions (history) + one pending request (approval flow).
     */
    private function seedRedemptions(Client $client, User $admin): void
    {
        // Completed: MWK 10,000 Service Credit (1,000 pts).
        $tenKCredit = LoyaltyReward::where('name', 'MWK 10,000 Service Credit')->first();
        if ($tenKCredit && ! ClientLoyaltyRedemption::query()
            ->where('client_id', $client->id)
            ->where('loyalty_reward_id', $tenKCredit->id)
            ->exists()) {
            $redemption = LoyaltyPointsService::redeemReward($client, $tenKCredit->id, $admin->id);
            if ($redemption) {
                $redemption->forceFill(['created_at' => now()->subDays(21)])->save();
            }
        }

        // Completed: 15% Discount on Next Service (750 pts).
        $discount = LoyaltyReward::where('name', '15% Discount on Next Service')->first();
        if ($discount && ! ClientLoyaltyRedemption::query()
            ->where('client_id', $client->id)
            ->where('loyalty_reward_id', $discount->id)
            ->exists()) {
            $redemption = LoyaltyPointsService::redeemReward($client, $discount->id, $admin->id);
            if ($redemption) {
                $redemption->forceFill(['created_at' => now()->subDays(10)])->save();
            }
        }

        // Pending approval: Free Guard Training Program (1,500 pts).
        $training = LoyaltyReward::where('name', 'Free Guard Training Program')->first();
        if ($training && ! ClientLoyaltyRedemption::query()
            ->where('client_id', $client->id)
            ->where('loyalty_reward_id', $training->id)
            ->exists()) {
            $redemption = LoyaltyPointsService::redeemReward($client, $training->id);
            if ($redemption) {
                $redemption->update([
                    'metadata' => [
                        'client_notes' => 'Requesting training for two of our new site guards at the Main Mall.',
                    ],
                ]);
                $redemption->forceFill(['created_at' => now()->subDays(2)])->save();
            }
        }
    }
}
