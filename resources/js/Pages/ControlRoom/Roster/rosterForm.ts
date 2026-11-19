import type { InertiaFormProps } from '@inertiajs/react';
import type { RosterEvent, RosterGuard, RosterOffDayFormValues } from './rosterTypes';

export { ROSTER_FIELD_CLASS, toNumericField } from '@/Components/Roster/rosterFields';

// ===================================================================
// Roster form helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The things the roster's two off-day dialogs agree on: the class their controls
// wear, how a numeric select is read, the empty form, and how an existing
// off-day is loaded back into the form. The old page declared the empty values
// twice - once per dialog - and the edit dialog's loader read four fields off an
// `any`-typed event.
//
// `number | ''` is what an HTML select actually holds, which is why nothing
// here needs a cast (core 1.1). The "no guard selected" state is `''` and not
// `0`, so a guard with id 0 could never be confused with an empty form.
// ===================================================================

/** The per-field error map Inertia hands back. */
export type RosterOffDayFormErrors = Partial<Record<keyof RosterOffDayFormValues, string>>;

/** The empty off-day form, so both dialogs start from one definition. */
export const EMPTY_OFF_DAY_FORM: RosterOffDayFormValues = {
  guard_id: '',
  start_date: '',
  end_date: '',
  reason: '',
};

/**
 * The slice of an Inertia form the field body needs.
 *
 * The fields read the values, the error map and the setter and nothing else, so
 * that is all they are handed - which is what lets one field body serve both the
 * add and the edit dialog without either owning the other's form.
 */
export type RosterOffDayFormBinding = Pick<
  InertiaFormProps<RosterOffDayFormValues>,
  'data' | 'errors' | 'setData'
>;

/** The off-day form a blank "add" dialog opens on. */
export function blankOffDayForm(guards: RosterGuard[]): RosterOffDayFormValues {
  return { ...EMPTY_OFF_DAY_FORM, guard_id: guards[0]?.id ?? '' };
}

/**
 * Load an existing off-day into the edit form.
 *
 * The event's `meta` carries the *range* the off-day was recorded over, while
 * `date` is the single day the calendar drew it on. The form edits the range,
 * so `meta.start_date` wins and `event.date` is only the fallback for a record
 * whose start the endpoint did not send.
 */
export function offDayFormFromEvent(event: RosterEvent | null, guards: RosterGuard[]): RosterOffDayFormValues {
  if (!event || event.type !== 'off_day') {
    return blankOffDayForm(guards);
  }

  return {
    guard_id: event.meta?.guard_id ?? guards[0]?.id ?? '',
    start_date: event.meta?.start_date ?? event.date ?? '',
    end_date: event.meta?.end_date ?? '',
    reason: event.meta?.reason ?? '',
  };
}
