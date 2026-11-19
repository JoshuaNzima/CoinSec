import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import StatusBadge from '@/Components/Guards/StatusBadge';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { safeRoute } from '@/utils/route';
import type { GuardAttendanceRecord, GuardShowPageProps } from '@/types/supervisor';

/** The window `SupervisorController::showGuard()` aggregates over. */
const ATTENDANCE_WINDOW_DAYS = 30;

interface AttendanceSummary {
  present: number;
  late: number;
  absent: number;
  rate: number;
}

/**
 * Present / late / absent counts plus the attendance rate for the window.
 *
 * Late counts as attended, the same way `SupervisorController::analytics()` and
 * the analytics page's `attendanceRateVariant` banding count it - so the number
 * on this page and the number on the analytics page agree.
 */
function summariseAttendance(records: GuardAttendanceRecord[]): AttendanceSummary {
  const present = records.filter((record) => record.status === 'present').length;
  const late = records.filter((record) => record.status === 'late').length;
  const absent = records.filter((record) => record.status === 'absent').length;

  return {
    present,
    late,
    absent,
    rate: records.length > 0 ? Math.round(((present + late) / records.length) * 100) : 0,
  };
}

interface DetailRowProps {
  label: string;
  value: string | null;
}

/** One label/value pair in a details card, aligned the same way everywhere. */
function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <span className="text-sm text-gray-500 dark:text-gray-400">{label}</span>
      <span className="text-right text-sm font-medium text-gray-900 dark:text-gray-100">{value || 'N/A'}</span>
    </div>
  );
}

/**
 * Guard detail (Supervisor Improvement Plan, Phase 5.3).
 *
 * Moved onto the shared shell and the `Components/ui/` kit: the page no longer
 * sets its own background, width cap or gutters (the shell owns them), the
 * three local `get*Badge()` copies are replaced by the shared
 * `Components/Guards/StatusBadge`, the raw `<table>` is `Components/ui/table`,
 * the raw `route()` call is `safeRoute()`, and the props come from
 * `@/types/supervisor` instead of being re-declared on the page.
 */
export default function GuardShow({ guard, recentAttendance = [] }: GuardShowPageProps) {
  const summary = summariseAttendance(recentAttendance);

  return (
    <AuthenticatedLayout header={`${guard.name} - Details`}>
      <Head title={`${guard.name} - Guard Details`} />

      <PageContainer>
        <PageHeader
          title={guard.name}
          description={`${guard.employee_id} - Guard details and the last ${ATTENDANCE_WINDOW_DAYS} days of attendance.`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={guard.status} type="guard" />
              <StatusBadge status={guard.guard_type} type="guard_type" variant="outlined" />
              <Button asChild variant="outline" size="sm">
                <Link href={safeRoute('supervisor.guards')}>
                  <IconMapper name="ArrowLeft" size={16} className="mr-1.5" />
                  Back to Guards
                </Link>
              </Button>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-3">
          <div className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="User" size={20} className="text-coin-500" />
                  Basic Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <DetailRow label="Phone" value={guard.phone} />
                <DetailRow label="Email" value={guard.email} />
                <DetailRow label="Hire Date" value={guard.hire_date} />
                <DetailRow label="Grade" value={guard.grade} />
                <DetailRow label="Zone" value={guard.zone} />
                <DetailRow label="Supervisor" value={guard.supervisor} />
              </CardContent>
            </Card>

            {guard.current_assignment ? (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IconMapper name="MapPin" size={20} className="text-coin-500" />
                    Current Assignment
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <DetailRow label="Client" value={guard.current_assignment.client_name} />
                  <DetailRow label="Site" value={guard.current_assignment.site_name} />
                  <DetailRow label="Assigned Since" value={guard.current_assignment.start_date} />
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="ChartColumn" size={20} className="text-coin-500" />
                  {ATTENDANCE_WINDOW_DAYS}-Day Attendance Summary
                </CardTitle>
              </CardHeader>
              <CardContent>
                <StatGrid>
                  <StatCard
                    icon={<IconMapper name="CheckCircle" size={20} />}
                    title="Present"
                    value={summary.present}
                    subtitle="Full days worked"
                    color="green"
                  />
                  <StatCard
                    icon={<IconMapper name="Clock" size={20} />}
                    title="Late"
                    value={summary.late}
                    subtitle="Arrived late"
                    color="amber"
                  />
                  <StatCard
                    icon={<IconMapper name="XCircle" size={20} />}
                    title="Absent"
                    value={summary.absent}
                    subtitle="No show"
                    color="red"
                  />
                  <StatCard
                    icon={<IconMapper name="Activity" size={20} />}
                    title="Attendance Rate"
                    value={summary.rate}
                    subtitle="Present plus late"
                    color="indigo"
                    isPercentage
                  />
                </StatGrid>
              </CardContent>
            </Card>
          </div>

          <div className="xl:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <IconMapper name="ClipboardList" size={20} className="text-coin-500" />
                  Recent Attendance
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    (last {ATTENDANCE_WINDOW_DAYS} days)
                  </span>
                </CardTitle>
              </CardHeader>

              {recentAttendance.length === 0 ? (
                <CardContent>
                  <EmptyState
                    title="No attendance records"
                    description={`Nothing has been recorded for this guard in the last ${ATTENDANCE_WINDOW_DAYS} days.`}
                    icon={<IconMapper name="ClipboardList" size={28} />}
                  />
                </CardContent>
              ) : (
                <>
                  {/* Mobile cards */}
                  <div className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
                    {recentAttendance.map((record) => (
                      <div key={record.id} className="p-4">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <span className="font-medium text-gray-900 dark:text-gray-100">{record.date}</span>
                          <StatusBadge status={record.status} type="attendance" />
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">In: </span>
                            <span className="text-gray-900 dark:text-gray-100">{record.check_in_time || '-'}</span>
                          </div>
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Out: </span>
                            <span className="text-gray-900 dark:text-gray-100">{record.check_out_time || '-'}</span>
                          </div>
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Hours: </span>
                            <span className="text-gray-900 dark:text-gray-100">{record.hours_worked ?? '-'}</span>
                          </div>
                          <div>
                            <span className="text-gray-500 dark:text-gray-400">Site: </span>
                            <span className="text-gray-900 dark:text-gray-100">{record.site_name || '-'}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop table */}
                  <div className="hidden lg:block">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Check In</TableHead>
                          <TableHead>Check Out</TableHead>
                          <TableHead>Hours</TableHead>
                          <TableHead>Site</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentAttendance.map((record) => (
                          <TableRow key={record.id}>
                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                              {record.date}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={record.status} type="attendance" />
                            </TableCell>
                            <TableCell className="text-gray-700 dark:text-gray-300">
                              {record.check_in_time || '-'}
                            </TableCell>
                            <TableCell className="text-gray-700 dark:text-gray-300">
                              {record.check_out_time || '-'}
                            </TableCell>
                            <TableCell className="text-gray-700 dark:text-gray-300">
                              {record.hours_worked ?? '-'}
                            </TableCell>
                            <TableCell className="text-gray-500 dark:text-gray-400">
                              {record.site_name || '-'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </>
              )}
            </Card>
          </div>
        </div>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
