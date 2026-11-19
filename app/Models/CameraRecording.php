<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CameraRecording extends Model
{
    use HasFactory;

    /**
     * The columns the `camera_recordings` table actually has.
     *
     * This list named four columns that do not exist (`filename`, `file_size`,
     * `duration`, `quality`) and omitted four that do (`size`, `trigger_type`,
     * `trigger_metadata`, `status`), so nothing could create a clip: the insert
     * failed on the omitted NOT NULL columns and silently dropped whatever a
     * caller passed under the invented ones. Nothing created one until the
     * cameras cluster's feature test did.
     *
     * `CameraController::downloadRecording` still reads `$recording->filename`;
     * that returns null and falls back to `basename($file_path)`, which is what
     * it was always doing.
     */
    protected $fillable = [
        'camera_id',
        'file_path',
        'size',
        'start_time',
        'end_time',
        'type',
        'trigger_type',
        'trigger_metadata',
        'status',
    ];

    protected $casts = [
        'start_time' => 'datetime',
        'end_time' => 'datetime',
    ];

    public function camera(): BelongsTo
    {
        return $this->belongsTo(Camera::class);
    }
}
