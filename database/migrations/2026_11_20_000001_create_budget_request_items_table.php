<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('budget_requests', function (Blueprint $table) {
            $table->decimal('requested_amount', 14, 2)->nullable()->after('amount');
        });

        Schema::create('budget_request_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('budget_request_id')->constrained()->cascadeOnDelete();
            $table->string('description');
            $table->decimal('estimated_cost', 14, 2);
            $table->string('priority', 3);
            $table->string('admin_priority', 3)->nullable();
            $table->boolean('accepted')->nullable();
            $table->timestamps();

            $table->index(['budget_request_id', 'accepted']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('budget_request_items');

        Schema::table('budget_requests', function (Blueprint $table) {
            $table->dropColumn('requested_amount');
        });
    }
};
