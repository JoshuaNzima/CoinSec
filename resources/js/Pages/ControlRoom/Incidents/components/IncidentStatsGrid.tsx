import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { IncidentStats } from '../incidentTypes';

// ===================================================================
// Incidents KPI row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The four headline counts. The old page built a hero banner with four
// hand-rolled `bg-white/10` tiles and computed each figure from
// `incidents.data.filter(...)` - the twenty rows on screen - so "Open: 3" meant
// three open incidents on this page rather than three in the log, and the tiles
// silently changed as the operator paged. The figures now come from the
// controller, computed once over the filtered query (standard S8), and they are
// ordinary `StatCard` tiles in a `StatGrid` (standard S2).
// ===================================================================

export default function IncidentStatsGrid({ stats }: { stats: IncidentStats }) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="AlertCircle" size={24} />}
        title="Open"
        value={stats.open}
        subtitle="Reported, not yet started"
        color="red"
      />
      <StatCard
        icon={<IconMapper name="Clock" size={24} />}
        title="In Progress"
        value={stats.in_progress}
        subtitle="Assigned and being worked"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="CheckCircle" size={24} />}
        title="Resolved"
        value={stats.resolved}
        subtitle="Closed out"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="AlertTriangle" size={24} />}
        title="High Priority"
        value={stats.high_priority}
        subtitle="High or critical severity"
        color="rose"
      />
    </StatGrid>
  );
}
