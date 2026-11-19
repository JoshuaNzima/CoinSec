import type {
  WeeklyAttendanceToday,
  WeeklyDayMeta,
  WeeklyScope,
  WeeklySite,
} from '@/Components/Roster/weeklyTypes';
import { parseYmdLocal } from '@/utils/ymd';

// ===================================================================
// Weekly planner display helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The pure functions the planner's grid and header are drawn from. They were
// eight free functions sitting between the page's imports and its default
// export, four of them reading nothing the component held - which is what a
// module beside the page is for.
//
// One of them was wrong: `shortDayLabel` labelled a day with
// `new Date('2026-10-09')`, which JavaScript parses as *UTC* midnight, so every
// column read one weekday early for any viewer west of Greenwich - the same
// class of defect the monthly page's `toISOString()` cells carried.
// `parseYmdLocal` builds the date from its parts, in the viewer's own zone.
// ===================================================================

/** The cell tones `WeeklyRosterSectionCell` accepts. */
export type WeeklyCellTone = 'neutral' | 'soft' | 'success' | 'warning' | 'danger';

/** The copy each of the planner's three sections is headed with. */
export const WEEKLY_SECTION_COPY: Record<
  WeeklyScope,
  { title: string; description: string; icon: string }
> = {
  permanent: {
    title: 'Assigned Guards',
    description: 'Tap a day to mark off, assign, or edit a manual shift.',
    icon: 'Users',
  },
  standby: {
    title: 'Standby Guards',
    description: 'Tap a day to mark off, assign, or edit a manual shift.',
    icon: 'Shield',
  },
  reliever: {
    title: 'Relievers',
    description: 'Tap a day to assign a site or edit a manual shift.',
    icon: 'Repeat',
  },
};

// The shift-type time defaults are shared with the manual shift dialog, so they
// live beside the components in `Components/Roster/weeklyShiftDefaults.ts` and
// are re-exported here for the planner's own modules.
export { weeklyShiftTimeDefaults } from '@/Components/Roster/weeklyShiftDefaults';

// The two `Y-m-d` helpers are the app's own, in `@/utils/ymd`, and are
// re-exported here so every planner module keeps reading them from one place.
export { formatYmd, parseYmdLocal } from '@/utils/ymd';

/** The Monday of the week a date falls in, at local midnight. */
export function startOfWeekMonday(date: Date): Date {
  const monday = new Date(date);
  const weekday = monday.getDay();
  monday.setDate(monday.getDate() + ((weekday === 0 ? -6 : 1) - weekday));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

/** A day column's short weekday name, in the viewer's zone. */
export function shortDayLabel(day: string): string {
  return parseYmdLocal(day).toLocaleDateString(undefined, { weekday: 'short' });
}

/** The badges a guard's today column carries, or none. */
export function weeklyAttendanceBadges(attendance?: WeeklyAttendanceToday | null): string[] {
  if (!attendance) return [];
  if (attendance.checked_out) return ['OUT'];
  if (attendance.checked_in) return ['IN'];
  if (attendance.status === 'present') return ['PRESENT'];
  if (attendance.status === 'absent') return ['ABSENT'];
  return [];
}

/**
 * The tone one day cell takes.
 *
 * Order is the rule: an off day outranks a manual shift, and a manual shift
 * outranks what an assignment or a rotation put there.
 */
export function weeklyCellTone(
  scope: WeeklyScope,
  off: boolean,
  hasSite: boolean,
  source?: WeeklyDayMeta['source'],
): WeeklyCellTone {
  if (off) return 'danger';
  if (source === 'shift') return 'warning';
  if (hasSite) return scope === 'reliever' ? 'success' : 'soft';
  return 'neutral';
}

/** What one day cell reads. */
export function weeklyCellValue(scope: WeeklyScope, off: boolean, site?: WeeklySite | null): string {
  if (off) return 'OFF';
  if (site?.name) return site.name;
  if (scope === 'reliever') return 'Assign';
  return '-';
}
