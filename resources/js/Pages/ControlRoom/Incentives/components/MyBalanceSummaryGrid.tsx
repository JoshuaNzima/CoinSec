import { StatCard } from '@/Components/ui/StatCard';
import { StatGrid } from '@/Components/ui/page-container';
import IconMapper from '@/Components/IconMapper';
import type { MyBalanceData, PendingDownRow } from '../incentiveTypes';

// ===================================================================
// My balance summary grid (master Wave 3.1, Control Room)
// ===================================================================
// The four cards at the top of the individual balance page: monthly base, what
// has been deducted, what is left and what is still at risk. They were built on
// `bg-slate-900 border-slate-800` with `text-white` values and no `dark:` pair,
// so in the light theme the numbers were white on white - the page's central
// figure was invisible in half the themes. `StatCard` carries both.
// ===================================================================

interface Props {
  balance: MyBalanceData;
  pendingDowns: {
    count: number;
    potential_deduction: number;
    downs: PendingDownRow[];
  };
}

export default function MyBalanceSummaryGrid({ balance, pendingDowns }: Props) {
  return (
    <StatGrid>
      <StatCard
        icon={<IconMapper name="trending-up" size={20} />}
        title="Base amount"
        value={balance.base_amount}
        subtitle="Monthly starting balance"
        color="green"
        isCurrency
      />
      <StatCard
        icon={<IconMapper name="trending-down" size={20} />}
        title="Total deductions"
        value={balance.total_deductions}
        subtitle={`${balance.deduction_count} issue(s) deducted`}
        color="red"
        isCurrency
      />
      <StatCard
        icon={<IconMapper name="wallet" size={20} />}
        title="Current balance"
        value={balance.current_balance}
        subtitle="Available for disbursement"
        color="cyan"
        isCurrency
      />
      <StatCard
        icon={<IconMapper name="alert-circle" size={20} />}
        title="Pending risk"
        value={pendingDowns.potential_deduction}
        subtitle={`${pendingDowns.count} unresolved issue(s)`}
        color="amber"
        isCurrency
      />
    </StatGrid>
  );
}
