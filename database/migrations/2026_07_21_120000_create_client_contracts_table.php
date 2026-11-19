<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('client_contracts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained('clients')->cascadeOnDelete();
            $table->string('title')->nullable();
            $table->string('contract_file_path')->nullable();
            $table->string('status')->default('draft'); // draft, sent, signed, expired, renewed
            $table->timestamp('sent_at')->nullable();
            $table->timestamp('signed_at')->nullable();
            $table->timestamp('expires_at')->nullable();
            $table->foreignId('renewed_from_id')->nullable()->constrained('client_contracts')->nullOnDelete();
            $table->string('signed_by_name')->nullable();
            $table->string('signed_by_ip')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_contracts');
    }
};
