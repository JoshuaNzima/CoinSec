<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payroll_runs', function (Blueprint $table) {
            $table->string('approval_status', 32)->nullable()->index();
            $table->string('payment_status', 20)->default('unpaid')->index();
            $table->foreignId('paid_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('paid_at')->nullable();
            $table->string('payment_reference', 120)->nullable();
            $table->unsignedInteger('payslips_queued_count')->default(0);
            $table->unsignedInteger('payslips_queue_failures')->default(0);
        });

        DB::table('payroll_runs')
            ->where('status', 'draft')
            ->update(['approval_status' => 'draft']);

        Schema::create('payroll_approvals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('payroll_run_id')->constrained('payroll_runs')->cascadeOnDelete();
            $table->string('stage', 24);
            $table->string('action', 24);
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_name');
            $table->string('actor_role', 80);
            $table->text('note')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
            $table->index(['payroll_run_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('payroll_approvals');

        Schema::table('payroll_runs', function (Blueprint $table) {
            $table->dropForeign(['paid_by']);
            $table->dropIndex(['approval_status']);
            $table->dropIndex(['payment_status']);
            $table->dropColumn([
                'approval_status',
                'payment_status',
                'paid_by',
                'paid_at',
                'payment_reference',
                'payslips_queued_count',
                'payslips_queue_failures',
            ]);
        });
    }
};
