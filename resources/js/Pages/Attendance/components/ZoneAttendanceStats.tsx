import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import type { ZoneGuardRow } from '../types';

/** The zone day's counters, derived from the guard rows the controller sends. */
function summariseZoneGuards(guards: ZoneGuardRow[]) {
  const total = guards.length;
  const checkedIn = guards.filter((guard) => !!guard.attendance?.check_in_time).length;
  const checkedOut = guards.filter((guard) => !!guard.attendance?.check_out_time).length;

  const pending = guards.filter(
    (guard) => !guard.attendance?.check_in_time && guard.attendance?.status !== 'absent',
  ).length;

  return { total, checkedIn, checkedOut, pending };
}

/** The zone commander's four counters for today. */
export default function ZoneAttendanceStats({ guards }: { guards: ZoneGuardRow[] }) {
  const stats = summariseZoneGuards(guards);

  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="Users" size={20} />}
        title="Total Guards"
        value={stats.total}
        subtitle="Assigned to this zone"
        color="indigo"
      />
      <StatCard
        icon={<IconMapper name="LogIn" size={20} />}
        title="Checked In"
        value={stats.checkedIn}
        subtitle="On duty now"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="LogOut" size={20} />}
        title="Checked Out"
        value={stats.checkedOut}
        subtitle="Shift completed"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="Clock" size={20} />}
        title="Pending"
        value={stats.pending}
        subtitle="Not checked in"
        color="red"
      />
    </StatGrid>
  );
}
