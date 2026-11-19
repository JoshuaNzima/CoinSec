<?php

namespace App\Services\Client;

use App\Models\ClientContract;
use App\Models\Guards\Client;
use App\Services\ContractPdfService;
use Illuminate\Support\Facades\Log;

/**
 * Guarantees that every client owns a portal contract record.
 *
 * The e-sign instrument (`ClientContract`) shipped long after the first
 * clients were onboarded. Nothing in the application ever created a row for
 * them, so an existing client opening the portal saw "No contract yet" and
 * the dashboard ribbon had nothing to show. This service is the single place
 * that decides what a client's default agreement is: the client observer, the
 * backfill migration and any controller that needs a guaranteed contract all
 * call it instead of constructing a row by hand, so the default cannot drift
 * between them.
 */
class ClientContractProvisioner
{
    /** Title carried by a contract the system provisions for a client. */
    public const DEFAULT_TITLE = 'Security Services Agreement';

    /**
     * Status a provisioned contract starts in. `sent` means it has been issued
     * to the client and is awaiting their signature — the state the portal's
     * review-and-sign flow is built around.
     */
    public const DEFAULT_STATUS = 'sent';

    /**
     * Return the client's current contract, creating the default agreement
     * when they have none. Idempotent: a client that already holds a contract
     * is never given a second one.
     */
    public function ensureForClient(Client $client): ClientContract
    {
        return $this->currentForClient($client) ?? $this->provision($client);
    }

    /**
     * The client's most recent contract, or null when they have none.
     *
     * Ordered the way the portal reads it (`DashboardController` and
     * `ContractController` both take the latest row) so "current" means the
     * same thing everywhere.
     */
    public function currentForClient(Client $client): ?ClientContract
    {
        return ClientContract::where('client_id', $client->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->first();
    }

    /**
     * Create the standard agreement for a client.
     *
     * The file path points at the shared, curated CoinSec agreement rather
     * than an uploaded PDF, so `ContractTextService` renders the personalised
     * copy inline and `ContractPdfService` can produce a signed PDF once the
     * client signs. No per-client file is written here.
     */
    public function provision(Client $client): ClientContract
    {
        return ClientContract::create([
            'client_id' => $client->id,
            'title' => self::DEFAULT_TITLE,
            'contract_file_path' => ContractPdfService::DEFAULT_CONTRACT_PATH,
            'status' => self::DEFAULT_STATUS,
            'sent_at' => now(),
            'notes' => 'Standard agreement issued automatically so that every client has a contract on file.',
        ]);
    }

    /**
     * Provision the standard agreement for every client that does not already
     * have one — the backfill for clients that predate the feature.
     *
     * Idempotent and safe to re-run: it only ever looks at clients with no
     * `client_contracts` rows. Soft-deleted clients are excluded by the
     * relation, so a deleted client is not given a contract.
     *
     * @param  callable(int):void|null  $progress  receives the running count
     * @return int  the number of contracts created
     */
    public function ensureForAllClients(?callable $progress = null): int
    {
        $created = 0;

        Client::query()
            ->whereDoesntHave('clientContracts')
            ->orderBy('id')
            ->chunkById(100, function ($clients) use (&$created, $progress): void {
                foreach ($clients as $client) {
                    try {
                        $this->provision($client);
                        $created++;
                    } catch (\Throwable $e) {
                        // One bad client must not stop the backfill.
                        Log::warning('ClientContractProvisioner: could not provision a contract', [
                            'client' => $client->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }

                if ($progress !== null) {
                    $progress($created);
                }
            });

        return $created;
    }
}
