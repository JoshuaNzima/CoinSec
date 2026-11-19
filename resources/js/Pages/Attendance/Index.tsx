import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { attendanceModeCopy, attendanceModeFeatures, resolveAttendanceMode } from './attendanceMeta';
import SupervisorAttendanceSection from './components/SupervisorAttendanceSection';
import SupervisorScanButton from './components/SupervisorScanButton';
import ControlRoomAttendanceSection from './components/ControlRoomAttendanceSection';
import ControlRoomPolicyDialog from './components/ControlRoomPolicyDialog';
import ZoneAttendanceSection from './components/ZoneAttendanceSection';
import type { AttendancePageProps, AttendancePaginator, AttendanceStats } from './types';
import type { PageProps } from '@/types';

type Props = PageProps & AttendancePageProps;

/** A paginator to render before the controller has sent one. */
function emptyPaginator(): AttendancePaginator {
  return {
    data: [],
    links: [],
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 0,
    from: null,
    to: null,
  };
}

/** The supervisor day's counters, for a payload that arrived without them. */
const EMPTY_STATS: AttendanceStats = { total: 0, present: 0, late: 0, absent: 0 };

/**
 * The unified Attendance page.
 *
 * Three controllers render this in three `mode`s (see `attendanceMeta.ts` for
 * the matrix): the supervisor day, the control room's previous-week history and
 * the zone commander's guard list. The page resolves the mode once and composes
 * the surface that mode switches on - it holds no per-mode branch of its own,
 * and each surface owns its own state.
 */
export default function AttendanceIndex() {
  const props = usePage<Props>().props;

  const mode = resolveAttendanceMode(props.mode);
  const features = attendanceModeFeatures(mode);
  const copy = attendanceModeCopy(mode, { lastWeekRangeDisplay: props.lastWeekRange?.display });

  const actions = features.supervisor ? (
    <SupervisorScanButton activeScan={props.activeScan ?? null} />
  ) : features.controlRoom ? (
    <ControlRoomPolicyDialog isTuesday={Boolean(props.isTuesday)} lastWeekRange={props.lastWeekRange} />
  ) : undefined;

  return (
    <AuthenticatedLayout header={copy.shellTitle}>
      <Head title={copy.title} />

      <PageContainer>
        <PageHeader title={copy.title} description={copy.description} actions={actions} />

        {features.supervisor && (
          <SupervisorAttendanceSection
            attendance={props.attendance ?? emptyPaginator()}
            stats={props.stats ?? EMPTY_STATS}
            filters={props.filters ?? {}}
          />
        )}

        {features.controlRoom && (
          <ControlRoomAttendanceSection
            attendance={props.attendance ?? emptyPaginator()}
            filters={props.filters ?? {}}
            sites={props.sites ?? []}
            canEdit={Boolean(props.canEdit)}
            isTuesday={Boolean(props.isTuesday)}
            isSuperAdmin={Boolean(props.isSuperAdmin)}
            lastWeekRange={props.lastWeekRange}
          />
        )}

        {features.zoneCommander && <ZoneAttendanceSection guards={props.guards ?? []} sites={props.sites ?? []} />}
      </PageContainer>
    </AuthenticatedLayout>
  );
}
