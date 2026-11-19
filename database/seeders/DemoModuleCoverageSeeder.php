<?php

namespace Database\Seeders;

use App\Models\AssetHandover;
use App\Models\Equipment;
use App\Models\Guards\Client as GuardClient;
use App\Models\Guards\ClientSite;
use App\Models\Invoice;
use App\Models\InvoicePayment;
use App\Models\Lead;
use App\Models\MarketingCampaign;
use App\Models\Training\CrashCourse;
use App\Models\Training\Refresher;
use App\Models\Training\Regimen;
use App\Models\Training\Trainee;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\K9\K9Handler;
use App\Models\K9\K9Dog;
use App\Models\K9\K9Deployment;
use App\Models\K9\K9Certification;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DemoModuleCoverageSeeder extends Seeder
{
    public function run(): void
    {
        if (app()->environment('production')) {
            throw new RuntimeException('DemoModuleCoverageSeeder must not be run in production.');
        }

        $financeUser = User::query()->where('email', 'finance-demo@example.com')->firstOrFail();
        $operationsUser = User::query()->where('email', 'operations-demo@example.com')->firstOrFail();
        $supervisor = User::query()->where('email', 'supervisor-demo@example.com')->firstOrFail();
        $sites = ClientSite::query()
            ->whereIn('name', [
                FinanceDemoSeeder::DEMO_CLIENTS[0]['sites'][0]['name'],
                FinanceDemoSeeder::DEMO_CLIENTS[0]['sites'][1]['name'],
            ])
            ->orderBy('id')
            ->get()
            ->keyBy('name');

        if ($sites->count() !== 2) {
            throw new RuntimeException('DemoModuleCoverageSeeder requires Finance demo client sites.');
        }

        $this->seedMarketing($financeUser);
        $this->seedAssets($financeUser, $operationsUser, $supervisor);
        $this->seedTraining($financeUser, $operationsUser, $supervisor);
        $this->seedReconciliation($financeUser);
        $this->seedK9($financeUser, $sites->first());
    }

    private function seedMarketing(User $financeUser): void
    {
        $campaigns = [];
        foreach ([
            ['name' => 'Demo: Safer Sites Awareness', 'channel' => 'social_media', 'status' => 'active', 'budget' => 180000, 'days' => 14],
            ['name' => 'Demo: Client Service Update', 'channel' => 'email', 'status' => 'planned', 'budget' => 45000, 'days' => -5],
            ['name' => 'Demo: Community Safety Week', 'channel' => 'events', 'status' => 'completed', 'budget' => 95000, 'days' => 40],
        ] as $definition) {
            $start = today()->subDays($definition['days']);
            $campaigns[$definition['name']] = MarketingCampaign::updateOrCreate(
                ['name' => $definition['name']],
                [
                    'channel' => $definition['channel'],
                    'budget' => $definition['budget'],
                    'status' => $definition['status'],
                    'start_date' => $start->toDateString(),
                    'end_date' => $start->copy()->addDays(21)->toDateString(),
                    'objective' => 'Synthetic campaign for testing the marketing workflow.',
                    'target_audience' => 'Malawi-based business and community contacts',
                    'notes' => 'Demo record maintained by DemoModuleCoverageSeeder.',
                ],
            );
        }

        foreach ([
            ['name' => 'Demo Lead: Ruth Chirwa', 'email' => 'ruth.chirwa@example.com', 'source' => 'referral', 'status' => 'qualified', 'campaign' => 'Demo: Safer Sites Awareness'],
            ['name' => 'Demo Lead: Peter Banda', 'email' => 'peter.banda@example.com', 'source' => 'event', 'status' => 'contacted', 'campaign' => 'Demo: Community Safety Week'],
            ['name' => 'Demo Lead: Grace Mbewe', 'email' => 'grace.mbewe@example.com', 'source' => 'website', 'status' => 'new', 'campaign' => null],
        ] as $definition) {
            $lead = Lead::updateOrCreate(
                ['email' => $definition['email']],
                [
                    'name' => $definition['name'],
                    'phone' => '+265 000 000 010',
                    'source' => $definition['source'],
                    'status' => $definition['status'],
                    'assigned_to' => $financeUser->id,
                    'campaign_id' => $definition['campaign'] ? $campaigns[$definition['campaign']]->id : null,
                    'notes' => 'Synthetic lead for local pipeline testing.',
                ],
            );
            $lead->update(['score' => $lead->calculateScore()]);
        }
    }

    private function seedAssets(User $financeUser, User $operationsUser, User $supervisor): void
    {
        $retiredEquipment = Equipment::updateOrCreate(
            ['tag' => 'DEMO-ASSET-RETIRED-001'],
            [
                'name' => 'Retired handheld radio',
                'category' => 'Communications',
                'status' => 'retired',
                'assigned_to' => null,
                'notes' => 'Synthetic retired asset for status and lifecycle views.',
            ],
        );
        Equipment::updateOrCreate(
            ['tag' => 'DEMO-ASSET-LOST-001'],
            [
                'name' => 'Missing patrol torch',
                'category' => 'Patrol equipment',
                'status' => 'lost',
                'assigned_to' => $operationsUser->id,
                'notes' => 'Synthetic loss record for inventory review.',
            ],
        );
        $retiredVehicle = Vehicle::updateOrCreate(
            ['tag' => 'DEMO-ASSET-VEH-RETIRED'],
            [
                'make' => 'Demo Motors',
                'model' => 'Retired Patrol Sedan',
                'year' => now()->year - 9,
                'status' => 'retired',
                'odometer' => 192000,
                'assigned_to' => null,
                'notes' => 'Synthetic retired fleet record.',
            ],
        );

        AssetHandover::updateOrCreate(
            [
                'asset_type' => 'equipment',
                'asset_id' => $retiredEquipment->id,
                'notes_out' => 'Demo handover: equipment returned after site rotation.',
            ],
            [
                'handed_over_by' => $financeUser->id,
                'handed_to' => $operationsUser->id,
                'condition_out' => 'Good',
                'serial' => 'DEMO-RAD-SERIAL-001',
                'color' => 'Black',
                'condition_in' => 'Fair',
                'notes_in' => 'Returned with normal wear.',
                'returned_at' => now()->subDays(3),
            ],
        );
        AssetHandover::updateOrCreate(
            [
                'asset_type' => 'vehicle',
                'asset_id' => $retiredVehicle->id,
                'notes_out' => 'Demo handover: vehicle awaiting final inspection.',
            ],
            [
                'handed_over_by' => $financeUser->id,
                'handed_to' => $supervisor->id,
                'condition_out' => 'Needs inspection',
                'serial' => $retiredVehicle->tag,
                'color' => null,
                'condition_in' => null,
                'notes_in' => null,
                'returned_at' => null,
            ],
        );
    }

    private function seedTraining(User $financeUser, User $operationsUser, User $supervisor): void
    {
        $regimen = Regimen::withTrashed()->updateOrCreate(
            ['title' => 'Demo Guard Induction'],
            [
                'track' => 'standard',
                'default_days' => 10,
                'description' => 'Foundational safety, patrol, reporting, and client-service skills.',
                'created_by' => $operationsUser->id,
            ],
        );
        if ($regimen->trashed()) {
            $regimen->restore();
        }

        foreach ([
            ['Safe patrol and access control', 1],
            ['Incident reporting and radio procedure', 2],
        ] as [$title, $order]) {
            $regimen->goals()->updateOrCreate(
                ['title' => $title],
                [
                    'description' => 'Synthetic assessment objective for the demo induction.',
                    'max_score' => 100,
                    'weight' => 1,
                    'sort_order' => $order,
                ],
            );
        }

        $trainees = [];
        foreach ([
            [
                'email' => 'trainee.amara@example.com',
                'name' => 'Amara Nkhoma',
                'status' => 'in_training',
                'trainer' => $operationsUser,
                'track' => 'standard',
            ],
            [
                'email' => 'trainee.brian@example.com',
                'name' => 'Brian Chirwa',
                'status' => 'pending_review',
                'trainer' => $supervisor,
                'track' => 'rapid_response',
            ],
            [
                'email' => 'trainee.chisomo@example.com',
                'name' => 'Chisomo Phiri',
                'status' => 'approved',
                'trainer' => $operationsUser,
                'track' => 'standard',
            ],
        ] as $index => $definition) {
            $trainee = Trainee::updateOrCreate(
                ['email' => $definition['email']],
                [
                    'name' => $definition['name'],
                    'phone' => '+265 000 000 01' . ($index + 1),
                    'address' => 'Lilongwe, Malawi',
                    'id_number' => 'DEMO-TRN-' . str_pad((string) ($index + 1), 3, '0', STR_PAD_LEFT),
                    'date_of_birth' => today()->subYears(24 + $index)->toDateString(),
                    'gender' => $index === 1 ? 'male' : 'female',
                    'notes' => 'Fictional trainee profile for local training workflows.',
                    'training_track' => $definition['track'],
                    'training_days' => 10,
                    'training_start_date' => today()->subDays(4)->toDateString(),
                    'training_end_date' => today()->addDays(6)->toDateString(),
                    'status' => $definition['status'],
                    'regimen_id' => $regimen->id,
                    'primary_trainer_id' => $definition['trainer']->id,
                    'created_by' => $financeUser->id,
                    'decided_at' => $definition['status'] === 'approved' ? now()->subDay() : null,
                    'decided_by' => $definition['status'] === 'approved' ? $supervisor->id : null,
                    'decision_notes' => $definition['status'] === 'approved' ? 'Demo trainee approved after assessment.' : null,
                ],
            );
            DB::table('training_trainee_trainers')->updateOrInsert(
                ['trainee_id' => $trainee->id, 'trainer_id' => $definition['trainer']->id],
                [
                    'is_primary' => true,
                    'assigned_by' => $financeUser->id,
                    'created_at' => now(),
                    'updated_at' => now(),
                ],
            );
            $trainees[] = $trainee;
        }

        foreach ([
            [$trainees[0], today()->subDays(2), 'present'],
            [$trainees[0], today()->subDay(), 'late'],
            [$trainees[1], today()->subDay(), 'present'],
        ] as [$trainee, $date, $status]) {
            DB::table('training_attendance')->updateOrInsert(
                ['trainee_id' => $trainee->id, 'date' => $date->toDateString()],
                [
                    'check_in_time' => $status === 'late' ? '08:20:00' : '08:00:00',
                    'check_out_time' => '16:00:00',
                    'status' => $status,
                    'notes' => 'Synthetic attendance record for training workflow testing.',
                    'recorded_by' => $operationsUser->id,
                    'updated_at' => now(),
                    'created_at' => now(),
                ],
            );
        }

        $crashCourse = CrashCourse::updateOrCreate(
            ['title' => 'Demo Emergency Response Basics'],
            [
                'description' => 'First response, scene safety, and escalation practice.',
                'duration_hours' => 8,
                'status' => 'active',
                'created_by' => $operationsUser->id,
            ],
        );
        DB::table('training_crash_course_trainee')->updateOrInsert(
            ['crash_course_id' => $crashCourse->id, 'trainee_id' => $trainees[0]->id],
            [
                'enrolled_at' => today()->subDays(2)->toDateString(),
                'completed_at' => null,
                'status' => 'in_progress',
                'notes' => 'Demo course in progress.',
                'trained_by' => $operationsUser->id,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );

        $refresher = Refresher::updateOrCreate(
            ['title' => 'Demo Annual First Aid Refresher'],
            [
                'description' => 'Annual first aid knowledge and practical skills refresher.',
                'duration_hours' => 4,
                'validity_months' => 12,
                'status' => 'active',
                'created_by' => $operationsUser->id,
            ],
        );
        DB::table('training_refresher_trainee')->updateOrInsert(
            ['refresher_id' => $refresher->id, 'trainee_id' => $trainees[2]->id],
            [
                'completed_at' => today()->subMonth()->toDateString(),
                'expires_at' => today()->addMonths(11)->toDateString(),
                'notes' => 'Demo refresher completed and current.',
                'trained_by' => $operationsUser->id,
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );
    }

    private function seedReconciliation(User $financeUser): void
    {
        $client = GuardClient::query()
            ->where('name', FinanceDemoSeeder::DEMO_CLIENTS[0]['name'])
            ->firstOrFail();

        foreach ([
            ['number' => 'DEMO-RECON-PENDING-001', 'transaction' => 'DEMO-PAYCHANGU-TXN-001', 'status' => 'pending', 'amount' => 125000],
            ['number' => 'DEMO-RECON-FAILED-001', 'transaction' => 'DEMO-PAYCHANGU-TXN-002', 'status' => 'failed', 'amount' => 86000],
        ] as $definition) {
            $invoice = Invoice::updateOrCreate(
                ['invoice_number' => $definition['number']],
                [
                    'user_id' => $financeUser->id,
                    'client_id' => $client->id,
                    'client_name' => $client->name,
                    'client_email' => $client->email,
                    'subtotal' => $definition['amount'],
                    'tax_amount' => 0,
                    'tax_percentage' => 0,
                    'discount_amount' => 0,
                    'total_amount' => $definition['amount'],
                    'invoice_date' => now()->subDays(2)->toDateTimeString(),
                    'due_date' => now()->addDays(14)->toDateTimeString(),
                    'billing_year' => now()->year,
                    'billing_month' => now()->month,
                    'description' => 'Synthetic gateway reconciliation scenario.',
                    'status' => 'sent',
                    'notes' => 'Demo reconciliation invoice.',
                ],
            );

            InvoicePayment::updateOrCreate(
                ['invoice_id' => $invoice->id, 'gateway_transaction_id' => $definition['transaction']],
                [
                    'amount' => $definition['amount'],
                    'payment_date' => today()->toDateString(),
                    'payment_method' => 'mobile_money',
                    'reference' => $definition['transaction'],
                    'notes' => 'Synthetic gateway payment for reconciliation testing.',
                    'recorded_by' => $financeUser->id,
                    'gateway_name' => 'PayChangu',
                    'gateway_status' => $definition['status'],
                    'gateway_reference' => $definition['transaction'],
                    'gateway_payload' => json_encode(['demo' => true, 'status' => $definition['status']], JSON_THROW_ON_ERROR),
                    'gateway_paid_at' => null,
                ],
            );
        }
    }

    private function seedK9(User $financeUser, ClientSite $site): void
    {
        $handler = K9Handler::updateOrCreate(
            ['email' => 'k9.handler.demo@example.com'],
            [
                'name' => 'Tapiwa Zulu',
                'phone' => '+265 000 000 021',
                'rank' => 'senior_handler',
                'status' => 'active',
                'joined_at' => today()->subYears(3)->toDateString(),
                'notes' => 'Fictional K9 handler for local training and deployment views.',
                'created_by' => $financeUser->id,
            ],
        );
        $dog = K9Dog::updateOrCreate(
            ['registration_number' => 'K9-DEMO-001'],
            [
                'name' => 'Kito',
                'breed' => 'Belgian Malinois',
                'sex' => 'male',
                'status' => 'active',
                'handler_id' => $handler->id,
                'dob' => today()->subYears(4)->toDateString(),
                'joined_at' => today()->subYears(2)->toDateString(),
                'notes' => 'Fictional patrol and detection dog.',
                'created_by' => $financeUser->id,
            ],
        );
        K9Certification::updateOrCreate(
            ['k9_dog_id' => $dog->id, 'name' => 'patrol'],
            [
                'issued_at' => today()->subMonths(10)->toDateString(),
                'expires_at' => today()->addMonths(2)->toDateString(),
                'notes' => 'Synthetic certification expiring soon for alert testing.',
            ],
        );
        K9Certification::updateOrCreate(
            ['k9_dog_id' => $dog->id, 'name' => 'explosive_detection'],
            [
                'issued_at' => today()->subMonths(3)->toDateString(),
                'expires_at' => today()->addMonths(9)->toDateString(),
                'notes' => 'Synthetic active detection certification.',
            ],
        );
        K9Deployment::updateOrCreate(
            [
                'k9_dog_id' => $dog->id,
                'notes' => 'Synthetic K9 patrol deployment linked to a demo client site.',
            ],
            [
                'k9_handler_id' => $handler->id,
                'client_site_id' => $site->id,
                'client_event_id' => null,
                'location' => $site->name,
                'starts_at' => now()->subHours(2)->startOfHour(),
                'ends_at' => now()->addHours(2)->startOfHour(),
                'status' => 'active',
                'created_by' => $financeUser->id,
            ],
        );
    }
}
