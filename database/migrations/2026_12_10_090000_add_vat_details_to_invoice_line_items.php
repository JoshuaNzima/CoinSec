<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('invoice_line_items', function (Blueprint $table): void {
            $table->string('tax_category')->nullable()->after('line_total');
            $table->decimal('tax_rate', 5, 2)->nullable()->after('tax_category');
            $table->decimal('tax_amount', 12, 2)->nullable()->after('tax_rate');
        });
    }

    public function down(): void
    {
        Schema::table('invoice_line_items', function (Blueprint $table): void {
            $table->dropColumn(['tax_category', 'tax_rate', 'tax_amount']);
        });
    }
};
