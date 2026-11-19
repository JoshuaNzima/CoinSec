<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Visitor extends Model
{
    use HasFactory;

    public const STATUSES = ['checked_in', 'checked_out'];

    protected $fillable = [
        'name',
        'company',
        'phone',
        'email',
        'purpose',
        'host_id',
        'host_name',
        'notes',
        'badge_number',
        'registered_by',
        'created_by',
        'status',
        'check_in_at',
        'check_out_at',
    ];

    protected $casts = [
    ];

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }
}
