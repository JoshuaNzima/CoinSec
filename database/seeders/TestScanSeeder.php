<?php

namespace Database\Seeders;

use App\Models\Guards\Checkpoint;
use App\Models\Guards\CheckpointScan;
use App\Models\Guards\ClientSite;
use App\Models\ScanTag;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class TestScanSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new RuntimeException('TestScanSeeder must not be run in production.');
        }

        $sites = ClientSite::query()
            ->where('status', 'active')
            ->whereHas('guards', fn ($query) => $query->where('guards.status', 'active'))
            ->with([
                'client:id,name',
                'zone:id,name',
                'guards' => fn ($query) => $query->where('guards.status', 'active')->orderBy('guards.employee_id'),
            ])
            ->orderBy('id')
            ->get();

        if ($sites->isEmpty()) {
            throw new RuntimeException('TestScanSeeder requires active sites with assigned guards. Run the demo organization seeders first.');
        }

        $supervisor = User::query()->where('email', 'supervisor-demo@example.com')->first()
            ?? User::query()->role('supervisor')->first()
            ?? User::query()->first();

        if (! $supervisor) {
            throw new RuntimeException('TestScanSeeder requires at least one user to record checkpoint scans.');
        }

        $checkpointsBySite = [];
        foreach ($sites as $site) {
            $baseLatitude = (float) ($site->latitude ?? -13.9626);
            $baseLongitude = (float) ($site->longitude ?? 33.7741);
            $checkpointsBySite[$site->id] = collect([
                ['name' => 'Main gate', 'latitude' => 0.0000, 'longitude' => 0.0000],
                ['name' => 'Perimeter patrol point', 'latitude' => 0.0002, 'longitude' => 0.0001],
                ['name' => 'Loading and service entrance', 'latitude' => -0.0002, 'longitude' => -0.0001],
            ])->map(function (array $point, int $index) use ($site, $baseLatitude, $baseLongitude): Checkpoint {
                return Checkpoint::updateOrCreate(
                    ['code' => sprintf('CP-%d-%d', $site->id, $index + 1)],
                    [
                        'client_site_id' => $site->id,
                        'name' => $point['name'],
                        'type' => 'qr',
                        'is_active' => true,
                        'latitude' => $baseLatitude + $point['latitude'],
                        'longitude' => $baseLongitude + $point['longitude'],
                    ],
                );
            });
        }

        $scanTypes = ['check_in', 'patrol', 'patrol', 'check_out'];
        $qualities = ['medium', 'high', 'high', 'low'];

        for ($index = 0; $index < 20; $index++) {
            $site = $sites[$index % $sites->count()];
            $guards = $site->guards;
            if ($guards->isEmpty()) {
                continue;
            }

            $guard = $guards[intdiv($index, $sites->count()) % $guards->count()];
            $checkpoint = $checkpointsBySite[$site->id][$index % 3];
            $scannedAt = today()
                ->subDays(intdiv($index, 4))
                ->setTime(6 + (($index % 4) * 2), 15, 0);
            $latitude = (float) $checkpoint->latitude;
            $longitude = (float) $checkpoint->longitude;
            $verified = $index % 5 !== 0;
            $scanType = $scanTypes[$index % count($scanTypes)];
            $quality = $qualities[$index % count($qualities)];

            $scan = CheckpointScan::updateOrCreate(
                [
                    'checkpoint_id' => $checkpoint->id,
                    'scanned_at' => $scannedAt,
                ],
                [
                    'supervisor_id' => $supervisor->id,
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                    'device_info' => 'Demo patrol handset',
                    'location_verified' => $verified,
                    'notes' => 'Fictional demo patrol scan for testing.',
                ],
            );

            ScanTag::updateOrCreate(
                ['checkpoint_scan_id' => $scan->id],
                [
                    'tags' => [
                        'guard_name' => $guard->name,
                        'supervisor_name' => $supervisor->name,
                        'site_name' => $site->name,
                        'checkpoint_name' => $checkpoint->name,
                        'client_name' => $site->client?->name,
                        'scan_type' => $scanType,
                        'location_verified' => $verified,
                        'location_quality' => $quality,
                        'scanned_at' => $scannedAt->toIso8601String(),
                    ],
                    'client_site_id' => $site->id,
                    'client_id' => $site->client_id,
                    'zone_id' => $site->zone_id,
                    'checkpoint_id' => $checkpoint->id,
                    'scanned_by' => $supervisor->id,
                    'scanned_at' => $scannedAt,
                    'scan_origin' => ScanTag::ORIGIN_CHECKPOINT,
                    'site_name' => $site->name,
                    'client_name' => $site->client?->name,
                    'location_quality' => $quality,
                    'location_verified' => $verified,
                    'latitude' => $latitude,
                    'longitude' => $longitude,
                ],
            );
        }

        $this->command?->info('Seeded 20 deterministic demo patrol scans across active sites.');
    }
}
