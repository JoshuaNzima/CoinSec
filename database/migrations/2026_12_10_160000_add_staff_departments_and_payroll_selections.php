<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table): void {
            $table->string('department')->nullable()->after('employee_id');
        });

        Schema::table('payroll_runs', function (Blueprint $table): void {
            $table->json('payee_ids')->nullable()->after('payee_type');
        });

        Schema::table('payroll_entries', function (Blueprint $table): void {
            $table->string('department')->nullable()->after('payee_id');
        });

        DB::table('payroll_entries')
            ->where('payee_type', 'user')
            ->update([
                'department' => DB::raw(
                    '(select users.department from users where users.id = payroll_entries.payee_id)',
                ),
            ]);
    }

    public function down(): void
    {
        Schema::table('payroll_runs', function (Blueprint $table): void {
            $table->dropColumn('payee_ids');
        });

        Schema::table('payroll_entries', function (Blueprint $table): void {
            $table->dropColumn('department');
        });

        Schema::table('users', function (Blueprint $table): void {
            $table->dropColumn('department');
        });
    }
};
