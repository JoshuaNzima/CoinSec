<?php

namespace Database\Seeders;

use App\Models\Guards\Checkpoint;
use App\Models\Guards\CheckpointScan;
use App\Models\Guards\ClientSite;
use App\Models\Guards\DownReport;
use App\Models\Guards\Guard;
use App\Models\HR\ChecklistTemplate;
use App\Models\HR\EmployeeLeave;
use App\Models\HR\GuardChecklist;
use App\Models\HR\HrBenefit;
use App\Models\HR\HrBenefitEnrollment;
use App\Models\HR\HrCompChange;
use App\Models\HR\HrDisciplinaryCase;
use App\Models\HR\HrMedicalMembership;
use App\Models\HR\HrMedicalScheme;
use App\Models\HR\HrPensionEnrollment;
use App\Models\HR\HrPensionScheme;
use App\Models\HR\HrSafetyIncident;
use App\Models\HR\HrSalaryBand;
use App\Models\HR\HrTrainingCourse;
use App\Models\HR\HrTrainingEnrollment;
use App\Models\HR\HrTrainingSession;
use App\Models\Incident;
use App\Models\IncidentComment;
use App\Models\Task;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleDispatch;
use App\Models\VehicleFuelLog;
use App\Models\VehicleMaintenanceLog;
use App\Models\VehicleUtilizationLog;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

class FinanceSystemWorkflowDemoSeeder extends Seeder
{
    public function seed(User $financeUser, User $hrUser, User $operationsUser, User $supervisor): void
    {
        $guards = Guard::query()
            ->where('employee_id', 'like', 'FIN-OPS-%')
            ->orderBy('employee_id')
            ->get();
        $sites = ClientSite::query()
            ->whereHas('client', fn ($query) => $query->whereIn('name', array_column(FinanceDemoSeeder::DEMO_CLIENTS, 'name')))
            ->orderBy('id')
            ->get();

        $this->seedHrWorkflows($hrUser, $guards);
        $this->seedOperationsWorkflows($operationsUser, $supervisor, $guards, $sites);
        $this->seedCrossModuleTasks($financeUser, $hrUser, $operationsUser);
    }

