import type {
  RosterQuickEntryFormValues,
  RosterQuickEntryShiftType,
} from './quickEntryTypes';

// ===================================================================
// Quick roster entry helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The week arithmetic, the shift presets and the empty form. Four defects in the
// old inline versions are fixed here:
//
//  1. Every date was formatted with `toISOString().split('T')[0]` - UTC - so the
//     prefilled date and every day button were labelled with the neighbouring
//     day for any viewer away from Greenwich. `quickEntryYmd` formats locally.
//  2. The day picker's labels were `['Sun','Mon',...]` while the dates beside
//     them started on Monday, so every button read one weekday early ("Sun"
//     above Monday's date). The label arrays here are Monday-first, like the
//     dates they sit above.
//  3. The shift preset buttons compared `start_time` as well as `shift_type` for
//     two of the four presets and only `shift_type` for the other two, so "Day"
//     lit up for a night shift that happened to start at 06:00. Selection is
//     decided by the preset table now, one rule for all four.
//  4. There was a preset for `custom` in the type union but no button and no
//     default, so the value was unreachable from the form.
// ===================================================================

/** The weekday short labels, in the order `quickEntryWeekDates` returns days. */
export const QUICK_ENTRY_DAY_LABELS: readonly string[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** The same days spelled out, for a `title`. */
export const QUICK_ENTRY_DAY_FULL_LABELS: readonly string[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

/** The four shift presets, one definition each. */
export const QUICK_ENTRY_SHIFT_PRESETS: ReadonlyArray<{
  key: Exclude<RosterQuickEntryShiftType, 'custom'>;
  label: string;
  start_time: string;
  end_time: string;
}> = [
  { key: 'day', label: 'Day (06-18)', start_time: '06:00', end_time: '18:00' },
  { key: 'night', label: 'Night (18-06)', start_time: '18:00', end_time: '06:00' },
  { key: 'morning', label: 'Morning (06-14)', start_time: '06:00', end_time: '14:00' },
  { key: 'evening', label: 'Evening (14-22)', start_time: '14:00', end_time: '22:00' },
];

/** `Y-m-d` for a `Date`, in the viewer's own timezone. */
export function quickEntryYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Today, as `Y-m-d`. */
export function quickEntryToday(): string {
  return quickEntryYmd(new Date());
}

/**
 * The seven days of the week `weekStart` falls in, Monday first.
 *
 * An unparseable or absent `weekStart` falls back to this week.
 */
export function quickEntryWeekDates(weekStart?: string): string[] {
  const start = weekStart ? new Date(weekStart) : new Date();
  const base = Number.isNaN(start.getTime()) ? new Date() : start;

  const monday = new Date(base);
  const offset = (monday.getDay() === 0 ? -6 : 1) - monday.getDay();
  monday.setDate(monday.getDate() + offset);
  monday.setHours(0, 0, 0, 0);

  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + index);
    return quickEntryYmd(day);
  });
}

/** The form both tabs open on. */
export function emptyQuickEntryForm(
  initialDate?: string,
  initialGuardId?: number,
): RosterQuickEntryFormValues {
  return {
    guard_id: initialGuardId ?? '',
    dates: [],
    guard_ids: [],
    date: initialDate || quickEntryToday(),
    entry_type: 'work',
    client_site_id: '',
    start_time: '06:00',
    end_time: '18:00',
    shift_type: 'day',
    notes: '',
  };
}

/**
 * A value added to or removed from a list, everything else left in order.
 *
 * The old bulk tab kept two `number[]`/`number[]` index arrays and pushed into
 * them with two hand-written toggle callbacks that were identical apart from
 * the type they filtered. Both pickers beside this share the one.
 */
export function toggledInList<T>(list: readonly T[], value: T): T[] {
  return list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value];
}

/**
 * Which preset, if any, the current shift fields match.
 *
 * One comparison for all four presets, so a button's lit state always means that
 * preset's exact values and nothing else.
 */
export function matchedQuickEntryPreset(
  shiftType: RosterQuickEntryShiftType,
  startTime: string,
  endTime: string,
): RosterQuickEntryShiftType | null {
  const match = QUICK_ENTRY_SHIFT_PRESETS.find(
    (preset) =>
      preset.key === shiftType && preset.start_time === startTime && preset.end_time === endTime,
  );
  return match ? match.key : null;
}
