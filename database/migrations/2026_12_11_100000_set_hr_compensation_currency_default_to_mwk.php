<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('hr_salary_bands', function (Blueprint $table) {
            $table->string('currency', 8)->default('MWK')->change();
        });

        Schema::table('hr_comp_changes', function (Blueprint $table) {
            $table->string('currency', 8)->default('MWK')->change();
        });
    }

    public function down(): void
    {
        Schema::table('hr_salary_bands', function (Blueprint $table) {
            $table->string('currency', 8)->default('USD')->change();
        });

        Schema::table('hr_comp_changes', function (Blueprint $table) {
            $table->string('currency', 8)->default('USD')->change();
        });
    }
};
