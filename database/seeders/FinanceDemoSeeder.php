<?php

namespace Database\Seeders;

use App\Models\Budget;
use App\Models\ClientPayment;
use App\Models\Expense;
use App\Models\Guards\Client as GuardClient;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Invoice;
use App\Models\InvoiceLineItem;
use App\Models\InvoicePayment;
use App\Models\PayProfile;
use App\Models\PayrollRun;
use App\Models\PettyCashBalance;
use App\Models\PettyCashEntry;
use App\Models\Requisition;
use App\Models\Shift as ScheduleShift;
use App\Models\User;
use App\Models\Zone;
use App\Services\Finance\PayrollLocationAllocator;
use App\Support\Finance\PayrollGroups;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

/**
 * Idempotent demo data for exercising Finance, HR, Guards, and Operations
 * workflows. Run only against a non-production database:
 * php artisan db:seed --class=FinanceDemoSeeder
 */
class FinanceDemoSeeder extends Seeder
{
    public const DEMO_CLIENTS = [
        [
            'name' => 'Mwezi Health Network',
            'contact' => 'Lydia Nkhoma',
            'district' => 'Lilongwe',
            'zone' => 'Lilongwe Central',
            'sites' => [
                ['name' => 'Mwezi Central Hospital', 'address' => 'Area 3, Lilongwe', 'latitude' => -13.9626, 'longitude' => 33.7741],
                ['name' => 'Mwezi Diagnostic Centre', 'address' => 'Area 12, Lilongwe', 'latitude' => -13.9731, 'longitude' => 33.7892],
            ],
        ],
        [
            'name' => 'Chisomo Logistics',
            'contact' => 'Patrick Chirwa',
            'district' => 'Lilongwe',
            'zone' => 'Lilongwe Central',
            'sites' => [
                ['name' => 'Chisomo Main Depot', 'address' => 'Kanengo Industrial Area, Lilongwe', 'latitude' => -13.9176, 'longitude' => 33.6818],
                ['name' => 'Chisomo Crossroads Yard', 'address' => 'Crossroads Complex, Lilongwe', 'latitude' => -13.9352, 'longitude' => 33.7908],
            ],
        ],
        [
            'name' => 'Kachere Business Park',
            'contact' => 'Tadala Msiska',
            'district' => 'Lilongwe',
            'zone' => 'Lilongwe Central',
            'sites' => [
                ['name' => 'Kachere House', 'address' => 'City Centre, Lilongwe', 'latitude' => -13.9620, 'longitude' => 33.7870],
                ['name' => 'Kachere Annex', 'address' => 'Area 4, Lilongwe', 'latitude' => -13.9591, 'longitude' => 33.7790],
            ],
        ],
        [
            'name' => 'Mphatso Foods Cooperative',
            'contact' => 'Grace Mbewe',
            'district' => 'Blantyre',
            'zone' => 'Blantyre Urban',
            'sites' => [
                ['name' => 'Mphatso Distribution Centre', 'address' => 'Limbe, Blantyre', 'latitude' => -15.8180, 'longitude' => 35.0450],
                ['name' => 'Mphatso Cold Store', 'address' => 'Makata Industrial Area, Blantyre', 'latitude' => -15.7920, 'longitude' => 35.0120],
            ],
        ],
        [
            'name' => 'Thandizo Medical Services',
            'contact' => 'Mercy Zulu',
            'district' => 'Blantyre',
            'zone' => 'Blantyre Urban',
            'sites' => [
                ['name' => 'Thandizo Private Clinic', 'address' => 'Mandala, Blantyre', 'latitude' => -15.7890, 'longitude' => 35.0070],
                ['name' => 'Thandizo Central Pharmacy', 'address' => 'Chichiri, Blantyre', 'latitude' => -15.7950, 'longitude' => 35.0050],
            ],
        ],
        [
            'name' => 'Mtsinje Agricultural Cooperative',
            'contact' => 'Kondwani Gondwe',
            'district' => 'Salima',
            'zone' => 'Salima Lakeshore',
            'sites' => [
                ['name' => 'Mtsinje Grain Depot', 'address' => 'Salima Boma, Salima', 'latitude' => -13.7800, 'longitude' => 34.4580],
                ['name' => 'Mtsinje Farm Supply Store', 'address' => 'Senga Bay Road, Salima', 'latitude' => -13.7500, 'longitude' => 34.6200],
            ],
        ],
        [
            'name' => 'Dzuwa Solar Services',
            'contact' => 'Chikondi Banda',
            'district' => 'Mzuzu',
            'zone' => 'Mzuzu North',
            'sites' => [
                ['name' => 'Dzuwa Service Centre', 'address' => 'Mzuzu City Centre, Mzuzu', 'latitude' => -11.4656, 'longitude' => 34.0207],
                ['name' => 'Dzuwa Equipment Yard', 'address' => 'Katoto, Mzuzu', 'latitude' => -11.4550, 'longitude' => 34.0180],
            ],
        ],
        [
            'name' => 'Nkhata Bay Freight Services',
            'contact' => 'Limbani Tembo',
            'district' => 'Nkhata Bay',
            'zone' => 'Mzuzu North',
            'sites' => [
                ['name' => 'Nkhata Bay Freight Terminal', 'address' => 'Nkhata Bay Harbour, Nkhata Bay', 'latitude' => -11.6060, 'longitude' => 34.2950],
                ['name' => 'Nkhata Bay Cold Chain Store', 'address' => 'Nkhata Bay Town, Nkhata Bay', 'latitude' => -11.6080, 'longitude' => 34.2920],
            ],
        ],
        [
            'name' => 'Mapiri Manufacturing',
            'contact' => 'Peter Nyirenda',
            'district' => 'Blantyre',
            'zone' => 'Blantyre Urban',
            'sites' => [
                ['name' => 'Mapiri Production Plant', 'address' => 'Chitawira, Blantyre', 'latitude' => -15.8050, 'longitude' => 35.0150],
                ['name' => 'Mapiri Staff Entrance', 'address' => 'Limbe, Blantyre', 'latitude' => -15.8170, 'longitude' => 35.0390],
            ],
        ],
        [
            'name' => 'Zikomo Retail Group',
            'contact' => 'Thoko Phiri',
            'district' => 'Lilongwe',
            'zone' => 'Lilongwe Central',
            'sites' => [
                ['name' => 'Zikomo Area 3 Store', 'address' => 'Area 3, Lilongwe', 'latitude' => -13.9630, 'longitude' => 33.7780],
                ['name' => 'Zikomo Regional Warehouse', 'address' => 'Kanengo, Lilongwe', 'latitude' => -13.9140, 'longitude' => 33.6800],
            ],
        ],
    ];

