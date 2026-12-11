// ===================================================================
// The guard-management dialog the page currently has open
// ===================================================================
// One discriminated union rather than seven booleans and a nullable guard:
// the page holds exactly one of these, and `GuardManageDialogs` switches on
// it. A dialog cannot be open for the wrong guard, because the guard is part
// of the variant that needs one.
// ===================================================================

import type { GuardStatusAction } from '@/Pages/Guards/guardStatusActions';
import type { GuardRow } from '@/types/guards';

export type GuardManageRequest =
  /** Register a new guard. */
  | { kind: 'add' }
  /** Edit a guard, with the full record the details endpoint returned. */
  | { kind: 'edit'; guard: GuardRow; record: Record<string, unknown> }
  /** Read a guard's record. */
  | { kind: 'view'; guard: GuardRow }
  /** Put a guard on a client site. */
  | { kind: 'assign-site'; guard: GuardRow }
  /** Hand a guard to a leader (Control Room) or supervisor (Admin). */
  | { kind: 'assign-supervisor'; guards: GuardRow[] }
  /** Suspend, dismiss, resign, retire, abscond or reinstate. */
  | { kind: 'status'; guard: GuardRow; action: GuardStatusAction }
  /** Sweep every scheduled guard at a site to "covered". */
  | { kind: 'bulk-cover' };

/** The lookup lists every guard dialog picks from. */
export interface GuardManageOptions {
  /** User accounts, for Admin's supervisor assignment. */
  supervisors: { id: number; name: string }[];
  /** Guards with a leader position, for Control Room's. */
  leaders: { id: number; name: string }[];
  payrollGroups: Record<string, { label: string; base_salary: number; is_position: boolean }>;
  canManagePayrollGroup: boolean;
  canUnassignSupervisor?: boolean;
  clients: { id: number; name: string }[];
  zones: { id: number; name: string }[];
  sites: { id: number; name: string; client_name: string; full_name: string }[];
}

/** Every write the open dialog may make. */
export interface GuardManageHandlers {
  /** Post the create / edit form to the mode's store or update endpoint. */
  submitGuardForm(request: GuardManageRequest, data: FormData): void;
  assignSupervisor(guards: GuardRow[], assigneeId: number): void;
  unassignSupervisor(guards: GuardRow[]): void;
  setStatus(guard: GuardRow, action: GuardStatusAction, reason: string): void;
  bulkCover(submission: { siteId: number | null; notes: string }): void;
  /** Swap the open dialog for the same guard's edit form. */
  requestEdit(guard: GuardRow): void;
  /** Swap the open dialog for the same guard's assign-site form. */
  requestAssignSite(guard: GuardRow): void;
  /** The assign-site dialog finished, so the list is stale. */
  assignSiteChanged(): void;
}

/** The guard a request is about, when it is about exactly one. */
export function requestedGuard(request: GuardManageRequest): GuardRow | null {
  switch (request.kind) {
    case 'edit':
    case 'view':
    case 'assign-site':
    case 'status':
      return request.guard;
    default:
      return null;
  }
}
