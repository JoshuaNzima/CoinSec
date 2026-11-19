import { StatCard } from '@/Components/ui/StatCard';
import { StatGrid } from '@/Components/ui/page-container';
import IconMapper from '@/Components/IconMapper';
import type { SupervisorPeriodStats } from '../incentiveTypes';

// ===================================================================
// Supervisor period stats grid (master Wave 3.1, Control Room)
// ===================================================================
// The four tiles above the records table, scoped to whichever month the filters
// name. `StatCard`s, so the KPI row matches the rest of the surface (S2).
// ===================================================================

interface Props {
  stats: SupervisorPeriodStats;
}

export default function SupervisorStatsGrid({ stats }: Props) {
  return (
    <StatGrid className="mb-6">
      <StatCard
        icon={<IconMapper name="clock" size={20} />}
        title="Pending"
        value={stats.total_pending}
        subtitle="Calculated, not approved"
        color="amber"
      />
      <StatCard
        icon={<IconMapper name="thumbs-up" size={20} />}
        title="Approved"
        value={stats.total_approved}
        subtitle="Approved, not yet paid"
        color="blue"
      />
      <StatCard
        icon={<IconMapper name="check-circle" size={20} />}
        title="Paid"
        value={stats.total_paid}
        subtitle="Disbursed this period"
        color="emerald"
      />
      <StatCard
        icon={<IconMapper name="wallet" size={20} />}
        title="Pending amount"
        value={stats.pending_amount}
        subtitle="Pending plus approved"
        color="purple"
        isCurrency
      />
    </StatGrid>
  );
}
