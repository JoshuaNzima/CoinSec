/**
 * Operations Dashboard — shared TypeScript interfaces
 *
 * Mirrors the payload returned by
 * `ControlRoomDashboardController@dashboardData()` (operations_manager /
 * operations_officer roles).
 */
import { User } from '@/types';

export type DashboardRole = 'operations_manager' | 'operations_officer';

export interface DashboardTheme {
  layoutHeader: string;
  headTitle: string;
  heroGradient: string;
  heroIcon: string;
  heroTitle: string;
  heroSubtitle: string;
  heroSubtitleTint: string;
  heroTint: string;
  statusLabel: string;
  accentText: string;
  accentHover: string;
  trendBar: string;
  incidentsSubtitle: string;
  actionsHeading: string;
  recentScansLimit: number;
}

export interface Site {
  id: number;
  name: string;
  client_name: string;
  zone_name: string;
  guard_count: number;
  required_guards: number;
  attendance_today: number;
  status: 'active' | 'inactive' | 'understaffed';
  risk_level?: 'low' | 'medium' | 'high';
  last_incident?: string;
}

export interface Personnel {
  guards: { total: number; active: number; on_duty: number; unassigned: number };
  supervisors: { total: number; active_today: number };
  zone_commanders: { total: number; zones_with_commander: number; zones_total: number };
}

export interface Deployment {
  zone_name: string;
  total_sites: number;
  covered_sites: number;
  total_guards: number;
  active_guards: number;
  coverage_percentage: number;
}

export interface ReliefGroup {
  site_ids: number[];
  site_names: string[];
  required_guards: number;
  required_relief_guards: number;
  remainder_guards: number;
  location_available: boolean;
}

export interface ReliefStaffingSummary {
  recommended_radius_m: number | null;
  geocoded_site_count: number;
  required_relief_guards: number;
  assigned_relief_guards: number;
  relief_shortfall: number;
  groups: ReliefGroup[];
}

export interface RecentScan {
  id: number;
  supervisor_name: string;
  site_name: string;
  checkpoint_name: string;
  client_name: string;
  scanned_at: string;
  location_quality: string;
  location_verified: boolean;
}

export interface QrScanData {
  totalToday: number;
  successful: number;
  failed: number;
  bySite: Array<{ site_name: string; scan_count: number; last_scan: string }>;
  byHour: Array<{ hour: string; count: number }>;
  byType: Array<{ type: string; count: number }>;
  recentScans: Array<{
    id: number;
    checkpoint_scan_id?: number | null;
    guard_name: string;
    site_name: string;
    checkpoint_name: string;
    type: string;
    status: string;
    scanned_at: string;
    latitude?: number | string | null;
    longitude?: number | string | null;
    location_verified?: boolean;
  }>;
  week: {
    total: number;
    dailyTrend: Array<{ date: string; count: number }>;
    byGuard: Array<{ guard_name: string; scan_count: number; site_name: string }>;
  };
  issues: {
    failedScans: number;
    gpsMismatches: number;
    duplicateScans: number;
    suspiciousActivity: Array<{ guard_name: string; issue: string; count: number; site_name: string }>;
  };
}

export interface Stats {
  overallCoverage: number;
  activeGuards: number;
  totalSites: number;
  activeIncidents: number;
  flaggedGuards: number;
  totalClients: number;
  clientsWithoutActiveSites: number;
  todayAttendance: number;
  understaffedSites: number;
  pendingReplacements: number;
}

export interface IncidentSummary {
  id: number;
  title: string;
  severity: string;
  status: string;
  site_name: string;
  client_name: string;
  created_at: string;
}

export interface EscalatedIncident {
  id: number;
  title: string;
  severity: string;
  status: string;
  escalation_level: number;
  reported_by: string;
  client_name: string;
  site_name: string;
  updated_at: string;
}

export interface EscalatedDown {
  id: number;
  title: string;
  status: string;
  escalation_level: number;
  reported_by: string;
  client_name: string;
  site_name: string;
  updated_at: string;
}

export interface OperationsDashboardProps {
  stats: Stats;
  sites: Site[];
  clientsWithoutActiveSites: Array<{ id: number; name: string }>;
  reliefStaffing: ReliefStaffingSummary;
  deployments: Deployment[];
  personnel: Personnel;
  recentIncidents: IncidentSummary[];
  escalatedIncidents?: EscalatedIncident[];
  escalatedDowns?: EscalatedDown[];
  recentScans?: RecentScan[];
  qrScans?: QrScanData;
  dashboardRole: DashboardRole;
  auth?: { user?: User };
}

export interface QuickAction {
  title: string;
  description: string;
  route: string;
  icon: React.ReactNode;
  color: string;
}

export type ActiveTab = 'overview' | 'sites' | 'deployments' | 'personnel' | 'qr-scans';

export interface TabConfig {
  id: ActiveTab;
  label: string;
  icon: string;
}