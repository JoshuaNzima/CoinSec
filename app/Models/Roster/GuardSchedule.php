<?php

namespace App\Models\Roster;

use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Shift as ShiftTemplate;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A permanent guard's weekly schedule: one post (site + shift) and one weekly
 * off day. This is the single source of truth the roster is generated from.
 */
class GuardSchedule extends Model
{
    protected $fillable = [
        'guard_id',
        'client_site_id',
        'schedule_shift_id',
        'off_weekday',
        'effective_from',
        'effective_to',
        'created_by',
    ];

    protected $casts = [
        'off_weekday' => 'integer',
        'effective_from' => 'date',
        'effective_to' => 'date',
    ];

    /** Not named `guard`: Eloquent's base Model already has a guard() method. */
    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'guard_id');
    }

    public function site(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class, 'client_site_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(ShiftTemplate::class, 'schedule_shift_id');
    }

    /** Rows in force on the given date. */
    public function scopeCovering(Builder $query, string $date): Builder
    {
        return $query
            ->whereDate('effective_from', '<=', $date)
            ->where(fn (Builder $q) => $q->whereNull('effective_to')->orWhereDate('effective_to', '>=', $date));
    }
}
