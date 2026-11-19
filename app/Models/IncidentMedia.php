<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A single uploaded file attached to an incident (Supervisor Improvement Plan).
 *
 * Media is grouped by the workflow stage it was captured at, so the supervisor
 * detail page can render "evidence at log time" separately from "evidence when
 * escalating" and "evidence at resolution".
 */
class IncidentMedia extends Model
{
    use HasFactory;

    public const STAGE_LOGGED = 'logged';

    public const STAGE_ESCALATED = 'escalated';

    public const STAGE_RESOLVED = 'resolved';

    public const TYPE_IMAGE = 'image';

    public const TYPE_VIDEO = 'video';

    /**
     * The workflow stages media can be attached to, in display order.
     *
     * @var array<int, string>
     */
    public const STAGES = [
        self::STAGE_LOGGED,
        self::STAGE_ESCALATED,
        self::STAGE_RESOLVED,
    ];

    protected $fillable = [
        'incident_id',
        'uploader_id',
        'stage',
        'type',
        'path',
        'original_name',
        'mime',
        'size',
        'caption',
    ];

    protected $casts = [
        'size' => 'integer',
        'created_at' => 'datetime',
    ];

    protected $appends = [
        'url',
    ];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploader_id');
    }

    /**
     * Publicly reachable URL for the stored file.
     */
    public function getUrlAttribute(): string
    {
        return asset('storage/' . $this->path);
    }

    public function isImage(): bool
    {
        return $this->type === self::TYPE_IMAGE;
    }

    public function isVideo(): bool
    {
        return $this->type === self::TYPE_VIDEO;
    }

    /**
     * Human readable file size, for the gallery captions.
     */
    public function getFormattedSizeAttribute(): string
    {
        $bytes = (int) $this->size;
        $units = ['B', 'KB', 'MB', 'GB'];

        $size = $bytes;
        $unitIndex = 0;

        while ($size >= 1024 && $unitIndex < count($units) - 1) {
            $size /= 1024;
            $unitIndex++;
        }

        return round($size, 2) . ' ' . $units[$unitIndex];
    }
}
