<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * QR Scan Tags: site grouping + scan history - Phase 1.1.
 *
 * The `tags` JSON payload cannot be indexed usefully, so site grouping,
 * period filtering and zone scoping all degrade on it. This migration
 * denormalises the values the control room groups and filters by onto real
 * columns. The JSON payload stays in place: it is what the `ScanTagged`
 * broadcast ships and removing it would be a needless breaking change.
 *
 * Every column is nullable so existing rows survive the change untouched;
 * Migration B fills them.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('scan_tags', function (Blueprint $table) {
            // The grouping key, plus the rollup keys above it.
            $table->foreignId('client_site_id')->nullable()->after('checkpoint_scan_id')
                ->constrained('client_sites')->nullOnDelete();
            $table->foreignId('client_id')->nullable()->after('client_site_id')
                ->constrained('clients')->nullOnDelete();
            $table->foreignId('zone_id')->nullable()->after('client_id')
                ->constrained('zones')->nullOnDelete();
            $table->foreignId('checkpoint_id')->nullable()->after('zone_id')
                ->constrained('checkpoints')->nullOnDelete();
            $table->foreignId('scanned_by')->nullable()->after('checkpoint_id')
                ->constrained('users')->nullOnDelete();

            // The real event time. `tags['scanned_at']` is a string; this is not.
            $table->timestamp('scanned_at')->nullable()->after('scanned_by');
            $table->string('scan_origin', 16)->nullable()->after('scanned_at');

            // Snapshots, so a renamed or deleted site still reads correctly.
            $table->string('site_name')->nullable()->after('scan_origin');
            $table->string('client_name')->nullable()->after('site_name');
            $table->string('location_quality', 16)->nullable()->after('client_name');
            $table->boolean('location_verified')->default(false)->after('location_quality');
            $table->decimal('latitude', 10, 8)->nullable()->after('location_verified');
            $table->decimal('longitude', 11, 8)->nullable()->after('latitude');

            // The primary grouping / period query, then one index per scoping axis.
            $table->index(['client_site_id', 'scanned_at'], 'scan_tags_site_scanned_at_index');
            $table->index(['client_id', 'scanned_at'], 'scan_tags_client_scanned_at_index');
            $table->index(['zone_id', 'scanned_at'], 'scan_tags_zone_scanned_at_index');
            $table->index(['scan_origin', 'scanned_at'], 'scan_tags_origin_scanned_at_index');
            $table->index('checkpoint_id', 'scan_tags_checkpoint_id_index');
            $table->index('scanned_at', 'scan_tags_scanned_at_index');
        });
    }

    public function down(): void
    {
        Schema::table('scan_tags', function (Blueprint $table) {
            // Indexes first: SQLite's rebuild drops them with the columns, but
            // MySQL needs them named away before the columns disappear.
            $table->dropIndex('scan_tags_site_scanned_at_index');
            $table->dropIndex('scan_tags_client_scanned_at_index');
            $table->dropIndex('scan_tags_zone_scanned_at_index');
            $table->dropIndex('scan_tags_origin_scanned_at_index');
            $table->dropIndex('scan_tags_checkpoint_id_index');
            $table->dropIndex('scan_tags_scanned_at_index');

            $table->dropConstrainedForeignId('client_site_id');
            $table->dropConstrainedForeignId('client_id');
            $table->dropConstrainedForeignId('zone_id');
            $table->dropConstrainedForeignId('checkpoint_id');
            $table->dropConstrainedForeignId('scanned_by');

            $table->dropColumn([
                'scanned_at',
                'scan_origin',
                'site_name',
                'client_name',
                'location_quality',
                'location_verified',
                'latitude',
                'longitude',
            ]);
        });
    }
};
