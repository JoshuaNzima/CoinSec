<?php

namespace App\Models\Roster;

use App\Models\Guards\Guard;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReliefGroupMember extends Model
{
    protected $fillable = [
        'relief_group_id',
        'guard_id',
    ];

    public function group(): BelongsTo
    {
        return $this->belongsTo(ReliefGroup::class, 'relief_group_id');
    }

    /** Not named `guard`: Eloquent's base Model already has a guard() method. */
    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'guard_id');
    }
}
