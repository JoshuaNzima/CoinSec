// ===================================================================
// Reports page prop types (Reports plan Phase 3.2; master item 2.4)
// ===================================================================
// `Pages/Reports/Index.tsx` is rendered by six controllers, each in a different
// `mode`, and the payloads do not overlap: supervisor sends its dashboard
// figures, zone commander sends zone quick stats, operations sends its three
// tables, and the remaining modes send only the shared generator's option
// lists. These interfaces mirror those payloads exactly - when a controller
// changes a key, change it here in the same commit.
// ===================================================================

/** The surface a controller is asking the unified page to render. */
export type ReportsMode = 'supervisor' | 'control-room' | 'zone-commander' | 'admin' | 'operations';

/** One entry in the custom report generator's report-type dropdown. */
export interface ReportTypeOption {
  id: string;
  name: string;
  description?: string;
}

/** One guard in the generator's guard dropdown. */
export interface ReportGuardOption {
  id: number;
  name: string;
}

/** One site in the generator's site dropdown. */
export interface ReportSiteOption {
  id: number;
  name: string;
}

/**
 * A Laravel `LengthAwarePaginator` as Inertia serialises it.
 *
 * Laravel puts the paginator's metadata on the object itself - there is no
 * `meta` wrapper. Reading `attendanceRecords.meta` silently yields `undefined`,
 * which is why the supervisor records table used to render no page buttons.
 */
export interface Paginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/** A guard ranked by how many days they were absent, for the supervisor view. */
export interface AbsenceLeader {
  id: number;
  name: string;
  employee_id: string;
  absent_count: number;
}

/** The attendance status buckets the supervisor range summary counts. */
export type AttendanceSummary = Record<string, number>;

/** One row of the supervisor's range attendance table. */
export interface SupervisorAttendanceRecord {
  id: number;
  date: string;
  guard_name: string;
  employee_id: string;
  site_name: string;
  client_name: string;
  check_in: string | null;
  check_out: string | null;
  hours: number;
  status: string;
  supervisor: string;
}

/** The operations view's counters for one day. */
export interface OperationsAttendanceStats {
  total: number;
  checked_in: number;
  checked_out: number;
  absent: number;
}

/** One row of the operations view's daily attendance table. */
export interface OperationsAttendanceRecord {
  id: number;
  date: string | null;
  guard_name: string;
  employee_id: string;
  site_name: string | null;
  client_name: string | null;
  check_in: string | null;
  check_out: string | null;
  status: string;
  hours_worked: number;
}

/** One row of the operations view's incident log. */
export interface OperationsIncidentRecord {
  id: number;
  title: string;
  description: string;
  severity: string;
  status: string;
  created_at: string | null;
  reporter_name: string | null;
  client_name: string | null;
  site_name: string | null;
}

/** One row of the operations view's downs log. */
export interface OperationsDownRecord {
  id: number;
  title: string;
  description: string;
  type: string | null;
  status: string;
  created_at: string | null;
  reporter_name: string | null;
  client_name: string | null;
  site_name: string | null;
}

/**
 * A row the custom report generator returns.
 *
 * The four report types have four different column sets and the server returns
 * whichever one was asked for, so this is deliberately open - the generator's
 * table reads each key defensively.
 */
export type GeneratedReportRow = Record<string, unknown>;

/** The payload `Reports/Index` receives, whatever controller rendered it. */
export interface ReportsPageProps {
  mode?: ReportsMode;

  // Shared custom report generator
  reportTypes?: ReportTypeOption[];
  guards?: ReportGuardOption[];
  sites?: ReportSiteOption[];

  // Supervisor dashboard
  attendanceSummary?: AttendanceSummary;
  absenceLeaders?: AbsenceLeader[];
  attendanceRecords?: Paginated<SupervisorAttendanceRecord>;
  sitesCount?: number;
  todayAttendanceCount?: number;
  totalGuards?: number;
  dateRange?: { from: string; to: string };

  // Zone commander quick reports
  patrolsThisWeek?: number;
  downsOpen?: number;

  // Operations
  operationsDate?: string;
  operationsStats?: OperationsAttendanceStats;
  operationsAttendance?: Paginated<OperationsAttendanceRecord>;
  operationsIncidents?: Paginated<OperationsIncidentRecord>;
  operationsDowns?: Paginated<OperationsDownRecord>;
}
