<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The handler a dog works with, plus the profile fields the roster screen
 * needs. `handler_id` is nullable because a dog can be unassigned - between
 * handlers, or in training - and a nullable FK is how the UI tells "no handler"
 * from "handler deleted".
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('k9_dogs', function (Blueprint $table) {
            $table->foreignId('handler_id')->nullable()->after('status')
                ->constrained('k9_handlers')->nullOnDelete();
            $table->string('registration_number')->nullable()->after('breed');
            $table->string('sex')->nullable()->after('registration_number'); // male,female
            $table->date('joined_at')->nullable()->after('dob');
        });
    }

    public function down(): void
    {
        Schema::table('k9_dogs', function (Blueprint $table) {
            $table->dropConstrainedForeignId('handler_id');
            $table->dropColumn(['registration_number', 'sex', 'joined_at']);
        });
    }
};
