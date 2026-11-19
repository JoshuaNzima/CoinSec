import type { RosterQuickEntryFormValues, RosterQuickEntryMode } from '../quickEntryTypes';

// ===================================================================
// Quick entry submission (master Wave 3.1, Control Room cluster)
// ===================================================================
// What the dialog posts, and what it refuses to post. Two things the old body
// got wrong:
//
//  1. It held two forms. The single tab posted through the `useForm` helper and
//     the bulk tab through a bare `router.post`, so `processing` only ever
//     covered one of them: a double-click on Save in the bulk tab posted twice,
//     and the button never flipped to "Saving". One form posts both tabs now,
//     and the payload each endpoint expects is built here (the single endpoint
//     reads `guard_id`/`date`, the bulk one `guard_ids`/`dates`).
//  2. It sent the work-only fields - site, times, shift type - as `undefined`
//     for an off-day in the bulk tab and as their stale values in the single
//     tab, where the off-day branch of `manualEntry` ignores them anyway. Both
//     tabs now omit them for an off-day, so what is sent is what is meant.
//
// The bulk endpoint's own defect - it reads `$data['reason']`, a key its
// validator never accepts, for an off-day's notes, so bulk off-day notes were
// silently dropped - is fixed on the controller beside this.
// ===================================================================

/** A payload ready for `router.post` / the Inertia form helper. */
export type RosterQuickEntryPayload = Record<string, unknown>;

/** The work-only fields, present only when the entry books work. */
function workFields(values: RosterQuickEntryFormValues): RosterQuickEntryPayload {
  if (values.entry_type !== 'work') return {};
  return {
    client_site_id: values.client_site_id === '' ? null : values.client_site_id,
    start_time: values.start_time,
    end_time: values.end_time,
    shift_type: values.shift_type,
  };
}

/** The notes field, or `null` when the operator left it empty. */
function notesField(values: RosterQuickEntryFormValues): string | null {
  const notes = values.notes.trim();
  return notes === '' ? null : notes;
}

/** What `RosterController::manualEntry` validates, and nothing else. */
export function buildSingleEntryPayload(values: RosterQuickEntryFormValues): RosterQuickEntryPayload {
  return {
    guard_id: values.guard_id,
    date: values.date,
    entry_type: values.entry_type,
    ...workFields(values),
    notes: notesField(values),
  };
}

/**
 * What `RosterController::manualEntryBulk` validates, and nothing else.
 *
 * Both lists are sorted into a stable order - guards by id, days
 * chronologically, which for `Y-m-d` is its lexical order - so two operators
 * who ticked the same boxes post the same body.
 */
export function buildBulkEntryPayload(values: RosterQuickEntryFormValues): RosterQuickEntryPayload {
  return {
    guard_ids: [...values.guard_ids].sort((left, right) => left - right),
    dates: [...values.dates].sort(),
    entry_type: values.entry_type,
    ...workFields(values),
    notes: notesField(values),
  };
}

/**
 * The first thing missing from a submission, as a sentence for the operator, or
 * `null` when the form is ready to post.
 *
 * The server validates all of this too, and its messages render under the
 * fields, but the two selection rules below are the ones that would otherwise
 * cost a round trip and come back as a field error on a checkbox list with no
 * field to point at.
 */
export function missingQuickEntrySelection(
  mode: RosterQuickEntryMode,
  values: RosterQuickEntryFormValues,
): string | null {
  if (mode === 'single') {
    if (values.guard_id === '') return 'Select a guard';
    if (values.date === '') return 'Select a date';
    return null;
  }

  if (values.guard_ids.length === 0) return 'Select at least one guard';
  if (values.dates.length === 0) return 'Select at least one day';
  return null;
}
