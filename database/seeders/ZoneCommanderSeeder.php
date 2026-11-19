<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Zone;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class ZoneCommanderSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            'zone.view.dashboard',
            'zone.view.clients',
            'zone.view.sites',
            'zone.view.guards',
            'zone.view.supervisors',
            'zone.patrols.scan',
            'zone.attendance.manage',
            'zone.downs.manage',
            'zone.reports.view',
        ];
        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }
        $role = Role::findOrCreate('zone_commander', 'web');
        $role->syncPermissions($permissions);

        $user = User::updateOrCreate(
            ['email' => 'commander@example.com'],
            [
                'name' => 'Madalitso Zulu',
                'password' => bcrypt('password'),
                'employee_id' => 'ZC-DEMO-001',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $zone = Zone::firstOrCreate(
            ['code' => 'lilongwe-central'],
            [
                'name' => 'Lilongwe Central',
                'description' => 'Central Lilongwe operating zone.',
                'status' => 'active',
            ],
        );

        $user->zone_id = $zone->id;
        $user->save();

        $user->assignRole($role);
    }
}
