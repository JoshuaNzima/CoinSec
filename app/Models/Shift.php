<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Shift extends Model
{
    use HasFactory;

    protected $table = 'schedule_shifts';


    protected $fillable = [
        'name',
        'shift_type',
        'start_time',
        'end_time',
        'description',
        'status',
        'supervisor_id',
        'required_guards',
        'sites',
        'created_by',
        'is_global',
    ];

    protected $casts = [
        'sites' => 'array',
        'is_global' => 'boolean',
    ];

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'supervisor_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
