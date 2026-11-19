import type { IncidentRow } from './incidentTypes';

// ===================================================================
// Incidents form shapes (master Wave 3.1, Control Room cluster)
// ===================================================================
// The create and edit payloads, declared once. `IncidentService::validateStore`
// and `::update` accept different sets - the create form links a guard and can
// raise a flag in the same submit, the update form moves the status - so the
// two are separate types rather than one loose one the pages each re-declare.
//
// Every id is a string: it arrives from a picker, and the controller validates
// it with an `exists:` rule. The empty string is a real value here - it means
// "nothing chosen" - so the fields carry `string` rather than casting it away,
// which is why the old bodies' `as string` casts are gone.
// ===================================================================

/** The create form's payload. */
export interface CreateIncidentFormValues {
  title: string;
  type: string;
  severity: string;
  description: string;
  location: string;
  client_id: string;
  client_site_id: string;
  guard_id: string;
  flag_guard: boolean;
  flag_reason: string;
  flag_details: string;
}

/** The create form's starting values, so the dialog starts from one definition. */
export const EMPTY_CREATE_INCIDENT: CreateIncidentFormValues = {
  title: '',
  type: '',
  severity: '',
  description: '',
  location: '',
  client_id: '',
  client_site_id: '',
  guard_id: '',
  flag_guard: false,
  flag_reason: '',
  flag_details: '',
};

/** The edit form's payload. */
export interface EditIncidentFormValues {
  title: string;
  type: string;
  severity: string;
  description: string;
  location: string;
  status: string;
  client_id: string;
  client_site_id: string;
}

/** Build the edit form's starting values from the incident being edited. */
export function incidentToEditForm(incident: IncidentRow): EditIncidentFormValues {
  return {
    title: incident.title ?? '',
    type: incident.type ?? '',
    severity: incident.severity ?? '',
    description: incident.description ?? '',
    location: incident.location ?? '',
    status: incident.status ?? 'open',
    client_id: incident.client_id ? String(incident.client_id) : '',
    client_site_id: incident.client_site_id ? String(incident.client_site_id) : '',
  };
}

/**
 * The subset of an Inertia form the shared field bodies bind to.
 *
 * Generic over the payload so the same field markup serves both the create
 * dialog and the edit page, and `setData` stays key-checked at each call site.
 */
export interface IncidentFormBinding<T> {
  data: T;
  setData: <K extends keyof T>(key: K, value: T[K]) => void;
  errors: Partial<Record<keyof T, string>>;
}
