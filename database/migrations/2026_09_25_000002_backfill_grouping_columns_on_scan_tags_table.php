<?php

use App\Models\Guards\ClientSite;
use App\Models\ScanTag;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Log;

/**
 * QR Scan Tags: site grouping + scan history - Phase 1.2.
 *
 * Backfills the grouping columns Migration A added, from the relationships
 * first and the `tags` JSON payload second (a deleted checkpoint or site
 * leaves only the payload to read).
 *
 * `scan_origin` is derived from `checkpoint_scans.notes`: SiteScanController
 * writes `Site QR scan via {role}`. There is no `tags['scan_type']` to read -
 * ScanTagger has never written one - so the notes marker is the primary
 * signal and the auto-created "Main Entrance" checkpoint is the secondary one.
 * The notes marker wins when the two disagree.
 *
 * Idempotent: only rows with a NULL `client_site_id` or `scanned_at` are
 * examined, and a row is written only when a value actually changes, so a
 * second run is a no-op. A killed run is resumed by re-running it.
 */
return new class extends Migration
{
    /** Rows per batch. Read in pages, never hydrated all at once. */
    private const CHUNK = 500;

    /** The marker SiteScanController writes into `checkpoint_scans.notes`. */
    private const SITE_QR_MARKER = 'Site QR scan';

    /** The checkpoint SiteScanController auto-creates for a site scan. */
    private const MAIN_ENTRANCE = 'Main Entrance';

    /** The description that same controller gives the auto-created checkpoint. */
    private const SITE_SCAN_DESCRIPTION = 'Default checkpoint for site scans';

    /** @var array<int, int|null> Cache of site id => resolved client id. */
    private array $siteClientCache = [];

    /** @var array<int, bool> Site ids already proven to exist (incl. trashed). */
    private array $siteExistsCache = [];

    public function up(): void
    {
        $examined = 0;
        $filled = 0;
        $strandedWithoutSite = 0;
        $unreadable = 0;

        ScanTag::query()
            ->where(function ($query) {
                $query->whereNull('client_site_id')->orWhereNull('scanned_at');
            })
            ->with([
                'checkpointScan.checkpoint.clientSite.client',
                'checkpointScan.checkpoint.clientSite.zone',
                'checkpointScan.supervisor',
            ])
            ->chunkById(self::CHUNK, function ($tags) use (&$examined, &$filled, &$strandedWithoutSite, &$unreadable) {
                foreach ($tags as $tag) {
                    $examined++;

                    $updates = $this->resolveColumns($tag);

                    if ($updates === []) {
                        $unreadable++;
                        continue;
                    }

                    $tag->forceFill($updates);

                    if ($tag->isDirty()) {
                        $tag->save();
                        $filled++;
                    }

                    if (empty($updates['client_site_id'])) {
                        $strandedWithoutSite++;
                    }
                }
            });

        $this->report(sprintf(
            'scan_tags backfill: examined %d, filled %d, stranded without a site %d, unreadable %d.',
            $examined,
            $filled,
            $strandedWithoutSite,
            $unreadable
        ));
    }

    public function down(): void
    {
        // Migration A owns the schema; this only clears what it wrote.
        ScanTag::query()->update([
            'client_site_id' => null,
            'client_id' => null,
            'zone_id' => null,
            'checkpoint_id' => null,
            'scanned_by' => null,
            'scanned_at' => null,
            'scan_origin' => null,
            'site_name' => null,
            'client_name' => null,
            'location_quality' => null,
            'location_verified' => false,
            'latitude' => null,
            'longitude' => null,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Column resolution
    |--------------------------------------------------------------------------
    */

    /**
     * The column values a single tag row can supply, preferring the live
     * relationships and falling back to the JSON payload.
     *
     * An empty array means the row carries no signal at all - neither a scan
     * record nor a payload - and is reported rather than silently skipped.
     *
     * @return array<string, mixed>
     */
    private function resolveColumns(ScanTag $tag): array
    {
        $scan = $tag->checkpointScan;
        $checkpoint = $scan?->checkpoint;
        $site = $checkpoint?->clientSite;
        $tags = is_array($tag->tags) ? $tag->tags : [];

        if ($scan === null && $tags === []) {
            return [];
        }

        $siteId = $this->resolveSiteId($site?->id, $tags);

        $latitude = $scan?->latitude ?? ($tags['latitude'] ?? null);
        $longitude = $scan?->longitude ?? ($tags['longitude'] ?? null);
        $verified = $scan ? (bool) $scan->location_verified : (bool) ($tags['location_verified'] ?? false);

        return [
            'client_site_id' => $siteId,
            'client_id' => $this->resolveClientId($site, $siteId),
            'zone_id' => $this->resolveZoneId($site, $tags),
            // Snapshots: a renamed or deleted site still reads correctly.
            'site_name' => $site?->name ?? $this->stringOrNull($tags, 'site_name'),
            'client_name' => $site?->client?->name ?? $this->stringOrNull($tags, 'client_name'),
            'scan_origin' => $this->resolveOrigin($scan?->notes, $checkpoint?->name, $checkpoint?->description),
            // These come from the scan row itself. When the scan is gone the
            // FK cascade has already taken the tag, so a missing scan means
            // the payload is all there is left to read.
            'checkpoint_id' => $scan?->checkpoint_id,
            'scanned_by' => $scan?->supervisor_id,
            'scanned_at' => ($scan?->scanned_at ?? $this->parseDate($tags))?->toDateTimeString(),
            'latitude' => $latitude,
            'longitude' => $longitude,
            'location_verified' => $verified,
            // The payload value is copied rather than recomputed, so old rows
            // keep whatever ScanTagger decided at the time.
            'location_quality' => $this->stringOrNull($tags, 'location_quality')
                ?? $this->deriveQuality($verified, $latitude, $longitude),
        ];
    }

    /**
     * @param  array<string, mixed>  $tags
     */
    private function resolveSiteId(?int $relationSiteId, array $tags): ?int
    {
        if ($relationSiteId) {
            return $relationSiteId;
        }

        $payloadSiteId = isset($tags['site_id']) ? (int) $tags['site_id'] : 0;

        if ($payloadSiteId <= 0) {
            return null;
        }

        // The payload is only a fallback, and only when the site row still
        // exists: a hard-deleted site must not break the foreign key.
        return $this->siteExists($payloadSiteId) ? $payloadSiteId : null;
    }

    private function resolveClientId(?ClientSite $site, ?int $siteId): ?int
    {
        if ($site?->client_id) {
            return $site->client_id;
        }

        if (!$siteId) {
            return null;
        }

        if (array_key_exists($siteId, $this->siteClientCache)) {
            return $this->siteClientCache[$siteId];
        }

        $clientId = ClientSite::withTrashed()->whereKey($siteId)->value('client_id');

        return $this->siteClientCache[$siteId] = $clientId !== null ? (int) $clientId : null;
    }

    /**
     * @param  array<string, mixed>  $tags
     */
    private function resolveZoneId(?ClientSite $site, array $tags): ?int
    {
        if ($site?->zone_id) {
            return $site->zone_id;
        }

        return isset($tags['zone_id']) && $tags['zone_id'] ? (int) $tags['zone_id'] : null;
    }

    /**
     * `site` when the scan came from a site QR code, `checkpoint` otherwise.
     */
    private function resolveOrigin(?string $notes, ?string $checkpointName, ?string $checkpointDescription): string
    {
        if ($notes !== null && str_contains($notes, self::SITE_QR_MARKER)) {
            return 'site';
        }

        // Secondary signal, for rows whose notes do not carry the marker: the
        // checkpoint SiteScanController auto-creates for every site scan.
        if ($checkpointName === self::MAIN_ENTRANCE || $checkpointDescription === self::SITE_SCAN_DESCRIPTION) {
            return 'site';
        }

        return 'checkpoint';
    }

    private function deriveQuality(bool $verified, mixed $latitude, mixed $longitude): string
    {
        if ($verified) {
            return 'high';
        }

        if ($latitude && $longitude) {
            return 'medium';
        }

        return 'low';
    }

    private function siteExists(int $siteId): bool
    {
        return $this->siteExistsCache[$siteId] ??= ClientSite::withTrashed()->whereKey($siteId)->exists();
    }

    /**
     * @param  array<string, mixed>  $tags
     */
    private function stringOrNull(array $tags, string $key): ?string
    {
        $value = $tags[$key] ?? null;

        return is_string($value) && $value !== '' ? $value : null;
    }

    /**
     * @param  array<string, mixed>  $tags
     */
    private function parseDate(array $tags): ?Carbon
    {
        $value = $tags['scanned_at'] ?? null;

        if (!is_string($value) || $value === '') {
            return null;
        }

        try {
            return Carbon::parse($value);
        } catch (\Throwable) {
            return null;
        }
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
