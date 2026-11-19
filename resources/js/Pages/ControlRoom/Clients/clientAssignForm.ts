import type { GuardAssignFormData, SupervisorAssignFormData } from './clientTypes';

// ===================================================================
// Client assignment form defaults (master Wave 3.1, Control Room)
// ===================================================================
// The empty payloads the two assignment forms start from. Declared once here
// rather than inline in the page body so the hook and any later dialog share
// one definition of "an empty assignment form".
// ===================================================================

/** The assign-a-guard form's empty state: no site and no guard picked. */
export const EMPTY_GUARD_ASSIGN_FORM: GuardAssignFormData = {
  client_site_id: '',
  guard_id: '',
};

/** The assign-a-supervisor form's empty state. */
export const EMPTY_SUPERVISOR_ASSIGN_FORM: SupervisorAssignFormData = {
  supervisor_id: '',
};
