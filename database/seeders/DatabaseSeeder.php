<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        // The application uses one consolidated assistant.
        \App\Models\AiAssistantSetting::query()
            ->where('assistant', '!=', 'app-assistant')
            ->update(['enabled' => false]);
        \App\Models\AiAssistantSetting::query()
            ->updateOrCreate(
                ['assistant' => 'app-assistant'],
                [
                    'enabled' => true,
                    'title' => 'AI Assistant',
                    'description' => 'Consolidated assistant for all user interactions',
                ]
            );

        $this->call([
            RolesAndPermissionsSeeder::class,
            AdminUserSeeder::class,
            ModuleSeeder::class,
            SuperAdminSeeder::class,
            ControlRoomOperatorSeeder::class,
            ZoneCommanderSeeder::class,
            CheckpointSeeder::class,
            ModularPermissionsSeeder::class,
            DefaultModulesSeeder::class,
            MarketingAndAssetRolesSeeder::class,
            DocumentCategorySeeder::class,
            AiProvidersSeeder::class,
            AssistantDutiesSeeder::class,
            CompanyOfficeSeeder::class,
            EmergencyContactsSeeder::class,
            FrontOfficeRolesSeeder::class,
            GuardGradeSeeder::class,
            GuardPermissionSeeder::class,
            HelpArticlesSeeder::class,
            IncentiveDefaultsSeeder::class,
            IncentiveProfileSeeder::class,
            RolesAndPermissionsUpdateSeeder::class,
            UpdatedRolesSeeder::class,
        ]);

        if (app()->environment(['local', 'testing'])) {
            if (! User::where('email', 'test@example.com')->exists()) {
                User::factory()->create([
                    'name' => 'Nia Kamanga',
                    'email' => 'test@example.com',
                ]);
            }
            $this->call([
                FinanceDemoSeeder::class,
                OperationalDemoSeeder::class,
                TestScanSeeder::class,
                ClientPortalDemoSeeder::class,
                DemoModuleCoverageSeeder::class,
            ]);
        }
    }
}
