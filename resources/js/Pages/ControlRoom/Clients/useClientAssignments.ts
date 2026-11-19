import { useCallback, useState } from 'react';
import { router, useForm } from '@inertiajs/react';
import { clientRoutes } from './clientRoutes';
import { EMPTY_GUARD_ASSIGN_FORM, EMPTY_SUPERVISOR_ASSIGN_FORM } from './clientAssignForm';
import type {
  ClientSiteAssignment,
  ClientSiteRow,
  GuardAssignFormData,
  PendingAssignmentRemoval,
  SupervisorAssignFormData,
} from './clientTypes';

// ===================================================================
// Client assignment forms (master Wave 3.1, Control Room cluster)
// ===================================================================
// The show page's two Inertia forms - assign a guard to a site, assign the
// client's supervisor - plus the confirm-to-remove step the "Remove" button
// needs. All three used to live inline in the page body, and two of them
// posted to route names that do not exist.
//
// Removing an assignment now routes through the pending-removal state rather
// than the browser's blocking `confirm()`, so the page owns one shared
// `ConfirmDialog` (design contract 7.2.4-7.2.5).
// ===================================================================

export interface ClientAssignmentsController {
  guardForm: {
    data: GuardAssignFormData;
    setData: <K extends keyof GuardAssignFormData>(key: K, value: GuardAssignFormData[K]) => void;
    processing: boolean;
    /** The first validation message the server returned, or ''. */
    error: string;
  };
  supervisorForm: {
    data: SupervisorAssignFormData;
    setData: <K extends keyof SupervisorAssignFormData>(key: K, value: SupervisorAssignFormData[K]) => void;
    processing: boolean;
    /** The first validation message the server returned, or ''. */
    error: string;
  };
  /** Assign the selected guard to the selected site. */
  submitGuard: () => void;
  /** Set the client's supervisor. */
  submitSupervisor: () => void;
  /** Clear the client's supervisor. */
  unassignSupervisor: () => void;
  /** True while the supervisor is being cleared. */
  clearingSupervisor: boolean;
  /** The assignment the confirm dialog is asking about; null when closed. */
  pendingRemoval: PendingAssignmentRemoval | null;
  /** Open the confirm dialog for one assignment. */
  requestRemoval: (assignment: ClientSiteAssignment, site: ClientSiteRow) => void;
  /** Close the confirm dialog without removing anything. */
  cancelRemoval: () => void;
  /** End the pending assignment. */
  confirmRemoval: () => void;
}

/** The first message out of an Inertia error bag, or '' when it is empty. */
function firstError(errors: Partial<Record<string, string>>): string {
  return Object.values(errors)[0] ?? '';
}

export function useClientAssignments(clientId: number): ClientAssignmentsController {
  const guardForm = useForm<GuardAssignFormData>({ ...EMPTY_GUARD_ASSIGN_FORM });
  const supervisorForm = useForm<SupervisorAssignFormData>({ ...EMPTY_SUPERVISOR_ASSIGN_FORM });
  const [pendingRemoval, setPendingRemoval] = useState<PendingAssignmentRemoval | null>(null);
  const [clearingSupervisor, setClearingSupervisor] = useState(false);

  const submitGuard = useCallback(() => {
    if (!guardForm.data.client_site_id || !guardForm.data.guard_id) return;
    guardForm.post(clientRoutes.assignGuard(clientId), {
      preserveScroll: true,
      onSuccess: () => guardForm.reset(),
    });
  }, [clientId, guardForm]);

  const submitSupervisor = useCallback(() => {
    if (!supervisorForm.data.supervisor_id) return;
    supervisorForm.post(clientRoutes.assignSupervisor(clientId), {
      preserveScroll: true,
    });
  }, [clientId, supervisorForm]);

  const unassignSupervisor = useCallback(() => {
    // A dedicated action, not `assignSupervisor` with an empty id - that is
    // what the old body did, and `required` on `supervisor_id` rejected it.
    setClearingSupervisor(true);
    router.post(
      clientRoutes.unassignSupervisor(clientId),
      {},
      {
        preserveScroll: true,
        onFinish: () => setClearingSupervisor(false),
      },
    );
  }, [clientId]);

  const requestRemoval = useCallback((assignment: ClientSiteAssignment, site: ClientSiteRow) => {
    setPendingRemoval({
      assignmentId: assignment.id,
      guardName: assignment.guard?.name ?? 'This guard',
      siteName: site.name,
    });
  }, []);

  const cancelRemoval = useCallback(() => {
    setPendingRemoval(null);
  }, []);

  const confirmRemoval = useCallback(() => {
    if (!pendingRemoval) return;
    router.delete(clientRoutes.unassignGuard(clientId, pendingRemoval.assignmentId), {
      preserveScroll: true,
      onFinish: () => setPendingRemoval(null),
    });
  }, [clientId, pendingRemoval]);

  return {
    guardForm: {
      data: guardForm.data,
      setData: guardForm.setData,
      processing: guardForm.processing,
      error: firstError(guardForm.errors),
    },
    supervisorForm: {
      data: supervisorForm.data,
      setData: supervisorForm.setData,
      processing: supervisorForm.processing,
      error: firstError(supervisorForm.errors),
    },
    submitGuard,
    submitSupervisor,
    unassignSupervisor,
    clearingSupervisor,
    pendingRemoval,
    requestRemoval,
    cancelRemoval,
    confirmRemoval,
  };
}
