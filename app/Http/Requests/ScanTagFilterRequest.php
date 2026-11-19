<?php

namespace App\Http\Requests;

use App\Models\ScanTag;
use App\Services\ScanTagQueryService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * One validation surface for every scan-tags endpoint, so the grouped view,
 * the history view, the site timeline and the CSV export accept exactly the
 * same filters and reject the same bad values.
 *
 * Query-string validation failures redirect back with errors on a GET, which
 * is what an Inertia filter form expects.
 */
class ScanTagFilterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * The page previously filtered on `location_quality`; the URL contract uses
     * `quality`. Accepting both keeps older bookmarked links working.
     */
    protected function prepareForValidation(): void
    {
        if (!$this->has('quality') && $this->filled('location_quality')) {
            $this->merge(['quality' => $this->input('location_quality')]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'tab' => ['nullable', Rule::in(['live', 'history'])],
            'mode' => ['nullable', Rule::in(['grouped', 'flat', 'map'])],
            'preset' => ['nullable', Rule::in(ScanTagQueryService::PRESETS)],
            // A custom preset without a range is a filter the server cannot
            // resolve, so it is rejected rather than silently treated as "all".
            'from' => ['nullable', 'date', 'required_if:preset,custom'],
            'to' => ['nullable', 'date', 'required_if:preset,custom'],

            // `exists` is a raw table check, so a soft-deleted site still
            // filters its own scans while a bogus id is a clear error.
            'site' => ['nullable', 'integer', 'min:1', 'exists:client_sites,id'],
            'client' => ['nullable', 'integer', 'min:1', 'exists:clients,id'],
            'zone' => ['nullable', 'integer', 'min:1', 'exists:zones,id'],
            'supervisor' => ['nullable', 'integer', 'min:1', 'exists:users,id'],

            'origin' => ['nullable', Rule::in(ScanTag::ORIGINS)],
            'quality' => ['nullable', Rule::in(ScanTag::QUALITIES)],
            'q' => ['nullable', 'string', 'max:100'],

            'site_page' => ['nullable', 'integer', 'min:1'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'from.required_if' => 'A custom range needs both a start and an end date.',
            'to.required_if' => 'A custom range needs both a start and an end date.',
            'origin.in' => 'Scan origin must be either site or checkpoint.',
            'quality.in' => 'Location quality must be high, medium or low.',
            'preset.in' => 'Unknown date preset.',
        ];
    }
}
