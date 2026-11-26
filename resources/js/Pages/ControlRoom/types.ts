/**
 * Shared types for the Control Room module.
 *
 * One interface per shape the module's controllers actually return, mirroring
 * the K9 and Business Dev pattern (`Pages/K9/types.ts`,
 * `Pages/Admin/BusinessDev/types.ts`). Declared once here so a page, its
 * dialogs and its cards cannot drift apart.
 */

/** A client, as the camera and NVR selectors need it. */
export interface CameraClientOption {
  id: number | string;
  name: string;
}

/** A selectable site, carrying the client name the selector labels it with. */
export interface CameraSiteOption {
  id: number | string;
  name: string;
  client?: CameraClientOption | null;
}

/** One camera row, as rendered by the camera list and card. */
export interface CameraRow {
  id: number | string;
  name: string;
  stream_url?: string;
  status?: string | null;
  site?: CameraSiteOption | null;
  type?: string | null;
  location?: string | null;
  last_online?: string | null;
}

/**
 * The add-camera form's payload. Every field is a string: the ids and ports are
 * submitted as strings and cast in the controller's validation.
 */
export interface CameraFormData {
  name: string;
  location: string;
  client_site_id: string;
  type: string;
  status: string;
  stream_url: string;
  ip_address: string;
  port: string;
  public_protocol: string;
  public_host: string;
  public_port: string;
  public_path: string;
  username: string;
  password: string;
}

/** The add-NVR/DVR form's payload. */
export interface NvrDeviceFormData {
  name: string;
  device_type: string;
  client_site_id: string;
  brand: string;
  model: string;
  public_protocol: string;
  public_host: string;
  public_port: string;
  public_path: string;
  local_ip: string;
  local_port: string;
  username: string;
  password: string;
  api_key: string;
  channel_count: string;
  notes: string;
}
/** The three statuses a zone row may carry. */
export type ZoneStatus = 'active' | 'inactive' | 'understaffed';

/** One zone row, as `ZoneController::index` maps it. */
export interface ZoneRow {
  id: number;
  name: string;
  code: string;
  description?: string | null;
  status: ZoneStatus;
  required_guard_count?: number | null;
  target_sites_count?: number | null;
  boundary?: ZoneBoundaryPoint[] | null;
  coverage_rate?: number | null;
  active_guard_count?: number | null;
  sites_count?: number | null;
  commander_id?: number | null;
  commander_name?: string | null;
}

export interface ZoneBoundaryPoint {
  lat: number;
  lng: number;
}

/** A zone commander, as the zone form's selector lists them. */
export interface ZoneCommanderOption {
  id: number;
  name: string;
}

