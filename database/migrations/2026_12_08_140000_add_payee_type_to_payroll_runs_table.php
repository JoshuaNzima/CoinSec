<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('payroll_runs', 'payee_type')) {
            Schema::table('payroll_runs', function (Blueprint $table): void {
                $table->string('payee_type', 12)->nullable()->index();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('payroll_runs', 'payee_type')) {
            Schema::table('payroll_runs', function (Blueprint $table): void {
                $table->dropIndex(['payee_type']);
                $table->dropColumn('payee_type');
            });
        }
    }
};
