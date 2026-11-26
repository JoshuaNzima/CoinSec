<?php

namespace App\Http\Requests\Supervisor;

use App\Services\GuardScopingService;
use App\Services\IncidentMediaService;
use App\Services\IncidentService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validates logging an incident from the supervisor surface.
 *
 * Supervisor Improvement Plan, Phase 2.4. The field rules live on
 * IncidentService so the control room and the supervisor surface cannot drift,
 * and the guard / site scope assertion that used to sit inline in the removed
 * quickIncident() method now runs here: a guard or site outside the caller's
 * managed pool is a 403, never a silently accepted row.
 */
class StoreIncidentRequest extends FormRequest
{
    /**
     * Assert the selected guard and site belong to the caller's managed pool.
     */
    public function authorize(): bool
    {
        $user = $this->user();

        if ($user === null) {
            return false;
        }

        if ($user->isSuperAdmin()) {
            return true;
        }

        $scoping = app(GuardScopingService::class);

        $guardId = $this->input('guard_id');
        if ($guardId !== null && $guardId !== '') {
            if (! in_array((int) $guardId, $scoping->getManagedGuardIds($user), true)) {
                throw new AuthorizationException(
                    'You can only report incidents for guards you manage.'
                );
            }
        }

        $siteId = $this->input('client_site_id');
        if ($siteId !== null && $siteId !== '') {
            if (! in_array((int) $siteId, $scoping->getManagedSiteIds($user), true)) {
                throw new AuthorizationException(
                    'You can only report incidents for sites you manage.'
                );
            }
        }

        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $media = app(IncidentMediaService::class);
        $rules = array_merge(app(IncidentService::class)->briefStoreRules(), [
            'media' => $media->batchRules(),
            'media.*' => $media->fileRules(),
            'media_captions' => ['nullable', 'array'],
            'media_captions.*' => ['nullable', 'string', 'max:255'],
        ]);

        $rules['guard_id'] = [
            'nullable',
            Rule::exists('guards', 'id')->where('status', 'active'),
        ];

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'description.min' => 'Give the incident description at least :min characters of detail.',
            'media.max' => 'You can attach at most :max files to one stage of an incident.',
        ];
    }
}
