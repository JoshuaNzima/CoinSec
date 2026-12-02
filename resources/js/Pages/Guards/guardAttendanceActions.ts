// ===================================================================
// Guard attendance writes, bound to a mode (Guards plan Phase 1)
// ===================================================================
// The same "Present" button does not post the same body on every surface.
// Control Room's `mark-present` validates `guard_id`, an optional
// `client_site_id` and `notes` and rejects everything else, while the
// supervisor pipeline accepts a check-in time, a photo and a backdate pair.
// Folding that difference in here is what lets `useGuardAttendance` stay a
// state holder and the list stay a view.
//
// A `null` route means the mode genuinely has no such endpoint - Control Room
// has no bulk check-in - so the matching method posts nothing rather than
// guessing a URL.
//
// This is the `Pages/Downs/downActions.ts` pattern applied to attendance.
// ===================================================================

import { router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import { guardActionRoutes } from '@/Pages/Guards/guardActionRoutes';
import type { GuardRow, GuardsMode } from '@/types/guards';
import type { CheckInSubmission } from '@/Pages/Guards/components/CheckInDialog';
import type { CheckOutSubmission } from '@/Pages/Guards/components/CheckOutDialog';
import type { BulkCheckInSubmission } from '@/Pages/Guards/components/BulkCheckInDialog';
import type { BulkCheckOutSubmission } from '@/Pages/Guards/components/BulkCheckOutDialog';
import type { ImportSubmission } from '@/Pages/Guards/components/ImportGuardsDialog';

/** The site a "mark covered" sweep applies to. */
export interface BulkCoverTarget {
  siteId: number | null;
  notes: string;
}

/** Today's date as `YYYY-MM-DD`, which is what the attendance column stores. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The current wall-clock time as `HH:mm`. */
function now(): string {
  return new Date().toTimeString().slice(0, 5);
}

/**
 * Called once a write has settled, whether it succeeded or failed.
 *
 * The page's busy flag is cleared from here rather than guessed at with a
 * timer: Inertia runs `onFinish` after the response is applied, which is the
 * exact moment the buttons can be re-enabled.
 */
export type GuardSettled = () => void;

/** Every attendance write a guards surface makes, for one mode. */
export interface GuardAttendanceActions {
  checkIn(guard: GuardRow, submission: CheckInSubmission, settled?: GuardSettled): void;
  checkOut(guard: GuardRow, submission: CheckOutSubmission, settled?: GuardSettled): void;
  bulkCheckIn(guardIds: number[], submission: BulkCheckInSubmission, settled?: GuardSettled): void;
  bulkCheckOut(guardIds: number[], submission: BulkCheckOutSubmission, settled?: GuardSettled): void;
  quickPresent(guard: GuardRow, siteId: number | null, settled?: GuardSettled): void;
  quickAbsent(
    guard: GuardRow,
    siteId: number | null,
    settled?: GuardSettled,
    submission?: { standbyGuardId: number | null; makePermanent: boolean; defaultOffDay: number | null },
  ): void;
  bulkCover(target: BulkCoverTarget, settled?: GuardSettled): void;
  importGuards(submission: ImportSubmission, onDone: () => void): void;
}

/** True when an entry is a real endpoint for this mode. */
function has(routeName: string | null): routeName is string {
  return routeName !== null;
}

/** The options every attendance write shares, with the caller's settle hook. */
function attendanceOptions(settled?: GuardSettled) {
  return {
    preserveScroll: true,
    preserveState: true,
    onSuccess: () => router.reload(),
    onFinish: () => settled?.(),
  };
}

/** Build the attendance actions for a mode. */
export function guardAttendanceActions(mode: GuardsMode): GuardAttendanceActions {
  const routes = guardActionRoutes(mode);
  const isControlRoom = mode === 'control-room';

  return {
    checkIn: (guard, submission, settled) => {
      if (!has(routes.checkIn)) return;

      const body = new FormData();
      body.append('guard_id', String(guard.id));
      body.append('client_site_id', String(submission.siteId));
      if (submission.time) body.append('time', submission.time);
      if (submission.notes) body.append('notes', submission.notes);
      if (submission.photo) body.append('photo', submission.photo);
      if (submission.backdate) {
        body.append('backdate', '1');
        body.append('backdate_reason', submission.backdateReason);
      }

      router.post(safeRoute(routes.checkIn), body, { ...attendanceOptions(settled), forceFormData: true });
    },

    checkOut: (guard, submission, settled) => {
      if (!has(routes.checkOut)) return;

      const body = new FormData();
      body.append('guard_id', String(guard.id));
      if (submission.time) body.append('time', submission.time);
      if (submission.notes) body.append('notes', submission.notes);
      if (submission.photo) body.append('photo', submission.photo);

      router.post(safeRoute(routes.checkOut), body, { ...attendanceOptions(settled), forceFormData: true });
    },

    bulkCheckIn: (guardIds, submission, settled) => {
      if (!has(routes.bulkCheckIn)) return;

      const body = new FormData();
      body.append('guard_ids', JSON.stringify(guardIds));
      if (submission.siteId !== null) body.append('client_site_id', String(submission.siteId));
      if (submission.time) body.append('time', submission.time);
      if (submission.notes) body.append('notes', submission.notes);
      if (submission.backdate) {
        body.append('backdate', '1');
        body.append('backdate_reason', submission.backdateReason);
      }

      router.post(safeRoute(routes.bulkCheckIn), body, { ...attendanceOptions(settled), forceFormData: true });
    },

    bulkCheckOut: (guardIds, submission, settled) => {
      if (!has(routes.bulkCheckOut)) return;

      const body = new FormData();
      body.append('guard_ids', JSON.stringify(guardIds));
      if (submission.time) body.append('time', submission.time);
      if (submission.notes) body.append('notes', submission.notes);

      router.post(safeRoute(routes.bulkCheckOut), body, { ...attendanceOptions(settled), forceFormData: true });
    },

    quickPresent: (guard, siteId, settled) => {
      if (!has(routes.checkIn)) return;

      const body = new FormData();
      body.append('guard_id', String(guard.id));
      if (siteId !== null) body.append('client_site_id', String(siteId));
      // Control Room's mark-present has no time column to write; the supervisor
      // pipeline does, so the field rides along and is ignored where it cannot
      // be honoured.
      if (!isControlRoom) body.append('time', now());

      router.post(safeRoute(routes.checkIn), body, { ...attendanceOptions(settled), forceFormData: true });
    },

    quickAbsent: (guard, siteId, settled, submission) => {
      if (!has(routes.manualAttendance)) return;

      // Control Room's mark-absent takes the guard and nothing else: it writes
      // today's row itself and refuses a guard who is already checked in.
      if (isControlRoom) {
        router.post(
          safeRoute(routes.manualAttendance),
          {
            guard_id: guard.id,
            standby_guard_id: submission?.standbyGuardId ?? undefined,
            make_permanent: submission?.makePermanent ? 1 : 0,
            default_off_day: submission?.defaultOffDay ?? undefined,
          },
          attendanceOptions(settled),
        );
        return;
      }

      if (siteId === null) return;

      router.post(
        safeRoute(routes.manualAttendance),
        {
          guard_id: guard.id,
          client_site_id: siteId,
          date: today(),
          check_in_time: now(),
          status: 'absent',
        },
        attendanceOptions(settled),
      );
    },

    bulkCover: (target, settled) => {
      if (!has(routes.bulkCover)) return;

      router.post(
        safeRoute(routes.bulkCover),
        {
          client_site_id: target.siteId ?? undefined,
          notes: target.notes || undefined,
        },
        {
          preserveScroll: true,
          onSuccess: () => router.reload(),
          onFinish: () => settled?.(),
        },
      );
    },

    importGuards: (submission, onDone) => {
      if (!has(routes.importGuards)) return;

      const body = new FormData();
      body.append('file', submission.file);
      body.append('allow_updates', submission.allowUpdates ? '1' : '0');

      router.post(safeRoute(routes.importGuards), body, {
        preserveScroll: true,
        onSuccess: () => onDone(),
      });
    },
  };
}

/** The first managed site, used as the quick-action fallback when nothing is scanned. */
export function defaultSiteId(sites: { id: number }[]): number | null {
  return sites.length > 0 ? sites[0].id : null;
}
