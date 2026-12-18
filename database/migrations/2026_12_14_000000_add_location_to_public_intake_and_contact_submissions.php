<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('public_intakes', function (Blueprint $table) {
            $table->string('location')->nullable();
        });

        Schema::table('contact_submissions', function (Blueprint $table) {
            $table->string('location')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('contact_submissions', function (Blueprint $table) {
            $table->dropColumn('location');
        });

        Schema::table('public_intakes', function (Blueprint $table) {
            $table->dropColumn('location');
        });
    }
};
