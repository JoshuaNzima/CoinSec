<?php

namespace App\Models;

use App\Services\GuardScopingService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Incident extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'type',
        'severity',
        'description',
        'cause',
        'action_plan',
        'location',
        'status',
        'escalation_level',
        'reporter_id',
        'assigned_to',
        'guard_id',
        'client_id',
        'client_site_id',
        'escalation_brief',
        'resolution_summary',
        'resolved_at',
        'resolved_by',
        'logged_at',
    ];

    protected $casts = [
        'escalation_level' => 'integer',
        'resolved_at' => 'datetime',
        'logged_at' => 'datetime',
    ];

    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    public function assignedTo(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function guardRelation(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Guards\Guard::class, 'guard_id');
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function clientSite(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class);
    }

    public function comments(): HasMany
    {
        return $this->hasMany(IncidentComment::class);
    }

    public function resolvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    /**
     * Files attached to this incident, at any workflow stage.
     */
    public function media(): HasMany
    {
        return $this->hasMany(IncidentMedia::class);
    }

    /**
     * Scope an incident query to what the given user is allowed to see.
     *
     * This is the single scoping rule behind the supervisor incident index and
     * every supervisor show / escalate / resolve / media guard, so the list and
     * the actions can never disagree. A super admin bypasses the scope entirely.
     *
     * An incident is visible when any of the following holds:
     *   - the user reported it;
     *   - it is linked to a guard the user manages (Guards.supervisor_id);
     *   - it is linked to a site inside one of the user's managed clients.
     */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->isSuperAdmin()) {
            return $query;
        }

        $scoping = app(GuardScopingService::class);
        $guardIds = $scoping->getManagedGuardIds($user);
        $siteIds = $scoping->getManagedSiteIds($user);

        return $query->where(function (Builder $scoped) use ($user, $guardIds, $siteIds) {
            $scoped->where('reporter_id', $user->id);

            if (!empty($guardIds)) {
                $scoped->orWhereIn('guard_id', $guardIds);
            }

            if (!empty($siteIds)) {
                $scoped->orWhereIn('client_site_id', $siteIds);
            }
        });
    }
}
