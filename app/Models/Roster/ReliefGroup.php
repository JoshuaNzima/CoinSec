<?php

namespace App\Models\Roster;

use App\Models\Guards\Guard;
use App\Models\Shift as ShiftTemplate;
use App\Models\Zone;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/** A reliever and the permanent guards whose weekly off days they cover. */
class ReliefGroup extends Model
{
    protected $fillable = [
        'name',
        'reliever_guard_id',
        'schedule_shift_id',
        'zone_id',
        'is_active',
        'created_by',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    public function reliever(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'reliever_guard_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(ShiftTemplate::class, 'schedule_shift_id');
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(Zone::class);
    }

    public function members(): HasMany
    {
        return $this->hasMany(ReliefGroupMember::class);
    }
}
