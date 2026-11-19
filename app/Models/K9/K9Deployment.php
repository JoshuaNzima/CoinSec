<?php

namespace App\Models\K9;

use App\Models\ClientEvent;
use App\Models\Guards\ClientSite;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A K9 unit booked to a place for a period - a site patrol or a client event.
 *
 * The site and the event are both optional: a training deployment belongs to
 * neither, and forcing a placeholder site onto the record would make the
 * deployment list lie about where the unit actually was.
 */
class K9Deployment extends Model
{
    /** The deployment lifecycle, in order. */
    public const STATUSES = ['planned', 'active', 'completed', 'cancelled'];

    protected $fillable = [
        'k9_dog_id',
        'k9_handler_id',
        'client_site_id',
        'client_event_id',
        'location',
        'starts_at',
        'ends_at',
        'status',
        'notes',
        'created_by',
    ];

    protected $casts = [
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
    ];

    public function dog(): BelongsTo
    {
        return $this->belongsTo(K9Dog::class, 'k9_dog_id');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(K9Handler::class, 'k9_handler_id');
    }

    public function site(): BelongsTo
    {
        return $this->belongsTo(ClientSite::class, 'client_site_id');
    }

    public function event(): BelongsTo
    {
        return $this->belongsTo(ClientEvent::class, 'client_event_id');
    }

    /**
     * Where the unit was sent, resolved from whichever target is set. Falls back
     * to the free-text location so a deployment with neither target still reads
     * as something in the list.
     */
    public function placeName(): ?string
    {
        return $this->site?->name ?? $this->event?->title ?? $this->location;
    }
}
