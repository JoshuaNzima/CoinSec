<?php

namespace App\Models\HR;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\Guards\Guard;
use App\Models\User;

class HrBenefitEnrollment extends Model
{
    use HasFactory;

    protected $table = 'hr_benefit_enrollments';

    protected $fillable = [
        'hr_benefit_id', 'guard_id', 'user_id', 'status', 'amount', 'start_date', 'end_date', 'created_by',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'start_date' => 'date',
        'end_date' => 'date',
    ];

    public function benefit(): BelongsTo
    {
        return $this->belongsTo(HrBenefit::class, 'hr_benefit_id');
    }

    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'guard_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
