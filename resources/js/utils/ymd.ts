// ===================================================================
// `Y-m-d` days, in the viewer's own timezone
// ===================================================================
// Two functions, one rule: a day that came from the server as `Y-m-d` is a
// calendar day, not an instant. `new Date('2026-10-09')` is parsed as *UTC*
// midnight by specification, so in any zone west of Greenwich it is still
// 8 October - which is how a roster column, a weekday label and a prefilled
// date each ended up a day early.
//
// Building the date from its parts keeps it in the viewer's zone, and
// `formatYmd` is the inverse. Anything that displays or prefills a calendar day
// reads these rather than `toISOString()`.
// ===================================================================

/** A `Y-m-d` string as a `Date` at local midnight. */
export function parseYmdLocal(day: string): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, (month || 1) - 1, date || 1);
}

/** A `Date` as `Y-m-d`, read in the viewer's own timezone. */
export function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
