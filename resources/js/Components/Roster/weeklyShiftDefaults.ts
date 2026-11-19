import type { WeeklyShiftType } from './weeklyTypes';

// ===================================================================
// Shift-type time defaults (master Wave 3.1, Control Room cluster)
// ===================================================================
// The two times a shift type pre-fills. The planner uses them when the operator
// picks a type, and the manual shift dialog uses them when it opens, so they
// belong beside the components both read from rather than in the page's folder -
// a component importing from `Pages/` is the dependency direction this cluster
// does not have.
// ===================================================================

/** The start and end time each shift type opens with. */
const SHIFT_TIME_DEFAULTS: Record<WeeklyShiftType, { start_time: string; end_time: string }> = {
  day: { start_time: '06:00', end_time: '18:00' },
  night: { start_time: '18:00', end_time: '06:00' },
  morning: { start_time: '06:00', end_time: '14:00' },
  evening: { start_time: '14:00', end_time: '22:00' },
  custom: { start_time: '06:00', end_time: '18:00' },
};

/** The times a shift type pre-fills, as every write sends them. */
export function weeklyShiftTimeDefaults(shiftType: WeeklyShiftType): { start_time: string; end_time: string } {
  return SHIFT_TIME_DEFAULTS[shiftType] ?? SHIFT_TIME_DEFAULTS.day;
}
