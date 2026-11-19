import type { PageProps } from '@/types';
import type { ActiveScanLock } from '@/Components/Scanner/ScannerModal';

// ===================================================================
// Attendance page prop types
// ===================================================================
// `Pages/Attendance/Index.tsx` is rendered by three controllers, each in a
// different `mode`. These interfaces mirror the payloads those controllers
// send. Keep them in step with the controllers when a payload changes.
// ===================================================================

/** The three surfaces the unified Attendance page can render. */
export type AttendanceMode = 'supervisor' | 'control-room' | 'zone-commander';

/**
 * One attendance row.
 *
 * The page serves three modes from three different controllers, so the record
 * type covers all three shapes with the per-mode fields optional:
 *
 * - `supervisor`     - shaped by `SupervisorController::attendance()` through
 *                      `->through()`: `guard`, `site`, `supervisor`, `notes`.
 * - `control-room`   - a raw Eloquent `Attendance` model, so relation keys are
 *                      snake_cased: `guard_relation`, `client_site`.
 * - `zone-commander` - rows are not read from `attendance`; they arrive in the
 *                      dedicated `guards` prop as `ZoneGuardRow`.
 */
export interface AttendanceRecord {
  id: number;
  status: string;

  // Shared
  date?: string | null;
  check_in_time?: string | null;
  check_out_time?: string | null;
  hours_worked?: number | string | null;
  overtime_hours?: number | string | null;

  // Supervisor mode
  guard?: { id: number | null; name: string; employee_id: string } | null;
  site?: { name: string; client_name: string } | null;
  supervisor?: string;
  notes?: string;

  // Control Room mode (Eloquent serialisation)
  guard_relation?: { id: number; name: string; employee_id: string } | null;
  client_site?: {
    id: number;
    name: string;
    client: { id: number; name: string } | null;
  } | null;
}

/** One entry of a Laravel paginator's `links` array. */
export interface PaginationLink {
  url: string | null;
  label: string;
  active: boolean;
}

/** Laravel length-aware paginator payload (no `meta` key is sent). */
export interface AttendancePaginator {
  data: AttendanceRecord[];
  links: PaginationLink[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
}

/**
 * A site option. Control Room sends the `client` relation; Zone Commander
 * sends the flattened `client_name` / `full_name` pair.
 */
export interface AttendanceSiteOption {
  id: number;
  name: string;
  client?: { id: number; name: string } | null;
  client_name?: string;
  full_name?: string;
}

/** The list query the page reads back out of its `filters` prop. */
export interface AttendanceFilters {
  date?: string | null;
  status?: string | null;
  search?: string | null;
  site_id?: number | string | null;
  per_page?: number | string | null;
}

/** The supervisor day's attendance counters. */
export interface AttendanceStats {
  total: number;
  present: number;
  late: number;
  absent: number;
}

/** The previous week's edit window, for the Control Room policy surfaces. */
export interface LastWeekRange {
  start: string;
  end: string;
  display: string;
}

/** The actions the zone commander can take on a guard row. */
export type ZoneAttendanceAction = 'markpresent' | 'markabsent' | 'checkout';

/** A zone commander's guard row, with today's attendance folded in. */
export interface ZoneGuardRow {
  id: number;
  name: string;
  employee_id: string;
  phone: string;
  default_site_id: number | null;
  attendance: {
    id: number;
    client_site_id: number | null;
    status: string;
    check_in_time: string | null;
    check_out_time: string | null;
    check_in_photo_url: string | null;
    check_out_photo_url: string | null;
  } | null;
}

/** Payload broadcast by `AttendanceUpdated` (see its `broadcastWith()`). */
export interface AttendanceUpdatedEvent {
  message?: string;
  data?: {
    id?: number;
    guard_name?: string;
    guard?: string;
    site_name?: string;
    client_name?: string;
    status?: string;
    action?: string;
    check_out_time?: string | null;
    timestamp?: string;
  } | null;
}

/** The subset of the Echo channel API this page subscribes through. */
export interface EchoChannel {
  listen: (event: string, handler: (payload: AttendanceUpdatedEvent) => void) => void;
  stopListening: (event: string) => void;
}

/** The payload `Attendance/Index` receives, whatever controller rendered it. */
export interface AttendancePageProps extends PageProps {
  mode: AttendanceMode;
  /** Supervisor and Control Room modes. */
  attendance?: AttendancePaginator;
  filters?: AttendanceFilters;
  /** Supervisor mode. */
  stats?: AttendanceStats;
  activeScan?: ActiveScanLock | null;
  roleType?: string;
  isSergeant?: boolean;
  /** Control Room mode. */
  sites?: AttendanceSiteOption[];
  isTuesday?: boolean;
  isSuperAdmin?: boolean;
  lastWeekRange?: LastWeekRange;
  canEdit?: boolean;
  /** Zone Commander mode. */
  guards?: ZoneGuardRow[];
}

/**
 * The active site-scan lock the supervisor scanner reads. Re-exported from its
 * owner so a page importing this module does not need a second import.
 */
export type { ActiveScanLock };
