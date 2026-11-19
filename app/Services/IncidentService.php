<?php

namespace App\Services;

use App\Models\Incident;
use App\Models\IncidentComment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

/**
 * Central service for control-room incident CRUD, escalation and resolution.
 *
 * Extracts the incident persistence and state-transition logic that was
 * previously embedded inside ControlRoom\IncidentController so the same
 * workflow can be reused by Operations, Zone Commander and Super Admin
 * without duplicating the flag-on-guard side-effect.
 */
class IncidentService
{
    /**
     * Validate the incident store request.
     */
    public function validateStore(Request $request): array
    {
        return $request->validate([
            'title'          => 'required|string|max:255',
            'type'           => ['required', Rule::in(config('incidents.types'))],
            'severity'       => ['required', Rule::in(config('incidents.severities'))],
            'description'    => 'required|string',
            'location'       => 'required|string|max:255',
            'client_id'      => 'nullable|exists:clients,id',
            'client_site_id' => 'nullable|exists:client_sites,id',
            'guard_id'       => 'nullable|exists:guards,id',
            'flag_guard'     => 'sometimes|boolean',
            'flag_reason'    => 'required_if:flag_guard,1|nullable|string|max:255',
            'flag_details'   => 'nullable|string',
        ]);
    }

    /**
     * Create a new incident and optionally flag the involved guard.
     */
    public function create(Request $request): Incident
    {
        $validated = $this->validateStore($request);

        // Backfill client_id from the selected site when only a site is given.
        if (($validated['client_id'] ?? null) === null && ($validated['client_site_id'] ?? null)) {
            $site = \App\Models\ClientSite::find($validated['client_site_id']);
            if ($site) {
                $validated['client_id'] = $site->client_id;
            }
        }

        $incident = Incident::create([
            ...$validated,
            'reporter_id'     => Auth::id(),
            'status'          => 'open',
            'escalation_level' => 0,
        ]);

        if ($request->boolean('flag_guard') && ($validated['guard_id'] ?? null)) {
            $this->flagGuard($incident, $request);
        }

        return $incident;
    }

    /**
     * Update an existing incident.
     */
    public function update(Request $request, Incident $incident): Incident
    {
        $validated = $request->validate([
            'title'          => 'required|string|max:255',
            'type'           => ['required', Rule::in(config('incidents.types'))],
            'severity'       => ['required', Rule::in(config('incidents.severities'))],
            'description'    => 'required|string',
            'location'       => 'required|string|max:255',
            'status'         => ['required', Rule::in(config('incidents.statuses'))],
            'client_id'      => 'nullable|exists:clients,id',
            'client_site_id' => 'nullable|exists:client_sites,id',
        ]);

        if (($validated['client_id'] ?? null) === null && ($validated['client_site_id'] ?? null)) {
            $site = \App\Models\ClientSite::find($validated['client_site_id']);
            if ($site) {
                $validated['client_id'] = $site->client_id;
            }
        }

        $incident->update($validated);

        return $incident;
    }

    /**
     * Escalate an incident by incrementing the level and marking it escalated.
     */
    public function escalate(Incident $incident): Incident
    {
        $incident->update([
            'escalation_level' => $incident->escalation_level + 1,
            'status'           => 'escalated',
        ]);

        return $incident;
    }

    /**
     * Resolve an incident.
     */
    public function resolve(Incident $incident): Incident
    {
        $incident->update([
            'status'      => 'resolved',
            'resolved_at' => now(),
            'resolved_by' => Auth::id(),
        ]);

        return $incident;
    }

    /*
    |--------------------------------------------------------------------------
    | Supervisor brief workflow (Supervisor Improvement Plan, Phase 2.2)
    |--------------------------------------------------------------------------
    |
    | Additive only. The Control Room keeps calling create(), escalate() and
    | resolve() above, while the supervisor surface captures the narrative brief
    | and evidence the Control Room screens then read back. No second service,
    | no second incidents table - one lifecycle, two entry points.
    */

    /**
     * Validation rules for logging an incident with a narrative brief.
     *
     * @return array<string, mixed>
     */
    public function briefStoreRules(): array
    {
        return [
            'title'          => 'required|string|max:255',
            'type'           => ['required', Rule::in(config('incidents.types'))],
            'severity'       => ['required', Rule::in(config('incidents.severities'))],
            'description'    => 'required|string|min:10',
            'location'       => 'required|string|max:255',
            'cause'          => 'nullable|string|max:5000',
            'action_plan'    => 'nullable|string|max:5000',
            'client_id'      => 'nullable|exists:clients,id',
            'client_site_id' => 'nullable|exists:client_sites,id',
            'guard_id'       => 'nullable|exists:guards,id',
        ];
    }

