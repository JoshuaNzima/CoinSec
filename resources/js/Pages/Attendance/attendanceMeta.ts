// ===================================================================
// Attendance page mode matrix (master Wave 2.5)
// ===================================================================
// `Pages/Attendance/Index.tsx` is one page rendered by three controllers,
// each in a different `mode`. This module is the single place that decides
// what a mode shows: the page never writes `if (mode === ...)` itself, on the
// same three-helper pattern `Pages/Reports/reportsMeta.ts` established.
//
//   attendanceModeFeatures(mode)  which top-level surfaces the mode renders
//   attendanceModeCopy(mode)      the page title, description and shell title
// ===================================================================

import type { AttendanceMode } from './types';

/** The mode a page with no `mode` prop falls back to. */
export const DEFAULT_ATTENDANCE_MODE: AttendanceMode = 'supervisor';

/** Every `AttendanceMode`, in the order the page's own resolution understands them. */
export const ATTENDANCE_MODES: readonly AttendanceMode[] = ['supervisor', 'control-room', 'zone-commander'];

/** The top-level surfaces a mode may switch on. */
export interface AttendanceModeFeatures {
  /** The supervisor day: scanner, stats, filters and the attendance table. */
  supervisor: boolean;
  /** The control room's previous-week history, with its Tuesday edit window. */
  controlRoom: boolean;
  /** The zone commander's guard list for today, with mark-present / check-out. */
  zoneCommander: boolean;
}

/**
 * The feature matrix, one row per mode.
 *
 * Every mode renders exactly one surface: the three controllers send three
 * different payloads and no two surfaces share a section, so the matrix is a
 * one-hot row per mode rather than a set of independent flags.
 */
export const ATTENDANCE_MODE_FEATURES: Record<AttendanceMode, AttendanceModeFeatures> = {
  supervisor: { supervisor: true, controlRoom: false, zoneCommander: false },
  'control-room': { supervisor: false, controlRoom: true, zoneCommander: false },
  'zone-commander': { supervisor: false, controlRoom: false, zoneCommander: true },
};

/** The mode's feature flags, for a `mode` that may have arrived undefined. */
export function attendanceModeFeatures(mode: AttendanceMode = DEFAULT_ATTENDANCE_MODE): AttendanceModeFeatures {
  return ATTENDANCE_MODE_FEATURES[mode] ?? ATTENDANCE_MODE_FEATURES[DEFAULT_ATTENDANCE_MODE];
}

/**
 * Coerce whatever arrived on the `mode` prop into an `AttendanceMode`.
 *
 * A controller always sends one of `ATTENDANCE_MODES`, but a stale cache or a
 * hand-typed URL can hand the page anything. An unrecognised value falls
 * through to `DEFAULT_ATTENDANCE_MODE` rather than indexing the matrix to
 * `undefined` - a wrong surface beats a blank page.
 */
export function resolveAttendanceMode(mode: unknown): AttendanceMode {
  return typeof mode === 'string' && (ATTENDANCE_MODES as readonly string[]).includes(mode)
    ? (mode as AttendanceMode)
    : DEFAULT_ATTENDANCE_MODE;
}

/** What the copy helper needs from the payload to name the page. */
export interface AttendanceModeCopyContext {
  /** The previous week's display range, which the control room title carries. */
  lastWeekRangeDisplay?: string;
}

/** The page's title block and the app shell's top-bar title. */
export interface AttendanceModeCopy {
  /** The `h1` on the page. */
  title: string;
  /** One line under the title, where the mode has one. */
  description?: string;
  /** The title the app shell renders in its top bar. */
  shellTitle: string;
}

/** The title, description and shell title for a mode. */
export function attendanceModeCopy(
  mode: AttendanceMode = DEFAULT_ATTENDANCE_MODE,
  context: AttendanceModeCopyContext = {},
): AttendanceModeCopy {
  switch (mode) {
    case 'control-room':
      return {
        title: context.lastWeekRangeDisplay
          ? `Attendance History - ${context.lastWeekRangeDisplay}`
          : 'Attendance History',
        description: "Previous week's attendance records. Control Room can edit only on Tuesdays.",
        shellTitle: 'Attendance',
      };
    case 'zone-commander':
      return { title: 'Zone Attendance', shellTitle: 'Zone Attendance' };
    default:
      return { title: 'Attendance History', shellTitle: 'Attendance' };
  }
}
