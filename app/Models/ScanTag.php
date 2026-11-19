<?php

namespace App\Models;

use App\Models\Guards\Checkpoint;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One tag per checkpoint scan, written by TagScanJob.
 *
 * `tags` is the broadcast payload and stays authoritative for anything the
 * frontend renders verbatim. The columns beside it exist so the control room
 * can group, filter and scope by site without a JSON scan - see
 * `ScanTagQueryService`.
 *
 * Rows written before the columns existed carry only the payload, so the
 * `display_*` accessors read column first, payload second, relation last. That
 * keeps an old row and a new row rendering identically.
 */
class ScanTag extends Model
{
    use HasFactory;

    /** A scan taken from a site QR code (SiteScanController). */
    public const ORIGIN_SITE = 'site';

    /** A scan taken from a patrol checkpoint QR code. */
    public const ORIGIN_CHECKPOINT = 'checkpoint';

    public const ORIGINS = [self::ORIGIN_SITE, self::ORIGIN_CHECKPOINT];

    public const QUALITIES = ['high', 'medium', 'low'];

    protected $fillable = [
        'checkpoint_scan_id',
        'tags',
        'client_site_id',
        'client_id',
        'zone_id',
        'checkpoint_id',
        'scanned_by',
        'scanned_at',
        'scan_origin',
        'site_name',
        'client_name',
        'location_quality',
        'location_verified',
        'latitude',
        'longitude',
    ];

    protected $casts = [
        'tags' => 'array',
        'scanned_at' => 'datetime',
        'location_verified' => 'boolean',
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relations
    |--------------------------------------------------------------------------
    */

    public function checkpointScan(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Guards\CheckpointScan::class, 'checkpoint_scan_id');
    }

    public function clientSite(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class, 'client_site_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id');
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(Zone::class, 'zone_id');
    }

    public function checkpoint(): BelongsTo
    {
        return $this->belongsTo(Checkpoint::class, 'checkpoint_id');
    }

    /** The user who took the scan - `scanned_by`, not the JSON `supervisor_id`. */
    public function scanner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'scanned_by');
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes - the filter surface ScanTagQueryService is built on
    |--------------------------------------------------------------------------
    */

    public function scopeForSite(Builder $query, int $siteId): Builder
    {
        return $query->where('client_site_id', $siteId);
    }

    public function scopeForClient(Builder $query, int $clientId): Builder
    {
        return $query->where('client_id', $clientId);
    }

    public function scopeForZone(Builder $query, int $zoneId): Builder
    {
        return $query->where('zone_id', $zoneId);
    }

    public function scopeForScanner(Builder $query, int $userId): Builder
    {
        return $query->where('scanned_by', $userId);
    }

    public function scopeForOrigin(Builder $query, string $origin): Builder
    {
        return $query->where('scan_origin', $origin);
    }

    public function scopeLocationQuality(Builder $query, string $quality): Builder
    {
        return $query->where('location_quality', $quality);
    }

    /**
     * The event window. Filters on `scanned_at` (indexed) rather than
     * `created_at`, so a row tagged late still falls in the period it happened.
     */
    public function scopeInPeriod(Builder $query, mixed $from, mixed $to): Builder
    {
        if ($from) {
            $query->where('scanned_at', '>=', $from);
        }

        if ($to) {
            $query->where('scanned_at', '<=', $to);
        }

        return $query;
    }

    /*
    |--------------------------------------------------------------------------
    | Legacy fallbacks
    |--------------------------------------------------------------------------
    */

    /**
     * Column, then payload, then the live site - so a row from before the
     * columns existed reads the same as one written today.
     */
    public function getDisplaySiteNameAttribute(): ?string
    {
        return $this->site_name
            ?? $this->payload('site_name')
            ?? $this->clientSite?->name;
    }

    public function getDisplayClientNameAttribute(): ?string
    {
        return $this->client_name
            ?? $this->payload('client_name')
            ?? $this->client?->name
            ?? $this->clientSite?->client?->name;
    }

    public function getDisplayLocationQualityAttribute(): ?string
    {
        return $this->location_quality
            ?? $this->payload('location_quality')
            ?? $this->deriveLocationQuality();
    }

    public function getDisplayScannedAtAttribute(): ?\Illuminate\Support\Carbon
    {
        if ($this->scanned_at) {
            return $this->scanned_at;
        }

        $payloadValue = $this->payload('scanned_at');

        if (!is_string($payloadValue) || $payloadValue === '') {
            return $this->created_at;
        }

        try {
            return \Illuminate\Support\Carbon::parse($payloadValue);
        } catch (\Throwable) {
            return $this->created_at;
        }
    }

    /**
     * Mirrors the three-way rule ScanTagger applies when it tags a scan.
     */
    private function deriveLocationQuality(): string
    {
        if ($this->location_verified) {
            return 'high';
        }

        if ($this->latitude && $this->longitude) {
            return 'medium';
        }

        $payloadLatitude = $this->payload('latitude');
        $payloadLongitude = $this->payload('longitude');

        if (!empty($this->payload('location_verified'))) {
            return 'high';
        }

        return $payloadLatitude && $payloadLongitude ? 'medium' : 'low';
    }

    /**
     * Read one key from the JSON payload without assuming it is an array.
     *
     * Public because the API resources fall back to the payload for the same
     * values the `display_*` accessors cover, plus the ones they do not
     * (checkpoint name, geohash).
     */
    public function payload(string $key): mixed
    {
        $tags = $this->tags;

        return is_array($tags) ? ($tags[$key] ?? null) : null;
    }
}
