import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { DispatchStats } from '../dispatchTypes';

// ===================================================================
// Dispatches KPI row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page carried no KPI row at all, so an operator could not tell at a glance
// how much of the fleet was out. These four tiles are fed by `dispatchStats()`,
// which counts the rows the controller already sent - no second query, no second
// definition of a figure (standard S2, standard S8).
// ===================================================================

export default function DispatchStatsGrid({ stats }: { stats: DispatchStats }) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="Truck" size={24} />}
        title="Open Dispatches"
        value={stats.open}
        subtitle="Vehicles currently out"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="CheckCircle" size={24} />}
        title="Returned"
        value={stats.returned}
        subtitle="Closed out in recent history"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="Activity" size={24} />}
        title="Recent Activity"
        value={stats.tracked}
        subtitle="Dispatches in the recent log"
        color="cyan"
      />
      <StatCard
        icon={<IconMapper name="Car" size={24} />}
        title="Active Fleet"
        value={stats.fleet}
        subtitle="Vehicles available to dispatch"
        color="blue"
      />
    </StatGrid>
  );
}
