import React from 'react';
import { StatGrid } from '@/Components/ui/page-container';
import { StatCard } from '@/Components/ui/StatCard';
import IconMapper from '@/Components/IconMapper';
import type { FlagStats } from '../flagTypes';

// ===================================================================
// Flags KPI row (master Wave 3.1, Control Room cluster)
// ===================================================================
// The four headline counts. The old page built this row from a `useMemo`
// returning `StatCard` *props* and spread them into the shared card, which hid
// the tiles from an audit that reads JSX. They are ordinary `StatCard` tiles in
// a `StatGrid` now (standard S2), fed by the counts the controller computes
// across the whole table rather than the page in front of you.
// ===================================================================

export default function FlagStatsGrid({ stats }: { stats: FlagStats }) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="Flag" size={24} />}
        title="Total Flags"
        value={stats.total}
        subtitle="All flags on record"
        color="red"
      />
      <StatCard
        icon={<IconMapper name="Clock" size={24} />}
        title="Pending Review"
        value={stats.pending_review}
        subtitle="Awaiting a reviewer"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="Search" size={24} />}
        title="Under Review"
        value={stats.under_review}
        subtitle="Being investigated"
        color="cyan"
      />
      <StatCard
        icon={<IconMapper name="CheckCircle" size={24} />}
        title="Resolved"
        value={stats.resolved}
        subtitle="Closed out"
        color="green"
      />
    </StatGrid>
  );
}
