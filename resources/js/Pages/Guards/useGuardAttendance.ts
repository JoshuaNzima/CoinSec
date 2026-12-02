// ===================================================================
// Guard attendance submissions (Supervisor plan Phase 5, Guards Phase 1)
// ===================================================================
// Every attendance write the guards page can make lives here, so the page
// itself stays a view. The mode decides where each write goes: a Control Room
// operator's "Present" posts to `control-room.attendance.mark-present`, a
// supervisor's to `supervisor.attendance.check-in`, and a mode with no such
// endpoint posts nothing at all.
//
// The route resolution and body building are `guardAttendanceActions`' job;
// this hook only owns the two busy flags and hands the bound actions to the
// page.
// ===================================================================

import { useCallback, useMemo, useState } from 'react';
import {
  defaultSiteId,
  guardAttendanceActions,
  type BulkCoverTarget,
} from '@/Pages/Guards/guardAttendanceActions';
import type { ActiveScanLock } from '@/types/supervisor';
import type { GuardRow, GuardsMode, GuardSiteOption } from '@/types/guards';
import type { CheckInSubmission } from '@/Pages/Guards/components/CheckInDialog';
import type { CheckOutSubmission } from '@/Pages/Guards/components/CheckOutDialog';
import type { BulkCheckInSubmission } from '@/Pages/Guards/components/BulkCheckInDialog';
import type { BulkCheckOutSubmission } from '@/Pages/Guards/components/BulkCheckOutDialog';
import type { ImportSubmission } from '@/Pages/Guards/components/ImportGuardsDialog';

export interface GuardAttendanceApi {
  submitting: boolean;
  importing: boolean;
  checkIn: (guard: GuardRow, submission: CheckInSubmission) => void;
  checkOut: (guard: GuardRow, submission: CheckOutSubmission) => void;
  bulkCheckIn: (guardIds: number[], submission: BulkCheckInSubmission) => void;
  bulkCheckOut: (guardIds: number[], submission: BulkCheckOutSubmission) => void;
  quickPresent: (guard: GuardRow, fallbackSiteId: number | null, activeScan: ActiveScanLock | null) => void;
  quickAbsent: (
    guard: GuardRow,
    fallbackSiteId: number | null,
    activeScan: ActiveScanLock | null,
    submission?: { standbyGuardId: number | null; makePermanent: boolean; defaultOffDay: number | null },
  ) => void;
  bulkCover: (target: BulkCoverTarget) => void;
  importGuards: (submission: ImportSubmission, onDone: () => void) => void;
}

/** The site an action should use: the scan lock first, then the caller's default. */
function resolveSiteId(activeScan: ActiveScanLock | null, fallbackSiteId: number | null): number | null {
  return activeScan?.site_id ?? fallbackSiteId;
}

/**
 * The attendance writes, wired to a mode's endpoints.
 *
 * `mode` decides the routes; everything else is state. Every method releases
 * the `submitting` flag from the action layer's `onFinish`, so a rejected
 * request re-enables the buttons exactly like a successful one.
 */
export default function useGuardAttendance(mode: GuardsMode = 'view-only'): GuardAttendanceApi {
  const [submitting, setSubmitting] = useState(false);
  const [importing, setImporting] = useState(false);

  const actions = useMemo(() => guardAttendanceActions(mode), [mode]);

  // The settle hook every write hands to Inertia: one render to drop the flag.
  const settled = useCallback(() => setSubmitting(false), []);

  const checkIn = useCallback(
    (guard: GuardRow, submission: CheckInSubmission) => {
      setSubmitting(true);
      actions.checkIn(guard, submission, settled);
    },
    [actions, settled],
  );

  const checkOut = useCallback(
    (guard: GuardRow, submission: CheckOutSubmission) => {
      setSubmitting(true);
      actions.checkOut(guard, submission, settled);
    },
    [actions, settled],
  );

  const bulkCheckIn = useCallback(
    (guardIds: number[], submission: BulkCheckInSubmission) => {
      setSubmitting(true);
      actions.bulkCheckIn(guardIds, submission, settled);
    },
    [actions, settled],
  );

  const bulkCheckOut = useCallback(
    (guardIds: number[], submission: BulkCheckOutSubmission) => {
      setSubmitting(true);
      actions.bulkCheckOut(guardIds, submission, settled);
    },
    [actions, settled],
  );

  const quickPresent = useCallback(
    (guard: GuardRow, fallbackSiteId: number | null, activeScan: ActiveScanLock | null) => {
      setSubmitting(true);
      actions.quickPresent(guard, resolveSiteId(activeScan, fallbackSiteId), settled);
    },
    [actions, settled],
  );

  const quickAbsent = useCallback(
    (
      guard: GuardRow,
      fallbackSiteId: number | null,
      activeScan: ActiveScanLock | null,
      submission?: { standbyGuardId: number | null; makePermanent: boolean; defaultOffDay: number | null },
    ) => {
      setSubmitting(true);
      actions.quickAbsent(guard, resolveSiteId(activeScan, fallbackSiteId), settled, submission);
    },
    [actions, settled],
  );

  const bulkCover = useCallback(
    (target: BulkCoverTarget) => {
      setSubmitting(true);
      actions.bulkCover(target, settled);
    },
    [actions, settled],
  );

  const importGuards = useCallback(
    (submission: ImportSubmission, onDone: () => void) => {
      setImporting(true);
      actions.importGuards(submission, () => {
        setImporting(false);
        onDone();
      });
    },
    [actions],
  );

  return {
    submitting,
    importing,
    checkIn,
    checkOut,
    bulkCheckIn,
    bulkCheckOut,
    quickPresent,
    quickAbsent,
    bulkCover,
    importGuards,
  };
}

export { defaultSiteId };
export type { GuardSiteOption };
