import { incidentRoutes } from './incidentRoutes';
import { useJsonSearch, type JsonSearchController, type JsonSearchOptions } from './useJsonSearch';
import type { IncidentGuardOption } from './incidentTypes';

// ===================================================================
// Incident guard picker (master Wave 3.1, Control Room cluster)
// ===================================================================
// The guard search the create dialog uses to link a guard in the same submit.
// `GuardController::search` filters on `q`, unlike the site endpoint's `search`,
// which is why the query key is a parameter rather than baked into the shared
// hook.
// ===================================================================

/** How a chosen guard is labelled, matching the old body's summary line. */
export function guardLabel(guard: IncidentGuardOption): string {
  return guard.employee_id ? `${guard.name} \u2022 ${guard.employee_id}` : guard.name;
}

export type GuardSearchController = JsonSearchController<IncidentGuardOption>;

export type GuardSearchOptions = Omit<JsonSearchOptions<IncidentGuardOption>, 'url' | 'param' | 'label'>;

export function useGuardSearch(options: GuardSearchOptions = {}): GuardSearchController {
  return useJsonSearch<IncidentGuardOption>({
    url: incidentRoutes.guardsSearch,
    param: 'q',
    label: guardLabel,
    ...options,
  });
}

export default useGuardSearch;
