// ===================================================================
// Guards page row normaliser
// ===================================================================
// The controllers that render `Guards/Index` do not send the same columns.
// The supervisor and attendance-backed controllers send a full `attendance`
// row; the read-only directory sends the compact `today_attendance` plus an
// `active_assignment`. The list only wants one shape, so the fold happens
// here once rather than being re-derived in every row that reads it.
// ===================================================================

import type { GuardAttendance, GuardRow } from '@/types/guards';

/**
 * Fill `attendance` and `current_assignment` from whichever shape arrived.
 *
 * A row that already carries `attendance` is returned untouched, so the
 * supervisor payload is never rewritten - only the compact directory payload
 * is expanded.
 */
export function normaliseGuardRow(row: GuardRow): GuardRow {
  const attendance = row.attendance ?? attendanceFromToday(row);
  const currentAssignment =
    row.current_assignment ??
    (row.active_assignment
      ? {
          site_name: row.active_assignment.site_name ?? '',
          client_name: row.active_assignment.client_name ?? '',
        }
      : null);

  return { ...row, attendance, current_assignment: currentAssignment };
}

/** Expand the directory's compact `today_attendance` into a full attendance row. */
function attendanceFromToday(row: GuardRow): GuardAttendance | null {
  const today = row.today_attendance;

  if (!today || (!today.check_in && !today.check_out && !today.status?.trim())) return null;

  return {
    // The compact payload carries no attendance id; it is only a display row,
    // and the check-out action re-reads the guard before it submits.
    id: 0,
    check_in_time: today.check_in,
    check_out_time: today.check_out,
    status: today.status ?? (today.check_in ? 'present' : ''),
    site: today.site ?? row.active_assignment?.site_name ?? null,
    hours_worked: null,
  };
}

/** True when the guard has an open check-in today. */
export function isCheckedIn(row: GuardRow): boolean {
  return row.attendance?.check_in_time !== null && row.attendance?.check_in_time !== undefined;
}

/** True when the guard has both a check-in and a check-out today. */
export function isCheckedOut(row: GuardRow): boolean {
  return Boolean(row.attendance?.check_out_time);
}
