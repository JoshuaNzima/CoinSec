import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { StatCard } from '@/Components/ui/StatCard';
import { StatGrid } from '@/Components/ui/page-container';
import IconMapper from '@/Components/IconMapper';
import type { SupervisorIncentiveStats } from '../incentiveTypes';

// ===================================================================
// Supervisor incentive stats card (master Wave 3.1, Control Room)
// ===================================================================
// The second KPI row on the dashboard. Labelled "Legacy" by the old page, which
// is what the controller calls it too - `SupervisorIncentiveRecord` predates the
// balance system in `SupervisorIncentiveBalance` - so the wording is kept.
// ===================================================================

interface Props {
  stats: SupervisorIncentiveStats;
}

export default function SupervisorIncentiveStatsCard({ stats }: Props) {
  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <IconMapper name="users" size={20} className="text-purple-500" />
          Supervisor incentives (legacy records)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <StatGrid>
          <StatCard
            icon={<IconMapper name="users" size={20} />}
            title="Active profiles"
            value={stats.total_profiles}
            subtitle="Supervisors on a monthly base"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="clock" size={20} />}
            title="Pending"
            value={stats.pending_calculations}
            subtitle="Calculated, not approved"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="check-circle" size={20} />}
            title="Ready for payment"
            value={stats.approved_pending_payment}
            subtitle="Approved, not yet paid"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="wallet" size={20} />}
            title="Pending amount"
            value={stats.pending_amount_total}
            subtitle="Pending plus approved"
            color="purple"
            isCurrency
          />
        </StatGrid>
      </CardContent>
    </Card>
  );
}
