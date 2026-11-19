import { safeRoute } from '@/utils/route';

// ===================================================================
// Zone route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route name the Zones surface calls, resolved once. The five files in
// this cluster - the index page, its cards and dialogs, the assign, map and
// reports pages - each used to spell the names out inline, which is how the
// same string drifted between the page and its quick-assign dialog. Naming
// them here means a rename touches one line, and routing every call through
// `safeRoute` means a missing route returns '#' instead of throwing and
// blanking the screen (core-system plan 5.1).
// ===================================================================

/** Every route the Zones surface links to or posts to. */
export const zoneRoutes = {
  /** The zones index. */
  index: (): string => safeRoute('control-room.zones.index'),
  /** Create a zone. */
  store: (): string => safeRoute('control-room.zones.store'),
  /** Update one zone. */
  update: (zoneId: number): string => safeRoute('control-room.zones.update', zoneId),
  /** Delete one zone. */
  destroy: (zoneId: number): string => safeRoute('control-room.zones.destroy', zoneId),
  /** The per-zone guard assignment page. */
  assign: (zoneId: number): string => safeRoute('control-room.zones.assign', zoneId),
  /** The per-zone coverage/attendance report. */
  reports: (zoneId: number): string => safeRoute('control-room.zones.reports', zoneId),
  /** The per-zone site map. */
  map: (zoneId: number): string => safeRoute('control-room.zones.map', zoneId),
  /** Recalculate one zone's required guard count. */
  recalculate: (zoneId: number): string => safeRoute('control-room.zones.recalculate', zoneId),
  /** Recalculate every zone. */
  recalculateAll: (): string => safeRoute('control-room.zones.recalculate-all'),
  /** Create a guard assignment in a zone. */
  storeAssignment: (zoneId: number): string => safeRoute('control-room.zones.assignments.store', zoneId),
  /** End an active assignment. */
  endAssignment: (zoneId: number, assignmentId: number): string =>
    safeRoute('control-room.zones.assignments.end', [zoneId, assignmentId]),
} as const;
