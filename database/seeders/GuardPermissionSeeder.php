<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;

class GuardPermissionSeeder extends Seeder
{
    public function run()
    {
        // Create permissions
        $permissions = [
            'assign_guard_supervisor',
            'view_guard_supervisor',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }
    }
}