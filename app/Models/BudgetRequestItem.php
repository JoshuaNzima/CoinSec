<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class BudgetRequestItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'description',
        'estimated_cost',
        'priority',
        'admin_priority',
        'accepted',
    ];

    protected $casts = [
        'estimated_cost' => 'decimal:2',
        'accepted' => 'boolean',
    ];

    public function budgetRequest(): BelongsTo
    {
        return $this->belongsTo(BudgetRequest::class);
    }
}
