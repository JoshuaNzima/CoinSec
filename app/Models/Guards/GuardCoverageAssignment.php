<?php

namespace App\Models\Guards;

use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class GuardCoverageAssignment extends Model
{
    protected $fillable = [
        'covered_guard_id',
        'covering_guard_id',
        'client_site_id',
        'shift_id',
        'assigned_by',
        'date',
        'coverage_type',
        'status',
    ];

    protected $casts = [
        'date' => 'date',
    ];

    public function coveredGuard(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'covered_guard_id');
    }

    public function coveringGuard(): BelongsTo
    {
        return $this->belongsTo(Guard::class, 'covering_guard_id');
    }

    public function clientSite(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class);
    }

    public function shift(): BelongsTo
    {
        return $this->belongsTo(Shift::class);
    }

    public function assignedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }
}
