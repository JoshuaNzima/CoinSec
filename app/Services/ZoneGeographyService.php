<?php

namespace App\Services;

use App\Models\Guards\ClientSite;
use App\Models\Zone;

class ZoneGeographyService
{
    public function reassignSites(): void
    {
        ClientSite::query()
            ->where('status', 'active')
            ->orderBy('id')
            ->chunkById(100, function ($sites): void {
                foreach ($sites as $site) {
                    $this->assignSite($site);
                }
            });
    }

    public function assignSite(ClientSite $site): void
    {
        if ($site->latitude === null || $site->longitude === null) {
            $this->clearAutomaticAssignment($site);
            return;
        }

        $matchingZoneIds = Zone::query()
            ->where('status', 'active')
            ->whereNotNull('boundary')
            ->get(['id', 'boundary'])
            ->filter(fn (Zone $zone): bool => $this->containsPoint(
                $zone->boundary ?? [],
                (float) $site->latitude,
                (float) $site->longitude,
            ))
            ->pluck('id')
            ->all();

        if (count($matchingZoneIds) !== 1) {
            $this->clearAutomaticAssignment($site);
            return;
        }

        $zoneId = (int) $matchingZoneIds[0];
        if ((int) $site->zone_id !== $zoneId || !$site->zone_auto_assigned) {
            $site->update([
                'zone_id' => $zoneId,
                'zone_auto_assigned' => true,
            ]);
        }
    }

    /**
     * @param array<int, array{lat: float|int, lng: float|int}> $boundary
     */
    private function containsPoint(array $boundary, float $latitude, float $longitude): bool
    {
        if (count($boundary) < 3) {
            return false;
        }

        $inside = false;
        $previous = count($boundary) - 1;

        foreach ($boundary as $current => $point) {
            if (!isset($point['lat'], $point['lng'])) {
                return false;
            }

            $currentLatitude = (float) $point['lat'];
            $currentLongitude = (float) $point['lng'];
            $previousLatitude = (float) ($boundary[$previous]['lat'] ?? NAN);
            $previousLongitude = (float) ($boundary[$previous]['lng'] ?? NAN);

            if ($this->pointOnSegment(
                $longitude,
                $latitude,
                $currentLongitude,
                $currentLatitude,
                $previousLongitude,
                $previousLatitude,
            )) {
                return false;
            }

            $crossesLatitude = ($currentLatitude > $latitude) !== ($previousLatitude > $latitude);
            if ($crossesLatitude) {
                $crossingLongitude = ($previousLongitude - $currentLongitude)
                    * ($latitude - $currentLatitude)
                    / ($previousLatitude - $currentLatitude)
                    + $currentLongitude;
                if ($longitude < $crossingLongitude) {
                    $inside = !$inside;
                }
            }

            $previous = $current;
        }

        return $inside;
    }

    private function pointOnSegment(
        float $longitude,
        float $latitude,
        float $startLongitude,
        float $startLatitude,
        float $endLongitude,
        float $endLatitude,
    ): bool {
        $crossProduct = ($latitude - $startLatitude) * ($endLongitude - $startLongitude)
            - ($longitude - $startLongitude) * ($endLatitude - $startLatitude);
        if (abs($crossProduct) > 1.0e-9) {
            return false;
        }

        return $longitude >= min($startLongitude, $endLongitude) - 1.0e-9
            && $longitude <= max($startLongitude, $endLongitude) + 1.0e-9
            && $latitude >= min($startLatitude, $endLatitude) - 1.0e-9
            && $latitude <= max($startLatitude, $endLatitude) + 1.0e-9;
    }

    private function clearAutomaticAssignment(ClientSite $site): void
    {
        if ($site->zone_auto_assigned) {
            $site->update([
                'zone_id' => null,
                'zone_auto_assigned' => false,
            ]);
        }
    }
}
