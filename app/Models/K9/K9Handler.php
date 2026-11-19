<?php

namespace App\Models\K9;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A K9 handler - the person who works a dog.
 *
 * Tracked separately from `users` because a handler is an operational record
 * with a rank and an availability status, and the unit needs to list a handler
 * who has no system login.
 */
class K9Handler extends Model
{
    /** The ranks a handler can hold. */
    public const RANKS = ['handler', 'senior_handler', 'unit_lead'];

    /** Availability, which is what the roster and the dashboard count. */
    public const STATUSES = ['active', 'on_leave', 'inactive'];

    protected $fillable = [
        'name',
        'phone',
        'email',
        'rank',
        'status',
        'joined_at',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'joined_at' => 'date',
    ];

    public function dogs(): HasMany
    {
        return $this->hasMany(K9Dog::class, 'handler_id');
    }

    public function deployments(): HasMany
    {
        return $this->hasMany(K9Deployment::class, 'k9_handler_id');
    }
}
