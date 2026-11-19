<?php

namespace App\Http\Resources;

use App\Models\ScanTag;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * One scan row, in the shape the scan-tag views render.
 *
 * The keys are deliberately the ones the frontend groups and filters on - a
 * row never reaches into `tags.*` for those, so the raw payload stays on the
 * detail resource where it belongs.
 *
 * Values read column first and payload second: rows written before the
 * grouping columns existed carry only the payload.
 */
class ScanTagResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'client_site_id' => $this->client_site_id,
            'client_id' => $this->client_id,
            'zone_id' => $this->zone_id,
            'checkpoint_id' => $this->checkpoint_id,
            'scanned_by' => $this->scanned_by,
            'scanned_at' => $this->display_scanned_at?->toIso8601String(),
            'scan_origin' => $this->scan_origin
                ?? $this->payload('scan_origin')
                ?? ScanTag::ORIGIN_CHECKPOINT,
            'site_name' => $this->display_site_name,
            'client_name' => $this->display_client_name,
            'checkpoint_name' => $this->checkpoint?->name ?? $this->payload('checkpoint_name'),
            'scanner_name' => $this->scanner?->name ?? $this->payload('supervisor_name'),
            'location_quality' => $this->display_location_quality,
            'location_verified' => $this->isLocationVerified(),
            'latitude' => $this->coordinate('latitude'),
            'longitude' => $this->coordinate('longitude'),
            'geohash' => $this->payload('geohash'),
        ];
    }

    /**
     * The column wins when it is set; a legacy row's payload is the only
     * thing that can say "verified", so both are considered.
     */
    private function isLocationVerified(): bool
    {
        return (bool) $this->location_verified || (bool) $this->payload('location_verified');
    }

    /**
     * A decimal cast hydrates as a string on SQLite, so the API normalises to
     * a float and never emits a stringified coordinate.
     */
    private function coordinate(string $column): ?float
    {
        $value = $this->{$column} ?? $this->payload($column);

        return $value === null || $value === '' ? null : (float) $value;
    }
}
