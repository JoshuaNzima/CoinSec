// ===================================================================
// Guards page action routes (master Wave 2.5, Guards plan Phase 1)
// ===================================================================
// `Pages/Guards/Index.tsx` serves several modes from one page, and the same
// button does not post to the same place in all of them. A Control Room
// operator's attendance writes go to `control-room.attendance.*`; a
// supervisor's go to `supervisor.attendance.*`, which sits behind
// `role:supervisor|sergeant` and would 403 an operator. Status changes and
// guard CRUD are the same split through the `admin.` and `control-room.`
// prefixes.
//
// Resolving the names once here is what lets one page serve both surfaces
// without a `mode === ...` branch at every call site - the same shape
// `Pages/Downs/downsMeta.ts` uses for the Downs page.
//
// A `null` entry is a genuine "this mode has no such endpoint": Control Room
// has no bulk check-in, and no mode but Control Room and Admin has an
// attendance write at all.
// ===================================================================

import type { GuardsMode } from '@/types/guards';

/** Every route a guards list action may post to, resolved for one mode. */
export interface GuardActionRoutes {
  /** The attendance writes the list makes. */
  checkIn: string | null;
  checkOut: string | null;
  /** Mark absent / manual attendance. */
  manualAttendance: string | null;
  bulkCheckIn: string | null;
  bulkCheckOut: string | null;
  /** Control Room's "mark covered" bulk action. */
  bulkCover: string | null;
  /** The guard-list CSV export and bulk import. */
  exportList: string | null;
  importGuards: string | null;
  /** The Excel template the bulk-import dialog links to. */
  importTemplate: string | null;
  /** Guard create / edit / delete. */
  guardStore: string | null;
  guardUpdate: string | null;
  guardDestroy: string | null;
  /** The guard-details JSON the details dialog reads. */
  guardJson: string | null;
  /** Lifecycle status changes. */
  suspend: string | null;
  reinstate: string | null;
  dismiss: string | null;
  abscond: string | null;
  resign: string | null;
  /** Assignments. */
  assignSite: string | null;
  assignSupervisor: string | null;
  unassignSupervisor: string | null;
  /** Compliance update, posted as JSON from the details dialog. */
  compliance: string | null;
}

/**
 * The supervisor/attendance route set.
 *
 * It is the default for every mode but Control Room because that is exactly
 * what the page posts to today - changing it is what would regress the
 * supervisor and admin surfaces.
 */
const SUPERVISOR_ATTENDANCE = {
  checkIn: 'supervisor.attendance.check-in',
  checkOut: 'supervisor.attendance.check-out',
  manualAttendance: 'supervisor.attendance.manual',
  bulkCheckIn: 'supervisor.attendance.bulk-check-in',
  bulkCheckOut: 'supervisor.attendance.bulk-check-out',
} as const;

/** Control Room's own attendance endpoints. */
const CONTROL_ROOM_ATTENDANCE = {
  checkIn: 'control-room.attendance.mark-present',
  checkOut: 'control-room.attendance.check-out',
  manualAttendance: 'control-room.attendance.mark-absent',
  // Control Room has no bulk check-in/out pair; its bulk action is "covered".
  bulkCheckIn: null,
  bulkCheckOut: null,
} as const;

/** The read-only and attendance presets share the supervisor route set. */
function attendanceRoutes(mode: GuardsMode) {
  return mode === 'control-room' ? CONTROL_ROOM_ATTENDANCE : SUPERVISOR_ATTENDANCE;
}

/** Resolve every action route for a mode. */
export function guardActionRoutes(mode: GuardsMode = 'view-only'): GuardActionRoutes {
  const attendance = attendanceRoutes(mode);
  const isControlRoom = mode === 'control-room';
  const isAdmin = mode === 'admin';

  // Admin has its own guard endpoints; Control Room has its own; every other
  // mode is read-only or attendance-only and never reaches the entries below.
  const prefix = isAdmin ? 'admin' : isControlRoom ? 'control-room' : null;

  if (prefix === null) {
    return {
      ...attendance,
      bulkCover: null,
      exportList: null,
      importGuards: null,
      importTemplate: null,
      guardJson:
        mode === 'operations'
          ? 'operations.guards.json'
          : mode === 'hr'
            ? 'hr.employees.guards.json'
            : mode === 'zone'
              ? 'zone.guards.json'
              : 'guards.json',
      guardStore: null,
      guardUpdate: null,
      guardDestroy: null,
      suspend: null,
      reinstate: null,
      dismiss: null,
      abscond: null,
      resign: null,
      assignSite: mode === 'zone' ? 'zone.guards.assign-site' : null,
      assignSupervisor: null,
      unassignSupervisor: null,
      compliance: null,
    };
  }

  return {
    ...attendance,
    bulkCover: isControlRoom ? 'control-room.attendance.mark-covered' : null,
    exportList: `${prefix}.guards.export`,
    importGuards: `${prefix}.guards.bulk-import`,
    importTemplate: `${prefix}.guards.bulk-import-template`,
    guardJson: `${prefix}.guards.json`,
    guardStore: `${prefix}.guards.store`,
    guardUpdate: `${prefix}.guards.update`,
    guardDestroy: `${prefix}.guards.destroy`,
    suspend: `${prefix}.guards.suspend`,
    reinstate: `${prefix}.guards.reinstate`,
    dismiss: `${prefix}.guards.dismiss`,
    abscond: `${prefix}.guards.abscond`,
    resign: `${prefix}.guards.resign`,
    assignSite: `${prefix}.guards.assign-site`,
    // Admin assigns a supervisor with a user id; Control Room assigns a guard
    // leader with a guard id, so the two are genuinely different endpoints.
    assignSupervisor: isAdmin ? 'guards.assign-supervisor' : 'control-room.guards.assign-supervisor',
    unassignSupervisor: isAdmin ? 'guards.unassign-supervisor' : null,
    compliance: `${prefix}.guards.compliance`,
  };
}
