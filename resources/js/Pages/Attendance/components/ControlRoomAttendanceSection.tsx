import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { safeRoute } from '@/utils/route';
import ControlRoomPolicyNotice from './ControlRoomPolicyNotice';
import ControlRoomAttendanceFilter from './ControlRoomAttendanceFilter';
import ControlRoomAttendanceTable from './ControlRoomAttendanceTable';
import type { AttendanceFilters, AttendancePaginator, AttendanceSiteOption, LastWeekRange } from '../types';

/** The route the control room history reads and filters through. */
const CONTROL_ROOM_ATTENDANCE_ROUTE = 'control-room.attendance.index';

/**
 * The control room's previous-week attendance history.
 *
 * The section owns the four filter values because applying, resetting and
 * paginating all need the same set: a page change has to carry the active
 * filters with it or it silently drops them.
 */
export default function ControlRoomAttendanceSection({
  attendance,
  filters,
  sites,
  canEdit,
  isTuesday,
  isSuperAdmin,
  lastWeekRange,
}: {
  attendance: AttendancePaginator;
  filters: AttendanceFilters;
  sites: AttendanceSiteOption[];
  canEdit: boolean;
  isTuesday: boolean;
  isSuperAdmin: boolean;
  lastWeekRange?: LastWeekRange;
}) {
  const [search, setSearch] = useState(filters.search ?? '');
  const [status, setStatus] = useState(filters.status ?? '');
  const [siteId, setSiteId] = useState(filters.site_id != null ? String(filters.site_id) : '');
  const [date, setDate] = useState(filters.date ? String(filters.date).slice(0, 10) : '');

  const navigate = (overrides: Record<string, string | number> = {}) => {
    const query: Record<string, string | number> = {
      search,
      status,
      site_id: siteId,
      date,
      ...overrides,
    };
    router.get(safeRoute(CONTROL_ROOM_ATTENDANCE_ROUTE), query, { preserveState: true, preserveScroll: true });
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('');
    setSiteId('');
    setDate('');
    router.get(safeRoute(CONTROL_ROOM_ATTENDANCE_ROUTE), {}, { preserveState: true, preserveScroll: true });
  };

  return (
    <>
      <ControlRoomPolicyNotice
        canEdit={canEdit}
        isTuesday={isTuesday}
        isSuperAdmin={isSuperAdmin}
        lastWeekRange={lastWeekRange}
      />

      <ControlRoomAttendanceFilter
        search={search}
        status={status}
        siteId={siteId}
        date={date}
        sites={sites}
        lastWeekRange={lastWeekRange}
        onSearchChange={setSearch}
        onStatusChange={setStatus}
        onSiteIdChange={setSiteId}
        onDateChange={setDate}
        onApply={() => navigate()}
        onReset={resetFilters}
      />

      <ControlRoomAttendanceTable records={attendance} canEdit={canEdit} onPageChange={(page) => navigate({ page })} />
    </>
  );
}
