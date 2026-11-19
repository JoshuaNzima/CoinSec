<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Restore the `position` and `reports_to_guard_id` columns on `guards`.
 *
 * `2025_02_23_150000_add_guard_position_and_hierarchy` was written against an
 * earlier `guards` table. The table is (re)created later by
 * `2025_09_28_184316_create_guards_table`, so on a fresh database the add
 * migration runs first, finds no table and quietly returns - leaving `position`
 * and `reports_to_guard_id` missing even though the model, its
 * supervisor/sergeant/leader scopes and `isLeader()` all depend on them.
 *
 * This migration runs after the table exists and adds whatever is still absent,
 * mirroring the original column definitions. It is idempotent, so it is safe on
 * databases that already carry the columns.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('guards')) {
            return;
        }

        Schema::table('guards', function (Blueprint $table) {
            if (!Schema::hasColumn('guards', 'position')) {
                $table->enum('position', ['guard', 'supervisor', 'sergeant'])
                    ->default('guard')
                    ->after('status');
            }

            if (!Schema::hasColumn('guards', 'reports_to_guard_id')) {
                $table->foreignId('reports_to_guard_id')
                    ->nullable()
                    ->constrained('guards')
                    ->nullOnDelete()
                    ->after('supervisor_id');

                $table->index('reports_to_guard_id');
            }
        });
    }

    public function down(): void
    {
        // Columns are owned by the original add migration; leave them in place
        // on rollback so we never drop data another migration believes it owns.
    }
};
