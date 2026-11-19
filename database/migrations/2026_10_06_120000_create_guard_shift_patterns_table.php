<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A guard's standing shift pattern: which shift they work, and where.
 *
 * This is the missing link between the two halves of the roster system. Before
 * this table nothing connected a guard to a *shift*: `guard_assignments` said
 * which site a guard belongs to, `rota_templates` said which weekdays they are
 * off, and `schedule_shifts` described reusable shift patterns with times - but
 * no row said "guard X works the night shift". Every week therefore had to be
 * re-typed into `RosterController::generateShifts`, which is why the roster was
 * a weekly manual chore.
 *
 * With a pattern row present the roster materialises itself: the scheduler walks
 * the calendar, skips the days `RotaResolver` reports as off, resolves the site
 * from `client_site_id` (or the guard's covering `guard_assignments` row when it
 * is null) and writes the `shifts` row if one is not already there.
 *
 * `shift_type` is a string rather than an enum: the `shifts` table's enum was
 * already widened once, and SQLite (the test database) cannot alter an enum in
 * place.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('guard_shift_patterns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('guard_id')->constrained('guards')->cascadeOnDelete();

            // The shift pattern that supplies the working times. A template that
            // has been deleted leaves the pattern without times, so the scheduler
            // reports it and generates nothing rather than inventing hours.
            $table->foreignId('schedule_shift_id')->nullable()->constrained('schedule_shifts')->nullOnDelete();

            // Null means "follow the guard's active assignment", which is the
            // ordinary case: a guard works whichever site they are posted to.
            $table->foreignId('client_site_id')->nullable()->constrained('client_sites')->nullOnDelete();

            $table->string('shift_type')->default('day');
            $table->date('effective_from');
            $table->date('effective_to')->nullable();
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();

            // One active pattern per guard per start date; a re-assignment is a
            // new row with a new effective_from, so the history is kept.
            $table->unique(['guard_id', 'effective_from']);
            $table->index(['is_active', 'effective_from', 'effective_to']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('guard_shift_patterns');
    }
};
