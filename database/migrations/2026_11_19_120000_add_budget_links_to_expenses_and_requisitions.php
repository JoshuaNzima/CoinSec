<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->foreignId('budget_id')->nullable()->after('id')->constrained()->restrictOnDelete();
            $table->foreignId('requisition_id')->nullable()->after('budget_id')->constrained()->nullOnDelete();
            $table->foreignId('petty_cash_entry_id')->nullable()->after('requisition_id')->unique()->constrained()->nullOnDelete();
        });

        Schema::table('requisitions', function (Blueprint $table) {
            $table->foreignId('budget_id')->nullable()->after('id')->constrained()->restrictOnDelete();
        });

        Schema::table('petty_cash_entries', function (Blueprint $table) {
            $table->foreignId('budget_id')->nullable()->after('id')->constrained()->restrictOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('expenses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('requisition_id');
            $table->dropUnique(['petty_cash_entry_id']);
            $table->dropConstrainedForeignId('petty_cash_entry_id');
            $table->dropConstrainedForeignId('budget_id');
        });

        Schema::table('requisitions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('budget_id');
        });

        Schema::table('petty_cash_entries', function (Blueprint $table) {
            $table->dropConstrainedForeignId('budget_id');
        });
    }
};
