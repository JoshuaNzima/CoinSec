<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Supervisor Improvement Plan - Phase 1.1
 *
 * Adds the narrative brief fields the supervisor incident workflow captures at
 * each stage (log -> escalate -> resolve). Every column is nullable, so the
 * existing Control Room and Client Portal read paths are unaffected until a
 * value is written.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('incidents', function (Blueprint $table) {
            if (!Schema::hasColumn('incidents', 'cause')) {
                $table->text('cause')->nullable()->after('description');
            }

            if (!Schema::hasColumn('incidents', 'action_plan')) {
                $table->text('action_plan')->nullable()->after('cause');
            }

            if (!Schema::hasColumn('incidents', 'escalation_brief')) {
                $table->text('escalation_brief')->nullable()->after('action_plan');
            }

            if (!Schema::hasColumn('incidents', 'resolution_summary')) {
                $table->text('resolution_summary')->nullable()->after('escalation_brief');
            }

            if (!Schema::hasColumn('incidents', 'logged_at')) {
                $table->timestamp('logged_at')->nullable()->after('resolved_by');
            }
        });
    }

    public function down(): void
    {
        Schema::table('incidents', function (Blueprint $table) {
            $columns = ['cause', 'action_plan', 'escalation_brief', 'resolution_summary', 'logged_at'];

            foreach ($columns as $column) {
                if (Schema::hasColumn('incidents', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
