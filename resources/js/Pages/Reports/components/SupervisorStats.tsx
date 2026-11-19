import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import type { StatCardColor } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { MiniStat } from '@/Components/ui/MiniStat';
import type { AbsenceLeader, AttendanceSummary } from '@/types/reports';

/** The statuses the supervisor range summary buckets, in bar order. */
const SUMMARY_BUCKETS = [
  { key: 'present', label: 'Present', bar: 'bg-green-500', value: 'text-green-700 dark:text-green-300' },
  { key: 'late', label: 'Late', bar: 'bg-yellow-500', value: 'text-yellow-700 dark:text-yellow-300' },
  { key: 'absent', label: 'Absent', bar: 'bg-red-500', value: 'text-red-700 dark:text-red-300' },
] as const;

/** `80` and up is green, `60` and up amber, below that red. */
function rateColor(rate: number): StatCardColor {
  if (rate >= 80) return 'green';
  if (rate >= 60) return 'amber';
  return 'red';
}

/**
 * The supervisor range dashboard's summaries: the KPI row, the attendance
 * breakdown bar with its three figures, and the top-absences list.
 *
 * `attendanceRate` is derived by the page from the same summary these tiles
 * read, so the rate and the buckets can never disagree.
 */
export default function SupervisorStats({
  totalGuards,
  sitesCount,
  todayAttendanceCount,
  attendanceRate,
  summary,
  absenceLeaders,
}: {
  totalGuards: number;
  sitesCount: number;
  todayAttendanceCount: number;
  attendanceRate: number;
  summary: AttendanceSummary;
  absenceLeaders: AbsenceLeader[];
}) {
  const bucketTotals = SUMMARY_BUCKETS.map((bucket) => ({
    ...bucket,
    total: Number(summary[bucket.key] ?? 0),
  }));
  const summaryTotal = bucketTotals.reduce((total, bucket) => total + bucket.total, 0);

  return (
    <>
      <StatGrid>
        <StatCard
          icon={<IconMapper name="Users" size={20} />}
          title="Total Guards"
          value={totalGuards}
          subtitle="In your scope"
          color="blue"
        />
        <StatCard
          icon={<IconMapper name="MapPin" size={20} />}
          title="Active Sites"
          value={sitesCount}
          subtitle="With your guards"
          color="green"
        />
        <StatCard
          icon={<IconMapper name="ClipboardCheck" size={20} />}
          title="Checked In Today"
          value={todayAttendanceCount}
          subtitle="Since midnight"
          color="cyan"
        />
        <StatCard
          icon={<IconMapper name="TrendingUp" size={20} />}
          title="Range Rate"
          value={attendanceRate}
          subtitle="Present and late"
          color={rateColor(attendanceRate)}
          isPercentage
        />
      </StatGrid>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="PieChart" size={20} className="text-coin-500" />
              Attendance Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summaryTotal === 0 ? (
              <EmptyState
                title="No attendance in this range"
                description="Records appear here once your guards are checked in for a date inside the range."
                icon={<IconMapper name="ClipboardX" size={28} />}
              />
            ) : (
              <div className="space-y-4">
                <div className="flex h-4 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                  {bucketTotals.map((bucket) =>
                    bucket.total > 0 ? (
                      <div
                        key={bucket.key}
                        className={`h-full ${bucket.bar}`}
                        style={{ width: `${(bucket.total / summaryTotal) * 100}%` }}
                        title={`${bucket.label}: ${bucket.total}`}
                      />
                    ) : null,
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {bucketTotals.map((bucket) => (
                    <MiniStat key={bucket.key} label={bucket.label} value={bucket.total} color={bucket.value} />
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="AlertTriangle" size={20} className="text-coin-500" />
              Top Absences
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {absenceLeaders.length === 0 ? (
              <EmptyState
                title="No absences in this range"
                description="Guards with the most absences in the selected dates appear here."
                icon={<IconMapper name="CheckCircle" size={28} />}
              />
            ) : (
              absenceLeaders.map((guard, index) => (
                <div
                  key={guard.id}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-950"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-coin-100 text-xs font-bold text-coin-800 dark:bg-coin-900/30 dark:text-coin-200">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-medium text-gray-900 dark:text-gray-100">{guard.name}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">{guard.employee_id}</p>
                    </div>
                  </div>
                  <div className="ml-3 shrink-0 text-right">
                    <p className="text-lg font-bold text-red-600 dark:text-red-400">{guard.absent_count}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">absences</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
