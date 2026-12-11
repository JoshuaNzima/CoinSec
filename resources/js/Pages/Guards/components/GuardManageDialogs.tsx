import React from 'react';
import ConfirmModal from '@/Components/ConfirmModal';
import ReasonModal from '@/Components/ReasonModal';
import AssignSiteModal from '@/Components/Guards/AssignSiteModal';
import GuardFormDialog from '@/Pages/Guards/components/GuardFormDialog';
import GuardDetailsDialog from '@/Pages/Guards/components/GuardDetailsDialog';
import AssignSupervisorDialog from '@/Pages/Guards/components/AssignSupervisorDialog';
import BulkCoverDialog, { type BulkCoverSubmission } from '@/Pages/Guards/components/BulkCoverDialog';
import { guardStatusAction } from '@/Pages/Guards/guardStatusActions';
import type {
  GuardManageHandlers,
  GuardManageOptions,
  GuardManageRequest,
} from '@/Pages/Guards/guardManageRequest';
import type { GuardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import type { GuardsMode } from '@/types/guards';

/**
 * The one dialog the guard-management surface has open.
 *
 * It is a switch over `GuardManageRequest` rather than seven dialogs each
 * holding its own `open` flag, so two can never be open at once and the guard a
 * dialog belongs to is part of the request. Every write is handed straight to
 * `handlers`, which the page builds from the mode's action modules.
 *
 * The assign-site dialog is the shared `AssignSiteModal`: it already resolves
 * its own site list and its own assign / unassign endpoints from `scope`.
 */
export default function GuardManageDialogs({
  request,
  mode,
  routes,
  options,
  handlers,
  busy,
  processing,
  onClose,
}: {
  request: GuardManageRequest | null;
  mode: GuardsMode;
  routes: GuardActionRoutes;
  options: GuardManageOptions;
  handlers: GuardManageHandlers;
  /** True while any submission is in flight. */
  busy: boolean;
  /** True while the create / edit form itself is submitting. */
  processing: boolean;
  onClose: () => void;
}) {
  const isAdmin = mode === 'admin';
  const isControlRoom = mode === 'control-room';
  const formOpen = request?.kind === 'add' || request?.kind === 'edit';

  return (
    <>
      <GuardFormDialog
        open={formOpen}
        heading={request?.kind === 'edit' ? 'Edit Guard' : 'Add Guard'}
        initialData={
          request?.kind === 'edit'
            ? (request.record as Parameters<typeof GuardFormDialog>[0]['initialData'])
            : { status: 'active', guard_type: 'permanent' }
        }
        supervisors={options.supervisors}
        payrollGroups={options.payrollGroups}
        canManagePayrollGroup={options.canManagePayrollGroup}
        canAssignSupervisor={isAdmin}
        processing={processing}
        onSubmit={(data) => request && handlers.submitGuardForm(request, data)}
        onCancel={onClose}
      />

      <GuardDetailsDialog
        guard={request?.kind === 'view' ? request.guard : null}
        routes={routes}
        scope={isAdmin ? 'admin' : isControlRoom ? 'control-room' : 'hr'}
        onEdit={handlers.requestEdit}
        onAssignSite={handlers.requestAssignSite}
        onClose={onClose}
      />

      <AssignSiteModal
        open={request?.kind === 'assign-site'}
        guardId={request?.kind === 'assign-site' ? request.guard.id : null}
        zones={options.zones}
        scope={isAdmin ? 'admin' : mode === 'zone' ? 'zone' : 'control-room'}
        currentAssignment={request?.kind === 'assign-site' ? request.guard.active_assignment : null}
        onClose={onClose}
        onSuccess={() => {
          handlers.assignSiteChanged();
          onClose();
        }}
      />

      <AssignSupervisorDialog
        open={request?.kind === 'assign-supervisor'}
        guards={request?.kind === 'assign-supervisor' ? request.guards : []}
        candidates={isAdmin ? options.supervisors : options.leaders}
        label={isAdmin ? 'Supervisor' : 'Leader'}
        busy={busy}
        onSubmit={(assigneeId) => {
          if (request?.kind !== 'assign-supervisor') return;
          handlers.assignSupervisor(request.guards, assigneeId);
          onClose();
        }}
        onUnassign={
          options.canUnassignSupervisor && request?.kind === 'assign-supervisor'
            ? () => {
                handlers.unassignSupervisor(request.guards);
                onClose();
              }
            : undefined
        }
        onCancel={onClose}
      />

      <StatusChangeDialog request={request} handlers={handlers} onClose={onClose} />

      <BulkCoverDialog
        open={request?.kind === 'bulk-cover'}
        sites={options.sites}
        busy={busy}
        onSubmit={(submission: BulkCoverSubmission) => {
          handlers.bulkCover(submission);
          onClose();
        }}
        onCancel={onClose}
      />
    </>
  );
}

/**
 * The confirmation for a lifecycle change.
 *
 * Six menu entries over two shapes: a restore (reinstate) needs no reason, so
 * it gets a plain confirm; everything else asks for one, which the controller
 * appends to the guard's notes.
 */
function StatusChangeDialog({
  request,
  handlers,
  onClose,
}: {
  request: GuardManageRequest | null;
  handlers: GuardManageHandlers;
  onClose: () => void;
}) {
  if (request?.kind !== 'status') return null;

  const spec = guardStatusAction(request.action);
  const prompt = spec.prompt ?? `Reinstate ${request.guard.name}?`;

  if (spec.prompt === null) {
    return (
      <ConfirmModal
        open
        title={`${spec.label} Guard`}
        message={`${prompt} ${request.guard.name} returns to active duty.`}
        confirmLabel={spec.label}
        onConfirm={() => {
          handlers.setStatus(request.guard, request.action, '');
          onClose();
        }}
        onCancel={onClose}
      />
    );
  }

  return (
    <ReasonModal
      open
      title={`${spec.label} Guard`}
      message={prompt}
      confirmLabel={spec.label}
      onConfirm={(reason) => {
        handlers.setStatus(request.guard, request.action, reason);
        onClose();
      }}
      onCancel={onClose}
    />
  );
}
