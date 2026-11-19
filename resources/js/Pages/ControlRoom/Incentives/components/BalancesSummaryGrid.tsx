import { StatCard } from '@/Components/ui/StatCard';
import { StatGrid } from '@/Components/ui/page-container';
import IconMapper from '@/Components/IconMapper';
import type { SupervisorBalanceSummary } from '../incentiveTypes';

// ===================================================================
// Balances summary grid (master Wave 3.1, Control Room)
// ===================================================================
// The four figures above the all-supervisors table. They used to be
// hand-built cards on `bg-slate-900 border-slate-800` with `text-white`
// headings and no `dark:` pair at all - colours hardcoded to the dark theme,
// so in the light theme the page rendered white text on a near-white surface.
// `StatCard` carries both themes, so both work (contract 1.4.3, 8.13).
// ===================================================================

interface Props {
  summary: SupervisorBalanceSummary;
}

export default function BalancesSummaryGrid({ summary }: Props) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="users" size={20} />}
        title="Total supervisors"
        value={summary.supervisor_count}
        subtitle="With a balance this period"
        color="slate"
      />
      <StatCard
        icon={<IconMapper name="wallet" size={20} />}
        title="Total base amount"
        value={summary.total_base}
        subtitle="Monthly base, summed"
        color="green"
        isCurrency
      />
      <StatCard
        icon={<IconMapper name="trending-down" size={20} />}
        title="Total deductions"
        value={summary.total_deductions}
        subtitle="Taken for unresolved issues"
        color="red"
        isCurrency
      />
      <StatCard
        icon={<IconMapper name="banknote" size={20} />}
        title="Pending disbursement"
        value={summary.total_pending_disbursement}
        subtitle="Still to pay out"
        color="cyan"
        isCurrency
      />
    </StatGrid>
  );
}
