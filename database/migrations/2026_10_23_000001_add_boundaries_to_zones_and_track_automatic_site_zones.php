<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('zones', function (Blueprint $table) {
            $table->json('boundary')->nullable();
        });

        Schema::table('client_sites', function (Blueprint $table) {
            $table->boolean('zone_auto_assigned')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('client_sites', function (Blueprint $table) {
            $table->dropColumn('zone_auto_assigned');
        });

        Schema::table('zones', function (Blueprint $table) {
            $table->dropColumn('boundary');
        });
    }
};
