<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('support_ticket_replies', function (Blueprint $table) {
            $table->string('payment_proof_path')->nullable();
            $table->string('payment_proof_name')->nullable();
            $table->string('payment_proof_mime_type')->nullable();
            $table->unsignedBigInteger('payment_proof_size')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('support_ticket_replies', function (Blueprint $table) {
            $table->dropColumn([
                'payment_proof_path',
                'payment_proof_name',
                'payment_proof_mime_type',
                'payment_proof_size',
            ]);
        });
    }
};