    /**
     * @param  Collection<int, Guard>  $guards
     */
    private function seedHrWorkflows(User $hrUser, Collection $guards): void
    {
        $firstGuard = $guards->first();
        if (! $firstGuard) {
            return;
        }

        foreach ([
            [
                $firstGuard,
                today()->subDays(30)->toDateString(),
                today()->subDays(27)->toDateString(),
                'annual_leave',
                'approved',
                $hrUser->id,
            ],
            [
                $guards->get(1),
                today()->addDays(4)->toDateString(),
                today()->addDays(5)->toDateString(),
                'sick_leave',
                'pending',
                null,
            ],
            [
                $guards->get(2),
                today()->subDays(12)->toDateString(),
                today()->subDays(11)->toDateString(),
                'unpaid_leave',
                'rejected',
                $hrUser->id,
            ],
        ] as [$guard, $startDate, $endDate, $type, $status, $approverId]) {
            if (! $guard) {
                continue;
            }

            EmployeeLeave::updateOrCreate(
                [
                    'employee_type' => Guard::class,
                    'employee_id' => $guard->id,
                    'type' => $type,
                    'reason' => 'Synthetic Finance demo HR workflow record.',
                ],
                [
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'status' => $status,
                    'approved_by' => $approverId,
                    'approved_at' => $approverId ? now()->subDays(2) : null,
                    'notes' => 'Seeded by FinanceDemoSeeder for HR review.',
                ],
            );
        }

        $courses = [];
        foreach ([
            ['FIN-HR-INDUCTION', 'Workplace and Security Induction', 'induction'],
            ['FIN-HR-FIRST-AID', 'First Aid Refresher', 'safety'],
            ['FIN-HR-REPORTING', 'Incident Reporting and Evidence', 'operations'],
        ] as [$code, $title, $category]) {
            $courses[$code] = HrTrainingCourse::updateOrCreate(
                ['code' => $code],
                [
                    'title' => $title,
                    'category' => $category,
                    'active' => true,
                    'description' => 'Synthetic training course for end-to-end HR and Operations testing.',
                    'created_by' => $hrUser->id,
                ],
            );
        }

        $sessions = [];
        foreach ($courses as $code => $course) {
            $isCompleted = $code === 'FIN-HR-INDUCTION';
            $sessions[$code] = HrTrainingSession::updateOrCreate(
                [
                    'hr_training_course_id' => $course->id,
                    'title' => 'Finance Demo '.$course->title.' Session',
                ],
                [
                    'mode' => 'in_person',
                    'location_or_link' => 'Finance Demo Training Room',
                    'start_at' => ($isCompleted ? now()->subDays(14) : now()->addDays(7))->startOfDay(),
                    'end_at' => ($isCompleted ? now()->subDays(14) : now()->addDays(7))->setTime(16, 0),
                    'capacity' => 30,
                    'trainer_name' => 'Demo HR Training Team',
                    'created_by' => $hrUser->id,
                ],
            );
        }

        foreach ($guards->take(18) as $index => $guard) {
            $code = array_keys($courses)[$index % count($courses)];
            $completed = $code === 'FIN-HR-INDUCTION' && $index % 2 === 0;
            HrTrainingEnrollment::updateOrCreate(
                [
                    'hr_training_course_id' => $courses[$code]->id,
                    'guard_id' => $guard->id,
                ],
                [
                    'hr_training_session_id' => $sessions[$code]->id,
                    'status' => $completed ? 'completed' : ($index % 7 === 0 ? 'cancelled' : 'enrolled'),
                    'completed_at' => $completed ? now()->subDays(13) : null,
                    'created_by' => $hrUser->id,
                ],
            );
        }

        foreach ([
            [$guards->get(4), 'near_miss', 'medium', 'closed', 'A minor trip hazard was reported and cleared.'],
            [$guards->get(5), 'injury', 'high', 'open', 'A synthetic first-aid case awaiting HR follow-up.'],
            [$guards->get(6), 'equipment', 'low', 'open', 'Protective equipment replacement requested.'],
        ] as [$guard, $type, $severity, $status, $notes]) {
            if (! $guard) {
                continue;
            }

            HrSafetyIncident::updateOrCreate(
                [
                    'guard_id' => $guard->id,
                    'type' => $type,
                    'occurred_at' => now()->subDays(5)->startOfDay(),
                ],
                [
                    'site' => 'Finance demo assigned site',
                    'severity' => $severity,
                    'status' => $status,
                    'notes' => $notes.' Synthetic demo record.',
                    'created_by' => $hrUser->id,
                ],
            );
        }

        foreach ([
            [$guards->get(7), 'FIN-HR-CASE-001', 'attendance', 'open', 'investigation'],
            [$guards->get(8), 'FIN-HR-CASE-002', 'conduct', 'closed', 'closed'],
        ] as [$guard, $caseNo, $type, $status, $stage]) {
            if (! $guard) {
                continue;
            }

            HrDisciplinaryCase::updateOrCreate(
                ['case_no' => $caseNo],
                [
                    'guard_id' => $guard->id,
                    'type' => $type,
                    'status' => $status,
                    'stage' => $stage,
                    'description' => 'Synthetic HR case for testing review and outcome workflows.',
                    'opened_at' => now()->subDays(8),
                    'closed_at' => $status === 'closed' ? now()->subDays(3) : null,
                    'created_by' => $hrUser->id,
                    'outcome_type' => $status === 'closed' ? 'coaching' : null,
                    'outcome' => $status === 'closed' ? 'Coaching completed; case closed.' : null,
                    'corrective_actions' => 'Complete refresher training and attend follow-up.',
                    'next_hearing_at' => $status === 'open' ? now()->addDays(3) : null,
                ],
            );
        }

        $bands = [];
        foreach ([
            ['FIN-DEMO-G1', 'Demo Guard Band 1', 250000, 300000, 350000],
            ['FIN-DEMO-G2', 'Demo Guard Band 2', 350000, 425000, 500000],
        ] as [$code, $title, $minimum, $midpoint, $maximum]) {
            $bands[$code] = HrSalaryBand::updateOrCreate(
                ['code' => $code],
                [
                    'title' => $title,
                    'min_amount' => $minimum,
                    'mid_amount' => $midpoint,
                    'max_amount' => $maximum,
                    'currency' => 'MWK',
                    'active' => true,
                ],
            );
        }

        foreach ([
            [$guards->get(9), 'FIN-HR-COMP-001', $bands['FIN-DEMO-G1'], 'pending'],
            [$guards->get(10), 'FIN-HR-COMP-002', $bands['FIN-DEMO-G2'], 'approved'],
        ] as [$guard, $changeKey, $band, $status]) {
            if (! $guard) {
                continue;
            }

            HrCompChange::updateOrCreate(
                [
                    'guard_id' => $guard->id,
                    'reason' => $changeKey,
                ],
                [
                    'hr_salary_band_id' => $band->id,
                    'amount' => $band->mid_amount,
                    'currency' => 'MWK',
                    'change_type' => 'band_change',
                    'effective_date' => today()->addMonth()->startOfMonth()->toDateString(),
                    'status' => $status,
                    'created_by' => $hrUser->id,
                    'approved_by' => $status === 'approved' ? $hrUser->id : null,
                ],
            );
        }

        $benefits = [];
        foreach ([
            ['FIN-DEMO-MEDICAL', 'Demo Medical Cover', 'medical'],
            ['FIN-DEMO-UNIFORM', 'Demo Uniform Allowance', 'allowance'],
        ] as [$code, $name, $category]) {
            $benefits[$code] = HrBenefit::updateOrCreate(
                ['code' => $code],
                [
                    'name' => $name,
                    'category' => $category,
                    'active' => true,
                    'description' => 'Synthetic Finance demo employee benefit.',
                    'start_date' => today()->subMonth()->toDateString(),
                    'end_date' => null,
                ],
            );
        }

        foreach ($guards->take(12) as $index => $guard) {
            $benefit = $benefits[$index % 2 === 0 ? 'FIN-DEMO-MEDICAL' : 'FIN-DEMO-UNIFORM'];
            HrBenefitEnrollment::updateOrCreate(
                [
                    'hr_benefit_id' => $benefit->id,
                    'guard_id' => $guard->id,
                    'status' => $index % 5 === 0 ? 'cancelled' : 'active',
                ],
                [
                    'start_date' => today()->subMonth()->toDateString(),
                    'end_date' => $index % 5 === 0 ? today()->toDateString() : null,
                    'created_by' => $hrUser->id,
                ],
            );
        }

        $medicalScheme = HrMedicalScheme::updateOrCreate(
            ['name' => 'Finance Demo Medical Scheme'],
            ['provider' => 'Demo Provider', 'plan' => 'Standard', 'status' => 'active', 'created_by' => $hrUser->id],
        );
        $pensionScheme = HrPensionScheme::updateOrCreate(
            ['name' => 'Finance Demo Pension Scheme'],
            ['provider' => 'Demo Pension Provider', 'plan' => 'Employee Standard', 'status' => 'active', 'created_by' => $hrUser->id],
        );

        foreach ($guards->take(10) as $index => $guard) {
            HrMedicalMembership::updateOrCreate(
                ['hr_medical_scheme_id' => $medicalScheme->id, 'guard_id' => $guard->id],
                [
                    'start_date' => today()->subMonths(3)->toDateString(),
                    'end_date' => null,
                    'member_no' => sprintf('FIN-MED-%03d', $index + 1),
                    'status' => $index === 9 ? 'inactive' : 'active',
                    'created_by' => $hrUser->id,
                ],
            );
            HrPensionEnrollment::updateOrCreate(
                ['hr_pension_scheme_id' => $pensionScheme->id, 'guard_id' => $guard->id],
                [
                    'start_date' => today()->subMonths(6)->toDateString(),
                    'end_date' => null,
                    'member_no' => sprintf('FIN-PEN-%03d', $index + 1),
                    'status' => $index === 8 ? 'inactive' : 'active',
                    'created_by' => $hrUser->id,
                ],
            );
        }

        $template = ChecklistTemplate::updateOrCreate(
            ['name' => 'Finance Demo Guard Onboarding'],
            ['type' => 'onboarding', 'active' => true],
        );
        foreach ([
            'Verify identity and employment documents',
            'Issue uniform and protective equipment',
            'Complete site induction and safety briefing',
        ] as $index => $title) {
            $template->items()->updateOrCreate(
                ['title' => $title],
                ['description' => 'Synthetic onboarding checklist item.', 'default_due_days' => 2 + $index, 'sort_order' => $index + 1],
            );
        }

        foreach ($guards->take(3) as $index => $guard) {
            $checklist = GuardChecklist::updateOrCreate(
                [
                    'guard_id' => $guard->id,
                    'checklist_template_id' => $template->id,
                    'type' => 'onboarding',
                ],
                [
                    'status' => $index === 0 ? 'completed' : 'active',
                    'start_date' => today()->subDays(30 + $index)->toDateString(),
                    'due_date' => today()->subDays(23 + $index)->toDateString(),
                    'completed_at' => $index === 0 ? now()->subDays(22) : null,
                    'assigned_by' => $hrUser->id,
                ],
            );
            foreach ($template->items as $itemIndex => $item) {
                $done = $index === 0 || ($index === 1 && $itemIndex === 0);
                $checklist->items()->updateOrCreate(
                    ['title' => $item->title],
                    [
                        'checklist_template_item_id' => $item->id,
                        'description' => $item->description,
                        'due_date' => today()->subDays(25)->toDateString(),
                        'status' => $done ? 'done' : 'pending',
                        'completed_at' => $done ? now()->subDays(24) : null,
                        'completed_by' => $done ? $hrUser->id : null,
                    ],
                );
            }
        }
    }

