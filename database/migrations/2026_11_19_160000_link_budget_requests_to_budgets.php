<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('budget_requests', function (Blueprint $table) {
            $table->foreignId('budget_id')
                ->nullable()
                ->unique()
                ->after('released_by')
                ->constrained('budgets')
                ->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('budget_requests', function (Blueprint $table) {
            $table->dropUnique(['budget_id']);
            $table->dropConstrainedForeignId('budget_id');
        });
    }
};
