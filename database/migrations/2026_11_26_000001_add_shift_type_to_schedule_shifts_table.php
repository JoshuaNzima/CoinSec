<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('schedule_shifts') && !Schema::hasColumn('schedule_shifts', 'shift_type')) {
            Schema::table('schedule_shifts', function (Blueprint $table) {
                $table->string('shift_type')->default('day')->after('name');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('schedule_shifts') && Schema::hasColumn('schedule_shifts', 'shift_type')) {
            Schema::table('schedule_shifts', function (Blueprint $table) {
                $table->dropColumn('shift_type');
            });
        }
    }
};
