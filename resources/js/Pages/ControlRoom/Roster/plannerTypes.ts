// The payload `ControlRoom\RosterPlannerController::index` renders the planner with.

/** ISO weekdays: 1 = Monday ... 7 = Sunday. */
export const ISO_WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;

export function weekdayName(isoWeekday: number | null | undefined): string {
  return isoWeekday ? (ISO_WEEKDAYS[isoWeekday - 1] ?? '') : '';
}

export interface PlannerSchedule {
  id: number;
  client_site_id: number;
  site_name: string | null;
  schedule_shift_id: number;
  shift_name: string | null;
  off_weekday: number | null;
  effective_from: string;
}

export interface PlannerGuard {
  id: number;
  name: string;
  employee_id?: string | null;
  relief_group_id: number | null;
  schedule: PlannerSchedule | null;
}

export interface PlannerReliever {
  id: number;
  name: string;
  employee_id?: string | null;
}

export interface PlannerGroup {
  id: number;
  name: string;
  reliever_guard_id: number;
  reliever_name: string | null;
  schedule_shift_id: number;
  shift_name: string | null;
  member_ids: number[];
}

export interface PlannerTemplate {
  id: number;
  name: string;
  shift_type: string;
  start_time: string | null;
  end_time: string | null;
}

export interface PlannerRequirement {
  schedule_shift_id: number;
  guards_required: number;
  starts_on: string | null;
  ends_on: string | null;
}

export interface PlannerSite {
  id: number;
  name: string;
  required_guards: number;
  /** False until an operator has saved the site's requirements once. */
  confirmed: boolean;
  requirements: PlannerRequirement[];
  /** Guards currently scheduled at the site, by shift template id. */
  staffed: Record<string, number>;
}

export interface PlannerReliefNeed {
  schedule_shift_id: number;
  shift_name: string | null;
  guards_required: number;
  relievers_needed: number;
  relievers_assigned: number;
  shortfall: number;
}

export interface PlannerGap {
  date: string;
  guard_id: number;
  guard_name: string | null;
  site_name: string | null;
  reliever_guard_id: number;
  reason: 'clash' | 'reliever_unavailable';
}

/** Where a guard's supervision links disagree; see Services\Roster\SupervisionBinding. */
export interface PlannerBindingIssue {
  type: string;
  severity: 'info' | 'warning';
  guard_id: number | null;
  guard_name: string | null;
  client_name: string | null;
  detail: string;
  /** True when the repair button can fill it without overwriting anything. */
  fixable: boolean;
}

export interface PlannerBatch {
  guard_ids: number[];
  weekdays: number[];
}

/** A shift that ends at or before it starts runs overnight. */
export function isNightTemplate(template: PlannerTemplate): boolean {
  if (!template.start_time || !template.end_time) return template.shift_type === 'night';
  return template.end_time.substring(0, 5) <= template.start_time.substring(0, 5);
}

export function templateLabel(template: PlannerTemplate): string {
  const times =
    template.start_time && template.end_time
      ? ` (${template.start_time.substring(0, 5)} - ${template.end_time.substring(0, 5)})`
      : '';
  return `${template.name}${times}`;
}
