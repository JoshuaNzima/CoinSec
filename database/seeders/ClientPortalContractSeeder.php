<?php

namespace Database\Seeders;

use App\Models\ClientContract;
use App\Models\ControlRoomSetting;
use App\Models\Guards\Checkpoint;
use App\Models\Service;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClientPortalContractSeeder extends Seeder
{
    public function run(): void
    {
        $client = \App\Models\Guards\Client::where('name', ClientPortalDemoSeeder::DEMO_CLIENT)->first();
        if (!$client) {
            return;
        }

        $this->seedServices($client);
        $this->seedContract($client);
        $this->seedCheckpoints($client);
        $this->seedWelcomeMessage();
    }

    /**
     * Service catalogue + the demo client's subscriptions.
     *
     * The three assigned services total exactly 495,000.00 so the payment
     * summary and invoice amounts stay consistent with the client's
     * monthly_rate (getMonthlyDueAmount() prefers service rows when present).
     */
    private function seedServices(\App\Models\Guards\Client $client): void
    {
        $catalogue = [
            ['name' => 'Armed Response & Mobile Patrol', 'description' => 'Armed rapid-response team and scheduled mobile patrols around your premises.', 'monthly_price' => 195000.00],
            ['name' => 'Access Control (24/7)', 'description' => 'Round-the-clock manned access control at all entry and exit points.', 'monthly_price' => 180000.00],
            ['name' => 'CCTV Monitoring', 'description' => 'Remote CCTV surveillance with operator monitoring and incident playback.', 'monthly_price' => 120000.00],
            ['name' => 'K9 Unit Deployment', 'description' => 'Trained K9 units for high-risk areas, events and perimeter patrols.', 'monthly_price' => 250000.00],
            ['name' => 'Event Security', 'description' => 'Crowd management and venue security for events and gatherings.', 'monthly_price' => 300000.00],
            ['name' => 'Retail Security Guards', 'description' => 'Uniformed guards specialised for retail environments and customer-facing duties.', 'monthly_price' => 150000.00],
            ['name' => 'Estate & Residential Patrol', 'description' => 'Residential estate patrols with guard presence and rapid response.', 'monthly_price' => 120000.00],
            ['name' => 'Alarm Response', 'description' => 'Rapid response to triggered alarms with on-site verification.', 'monthly_price' => 90000.00],
        ];

        $subscriptions = [];

        foreach ($catalogue as $data) {
            $service = Service::updateOrCreate(
                ['name' => $data['name']],
                [
                    'description' => $data['description'],
                    'monthly_price' => $data['monthly_price'],
                    'active' => true,
                ]
            );

            // Subscribe the demo client to the first three services (total 495,000.00).
            if (in_array($data['name'], [
                'Armed Response & Mobile Patrol',
                'Access Control (24/7)',
                'CCTV Monitoring',
            ], true)) {
                $subscriptions[$service->id] = [
                    'custom_price' => $data['monthly_price'],
                    'quantity' => 1,
                ];
            }
        }

        if ($subscriptions !== []) {
            $client->services()->syncWithoutDetaching($subscriptions);
        }
    }

    /**
     * Contract data for the dashboard's "Your Contract" card.
     *
     * The demo client must end up with exactly ONE contract, and it must be
     * UNSIGNED (a pending "sent" row). The first-login review flow (tour →
     * ContractReviewModal → sign / remind-later / hard-copy) is exercised
     * against that contract, and the portal resolves its view/download against
     * the personalised preview PDF generated on demand.
     *
     * A historical *signed* row is deliberately NOT seeded: the seeder has no
     * signed PDF to attach to it, so ContractController::download()/view()
     * find no file and abort(404). Because both rows were created within the
     * same second, the dashboard's `orderByDesc('created_at')->first()` could
     * (and did) surface the signed row, making "View / download" 404.
     *
     * Re-seeding deletes every existing contract for the client (including any
     * signed history left over from an earlier run) before creating the single
     * unsigned contract, so the demo always starts from a clean, working state.
     */
    private function seedContract(\App\Models\Guards\Client $client): void
    {
        // Clear existing contracts (stale signed history and previous pending
        // rows) so exactly one unsigned contract remains after seeding.
        ClientContract::where('client_id', $client->id)->delete();

        ClientContract::create([
            'client_id' => $client->id,
            'title' => 'Security Services Agreement — Satellite City Mall',
            'contract_file_path' => 'contracts/coin-contract.pdf',
            'status' => 'sent',
            'sent_at' => now()->startOfDay()->addHours(8),
            'notes' => 'Pending digital signature via the client portal. Required once on first login after the onboarding tutorial.',
        ]);
    }

    /**
     * QR checkpoints for the demo client's active sites so the Sites page
     * shows a realistic checkpoint count (CheckpointSeeder runs before the
     * demo client exists, so it can't cover these sites).
     */
    private function seedCheckpoints(\App\Models\Guards\Client $client): void
    {
        $checkpoints = [
            'Satellite City Mall — Main Mall' => [
                ['name' => 'Main Entrance Gate', 'description' => 'Primary shopper entrance. Verify access and monitor foot traffic.', 'scan_radius_meters' => 60],
                ['name' => 'Loading Bay Checkpoint', 'description' => 'Vendor and delivery access point. Log all deliveries.', 'scan_radius_meters' => 40],
                ['name' => 'Service Corridor', 'description' => 'Internal service corridor for staff movement.', 'scan_radius_meters' => 50],
            ],
            'Satellite City Mall — Car Park' => [
                ['name' => 'Parking Lot A Gate', 'description' => 'Vehicle entry/exit gate. Validate parking permits.', 'scan_radius_meters' => 60],
                ['name' => 'Cash Collection Point', 'description' => 'Cash pickup waiting area. Two-man rule for pickups.', 'scan_radius_meters' => 30],
            ],
            'Satellite City Mall — Fuel Station' => [
                ['name' => 'Fuel Forecourt', 'description' => 'Fuel station forecourt patrol point.', 'scan_radius_meters' => 70],
                ['name' => 'Fuel Offload Bay', 'description' => 'Fuel offloading area. Fire watch during offloads.', 'scan_radius_meters' => 35],
            ],
        ];

        $sites = $client->sites()->where('status', 'active')->get()->keyBy('name');

        foreach ($checkpoints as $siteName => $items) {
            $site = $sites->get($siteName);
            if (!$site) {
                continue;
            }

            foreach ($items as $item) {
                Checkpoint::updateOrCreate(
                    ['client_site_id' => $site->id, 'name' => $item['name']],
                    [
                        'type' => 'qr',
                        'description' => $item['description'],
                        'is_active' => true,
                        'requires_photo' => false,
                        'scan_radius_meters' => $item['scan_radius_meters'],
                        'latitude' => $site->latitude,
                        'longitude' => $site->longitude,
                    ]
                );
            }
        }
    }

    /**
     * Admin-configurable welcome message shown on the client's first login.
     */
    private function seedWelcomeMessage(): void
    {
        $adminId = User::where('email', 'admin@coinsec.com')->value('id');
        if (!$adminId) {
            return;
        }

        ControlRoomSetting::updateOrCreate(
            ['user_id' => $adminId, 'key' => 'client_welcome_message'],
            [
                'value' => 'Welcome to your CoinSec client portal. Use this dashboard to monitor your sites, review security reports and manage your account — all in one place.',
            ]
        );
    }
}
