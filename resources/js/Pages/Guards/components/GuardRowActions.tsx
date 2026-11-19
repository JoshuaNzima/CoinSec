import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { isCheckedIn, isCheckedOut } from '@/Pages/Guards/guardRows';
import type { GuardModeFeatures } from '@/Pages/Guards/guardModes';
import type { GuardRow } from '@/types/guards';

interface GuardRowActionsProps {
  guard: GuardRow;
  features: GuardModeFeatures;
  /** False when a site scan is required but no site is locked. */
  canAct: boolean;
  busy: boolean;
  onCheckIn: (guard: GuardRow) => void;
  onCheckOut: (guard: GuardRow) => void;
  onQuickPresent: (guard: GuardRow) => void;
  onQuickAbsent: (guard: GuardRow) => void;
}

/**
 * The per-row attendance actions.
 *
 * Which buttons exist is decided by the mode's feature flags and the guard's
 * own attendance row, never by the caller: a guard who is already checked in
 * offers no quick-present, and a guard who has checked out offers nothing but
 * the done chip.
 */
export default function GuardRowActions({
  guard,
  features,
  canAct,
  busy,
  onCheckIn,
  onCheckOut,
  onQuickPresent,
  onQuickAbsent,
}: GuardRowActionsProps) {
  const checkedIn = isCheckedIn(guard);
  const checkedOut = isCheckedOut(guard);
  const status = guard.attendance?.status.toLowerCase();
  const scheduledOff = guard.duty_status === 'scheduled_off';

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {!checkedIn && !checkedOut && features.checkIn ? (
        <Button size="sm" disabled={!canAct || busy} onClick={() => onCheckIn(guard)}>
          <IconMapper name="LogIn" size={14} className="mr-1.5" />
          Check in
        </Button>
      ) : null}

      {!checkedIn && !checkedOut && !scheduledOff && status !== 'present' && features.quickPresent ? (
        <Button size="sm" disabled={!canAct || busy} onClick={() => onQuickPresent(guard)}>
          <IconMapper name="LogIn" size={14} className="mr-1.5" />
          Present
        </Button>
      ) : null}

      {!checkedIn && !checkedOut && !scheduledOff && status !== 'absent' && features.quickAbsent ? (
        <Button size="sm" variant="outline" disabled={!canAct || busy} onClick={() => onQuickAbsent(guard)}>
          <IconMapper name="UserX" size={14} className="mr-1.5" />
          Absent
        </Button>
      ) : null}

      {checkedIn && !checkedOut && features.checkOut ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={() => onCheckOut(guard)}>
          <IconMapper name="LogOut" size={14} className="mr-1.5" />
          Check out
        </Button>
      ) : null}

      {checkedOut ? (
        <Badge variant="success" className="gap-1 px-3 py-1.5">
          <IconMapper name="CheckCircle2" size={14} />
          Done
        </Badge>
      ) : null}
    </div>
  );
}
