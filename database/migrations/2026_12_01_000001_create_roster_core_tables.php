<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Phase 1 of the shift & scheduling rebuild: the data the roster is generated from.
 *
 * Additive only. The old pattern / rota / relief-bundle tables are left alone and
 * keep working until the cutover; nothing here changes an existing table except
 * one nullable column on `shifts`.
 */
return new class extends Migration
{
    public function up(): void
    {
        // What a site needs, per shift. Two default rows (day, night) plus optional
        // dated rows for special requests that expire by themselves.
        Schema::create('site_shift_requirements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_site_id')->constrained('client_sites')->cascadeOnDelete();
            $table->foreignId('schedule_shift_id')->constrained('schedule_shifts');
            $table->unsignedSmallInteger('guards_required')->default(0);
            $table->date('starts_on')->nullable();
            $table->date('ends_on')->nullable();
            // False for rows seeded from legacy data until an operator saves them.
            $table->boolean('confirmed')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['client_site_id', 'schedule_shift_id'], 'ssr_site_shift_idx');
        });

        // The one weekly schedule a permanent guard works: a post (site + shift) and
        // one weekly off day. Changing it closes this row and opens a new one.
        Schema::create('guard_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('guard_id')->constrained('guards');
            $table->foreignId('client_site_id')->constrained('client_sites');
            $table->foreignId('schedule_shift_id')->constrained('schedule_shifts');
            // ISO weekday: 1 = Monday ... 7 = Sunday. Null means no weekly off day.
            $table->unsignedTinyInteger('off_weekday')->nullable();
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['guard_id', 'effective_from'], 'gs_guard_from_idx');
            $table->index(['client_site_id', 'schedule_shift_id'], 'gs_site_shift_idx');
        });

        // A reliever and the permanent guards whose off days they cover.
        Schema::create('relief_groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->foreignId('reliever_guard_id')->constrained('guards');
            $table->foreignId('schedule_shift_id')->constrained('schedule_shifts');
            $table->foreignId('zone_id')->nullable()->constrained('zones')->nullOnDelete();
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('relief_group_members', function (Blueprint $table) {
            $table->id();
            $table->foreignId('relief_group_id')->constrained('relief_groups')->cascadeOnDelete();
            $table->foreignId('guard_id')->constrained('guards');
            $table->timestamps();

            // A guard is relieved by at most one reliever.
            $table->unique('guard_id', 'rgm_guard_unique');
        });

        // Anything unusual on a specific date: leave, an extra shift, or a standby
        // covering an absent guard's post.
        Schema::create('schedule_exceptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('guard_id')->constrained('guards');
            $table->date('date');
            $table->string('type', 20); // leave | extra | cover
            $table->foreignId('client_site_id')->nullable()->constrained('client_sites');
            $table->foreignId('schedule_shift_id')->nullable()->constrained('schedule_shifts');
            $table->foreignId('covers_guard_id')->nullable()->constrained('guards');
            $table->string('reason')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['date', 'guard_id'], 'se_date_guard_idx');
        });

        // For a relief or cover shift: whose post this person is working.
        if (! Schema::hasColumn('shifts', 'relief_for_guard_id')) {
            Schema::table('shifts', function (Blueprint $table) {
                $table->unsignedBigInteger('relief_for_guard_id')->nullable()->after('guard_id');
                $table->index('relief_for_guard_id', 'shifts_relief_for_idx');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('shifts', 'relief_for_guard_id')) {
            Schema::table('shifts', function (Blueprint $table) {
                $table->dropIndex('shifts_relief_for_idx');
                $table->dropColumn('relief_for_guard_id');
            });
        }

        Schema::dropIfExists('schedule_exceptions');
        Schema::dropIfExists('relief_group_members');
        Schema::dropIfExists('relief_groups');
        Schema::dropIfExists('guard_schedules');
        Schema::dropIfExists('site_shift_requirements');
    }
};