    public function run(): void
    {
        if (app()->environment('production')) {
            throw new \RuntimeException('FinanceDemoSeeder must not be run in production.');
        }

        $financeUser = User::updateOrCreate(
            ['email' => 'finance-demo@example.com'],
            [
                'name' => 'Lilian Mbewe',
                'password' => Hash::make('password'),
            ],
        );
        $requester = User::updateOrCreate(
            ['email' => 'finance-demo-requester@example.com'],
            [
                'name' => 'Peter Chirwa',
                'password' => Hash::make('password'),
            ],
        );
        $hrUser = $this->demoUser('hr-demo@example.com', 'Thoko Phiri', 'HR-DEMO-001');
        $operationsUser = $this->demoUser('operations-demo@example.com', 'Chikondi Banda', 'OPS-DEMO-001');
        $supervisor = $this->demoUser('supervisor-demo@example.com', 'Joseph Kamanga', 'SUP-DEMO-001');

        $permissionNames = [
            'finance.access',
            'finance.view',
            'finance.manage',
            'finance.invoices.view',
            'finance.invoices.manage',
            'finance.budgets.view',
            'finance.budgets.manage',
            'requisitions.create',
            'requisitions.view_own',
            'requisitions.view_all',
        ];
        $permissions = collect($permissionNames)
            ->map(fn (string $name) => Permission::findOrCreate($name, 'web'));
        $financeRole = Role::findOrCreate('finance', 'web');
        $financeRole->givePermissionTo($permissions);
        $financeUser->assignRole($financeRole);
        $hrRoles = [
            Role::findOrCreate('hr', 'web'),
            Role::findOrCreate('human_resources', 'web'),
        ];
        $hrPermissions = collect([
            'hr.employees.view',
            'hr.employees.create',
            'hr.employees.edit',
            'hr.employees.delete',
            'hr.employees.manage',
            'hr.leaves.view',
            'hr.leaves.approve',
            'hr.archived.view',
            'hr.resigned.view',
            'hr.dismissed.view',
            'hr.careers.manage',
        ])->map(fn (string $name) => Permission::findOrCreate($name, 'web'));
        foreach ($hrRoles as $role) {
            $role->givePermissionTo($hrPermissions);
            $hrUser->assignRole($role);
        }
        $operationsUser->assignRole([
            Role::findOrCreate('operations_officer', 'web'),
            Role::findOrCreate('control_room_operator', 'web'),
        ]);
        $supervisor->assignRole([
            Role::findOrCreate('supervisor', 'web'),
            Role::findOrCreate('zone_commander', 'web'),
        ]);

        $demoGuardIds = $this->seedGuardWorkforce($financeUser, $supervisor);
        $client = GuardClient::query()->where('name', self::DEMO_CLIENTS[0]['name'])->firstOrFail();
        $this->seedExpenses($financeUser);
        $this->seedBudgets($financeUser);
        $this->seedInvoices($financeUser, $client);
        $this->seedRequisitions($financeUser, $requester);
        $this->seedPettyCash($financeUser);
        $this->seedPayrollProfilesAndRuns($financeUser, $requester, $demoGuardIds, $hrUser, $operationsUser, $supervisor);
        app(FinanceSystemWorkflowDemoSeeder::class)->seed($financeUser, $hrUser, $operationsUser, $supervisor);

        PettyCashBalance::getCurrent()->recalculate();
    }

