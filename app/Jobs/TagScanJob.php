<?php

namespace App\Jobs;

use App\Models\Guards\CheckpointScan;
use App\Models\ScanTag;
use App\Services\ScanTagger;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class TagScanJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $scanId;

    // Attempts and backoff
    public $tries = 3;
    public $backoff = [60, 120];

    /**
     * Create a new job instance.
     */
    public function __construct(int $scanId)
    {
        $this->scanId = $scanId;
        // Use the default queue connection (database) instead of hardcoding redis
        // This ensures the job runs even without Redis configured
    }

    /**
     * Execute the job.
     */
    public function handle(ScanTagger $tagger): void
    {
        // The site's zone comes along so the grouping columns below can be
        // written without a further query.
        $scan = CheckpointScan::with(['checkpoint.clientSite.client', 'checkpoint.clientSite.zone', 'supervisor'])
            ->find($this->scanId);

        if (!$scan) {
            Log::warning('TagScanJob: checkpoint scan not found: ' . $this->scanId);
            return;
        }

        try {
            $tags = $tagger->tag($scan);

            // One write path: the payload the broadcast ships and the columns
            // the control room groups by are written together, so they cannot
            // drift apart.
            $scanTag = ScanTag::create(array_merge(
                [
                    'checkpoint_scan_id' => $scan->id,
                    'tags' => $tags,
                ],
                $this->groupingColumns($scan, $tags)
            ));

            // Broadcast the saved ScanTag instance
            // Broadcasting should never break HTTP flows/tests.
            try {
                event(new \App\Events\ScanTagged($scanTag));
            } catch (\Throwable $broadcastError) {
                Log::warning('TagScanJob: broadcast failed (non-fatal)', [
                    'scan_id' => $scan->id,
                    'scan_tag_id' => $scanTag->id ?? null,
                    'error' => $broadcastError->getMessage(),
                    'testing' => app()->environment('testing'),
                ]);

                // In production, you may want to still surface this.
                // For this app's QR workflow, we treat broadcasting as best-effort.
                if (!app()->environment('testing')) {
                    // Keep non-fatal behavior across environments to avoid 500s.
                }
            }

            // Log success
            Log::info('Scan tagged', ['scan_id' => $scan->id, 'scan_tag_id' => $scanTag->id]);
        } catch (\Throwable $e) {
            Log::error('TagScanJob failed: ' . $e->getMessage(), ['scan_id' => $scan->id]);
            throw $e; // allow retry
        }
    }

    /**
     * The denormalised columns the control room groups, filters and scopes by.
     *
     * Everything is read off the relations `handle()` already eager-loaded, so
     * this adds no queries; the payload is only consulted for values the
     * relations no longer carry (a deleted site, for instance).
     *
     * @param  array<string, mixed>  $tags
     * @return array<string, mixed>
     */
    private function groupingColumns(CheckpointScan $scan, array $tags): array
    {
        $site = $scan->checkpoint?->clientSite;

        return [
            'client_site_id' => $site?->id,
            'client_id' => $site?->client_id,
            'zone_id' => $site?->zone_id ?? ($tags['zone_id'] ?? null),
            'checkpoint_id' => $scan->checkpoint_id,
            'scanned_by' => $scan->supervisor_id,
            'scanned_at' => $scan->scanned_at,
            'scan_origin' => $tags['scan_origin'] ?? ScanTag::ORIGIN_CHECKPOINT,
            // Snapshots, so a renamed or deleted site still reads correctly.
            'site_name' => $site?->name ?? ($tags['site_name'] ?? null),
            'client_name' => $site?->client?->name ?? ($tags['client_name'] ?? null),
            'location_quality' => $tags['location_quality'] ?? null,
            'location_verified' => (bool) $scan->location_verified,
            'latitude' => $scan->latitude,
            'longitude' => $scan->longitude,
        ];
    }
}
