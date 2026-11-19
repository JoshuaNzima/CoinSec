<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * The single-scan detail the side drawer renders.
 *
 * The key set and nesting reproduce
 * `ControlRoomDashboardController::getQrScanDetail()` exactly, so the drawer
 * and the dashboard's own `QrScanDetailModal` read the same shape and the
 * modal keeps working untouched. `scan_origin` is the only addition, and it is
 * additive: nothing that reads the existing keys is affected.
 *
 * Values prefer the grouping relations and fall back to the JSON payload, so a
 * row from before the columns existed renders identically to a new one.
 */
class ScanTagDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $scan = $this->checkpointScan;
        $checkpoint = $this->checkpoint ?? $scan?->checkpoint;
        $site = $this->clientSite ?? $checkpoint?->clientSite;
        $client = $this->client ?? $site?->client;
        $scanner = $this->scanner ?? $scan?->supervisor;

        return [
            'success' => true,
            'id' => $this->id,
            'checkpoint_scan_id' => $this->checkpoint_scan_id,
            'scanned_at' => $this->display_scanned_at?->toIso8601String(),
            'guard' => [
                'name' => $this->payload('guard_name')
                    ?? $this->payload('supervisor_name')
                    ?? $scanner?->name
                    ?? 'Unknown',
                'phone' => $scanner?->phone ?? null,
                'position' => $scanner?->position ?? 'Guard',
            ],
            'checkpoint' => [
                'id' => $checkpoint?->id,
                'name' => $checkpoint?->name ?? $this->payload('checkpoint_name') ?? 'Unknown',
                'code' => $checkpoint?->code ?? $this->payload('checkpoint_code'),
                'type' => $checkpoint?->type ?? 'qr',
                'scan_radius_meters' => $checkpoint?->scan_radius_meters ?? 50,
            ],
            'site' => [
                'id' => $site?->id,
                'name' => $this->display_site_name ?? 'Unknown',
                'address' => $site?->address ?? null,
            ],
            'client' => [
                'id' => $client?->id,
                'name' => $this->display_client_name ?? 'Unknown',
            ],
            'scan_type' => $this->payload('scan_type') ?? 'check_in',
            'scan_origin' => $this->scan_origin
                ?? $this->payload('scan_origin')
                ?? \App\Models\ScanTag::ORIGIN_CHECKPOINT,
            'location' => [
                'latitude' => $this->coordinate('latitude', $scan?->latitude),
                'longitude' => $this->coordinate('longitude', $scan?->longitude),
                'verified' => (bool) $this->location_verified
                    || (bool) $this->payload('location_verified')
                    || (bool) $scan?->location_verified,
                'quality' => $this->display_location_quality ?? 'unknown',
            ],
            'device_info' => $scan?->device_info ?? null,
            'notes' => $scan?->notes ?? $this->payload('notes'),
            'tags' => $this->tags ?? [],
        ];
    }

    /**
     * Column, then payload, then the scan row - the last of which is the only
     * source a legacy row has for a coordinate the payload omitted.
     */
    private function coordinate(string $column, mixed $fallback): ?float
    {
        $value = $this->{$column} ?? $this->payload($column) ?? $fallback;

        return $value === null || $value === '' ? null : (float) $value;
    }
}
