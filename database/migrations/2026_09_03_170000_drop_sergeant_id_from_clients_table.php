<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * SERGEANT CONSOLIDATION (CP-1): The 'sergeant' Spatie role has been merged into
     * 'supervisor' for scoping purposes. Client.sergeant_id (Guard FK) is eliminated —
     * Client.supervisor_id (User FK) is the sole FK. Drop the legacy column.
     */
    public function up(): void
    {
        if (Schema::hasColumn('clients', 'sergeant_id')) {
            Schema::table('clients', function (Blueprint $table) {
                $table->dropForeign(['sergeant_id']);
                $table->dropColumn('sergeant_id');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (!Schema::hasColumn('clients', 'sergeant_id')) {
            Schema::table('clients', function (Blueprint $table) {
                $table->foreignId('sergeant_id')->nullable()->constrained('guards')->nullOnDelete()->after('supervisor_id');
            });
        }
    }
};
