import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import type { AttendanceStats } from '../types';

/** The supervisor day's four counters, in the order the controller counts them. */
const SUPERVISOR_STATS = [
  { key: 'total', title: 'Total', subtitle: 'In this scope', icon: 'Users', color: 'indigo' },
  { key: 'present', title: 'Present', subtitle: 'Checked in today', icon: 'UserCheck', color: 'green' },
  { key: 'late', title: 'Late', subtitle: 'Arrived late', icon: 'Clock', color: 'amber' },
  { key: 'absent', title: 'Absent', subtitle: 'Did not report', icon: 'UserX', color: 'red' },
] as const;

/** The supervisor day's KPI row. */
export default function SupervisorStatsGrid({ stats }: { stats: AttendanceStats }) {
  return (
    <StatGrid>
      {SUPERVISOR_STATS.map((tile) => (
        <StatCard
          key={tile.key}
          icon={<IconMapper name={tile.icon} size={20} />}
          title={tile.title}
          value={stats[tile.key]}
          subtitle={tile.subtitle}
          color={tile.color}
        />
      ))}
    </StatGrid>
  );
}
