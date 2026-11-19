<?php

namespace Database\Seeders;

use App\Models\Guards\Client;
use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Zone;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ClientPortalOrganizationSeeder extends Seeder
{
    /** Copy from ClientPortalDemoSeeder to keep one source of truth. */
    public const DEMO_CLIENT = 'Satellite City Mall';
    public const DEMO_CLIENT_SECONDARY = 'Capital Office Park';

    public function run(): void
    {
        $zones = $this->seedZones();

        $this->seedClient(self::DEMO_CLIENT, [
            'contact_person' => 'Thoko Banda',
            'phone' => '+265 000 300 001',
            'email' => 'thoko.banda@example.com',
            'address' => 'M1 Road, Lilongwe, Malawi',
            'status' => 'active',
            'contract_start_date' => now()->subMonths(10)->startOfMonth(),
            'contract_end_date' => now()->addMonths(14)->endOfMonth(),
            'billing_start_date' => now()->subMonths(10)->startOfMonth(),
            'monthly_rate' => 495000.00,
            'notes' => 'Demo client for the client portal — 3 sites, 5 assigned guards.',
            'supervisor_id' => $this->adminUser(),
        ], [
            [
                'name' => 'Satellite City Mall — Main Mall',
                'address' => 'Satellite City Mall, Main Building, M1 Road, Lilongwe',
                'contact_person' => 'Thoko Banda',
                'phone' => '+265 000 300 001',
                'latitude' => -13.9671,
                'longitude' => 33.7878,
                'special_instructions' => 'Primary access gate for shoppers. Escort cash-collection runs.',
                'required_guards' => 3,
                'services_requested' => 'armed response, access control, patrol',
                'status' => 'active',
                'site_type' => 'commercial',
                'zone_id' => $zones['zone_1'],
            ],
            [
                'name' => 'Satellite City Mall — Car Park',
                'address' => 'Satellite City Mall, Parking Lot A, M1 Road, Lilongwe',
                'contact_person' => 'Thoko Banda',
                'phone' => '+265 000 300 001',
                'latitude' => -13.9679,
                'longitude' => 33.7869,
                'special_instructions' => 'CCTV monitored. Check vehicles against the parking permit register.',
                'required_guards' => 1,
                'services_requested' => 'access control, patrol',
                'status' => 'active',
                'site_type' => 'commercial',
                'zone_id' => $zones['zone_1'],
            ],
            [
                'name' => 'Satellite City Mall — Fuel Station',
                'address' => 'Satellite City Mall Forecourt, M1 Road, Lilongwe',
                'contact_person' => 'Thoko Banda',
                'phone' => '+265 000 300 001',
                'latitude' => -13.9667,
                'longitude' => 33.7887,
                'special_instructions' => 'Cash handling present. Two-man rule for cash pickups. Fire watch duties on fuel offloads.',
                'required_guards' => 1,
                'services_requested' => 'armed response, access control',
                'status' => 'active',
                'site_type' => 'commercial',
                'zone_id' => $zones['zone_1'],
            ],
        ], [
            [
                'name' => 'Satellite City Mall — Warehouse',
                'address' => 'Satellite City Mall, Warehouse Block B, M1 Road, Lilongwe',
                'contact_person' => 'Thoko Banda',
                'phone' => '+265 000 300 001',
                'latitude' => -13.9658,
                'longitude' => 33.7898,
                'special_instructions' => 'Stockroom. Log all deliveries and dispatches. Escort auditors on stock takes.',
                'required_guards' => 1,
                'services_requested' => 'access control, patrol',
                'status' => 'inactive',
                'site_type' => 'commercial',
                'zone_id' => $zones['zone_1'],
            ],
        ]);

        $this->seedClient(self::DEMO_CLIENT_SECONDARY, [
            'contact_person' => 'Tadala Msiska',
            'phone' => '+265 000 300 002',
            'email' => 'tadala.msiska@example.com',
            'address' => 'City Centre, Lilongwe, Malawi',
            'status' => 'active',
            'contract_start_date' => now()->subMonths(4)->startOfMonth(),
            'contract_end_date' => now()->addMonths(20)->endOfMonth(),
            'billing_start_date' => now()->subMonths(4)->startOfMonth(),
            'monthly_rate' => 240000.00,
            'notes' => 'Office park with a single active site. Linked as a viewer account.',
            'supervisor_id' => $this->adminUser(),
        ], [
            [
                'name' => 'Capital Office Park — Towers',
                'address' => 'Capital Office Park, Tower A & B, City Centre, Lilongwe',
                'contact_person' => 'Tadala Msiska',
                'phone' => '+265 000 300 002',
                'latitude' => -13.9539,
                'longitude' => 33.7867,
                'special_instructions' => 'Visitor passes to be issued at the front desk. Overnight access by approval only.',
                'required_guards' => 2,
                'services_requested' => 'access control, patrol',
                'status' => 'active',
                'site_type' => 'commercial',
                'zone_id' => $zones['zone_2'],
            ],
        ], [
            [
                'name' => 'Capital Office Park — Annex',
                'address' => 'Capital Office Park, Annex Block, City Centre, Lilongwe',
                'contact_person' => 'Tadala Msiska',
                'phone' => '+265 000 300 002',
                'latitude' => -13.9531,
                'longitude' => 33.7857,
                'special_instructions' => 'Current seat of operations; secure storage room accessible only with manager key.',
                'required_guards' => 1,
                'services_requested' => 'access control',
                'status' => 'inactive',
                'site_type' => 'commercial',
                'zone_id' => $zones['zone_2'],
            ],
        ]);

        $this->seedGuards();
        $this->seedAssignments();
    }

    private function seedZones(): array
    {
        $zones = [
            'zone_1' => 'Lilongwe Central',
            'zone_2' => 'Lilongwe City Centre',
        ];

        $ids = [];
        foreach ($zones as $key => $name) {
            $zone = Zone::firstOrCreate(['code' => Str::slug($name)],[
                'name' => $name,
                'description' => "Demo zone for {$name}.",
                'status' => 'active',
                'required_guard_count' => 0,
                'target_sites_count' => 0,
            ]);
            $ids[$key] = $zone->id;
        }

        return $ids;
    }

    private function seedClient(string $name, array $defaults, array $activeSites, array $inactiveSites): void
    {
        $client = Client::firstOrCreate(['name' => $name], $defaults);
        $client->update($defaults);

        foreach (array_merge($activeSites, $inactiveSites) as $siteData) {
            ClientSite::updateOrCreate(
                ['client_id' => $client->id, 'name' => $siteData['name']],
                $siteData
            );
        }
    }

    private function seedGuards(): void
    {
        // `position` and `guard_type` are not guaranteed to exist on every
        // schema (migration ordering), so only write columns that exist.
        $guardColumns = Schema::getColumnListing('guards');

        $guards = [
            [
                'employee_id' => 'G-DEMO-001',
                'name' => 'Joseph Kamanga',
                'phone' => '+265 000 400 001',
                'email' => 'joseph.kamanga@example.com',
                'status' => 'active',
                'position' => 'sergeant',
                'hire_date' => now()->subMonths(24),
                'guard_type' => 'uniformed',
            ],
            [
                'employee_id' => 'G-DEMO-002',
                'name' => 'Lydia Mwale',
                'phone' => '+265 000 400 002',
                'email' => 'lydia.mwale@example.com',
                'status' => 'active',
                'position' => 'guard',
                'hire_date' => now()->subMonths(18),
                'guard_type' => 'uniformed',
            ],
            [
                'employee_id' => 'G-DEMO-003',
                'name' => 'Chisomo Phiri',
                'phone' => '+265 000 400 003',
                'email' => 'chisomo.phiri@example.com',
                'status' => 'active',
                'position' => 'guard',
                'hire_date' => now()->subMonths(12),
                'guard_type' => 'uniformed',
            ],
            [
                'employee_id' => 'G-DEMO-004',
                'name' => 'Tionge Banda',
                'phone' => '+265 000 400 004',
                'email' => 'tionge.banda@example.com',
                'status' => 'active',
                'position' => 'guard',
                'hire_date' => now()->subMonths(9),
                'guard_type' => 'uniformed',
            ],
            [
                'employee_id' => 'G-DEMO-005',
                'name' => 'Blessings Nyirenda',
                'phone' => '+265 000 400 005',
                'email' => 'blessings.nyirenda@example.com',
                'status' => 'active',
                'position' => 'guard',
                'hire_date' => now()->subMonths(6),
                'guard_type' => 'uniformed',
            ],
        ];

        foreach ($guards as $guardData) {
            $guardData = array_filter(
                $guardData,
                fn ($value, $key) => in_array($key, $guardColumns, true),
                ARRAY_FILTER_USE_BOTH
            );

            Guard::updateOrCreate(
                ['employee_id' => $guardData['employee_id']],
                $guardData
            );
        }
    }

    private function seedAssignments(): void
    {
        $client = Client::where('name', self::DEMO_CLIENT)->first();
        if (!$client) {
            return;
        }

        $sites = $client->sites()->where('status', 'active')->get()->keyBy('name');
        $guards = Guard::whereIn('employee_id', [
            'G-DEMO-001', 'G-DEMO-002', 'G-DEMO-003', 'G-DEMO-004', 'G-DEMO-005',
        ])->get()->keyBy('employee_id');

        $adminUserId = $this->adminUser();

        $assignments = [
            'G-DEMO-001' => 'Satellite City Mall — Main Mall',
            'G-DEMO-002' => 'Satellite City Mall — Main Mall',
            'G-DEMO-003' => 'Satellite City Mall — Main Mall',
            'G-DEMO-004' => 'Satellite City Mall — Car Park',
            'G-DEMO-005' => 'Satellite City Mall — Fuel Station',
        ];

        foreach ($assignments as $employeeId => $siteName) {
            $guard = $guards->get($employeeId);
            $site = $sites->get($siteName);
            if (!$guard || !$site) {
                continue;
            }

            $column = $this->assignmentColumn();

            \App\Models\Guards\GuardAssignment::withoutEvents(function () use ($guard, $site, $adminUserId, $column) {
                $existing = \App\Models\Guards\GuardAssignment::query()
                    ->where('guard_id', $guard->id)
                    ->where('client_site_id', $site->id)
                    ->first();

                if ($existing) {
                    $existing->update([
                        $column => true,
                        'assigned_by' => $adminUserId,
                        'start_date' => now()->subMonths(2)->toDateString(),
                        'end_date' => null,
                        'assignment_type' => 'permanent',
                    ]);
                    return;
                }

                \App\Models\Guards\GuardAssignment::create([
                    'guard_id' => $guard->id,
                    'client_site_id' => $site->id,
                    'assigned_by' => $adminUserId,
                    'start_date' => now()->subMonths(2)->toDateString(),
                    'end_date' => null,
                    'assignment_type' => 'permanent',
                    $column => true,
                    'notes' => 'Demo assignment for client portal testing.',
                ]);
            });
        }
    }

    /**
     * guard_assignments uses `is_active` in models/controllers but the base
     * migration created `active`. Adapt to whatever column the live schema has.
     */
    private function assignmentColumn(): string
    {
        return Schema::hasColumn('guard_assignments', 'is_active') ? 'is_active' : 'active';
    }

    private function adminUser(): ?int
    {
        return DB::table('users')->where('email', 'admin@coinsec.com')->value('id');
    }
}
