import type { InertiaFormProps } from '@inertiajs/react';

// ===================================================================
// Quick roster entry types (master Wave 3.1, Control Room cluster)
// ===================================================================
// The shapes the shared manual-entry form is built from. It used to declare a
// local `Guard` and `Site` inline - with `employee_id?: string`, which excluded
// the `null` the roster controller actually sends, so the page could not pass
// its own typed guard list to it without a cast.
//
// `employee_id` here is `string | null | undefined`, which is what the column
// holds and what `RosterController::index` serialises.
// ===================================================================

/** Which tab of the dialog is showing. */
export type RosterQuickEntryMode = 'single' | 'bulk';

/** Whether the entry books work or records an off-day. */
export type RosterQuickEntryKind = 'work' | 'off';

/** The five shift kinds the controller accepts. */
export type RosterQuickEntryShiftType = 'day' | 'night' | 'morning' | 'evening' | 'custom';

/** A guard the entry can be recorded against. */
export interface RosterQuickEntryGuard {
  id: number;
  name: string;
  employee_id?: string | null;
  /**
   * The guard's standing weekly off day, `0` = Sunday through `6` = Saturday.
   *
   * The bulk tab's day picker offers it as a one-tap shortcut, which is what the
   * old dialog drew - except that its `Guard` type declared the field while
   * `RosterController::index` never selected it, so `guard.default_off_day` was
   * always `undefined` and the button could never appear. The controller sends
   * it from Revision 19.
   */
  default_off_day?: number | null;
}

/** A site the entry can be recorded against. */
export interface RosterQuickEntrySite {
  id: number;
  name: string;
}

/**
 * One form backing both tabs.
 *
 * The keys are the union of what the single and the bulk submit send: the single
 * endpoint reads `guard_id`, `date` and the shift fields, the bulk endpoint reads
 * `guard_ids` and `dates`. One form rather than two keeps the mode switch from
 * throwing away half of what the operator has already typed.
 */
export interface RosterQuickEntryFormValues {
  guard_id: number | '';
  dates: string[];
  guard_ids: number[];
  date: string;
  entry_type: RosterQuickEntryKind;
  client_site_id: number | '';
  start_time: string;
  end_time: string;
  shift_type: RosterQuickEntryShiftType;
  notes: string;
}

/** The per-field error map Inertia hands back. */
export type RosterQuickEntryErrors = Partial<Record<keyof RosterQuickEntryFormValues, string>>;

/** The slice of the Inertia form the field components are handed. */
export type RosterQuickEntryFormBinding = Pick<
  InertiaFormProps<RosterQuickEntryFormValues>,
  'data' | 'errors' | 'setData'
>;

export interface RosterQuickEntryDialogProps {
  open: boolean;
  guards: RosterQuickEntryGuard[];
  sites: RosterQuickEntrySite[];
  /** Dismiss without writing. */
  onClose: () => void;
  /** A write succeeded; the caller should reload. */
  onSaved: () => void;
  /** Pre-select a day, as `YYYY-MM-DD`. */
  initialDate?: string;
  /** Pre-select a guard. */
  initialGuardId?: number;
  /** The Monday the bulk tab's day picker works from. */
  weekStart?: string;
}
