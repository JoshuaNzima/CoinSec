<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('invoice_line_items', function (Blueprint $table): void {
            $table->boolean('price_includes_vat')->default(false)->after('tax_category');
        });
    }

    public function down(): void
    {
        Schema::table('invoice_line_items', function (Blueprint $table): void {
            $table->dropColumn('price_includes_vat');
        });
    }
};
