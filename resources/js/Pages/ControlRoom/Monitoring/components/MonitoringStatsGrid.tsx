import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { MonitoringMetrics, MonitoringSla } from '../monitoringTypes';

/** Render a possibly-null SLA figure, or the `--` placeholder. */
function slaValue(value: number | null | undefined, suffix = ''): string {
  return value === null || value === undefined ? '--' : `${value}${suffix}`;
}

/**
 * The board's headline figures: six operational counters and three SLA
 * response figures.
 *
 * Every tile is the shared `StatCard` in a `StatGrid` (standard S2) - the page
 * used to hand-roll nine near-identical cards with emoji glyphs in a custom
 * grid, which is why none of them had a `dark:` twin on the icon and why the
 * two SLA figures were three lines of drift away from the operational set.
 */
export default function MonitoringStatsGrid({
  metrics,
  sla,
}: {
  metrics: MonitoringMetrics;
  sla: MonitoringSla | null;
}) {
  const systemStatus = metrics.systemStatus
    ? metrics.systemStatus.charAt(0).toUpperCase() + metrics.systemStatus.slice(1)
    : 'Online';

  return (
    <StatGrid columns={6}>
      <StatCard
        icon={<IconMapper name="Building2" size={24} />}
        title="Active Sites"
        value={metrics.activeSites}
        subtitle="Reporting live"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="Users" size={24} />}
        title="Guards On Duty"
        value={metrics.guardsOnDuty}
        subtitle="Checked in today"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="Bell" size={24} />}
        title="Active Alerts"
        value={metrics.activeAlerts}
        subtitle="Unresolved camera alerts"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="Flag" size={24} />}
        title="Active Flags"
        value={metrics.activeFlags}
        subtitle="Open or in progress"
        color="red"
      />
      <StatCard
        icon={<IconMapper name="AlertTriangle" size={24} />}
        title="Active Incidents"
        value={metrics.activeIncidents}
        subtitle="Open or in progress"
        color="rose"
      />
      <StatCard
        icon={<IconMapper name="Activity" size={24} />}
        title="System Status"
        value={systemStatus}
        subtitle="Platform health"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="Timer" size={24} />}
        title="Avg Response (min)"
        value={slaValue(sla?.averageResponseMinutes)}
        subtitle="Incident resolution"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="CircleCheck" size={24} />}
        title="On-time Incidents"
        value={slaValue(sla?.onTimePercent, '%')}
        subtitle={`Resolved: ${sla?.totalResolved ?? 0}`}
        color="emerald"
      />
      <StatCard
        icon={<IconMapper name="Zap" size={24} />}
        title="SLA Breaches"
        value={sla?.breachedCount ?? 0}
        subtitle="Past response target"
        color="rose"
      />
    </StatGrid>
  );
}
