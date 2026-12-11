import React from 'react';
import GuardDetailsModal from '@/Components/Guards/GuardDetailsModal';
import { fetchGuardRecord, updateGuardCompliance, type ComplianceUpdate } from '@/Pages/Guards/guardRecordApi';
import { isGuardActive } from '@/Pages/Guards/guardStatusActions';
import type { GuardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import type { GuardRow } from '@/types/guards';
import { showAlert } from '@/Components/ui/dialog-service';

export type { ComplianceUpdate };

/**
 * The guard record dialog.
 *
 * The list row only carries the columns the list draws, so the full record is
 * fetched from the mode's `guards.json` endpoint when the dialog opens - the
 * same endpoint the legacy Control Room page read. Compliance ticks post back
 * as JSON and the returned record is merged in place, so a ticked box stays
 * ticked without a full page reload.
 *
 * The dialog is open exactly while `guard` is set; the page clears it to
 * dismiss.
 */
export default function GuardDetailsDialog({
  guard,
  routes,
  scope,
  onEdit,
  onAssignSite,
  onClose,
}: {
  guard: GuardRow | null;
  routes: GuardActionRoutes;
  scope: 'admin' | 'control-room' | 'hr';
  onEdit?: (guard: GuardRow) => void;
  onAssignSite?: (guard: GuardRow) => void;
  onClose: () => void;
}) {
  const [record, setRecord] = React.useState<Record<string, unknown> | null>(null);
  const guardId = guard?.id ?? null;

  React.useEffect(() => {
    if (guardId === null) {
      setRecord(null);
      return;
    }

    const controller = new AbortController();
    setRecord(null);

    fetchGuardRecord(routes, guardId, controller.signal).then((loaded) => {
      if (!controller.signal.aborted) setRecord(loaded);
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      void showAlert(error instanceof Error ? error.message : 'Could not load guard details.');
    });

    return () => controller.abort();
  }, [guardId, routes]);

  const handleComplianceUpdate = React.useCallback(
    async (targetGuardId: number, data: ComplianceUpdate) => {
      // Throws when the write fails; the checklist catches it and tells the user.
      const confirmed = await updateGuardCompliance(routes, targetGuardId, data);

      // Merge into the loaded record - or, when the record fetch failed and the
      // dialog is showing the list row as a stub, into that stub. Without the
      // fallback a saved tick never appeared because there was no record to merge into.
      setRecord((current) => ({
        ...(current ?? ((guard ?? {}) as Record<string, unknown>)),
        ...confirmed,
      }));
    },
    [routes, guard],
  );

  // Until the record lands the shared modal shows its own spinner, so the row
  // is passed through as a stub rather than withheld.
  const modalGuard = (record ?? (guard ? { ...guard } : null)) as Parameters<typeof GuardDetailsModal>[0]['guard'];
  const canManageGuard = isGuardActive(guard?.status);

  return (
    <GuardDetailsModal
      open={guard !== null}
      onClose={onClose}
      guard={modalGuard}
      scope={scope}
      onComplianceUpdate={canManageGuard && routes.compliance !== null ? handleComplianceUpdate : undefined}
      onEdit={canManageGuard && onEdit && guard ? () => onEdit(guard) : undefined}
      onAssign={canManageGuard && onAssignSite && guard ? () => onAssignSite(guard) : undefined}
    />
  );
}
