<?php

namespace App\Console\Commands;

use App\Models\ClientContract;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class CheckContractExpiry extends Command
{
    protected $signature = 'contracts:check-expiry';
    protected $description = 'Check for expiring and expired client contracts. Send warnings and auto-renew contracts that are due for automatic renewal.';

    public function handle(): int
    {
        $this->info('Checking client contract expiry...');

        // ── Warning stage: contracts expiring within the next 7 days ─────
        $expiringSoon = ClientContract::expiringWithinDays(7)->get();

        foreach ($expiringSoon as $contract) {
            $daysLeft = $contract->daysRemaining();
            $renewNotice = $contract->shouldAutoRenew()
                ? ' (will auto-renew for another ' . $contract->getTermYears() . ' year term unless terminated)'
                : ' (auto-renewal disabled — renew manually)';
            Log::info("Contract #{$contract->id} for client #{$contract->client_id} expires in {$daysLeft} days{$renewNotice}.");
            $this->line(" - Warning: Contract #{$contract->id} expires in {$daysLeft} days{$renewNotice}.");
        }

        // ── Renewal stage: signed contracts past expiry with auto_renew ──
        // The original agreement states the contract renews automatically
        // unless terminated with at least thirty (30) days' written notice.
        $renewalDue = ClientContract::autoRenewalDue()->get();

        $renewed = 0;
        foreach ($renewalDue as $contract) {
            try {
                $renewal = $contract->renew();

                // Keep the expired source as history; it must not be picked
                // up again on the next run.
                $contract->update(['status' => 'expired']);

                Log::info("Contract #{$contract->id} auto-renewed into contract #{$renewal->id} for client #{$contract->client_id}.");
                $this->line(" - Auto-renewed: Contract #{$contract->id} → #{$renewal->id} (new term until {$renewal->expires_at?->toDateString()}).");
                $renewed++;
            } catch (\Throwable $e) {
                Log::error("Auto-renewal failed for contract #{$contract->id}: {$e->getMessage()}");
                $this->error(" - Auto-renewal failed for contract #{$contract->id}: {$e->getMessage()}");
            }
        }

        // ── Expiry stage: signed contracts past expiry with auto_renew OFF ──
        // These are simply marked expired — an admin must create a new
        // contract / renewal manually.
        $expired = ClientContract::where('status', 'signed')
            ->where('auto_renew', false)
            ->whereNotNull('expires_at')
            ->where('expires_at', '<=', now())
            ->get();

        foreach ($expired as $contract) {
            $contract->update(['status' => 'expired']);
            Log::info("Contract #{$contract->id} for client #{$contract->client_id} marked expired (auto-renewal disabled).");
            $this->line(" - Expired: Contract #{$contract->id} marked expired (auto-renewal disabled).");
        }

        $total = $expiringSoon->count() + $renewed + $expired->count();
        $this->info("Done. {$expiringSoon->count()} expiring soon, {$renewed} auto-renewed, {$expired->count()} marked expired.");

        return self::SUCCESS;
    }
}
