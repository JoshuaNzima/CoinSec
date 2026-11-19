<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pay_profiles', function (Blueprint $table) {
            $table->string('payroll_group')->default('other')->index();
        });

        if (Schema::hasTable('guards')) {
            DB::table('pay_profiles')
                ->where('payee_type', 'guard')
                ->whereIn('payee_id', DB::table('guards')->where('employee_role', 'driver')->select('id'))
                ->update(['payroll_group' => 'drivers']);

            DB::table('pay_profiles')
                ->where('payee_type', 'guard')
                ->whereIn('payee_id', DB::table('guards')->whereIn('position', ['sergeant', 'supervisor'])->select('id'))
                ->update(['payroll_group' => 'sergeants_supervisors']);

            DB::table('pay_profiles')
                ->where('payee_type', 'guard')
                ->where('payroll_group', 'other')
                ->update(['payroll_group' => 'troopers']);
        }

        if (Schema::hasTable('model_has_roles') && Schema::hasTable('roles')) {
            $supervisoryUserIds = DB::table('model_has_roles')
                ->whereIn('model_type', ['App\\Models\\User', 'user', 'User'])
                ->whereIn('role_id', DB::table('roles')->whereIn('name', ['sergeant', 'supervisor'])->select('id'))
                ->select('model_id');

            DB::table('pay_profiles')
                ->where('payee_type', 'user')
                ->whereIn('payee_id', $supervisoryUserIds)
                ->update(['payroll_group' => 'sergeants_supervisors']);
        }

        Schema::table('payroll_runs', function (Blueprint $table) {
            $table->string('payroll_group')->default('all')->index();
        });

        Schema::table('payroll_entries', function (Blueprint $table) {
            $table->decimal('days_worked', 6, 2)->default(0);
            $table->decimal('holiday_days', 6, 2)->default(0);
            $table->decimal('overtime_days', 6, 2)->default(0);
            $table->decimal('absent_days', 6, 2)->default(0);
            $table->decimal('daily_rate', 12, 6)->default(0);
            $table->decimal('absence_deduction_per_day', 12, 2)->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('payroll_entries', function (Blueprint $table) {
            $table->dropColumn([
                'days_worked',
                'holiday_days',
                'overtime_days',
                'absent_days',
                'daily_rate',
                'absence_deduction_per_day',
            ]);
        });

        Schema::table('payroll_runs', function (Blueprint $table) {
            $table->dropIndex(['payroll_group']);
            $table->dropColumn('payroll_group');
        });

        Schema::table('pay_profiles', function (Blueprint $table) {
            $table->dropIndex(['payroll_group']);
            $table->dropColumn('payroll_group');
        });
    }
};
