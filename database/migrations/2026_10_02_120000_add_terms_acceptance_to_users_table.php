<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Records which Terms-of-Use version a user accepted, and when.
 *
 * Only the registration form enforces agreement today, but storing it on the
 * user means the portal can later re-prompt after the terms materially change
 * (compare `terms_version` against the current `terms_version` setting).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'terms_accepted_at')) {
                $table->timestamp('terms_accepted_at')->nullable()->after('avatar_path');
            }
            if (!Schema::hasColumn('users', 'terms_version')) {
                $table->string('terms_version')->nullable()->after('terms_accepted_at');
            }
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'terms_version')) {
                $table->dropColumn('terms_version');
            }
            if (Schema::hasColumn('users', 'terms_accepted_at')) {
                $table->dropColumn('terms_accepted_at');
            }
        });
    }
};
