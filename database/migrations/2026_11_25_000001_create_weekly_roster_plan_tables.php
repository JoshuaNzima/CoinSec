<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('weekly_roster_plans', function (Blueprint $table) {
            $table->id();
            $table->date('week_start');
            $table->foreignId('supervisor_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('published_at')->nullable();
            $table->string('status')->default('draft');
            $table->string('shift_type')->default('day');
            $table->timestamps();

            $table->unique(['week_start', 'supervisor_id', 'shift_type'], 'weekly_roster_plans_week_supervisor_shift_unique');
        });

        Schema::create('weekly_roster_plan_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('weekly_roster_plan_id')
                ->constrained('weekly_roster_plans')
                ->cascadeOnDelete();
            $table->foreignId('guard_id')->constrained('guards')->cascadeOnDelete();
            $table->date('date');
            $table->foreignId('client_site_id')->nullable()->constrained('client_sites')->nullOnDelete();
            $table->string('entry_type')->default('site');
            $table->string('notes', 255)->nullable();
            $table->timestamps();

            $table->unique(
                ['weekly_roster_plan_id', 'guard_id', 'date'],
                'weekly_roster_entries_plan_guard_date_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('weekly_roster_plan_entries');
        Schema::dropIfExists('weekly_roster_plans');
    }
};
