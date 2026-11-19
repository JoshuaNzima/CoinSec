// ===================================================================
// Supervisor page prop types (Supervisor Improvement Plan, Phase 5)
// ===================================================================
// One place for the payload shapes the supervisor surfaces receive, so
// every page can call usePage<XPageProps>() and stay free of `any`.
// Each interface mirrors the controller that renders it - keep them in
// step when a controller payload changes.
// ===================================================================

import type { Incident, IncidentComment, IncidentMedia, IncidentStage, IncidentTaxonomyMeta } from '@/types/incidents';

/** Laravel's paginator, as serialised to the page. */
export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
  path?: string;
  next_page_url?: string | null;
  prev_page_url?: string | null;
}

/** A guard in the supervisor's own pool (SupervisorPickerService). */
export interface ManagedGuardOption {
  id: number;
  name: string;
  employee_id?: string | null;
  label: string;
}

/** A site the supervisor may act on (SupervisorPickerService). */
export interface ManagedSiteOption {
  id: number;
  name: string;
  client_id?: number | null;
  client_name?: string | null;
  label: string;
}

/*
|--------------------------------------------------------------------------
| Incidents (App\Http\Controllers\Supervisor\IncidentController)
|--------------------------------------------------------------------------
*/

export interface IncidentFilters {
  status?: string | null;
  severity?: string | null;
  type?: string | null;
  site?: number | null;
  from?: string | null;
  to?: string | null;
}

export interface IncidentStats {
  total: number;
  open: number;
  in_progress: number;
  escalated: number;
  resolved: number;
}

export interface IncidentsIndexPageProps {
  incidents: Paginated<Incident>;
  stats: IncidentStats;
  filters: IncidentFilters;
  incidentMeta: IncidentTaxonomyMeta;
}

export interface IncidentsCreatePageProps {
  guards: ManagedGuardOption[];
  sites: ManagedSiteOption[];
  incidentMeta: IncidentTaxonomyMeta;
}

export interface IncidentShowPageProps {
  incident: Incident & { comments?: IncidentComment[] };
  mediaByStage: Record<IncidentStage, IncidentMedia[]>;
  incidentMeta: IncidentTaxonomyMeta;
}

/*
|--------------------------------------------------------------------------
| Patrols (App\Http\Controllers\Supervisor\PatrolController)
|--------------------------------------------------------------------------
*/

export interface PatrolCheckpoint {
  id: number;
  name: string;
  code: string;
  type?: string | null;
  description?: string | null;
  is_active?: boolean;
  requires_photo: boolean;
  scan_radius_meters: number;
  latitude?: number | null;
  longitude?: number | null;
  last_scanned_at: string | null;
  scans_today: number;
  is_scanned_today: boolean;
}

export interface PatrolSite {
  id: number;
  name: string;
  address?: string | null;
  client?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  checkpoints: PatrolCheckpoint[];
  checkpoint_count: number;
  scanned_today: number;
  last_scanned_at: string | null;
}

export interface ScanSiteRef {
  id: number;
  name: string;
  client?: string | null;
}

export interface ScanCheckpointRef {
  id: number;
  name: string;
  code: string;
}

export interface ScanRow {
  id: number;
  checkpoint: ScanCheckpointRef | null;
  site: ScanSiteRef | null;
  scanned_by?: string | null;
  scanned_at: string | null;
  location_verified: boolean;
  latitude?: number | null;
  longitude?: number | null;
  notes?: string | null;
}

export interface PatrolIndexStats {
  sites: number;
  checkpoints: number;
  scanned_today: number;
  not_scanned_today: number;
  scans_today: number;
  never_scanned: number;
}

export interface PatrolSiteStats {
  checkpoints: number;
  active_checkpoints: number;
  scanned_today: number;
  scans_today: number;
}

export interface PatrolHistoryStats {
  total: number;
  verified: number;
  unverified: number;
  today: number;
}

export interface PatrolFilters {
  from?: string | null;
  to?: string | null;
  site?: number | null;
  checkpoint?: number | null;
  location_verified?: string | null;
}

/** A site filter option, limited to sites the caller has actually scanned. */
export interface ScannedSiteOption {
  id: number;
  name: string;
  client_name?: string | null;
  label: string;
}

