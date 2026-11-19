import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { ClientStats } from '../clientTypes';

// ===================================================================
// Clients KPI row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The four headline figures. The old page hand-rolled four bare `Card`s whose
// colour classes carried no `dark:` twin and read a `stats` prop the
// controller never sent, so all four always read zero. They are now the shared
// `StatCard` in a `StatGrid` (standard S2), fed by the counts the controller
// actually computes.
// ===================================================================

export default function ClientStatsGrid({ stats }: { stats: ClientStats }) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="Building" size={24} />}
        title="Total Clients"
        value={stats.total}
        subtitle="On the client book"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="CircleCheck" size={24} />}
        title="Active"
        value={stats.active}
        subtitle="Currently contracted"
        color="green"
      />
      <StatCard
        icon={<IconMapper name="CircleSlash" size={24} />}
        title="Inactive"
        value={stats.inactive}
        subtitle="Not currently serving"
        color="slate"
      />
      <StatCard
        icon={<IconMapper name="MapPin" size={24} />}
        title="With Sites"
        value={stats.with_sites}
        subtitle="At least one location"
        color="amber"
      />
    </StatGrid>
  );
}
