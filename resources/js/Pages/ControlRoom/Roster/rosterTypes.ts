import type { PageProps } from '@/types';

// ===================================================================
// Roster cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `ControlRoom\RosterController::index` and the
// `HR\LeaveController::events` endpoint it draws its calendar from actually
// return. The page used to read its props through an unchecked cast and
// declare three loose types inline - a guard, a site and a shift template -
// while the calendar endpoint's payload had no type anywhere at all. Writing
// them once here is what lets the page drop the cast for a typed
// `usePage<RosterIndexPageProps>()` (core 1.1, design contract 8.9).
//
// The event shape below mirrors `LeaveController::events` field for field. Its
// `meta` differs by `type`: a holiday carries recurrence details, an off-day
// carries its guard and date range, and a shift carries its guard, site, time
// and status. Each is modelled rather than flattened so the UI can distinguish
// editable off-days from read-only shifts and holidays.
// ===================================================================

/** The kinds of calendar event the roster overlay draws. */
export type RosterEventKind = 'holiday' | 'off_day' | 'scheduled_off_day' | 'shift';

/** The accent the calendar event pill takes, as the endpoint labels it. */
export type RosterEventColor = 'red' | 'indigo' | 'blue';

/** The guard reference an off-day event names. */
export interface RosterEventGuardRef {
  id: number;
  name: string;
  employee_id?: string | null;
}

/** `meta` on a holiday event. */
export interface RosterHolidayMeta {
  is_recurring?: boolean;
  holiday_type?: string | null;
}

/** `meta` on an off-day event - the half the edit dialog reads and writes. */
export interface RosterOffDayMeta {
  guard_id?: number;
  guard?: RosterEventGuardRef | null;
  reason?: string | null;
  start_date?: string | null;
  end_date?: string | null;
}

/** `meta` on a generated or manually rostered guard shift. */
export interface RosterShiftMeta {
  guard_id?: number;
  guard?: RosterEventGuardRef | null;
  site?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  shift_type?: string | null;
  status?: string | null;
}

/** One row of the calendar overlay. */
export interface RosterEvent {
  entity: RosterEventKind;
  entity_id: number;
  /** `Y-m-d`, the single day this row is drawn on. */
  date: string;
  title: string;
  type: RosterEventKind;
  color: RosterEventColor;
  meta?: RosterHolidayMeta & RosterOffDayMeta & RosterShiftMeta;
}

/** The `{ success, events }` envelope `HR\LeaveController::events` returns. */
export interface RosterEventsResponse {
  success: boolean;
  events: RosterEvent[];
}

/** A guard the off-day and quick-entry forms offer. */
export interface RosterGuard {
  id: number;
  name: string;
  employee_id?: string | null;
  /** `guards.default_off_day`, `0` = Sunday; selected by the controller since Revision 19. */
  default_off_day?: number | null;
}

/** An active client site the quick-entry form offers. */
export interface RosterSite {
  id: number;
  name: string;
}

/** An active shift template the roster's template panel lists. */
export interface RosterShiftTemplate {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  status?: string | null;
  /** `Shift::required_guards`; the controller selects it since Revision 19. */
  required_guards?: number | null;
}

/** The payload `RosterController::index` renders the roster page with. */
export interface RosterIndexPageData {
  guards: RosterGuard[];
  sites: RosterSite[];
  shifts: RosterShiftTemplate[];
  /** `Y-m-01` - the month the calendar opens on. */
  initial_month: string;
}

export type RosterIndexPageProps = PageProps & RosterIndexPageData;

/** The week-boundary form values the off-day dialogs share. */
export interface RosterOffDayFormValues {
  guard_id: number | '';
  start_date: string;
  end_date: string;
  reason: string;
}

/** The KPI figures the roster header reports. */
export interface RosterStats {
  guards: number;
  sites: number;
  shifts: number;
  offDays: number;
  holidays: number;
}
