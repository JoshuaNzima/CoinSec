<?php

namespace Tests\Feature;

use App\Models\Guards\Guard;
use App\Models\PayrollRun;
use App\Models\User;
use App\Models\Zone;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class ProfilePayslipsTest extends TestCase
{
    use RefreshDatabase;

    public function test_my_profile_dashboard_includes_employment_details(): void
    {
        $user = User::factory()->create([
            'employee_id' => 'PROFILE-SELF-001',
            'department' => 'Operations',
        ]);

        $this->actingAs($user)
            ->get(route('profile.dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Profile/Dashboard')
                ->where('user.employee_id', 'PROFILE-SELF-001')
                ->where('user.department', 'Operations')
                ->has('user.created_at')
            );
    }

    public function test_zone_commander_profile_uses_the_assigned_zone_for_account_details(): void
    {
        $zone = Zone::create(['name' => 'North Zone', 'code' => 'NORTH']);
        $user = User::factory()->create(['zone_id' => $zone->id]);
        $user->assignRole(Role::findOrCreate('zone_commander', 'web'));

        $this->actingAs($user)
            ->get(route('zone.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('ZoneCommander/Profile')
                ->where('zones.0.id', $zone->id)
                ->where('zones.0.site_count', 0)
                ->where('stats.total_zones', 1)
            );
    }

    public function test_zone_commander_profile_handles_no_assigned_zone(): void
    {
        $user = User::factory()->create();
        $user->assignRole(Role::findOrCreate('zone_commander', 'web'));

        $this->actingAs($user)
            ->get(route('zone.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('ZoneCommander/Profile')
                ->has('zones', 0)
                ->where('stats.total_zones', 0)
                ->where('stats.total_guards', 0)
            );
    }

    public function test_users_can_list_their_approved_payslips_and_download_their_own_pdf(): void
    {
        $user = User::factory()->create(['employee_id' => 'EMP-SELF-001']);
        $otherUser = User::factory()->create();
        $run = $this->createRun($user, 'approved');
        $entry = $run->entries()->create([
            'payee_type' => 'user',
            'payee_id' => $user->id,
            'base_amount' => 100000,
            'allowances' => [],
            'deductions' => [],
            'gross' => 100000,
            'net' => 95000,
        ]);
        $run->entries()->create([
            'payee_type' => 'user',
            'payee_id' => $otherUser->id,
            'base_amount' => 80000,
            'allowances' => [],
            'deductions' => [],
            'gross' => 80000,
            'net' => 76000,
        ]);
        $this->createRun($user, 'draft')->entries()->create([
            'payee_type' => 'user',
            'payee_id' => $user->id,
            'base_amount' => 50000,
            'allowances' => [],
            'deductions' => [],
            'gross' => 50000,
            'net' => 48000,
        ]);

        $this->actingAs($user)
            ->getJson(route('profile.payslips'))
            ->assertOk()
            ->assertJsonCount(1, 'payslips')
            ->assertJsonPath('payslips.0.id', $entry->id)
            ->assertJsonPath('payslips.0.net', 95000);

        $response = $this->get(route('profile.payslips.download', $entry));
        $response->assertOk()
            ->assertHeader('Content-Type', 'application/pdf')
            ->assertHeader('Content-Disposition', 'attachment; filename="payslip-'.$run->id.'-'.$entry->id.'.pdf"');
        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_guards_can_access_payslips_linked_by_their_employee_id(): void
    {
        $user = User::factory()->create(['employee_id' => 'GUARD-SELF-001']);
        $user->assignRole(Role::findOrCreate('guard', 'web'));
        $guard = Guard::create([
            'employee_id' => 'GUARD-SELF-001',
            'name' => 'Self Service Guard',
            'hire_date' => '2025-01-01',
        ]);
        $run = $this->createRun($user, 'approved');
        $entry = $run->entries()->create([
            'payee_type' => 'guard',
            'payee_id' => $guard->id,
            'base_amount' => 70000,
            'allowances' => [],
            'deductions' => [],
            'gross' => 70000,
            'net' => 66000,
        ]);

        $this->actingAs($user)
            ->get(route('guard.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Guards/Profile')
                ->where('user.employee_id', 'GUARD-SELF-001')
            );

        $this->actingAs($user)
            ->getJson(route('profile.payslips'))
            ->assertOk()
            ->assertJsonPath('payslips.0.id', $entry->id);

        $this->get(route('profile.payslips.download', $entry))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');
    }

    public function test_users_cannot_download_another_employees_payslip(): void
    {
        $owner = User::factory()->create();
        $viewer = User::factory()->create();
        $run = $this->createRun($owner, 'approved');
        $entry = $run->entries()->create([
            'payee_type' => 'user',
            'payee_id' => $owner->id,
            'base_amount' => 100000,
            'allowances' => [],
            'deductions' => [],
            'gross' => 100000,
            'net' => 95000,
        ]);

        $this->actingAs($viewer)
            ->get(route('profile.payslips.download', $entry))
            ->assertNotFound();
    }

    private function createRun(User $creator, string $approvalStatus): PayrollRun
    {
        return PayrollRun::create([
            'period_start' => '2026-10-01',
            'period_end' => '2026-10-31',
            'status' => $approvalStatus === 'approved' ? 'processed' : 'draft',
            'approval_status' => $approvalStatus,
            'payment_status' => 'paid',
            'gross_total' => 100000,
            'deductions_total' => 5000,
            'net_total' => 95000,
            'created_by' => $creator->id,
        ]);
    }
}
