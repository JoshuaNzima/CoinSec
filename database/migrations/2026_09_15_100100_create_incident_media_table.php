<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Supervisor Improvement Plan - Phase 1.2
 *
 * One row per uploaded file attached to an incident. Files are grouped by the
 * workflow stage they were captured at (logged / escalated / resolved) and may
 * be an image or a video. Rows cascade with the incident so deleting an
 * incident never leaves orphaned files behind in the database.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('incident_media', function (Blueprint $table) {
            $table->id();

            $table->foreignId('incident_id')
                ->constrained('incidents')
                ->cascadeOnDelete();

            $table->foreignId('uploader_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            $table->enum('stage', ['logged', 'escalated', 'resolved'])->default('logged');
            $table->enum('type', ['image', 'video'])->default('image');

            $table->string('path');
            $table->string('original_name')->nullable();
            $table->string('mime')->nullable();
            $table->unsignedBigInteger('size')->nullable();
            $table->string('caption')->nullable();

            $table->timestamps();

            $table->index(['incident_id', 'stage']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('incident_media');
    }
};


