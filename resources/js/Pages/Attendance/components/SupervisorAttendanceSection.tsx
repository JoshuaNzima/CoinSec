import React, { useEffect, useState } from 'react';
import { router } from '@inertiajs/react';
import { toast } from 'react-hot-toast';
import { safeRoute } from '@/utils/route';
import SupervisorStatsGrid from './SupervisorStatsGrid';
import SupervisorAttendanceFilter from './SupervisorAttendanceFilter';
import SupervisorAttendanceTable from './SupervisorAttendanceTable';
import type {
  AttendanceFilters,
  AttendancePaginator,
  AttendanceStats,
  AttendanceUpdatedEvent,
  EchoChannel,
} from '../types';

/** The route the supervisor day reads and filters through. */
const SUPERVISOR_ATTENDANCE_ROUTE = 'supervisor.attendance';

/** The day's counters, for a payload that arrived without them. */
const EMPTY_STATS: AttendanceStats = { total: 0, present: 0, late: 0, absent: 0 };

/** Today, in the `yyyy-mm-dd` a date input and the controller both read. */
function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The `yyyy-mm-dd` of a filter value that may be missing or ISO. */
function toDateInputValue(value: string | null | undefined): string {
  return value ? String(value).slice(0, 10) : '';
}

/**
 * The supervisor day: the four counters, the filter row and the records.
 *
 * The section owns the filter state and the realtime subscription because the
 * two are the same concern here - a guard checking in arrives over Echo and
 * reloads exactly the two props the counters and the table read.
 */
export default function SupervisorAttendanceSection({
  attendance,
  stats,
  filters,
}: {
  attendance: AttendancePaginator;
  stats: AttendanceStats;
  filters: AttendanceFilters;
}) {
  const [date, setDate] = useState(toDateInputValue(filters.date) || todayIsoDate());
  const [status, setStatus] = useState(filters.status ?? '');
  const [search, setSearch] = useState(filters.search ?? '');

  useEffect(() => {
    const echo = window.Echo;
    if (!echo || typeof echo.private !== 'function') return;

    let channel: EchoChannel | null = null;
    try {
      const subscribed: EchoChannel = echo.private('supervisor-attendance');
      channel = subscribed;
      subscribed.listen('AttendanceUpdated', (event: AttendanceUpdatedEvent) => {
        const data = event?.data ?? null;
        const guardName = data?.guard_name ?? data?.guard ?? 'A guard';
        const action = data?.action ?? (data?.check_out_time ? 'checked out' : 'checked in');
        toast.success(`${guardName} just ${action}`);
        router.reload({ only: ['attendance', 'stats'] });
      });
    } catch (error) {
      console.warn('Attendance Echo listener: failed to subscribe', error);
    }

    return () => {
      try {
        channel?.stopListening('.AttendanceUpdated');
      } catch {
        /* The channel is already gone; nothing to detach. */
      }
    };
  }, []);

  const applyFilters = (overrides: Record<string, string | number> = {}) => {
    const query: Record<string, string | number> = { date, status, search, ...overrides };
    router.get(safeRoute(SUPERVISOR_ATTENDANCE_ROUTE), query, { preserveState: true, preserveScroll: true });
  };

  return (
    <>
      <SupervisorStatsGrid stats={stats ?? EMPTY_STATS} />

      <SupervisorAttendanceFilter
        date={date}
        status={status}
        search={search}
        maxDate={todayIsoDate()}
        onDateChange={setDate}
        onStatusChange={setStatus}
        onSearchChange={setSearch}
        onApply={() => applyFilters()}
      />

      <SupervisorAttendanceTable records={attendance} onPageChange={(page) => applyFilters({ page })} />
    </>
  );
}