    /**
     * Validation rules for escalating an incident.
     *
     * @return array<string, mixed>
     */
    public function briefEscalateRules(): array
    {
        return [
            'escalation_brief' => 'required|string|min:10|max:5000',
            'cause'            => 'nullable|string|max:5000',
        ];
    }

    /**
     * Validation rules for resolving an incident.
     *
     * @return array<string, mixed>
     */
    public function briefResolveRules(): array
    {
        return [
            'resolution_summary' => 'required|string|min:10|max:5000',
        ];
    }

    /**
     * Log an incident from the supervisor surface, capturing the root cause and
     * the intended action plan alongside the standard incident fields.
     */
    public function logWithBrief(Request $request): Incident
    {
        $validated = $request->validate($this->briefStoreRules());

        // Backfill client_id from the selected site when only a site is given.
        if (($validated['client_id'] ?? null) === null && ($validated['client_site_id'] ?? null)) {
            $site = \App\Models\ClientSite::find($validated['client_site_id']);
            if ($site) {
                $validated['client_id'] = $site->client_id;
            }
        }

        $incident = Incident::create([
            ...$validated,
            'reporter_id'      => Auth::id(),
            'status'           => 'open',
            'escalation_level' => 0,
            'logged_at'        => now(),
        ]);

        $this->recordTimeline(
            $incident,
            "Incident logged at {$validated['location']}."
        );

        return $incident;
    }

    /**
     * Escalate an incident with the brief describing what has been done so far.
     *
     * @param  array<string, mixed>  $brief
     */
    public function escalateWithBrief(Incident $incident, array $brief): Incident
    {
        $level = ((int) $incident->escalation_level) + 1;

        $incident->update([
            'escalation_level' => $level,
            'status'           => 'escalated',
            'escalation_brief' => $brief['escalation_brief'] ?? $incident->escalation_brief,
            'cause'            => $brief['cause'] ?? $incident->cause,
        ]);

        $this->recordTimeline(
            $incident,
            "Escalated to level {$level}: " . ($brief['escalation_brief'] ?? '')
        );

        return $incident->refresh();
    }

    /**
     * Resolve an incident with the summary describing how it was closed out.
     *
     * @param  array<string, mixed>  $brief
     */
    public function resolveWithBrief(Incident $incident, array $brief, int $actorId): Incident
    {
        $incident->update([
            'status'             => 'resolved',
            'resolution_summary' => $brief['resolution_summary'] ?? $incident->resolution_summary,
            'resolved_at'        => now(),
            'resolved_by'        => $actorId,
        ]);

        $this->recordTimeline(
            $incident,
            'Resolved: ' . ($brief['resolution_summary'] ?? '')
        );

        return $incident->refresh();
    }

    /**
     * Append one entry to the shared incident timeline, so the Control Room and
     * the supervisor detail page read exactly the same history.
     */
    private function recordTimeline(Incident $incident, string $comment): void
    {
        $comment = trim($comment);

        if ($comment === '') {
            return;
        }

        IncidentComment::create([
            'incident_id' => $incident->id,
            'user_id'     => Auth::id(),
            'comment'     => $comment,
            'is_internal' => false,
        ]);
    }

    /**
     * Assign an incident to a user.
     */
    public function assign(Incident $incident, int $assignedTo): Incident
    {
        $incident->update([
            'assigned_to' => $assignedTo,
            'status'      => 'in_progress',
        ]);

        return $incident;
    }

    /**
     * Delete an incident.
     */
    public function delete(Incident $incident): void
    {
        try {
            $incident->delete();
        } catch (\Throwable $e) {
            Log::warning('IncidentService::delete failed: ' . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Flag a guard linked to an incident when the request requests it.
     */
    private function flagGuard(Incident $incident, Request $request): void
    {
        \App\Models\Flag::create([
            'flaggable_type' => \App\Models\Guards\Guard::class,
            'flaggable_id'   => $incident->guard_id,
            'reason'         => $request->input('flag_reason') ?? 'Incident involvement',
            'details'        => $request->input('flag_details') ?? ('Guard was linked to incident ID: ' . $incident->id),
            'reported_by'    => Auth::id(),
            'status'         => 'pending_review',
            'site_id'        => $incident->client_site_id,
        ]);
    }
}
