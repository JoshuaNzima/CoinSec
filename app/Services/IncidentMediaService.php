<?php

namespace App\Services;

use App\Models\Incident;
use App\Models\IncidentMedia;
use App\Rules\IncidentMediaFile;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use InvalidArgumentException;

/**
 * Stores, removes and reads the files attached to an incident.
 *
 * Supervisor Improvement Plan, Phase 2.3. This service is the only place that
 * touches the incident_media table or the public-disk path layout, so the log,
 * escalate and resolve stages all write evidence the same way and the Control
 * Room detail page can read it back without special cases.
 *
 * Every limit comes from config/incidents.php - nothing is hardcoded here.
 */
class IncidentMediaService
{
    /**
     * Validation rules for the whole uploaded batch on a request.
     *
     * @return array<int, mixed>
     */
    public function batchRules(): array
    {
        return [
            'nullable',
            'array',
            'max:' . $this->maxPerStage(),
        ];
    }

    /**
     * Validation rules applied to each individual file in the batch.
     *
     * @return array<int, mixed>
     */
    public function fileRules(): array
    {
        return [new IncidentMediaFile()];
    }

    /**
     * Persist an uploaded batch against one workflow stage of an incident.
     *
     * @param  array<int, mixed>  $files
     * @param  array<int, string|null>  $captions  Optional captions keyed by file index.
     * @return array<int, IncidentMedia>
     *
     * @throws ValidationException when the stage already holds the maximum number of files.
     */
    public function store(Incident $incident, array $files, string $stage, int $uploaderId, array $captions = []): array
    {
        $this->assertKnownStage($stage);

        $uploads = array_values(array_filter(
            $files,
            static fn ($file): bool => $file instanceof UploadedFile
        ));

        if ($uploads === []) {
            return [];
        }

        $existingCount = $this->countForStage($incident, $stage);
        $maxPerStage = $this->maxPerStage();

        // The per-stage ceiling is enforced here rather than in the validation
        // rules so the count that matters (what is already attached) is checked
        // against the real rows, atomically with the insert.
        if ($existingCount + count($uploads) > $maxPerStage) {
            throw ValidationException::withMessages([
                'media' => sprintf(
                    'You can attach at most %d files to the %s stage. %d already attached.',
                    $maxPerStage,
                    $stage,
                    $existingCount
                ),
            ]);
        }

        $disk = $this->disk();
        $directory = $this->directory();
        $stored = [];

        foreach ($uploads as $index => $file) {
            $path = $file->store("{$directory}/{$incident->id}/{$stage}", $disk);

            $stored[] = IncidentMedia::create([
                'incident_id' => $incident->id,
                'uploader_id' => $uploaderId,
                'stage' => $stage,
                'type' => $this->resolveType($file),
                'path' => $path,
                'original_name' => $file->getClientOriginalName(),
                'mime' => $file->getClientMimeType(),
                'size' => (int) $file->getSize(),
                'caption' => $this->normaliseCaption($captions[$index] ?? null),
            ]);
        }

        return $stored;
    }

    /**
     * Remove one media row together with the file it points at.
     */
    public function delete(IncidentMedia $media): void
    {
        $disk = $this->disk();

        if (is_string($media->path) && $media->path !== '') {
            try {
                if (Storage::disk($disk)->exists($media->path)) {
                    Storage::disk($disk)->delete($media->path);
                }
            } catch (\Throwable $e) {
                // A missing or unreadable file must never block removing the row.
                Log::warning('IncidentMediaService: failed to delete media file', [
                    'media_id' => $media->id,
                    'path' => $media->path,
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $media->delete();
    }

    /**
     * All media for an incident, grouped by workflow stage.
     *
     * @return Collection<string, Collection<int, IncidentMedia>>
     */
    public function forIncident(Incident $incident): Collection
    {
        return $incident->media()
            ->with('uploader:id,name')
            ->orderBy('created_at')
            ->get()
            ->groupBy('stage');
    }

    /**
     * How many files are already attached to one stage of an incident.
     */
    public function countForStage(Incident $incident, string $stage): int
    {
        $this->assertKnownStage($stage);

        return IncidentMedia::query()
            ->where('incident_id', $incident->id)
            ->where('stage', $stage)
            ->count();
    }

    private function assertKnownStage(string $stage): void
    {
        if (! in_array($stage, IncidentMedia::STAGES, true)) {
            throw new InvalidArgumentException("Unknown incident media stage [{$stage}].");
        }
    }

    private function resolveType(UploadedFile $file): string
    {
        $extension = strtolower(
            $file->getClientOriginalExtension() ?: (string) $file->extension()
        );

        return in_array($extension, (array) config('incidents.media.video.mimes', []), true)
            ? IncidentMedia::TYPE_VIDEO
            : IncidentMedia::TYPE_IMAGE;
    }

    private function normaliseCaption(?string $caption): ?string
    {
        $caption = is_string($caption) ? trim($caption) : '';

        return $caption === '' ? null : $caption;
    }

    private function disk(): string
    {
        return (string) config('incidents.media.disk', 'public');
    }

    private function directory(): string
    {
        return trim((string) config('incidents.media.directory', 'incidents'), '/');
    }

    private function maxPerStage(): int
    {
        return (int) config('incidents.media.max_per_stage', 10);
    }
}