    private function demoUser(string $email, string $name, string $employeeId): User
    {
        return User::updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => Hash::make('password'),
                'employee_id' => $employeeId,
                'status' => 'active',
                'email_verified_at' => now(),
            ],
        );
    }

    /**
     * Seed a repeatable 100-guard roster across ten demo clients and twenty sites.
     *
     * @return array<string, int>
     */
    private function seedGuardWorkforce(User $financeUser, User $supervisor): array
    {
        $this->retireLegacyFinanceGuards();

        $zones = [];
        foreach (array_unique(array_column(self::DEMO_CLIENTS, 'zone')) as $zoneName) {
            $zones[$zoneName] = Zone::updateOrCreate(
                ['code' => Str::slug($zoneName)],
                [
                    'name' => $zoneName,
                    'description' => 'Demo operating zone for the '.$zoneName.' service area.',
                    'status' => 'active',
                ],
            );
        }

        $sites = [];
        foreach (self::DEMO_CLIENTS as $clientIndex => $clientData) {
            $legacyClientName = $clientIndex === 0
                ? 'Finance Demo Client'
                : sprintf('Finance Demo Client %02d', $clientIndex + 1);
            $client = GuardClient::query()->where('name', $clientData['name'])->first()
                ?? GuardClient::query()->where('name', $legacyClientName)->first()
                ?? new GuardClient;
            $client->fill([
                'name' => $clientData['name'],
                'contact_person' => $clientData['contact'],
                'phone' => sprintf('+265 000 100 %03d', $clientIndex + 1),
                'email' => sprintf('client-%02d@example.com', $clientIndex + 1),
                'address' => $clientData['district'].', Malawi',
                'status' => 'active',
                'contract_start_date' => today()->subMonths(18)->startOfMonth(),
                'contract_end_date' => today()->addMonths(18)->endOfMonth(),
                'billing_start_date' => today()->subMonths(18)->startOfMonth(),
                'monthly_rate' => 500000 + ($clientIndex * 25000),
                'notes' => 'Fictional demo account. Names, contacts and transactions are for testing only.',
            ])->save();

            foreach ($clientData['sites'] as $siteIndex => $siteData) {
                $legacySiteName = $clientIndex === 0
                    ? ($siteIndex === 0 ? 'Finance Demo Site' : 'Finance Demo Site 2')
                    : sprintf('Finance Demo Site %d', $siteIndex + 1);
                $site = ClientSite::query()
                    ->where('client_id', $client->id)
                    ->where('name', $siteData['name'])
                    ->first()
                    ?? ClientSite::query()
                        ->where('client_id', $client->id)
                        ->where('name', $legacySiteName)
                        ->first()
                    ?? new ClientSite(['client_id' => $client->id]);
                $site->fill([
                    'name' => $siteData['name'],
                    'address' => $siteData['address'],
                    'status' => 'active',
                    'site_type' => 'commercial',
                    'required_guards' => 5,
                    'zone_id' => $zones[$clientData['zone']]->id,
                    'latitude' => $siteData['latitude'],
                    'longitude' => $siteData['longitude'],
                ])->save();
                $sites[] = $site;
            }
        }

        $dayShift = ScheduleShift::query()->where('name', 'Day Patrol (06:00-18:00)')->first()
            ?? ScheduleShift::query()->where('name', 'Finance Demo Day Shift')->first()
            ?? new ScheduleShift;
        $dayShift->fill([
            'name' => 'Day Patrol (06:00-18:00)',
            'start_time' => '06:00:00',
            'end_time' => '18:00:00',
            'description' => 'Day patrol shift for the demo workforce.',
            'status' => 'active',
            'required_guards' => 5,
            'sites' => collect($sites)->pluck('id')->all(),
            'created_by' => $financeUser->id,
            'is_global' => false,
        ])->save();
        $nightShift = ScheduleShift::query()->where('name', 'Night Patrol (18:00-06:00)')->first()
            ?? ScheduleShift::query()->where('name', 'Finance Demo Night Shift')->first()
            ?? new ScheduleShift;
        $nightShift->fill([
            'name' => 'Night Patrol (18:00-06:00)',
            'start_time' => '18:00:00',
            'end_time' => '06:00:00',
            'description' => 'Night patrol shift for the demo workforce.',
            'status' => 'active',
            'required_guards' => 5,
            'sites' => collect($sites)->pluck('id')->all(),
            'created_by' => $financeUser->id,
            'is_global' => false,
        ])->save();

        $demoGuardIds = [];
        $guards = [];
        $assignmentColumn = Schema::hasColumn('guard_assignments', 'is_active') ? 'is_active' : 'active';
        $patternStart = today()->subDays(60)->toDateString();

        $firstNames = [
            'Chikondi', 'Tionge', 'Kondwani', 'Thoko', 'Blessings',
            'Dalitso', 'Mphatso', 'Memory', 'Limbani', 'Tadala',
        ];
        $surnames = [
            'Banda', 'Phiri', 'Mbewe', 'Chirwa', 'Kamanga',
            'Gondwe', 'Tembo', 'Nyirenda', 'Zulu', 'Nkhoma',
        ];

        $guardRows = [];
        $guardDefinitions = [];
        for ($number = 1; $number <= 100; $number++) {
            $employeeId = sprintf('FIN-OPS-%03d', $number);
            $name = $firstNames[($number - 1) % count($firstNames)]
                .' '.$surnames[intdiv($number - 1, count($firstNames))];
            $group = match (true) {
                $number === 2 || ($number % 10 === 7) => PayrollGroups::DOG_HANDLERS,
                $number === 3 || ($number % 10 === 0) => PayrollGroups::SUPERVISORY,
                $number === 4 || ($number % 10 === 4) => PayrollGroups::DRIVERS,
                default => PayrollGroups::TROOPERS,
            };
            $guardType = match (true) {
                $number <= 90 => 'permanent',
                $number <= 95 => 'reliever',
                default => 'standby',
            };
            $position = $group === PayrollGroups::SUPERVISORY
                ? ($number % 20 === 0 ? 'sergeant' : 'supervisor')
                : 'guard';
            $employeeRole = $group === PayrollGroups::DRIVERS ? 'driver' : 'guard';
            $guardRows[] = [
                'employee_id' => $employeeId,
                'name' => $name,
                'phone' => sprintf('+265 000 200 %03d', $number),
                'email' => sprintf('guard-%03d@example.com', $number),
                'hire_date' => today()->subYears(1 + ($number % 8))->toDateString(),
                'status' => 'active',
                'employee_role' => $employeeRole,
                'guard_type' => $guardType,
                'position' => $position,
                'supervisor_id' => $supervisor->id,
                'default_off_day' => ($number - 1) % 7,
                'notes' => $group === PayrollGroups::DOG_HANDLERS ? 'Demo K9 handler assignment.' : null,
                'deleted_at' => null,
                'created_at' => now()->toDateTimeString(),
                'updated_at' => now()->toDateTimeString(),
            ];
            $guardDefinitions[] = [
                'number' => $number,
                'employee_id' => $employeeId,
                'group' => $group,
                'guard_type' => $guardType,
            ];
        }

        $guardColumns = Schema::getColumnListing('guards');
        $guardRows = array_map(
            static fn (array $row): array => array_intersect_key($row, array_flip($guardColumns)),
            $guardRows,
        );
        foreach (array_chunk($guardRows, 500) as $chunk) {
            DB::table('guards')->upsert($chunk, ['employee_id'], array_values(array_diff(
                array_keys($chunk[0]),
                ['employee_id', 'created_at'],
            )));
        }
        $employeeIds = array_column($guardDefinitions, 'employee_id');
        Guard::withTrashed()->whereIn('employee_id', $employeeIds)->restore();
        $guardsByEmployeeId = Guard::withTrashed()
            ->whereIn('employee_id', $employeeIds)
            ->get()
            ->keyBy('employee_id');

        $assignmentRows = [];
        $patternRows = [];
        $profileRows = [];
        $assignmentSiteIds = [];
        $hasShiftPatterns = Schema::hasTable('guard_shift_patterns');
        $timestamp = now()->toDateTimeString();
        $relieverCoverage = [];
        $nonPermanentGuardIds = [];
        foreach ($guardDefinitions as $definition) {
            $number = $definition['number'];
            $guard = $guardsByEmployeeId->get($definition['employee_id']);
            $guardType = $definition['guard_type'];
            $site = $sites[intdiv($number - 1, 5) % count($sites)];
            $shift = $number % 2 === 0 ? $nightShift : $dayShift;
            $shiftType = $number % 2 === 0 ? 'night' : 'day';
            if ($guardType === 'permanent') {
                $assignmentRows[] = [
                    'guard_id' => $guard->id,
                    'client_site_id' => $site->id,
                    'assigned_by' => $financeUser->id,
                    'start_date' => $patternStart,
                    'end_date' => null,
                    'assignment_type' => 'permanent',
                    $assignmentColumn => true,
                    'notes' => 'Demo workforce assignment for the assigned client site.',
                    'updated_at' => $timestamp,
                    'created_at' => $timestamp,
                ];
                $assignmentSiteIds[] = $site->id;

                if ($hasShiftPatterns) {
                    $patternRows[] = [
                        'guard_id' => $guard->id,
                        'schedule_shift_id' => $shift->id,
                        'client_site_id' => $site->id,
                        'shift_type' => $shiftType,
                        'effective_from' => $patternStart,
                        'effective_to' => null,
                        'is_active' => true,
                        'created_by' => $financeUser->id,
                        'notes' => 'Demo workforce shift pattern.',
                        'updated_at' => $timestamp,
                        'created_at' => $timestamp,
                    ];
                }
            } else {
                $nonPermanentGuardIds[] = (int) $guard->id;
                if ($guardType === 'reliever') {
                    $coveredGuardNumber = $number - 5;
                    $coveredGuard = $guardsByEmployeeId->get(sprintf('FIN-OPS-%03d', $coveredGuardNumber));
                    $relieverCoverage[] = [
                        'guard' => $guard,
                        'covered_guard' => $coveredGuard,
                        'site' => $sites[intdiv($coveredGuardNumber - 1, 5) % count($sites)],
                    ];
                }
            }

            $profileRows[] = [
                'payee_type' => 'guard',
                'payee_id' => $guard->id,
                'payroll_group' => $definition['group'],
                'monthly_salary' => match ($definition['group']) {
                    PayrollGroups::DOG_HANDLERS => 350000,
                    PayrollGroups::SUPERVISORY => 500000,
                    PayrollGroups::DRIVERS => 400000,
                    default => 300000,
                },
                'overtime_multiplier' => 1.5,
                'advance_amount' => 15000,
                'absence_deduction_per_day' => 5000,
                'allowances' => json_encode(['transport' => 10000], JSON_THROW_ON_ERROR),
                'updated_at' => $timestamp,
                'created_at' => $timestamp,
            ];

            if ($guardType === 'permanent') {
                $guards[] = [
                    'guard' => $guard,
                    'site' => $site,
                    'shift' => $shift,
                    'shift_type' => $shiftType,
                ];
            }
            if (in_array($number, [1, 2, 3, 4], true)) {
                $demoGuardIds[$definition['employee_id']] = (int) $guard->id;
            }
        }

        $existingAssignments = DB::table('guard_assignments')
            ->whereIn('guard_id', array_column($assignmentRows, 'guard_id'))
            ->whereIn('client_site_id', array_values(array_unique($assignmentSiteIds)))
            ->orderBy('id')
            ->get(['id', 'guard_id', 'client_site_id']);
        $assignmentIds = [];
        foreach ($existingAssignments as $existingAssignment) {
            $assignmentIds[$existingAssignment->guard_id.':'.$existingAssignment->client_site_id] ??= $existingAssignment->id;
        }
        $assignmentUpdates = [];
        $assignmentInserts = [];
        foreach ($assignmentRows as $row) {
            $existingId = $assignmentIds[$row['guard_id'].':'.$row['client_site_id']] ?? null;
            if ($existingId) {
                $assignmentUpdates[] = ['id' => $existingId, ...$row];
            } else {
                $assignmentInserts[] = $row;
            }
        }
        foreach (array_chunk($assignmentUpdates, 500) as $chunk) {
            DB::table('guard_assignments')->upsert($chunk, ['id'], array_values(array_diff(
                array_keys($chunk[0]),
                ['id', 'created_at'],
            )));
        }
        foreach (array_chunk($assignmentInserts, 500) as $chunk) {
            DB::table('guard_assignments')->insert($chunk);
        }

        if ($patternRows !== []) {
            foreach (array_chunk($patternRows, 500) as $chunk) {
                DB::table('guard_shift_patterns')->upsert($chunk, ['guard_id', 'effective_from'], [
                    'schedule_shift_id',
                    'client_site_id',
                    'shift_type',
                    'effective_to',
                    'is_active',
                    'created_by',
                    'notes',
                    'updated_at',
                ]);
            }
        }
        foreach (array_chunk($profileRows, 500) as $chunk) {
            DB::table('pay_profiles')->upsert($chunk, ['payee_type', 'payee_id'], [
                'payroll_group',
                'monthly_salary',
                'overtime_multiplier',
                'advance_amount',
                'absence_deduction_per_day',
                'allowances',
                'updated_at',
            ]);
        }

        $this->seedRelieverRotations($financeUser, $relieverCoverage);
        $this->removeDemoSchedulingForNonPermanentGuards($nonPermanentGuardIds);
        $this->seedShiftAttendance($financeUser, $guards);

        return $demoGuardIds;
    }

    /**
     * Seed planned off-day cover for five demo postings across the roster window.
     *
     * @param  array<int, array{guard: Guard, covered_guard: Guard, site: ClientSite}>  $relieverCoverage
     */
    private function seedRelieverRotations(User $financeUser, array $relieverCoverage): void
    {
        $demoNote = 'Synthetic Finance demo planned relief rotation.';
        $relieverIds = array_map(
            static fn (array $coverage): int => (int) $coverage['guard']->id,
            $relieverCoverage,
        );

        if ($relieverIds === []) {
            return;
        }

        DB::table('reliever_rotations')
            ->whereIn('guard_id', $relieverIds)
            ->where('notes', $demoNote)
            ->delete();

        $start = today()->subDays(60);
        $end = today()->addDays(14);
        $rows = [];
        foreach ($relieverCoverage as $coverage) {
            $offDay = (int) $coverage['covered_guard']->default_off_day;
            for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
                if ($date->dayOfWeek !== $offDay) {
                    continue;
                }

                $rows[] = [
                    'guard_id' => $coverage['guard']->id,
                    'client_site_id' => $coverage['site']->id,
                    'date' => $date->toDateString(),
                    'assigned_by' => $financeUser->id,
                    'notes' => $demoNote,
                    'created_at' => now()->toDateTimeString(),
                    'updated_at' => now()->toDateTimeString(),
                ];
            }
        }

        foreach (array_chunk($rows, 500) as $chunk) {
            DB::table('reliever_rotations')->upsert($chunk, ['guard_id', 'date'], [
                'client_site_id',
                'assigned_by',
                'notes',
                'updated_at',
            ]);
        }
    }

    /**
     * Remove only synthetic schedules that were created before demo guards gained
     * explicit reliever and standby roles.
     *
     * @param  array<int, int>  $guardIds
     */
    private function removeDemoSchedulingForNonPermanentGuards(array $guardIds): void
    {
        if ($guardIds === []) {
            return;
        }

        DB::table('guard_assignments')
            ->whereIn('guard_id', $guardIds)
            ->where('notes', 'Demo workforce assignment for the assigned client site.')
            ->delete();

        if (Schema::hasTable('guard_shift_patterns')) {
            DB::table('guard_shift_patterns')
                ->whereIn('guard_id', $guardIds)
                ->where('notes', 'Demo workforce shift pattern.')
                ->delete();
        }

        DB::table('shifts')
            ->whereIn('guard_id', $guardIds)
            ->where('source', 'finance_demo')
            ->delete();

        DB::table('attendance')
            ->whereIn('guard_id', $guardIds)
            ->whereIn('source', ['finance_demo', 'auto_absent_shift'])
            ->where('check_in_notes', 'Synthetic Finance demo attendance.')
            ->delete();
    }

    private function retireLegacyFinanceGuards(): void
    {
        $legacyGuards = Guard::withTrashed()
            ->whereIn('employee_id', [
                'FIN-DEMO-TROOPER',
                'FIN-DEMO-DOG',
                'FIN-DEMO-SERGEANT',
                'FIN-DEMO-DRIVER',
            ])
            ->get();

        if ($legacyGuards->isEmpty()) {
            return;
        }

        $guardIds = $legacyGuards->pluck('id');
        PayProfile::query()
            ->where('payee_type', 'guard')
            ->whereIn('payee_id', $guardIds)
            ->delete();

        foreach ($legacyGuards as $guard) {
            if (! $guard->trashed()) {
                $guard->update(['status' => 'inactive']);
                $guard->delete();
            }
        }
    }

    /**
     * Materialize the standing patterns as a non-overlapping roster and attendance
     * history covering sixty days, plus two weeks of upcoming shifts.
     *
     * @param  array<int, array{guard: Guard, site: ClientSite, shift: ScheduleShift, shift_type: string}>  $guards
     */
    private function seedShiftAttendance(User $financeUser, array $guards): void
    {
        if ($guards === []) {
            return;
        }

        $today = today();
        $now = now();
        $periodStart = $today->copy()->subDays(60)->toDateString();
        $periodEnd = $today->copy()->addDays(14)->toDateString();
        $guardIds = array_map(
            static fn (array $assignment): int => (int) $assignment['guard']->id,
            $guards,
        );
        $existingShifts = DB::table('shifts')
            ->whereIn('guard_id', $guardIds)
            ->whereBetween('date', [$periodStart, $periodEnd])
            ->where('status', '!=', 'cancelled')
            ->orderBy('id')
            ->get(['id', 'guard_id', 'date', 'source']);
        $existingByGuardDate = [];
        foreach ($existingShifts as $existingShift) {
            $key = $existingShift->guard_id.':'.$existingShift->date;
            $existingByGuardDate[$key] ??= $existingShift;
        }

        $shiftUpdates = [];
        $shiftInserts = [];
        $attendanceRows = [];
        $timestamp = $now->toDateTimeString();

        foreach ($guards as $number => $assignment) {
            /** @var Guard $guard */
            $guard = $assignment['guard'];
            /** @var ClientSite $site */
            $site = $assignment['site'];
            /** @var ScheduleShift $shift */
            $shift = $assignment['shift'];
            $offDay = (int) $guard->default_off_day;

            for ($daysAgo = 60; $daysAgo >= -14; $daysAgo--) {
                $date = $today->copy()->subDays($daysAgo);
                if ($date->dayOfWeek === $offDay) {
                    continue;
                }

                $dateString = $date->toDateString();
                $isHistorical = $date->lt(today());
                $status = 'scheduled';
                $attendanceStatus = null;
                $shiftStart = Carbon::parse($dateString.' '.$shift->start_time);
                $shiftEnd = Carbon::parse($dateString.' '.$shift->end_time);
                if ($shiftEnd->lessThanOrEqualTo($shiftStart)) {
                    $shiftEnd->addDay();
                }

                if ($isHistorical || ($date->isToday() && $shiftStart->lessThanOrEqualTo(now()))) {
                    $status = $isHistorical || $shiftEnd->lessThanOrEqualTo(now()) ? 'completed' : 'in_progress';
                    $statusCode = ($date->dayOfYear + $number) % 31;
                    $attendanceStatus = match (true) {
                        $statusCode === 0 => 'absent',
                        $statusCode === 1 => 'half_day',
                        $statusCode === 2 => 'late',
                        default => 'present',
                    };
                }

                $existingShift = $existingByGuardDate[$guard->id.':'.$dateString] ?? null;

                if ($existingShift && $existingShift->source !== 'finance_demo') {
                    continue;
                }

                $shiftValues = [
                    'guard_id' => $guard->id,
                    'date' => $dateString,
                    'client_site_id' => $site->id,
                    'assigned_by' => $financeUser->id,
                    'start_time' => $shift->start_time,
                    'end_time' => $shift->end_time,
                    'shift_type' => $assignment['shift_type'],
                    'source' => 'finance_demo',
                    'status' => $status,
                    'instructions' => 'Synthetic Finance demo roster entry.',
                    'updated_at' => $timestamp,
                    'created_at' => $timestamp,
                ];

                if ($existingShift) {
                    $shiftUpdates[] = ['id' => $existingShift->id, ...$shiftValues];
                } else {
                    $shiftInserts[] = $shiftValues;
                }

                if ($attendanceStatus === null) {
                    continue;
                }

                $isAbsent = $attendanceStatus === 'absent';
                $isHalfDay = $attendanceStatus === 'half_day';
                $isNight = $assignment['shift_type'] === 'night';
                $attendanceRows[] = [
                    'guard_id' => $guard->id,
                    'date' => $dateString,
                    'supervisor_id' => $financeUser->id,
                    'client_site_id' => $site->id,
                    'status' => $attendanceStatus,
                    'check_in_time' => $isAbsent ? null : ($isNight ? '18:00:00' : '06:00:00'),
                    'check_out_time' => $isAbsent ? null : ($isHalfDay ? ($isNight ? '00:00:00' : '12:00:00') : ($isNight ? '06:00:00' : '18:00:00')),
                    'hours_worked' => $isAbsent ? 0 : ($isHalfDay ? 6 : 12),
                    'overtime_hours' => 0,
                    'check_in_notes' => 'Synthetic Finance demo attendance.',
                    'source' => $isAbsent ? 'auto_absent_shift' : 'finance_demo',
                    'updated_at' => $timestamp,
                    'created_at' => $timestamp,
                ];
            }
        }

        foreach (array_chunk($shiftUpdates, 500) as $chunk) {
            DB::table('shifts')->upsert($chunk, ['id'], [
                'client_site_id',
                'assigned_by',
                'start_time',
                'end_time',
                'shift_type',
                'source',
                'status',
                'instructions',
                'updated_at',
                'created_at',
            ]);
        }
        foreach (array_chunk($shiftInserts, 500) as $chunk) {
            DB::table('shifts')->insert($chunk);
        }
        foreach (array_chunk($attendanceRows, 500) as $chunk) {
            DB::table('attendance')->upsert($chunk, ['guard_id', 'date'], [
                'supervisor_id',
                'client_site_id',
                'status',
                'check_in_time',
                'check_out_time',
                'hours_worked',
                'overtime_hours',
                'check_in_notes',
                'source',
                'updated_at',
                'created_at',
            ]);
        }
    }

    private function seedExpenses(User $financeUser): void
    {
        foreach ([
            ['approved', 'office_supplies', 85000, 'Finance demo: approved office supplies', 'complete'],
            ['pending', 'travel', 42000, 'Finance demo: pending travel request', 'admin_pending'],
            ['rejected', 'maintenance', 18000, 'Finance demo: rejected maintenance request', 'rejected'],
        ] as [$status, $category, $amount, $description, $approvalStage]) {
            Expense::updateOrCreate(
                ['user_id' => $financeUser->id, 'description' => $description],
                [
                    'amount' => $amount,
                    'category' => $category,
                    'expense_date' => now()->subDays(2)->toDateTimeString(),
                    'payment_method' => 'cash',
                    'status' => $status,
                    'approval_stage' => $approvalStage,
                    'admin_approved_by' => $status === 'approved' ? $financeUser->id : null,
                    'admin_approved_at' => $status === 'approved' ? now()->subDay() : null,
                    'asset_approved_by' => $status === 'approved' ? $financeUser->id : null,
                    'asset_approved_at' => $status === 'approved' ? now()->subDay() : null,
                    'rejected_by' => $status === 'rejected' ? $financeUser->id : null,
                    'rejected_at' => $status === 'rejected' ? now()->subDay() : null,
                    'rejection_reason' => $status === 'rejected' ? 'Demo rejection for workflow testing.' : null,
                    'notes' => 'Seeded by FinanceDemoSeeder.',
                ],
            );
        }
    }

    private function seedBudgets(User $financeUser): void
    {
        foreach ([
            ['Finance Demo Annual Office Supplies', 'office_supplies', 600000, null],
            ['Finance Demo Monthly Travel', 'travel', 150000, now()->month],
        ] as [$name, $category, $amount, $month]) {
            Budget::updateOrCreate(
                [
                    'name' => $name,
                    'fiscal_year' => now()->year,
                    'fiscal_month' => $month,
                ],
                [
                    'category' => $category,
                    'budgeted_amount' => $amount,
                    'user_id' => $financeUser->id,
                    'description' => 'Seeded by FinanceDemoSeeder.',
                    'status' => 'active',
                ],
            );
        }
    }

    private function seedInvoices(User $financeUser, GuardClient $client): void
    {
        $definitions = [
            ['draft', 275000, now()->subDays(1), now()->addDays(29)],
            ['sent', 330000, now()->subDays(5), now()->addDays(25)],
            ['overdue', 190000, now()->subDays(45), now()->subDays(15)],
            ['paid', 410000, now()->subDays(20), now()->subDays(5)],
        ];

        foreach ($definitions as [$status, $amount, $invoiceDate, $dueDate]) {
            $invoiceNumber = 'FIN-DEMO-'.strtoupper($status);
            $invoice = Invoice::updateOrCreate(
                ['invoice_number' => $invoiceNumber],
                [
                    'user_id' => $financeUser->id,
                    'client_id' => $client->id,
                    'client_name' => $client->name,
                    'client_email' => $client->email,
                    'subtotal' => $amount,
                    'tax_amount' => 0,
                    'tax_percentage' => 0,
                    'discount_amount' => 0,
                    'total_amount' => $amount,
                    'invoice_date' => $invoiceDate->toDateTimeString(),
                    'due_date' => $dueDate->toDateTimeString(),
                    'billing_year' => $invoiceDate->year,
                    'billing_month' => $invoiceDate->month,
                    'description' => 'Finance demo invoice for '.strtolower($status).' status.',
                    'status' => $status,
                    'notes' => 'Seeded by FinanceDemoSeeder.',
                ],
            );

            InvoiceLineItem::updateOrCreate(
                ['invoice_id' => $invoice->id, 'description' => 'Finance demo security services'],
                ['quantity' => 1, 'unit_price' => $amount, 'line_total' => $amount],
            );

            if ($status === 'paid') {
                InvoicePayment::updateOrCreate(
                    ['invoice_id' => $invoice->id, 'reference' => 'FIN-DEMO-PAYMENT'],
                    [
                        'amount' => $amount,
                        'payment_date' => $dueDate->toDateString(),
                        'payment_method' => 'bank_transfer',
                        'notes' => 'Finance demo payment.',
                        'recorded_by' => $financeUser->id,
                    ],
                );
            }
        }

        ClientPayment::updateOrCreate(
            ['client_id' => $client->id, 'year' => now()->year, 'month' => now()->month],
            [
                'paid' => true,
                'amount_due' => 410000,
                'amount_paid' => 410000,
                'prepaid_amount' => 0,
            ],
        );
    }

    private function seedRequisitions(User $financeUser, User $requester): void
    {
        $definitions = [
            ['pending_admin', 'Finance demo: pending approval', 125000],
            ['pending_disbursement', 'Finance demo: approved awaiting disbursement', 87000],
            ['disbursed', 'Finance demo: disbursed request', 56000],
            ['rejected', 'Finance demo: rejected request', 32000],
        ];

        foreach ($definitions as [$status, $title, $amount]) {
            Requisition::updateOrCreate(
                ['requested_by' => $financeUser->id, 'title' => $title],
                [
                    'category' => 'office_supplies',
                    'description' => 'Seeded by FinanceDemoSeeder for requisition workflow testing.',
                    'amount' => $amount,
                    'status' => $status,
                    'needed_by' => now()->addDays(7)->toDateString(),
                    'approved_by' => in_array($status, ['pending_disbursement', 'disbursed'], true) ? $requester->id : null,
                    'disbursed_by' => $status === 'disbursed' ? $requester->id : null,
                    'notes_admin' => $status === 'rejected' ? 'Demo rejection.' : null,
                ],
            );
        }

        Requisition::updateOrCreate(
            ['requested_by' => $requester->id, 'title' => 'Finance demo: another employee request'],
            [
                'category' => 'maintenance',
                'description' => 'A request from another user for all-requisitions read-only testing.',
                'amount' => 64000,
                'status' => 'pending_admin',
                'needed_by' => now()->addDays(10)->toDateString(),
            ],
        );
    }

    private function seedPettyCash(User $financeUser): void
    {
        $definitions = [
            ['expense', 'approved', 'office_supplies', 12000, 'Finance demo: approved petty cash expense'],
            ['expense', 'pending', 'transport', 9500, 'Finance demo: pending petty cash expense'],
            ['expense', 'rejected', 'refreshments', 7000, 'Finance demo: rejected petty cash expense'],
            ['replenishment', 'approved', 'other', 100000, 'Finance demo: approved petty cash replenishment'],
        ];

        foreach ($definitions as [$type, $status, $category, $amount, $description]) {
            PettyCashEntry::updateOrCreate(
                ['user_id' => $financeUser->id, 'description' => $description],
                [
                    'date' => now()->toDateString(),
                    'category' => $category,
                    'amount' => $amount,
                    'receipt_number' => 'FIN-DEMO-'.strtoupper(str_replace(' ', '-', $type.'-'.$status)),
                    'vendor' => 'Finance Demo Vendor',
                    'type' => $type,
                    'status' => $status,
                    'approved_by' => $status === 'approved' ? $financeUser->id : null,
                    'approved_at' => $status === 'approved' ? now() : null,
                    'notes' => 'Seeded by FinanceDemoSeeder.',
                ],
            );
        }
    }

    private function seedPayrollProfilesAndRuns(
        User $financeUser,
        User $requester,
        array $demoGuardIds,
        User $hrUser,
        User $operationsUser,
        User $supervisor,
    ): void {
        $start = now()->startOfMonth()->toDateString();
        $end = now()->endOfMonth()->toDateString();
        foreach ([
            [$financeUser, PayrollGroups::OTHER, 700000],
            [$requester, PayrollGroups::SITE_OPERATIONS, 250000],
            [$hrUser, PayrollGroups::SITE_OPERATIONS, 450000],
            [$operationsUser, PayrollGroups::OTHER, 425000],
            [$supervisor, PayrollGroups::SUPERVISORY, 500000],
        ] as [$user, $group, $salary]) {
            PayProfile::updateOrCreate(
                ['payee_type' => 'user', 'payee_id' => $user->id],
                [
                    'payroll_group' => $group,
                    'monthly_salary' => $salary,
                    'overtime_multiplier' => 1.5,
                    'advance_amount' => 0,
                    'absence_deduction_per_day' => 0,
                    'allowances' => [],
                ],
            );
        }

        foreach (PayrollGroups::keys() as $group) {
            $run = PayrollRun::query()
                ->where('created_by', $financeUser->id)
                ->whereDate('period_start', $start)
                ->whereDate('period_end', $end)
                ->where('payroll_group', $group)
                ->first();

            if ($run === null) {
                $run = PayrollRun::create([
                    'created_by' => $financeUser->id,
                    'period_start' => $start,
                    'period_end' => $end,
                    'payroll_group' => $group,
                    'status' => 'draft',
                    'gross_total' => 0,
                    'deductions_total' => 0,
                    'net_total' => 0,
                ]);
            } else {
                $run->update(['status' => 'draft']);
            }

            $payee = match ($group) {
                PayrollGroups::TROOPERS => ['guard', $demoGuardIds['FIN-OPS-001'], 2.5, 1, 15000, 5000],
                PayrollGroups::DOG_HANDLERS => ['guard', $demoGuardIds['FIN-OPS-002'], 1, 0, 15000, 0],
                PayrollGroups::SUPERVISORY => ['guard', $demoGuardIds['FIN-OPS-003'], 1, 0, 15000, 0],
                PayrollGroups::DRIVERS => ['guard', $demoGuardIds['FIN-OPS-004'], 1, 0, 15000, 0],
                PayrollGroups::SITE_OPERATIONS => ['user', $requester->id, 1, 0, 0, 0],
                default => ['user', $financeUser->id, 1, 0, 0, 0],
            };
            [$payeeType, $payeeId, $workedDays, $absentDays, $advance, $absenceDeduction] = $payee;
            $profile = PayProfile::query()
                ->where('payee_type', $payeeType)
                ->where('payee_id', $payeeId)
                ->firstOrFail();
            $dailyRate = (float) $profile->monthly_salary / 31;
            $baseAmount = round($dailyRate * $workedDays, -3);
            $allowances = [
                'task_allowances' => $profile->allowances ?? [],
                'overtime' => 0,
                'manual_additions' => [],
            ];
            $taskAllowanceTotal = array_sum(array_map(
                static fn ($allowance): float => is_numeric($allowance)
                    ? (float) $allowance
                    : (is_array($allowance) ? (float) ($allowance['amount'] ?? 0) : 0),
                $allowances['task_allowances'],
            ));
            $deductions = [
                'advance' => $advance,
                'absence' => $absenceDeduction,
                'manual_deductions' => [],
            ];
            $gross = $baseAmount + $taskAllowanceTotal;
            $net = $gross - $advance - $absenceDeduction;
            $site = null;
            if ($payeeType === 'guard') {
                $assignmentColumn = Schema::hasColumn('guard_assignments', 'is_active') ? 'is_active' : 'active';
                $siteId = DB::table('guard_assignments')
                    ->where('guard_id', $payeeId)
                    ->where($assignmentColumn, true)
                    ->orderByDesc('start_date')
                    ->value('client_site_id');
                $site = $siteId
                    ? ClientSite::with(['client:id,name', 'zone:id,name'])->find($siteId)
                    : null;
            }
            $location = $site ? [[
                'zone_id' => $site->zone_id ? (int) $site->zone_id : null,
                'zone_name' => $site->zone?->name,
                'client_id' => $site->client_id ? (int) $site->client_id : null,
                'client_name' => $site->client?->name,
                'site_id' => $site->id,
                'site_name' => $site->name,
                'days_worked' => $workedDays,
            ]] : [];
            $locationAllocations = (new PayrollLocationAllocator)->allocate(
                $location,
                $workedDays,
                $baseAmount,
                $taskAllowanceTotal,
                $gross - $net,
                $gross,
                $net,
            );

            $run->entries()->updateOrCreate(
                ['payee_type' => $payeeType, 'payee_id' => $payeeId],
                [
                    'base_amount' => $baseAmount,
                    'days_worked' => $workedDays,
                    'holiday_days' => 0,
                    'overtime_days' => 0,
                    'absent_days' => $absentDays,
                    'daily_rate' => $dailyRate,
                    'absence_deduction_per_day' => $profile->absence_deduction_per_day,
                    'allowances' => $allowances,
                    'deductions' => $deductions,
                    'gross' => $gross,
                    'net' => $net,
                    'notes' => 'Seeded by FinanceDemoSeeder. Safe to regenerate.',
                    'location_allocations' => $locationAllocations,
                ],
            );

            $entries = $run->entries()->get(['gross', 'net', 'deductions']);
            $deductionsTotal = $entries->sum(fn ($entry) => (float) ($entry->deductions['advance'] ?? 0)
                + (float) ($entry->deductions['absence'] ?? 0));
            $run->update([
                'gross_total' => $entries->sum(fn ($entry) => (float) $entry->gross),
                'net_total' => $entries->sum(fn ($entry) => (float) $entry->net),
                'deductions_total' => $deductionsTotal,
            ]);
        }
    }
}
