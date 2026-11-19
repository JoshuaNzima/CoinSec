/**
 * Operations Dashboard — Overview tab
 *
 * Composes the KPI stat cards, sites needing attention, recent/escalated
 * incidents, employee issues, recent QR scans and quick action tiles.
 */
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { StatCard } from '@/Components/ui/StatCard';
import { ActionTile } from '@/Components/ui/ActionTile';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import { format, formatDistanceToNow } from 'date-fns';
import { OperationsDashboardProps, Stats, IncidentSummary, EscalatedIncident, EscalatedDown, RecentScan } from '../types';
import { safeStats, severityColor, timeAgo, gpsQualityClass, gpsQualityIcon, formatDateTime, DASHBOARD_THEMES, getTheme } from '../display';
import { routes } from '../routes';
import { safeRoute } from '@/utils/route';
import { SiteCard } from './SiteCard';

interface OverviewTabProps {
  stats: Stats;
  sites: OperationsDashboardProps['sites'];
  clientsWithoutActiveSites: OperationsDashboardProps['clientsWithoutActiveSites'];
  reliefStaffing: OperationsDashboardProps['reliefStaffing'];
  recentIncidents: IncidentSummary[];
  escalatedIncidents: EscalatedIncident[];
  escalatedDowns: EscalatedDown[];
  recentScans: RecentScan[];
  dashboardRole: OperationsDashboardProps['dashboardRole'];
  theme: ReturnType<typeof getTheme>;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  stats,
  sites,
  clientsWithoutActiveSites,
  reliefStaffing,
  recentIncidents,
  escalatedIncidents,
  escalatedDowns,
  recentScans,
  dashboardRole,
  theme,
}) => {
  const safe = safeStats(stats);
  const recentScansLimit = theme.recentScansLimit;

  const quickActions = React.useMemo(
    () => [
      {
        title: 'Site Coverage',
        description: 'View deployment across all sites',
        route: routes.coverageIndex,
        icon: <IconMapper name="Building" size={20} />,
        color: 'bg-blue-600',
      },
      {
        title: 'Guard Roster',
        description: 'Manage field personnel',
        route: routes.guardsIndex,
        icon: <IconMapper name="Shield" size={20} />,
        color: 'bg-cyan-600',
      },
      {
        title: 'Deployments',
        description: 'Site deployment status',
        route: routes.coverageSites,
        icon: <IconMapper name="MapPin" size={20} />,
        color: 'bg-emerald-600',
      },
      {
        title: 'Shift Roster',
        description: 'Weekly guard scheduling',
        route: routes.shiftsIndex,
        icon: <IconMapper name="Calendar" size={20} />,
        color: 'bg-amber-600',
      },
      {
        title: 'Reports',
        description: 'Attendance, incidents and downs',
        route: routes.reportsIndex,
        icon: <IconMapper name="FileText" size={20} />,
        color: 'bg-orange-600',
      },
    ],
    [],
  );

  return (
    <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-300">
      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<IconMapper name="Activity" size={18} className="sm:w-5 sm:h-5" />}
          title="Coverage"
          value={`${safe.overallCoverage.toFixed(1)}%`}
          subtitle="Sites with guards"
          color={safe.overallCoverage >= 90 ? 'green' : safe.overallCoverage >= 70 ? 'amber' : 'red'}
        />
        <StatCard
          icon={<IconMapper name="Shield" size={18} className="sm:w-5 sm:h-5" />}
          title="Field Guards"
          value={safe.activeGuards}
          subtitle="Active personnel"
          color="blue"
        />
        <StatCard
          icon={<IconMapper name="Building" size={18} className="sm:w-5 sm:h-5" />}
          title="Sites"
          value={safe.totalSites}
          subtitle={`${safe.understaffedSites} understaffed`}
          color={safe.understaffedSites === 0 ? 'green' : 'amber'}
        />
        <StatCard
          icon={<IconMapper name="AlertTriangle" size={18} className="sm:w-5 sm:h-5" />}
          title="Incidents"
          value={safe.activeIncidents}
          subtitle={theme.incidentsSubtitle}
          color={safe.activeIncidents === 0 ? 'green' : safe.activeIncidents > 5 ? 'red' : 'amber'}
        />
      </div>

      {clientsWithoutActiveSites.length > 0 && (
        <Card className="border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/20">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-amber-900 dark:text-amber-200">
              <IconMapper name="AlertTriangle" size={18} />
              Active Clients Without an Active Site ({clientsWithoutActiveSites.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-1">
            <p className="mb-2 text-sm text-amber-800 dark:text-amber-300">
              These clients need an active site before site staffing can be measured.
            </p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-amber-950 dark:text-amber-100">
              {clientsWithoutActiveSites.slice(0, 10).map((client) => (
                <li key={client.id}>{client.name}</li>
              ))}
              {clientsWithoutActiveSites.length > 10 && (
                <li>and {clientsWithoutActiveSites.length - 10} more</li>
              )}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card className="dark:bg-gray-900 dark:border-gray-800">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <IconMapper name="Users" size={18} />
            Relief Staffing
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-1">
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span>
              Required: <strong>{reliefStaffing.required_relief_guards}</strong>
            </span>
            <span>
              Assigned: <strong>{reliefStaffing.assigned_relief_guards}</strong>
            </span>
            <span className={reliefStaffing.relief_shortfall > 0 ? 'font-semibold text-amber-700 dark:text-amber-300' : ''}>
              Shortfall: <strong>{reliefStaffing.relief_shortfall}</strong>
            </span>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {reliefStaffing.recommended_radius_m === null
              ? `No proximity recommendation yet; ${reliefStaffing.geocoded_site_count} active sites have coordinates (at least 3 are needed).`
              : `Suggested pooling radius: ${reliefStaffing.recommended_radius_m} m, based on nearest-neighbor distances across ${reliefStaffing.geocoded_site_count} active geocoded sites. Review if site coordinates are incomplete.`}
          </p>
          {reliefStaffing.groups.some((group) => group.remainder_guards > 0) && (
            <div className="space-y-2 border-t pt-3 dark:border-gray-800">
              <p className="text-sm font-medium">Guards remaining outside complete groups of six</p>
              {reliefStaffing.groups
                .filter((group) => group.remainder_guards > 0)
                .slice(0, 8)
                .map((group) => (
                  <p key={group.site_ids.join('-')} className="text-xs text-gray-600 dark:text-gray-400">
                    {group.site_names.join(', ')}: {group.remainder_guards} of {group.required_guards} required guards
                    {group.location_available ? '' : ' - location missing; manual pooling needed'}
                  </p>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Secondary Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
        <Card className="p-3 sm:p-4 bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-emerald-600 rounded-lg">
              <IconMapper name="CheckCircle" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {safe.todayAttendance}
              </p>
              <p className="text-[10px] sm:text-xs text-emerald-700 dark:text-emerald-300">Checked In</p>
            </div>
          </div>
        </Card>
        <Card className="p-3 sm:p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-blue-600 rounded-lg">
              <IconMapper name="Briefcase" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-blue-600 dark:text-blue-400">
                {safe.totalClients}
              </p>
              <p className="text-[10px] sm:text-xs text-blue-700 dark:text-blue-300">Clients</p>
            </div>
          </div>
        </Card>
        <Card className="p-3 sm:p-4 bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-amber-600 rounded-lg">
              <IconMapper name="Flag" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-amber-600 dark:text-amber-400">
                {safe.flaggedGuards}
              </p>
              <p className="text-[10px] sm:text-xs text-amber-700 dark:text-amber-300">Flagged</p>
            </div>
          </div>
        </Card>
        <Card className="p-3 sm:p-4 bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1.5 sm:p-2 bg-red-600 rounded-lg">
              <IconMapper name="UserX" size={16} className="text-white" />
            </div>
            <div>
              <p className="text-lg sm:text-2xl font-bold text-red-600 dark:text-red-400">
                {safe.pendingReplacements}
              </p>
              <p className="text-[10px] sm:text-xs text-red-700 dark:text-red-300">Need Replacements</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Sites Needing Attention + Recent Incidents */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex justify-between items-center text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <IconMapper name="Building" className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400" />
                Sites Needing Attention
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {sites
                ?.filter((s) => s.status === 'understaffed' || s.guard_count < s.required_guards)
                .slice(0, 5)
                .map((s) => (
                  <SiteCard key={s.id} site={s} />
                ))}
              {(!sites ||
                sites.filter((s) => s.status === 'understaffed' || s.guard_count < s.required_guards).length === 0) && (
                <EmptyState
                  title="All sites properly staffed"
                  description="No sites are currently understaffed."
                  size="sm"
                />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex justify-between items-center text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <IconMapper name="AlertTriangle" className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400" />
                Recent Field Incidents
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {recentIncidents?.slice(0, 5).map((i) => (
                <div key={i.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800">
                  <div className={`p-2 rounded-full ${severityColor(i.severity)}`}>
                    <IconMapper name="AlertTriangle" size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium text-sm dark:text-gray-100 truncate">{i.title}</h4>
                      <Badge className={`text-[10px] ${severityColor(i.severity)}`}>{i.severity}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {i.site_name} • {i.client_name}
                    </p>
                    <p className="text-[10px] text-gray-400 dark:text-gray-500 mt-1">
                      {formatDateTime(i.created_at)}
                    </p>
                  </div>
                </div>
              ))}
              {(!recentIncidents || recentIncidents.length === 0) && (
                <EmptyState
                  title="No recent incidents"
                  description="Field operations are running smoothly."
                  size="sm"
                />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="AlertOctagon" className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 dark:text-red-400" />
              Escalated Incidents ({escalatedIncidents?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {escalatedIncidents?.slice(0, 5).map((i) => (
                <div
                  key={i.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800/30"
                >
                  <div className="p-2 rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                    <IconMapper name="AlertTriangle" size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium text-sm dark:text-gray-100 truncate">{i.title}</h4>
                      <Badge className="text-[10px] bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200">
                        {i.severity}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {i.site_name} • Level {i.escalation_level}
                    </p>
                  </div>
                </div>
              ))}
              {(!escalatedIncidents || escalatedIncidents.length === 0) && (
                <EmptyState
                  title="No escalated incidents"
                  description="All incidents at normal priority."
                  size="sm"
                />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
              <IconMapper name="UserX" className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600 dark:text-orange-400" />
              Employee Issues ({escalatedDowns?.length ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-3">
              {escalatedDowns?.slice(0, 5).map((d) => (
                <div
                  key={d.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800/30"
                >
                  <div className="p-2 rounded-full bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400">
                    <IconMapper name="UserMinus" size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-medium text-sm dark:text-gray-100 truncate">{d.title}</h4>
                      <Badge className="text-[10px] bg-orange-100 text-orange-800">L{d.escalation_level}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {d.site_name} • {d.status}
                    </p>
                  </div>
                </div>
              ))}
              {(!escalatedDowns || escalatedDowns.length === 0) && (
                <EmptyState title="No employee issues" description="No escalated downs reported." size="sm" />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent QR Scan Feed */}
      {recentScans.length > 0 && (
        <Card className="dark:bg-gray-900 dark:border-gray-800">
          <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
            <CardTitle className="flex items-center justify-between text-base sm:text-lg">
              <span className="flex items-center gap-2">
                <IconMapper name="ScanLine" size={20} className="text-emerald-600 dark:text-emerald-400" />
                Recent QR Scans
              </span>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                {recentScans.length}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 sm:p-6 pt-2 sm:pt-4">
            <div className="space-y-2">
              {recentScans.map((scan) => (
                <div
                  key={scan.id}
                  className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-1.5 rounded-full ${scan.location_verified ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-amber-100 dark:bg-amber-900/30'}`}
                    >
                      <IconMapper
                        name={gpsQualityIcon(scan.location_verified)}
                        size={14}
                        className={
                          scan.location_verified
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {scan.supervisor_name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {scan.site_name}
                        {scan.checkpoint_name && (
                          <>
                            {' '}
                            ·{' '}
                            <span className="font-medium text-gray-600 dark:text-gray-300">
                              {scan.checkpoint_name}
                            </span>
                          </>
                        )}
                        {scan.client_name && <> · {scan.client_name}</>}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 dark:text-gray-400">{timeAgo(scan.scanned_at)}</p>
                    {scan.location_quality && scan.location_quality !== 'unknown' && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full ${gpsQualityClass(scan.location_quality)}`}
                      >
                        {scan.location_quality} GPS
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div>
        <h3 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3 sm:mb-4">
          {theme.actionsHeading}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {quickActions.map((a) => (
            <ActionTile
              key={a.route}
              icon={a.icon}
              title={a.title}
              description={a.description}
              href={safeRoute(a.route)}
              color={a.color}
            />
          ))}
        </div>
      </div>
    </div>
  );
};