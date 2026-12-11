<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PayrollRun extends Model
{
    protected $fillable = [
        'period_start',
        'period_end',
        'payroll_group',
        'payee_type',
        'payee_ids',
        'status',
        'gross_total',
        'deductions_total',
        'net_total',
        'created_by',
        'approval_status',
        'payment_status',
        'paid_by',
        'paid_at',
        'payment_reference',
        'payslips_queued_count',
        'payslips_queue_failures',
    ];

    protected $casts = [
        'period_start' => 'date',
        'period_end' => 'date',
        'payee_ids' => 'array',
        'gross_total' => 'decimal:2',
        'deductions_total' => 'decimal:2',
        'net_total' => 'decimal:2',
        'paid_at' => 'datetime',
    ];

    public function entries(): HasMany
    {
        return $this->hasMany(PayrollEntry::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(PayrollApproval::class)->orderBy('created_at')->orderBy('id');
    }

    public function paidBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }
}
