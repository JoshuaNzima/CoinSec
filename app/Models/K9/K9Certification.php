<?php

namespace App\Models\K9;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One certification a dog holds, with its own expiry date.
 *
 * Kept as rows rather than a JSON array on the dog so the expiry can be
 * queried, sorted and alerted on, and so a lapsing certification is a fact the
 * dashboard can count.
 */
class K9Certification extends Model
{
    /** The certifications the unit disciplines dogs in. */
    public const TYPES = [
        'explosive_detection',
        'narcotics_detection',
        'patrol',
        'tracking',
        'search_and_rescue',
        'obedience',
    ];

    protected $fillable = [
        'k9_dog_id',
        'name',
        'issued_at',
        'expires_at',
        'notes',
    ];

    protected $casts = [
        'issued_at' => 'date',
        'expires_at' => 'date',
    ];

    public function dog(): BelongsTo
    {
        return $this->belongsTo(K9Dog::class, 'k9_dog_id');
    }

    /** Certifications that have already lapsed. */
    public function scopeExpired(Builder $query): Builder
    {
        return $query->whereNotNull('expires_at')->whereDate('expires_at', '<', now()->toDateString());
    }

    /**
     * Certifications that lapse inside the next `$days` days and have not
     * lapsed yet - the window the dashboard alerts on.
     */
    public function scopeExpiringWithin(Builder $query, int $days): Builder
    {
        $today = now()->toDateString();
        $limit = now()->addDays($days)->toDateString();

        return $query->whereNotNull('expires_at')
            ->whereDate('expires_at', '>=', $today)
            ->whereDate('expires_at', '<=', $limit);
    }
}
