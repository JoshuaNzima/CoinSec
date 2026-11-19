import { safeRoute } from '@/utils/route';

// ===================================================================
// Shift route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route name the Shifts surface calls, resolved once. The page and its
// seven inline dialogs used to spell each name out at the call site - which is
// how the index route string appeared twenty-one times, and how a rename got
// four of the seven dialogs and missed three. Naming them here means a rename
// touches one line, and routing every call through `safeRoute` means a missing
// route returns '#' instead of throwing and blanking the screen
// (core-system plan 5.1, design contract 8.11).
// ===================================================================

/** Every route the Shifts surface links to, fetches or posts to. */
export const shiftRoutes = {
  /** The shift management index - templates, the roster, and its filters. */
  index: (): string => safeRoute('control-room.shifts.index'),
  /** Create a shift template. */
  store: (): string => safeRoute('control-room.shifts.store'),
  /** Update one shift template. */
  update: (shiftId: number): string => safeRoute('control-room.shifts.update', shiftId),
  /** Fetch one template as JSON, for the view dialog. */
  show: (shiftId: number): string => safeRoute('control-room.shifts.show', shiftId),
  /** Suggest a required-guard count for a set of sites. */
  requiredGuards: (): string => safeRoute('control-room.shifts.required-guards'),

  /** Fetch one rostered guard shift as JSON. */
  guardShiftShow: (shiftId: number): string => safeRoute('control-room.guard-shifts.show', shiftId),
  /** Reassign one rostered guard shift. */
  guardShiftUpdate: (shiftId: number): string => safeRoute('control-room.guard-shifts.update', shiftId),
  /** Cancel one rostered guard shift. */
  guardShiftCancel: (shiftId: number): string => safeRoute('control-room.guard-shifts.cancel', shiftId),
  /** Cancel, reassign the guard, or reassign the site for many shifts at once. */
  guardShiftBulk: (): string => safeRoute('control-room.guard-shifts.bulk'),
} as const;

/** The id a per-shift route falls back to when no shift is selected. */
export const NO_SHIFT_ID = 0;
