import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import SiteCoverageMap from '@/Components/ControlRoom/SiteCoverageMap';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard, toStatCardColor } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { attendanceRateVariant, coverageLabel, coverageVariant } from '@/lib/statusBadges';
import type { AnalyticsPageProps, GuardPerformanceMetric, SiteCoverage } from '@/types/supervisor';

/**
 * Supervisor analytics (Supervisor Improvement Plan, Phase 5.3).
 *
 * Moved onto the shared shell and the `Components/ui/` kit: the bespoke header
 * card and the local stat tiles are gone, the emoji -> icon-name map is gone
 * (the controller sends lucide names, see `SupervisorController::buildGuardStats()`),
 * and every badge now goes through `lib/statusBadges`.
 *
 * The page owns only the rhythm between its blocks - the shell owns the page
 * background, the width cap and the gutters (`Components/ui/page-container`).
 */
export default function Analytics({
  stats = {},
  guardPerformanceMetrics = [],
  relieversOnDuty = [],
  attendanceTrend = [],
  relieverTrend = [],
  siteCoverageStatus = [],
}: AnalyticsPageProps) {
  const [showMap, setShowMap] = useState(false);

  const statEntries = Object.values(stats);
  const sitesWithCoords = siteCoverageStatus.filter((site) => site.latitude != null && site.longitude != null);
  const coveredCount = siteCoverageStatus.filter((site) => site.status === 'covered').length;

  return (
    <AuthenticatedLayout header="Analytics">
      <Head title="Analytics" />

      <PageContainer>
        <PageHeader
          title="Analytics"
          description="Performance metrics and trends across the guards and sites you manage."
        />

        {statEntries.length > 0 ? (
          <StatGrid columns={3}>
            {statEntries.map((stat) => (
              <StatCard
                key={stat.label}
                icon={<IconMapper name={stat.icon} size={20} />}
                title={stat.label}
                value={stat.count}
                subtitle={stat.description}
                color={toStatCardColor(stat.color)}
              />
            ))}
          </StatGrid>
        ) : null}

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconMapper name="Trophy" size={20} className="text-coin-500" />
                Guard Performance (30 Days)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {guardPerformanceMetrics.length === 0 ? (
                <EmptyState
                  title="No performance data yet"
                  description="Attendance recorded for your guards over the last 30 days appears here."
                  icon={<IconMapper name="TrendingUp" size={28} />}
                />
              ) : (
                <div className="max-h-[400px] space-y-3 overflow-y-auto pr-1">
                  {guardPerformanceMetrics.map((guard: GuardPerformanceMetric) => (
                    <div
                      key={guard.id}
                      className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-950"
                    >
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-coin-100 text-sm font-bold text-coin-700 dark:bg-coin-900/30 dark:text-coin-200">
                            {guard.name.charAt(0)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                              {guard.name}
                            </p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">{guard.employee_id}</p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant={attendanceRateVariant(guard.attendance_rate)}>{guard.attendance_rate}%</Badge>
                          <IconMapper
                            name={
                              guard.trend === 'up' ? 'TrendingUp' : guard.trend === 'down' ? 'TrendingDown' : 'Minus'
                            }
                            size={16}
                            className={
                              guard.trend === 'up'
                                ? 'text-green-500'
                                : guard.trend === 'down'
                                  ? 'text-red-500'
                                  : 'text-gray-400'
                            }
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center text-xs">
                        <div className="rounded bg-white p-1 dark:bg-gray-800">
                          <p className="font-bold text-green-600 dark:text-green-400">
                            {guard.total_days - guard.absent_count}
                          </p>
                          <p className="text-gray-500 dark:text-gray-400">Present</p>
                        </div>
                        <div className="rounded bg-white p-1 dark:bg-gray-800">
                          <p className="font-bold text-yellow-600 dark:text-yellow-400">{guard.late_count}</p>
                          <p className="text-gray-500 dark:text-gray-400">Late</p>
                        </div>
                        <div className="rounded bg-white p-1 dark:bg-gray-800">
                          <p className="font-bold text-red-600 dark:text-red-400">{guard.absent_count}</p>
                          <p className="text-gray-500 dark:text-gray-400">Absent</p>
                        </div>
                        <div className="rounded bg-white p-1 dark:bg-gray-800">
                          <p className="font-bold text-gray-700 dark:text-gray-300">{guard.avg_hours}h</p>
                          <p className="text-gray-500 dark:text-gray-400">Avg</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="RefreshCw" size={20} className="text-coin-500" />
                  Relievers On Duty
                  {relieversOnDuty.length > 0 ? <Badge variant="secondary">{relieversOnDuty.length}</Badge> : null}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {relieversOnDuty.length === 0 ? (
                  <EmptyState
                    title="No relievers on duty"
                    description="Relievers who are checked in and not yet checked out appear here."
                    icon={<IconMapper name="RefreshCw" size={28} />}
                    size="sm"
                  />
                ) : (
                  <div className="max-h-[240px] overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Reliever</TableHead>
                          <TableHead>Site</TableHead>
                          <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {relieversOnDuty.map((reliever) => (
                          <TableRow key={reliever.id}>
                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                              {reliever.name}
                            </TableCell>
                            <TableCell className="text-gray-600 dark:text-gray-300">{reliever.site_name}</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={reliever.on_duty ? 'success' : 'secondary'}>
                                {reliever.on_duty ? 'On duty' : 'Off duty'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="TrendingUp" size={20} className="text-coin-500" />
                  7-Day Attendance Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                {attendanceTrend.length === 0 ? (
                  <EmptyState
                    title="No attendance recorded"
                    description="The last seven days have no attendance rows for your guards."
                    icon={<IconMapper name="TrendingUp" size={28} />}
                    size="sm"
                  />
                ) : (
                  <>
                    <div className="space-y-2">
                      {attendanceTrend.map((day) => {
                        const total = day.present + day.absent || 1;
                        const presentPct = (day.present / total) * 100;
                        const absentPct = (day.absent / total) * 100;

                        return (
                          <div key={day.date} className="flex items-center gap-3">
                            <span className="w-12 shrink-0 text-xs text-gray-500 dark:text-gray-400">{day.date}</span>
                            <div className="flex h-6 flex-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                              <div
                                className="h-full bg-green-500"
                                style={{ width: `${presentPct}%` }}
                                title={`Present: ${day.present}`}
                              />
                              <div
                                className="h-full bg-red-400"
                                style={{ width: `${absentPct}%` }}
                                title={`Absent: ${day.absent}`}
                              />
                            </div>
                            <span className="w-16 shrink-0 text-right text-xs text-gray-700 dark:text-gray-300">
                              {day.present}/{total}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-4 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                      <span className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded bg-green-500" /> Present
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-3 w-3 rounded bg-red-400" /> Absent
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {relieverTrend.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconMapper name="Users" size={20} className="text-coin-500" />
                    Reliever Availability
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {relieverTrend.map((day) => (
                      <div key={day.date} className="flex items-center gap-3">
                        <span className="w-12 shrink-0 text-xs text-gray-500 dark:text-gray-400">{day.date}</span>
                        <div className="h-4 flex-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                          <div
                            className="h-full bg-blue-500"
                            style={{ width: `${Math.min((day.available / 10) * 100, 100)}%` }}
                          />
                        </div>
                        <span className="w-8 shrink-0 text-right text-xs text-blue-600 dark:text-blue-400">
                          {day.available}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <CardTitle className="flex flex-wrap items-center gap-2">
                <IconMapper name="MapPin" size={20} className="text-coin-500" />
                Site Coverage Status
                <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                  ({coveredCount}/{siteCoverageStatus.length} covered)
                </span>
              </CardTitle>
              {sitesWithCoords.length > 0 ? (
                <Button variant="outline" size="sm" onClick={() => setShowMap((previous) => !previous)}>
                  <IconMapper name={showMap ? 'List' : 'Map'} size={16} className="mr-1.5" />
                  {showMap ? 'List View' : 'Map View'}
                </Button>
              ) : null}
            </div>
          </CardHeader>
          <CardContent>
            {showMap && sitesWithCoords.length > 0 ? (
              <SiteCoverageMap sites={siteCoverageStatus} />
            ) : siteCoverageStatus.length === 0 ? (
              <EmptyState
                title="No site coverage data"
                description="Sites appear here once they are within your managed scope."
                icon={<IconMapper name="MapPin" size={28} />}
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {siteCoverageStatus.map((site: SiteCoverage) => (
                  <div
                    key={site.site_id}
                    className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-950"
                  >
                    <div className="mb-3 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-gray-900 dark:text-gray-100">{site.site_name}</p>
                        <p className="truncate text-xs text-gray-500 dark:text-gray-400">{site.client_name}</p>
                      </div>
                      <Badge variant={coverageVariant(site.status)}>{coverageLabel(site.status)}</Badge>
                    </div>

                    <div className="mb-3">
                      <div className="mb-1 flex justify-between text-xs text-gray-600 dark:text-gray-400">
                        <span>
                          {site.checked_in_guards} / {site.required_guards} guards
                        </span>
                        <span>{site.coverage_percentage}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                        <div
                          className={`h-full transition-all ${
                            site.coverage_percentage >= 100
                              ? 'bg-green-500'
                              : site.coverage_percentage >= 50
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.min(site.coverage_percentage, 100)}%` }}
                        />
                      </div>
                    </div>

                    {site.guards_on_site.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {site.guards_on_site.map((guard) => (
                          <Badge key={guard.id} variant="success">
                            <span className="mr-1 h-1.5 w-1.5 rounded-full bg-green-500" />
                            {guard.name}
                          </Badge>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
