import type { PageProps } from '@/types';

// ===================================================================
// Weekly planner types (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every shape `RosterController::weekly` and `RosterController::weeklyData`
// actually return, plus the draft entry the planner's dialogs stage.
//
// It lives beside the components rather than in the page's folder because the
// six `RosterWeekly/*Modal` dialogs need `WeeklyDraftEntry` and `WeeklySite`, and
// a component reaching into `Pages/` for a type is the dependency direction this
// cluster does not have (the same reason `RosterFieldError` moved out of the
// monthly page).
//
// The page used to read its props through `usePage().props as any` (core 1.1,
// contract 8.9) and declare a dozen loose types inline below its imports -
// `Site`, `DayMeta`, `GuardWeekly`, `DraftEntry` and the rest - none of which
// said which endpoint they came from. `DraftEntry` was then redeclared in full
// in five of the six dialogs.
// ===================================================================

/** A day of the planned week, as `Y-m-d`. */
export type WeeklyDayKey = string;

/** The five shift kinds the controller accepts. */
export type WeeklyShiftType = 'day' | 'night' | 'morning' | 'evening' | 'custom';

/** Which guard list a row belongs to. */
export type WeeklyScope = 'permanent' | 'standby' | 'reliever';

/** A client site a day can be assigned to. */
export interface WeeklySite {
  id: number;
  name: string;
}

/** Where a day's assignment came from, as `weeklyData` labels it. */
export interface WeeklyDayMeta {
  source?: 'shift' | 'assignment' | 'rotation';
  shift_id?: number;
  start_time?: string | null;
  end_time?: string | null;
}

/** Today's attendance row for one guard, when there is one. */
export interface WeeklyAttendanceToday {
  id: number;
  client_site_id: number | null;
  status: string;
  checked_in: boolean;
  checked_out: boolean;
}

/** A guard's week, as the grid payload carries it. */
export interface WeeklyGuardRow {
  id: number;
  name: string;
  employee_id?: string;
  guard_type?: WeeklyScope | string;
  sites: Record<WeeklyDayKey, WeeklySite | null>;
  off: Record<WeeklyDayKey, boolean>;
  meta?: Record<WeeklyDayKey, WeeklyDayMeta>;
  attendance_today?: WeeklyAttendanceToday | null;
}

/** A reliever's week. Relievers carry no `guard_type` or off-day map. */
export interface WeeklyRelieverRow {
  id: number;
  name: string;
  employee_id?: string;
  sites: Record<WeeklyDayKey, WeeklySite | null>;
  meta?: Record<WeeklyDayKey, WeeklyDayMeta>;
  attendance_today?: WeeklyAttendanceToday | null;
}

/** The `weeklyData` payload. */
export interface WeeklyGridData {
  shift_type?: WeeklyShiftType;
  today?: string;
  days: WeeklyDayKey[];
  guards: WeeklyGuardRow[];
  relievers: WeeklyRelieverRow[];
  sites: WeeklySite[];
  active_sites?: WeeklySite[];
}

/** One cell of a saved weekly plan. */
export interface WeeklyPlanCell {
  client_site_id?: number | null;
  entry_type: 'site' | 'off';
  notes?: string | null;
}

/** The plan header `weeklyPlan` returns. */
export interface WeeklyPlanStatus {
  id: number;
  week_start: string;
  supervisor_id: number;
  shift_type: WeeklyShiftType;
  status: 'draft' | 'published';
  published_at?: string | null;
}

/**
 * One staged change, held in the page's draft until it is saved.
 *
 * `delete` asks the save endpoint to remove the entry for that guard and day
 * rather than write one, which is how "clear this assignment" is expressed.
 */
export interface WeeklyDraftEntry {
  guard_id: number;
  date: string;
  entry_type: 'site' | 'off';
  client_site_id?: number | '';
  notes?: string;
  delete?: boolean;
}

/** A supervisor option the filters offer. */
export interface WeeklySupervisorOption {
  id: number;
  name: string;
}

/** A zone option the filters offer. */
export interface WeeklyZoneOption {
  id: number;
  name: string;
}

/** The payload `RosterController::weekly` renders the planner with. */
export interface WeeklyPageData {
  initial_week_start?: string;
  zones: WeeklyZoneOption[];
  supervisors: WeeklySupervisorOption[];
}

export type WeeklyPageProps = PageProps & WeeklyPageData;
