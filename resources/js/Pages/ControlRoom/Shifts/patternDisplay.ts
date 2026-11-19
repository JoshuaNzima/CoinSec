import type { PatternAvailabilityDay, ShiftPatternRow } from './patternTypes';

// ===================================================================
// Standing pattern presentation helpers
// ===================================================================
// The page, the availability preview and the pattern card each need the same
// reading of a weekday index, an availability reason and a pattern's window.
// They live here so the three cannot disagree about the same pattern.
// ===================================================================

/** Weekday names in this system's convention: 0 = Sunday .. 6 = Saturday. */
export const PATTERN_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/** A weekday index to its name, or an empty string when the value is not set. */
export function weekdayName(index: number | null | undefined): string {
  if (index === null || index === undefined) return '';
  return PATTERN_WEEKDAYS[index] ?? '';
}

/** A guard's weekly off day as a name, or "None set". */
export function offDayLabel(offDay: number | null): string {
  if (offDay === null) return 'None set';
  return weekdayName(offDay) || 'None set';
}

/** The name of a guard's rota template, or a fallback when they have none. */
export function rotaTemplateLabel(rotaTemplateId: number | null, namesById: Record<number, string>): string {
  if (rotaTemplateId === null) return 'No rota template';
  return namesById[rotaTemplateId] ?? `Template #${rotaTemplateId}`;
}

/**
 * How an availability reason reads on screen.
 *
 * `RotaResolver` reports a machine reason ('work', 'template_off',
 * 'legacy_off_day', 'default_off_day', or 'intent:<x>'); this is the one place
 * that turns it into a sentence an operator can act on.
 */
export function availabilityReasonLabel(reason: string): string {
  if (reason === 'work') return 'Scheduled to work';
  if (reason === 'template_off') return 'Off - rota template';
  if (reason === 'legacy_off_day') return 'Off - standing off-day';
  if (reason === 'default_off_day') return 'Off - weekly off-day';
  if (reason.startsWith('intent:')) {
    const intent = reason.slice('intent:'.length);
    if (intent === 'off') return 'Off - dated exception';
    if (intent === 'swap') return 'Off - shift swap';
    if (intent === 'work') return 'Working - dated exception';
    return `Exception: ${intent}`;
  }
  return reason;
}

/** The badge classes for an availability verdict. */
export function availabilityBadgeClass(isOff: boolean): string {
  return isOff
    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
    : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300';
}

/** The `Y-m-d` part of a serialised date, for a header or a line of copy. */
export function formatPatternDate(value: string | null | undefined): string {
  if (!value) return '';
  return String(value).substring(0, 10);
}

/** The clock part of a stored time ("06:00:00" to "06:00"). */
export function formatPatternClock(value: string | null | undefined): string {
  if (!value) return '';
  return String(value).substring(0, 5);
}

/** How a pattern's working times read: "06:00 - 18:00", or a dash when unset. */
export function patternWindow(row: ShiftPatternRow): string {
  const start = formatPatternClock(row.shift_start);
  const end = formatPatternClock(row.shift_end);
  if (!start && !end) return 'No shift template';
  return `${start || '--:--'} - ${end || '--:--'}`;
}

/** How a pattern's effective window reads: "from 2026-10-05", or with an end. */
export function patternEffectiveLabel(row: ShiftPatternRow): string {
  const from = formatPatternDate(row.effective_from);
  const to = formatPatternDate(row.effective_to);
  if (to) return `${from} to ${to}`;
  return `from ${from}`;
}

/** How a pattern's site reads: the pinned site, or the guard's assignment. */
export function patternSiteLabel(row: ShiftPatternRow): string {
  if (row.site_name) return row.site_name;
  return 'Follows guard assignment';
}

/** The shift type label, capitalised for display. */
export function patternShiftTypeLabel(shiftType: string): string {
  if (!shiftType) return '';
  return shiftType.charAt(0).toUpperCase() + shiftType.slice(1);
}

/** The badge classes for a pattern's shift type. */
export function patternShiftTypeClass(shiftType: string): string {
  if (shiftType === 'night') return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300';
  if (shiftType === 'day') return 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300';
  return 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300';
}

/** True when a pattern carries a shift template that still exists. */
export function patternHasTemplate(row: ShiftPatternRow): boolean {
  return row.schedule_shift_id !== null;
}

/** The date of the last day in a set of availability rows, or the first. */
export function availabilityWindow(days: PatternAvailabilityDay[]): { start: string; end: string } {
  if (days.length === 0) return { start: '', end: '' };
  return { start: days[0].date, end: days[days.length - 1].date };
}

/** A short weekday-and-day label for one availability cell: "Mon 5". */
export function availabilityCellLabel(date: string): string {
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  const weekday = PATTERN_WEEKDAYS[parsed.getDay()] ?? '';
  return `${weekday.slice(0, 3)} ${parsed.getDate()}`;
}