/** A site selectable into a zone, carrying the zone it currently belongs to. */
export interface ZoneSiteOption {
  id: number;
  name: string;
  zone_id?: number | null;
  status?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

/** A guard selectable for a zone assignment. */
export interface ZoneGuardOption {
  id: number;
  name: string;
  status?: string | null;
}

/** A site as the zone map needs it: coordinates may arrive as strings. */
export interface ZoneSiteGeo {
  id: number;
  name: string;
  status?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

/** A zone reference, as the assign, map and reports pages receive it. */
export interface ZoneRef {
  id: number;
  name: string;
  code?: string;
  boundary?: ZoneBoundaryPoint[] | null;
}

/** One active assignment row, as `ZoneController::assign` maps it. */
export interface ZoneAssignmentRow {
  id: number;
  guard?: { id: number; name: string } | null;
  site?: { id: number; name: string } | null;
  start_date?: string | null;
}

/** One day of coverage, as `Zone::getZoneCoverageStats()` returns it. */
export interface ZoneCoverageStat {
  date: string;
  coverage_rate: number;
  attendance_rate: number;
  active_guards: number;
  required_guards: number | null;
  present_guards: number;
}

/**
 * The create/edit zone form's payload.
 *
 * `commander_id` is a number or null (the select's empty option); the two
 * arrays carry the site ids the checklist toggles. `code` is submitted on an
 * edit because the controller only regenerates it when the field is empty.
 */
export interface ZoneFormData {
  name: string;
  code: string;
  description: string;
  status: ZoneStatus;
  target_sites_count: number;
  boundary: ZoneBoundaryPoint[] | null;
  commander_id: number | null;
  site_ids: number[];
}

/**
 * The assign-a-guard form's payload. Both ids are strings: they arrive from a
 * `<select>` and the controller validates them as `exists:` keys.
 */
export interface ZoneAssignmentFormData {
  guard_id: string;
  client_site_id: string;
  start_date: string;
}

/** The end-an-assignment dialog's payload. */
export interface ZoneEndAssignmentFormData {
  end_date: string;
}

// ===================================================================
// Shifts (master Wave 3.1, Control Room cluster)
// ===================================================================
// The shapes `ControlRoom\ShiftController` and `ControlRoom\GuardShiftController`
// actually return. Eloquent serialises a relation under its snake_case name, so
// the guards relations arrive as `guard_relation` / `client_site`; the camelCase
// twins are kept optional because a payload built by hand (the JSON detail
// endpoints) sends those instead, and the page reads both.
// ===================================================================

/** A Laravel paginator as Inertia serialises it. */
export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

/** The three statuses a shift template may carry. */
export type ShiftTemplateStatus = 'active' | 'inactive' | 'completed';

/** The statuses a rostered guard shift may carry. */
export type GuardShiftStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'missed';

/** A supervisor, as the template form's selector lists them. */
export interface ShiftSupervisorOption {
  id: number;
  name: string;
}

/** A guard, as the guard-shift dialogs list them. */
export interface ShiftGuardOption {
  id: number;
  name: string;
  employee_id?: string | null;
  guard_type?: string | null;
  zone_id?: number | null;
  supervisor_id?: number | null;
}

/** A client site, as the template form's checklist and the dialogs' selects list them. */
export interface ShiftSiteOption {
  id: number;
  name: string;
}

/** A zone, as the filter bar lists them. */
export interface ShiftZoneOption {
  id: number;
  name: string;
}

/** One shift template, as `ShiftController::index` sends it. */
export interface ShiftTemplateRow {
  id: number;
  name: string;
  shift_type?: ShiftFormData['shift_type'];
  start_time: string;
  end_time: string;
  description?: string | null;
  supervisor_id?: number | null;
  required_guards?: number | null;
  status?: ShiftTemplateStatus | null;
  sites?: number[];
  supervisor?: ShiftSupervisorOption | null;
  is_global?: boolean;
  created_by?: number | null;
}

/** The shift-template JSON detail endpoint's payload. */
export interface ShiftTemplateDetail {
  success: boolean;
  shift: ShiftTemplateRow;
  sitesMap?: Record<string, string>;
}

/** One rostered guard shift, as `Guards\Shift` serialises it. */
export interface GuardShiftRow {
  id: number;
  guard_id?: number | null;
  client_site_id?: number | null;
  date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  shift_type?: string | null;
  status?: GuardShiftStatus | string | null;
  notes?: string | null;
  reason_for_cancellation?: string | null;
  /** Eloquent's snake_case serialisation of `guardRelation`. */
  guard_relation?: { id: number; name: string; guard_type?: string | null } | null;
  /** The camelCase twin, for a hand-built payload. */
  guardRelation?: { id: number; name: string; guard_type?: string | null } | null;
  /** Eloquent's snake_case serialisation of `clientSite`. */
  client_site?: ShiftSiteOption | null;
  /** The camelCase twin, for a hand-built payload. */
  clientSite?: ShiftSiteOption | null;
}

/** The filter values the index round-trips through the query string. */
export interface ShiftServerFilters {
  search?: string | null;
  supervisor_id?: number | null;
  site_id?: number | null;
  zone_id?: number | null;
  date_from?: string | null;
  date_to?: string | null;
  guard_type?: string | null;
}

/** The guard types the filter bar offers, and the labels it shows them under. */
export const SHIFT_GUARD_TYPES = [
  { value: 'permanent', label: 'Standard' },
  { value: 'standby', label: 'Standby' },
  { value: 'reliever', label: 'Reliever' },
] as const;

/** The create/edit shift template form's payload. */
export interface ShiftFormData {
  name: string;
  shift_type: 'day' | 'night' | 'morning' | 'evening' | 'custom';
  start_time: string;
  end_time: string;
  description: string;
  supervisor_id: number | '';
  sites: number[];
  required_guards: number | null;
  status?: ShiftTemplateStatus;
  is_global?: boolean;
}

/** The guard-shift reassignment dialog's payload. */
export interface GuardShiftEditFormData {
  guard_id: number | '';
  client_site_id: number | '';
  notes: string;
}

/** The guard-shift cancellation dialog's payload. */
export interface GuardShiftCancelFormData {
  reason: string;
}

/** The three actions the bulk dialog can run over a set of shifts. */
export type GuardShiftBulkAction = 'cancel' | 'reassign_guard' | 'reassign_site';

/** The guard-shift bulk dialog's payload. */
export interface GuardShiftBulkFormData {
  action: GuardShiftBulkAction;
  reason: string;
  guard_id: number | '';
  client_site_id: number | '';
}
