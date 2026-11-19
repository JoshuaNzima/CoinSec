<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * A K9 unit sent somewhere for a period - a site patrol or a client event.
 *
 * Both targets are nullable because a deployment can be booked against a site,
 * against a one-off event, or against neither (a training deployment), and the
 * unit should not be forced to invent a site to record one.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('k9_deployments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('k9_dog_id')->nullable()->constrained('k9_dogs')->nullOnDelete();
            $table->foreignId('k9_handler_id')->nullable()->constrained('k9_handlers')->nullOnDelete();
            $table->foreignId('client_site_id')->nullable()->constrained('client_sites')->nullOnDelete();
            $table->foreignId('client_event_id')->nullable()->constrained('client_events')->nullOnDelete();
            $table->string('location')->nullable();
            $table->dateTime('starts_at');
            $table->dateTime('ends_at')->nullable();
            $table->string('status')->default('planned'); // planned,active,completed,cancelled
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            // The dashboard counts "this month" and the list sorts newest first,
            // so the start date is the index that matters.
            $table->index('starts_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('k9_deployments');
    }
};
