<?php

namespace App\Models\Roster;

use App\Models\Guards\ClientSite;
use App\Models\Shift as ShiftTemplate;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * How many guards a site needs on one shift. A row with no dates is the site's
 * standing requirement; a row with starts_on / ends_on is a special request that
 * applies, and expires, by itself.
 */
class SiteShiftRequirement extends Model
{
    protected $fillable = [
        'client_site_id',
        'schedule_shift_id',
        'guards_required',
        'starts_on',
        'ends_on',
        'confirmed',
        'created_by',
    ];

    protected $casts = [
        'guards_required' => 'integer',
        'starts_on' => 'date',
        'ends_on' => 'date',
        'confirmed' => 'boolean',
    ];

    public function site(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class, 'client_site_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(ShiftTemplate::class, 'schedule_shift_id');
    }

    /** Rows that apply on the given date (standing rows and in-range special ones). */
    public function scopeActiveOn(Builder $query, string $date): Builder
    {
        return $query
            ->where(fn (Builder $q) => $q->whereNull('starts_on')->orWhereDate('starts_on', '<=', $date))
            ->where(fn (Builder $q) => $q->whereNull('ends_on')->orWhereDate('ends_on', '>=', $date));
    }
}
