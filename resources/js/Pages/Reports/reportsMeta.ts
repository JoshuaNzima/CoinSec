// ===================================================================
// Reports page mode matrix (Reports plan Phase 1/2.1)
// ===================================================================
// `Pages/Reports/Index.tsx` is one page rendered by six controllers, each in
// a different `mode`. This module is the single place that decides what a
// mode shows: the page never writes `if (mode === ...)` itself, on the same
// three-helper pattern `Pages/Guards/guardModes.ts` established.
//
//   reportModeFeatures(mode)    which top-level surfaces the mode renders
//   reportModeCopy(mode)        the page title and one-line description
// ===================================================================

import type { ReportsMode } from '@/types/reports';

/** The mode a page with no `mode` prop falls back to - the widest surface. */
export const DEFAULT_REPORTS_MODE: ReportsMode = 'admin';

/** Every `ReportsMode`, in the order the page's own resolution understands them. */
export const REPORTS_MODES: readonly ReportsMode[] = [
  'supervisor',
  'control-room',
  'zone-commander',
  'admin',
  'operations',
];

/** The top-level surfaces a mode may switch on. */
export interface ReportModeFeatures {
  /** The supervisor range dashboard: stat cards, breakdown, leaders, records. */
  supervisorDashboard: boolean;
  /** The zone commander quick-stat row (month attendance, patrols, open downs). */
  zoneQuickStats: boolean;
  /** The operations day view: attendance, incidents and downs tables. */
  operationsTables: boolean;
  /** The shared custom report generator, driven by `reportTypes`. */
  reportGenerator: boolean;
}

/**
 * The feature matrix, one row per mode.
 *
 * `reportGenerator` is false wherever the controller does not send
 * `reportTypes` - the supervisor and operations controllers do not, and
 * rendering the generator against an empty option list left a dead dropdown
 * on both pages. The generator appears exactly where it has options.
 */
export const REPORT_MODE_FEATURES: Record<ReportsMode, ReportModeFeatures> = {
  supervisor: {
    supervisorDashboard: true,
    zoneQuickStats: false,
    operationsTables: false,
    reportGenerator: false,
  },
  'control-room': {
    supervisorDashboard: false,
    zoneQuickStats: false,
    operationsTables: false,
    reportGenerator: true,
  },
  'zone-commander': {
    supervisorDashboard: false,
    zoneQuickStats: true,
    operationsTables: false,
    reportGenerator: true,
  },
  admin: {
    supervisorDashboard: false,
    zoneQuickStats: false,
    operationsTables: false,
    reportGenerator: true,
  },
  operations: {
    supervisorDashboard: false,
    zoneQuickStats: false,
    operationsTables: true,
    reportGenerator: false,
  },
};

/** The mode's feature flags, for a `mode` that may have arrived undefined. */
export function reportModeFeatures(mode: ReportsMode = DEFAULT_REPORTS_MODE): ReportModeFeatures {
  return REPORT_MODE_FEATURES[mode] ?? REPORT_MODE_FEATURES[DEFAULT_REPORTS_MODE];
}

/**
 * Coerce whatever arrived on the `mode` prop into a `ReportsMode`.
 *
 * A controller always sends one of `REPORTS_MODES`, but a stale cache or a
 * hand-typed URL can hand the page anything. An unrecognised value falls
 * through to `DEFAULT_REPORTS_MODE` rather than indexing the matrix to
 * `undefined` - a wrong surface beats a blank page.
 */
export function resolveReportsMode(mode: unknown): ReportsMode {
  return typeof mode === 'string' && (REPORTS_MODES as readonly string[]).includes(mode)
    ? (mode as ReportsMode)
    : DEFAULT_REPORTS_MODE;
}

/** The page title and one-line description for a mode. */
export function reportModeCopy(mode: ReportsMode = DEFAULT_REPORTS_MODE): { title: string; description: string } {
  switch (mode) {
    case 'supervisor':
      return { title: 'Reports', description: 'Attendance and absence for your own guard pool.' };
    case 'control-room':
      return { title: 'Reports', description: 'Attendance, shifts, guard performance and site coverage.' };
    case 'zone-commander':
      return { title: 'Reports', description: 'Zone activity this month, and custom reports for your zone.' };
    case 'operations':
      return { title: 'Reports', description: 'Today\u2019s attendance, incidents and downs.' };
    default:
      return { title: 'Reports', description: 'Generate reports across the organisation.' };
  }
}
