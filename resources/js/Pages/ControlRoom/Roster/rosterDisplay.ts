import type {
  RosterEvent,
  RosterEventColor,
  RosterEventKind,
  RosterGuard,
  RosterShiftTemplate,
  RosterStats,
} from './rosterTypes';

// ===================================================================
// Roster calendar display helpers (master Wave 3.1, Control Room)
// ===================================================================
// The month grid's arithmetic, the day labels and the KPI figures. All of it
// used to sit between the `import` block and the page's default export inside
// `Roster.tsx`, which is how a 873-line file stayed 873 lines while owning six
// concerns. Nothing here is React: every export is a pure function of its
// arguments, so the calendar can be reasoned about - and tested - without a
// renderer.
//
// The one behaviour worth stating explicitly is the grid length. The calendar
// pads to a whole number of weeks *and* never renders fewer than six rows, so
// the panel height does not jump between a 28-day February and a 31-day month.
// `buildRosterCalendarRange` is where that lives.
// ===================================================================

/** Milliseconds in a day - the divisor the grid-span arithmetic uses. */
const DAY_MS = 86_400_000;

/** The six-row floor the month grid always renders. */
const CALENDAR_CELL_COUNT = 42;

/** Sunday-first weekday headings, as the grid header prints them. */
export const ROSTER_WEEKDAY_LABELS: readonly string[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** The noun each event kind is called in the UI. */
export const ROSTER_EVENT_KIND_LABEL: Record<RosterEventKind, string> = {
  holiday: 'Holiday',
  off_day: 'Off day',
  scheduled_off_day: 'Scheduled off day',
  shift: 'Shift',
};

/** The solid fill each event pill takes, keyed by the endpoint's colour. */
const EVENT_COLOR_CLASS: Record<RosterEventColor, string> = {
  red: 'bg-red-600',
  indigo: 'bg-coin-700',
  blue: 'bg-blue-700',
};

/** The legend swatch each event kind shows. */
export const ROSTER_EVENT_SWATCH_CLASS: Record<RosterEventKind, string> = {
  holiday: EVENT_COLOR_CLASS.red,
  off_day: EVENT_COLOR_CLASS.indigo,
  scheduled_off_day: EVENT_COLOR_CLASS.indigo,
  shift: EVENT_COLOR_CLASS.blue,
};

/**
 * The solid fill for one event pill.
 *
 * The endpoint labels the colour; an unrecognised label falls back to the
 * off-day accent rather than rendering a colourless pill.
 */
export function rosterEventPillClass(color: RosterEventColor): string {
  return EVENT_COLOR_CLASS[color] ?? EVENT_COLOR_CLASS.indigo;
}

/**
 * `Y-m-d` for a `Date`, in the viewer's own timezone.
 *
 * This is deliberately not `Date.prototype.toISOString().slice(0, 10)`, which
 * is what the old page body used: that formats in UTC, so a calendar cell east
 * or west of Greenwich was labelled with the neighbouring day. Both roster
 * pages now format locally, and so agree with each other and with the `Y-m-d`
 * strings the endpoints send back.
 */
export function rosterYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** First instant of `date`'s month. */
export function startOfMonth(date: Date): Date {
  const next = new Date(date);
  next.setDate(1);
  next.setHours(0, 0, 0, 0);
  return next;
}

/** Last instant of `date`'s month. */
export function endOfMonth(date: Date): Date {
  const next = new Date(date);
  next.setMonth(next.getMonth() + 1);
  next.setDate(0);
  next.setHours(23, 59, 59, 999);
  return next;
}

/**
 * The `Date` a month grid opens on.
 *
 * `initial_month` arrives as `Y-m-01`. A missing or unparseable value opens the
 * current month rather than throwing - the calendar is the page's main surface
 * and a bad query value must not blank it.
 */
export function parseRosterMonth(ym?: string): Date {
  if (!ym) {
    return startOfMonth(new Date());
  }

  const parsed = new Date(ym);
  if (Number.isNaN(parsed.getTime())) {
    return startOfMonth(new Date());
  }

  return startOfMonth(parsed);
}

/**
 * The first and last day the month grid covers.
 *
 * The grid starts on the Sunday on or before the 1st and ends on the Saturday
 * on or after the last day, then pads to `CALENDAR_CELL_COUNT` cells so a short
 * month still fills six rows.
 */
export function buildRosterCalendarRange(month: Date): { gridStart: Date; gridEnd: Date } {
  const start = startOfMonth(month);
  const end = endOfMonth(month);

  const gridStart = new Date(start);
  gridStart.setDate(start.getDate() - start.getDay());

  const gridEnd = new Date(end);
  gridEnd.setDate(end.getDate() + (6 - end.getDay()));

  const cellCount = Math.round((gridEnd.getTime() - gridStart.getTime()) / DAY_MS) + 1;
  if (cellCount < CALENDAR_CELL_COUNT) {
    gridEnd.setDate(gridEnd.getDate() + (CALENDAR_CELL_COUNT - cellCount));
  }

  return { gridStart, gridEnd };
}

/** Every day between two instants, inclusive, as fresh `Date` objects. */
export function rosterCalendarDays(gridStart: Date, gridEnd: Date): Date[] {
  const days: Date[] = [];
  const current = new Date(gridStart);
  while (current <= gridEnd) {
    days.push(new Date(current));
    current.setDate(current.getDate() + 1);
  }
  return days;
}

/** `September 2026`, as the calendar's month readout prints it. */
export function rosterMonthLabel(month: Date): string {
  return month.toLocaleString(undefined, { month: 'long', year: 'numeric' });
}

/** The events falling on one day. */
export function rosterEventsForDay(events: RosterEvent[], date: Date): RosterEvent[] {
  const key = rosterYmd(date);
  return events.filter((event) => event.date === key);
}

/** True when `date` is today in the viewer's timezone. */
export function isRosterToday(date: Date): boolean {
  return rosterYmd(date) === rosterYmd(new Date());
}

/**
 * The five headline figures the roster reports.
 *
 * `shifts` counted the same way the template panel lists them; the two event
 * counts are taken over the loaded window, not the rendered month - the grid
 * spans up to three months, so the figure matches what is actually drawn.
 */
export function rosterStats(
  guards: RosterGuard[],
  sites: { id: number }[],
  shifts: RosterShiftTemplate[],
  events: RosterEvent[],
): RosterStats {
  return {
    guards: guards.length,
    sites: sites.length,
    shifts: shifts.length,
    offDays: events.filter((event) => event.type === 'off_day' || event.type === 'scheduled_off_day').length,
    holidays: events.filter((event) => event.type === 'holiday').length,
  };
}
