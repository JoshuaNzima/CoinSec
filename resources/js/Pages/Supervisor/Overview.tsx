import React, { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard, toStatCardColor } from '@/Components/ui/StatCard';
import { ActionTile } from '@/Components/ui/ActionTile';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { safeRoute } from '@/utils/route';
import type { OverviewPageProps } from '@/types/supervisor';

/**
 * `OverviewPageProps` (and the `SupervisorGuardStat` it is built from) lives in
 * `@/types/supervisor` alongside every other page shape this module renders, so
 * the payload is declared once and the card palette guard is shared rather than
 * copied per page (`Components/ui/StatCard`).
 */
type Props = OverviewPageProps;

/** `present / (present + absent)` as a whole percentage, never NaN. */
function presentShare(present: number, absent: number): number {
  const total = present + absent;

  return total > 0 ? Math.round((present / total) * 100) : 0;
}

/**
 * Supervisor overview (Supervisor Improvement Plan, Phase 5.3).
 *
 * Moved onto the shared shell and the `Components/ui/` kit: the bespoke
 * gradient hero and the local `StatCard` / `AttendanceCard` copies are gone,
 * and the icon names arrive from the controller rather than being mapped from
 * emoji here.
 */
export default function Overview({
  stats = {},
  attendanceToday = { present: 0, on_duty: 0, completed: 0, absent: 0 },
  attendanceTrend = [],
  shiftStats = [],
  activeGuards = 0,
  currentDate = new Date().toLocaleDateString(),
}: Props) {
  const [time, setTime] = useState<string>(
    new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setTime(new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }));
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const statEntries = Object.values(stats);

  return (
    <AuthenticatedLayout header="Overview">
      <Head title="Overview" />

      <PageContainer>
        <PageHeader
          title="Supervisor Overview"
          description={`${currentDate} - ${time}`}
          actions={
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href={safeRoute('supervisor.attendance')}>
                <button
                  type="button"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <IconMapper name="Clipboard" size={16} />
                  Attendance
                </button>
              </Link>
              <Link href={safeRoute('supervisor.guards')}>
                <button
                  type="button"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <IconMapper name="Users" size={16} />
                  Guards ({activeGuards})
                </button>
              </Link>
            </div>
          }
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

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="Activity" size={20} className="text-coin-500" />
                  Today's Attendance
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StatGrid>
                  <StatCard
                    icon={<IconMapper name="CheckCircle" size={20} />}
                    title="Present"
                    value={attendanceToday.present}
                    subtitle="Checked in today"
                    color="green"
                  />
                  <StatCard
                    icon={<IconMapper name="Clock" size={20} />}
                    title="On Duty"
                    value={attendanceToday.on_duty}
                    subtitle="Not checked out"
                    color="blue"
                  />
                  <StatCard
                    icon={<IconMapper name="CheckSquare" size={20} />}
                    title="Completed"
                    value={attendanceToday.completed}
                    subtitle="Full shift worked"
                    color="indigo"
                  />
                  <StatCard
                    icon={<IconMapper name="XCircle" size={20} />}
                    title="Absent"
                    value={attendanceToday.absent}
                    subtitle="No show today"
                    color="red"
                  />
                </StatGrid>
              </CardContent>
            </Card>

            {attendanceTrend.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconMapper name="TrendingUp" size={20} className="text-coin-500" />
                    7-Day Attendance Trend
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 overflow-x-auto">
                    {attendanceTrend.map((day) => (
                      <div key={day.date} className="flex items-center gap-3">
                        <span className="w-16 shrink-0 text-sm text-gray-600 dark:text-gray-400">{day.date}</span>
                        <div className="flex h-6 flex-1 gap-1 overflow-hidden rounded bg-gray-100 dark:bg-gray-800">
                          <div
                            className="bg-green-500"
                            style={{ width: `${presentShare(day.present, day.absent)}%` }}
                            title={`Present: ${day.present}`}
                          />
                          <div
                            className="bg-red-400"
                            style={{ width: `${100 - presentShare(day.present, day.absent)}%` }}
                            title={`Absent: ${day.absent}`}
                          />
                        </div>
                        <span className="w-20 shrink-0 text-right text-sm font-medium text-gray-900 dark:text-gray-100">
                          {day.present}/{day.present + day.absent}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                      <span className="h-3 w-3 rounded bg-green-500" /> Present
                    </span>
                    <span className="flex items-center gap-1 text-gray-600 dark:text-gray-400">
                      <span className="h-3 w-3 rounded bg-red-400" /> Absent
                    </span>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            {shiftStats.length > 0 ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconMapper name="Clock" size={20} className="text-coin-500" />
                    Today's Shift Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                    {shiftStats.map((shift) => (
                      <div
                        key={shift.type}
                        className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-center dark:border-gray-700 dark:bg-gray-800"
                      >
                        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{shift.count}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{shift.type}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="Zap" size={20} className="text-coin-500" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ActionTile
                  icon={<IconMapper name="Clipboard" size={20} />}
                  title="Take Attendance"
                  description="Check in/out guards"
                  href={safeRoute('supervisor.attendance')}
                  color="bg-coin-600"
                />
                <ActionTile
                  icon={<IconMapper name="Users" size={20} />}
                  title="View All Guards"
                  description="Guard list and details"
                  href={safeRoute('supervisor.guards')}
                  color="bg-emerald-600"
                />
                <ActionTile
                  icon={<IconMapper name="MapPin" size={20} />}
                  title="Site Assignments"
                  description="Manage guard deployments"
                  href={safeRoute('supervisor.assignments.index')}
                  color="bg-indigo-600"
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