    /**
     * @param  Collection<int, Guard>  $guards
     * @param  Collection<int, ClientSite>  $sites
     */
    private function seedOperationsWorkflows(
        User $operationsUser,
        User $supervisor,
        Collection $guards,
        Collection $sites,
    ): void {
        if ($guards->isEmpty() || $sites->isEmpty()) {
            return;
        }

        $checkpoints = collect();
        foreach ($sites->take(10) as $siteIndex => $site) {
            for ($checkpointNumber = 1; $checkpointNumber <= 2; $checkpointNumber++) {
                $checkpoint = Checkpoint::updateOrCreate(
                    ['code' => sprintf('FIN-DEMO-CP-%02d-%02d', $siteIndex + 1, $checkpointNumber)],
                    [
                        'client_site_id' => $site->id,
                        'name' => sprintf('Finance Demo %s Checkpoint %02d', $site->name, $checkpointNumber),
                        'type' => 'qr',
                        'description' => 'Synthetic patrol checkpoint for Operations testing.',
                        'is_active' => true,
                        'requires_photo' => $checkpointNumber === 2,
                        'scan_radius_meters' => 75,
                    ],
                );
                $checkpoints->push($checkpoint);

                foreach ([1, 2, 3] as $daysAgo) {
                    $scannedAt = now()->subDays($daysAgo)->setTime(7 + $checkpointNumber, 10 + $siteIndex, 0);
                    CheckpointScan::updateOrCreate(
                        ['checkpoint_id' => $checkpoint->id, 'scanned_at' => $scannedAt],
                        [
                            'supervisor_id' => $supervisor->id,
                            'latitude' => -13.9626,
                            'longitude' => 33.7741,
                            'device_info' => 'Finance Demo Mobile Scanner',
                            'location_verified' => true,
                            'notes' => 'Synthetic patrol completed.',
                        ],
                    );
                }
            }
        }

        foreach ($checkpoints->take(4) as $index => $checkpoint) {
            DownReport::updateOrCreate(
                [
                    'client_site_id' => $checkpoint->client_site_id,
                    'checkpoint_id' => $checkpoint->id,
                    'supervisor_id' => $supervisor->id,
                ],
                [
                    'reason' => $index % 2 === 0
                        ? 'Synthetic radio coverage outage awaiting repair.'
                        : 'Synthetic checkpoint tag needs replacement.',
                    'photo' => null,
                ],
            );
        }

        foreach ([
            ['FIN-DEMO-INC-001', $sites->get(0), $guards->get(0), 'open', 'high'],
            ['FIN-DEMO-INC-002', $sites->get(1), $guards->get(1), 'in_progress', 'medium'],
            ['FIN-DEMO-INC-003', $sites->get(2), $guards->get(2), 'resolved', 'low'],
        ] as [$title, $site, $guard, $status, $severity]) {
            if (! $site || ! $guard) {
                continue;
            }

            $incident = Incident::updateOrCreate(
                ['title' => $title],
                [
                    'type' => $severity === 'high' ? 'security_breach' : 'equipment_failure',
                    'severity' => $severity,
                    'description' => 'Synthetic operational incident linked to the Finance demo roster.',
                    'cause' => 'Demo scenario for incident triage.',
                    'action_plan' => 'Review site records and coordinate the follow-up.',
                    'location' => $site->name,
                    'status' => $status,
                    'escalation_level' => $severity === 'high' ? 1 : 0,
                    'reporter_id' => $operationsUser->id,
                    'assigned_to' => $supervisor->id,
                    'guard_id' => $guard->id,
                    'client_id' => $site->client_id,
                    'client_site_id' => $site->id,
                    'escalation_brief' => $severity === 'high' ? 'Demo incident escalated to supervisor.' : null,
                    'resolution_summary' => $status === 'resolved' ? 'Demo issue addressed and site returned to normal.' : null,
                    'resolved_at' => $status === 'resolved' ? now()->subDays(2) : null,
                    'resolved_by' => $status === 'resolved' ? $supervisor->id : null,
                    'logged_at' => now()->subDays(3),
                ],
            );
            IncidentComment::updateOrCreate(
                [
                    'incident_id' => $incident->id,
                    'comment' => 'Finance Demo operations handoff.',
                ],
                ['user_id' => $operationsUser->id, 'is_internal' => true],
            );
        }

        $vehicle = Vehicle::updateOrCreate(
            ['tag' => 'FIN-DEMO-VEH-001'],
            [
                'make' => 'Demo Motors',
                'model' => 'Patrol Utility',
                'year' => now()->year - 3,
                'status' => 'active',
                'odometer' => 48200,
                'assigned_to' => $operationsUser->id,
                'notes' => 'Synthetic vehicle fixture for dispatch, fuel, and maintenance workflows.',
            ],
        );
        $maintenanceVehicle = Vehicle::updateOrCreate(
            ['tag' => 'FIN-DEMO-VEH-002'],
            [
                'make' => 'Demo Motors',
                'model' => 'Response Van',
                'year' => now()->year - 2,
                'status' => 'maintenance',
                'odometer' => 61400,
                'assigned_to' => $operationsUser->id,
                'notes' => 'Synthetic vehicle fixture currently in maintenance.',
            ],
        );

        foreach ([
            [2, 'returned', 48200, 48234],
            [1, 'dispatched', 48234, null],
        ] as [$daysAgo, $status, $odometerOut, $odometerIn]) {
            $dispatchedAt = now()->subDays($daysAgo)->setTime(8, 0);
            VehicleDispatch::updateOrCreate(
                ['vehicle_id' => $vehicle->id, 'dispatched_at' => $dispatchedAt],
                [
                    'driver_id' => $guards->firstWhere('employee_role', 'driver')?->id,
                    'origin_site_id' => $sites->get(0)->id,
                    'destination_site_id' => $sites->get(1)->id,
                    'odometer_out' => $odometerOut,
                    'odometer_in' => $odometerIn,
                    'fuel_level_out' => 80,
                    'fuel_level_in' => $status === 'returned' ? 65 : null,
                    'status' => $status,
                    'returned_at' => $status === 'returned' ? $dispatchedAt->copy()->addHours(3) : null,
                    'purpose' => 'Synthetic site patrol and response dispatch.',
                    'notes_out' => 'Vehicle inspected before dispatch.',
                    'notes_in' => $status === 'returned' ? 'Vehicle returned and checked.' : null,
                    'created_by' => $operationsUser->id,
                ],
            );
        }

        foreach ([
            [$vehicle, 3, 42, 34, 30, 'Demo Fuel Station'],
            [$vehicle, 1, 38, 31, 48234, 'Demo Fuel Station'],
        ] as [$recordVehicle, $daysAgo, $liters, $cost, $odometer, $vendor]) {
            $date = today()->subDays($daysAgo)->toDateString();
            VehicleFuelLog::updateOrCreate(
                ['vehicle_id' => $recordVehicle->id, 'date' => $date],
                [
                    'liters' => $liters,
                    'cost' => $cost * 2500,
                    'odometer' => $odometer,
                    'vendor' => $vendor,
                    'created_by' => $operationsUser->id,
                ],
            );
            VehicleUtilizationLog::updateOrCreate(
                ['vehicle_id' => $recordVehicle->id, 'date' => $date],
                [
                    'hours' => 6,
                    'kilometers' => 34,
                    'shift' => 'day',
                    'site' => $sites->get(0)->name,
                    'created_by' => $operationsUser->id,
                ],
            );
        }

        VehicleMaintenanceLog::updateOrCreate(
            ['vehicle_id' => $maintenanceVehicle->id, 'date' => today()->subDays(2)->toDateString()],
            [
                'type' => 'scheduled_service',
                'vendor' => 'Demo Fleet Workshop',
                'cost' => 185000,
                'down_time_hours' => 8,
                'notes' => 'Synthetic vehicle servicing record.',
                'created_by' => $operationsUser->id,
            ],
        );
    }

