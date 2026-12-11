// ===================================================================
// Guards page prop types (Guards Access plan + Supervisor plan Phase 5)
// ===================================================================
// The unified Guards page (`Pages/Guards/Index.tsx`) is rendered by several
// controllers with a different `mode` each time. These interfaces mirror the
// payload those controllers send - keep them in step when a controller
// payload changes. `Paginated` and `ActiveScanLock` are shared with the
// supervisor surfaces, so they live in `types/supervisor.ts`.
// ===================================================================

import type { ActiveScanLock, Paginated } from '@/types/supervisor';

/** The capability preset a role gets on the unified Guards page. */
export type GuardsMode =
  | 'view-only' // Read-only guard directory
  | 'attendance-basic' // Mark present/absent + check-out + assign site
  | 'attendance-full' // Full check-in/out, bulk, backdate, time overrides
  | 'control-room' // Attendance + status changes + assignments + limited CRUD + import/export
  | 'zone' // Zone-scoped directory + site deployment
  | 'operations' // Operations directory + details, including permitted inactive guards
  | 'hr' // HR read-only directory
  | 'admin'; // Everything: full CRUD, compliance, all status changes, export

/** The sort keys the page and the controllers agree on. */
export type GuardSortField = 'name' | 'employee_id' | 'status' | 'supervisor_id';
export type SortDirection = 'asc' | 'desc';

/** A guard's attendance row for one day, as the list renders it. */
export interface GuardAttendance {
  id: number;
  check_in_time: string | null;
  check_out_time: string | null;
  status: string;
  site: string | null;
  hours_worked: number | null;
}

/** The compact attendance shape the read-only directory controller sends. */
export interface GuardTodayAttendance {
  check_in: string | null;
  check_out: string | null;
  status?: string;
  source?: string;
  site?: string | null;
}

/** An assignment as the read-only directory controller sends it. */
export interface GuardActiveAssignment {
  site_id: number | null;
  site_name: string | null;
  client_name: string | null;
}

export interface GuardCoverage {
  role: 'reliever' | 'standby';
  status: 'covered' | 'scheduled' | 'needed';
  guards: Array<{
    id: number;
    name: string;
    status: 'on_duty' | 'scheduled';
  }>;
}

/**
 * One row of the guard list.
 *
 * The controllers do not all send the same columns: the supervisor and
 * attendance surfaces send `attendance`, while the read-only directory sends
 * `today_attendance` plus `active_assignment`. `normaliseGuardRow` folds both
 * into the `attendance` / `current_assignment` fields the list renders, so the
 * page has exactly one shape to read.
 */
export interface GuardRow {
  id: number;
  name: string;
  employee_id: string;
  email?: string | null;
  phone?: string | null;
  status: string;
  guard_type?: 'permanent' | 'reliever' | 'standby';
  default_off_day?: number | null;
  is_on_duty?: boolean;
  duty_status?: 'on_duty' | 'scheduled_off' | 'absent' | 'off_duty';
  coverage?: GuardCoverage | null;
  /** Filled by `normaliseGuardRow` from `attendance` or `today_attendance`. */
  attendance: GuardAttendance | null;
  today_attendance?: GuardTodayAttendance | null;
  active_assignment?: GuardActiveAssignment | null;
  is_profile_complete?: boolean;
  position_paygroup?: string | null;
  profile_missing_fields?: string[];
  supervisor?: { id: number; name: string } | null;
  zone?: { id: number; name: string } | null;
  grade?: { id: number; name: string } | null;
  current_assignment?: {
    site_name: string;
    client_name: string;
  } | null;
}

/** A site the caller may check a guard in at. */
export interface GuardSiteOption {
  id: number;
  name: string;
  client_name: string;
  full_name: string;
}

export interface GuardStandbyOption {
  id: number;
  name: string;
  employee_id: string;
}

/** The KPI row above the list. Counted across the whole scope, not one page. */
export interface GuardStats {
  total: number;
  active: number;
  inactive?: number;
  on_duty: number;
  off_duty: number;
}

/** The list query the page reads back out of its `filters` prop. */
export interface GuardListFilters {
  search: string;
  status: string;
  guard_type: string;
  on_duty: boolean | string | number;
  sort: GuardSortField;
  dir: SortDirection;
  per_page: number;
  zone_id?: string | number;
  client_id?: string | number;
  supervisor_id?: string | number;
  grade_id?: string | number;
  view?: 'active' | 'inactive';
  profile_status?: 'complete' | 'incomplete' | '';
}

/** A named filter option (zone, client or supervisor). */
export interface GuardFilterOption {
  id: number;
  name: string;
}

/** A grade filter option. The dropdown labels it by code, so code is required. */
export interface GuardGradeOption {
  id: number;
  code: string;
  name: string;
}

/**
 * The full guard record the create/edit form edits.
 *
 * `Components/Guards/GuardForm.tsx` takes a `Partial<GuardFormData>` and posts
 * every field it holds, so the keys here mirror the guard table's columns.
 * `qualifications` and `languages` arrive as JSON arrays but the form edits
 * them as raw text, so both are accepted.
 */
export interface GuardFormData {
  id?: number;
  employee_id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  residence_address: string;
  residence_city: string;
  residence_district: string;
  id_number: string;
  date_of_birth: string;
  gender: string;
  marital_status: string;
  spouse_name: string;
  spouse_phone: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  next_of_kin_name: string;
  next_of_kin_relationship: string;
  next_of_kin_phone: string;
  supervisor_id: string | number;
  hire_date: string;
  guard_type: 'permanent' | 'reliever' | 'standby';
  status: string;
  position: string;
  position_paygroup?: string;
  payroll_group?: string;
  employee_role?: string;
  guard_grade_id?: string | number;
  home_village: string;
  home_ta: string;
  home_district: string;
  education_level: string;
  qualifications: string[] | string;
  languages: string[] | string;
  dependents_count: string | number;
  children_names: string;
  notes: string;
  default_off_day: number | null;
  photo_url?: string;
}

/** The payload `Guards/Index` receives, whatever controller rendered it. */
export interface GuardsIndexPageProps {
  guards: Paginated<GuardRow> | GuardRow[];
  sites?: GuardSiteOption[];
  stats?: Partial<GuardStats>;
  filters?: Partial<GuardListFilters>;
  mode?: GuardsMode;
  activeScan?: ActiveScanLock | null;
  requireSiteScan?: boolean;
  roleType?: string | null;
  isSergeant?: boolean;
  /** Sent by the controllers whose mode offers the matching dropdown. */
  zones?: GuardFilterOption[];
  grades?: GuardGradeOption[];
  clients?: GuardFilterOption[];
  supervisors?: GuardFilterOption[];
  /**
   * Guards with a leader position, for Control Room's assign-leader dialog.
   *
   * It is a genuinely different list from `supervisors`: Control Room reports a
   * guard to another guard, so `leader_id` is a guards-table id, while Admin's
   * `supervisor_id` is a users-table id.
   */
  leaders?: GuardFilterOption[];
  standbyGuards?: GuardStandbyOption[];
  payrollGroups?: Record<
    string,
    {
      label: string;
      base_salary: number;
      is_position: boolean;
      hierarchy?: string | null;
      level?: number | null;
      access_role?: string | null;
    }
  >;
  canManagePayrollGroup?: boolean;
  canPromoteGuards?: boolean;
  canUnassignSupervisor?: boolean;
  canManageAttendance?: boolean;
}
