import type { GuardShiftRow, GuardShiftStatus } from '../types';

// ===================================================================
// Shift presentation helpers
// ===================================================================
// The roster row, the template card and three of the dialogs each re-derived
// these by hand: which of the two relation keys a row actually carries, how a
// guard type reads, what colour a status is. They live here so the roster and
// its dialogs cannot disagree about the same shift.
// ===================================================================

/** The guard on a rostered shift. Eloquent sends `guard_relation`; a hand-built payload sends `guardRelation`. */
export function guardShiftGuard(row: GuardShiftRow): { id?: number; name: string; guard_type?: string | null } {
  return row.guard_relation ?? row.guardRelation ?? { name: 'Unassigned' };
}

/** The site on a rostered shift. */
export function guardShiftSite(row: GuardShiftRow): { id?: number; name: string } {
  return row.client_site ?? row.clientSite ?? { name: 'No Site' };
}

/** A shift's guard type, or null when none is set. */
export function guardShiftGuardType(row: GuardShiftRow): string | null {
  return guardShiftGuard(row).guard_type ?? null;
}

/** How a guard type reads on screen. */
export function guardTypeLabel(type: string): string {
  if (type === 'permanent') return 'Standard';
  return type.charAt(0).toUpperCase() + type.slice(1);
}

/** The badge classes for a guard type. */
export function guardTypeBadgeClass(type: string): string {
  if (type === 'reliever') return 'bg-coin-100 text-coin-700 dark:bg-coin-900/30 dark:text-coin-300';
  if (type === 'standby') return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300';
  return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
}

/** The badge classes for a rostered shift's status. */
export function guardShiftStatusClass(status: string | null | undefined): string {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
    case 'in_progress':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300';
    case 'cancelled':
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
    default:
      return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
  }
}

/** The status text a rostered shift shows. */
export function guardShiftStatusLabel(status: GuardShiftStatus | string | null | undefined): string {
  if (!status) return 'Scheduled';
  return status.replace(/_/g, ' ');
}

/** True when a shift is past the point where it may still be edited or cancelled. */
export function isGuardShiftLocked(status: string | null | undefined): boolean {
  return status === 'in_progress' || status === 'completed';
}

/** The `Y-m-d` part of a serialised date, for a header or a line of copy. */
export function formatShiftDate(value: string | null | undefined): string {
  if (!value) return '';
  return String(value).substring(0, 10);
}

/**
 * The clock part of a shift time.
 *
 * `Guards\Shift` casts `start_time` / `end_time` to `datetime`, so the wire
 * value is an ISO instant ("2026-10-06T06:00:00.000000Z") and printing it raw
 * puts the whole timestamp in the row. This takes the `HH:MM` out of it and
 * returns anything that is not an ISO instant unchanged, so a payload that
 * already carries "06:00" still renders as "06:00".
 */
export function formatShiftClock(value: string | null | undefined): string {
  if (!value) return '';
  const raw = String(value);
  const match = /T(\d{2}:\d{2})/.exec(raw);
  return match ? match[1] : raw;
}
