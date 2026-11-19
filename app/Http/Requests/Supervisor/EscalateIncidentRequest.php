<?php

namespace App\Http\Requests\Supervisor;

use App\Services\IncidentMediaService;
use App\Services\IncidentService;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validates escalating an incident from the supervisor surface.
 *
 * Supervisor Improvement Plan, Phase 2.4. The escalation brief is the whole
 * point of the action, so it is required: an escalation with no narrative is
 * exactly what the Control Room could not act on before.
 */
class EscalateIncidentRequest extends FormRequest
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

        return array_merge(app(IncidentService::class)->briefEscalateRules(), [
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
            'escalation_brief.required' => 'Describe what has been done so far before escalating.',
            'escalation_brief.min' => 'The escalation brief needs at least :min characters.',
            'media.max' => 'You can attach at most :max files to one stage of an incident.',
        ];
    }
}
