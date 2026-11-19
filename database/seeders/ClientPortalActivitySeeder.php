<?php

namespace Database\Seeders;

use App\Models\ControlRoomSetting;
use App\Models\User;
use Illuminate\Database\Seeder;

class ClientPortalActivitySeeder extends Seeder
{
    public function run(): void
    {
        $adminUser = User::where('email', 'admin@coinsec.com')->first();
        if (!$adminUser) {
            return;
        }

        $settings = [
            'company_bank_name' => 'National Bank of Malawi',
            'company_bank_account_number' => '1000000000',
            'company_bank_branch' => 'Lilongwe',
            'company_bank_swift' => 'NBMAMWMW',
            'emergency_hotline' => '+265 999 611 711',
        ];

        foreach ($settings as $key => $value) {
            ControlRoomSetting::updateOrCreate(
                ['user_id' => $adminUser->id, 'key' => $key],
                ['value' => $value]
            );
        }
    }
}
