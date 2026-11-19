<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guard_coverage_assignments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('covered_guard_id')->constrained('guards')->cascadeOnDelete();
            $table->foreignId('covering_guard_id')->constrained('guards')->cascadeOnDelete();
            $table->foreignId('client_site_id')->nullable()->constrained('client_sites')->nullOnDelete();
            $table->foreignId('shift_id')->nullable()->constrained('shifts')->nullOnDelete();
            $table->foreignId('assigned_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('date');
            $table->string('coverage_type')->default('standby');
            $table->string('status')->default('scheduled');
            $table->timestamps();

            $table->unique(['covered_guard_id', 'date', 'coverage_type'], 'guard_coverage_target_date_type_unique');
            $table->index(['covering_guard_id', 'date']);
            $table->index(['client_site_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guard_coverage_assignments');
    }
};