/** A checkpoint filter option, limited to checkpoints the caller has scanned. */
export interface ScannedCheckpointOption {
  id: number;
  name: string;
  code: string;
  site_id?: number | null;
  site_name?: string | null;
  label: string;
}

/** The active site-scan lock handed to the shared scanner modal. */
export interface ActiveScanLock {
  scan_id: number;
  checkpoint_id?: number;
  checkpoint_name?: string;
  checkpoint_code?: string;
  site_id: number;
  site_name: string;
  client_name: string;
  scanned_at: string;
  expires_at: string;
}

export interface ScanMeta {
  require_gps: boolean;
  checkpoint_radius_meters: number;
  lock_minutes: number;
  scan_url: string;
  clear_url: string;
}

export interface PatrolsIndexPageProps {
  sites: PatrolSite[];
  stats: PatrolIndexStats;
  recentScans: ScanRow[];
  scanLock: ActiveScanLock | null;
  scanMeta: ScanMeta;
  roleType?: string | null;
  isSergeant: boolean;
}

export interface PatrolSitePageProps {
  site: {
    id: number;
    name: string;
    address?: string | null;
    client?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  };
  checkpoints: PatrolCheckpoint[];
  stats: PatrolSiteStats;
  scans: Paginated<ScanRow>;
  scanLock: ActiveScanLock | null;
  scanMeta: ScanMeta;
}

export interface PatrolsHistoryPageProps {
  scans: Paginated<ScanRow>;
  stats: PatrolHistoryStats;
  filters: PatrolFilters;
  sites: ScannedSiteOption[];
  checkpoints: ScannedCheckpointOption[];
  verificationOptions: string[];
  scanMeta: ScanMeta;
}

/*
|--------------------------------------------------------------------------
| Shifts (App\Http\Controllers\Supervisor\ShiftController)
|--------------------------------------------------------------------------
*/

export interface ShiftRow {
  id: number;
  guard: { id: number; name: string; employee_id?: string | null } | null;
  site: { id: number; name: string } | null;
  date: string | null;
  start_time: string | null;
  end_time: string | null;
  actual_start_time: string | null;
  actual_end_time: string | null;
  shift_type: string;
  status: string;
  /**
   * `Shift::getStatusBadgeAttribute()` returns a badge descriptor, not a
   * string - the controller serialises the accessor's array as-is.
   */
  status_badge?: { color: string; icon: string; text: string } | null;
  instructions?: string | null;
  notes?: string | null;
  reason_for_cancellation?: string | null;
  is_overtime: boolean;
  overtime_hours?: number | null;
  can_start: boolean;
  can_end: boolean;
  can_cancel: boolean;
  can_edit: boolean;
}

export interface ShiftStats {
  today: number;
  this_week: number;
  scheduled: number;
  in_progress: number;
  completed: number;
  cancelled: number;
}

export interface ShiftFilters {
  date?: string | null;
  from?: string | null;
  to?: string | null;
  status?: string | null;
  guard_id?: number | null;
  site_id?: number | null;
}

/** A shift type with the window it books, from config/shifts.php. */
export interface ShiftTypeOption {
  value: string;
  label: string;
  start_time: string;
  end_time: string;
}

export interface ShiftMeta {
  types: ShiftTypeOption[];
  statuses: string[];
}

export interface ShiftsIndexPageProps {
  shifts: Paginated<ShiftRow>;
  stats: ShiftStats;
  filters: ShiftFilters;
  guards: ManagedGuardOption[];
  sites: ManagedSiteOption[];
  shiftMeta: ShiftMeta;
  roleType?: string | null;
  isSergeant: boolean;
}

/*
|--------------------------------------------------------------------------
| Overview / Analytics (App\Http\Controllers\Guards\SupervisorController)
|--------------------------------------------------------------------------
*/

/** One guard-type statistic block from `SupervisorController::buildGuardStats()`. */
export interface SupervisorGuardStat {
  label: string;
  count: number;
  description: string;
  /** A `Components/ui/StatCard` accent. */
  color: string;
  badge: string;
  /** A lucide icon name rendered through `IconMapper` - never an emoji. */
  icon: string;
}

