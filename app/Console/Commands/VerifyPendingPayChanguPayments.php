<?php

namespace App\Console\Commands;

use App\Jobs\VerifyPayChanguTransactionJob;
use App\Models\InvoicePayment;
use Illuminate\Console\Command;

class VerifyPendingPayChanguPayments extends Command
{
    protected $signature = 'paychangu:verify-pending';

    protected $description = 'Verify pending PayChangu payments that may have missed webhooks';

    public function handle(): int
    {
        if (! config('services.paychangu.background_verify', true)) {
            $this->info('PayChangu background verification is disabled.');

            return self::SUCCESS;
        }

        $pendingPayments = InvoicePayment::where('gateway_name', 'paychangu')
            ->where('gateway_status', 'pending')
            ->where('created_at', '>', now()->subDays(7))
            ->whereNotNull('gateway_reference')
            ->orderBy('id');
        $dispatched = 0;

        $pendingPayments->chunkById(100, function ($payments) use (&$dispatched): void {
            foreach ($payments as $payment) {
                VerifyPayChanguTransactionJob::dispatch(
                    $payment->gateway_reference,
                    $payment->invoice_id,
                );

                $dispatched++;
            }
        });

        if ($dispatched === 0) {
            $this->info('No pending PayChangu payments found.');

            return self::SUCCESS;
        }

        $this->info("Dispatched {$dispatched} PayChangu verification job(s).");

        return self::SUCCESS;
    }
}
