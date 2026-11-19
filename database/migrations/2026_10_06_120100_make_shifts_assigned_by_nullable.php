<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A shift can be assigned by the system, not only by a person.
 *
 * `shifts.assigned_by` was created NOT NULL, which means a roster entry has to
 * name a human. That holds for the roster surfaces - someone clicks assign - but
 * not for the materialised roster, where the rows are written by
 * `GuardShiftScheduler` under a scheduled command with no user in the request.
 * It was already a latent bug: `RosterController::generateShifts` writes
 * `$request->user()?->id`, whose null branch would have violated the constraint.
 *
 * Null now means "generated from the guard's shift pattern".
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('shifts', function (Blueprint $table) {
            $table->foreignId('assigned_by')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('shifts', function (Blueprint $table) {
            $table->foreignId('assigned_by')->nullable(false)->change();
        });
    }
};