export interface AttendanceTrendPoint {
  date: string;
  present: number;
  on_duty: number;
  absent: number;
}

export interface RelieverTrendPoint {
  date: string;
  available: number;
}

export interface OverviewPageProps {
  stats: Record<string, SupervisorGuardStat>;
  attendanceToday: {
    present: number;
    on_duty: number;
    completed: number;
    absent: number;
  };
  attendanceTrend: AttendanceTrendPoint[];
  shiftStats: Array<{ type: string; count: number }>;
  activeGuards: number;
  currentDate: string;
  roleType?: string | null;
  isSergeant: boolean;
}

/** A guard row from the 30-day performance aggregate. */
export interface GuardPerformanceMetric {
  id: number;
  name: string;
  employee_id: string;
  attendance_rate: number;
  late_count: number;
  absent_count: number;
  total_days: number;
  avg_hours: number;
  trend: 'up' | 'down' | 'stable';
}

/** A guard currently checked in at a site. */
export interface SiteCoverageGuard {
  id: number;
  name: string;
  check_in_time: string | null;
}

export interface SiteCoverage {
  site_id: number;
  site_name: string;
  client_name: string;
  required_guards: number;
  checked_in_guards: number;
  coverage_percentage: number;
  status: 'covered' | 'partial' | 'uncovered';
  latitude: number | null;
  longitude: number | null;
  guards_on_site: SiteCoverageGuard[];
}

export interface RelieverOnDuty {
  id: number;
  name: string;
  site_name: string;
  on_duty: boolean;
}

export interface AnalyticsPageProps {
  stats: Record<string, SupervisorGuardStat>;
  guardPerformanceMetrics: GuardPerformanceMetric[];
  relieversOnDuty: RelieverOnDuty[];
  attendanceTrend: AttendanceTrendPoint[];
  relieverTrend: RelieverTrendPoint[];
  siteCoverageStatus: SiteCoverage[];
  roleType?: string | null;
  isSergeant: boolean;
}

/*
|--------------------------------------------------------------------------
| Assignments (App\Http\Controllers\Guards\AssignmentController)
|--------------------------------------------------------------------------
*/

export interface AssignmentRecord {
  id: number;
  site_name: string;
  client_name: string;
  start_date: string;
  end_date?: string | null;
  assignment_type: 'permanent' | 'temporary';
}

export interface AssignmentGuard {
  id: number;
  name: string;
  employee_id: string;
  phone?: string | null;
  status: string;
  guard_type?: string | null;
  current_assignment?: AssignmentRecord | null;
}

/** A site the supervisor may assign a guard to, still carrying its client. */
export interface AssignmentsSite {
  id: number;
  name: string;
  address?: string | null;
  client: { id: number; name: string };
  full_name: string;
}

export interface AssignmentsPageProps {
  guards: AssignmentGuard[];
  sites: AssignmentsSite[];
  roleType?: string | null;
  isSergeant: boolean;
}

/*
|--------------------------------------------------------------------------
| Guard detail (GuardShow) - `SupervisorController::showGuard()`
|--------------------------------------------------------------------------
*/

export interface GuardAttendanceRecord {
  id: number;
  date: string | null;
  check_in_time: string | null;
  check_out_time: string | null;
  status: string;
  hours_worked: number | null;
  site_name: string | null;
}

export interface GuardDetail {
  id: number;
  employee_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: string;
  guard_type: 'permanent' | 'reliever' | 'standby';
  hire_date: string | null;
  supervisor: string | null;
  grade: string | null;
  zone: string | null;
  current_assignment: {
    site_name: string | null;
    client_name: string | null;
    start_date: string | null;
  } | null;
}

export interface GuardShowPageProps {
  guard: GuardDetail;
  recentAttendance: GuardAttendanceRecord[];
  roleType?: string | null;
  isSergeant: boolean;
}

/*
|--------------------------------------------------------------------------
| Settings (App\Http\Controllers\Supervisor\SettingsController)
|--------------------------------------------------------------------------
*/

export interface SettingsPageProps {
  attendance: {
    requireSiteScan: boolean;
  };
  notifications: {
    email: boolean;
    downs: boolean;
    incentives: boolean;
  };
  isSergeant: boolean;
}
