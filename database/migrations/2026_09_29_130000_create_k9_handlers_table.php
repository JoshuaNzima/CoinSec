<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * K9 handlers - the people who work the dogs.
 *
 * Kept separate from `users` on purpose: a handler is an operational record
 * (rank, contact, availability) that outlives a login, and the unit needs to
 * track a handler who does not have a system account.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('k9_handlers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('phone')->nullable();
            $table->string('email')->nullable();
            $table->string('rank')->nullable(); // handler, senior_handler, unit_lead
            $table->string('status')->default('active'); // active,on_leave,inactive
            $table->date('joined_at')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('k9_handlers');
    }
};
