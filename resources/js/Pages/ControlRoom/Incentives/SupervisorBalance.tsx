import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui/page-header';
import EmptyState from '@/Components/ui/empty-state';
import MyBalanceSummaryGrid from './components/MyBalanceSummaryGrid';
import PendingDownsCard from './components/PendingDownsCard';
import DeductionHistoryCard from './components/DeductionHistoryCard';
import BalanceHowItWorksCard from './components/BalanceHowItWorksCard';
import type { MyBalancePageProps } from './incentiveTypes';

/**
 * A supervisor's own incentive balance for the current month.
 *
 * The route is `control-room.incentives.my-balance`; the controller renders the
 * page `ControlRoom/Incentives/SupervisorBalance`, which is why this file is
 * named that and not after the route.
 *
 * A shell since this cluster. The page was built on `bg-slate-900`,
 * `border-slate-800` and `text-white` with no `dark:` pair, so every figure -
 * including the balance itself, the one number the page exists to show - was
 * white on white in the light theme. It also had no layout, and it picked each
 * deduction's icon with its own switch over five imported lucide icons without
 * ever printing what the outcome was.
 *
 * It reads the controller's `message` prop when the viewer holds no supervisor
 * record, and otherwise renders the summary, the pending issues and the
 * deduction history. The outcomes and the outcome labels are `resolutionMeta`;
 * the four figures are `MyBalanceSummaryGrid`.
 */
const SupervisorBalance: React.FC<MyBalancePageProps> = ({
  balance,
  recentDeductions = [],
  pendingDowns = { count: 0, potential_deduction: 0, downs: [] },
  message,
  periodLabel,
}) => {
  return (
    <AuthenticatedLayout header="My Incentive Balance">
      <Head title="My Incentive Balance - Control Room" />

      <div className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="My incentive balance"
            description={
              periodLabel
                ? `Your incentive balance for ${periodLabel}.`
                : 'Your incentive balance for the current period.'
            }
            className="mb-6"
          />

          {!balance ? (
            <EmptyState
              title="No supervisor balance for you yet"
              description={
                message ??
                'No supervisor incentive record covers your account for this period. Ask Control Room to add one.'
              }
            />
          ) : (
            <>
              <MyBalanceSummaryGrid balance={balance} pendingDowns={pendingDowns} />

              <div className="mt-6 space-y-6">
                <PendingDownsCard
                  downs={pendingDowns.downs}
                  count={pendingDowns.count}
                  potentialDeduction={pendingDowns.potential_deduction}
                />

                <DeductionHistoryCard deductions={recentDeductions} />

                <BalanceHowItWorksCard
                  title="How it works"
                  items={[
                    'You receive a monthly base incentive amount.',
                    'Unresolved issues reduce your balance until Control Room marks them as resolved.',
                    'A resolved issue restores the deducted amount to your balance.',
                    'The final balance is what gets paid out at the end of the month.',
                  ]}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default SupervisorBalance;
