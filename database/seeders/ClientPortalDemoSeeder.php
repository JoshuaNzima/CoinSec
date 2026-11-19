<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Spatie\Permission\Models\Role;

class ClientPortalDemoSeeder extends Seeder
{
    /** Email of the portal user that gets linked to the primary demo client. */
    public const PORTAL_USER_EMAIL = 'client@example.com';

    /** Primary demo client — rich data, linked to the portal user. */
    public const DEMO_CLIENT = 'Satellite City Mall';

    /** Secondary demo client — extra data only (not shown first in the portal). */
    public const DEMO_CLIENT_SECONDARY = 'Capital Office Park';

    public function run(): void
    {
        if (app()->environment('production')) {
            throw new RuntimeException('ClientPortalDemoSeeder must not be run in production.');
        }

        // Ops/billing seeders reference an admin user as reporter/assigner.
        // Ensure one exists so the demo chain is self-sufficient when run
        // standalone (e.g. `db:seed --class=ClientPortalDemoSeeder`).
        $this->ensureAdminUser();

        $this->call(ClientPortalOrganizationSeeder::class);
        $this->call(ClientPortalOpsSeeder::class);
        $this->linkPortalUser();
        $this->call(ClientPortalBillingSeeder::class);
        $this->call(ClientPortalActivitySeeder::class);

        // Loyalty catalogue (rules/tiers/rewards) must exist before the
        // portal's loyalty points story is built on top of it.
        $this->call(LoyaltyProgramSeeder::class);

        // Contract/services/checkpoints enrich the dashboard, sites and
        // monthly-rate computation; they depend on org + billing data.
        $this->call(ClientPortalContractSeeder::class);

        // Loyalty points/redemptions reference paid ClientPayment rows from
        // ClientPortalBillingSeeder, so this runs last.
        $this->call(ClientPortalLoyaltySeeder::class);

        $this->command?->info('Client portal demo data seeded.');
    }

    private function ensureAdminUser(): void
    {
        $user = User::firstOrCreate(
            ['email' => 'admin@coinsec.com'],
            [
                'name' => 'System Administrator',
                'password' => 'password',
                'employee_id' => 'ADM-DEMO-001',
                'phone' => '+265 000 000 001',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $user->assignRole(Role::findOrCreate('admin', 'web'));
    }

    private function linkPortalUser(): void
    {
        $role = Role::findOrCreate('client', 'web');
        $user = User::updateOrCreate(
            ['email' => self::PORTAL_USER_EMAIL],
            [
                'name' => 'Tadala Msiska',
                'password' => 'password',
                'phone' => '+265 000 000 002',
                'employee_id' => 'CLT-DEMO-001',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        $user->assignRole($role);

        $primary = \App\Models\Guards\Client::where('name', self::DEMO_CLIENT)->first();
        $secondary = \App\Models\Guards\Client::where('name', self::DEMO_CLIENT_SECONDARY)->first();

        if ($primary) {
            $this->attachClient($user->id, $primary->id, 'primary');
        }
        if ($secondary) {
            $this->attachClient($user->id, $secondary->id, 'viewer');
        }
    }

    private function attachClient(int $userId, int $clientId, string $role): void
    {
        DB::table('client_user')->updateOrInsert(
            ['client_id' => $clientId, 'user_id' => $userId],
            ['role' => $role, 'updated_at' => now(), 'created_at' => now()]
        );
    }
}
