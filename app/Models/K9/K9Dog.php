<?php

namespace App\Models\K9;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A K9 dog on the unit's roster.
 *
 * Certification tracking lives in `K9Certification` rows rather than a JSON
 * column on the dog: a blob cannot be indexed by expiry date, and it is the
 * expiry date the roster has to alert on. The old `certifications` column was
 * dropped when the rows were introduced.
 */
class K9Dog extends Model
{
    /** Operational state, which is what the roster groups by. */
    public const STATUSES = ['active', 'on_patrol', 'rest', 'off_duty', 'retired'];

    public const SEXES = ['male', 'female'];

    protected $fillable = [
        'name',
        'breed',
        'registration_number',
        'sex',
        'status',
        'handler_id',
        'dob',
        'joined_at',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'dob' => 'date',
        'joined_at' => 'date',
    ];

    public function handler(): BelongsTo
    {
        return $this->belongsTo(K9Handler::class, 'handler_id');
    }

    public function certifications(): HasMany
    {
        return $this->hasMany(K9Certification::class, 'k9_dog_id')->orderBy('expires_at');
    }

    public function deployments(): HasMany
    {
        return $this->hasMany(K9Deployment::class, 'k9_dog_id');
    }

    /** The date the dog's earliest still-current certification lapses. */
    public function nextCertificationExpiry(): ?string
    {
        return $this->certifications()
            ->whereNotNull('expires_at')
            ->whereDate('expires_at', '>=', now()->toDateString())
            ->orderBy('expires_at')
            ->value('expires_at');
    }
}
