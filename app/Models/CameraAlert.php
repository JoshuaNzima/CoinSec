<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CameraAlert extends Model
{
    use HasFactory;

    /**
     * The columns the `camera_alerts` table actually has.
     *
     * This list named `message`, a column that does not exist, and omitted
     * `description` and `severity`, which are both NOT NULL. Nothing in the app
     * created an alert, so the drift was invisible: the moment anything did,
     * the insert failed on the missing column and on the two it could not fill
     * (the cameras cluster's feature test is the first creator). The read side
     * - the camera detail page and `MonitoringController` - already reads
     * `description`, so the table's names are the ones that were right.
     */
    protected $fillable = [
        'camera_id',
        'type',
        'description',
        'severity',
        'status',
        'metadata',
        'acknowledged_by',
        'acknowledged_at',
        'resolved_by',
        'resolved_at',
    ];

    protected $casts = [
        'metadata' => 'array',
        'acknowledged_at' => 'datetime',
        'resolved_at' => 'datetime',
    ];

    public function camera(): BelongsTo
    {
        return $this->belongsTo(Camera::class);
    }

    public function acknowledgedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'acknowledged_by');
    }

    public function resolvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}
