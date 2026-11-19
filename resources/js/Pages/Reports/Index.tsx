import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { reportModeCopy, reportModeFeatures, resolveReportsMode } from './reportsMeta';
import SupervisorDashboard from './components/SupervisorDashboard';
import ZoneQuickStats from './components/ZoneQuickStats';
import OperationsTables from './components/OperationsTables';
import ReportGenerator from './components/ReportGenerator';
import type {
  OperationsAttendanceRecord,
  OperationsDownRecord,
  OperationsIncidentRecord,
  Paginated,
  ReportsPageProps,
  SupervisorAttendanceRecord,
} from '@/types/reports';
import type { PageProps } from '@/types';

type Props = PageProps & ReportsPageProps;

/**
 * A paginator to render before the controller has sent one, so a surface never
 * has to null-check the payload it was handed.
 */
function emptyPaginator<Row>(): Paginated<Row> {
  return {
    data: [],
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
    from: null,
    to: null,
  };
}

/** The operations day's counters, for a mode whose controller sent none. */
const EMPTY_ATTENDANCE_STATS = { total: 0, checked_in: 0, checked_out: 0, absent: 0 };

/**
 * The unified Reports page.
 *
 * Six controllers render this in six `mode`s (see `reportsMeta.ts` for the
 * matrix): the supervisor range dashboard, the zone commander quick stats, the
 * operations day view, and the shared custom report generator. The page
 * resolves the mode once and composes the surfaces that mode switches on - it
 * holds no per-mode feature tests of its own.
 */
export default function ReportsIndex() {
  const props = usePage<Props>().props;

  const mode = resolveReportsMode(props.mode);
  const features = reportModeFeatures(mode);
  const copy = reportModeCopy(mode);

  return (
    <AuthenticatedLayout>
      <Head title={copy.title} />

      <PageContainer>
        <PageHeader title={copy.title} description={copy.description} />

        {features.supervisorDashboard && (
          <SupervisorDashboard
            attendanceSummary={props.attendanceSummary ?? {}}
            absenceLeaders={props.absenceLeaders ?? []}
            attendanceRecords={props.attendanceRecords ?? emptyPaginator<SupervisorAttendanceRecord>()}
            sitesCount={Number(props.sitesCount ?? 0)}
            todayAttendanceCount={Number(props.todayAttendanceCount ?? 0)}
            totalGuards={Number(props.totalGuards ?? 0)}
            dateRange={props.dateRange ?? { from: '', to: '' }}
          />
        )}

        {features.zoneQuickStats && (
          <ZoneQuickStats
            attendanceSummary={props.attendanceSummary ?? {}}
            patrolsThisWeek={Number(props.patrolsThisWeek ?? 0)}
            downsOpen={Number(props.downsOpen ?? 0)}
          />
        )}

        {features.operationsTables && (
          <OperationsTables
            date={props.operationsDate ?? ''}
            stats={props.operationsStats ?? EMPTY_ATTENDANCE_STATS}
            attendance={props.operationsAttendance ?? emptyPaginator<OperationsAttendanceRecord>()}
            incidents={props.operationsIncidents ?? emptyPaginator<OperationsIncidentRecord>()}
            downs={props.operationsDowns ?? emptyPaginator<OperationsDownRecord>()}
          />
        )}

        {features.reportGenerator && (
          <ReportGenerator
            reportTypes={props.reportTypes ?? []}
            guards={props.guards ?? []}
            sites={props.sites ?? []}
          />
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
