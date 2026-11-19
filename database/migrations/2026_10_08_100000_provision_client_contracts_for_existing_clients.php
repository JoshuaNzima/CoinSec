<?php

use App\Services\Client\ClientContractProvisioner;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Log;

/**
 * Give every client that predates the e-sign feature its standard agreement.
 *
 * `client_contracts` shipped long after the first clients were onboarded and,
 * until now, nothing in the application ever created a row: the portal's
 * review-and-sign prompt, the dashboard ribbon and the read-only archive were
 * all correct but starved. See
 * docs/docs/contract-vs-client-contract-decision.md, section 5.
 *
 * The `Client::created` hook registered alongside this migration keeps *new*
 * clients covered; this backfill closes the gap for the clients that already
 * exist. Both call `ClientContractProvisioner` rather than constructing a row
 * by hand, so the default agreement cannot drift between them.
 *
 * Idempotent and safe to re-run: `ensureForAllClients()` only looks at clients
 * with no `client_contracts` rows, so a second run is a no-op and an
 * interrupted run resumes where it stopped.
 */
return new class extends Migration
{
    public function up(): void
    {
        $created = app(ClientContractProvisioner::class)->ensureForAllClients(
            function (int $count): void {
                // The provisioner chunks at 100; report the running total so a
                // long backfill is visibly progressing rather than hung.
                $this->report(sprintf('client_contracts backfill: %d provisioned so far.', $count));
            }
        );

        $this->report(sprintf('client_contracts backfill: complete, %d contract(s) created.', $created));
    }

    /**
     * Deliberately empty.
     *
     * These are ordinary agreements: a client may already have reviewed or
     * signed one between the migration running and a rollback. Dropping them
     * would delete an instrument someone has acted on, so the backfill is not
     * reversed. (The pre-existing seed contracts are untouched either way.)
     */
    public function down(): void
    {
        //
    }

    /**
     * Report to the migration output when there is one, and to the log always.
     */
    private function report(string $message): void
    {
        Log::info($message);

        if (app()->runningInConsole() && !app()->runningUnitTests() && defined('STDOUT')) {
            fwrite(STDOUT, $message . PHP_EOL);
        }
    }
};
