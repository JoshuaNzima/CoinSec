<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateZoneRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null; // Adjust with policies/permissions if needed
    }

    public function rules(): array
    {
        $zoneId = $this->route('zone')?->id ?? 'NULL';
        return [
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:50', "unique:zones,code,{$zoneId}"],
            'description' => ['nullable', 'string'],
            'status' => ['required', 'in:active,inactive,understaffed'],
            'target_sites_count' => ['nullable', 'integer', 'min:0'],
            'boundary' => ['nullable', 'array', 'min:3', 'max:500'],
            'boundary.*.lat' => ['required_with:boundary', 'numeric', 'between:-90,90'],
            'boundary.*.lng' => ['required_with:boundary', 'numeric', 'between:-180,180'],
            'commander_id' => ['nullable', 'integer', 'exists:users,id'],
            'site_ids' => ['nullable', 'array'],
            'site_ids.*' => ['integer', 'exists:client_sites,id'],
        ];
    }
}

