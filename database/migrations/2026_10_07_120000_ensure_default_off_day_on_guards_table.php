<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Restore the `default_off_day` column on `guards`.
 *
 * `2025_02_23_160000_add_default_off_day_to_guards` was written against an
 * earlier `guards` table. The table is (re)created later by
 * `2025_09_28_184316_create_guards_table`, so on a fresh database the add
 * migration runs first, finds no table and quietly returns - leaving
 * `default_off_day` missing even though `Guard` fills and casts it and
 * `RotaResolver::getTemplateDayStatus` reads it to decide a guard's weekly day
 * off.
 *
 * This migration runs after the table exists and adds the column if it is
 * absent, mirroring the original definition. It is idempotent, so it is safe on
 * databases that already carry the column.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('guards') || Schema::hasColumn('guards', 'default_off_day')) {
            return;
        }

        Schema::table('guards', function (Blueprint $table) {
            $table->tinyInteger('default_off_day')
                ->nullable()
                ->after('position')
                ->comment('0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat');
        });
    }

    public function down(): void
    {
        // Owned by the original add migration; leave it in place on rollback so
        // we never drop data another migration believes it owns.
    }
};
