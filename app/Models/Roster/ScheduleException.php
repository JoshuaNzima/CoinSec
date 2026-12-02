<?php

namespace App\Models\Roster;

use App\Models\Guards\ClientSite;
use App\Models\Guards\Guard;
use App\Models\Shift as ShiftTemplate;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A one-date change to the weekly schedule.
 *
 *  - leave: the guard does not work that date (the base shift is removed)
 *  - extra: the guard works an additional shift at the given site and shift
 *  - cover: the guard (usually a standby) works the post of `covers_guard_id`
 */
class ScheduleException extends Model
{
    public const TYPE_LEAVE = 'leave';

    public const TYPE_EXTRA = 'extra';

    public const TYPE_COVER = 'cover';

    protected $fillable = [
        'guard_id',
        'date',
        'type',
        'client_site_id',
        'schedule_shift_id',
        'covers_guard_id',
        'reason',
        'created_by',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    /** Not named `guard`: Eloquent's base Model already has a guard() method. */
    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'guard_id');
    }

    public function coversGuard(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'covers_guard_id');
    }

    public function site(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class, 'client_site_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(ShiftTemplate::class, 'schedule_shift_id');
    }
}
