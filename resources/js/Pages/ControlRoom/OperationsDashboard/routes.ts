/**
 * Operations Dashboard — route name constants
 *
 * Centralises every route name the dashboard pages and components reference.
 * All call sites should import from here and use `safeRoute(routes.xxx)`.
 */
export const routes = {
  // Quick action tiles
  coverageIndex: 'operations.coverage.index',
  guardsIndex: 'operations.guards.index',
  coverageSites: 'operations.coverage.sites',
  shiftsIndex: 'operations.shifts.index',
  reportsIndex: 'operations.reports.index',

  // QR scans data endpoint
  qrScansData: 'control-room.operations-data.qr-scans',

  // Detail modals (handled by shared components, not routes)
  // qrScanDetail: 'control-room.qr-scans.show', // not used - modal only
  // checkpointDetail: 'control-room.checkpoints.show', // not used - modal only
} as const;

export type OperationsDashboardRoute = (typeof routes)[keyof typeof routes];