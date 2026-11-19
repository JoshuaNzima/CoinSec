<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Http\UploadedFile;

/**
 * Validates a single uploaded incident media file.
 *
 * Supervisor Improvement Plan, Phase 1.5 / Phase 2.3: the accepted extensions
 * and the size ceilings live in config/incidents.php, so the server and the
 * frontend uploader cannot drift. Images are the default capture; video is
 * accepted at the same stages unless explicitly disabled.
 */
class IncidentMediaFile implements ValidationRule
{
    public function __construct(
        private readonly bool $allowVideo = true,
    ) {}

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! $value instanceof UploadedFile) {
            $fail('The :attribute must be an uploaded file.');

            return;
        }

        $extension = strtolower(
            $value->getClientOriginalExtension() ?: (string) $value->extension()
        );

        $imageMimes = (array) config('incidents.media.image.mimes', []);
        $videoMimes = $this->allowVideo ? (array) config('incidents.media.video.mimes', []) : [];

        if (in_array($extension, $imageMimes, true)) {
            $maxKb = (int) config('incidents.media.image.max_kb', 8192);
        } elseif (in_array($extension, $videoMimes, true)) {
            $maxKb = (int) config('incidents.media.video.max_kb', 25600);
        } else {
            $allowed = implode(', ', array_merge($imageMimes, $videoMimes));
            $fail("The :attribute must be a file of type: {$allowed}.");

            return;
        }

        if ((int) $value->getSize() > $maxKb * 1024) {
            $fail("The :attribute must not be larger than {$maxKb} KB.");
        }
    }
}
