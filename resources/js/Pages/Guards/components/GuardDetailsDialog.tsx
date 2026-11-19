import React from 'react';
import GuardDetailsModal from '@/Components/Guards/GuardDetailsModal';
import {
  fetchGuardRecord,
  updateGuardCompliance,
  type ComplianceUpdate,
} from '@/Pages/Guards/guardRecordApi';
import type { GuardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import type { GuardRow } from '@/types/guards';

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
  scope: 'admin' | 'control-room';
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
    });

    return () => controller.abort();
  }, [guardId, routes]);

  const handleComplianceUpdate = React.useCallback(
    async (targetGuardId: number, data: ComplianceUpdate) => {
      const confirmed = await updateGuardCompliance(routes, targetGuardId, data);
      if (!confirmed) return;
      setRecord((current) => (current ? { ...current, ...confirmed } : current));
    },
    [routes],
  );

  // Until the record lands the shared modal shows its own spinner, so the row
  // is passed through as a stub rather than withheld.
  const modalGuard = (record ?? (guard ? { ...guard } : null)) as Parameters<typeof GuardDetailsModal>[0]['guard'];

  return (
    <GuardDetailsModal
      open={guard !== null}
      onClose={onClose}
      guard={modalGuard}
      scope={scope}
      onComplianceUpdate={routes.compliance === null ? undefined : handleComplianceUpdate}
      onEdit={onEdit && guard ? () => onEdit(guard) : undefined}
      onAssign={onAssignSite && guard ? () => onAssignSite(guard) : undefined}
    />
  );
}
