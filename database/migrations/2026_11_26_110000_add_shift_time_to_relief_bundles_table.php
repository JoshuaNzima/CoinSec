<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('relief_bundles', function (Blueprint $table) {
            $table->foreignId('schedule_shift_id')
                ->nullable()
                ->after('reliever_guard_id')
                ->constrained('schedule_shifts')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('relief_bundles', function (Blueprint $table) {
            $table->dropConstrainedForeignId('schedule_shift_id');
        });
    }
};
