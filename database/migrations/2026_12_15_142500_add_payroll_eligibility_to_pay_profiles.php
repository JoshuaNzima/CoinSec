<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('pay_profiles', function (Blueprint $table) {
            $table->boolean('payroll_eligible')->default(true)->after('payroll_group');
        });
    }

    public function down(): void
    {
        Schema::table('pay_profiles', function (Blueprint $table) {
            $table->dropColumn('payroll_eligible');
        });
    }
};
