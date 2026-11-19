<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\Guards\Guard;

class SupervisorIncentiveProfile extends Model
{
    use HasFactory;

    protected $fillable = [
        'guard_id',
        'base_amount',
        'per_guard_amount',
        'absence_deduction',
        'uncovered_site_deduction',
        'calculation_period',
        'is_active',
        'notes',
    ];

    protected $casts = [
        'base_amount' => 'decimal:2',
        'per_guard_amount' => 'decimal:2',
        'absence_deduction' => 'decimal:2',
        'uncovered_site_deduction' => 'decimal:2',
        'is_active' => 'boolean',
    ];

    /**
     * The supervisor or sergeant this profile belongs to.
     *
     * The foreign key is passed explicitly: the column is `guard_id`, but the
     * relation is named `guardRelation`, and Eloquent would otherwise derive
     * `guard_relation_id` from the method name - a column that does not exist,
     * so the relation was always null and the profile had no name.
     */
    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'guard_id');
    }
}
