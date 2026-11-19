<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('client_contracts', function (Blueprint $table) {
            // Captured signature (canvas-drawn or uploaded image)
            $table->string('signature_path')->nullable()->after('signed_by_ip');

            // Merged PDF: original contract + signature page
            $table->string('signed_pdf_path')->nullable()->after('signature_path');

            // How the contract was satisfied: digital | hard_copy
            $table->string('signed_via')->nullable()->after('signed_pdf_path');

            // Client's chosen action: signed | remind_later | hard_copy
            $table->string('decision')->nullable()->after('signed_via');
            $table->timestamp('reminded_at')->nullable()->after('decision');
            $table->timestamp('hard_copy_confirmed_at')->nullable()->after('reminded_at');
        });
    }

    public function down(): void
    {
        Schema::table('client_contracts', function (Blueprint $table) {
            $table->dropColumn([
                'signature_path',
                'signed_pdf_path',
                'signed_via',
                'decision',
                'reminded_at',
                'hard_copy_confirmed_at',
            ]);
        });
    }
};
