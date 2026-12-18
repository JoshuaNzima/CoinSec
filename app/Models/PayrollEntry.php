<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PayrollEntry extends Model
{
    public const PAYE_TAX_TREATMENT_POST_TAX_ADDITIONS = 'post_tax_additions_v1';

    protected $fillable = [
        'payroll_run_id',
        'payee_type',
        'payee_id',
        'department',
        'base_amount',
        'days_worked',
        'holiday_days',
        'overtime_days',
        'absent_days',
        'daily_rate',
        'absence_deduction_per_day',
        'allowances',
        'deductions',
        'gross',
        'net',
        'notes',
        'location_allocations',
    ];

    protected $casts = [
        'base_amount' => 'decimal:2',
        'days_worked' => 'decimal:2',
        'holiday_days' => 'decimal:2',
        'overtime_days' => 'decimal:2',
        'absent_days' => 'decimal:2',
        'daily_rate' => 'decimal:6',
        'absence_deduction_per_day' => 'decimal:2',
        'gross' => 'decimal:2',
        'net' => 'decimal:2',
        'allowances' => 'array',
        'deductions' => 'array',
        'location_allocations' => 'array',
    ];

    public function run(): BelongsTo
    {
        return $this->belongsTo(PayrollRun::class, 'payroll_run_id');
    }
}
