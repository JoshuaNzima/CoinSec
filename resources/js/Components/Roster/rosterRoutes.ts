import { safeRoute } from '@/utils/route';

// ===================================================================
// Roster route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route name the roster surface links to, posts to or polls, resolved
// once. The two pages and the twelve shared components used to spell thirty-odd
// raw `route(` calls between them, which is how a renamed route became a
// runtime 500 rather than a dead link. Routing them through `safeRoute` means
// a missing name returns '#' instead of throwing and blanking the board
// (core 5.1, contract 8.11).
//
// It lives beside the shared components rather than in either page's folder
// because both pages and every modal below `Components/Roster/` read from it -
// one home for the cluster's routing, as the K9 and Incidents clusters have.
// ===================================================================

export const rosterRoutes = {
  /** The monthly roster page. */
  index: (): string => safeRoute('control-room.roster.index'),

  /** The weekly planner page. */
  weekly: (): string => safeRoute('control-room.roster.weekly'),

  /** The calendar overlay's holiday + off-day feed. Values are appended by the caller. */
  events: (): string => safeRoute('control-room.roster.events'),

  /** Record one off-day. */
  offDaysStore: (): string => safeRoute('control-room.roster.off-days.store'),

  /** Amend one off-day. */
  offDaysUpdate: (offDayId: number): string => safeRoute('control-room.roster.off-days.update', offDayId),

  /** Remove one off-day. */
  offDaysDestroy: (offDayId: number): string => safeRoute('control-room.roster.off-days.destroy', offDayId),

  /** Record off-days for a whole selection at once. */
  offDaysBulk: (): string => safeRoute('control-room.roster.off-days.bulk'),

  /** The weekly planner's grid payload. */
  weeklyData: (): string => safeRoute('control-room.roster.weekly.data'),

  /** One supervisor's saved plan for a week. */
  weeklyPlan: (): string => safeRoute('control-room.roster.weekly.plan'),

  /** Write one plan entry immediately. */
  weeklyPlanEntry: (): string => safeRoute('control-room.roster.weekly.plan.entry'),

  /** Save the staged draft. */
  weeklyPlanSave: (): string => safeRoute('control-room.roster.weekly.plan.save'),

  /** Publish (and lock) the week. */
  weeklyPlanPublish: (): string => safeRoute('control-room.roster.weekly.plan.publish'),

  /** Carry last week's relief assignments into this one. */
  weeklyReuse: (): string => safeRoute('control-room.roster.weekly.reuse'),

  /** Create or amend a manual shift. */
  manualShiftsUpsert: (): string => safeRoute('control-room.roster.manual-shifts.upsert'),

  /** Remove a manual shift. */
  manualShiftsDelete: (): string => safeRoute('control-room.roster.manual-shifts.delete'),

  /** Assign a reliever to a site for a day. */
  reliefAssign: (): string => safeRoute('control-room.roster.relief.assign'),

  /** Assign a reliever across a week. */
  reliefAssignBulk: (): string => safeRoute('control-room.roster.relief.assign-bulk'),

  /** Clear a relief assignment. */
  reliefDelete: (): string => safeRoute('control-room.roster.relief.delete'),

  /** The one-off manual roster entry. */
  manualEntry: (): string => safeRoute('control-room.roster.manual-entry'),

  /** The bulk manual roster entry. */
  manualEntryBulk: (): string => safeRoute('control-room.roster.manual-entry-bulk'),

  /** Materialise shifts for a window. */
  generateShifts: (): string => safeRoute('control-room.roster.generate-shifts'),

  /** The relief bundles list. */
  bundles: (): string => safeRoute('control-room.roster.bundles'),

  /** Create a relief bundle. */
  bundlesStore: (): string => safeRoute('control-room.roster.bundles.store'),

  /** Amend a relief bundle. */
  bundlesUpdate: (bundleId: number): string => safeRoute('control-room.roster.bundles.update', bundleId),

  /** Remove a relief bundle. */
  bundlesDestroy: (bundleId: number): string => safeRoute('control-room.roster.bundles.destroy', bundleId),

  /** Apply a relief bundle to a week. */
  bundlesApplyWeek: (bundleId: number): string => safeRoute('control-room.roster.bundles.apply-week', bundleId),

  /** Apply a rota template over a range. */
  bulkApplyTemplate: (): string => safeRoute('control-room.roster.bulk.apply-template'),

  /** Preview a rota template before applying it. */
  bulkPreviewTemplate: (): string => safeRoute('control-room.roster.bulk.preview-template'),

  /** Write rota exceptions in bulk. */
  bulkUpsertExceptions: (): string => safeRoute('control-room.roster.bulk.upsert-exceptions'),

  /** Clear rota exceptions in bulk. */
  bulkClearExceptions: (): string => safeRoute('control-room.roster.bulk.clear-exceptions'),

  /** The attendance history the roster's tools panel links to. */
  attendanceIndex: (): string => safeRoute('control-room.attendance.index'),
} as const;
