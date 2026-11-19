<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_contracts', function (Blueprint $table) {
            // Whether the contract auto-renews for another term on expiry
            // (per the standard agreement: yes, unless terminated with 30
            // days' written notice).
            $table->boolean('auto_renew')->default(true)->after('hard_copy_confirmed_at');

            // Set (by CoinSec) when the agreement has been terminated, which
            // stops automatic renewal.
            $table->timestamp('terminated_at')->nullable()->after('auto_renew');

            // Length of each term in years. The standard agreement is a
            // 1-year term, counted from the date of signing.
            $table->unsignedTinyInteger('term_years')->default(1)->after('terminated_at');
        });
    }

    public function down(): void
    {
        Schema::table('client_contracts', function (Blueprint $table) {
            $table->dropColumn(['auto_renew', 'terminated_at', 'term_years']);
        });
    }
};
