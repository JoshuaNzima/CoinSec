// ===================================================================
// Monitoring types (master Wave 3.1, Control Room cluster)
// ===================================================================
// One interface per shape `ControlRoom\MonitoringController` actually sends.
// The page used to declare all of these inline and then loosen the ones it
// could not be bothered to name - the site drilldown arrived as `any` and the
// guard record as `any` - which is how the site modal came to read fields the
// snapshot never carries. Naming them once here means the page, its cards and
// its dialog cannot drift apart, and the `any`s are gone (standard S4).
// ===================================================================

/** A latitude/longitude pair, as the controller serialises it. */
export interface MonitoringLocation {
  lat: number;
  lng: number;
}

/** The severity tiers an event may carry, in the order the page ranks them. */
export type MonitoringSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

/** The four coverage states a site may report. */
export type MonitoringCoverageStatus = 'full' | 'partial' | 'none' | 'unknown';

/** The figures across the top of the page. */
export interface MonitoringMetrics {
  activeSites: number;
  guardsOnDuty: number;
  activeAlerts: number;
  activeFlags: number;
  activeIncidents: number;
  systemStatus: string;
}

/** The response-time figures for the selected window. */
export interface MonitoringSla {
  averageResponseMinutes: number | null;
  medianResponseMinutes: number | null;
  breachedCount: number;
  totalResolved: number;
  onTimePercent: number | null;
}

/** One guard plotted on the live map. */
export interface MonitoringGuard {
  id: number;
  name: string;
  status: string;
  location: MonitoringLocation | null;
  lastCheckIn?: string;
  currentSite?: string | null;
  currentShift?: {
    started_at?: string | null;
    ends_at?: string | null;
  } | null;
  lastActivity?: string;
}

/** One site row in the coverage map and the status grid. */
export interface MonitoringSite {
  id: number;
  name: string;
  status: 'active' | 'inactive' | string;
  required?: number;
  onDuty?: number;
  coverageStatus?: MonitoringCoverageStatus;
  lastUpdate?: string;
  alerts: number;
  location: MonitoringLocation;
}

/** One row in the live events feed. */
export interface MonitoringEvent {
  type: string;
  severity: MonitoringSeverity;
  title: string;
  description: string;
  location?: MonitoringLocation | null;
  site?: string | null;
  timestamp: string;
  guard?: {
    id: number;
    name: string;
    status: string;
  } | null;
}

/** One row in the recent-activity feed. */
export interface MonitoringActivityItem {
  id: string | number;
  type: string;
  guard: string;
  site: string;
  time: string;
  status: 'success' | 'warning' | 'info' | 'danger';
}

/** The user's map display preferences, as the settings table stores them. */
export interface MonitoringSettings {
  showCountsOverlay: boolean;
  scaleByRequired: boolean;
}

/** The JSON snapshot `monitoring.data` returns. */
export interface MonitoringSnapshot {
  success?: boolean;
  metrics?: MonitoringMetrics;
  liveStatus?: MonitoringSite[];
  recentActivity?: MonitoringActivityItem[];
  sla?: MonitoringSla | null;
  guards?: MonitoringGuard[];
  events?: MonitoringEvent[];
}

/** A guard listed inside the site drilldown. */
export interface MonitoringSiteGuard {
  id: number;
  name: string;
  status: string;
}

/** Today's attendance tally for one site. */
export interface MonitoringAttendanceSummary {
  present: number;
  late: number;
  absent: number;
  on_duty: number;
}

/** One attendance row inside the site drilldown. */
export interface MonitoringAttendanceRow {
  id: number;
  guard_id: number;
  status: string;
  check_in_time?: string | null;
  check_out_time?: string | null;
}

/** The JSON payload `monitoring.site` returns for one site. */
export interface MonitoringSiteDetails {
  success?: boolean;
  id: number;
  name: string;
  client?: string | null;
  address?: string | null;
  status: string;
  required: number;
  onDuty: number;
  coverageStatus: MonitoringCoverageStatus;
  latitude?: number | null;
  longitude?: number | null;
  assignedGuards: MonitoringSiteGuard[];
  attendanceToday: MonitoringAttendanceRow[];
  attendanceSummary: MonitoringAttendanceSummary;
}
