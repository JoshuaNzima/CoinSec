<?php

namespace App\Http\Requests\Supervisor;

use App\Services\IncidentMediaService;
use App\Services\IncidentService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validates resolving an incident from the supervisor surface.
 *
 * Supervisor Improvement Plan, Phase 2.4. The resolution summary is required,
 * so a resolved incident always carries the account of how it was closed out.
 */
class ResolveIncidentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $media = app(IncidentMediaService::class);

        return array_merge(app(IncidentService::class)->briefResolveRules(), [
            'media' => $media->batchRules(),
            'media.*' => $media->fileRules(),
            'media_captions' => ['nullable', 'array'],
            'media_captions.*' => ['nullable', 'string', 'max:255'],
        ]);
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'resolution_summary.required' => 'Describe how the incident was resolved before closing it.',
            'resolution_summary.min' => 'The resolution summary needs at least :min characters.',
            'media.max' => 'You can attach at most :max files to one stage of an incident.',
        ];
    }
}