    private function seedCrossModuleTasks(User $financeUser, User $hrUser, User $operationsUser): void
    {
        foreach ([
            [$financeUser, $financeUser, 'finance', 'Review month-end petty cash reconciliation', 'in_progress'],
            [$hrUser, $hrUser, 'hr', 'Review pending leave and compensation requests', 'pending'],
            [$operationsUser, $operationsUser, 'control_room', 'Follow up on the open demo site incident', 'pending'],
            [$operationsUser, $hrUser, 'training', 'Confirm next guard refresher training attendance', 'completed'],
            [$financeUser, $operationsUser, 'shifts', 'Review upcoming demo roster coverage', 'completed'],
        ] as [$creator, $assignee, $module, $title, $status]) {
            Task::updateOrCreate(
                ['title' => 'Finance Demo: '.$title],
                [
                    'created_by' => $creator->id,
                    'assigned_to' => $assignee->id,
                    'description' => 'Synthetic cross-module workflow task created by FinanceDemoSeeder.',
                    'module' => $module,
                    'status' => $status,
                    'priority' => $status === 'pending' ? 'high' : 'medium',
                    'due_date' => today()->addDays($status === 'completed' ? -1 : 3)->toDateString(),
                    'completed_at' => $status === 'completed' ? now()->subDay() : null,
                    'completed_by' => $status === 'completed' ? $assignee->id : null,
                    'completion_notes' => $status === 'completed' ? 'Completed as part of the demo workflow.' : null,
                    'metadata' => ['demo' => true, 'source' => 'FinanceDemoSeeder'],
                ],
            );
        }
    }
}
