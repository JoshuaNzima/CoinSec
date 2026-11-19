<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Records which client a lead became, and when.
     *
     * Both columns are nullable and additive, so leads that predate the
     * conversion feature are untouched and the pipeline can still tell a
     * converted lead from one that was merely marked converted by hand.
     *
     * Deliberately no `constrained()`. On SQLite - the configured driver -
     * adding a foreign key to an *existing* table makes Laravel rebuild the
     * table from scratch using only the columns named in this migration:
     *
     *     create table "__temp__leads" ("converted_client_id" integer, ...)
     *     drop table "leads"
     *     alter table "__temp__leads" rename to "leads"
     *
     * That drops `id`, `name`, `email`, `phone`, `source`, `status`, `score`,
     * `assigned_to`, `campaign_id`, `notes` and both timestamps - and every
     * row with them. Replayed against a copy of the database it reduced the
     * table from 12 columns to 2. The link is therefore enforced in the
     * application (`Lead::convertedClient`) rather than by a database foreign
     * key, and `converted_client_id` keeps a plain index instead.
     */
    public function up(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->unsignedBigInteger('converted_client_id')->nullable()->after('campaign_id');
            $table->timestamp('converted_at')->nullable()->after('converted_client_id');

            $table->index('converted_client_id');
        });
    }

    public function down(): void
    {
        Schema::table('leads', function (Blueprint $table) {
            $table->dropIndex(['converted_client_id']);
            $table->dropColumn(['converted_client_id', 'converted_at']);
        });
    }
};
