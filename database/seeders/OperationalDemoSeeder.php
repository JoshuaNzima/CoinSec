<?php

namespace Database\Seeders;

use App\Models\Camera;
use App\Models\CameraAlert;
use App\Models\Equipment;
use App\Models\Guards\ClientSite;
use App\Models\Ticket;
use App\Models\TicketComment;
use App\Models\User;
use App\Models\Visitor;
use Illuminate\Database\Seeder;
use RuntimeException;

class OperationalDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new RuntimeException('OperationalDemoSeeder must not be run in production.');
        }

        $operationsUser = User::query()->where('email', 'operations-demo@example.com')->firstOrFail();
        $supervisor = User::query()->where('email', 'supervisor-demo@example.com')->firstOrFail();
        $sites = ClientSite::query()
            ->whereIn('name', [
                FinanceDemoSeeder::DEMO_CLIENTS[0]['sites'][0]['name'],
                FinanceDemoSeeder::DEMO_CLIENTS[0]['sites'][1]['name'],
                FinanceDemoSeeder::DEMO_CLIENTS[1]['sites'][0]['name'],
            ])
            ->with('client:id,name')
            ->orderBy('id')
            ->get()
            ->keyBy('name');

        if ($sites->count() !== 3) {
            throw new RuntimeException('OperationalDemoSeeder requires the Finance demo client sites.');
        }

        $mainHospital = $sites->get(FinanceDemoSeeder::DEMO_CLIENTS[0]['sites'][0]['name']);
        $diagnosticCentre = $sites->get(FinanceDemoSeeder::DEMO_CLIENTS[0]['sites'][1]['name']);
        $logisticsDepot = $sites->get(FinanceDemoSeeder::DEMO_CLIENTS[1]['sites'][0]['name']);

        $mainGateCamera = Camera::updateOrCreate(
            ['client_site_id' => $mainHospital->id, 'name' => 'Main entrance camera'],
            [
                'source_type' => 'standalone',
                'stream_url' => 'rtsp://192.0.2.10:554/live',
                'type' => 'fixed',
                'location' => 'Main entrance',
                'status' => 'offline',
                'last_online' => now()->subMinutes(24),
                'recording_enabled' => true,
                'retention_days' => 30,
                'model' => 'Demo IP camera',
                'description' => 'Fictional camera record for testing the monitoring workflow.',
                'connection_status' => 'offline',
                'last_connection_test' => now()->subMinutes(10),
                'motion_detection' => true,
                'night_vision' => true,
                'created_by' => $operationsUser->id,
            ],
        );
        $carParkCamera = Camera::updateOrCreate(
            ['client_site_id' => $mainHospital->id, 'name' => 'Car park overview camera'],
            [
                'source_type' => 'standalone',
                'stream_url' => 'rtsp://192.0.2.11:554/live',
                'type' => 'dome',
                'location' => 'Visitor and staff parking',
                'status' => 'maintenance',
                'recording_enabled' => true,
                'retention_days' => 30,
                'model' => 'Demo dome camera',
                'description' => 'Fictional camera record awaiting a scheduled service.',
                'connection_status' => 'maintenance',
                'motion_detection' => true,
                'night_vision' => true,
                'created_by' => $operationsUser->id,
            ],
        );
        Camera::updateOrCreate(
            ['client_site_id' => $diagnosticCentre->id, 'name' => 'Reception camera'],
            [
                'source_type' => 'standalone',
                'stream_url' => 'rtsp://192.0.2.12:554/live',
                'type' => 'fixed',
                'location' => 'Reception desk',
                'status' => 'offline',
                'recording_enabled' => true,
                'retention_days' => 21,
                'model' => 'Demo IP camera',
                'description' => 'Fictional camera record for the site monitoring list.',
                'connection_status' => 'offline',
                'created_by' => $operationsUser->id,
            ],
        );

        CameraAlert::updateOrCreate(
            ['camera_id' => $mainGateCamera->id, 'description' => 'Camera connection lost'],
            [
                'type' => 'offline',
                'severity' => 'high',
                'status' => 'active',
                'metadata' => ['site' => $mainHospital->name, 'demo_record' => true],
            ],
        );
        CameraAlert::updateOrCreate(
            ['camera_id' => $carParkCamera->id, 'description' => 'Scheduled camera service'],
            [
                'type' => 'tampering',
                'severity' => 'low',
                'status' => 'acknowledged',
                'metadata' => ['site' => $mainHospital->name, 'demo_record' => true],
                'acknowledged_by' => $operationsUser->id,
                'acknowledged_at' => now()->subHours(2),
            ],
        );

        foreach ([
            ['OPS-RAD-001', 'Two-way radio', 'Communications', 'active', $supervisor->id],
            ['OPS-TOR-001', 'Rechargeable patrol torch', 'Patrol equipment', 'active', $supervisor->id],
            ['OPS-VST-001', 'Visitor badge set', 'Access control', 'active', $operationsUser->id],
            ['OPS-FAK-001', 'First-aid kit', 'Safety equipment', 'maintenance', $operationsUser->id],
        ] as [$tag, $name, $category, $status, $assignedTo]) {
            Equipment::updateOrCreate(
                ['tag' => $tag],
                [
                    'name' => $name,
                    'category' => $category,
                    'status' => $status,
                    'assigned_to' => $assignedTo,
                    'notes' => 'Fictional inventory item for local demo workflows.',
                ],
            );
        }

        foreach ([
            [
                'badge' => 'VIS-DEMO-001',
                'name' => 'Chisomo Kamanga',
                'company' => 'Mwezi Health Network',
                'purpose' => 'Scheduled facilities inspection',
                'status' => 'checked_in',
                'checked_in_at' => now()->subMinutes(35),
                'checked_out_at' => null,
            ],
            [
                'badge' => 'VIS-DEMO-002',
                'name' => 'Patrick Nkhoma',
                'company' => 'Kachere Business Park',
                'purpose' => 'Electrical maintenance appointment',
                'status' => 'checked_out',
                'checked_in_at' => now()->subHours(3),
                'checked_out_at' => now()->subHours(2),
            ],
        ] as $visitor) {
            Visitor::updateOrCreate(
                ['badge_number' => $visitor['badge']],
                [
                    'name' => $visitor['name'],
                    'company' => $visitor['company'],
                    'purpose' => $visitor['purpose'],
                    'contact_person' => 'Site Operations Desk',
                    'status' => $visitor['status'],
                    'check_in_at' => $visitor['checked_in_at'],
                    'check_out_at' => $visitor['checked_out_at'],
                    'created_by' => $operationsUser->id,
                ],
            );
        }

        foreach ([
            [
                'number' => 'DEMO-OPS-001',
                'title' => 'Repair the main entrance camera connection',
                'category' => 'maintenance',
                'priority' => 'high',
                'status' => 'in_progress',
                'site' => $mainHospital,
                'description' => 'The main entrance camera stopped reporting. Check power and network connectivity, then confirm recording resumes.',
            ],
            [
                'number' => 'DEMO-OPS-002',
                'title' => 'Replace the loading bay floodlight',
                'category' => 'maintenance',
                'priority' => 'medium',
                'status' => 'open',
                'site' => $logisticsDepot,
                'description' => 'The loading bay floodlight is not illuminating the delivery area during the night shift.',
            ],
            [
                'number' => 'DEMO-OPS-003',
                'title' => 'Visitor access procedure clarification',
                'category' => 'request',
                'priority' => 'low',
                'status' => 'resolved',
                'site' => $diagnosticCentre,
                'description' => 'The client requested a written reminder of the visitor badge and sign-out procedure.',
            ],
        ] as $definition) {
            $ticket = Ticket::updateOrCreate(
                ['ticket_number' => $definition['number']],
                [
                    'title' => $definition['title'],
                    'category' => $definition['category'],
                    'priority' => $definition['priority'],
                    'description' => $definition['description'],
                    'status' => $definition['status'],
                    'reported_by' => $supervisor->id,
                    'assigned_to' => $operationsUser->id,
                    'client_id' => $definition['site']->client_id,
                    'client_site_id' => $definition['site']->id,
                    'closed_at' => $definition['status'] === 'resolved' ? now()->subDay() : null,
                    'closed_by' => $definition['status'] === 'resolved' ? $operationsUser->id : null,
                ],
            );

            TicketComment::updateOrCreate(
                [
                    'ticket_id' => $ticket->id,
                    'comment' => $definition['status'] === 'resolved'
                        ? 'The site contact confirmed the procedure is now clear.'
                        : 'The operations team has been assigned to follow up.',
                ],
                ['user_id' => $operationsUser->id, 'is_internal' => true],
            );
        }
    }
}
