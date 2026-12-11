<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('hr_benefit_enrollments', function (Blueprint $table) {
            $table->foreignId('user_id')
                ->nullable()
                ->after('guard_id')
                ->constrained('users')
                ->nullOnDelete();
            $table->unsignedBigInteger('guard_id')->nullable()->change();
            $table->unique(['hr_benefit_id', 'user_id', 'status']);
        });
    }

    public function down(): void
    {
        if (DB::table('hr_benefit_enrollments')->whereNotNull('user_id')->exists()) {
            throw new RuntimeException(
                'Cannot roll back officer benefit enrollments while any officer enrollment records exist.',
            );
        }

        Schema::table('hr_benefit_enrollments', function (Blueprint $table) {
            $table->dropUnique(['hr_benefit_id', 'user_id', 'status']);
            $table->dropForeign(['user_id']);
            $table->dropColumn('user_id');
            $table->unsignedBigInteger('guard_id')->nullable(false)->change();
        });
    }
};
