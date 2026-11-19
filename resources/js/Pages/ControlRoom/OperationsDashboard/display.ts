/**
 * Operations Dashboard — presentation helpers
 *
 * Pure, testable formatting and colour logic pulled out of the page body.
 */
import { Site, DashboardTheme, RecentScan, DashboardRole, Stats } from './types';
import { format, formatDistanceToNow } from 'date-fns';

/**
 * Coverage percentage for a site (0-100).
 */
export function siteCoverage(site: Site): number {
  return site.required_guards > 0
    ? Math.round((site.guard_count / site.required_guards) * 100)
    : 0;
}

/**
 * Attendance percentage for a site (0-100).
 */
export function siteAttendanceRate(site: Site): number {
  return site.guard_count > 0
    ? Math.round((site.attendance_today / site.guard_count) * 100)
    : 0;
}

/**
 * Tailwind classes for a site's status badge.
 */
export function siteStatusColor(status: Site['status']): string {
  switch (status) {
    case 'active':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200';
    case 'understaffed':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200';
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
  }
}

/**
 * Coverage bar colour classes.
 */
export function coverageBarColor(pct: number): string {
  if (pct >= 90) return 'bg-green-500';
  if (pct >= 70) return 'bg-yellow-500';
  return 'bg-red-500';
}

/**
 * Severity badge colour classes.
 */
export function severityColor(severity: string): string {
  switch (severity) {
    case 'high':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200';
    case 'medium':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200';
    default:
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200';
  }
}

/**
 * Scan type → icon name (for use with IconMapper).
 */
export function scanTypeIconName(type: string): string {
  switch (type) {
    case 'check_in':
      return 'LogIn';
    case 'check_out':
      return 'LogOut';
    case 'patrol':
      return 'Footprints';
    default:
      return 'ScanLine';
  }
}

/**
 * Scan type → icon colour class.
 */
export function scanTypeIconColor(type: string): string {
  switch (type) {
    case 'check_in':
      return 'text-green-500';
    case 'check_out':
      return 'text-orange-500';
    case 'patrol':
      return 'text-blue-500';
    default:
      return '';
  }
}

/**
 * Scan type → human label.
 */
export function scanTypeLabel(type: string): string {
  switch (type) {
    case 'check_in':
      return 'Check In';
    case 'check_out':
      return 'Check Out';
    case 'patrol':
      return 'Patrol';
    default:
      return type;
  }
}

/**
 * Relative time string for a scan timestamp.
 */
export function timeAgo(iso: string | null | undefined): string {
  if (!iso) return '';
  const scannedAt = new Date(iso);
  const diff = Date.now() - scannedAt.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/**
 * GPS quality badge classes.
 */
export function gpsQualityClass(quality: string): string {
  switch (quality) {
    case 'high':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300';
    case 'medium':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300';
    default:
      return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300';
  }
}

/**
 * GPS quality icon name.
 */
export function gpsQualityIcon(verified: boolean): string {
  return verified ? 'CheckCircle' : 'MapPin';
}

/**
 * Format date as "MMM d, HH:mm".
 */
export function formatDateTime(iso: string): string {
  return format(new Date(iso), 'MMM d, HH:mm');
}

/**
 * Format date as day abbrev "Mon", "Tue", etc.
 */
export function formatDayAbbrev(iso: string): string {
  return format(new Date(iso), 'EEE');
}

/**
 * Relative time with "ago" suffix.
 */
export function formatRelative(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true });
}

/**
 * Determine the colour theme for the dashboard role.
 */
export function getTheme(role: DashboardRole): DashboardTheme {
  return DASHBOARD_THEMES[role] ?? DASHBOARD_THEMES.operations_officer;
}

/**
 * Default safe stats object with zero fallbacks.
 */
export function safeStats(stats?: Partial<Stats>): Stats {
  return {
    overallCoverage: stats?.overallCoverage ?? 0,
    activeGuards: stats?.activeGuards ?? 0,
    totalSites: stats?.totalSites ?? 0,
    activeIncidents: stats?.activeIncidents ?? 0,
    flaggedGuards: stats?.flaggedGuards ?? 0,
    totalClients: stats?.totalClients ?? 0,
    clientsWithoutActiveSites: stats?.clientsWithoutActiveSites ?? 0,
    todayAttendance: stats?.todayAttendance ?? 0,
    understaffedSites: stats?.understaffedSites ?? 0,
    pendingReplacements: stats?.pendingReplacements ?? 0,
  };
}

// The themes constant - moved here from the page
export const DASHBOARD_THEMES: Record<DashboardRole, DashboardTheme> = {
  operations_manager: {
    layoutHeader: 'Operations Manager Dashboard',
    headTitle: 'Operations Manager Dashboard',
    heroGradient: 'from-red-800 via-red-700 to-rose-600',
    heroIcon: 'Shield',
    heroTitle: 'Operations Manager',
    heroSubtitle: 'Full operational oversight & analytics',
    heroSubtitleTint: 'text-red-100',
    heroTint: 'text-red-200',
    statusLabel: 'Ops Status',
    accentText: 'text-red-600 dark:text-red-400',
    accentHover: 'hover:bg-red-50 dark:hover:bg-red-950/30',
    trendBar: 'bg-red-500/80',
    incidentsSubtitle: 'Active issues',
    actionsHeading: 'Operations',
    recentScansLimit: 15,
  },
  operations_officer: {
    layoutHeader: 'Operations Dashboard',
    headTitle: 'Operations Dashboard',
    heroGradient: 'from-emerald-700 via-emerald-600 to-teal-600',
    heroIcon: 'MapPin',
    heroTitle: 'Field Operations',
    heroSubtitle: 'Site coverage, deployments & field personnel',
    heroSubtitleTint: 'text-emerald-100',
    heroTint: 'text-emerald-200',
    statusLabel: 'Field Status',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    accentHover: 'hover:bg-emerald-50 dark:hover:bg-emerald-950/30',
    trendBar: 'bg-emerald-500/80',
    incidentsSubtitle: 'Field issues today',
    actionsHeading: 'Field Operations',
    recentScansLimit: 10,
  },
};