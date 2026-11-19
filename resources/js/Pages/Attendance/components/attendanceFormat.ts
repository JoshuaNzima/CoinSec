// ===================================================================
// Attendance page formatting helpers (master Wave 2.5)
// ===================================================================
// The three attendance surfaces all print the same `check_in_time` /
// `check_out_time` shapes: the supervisor and control-room controllers
// serialise Eloquent datetimes (`2026-10-05 06:14:00` or ISO with a `T`), and
// the zone controller sends the raw string it stores. This module is the one
// place that turns any of them into `HH:MM`.
//
// It holds no component: a non-component export in a component file is what
// turns off React Fast Refresh for that file, the same rule
// `Reports/components/statusTone.ts` exists for.
// ===================================================================

/** The placeholder for a record with no time stamped on it. */
export const EMPTY_TIME = '--:--';

/**
 * `06:14:00`, `2026-10-05T06:14:00Z` and `2026-10-05 06:14:00` all print as
 * `06:14`. Anything unparseable prints as `--:--` rather than an empty cell.
 */
export function formatTime(time: string | null | undefined): string {
  if (!time) return EMPTY_TIME;
  if (time.includes('T')) return time.split('T')[1].substring(0, 5);
  if (time.includes(' ')) return time.split(' ')[1].substring(0, 5);
  return time.substring(0, 5);
}
