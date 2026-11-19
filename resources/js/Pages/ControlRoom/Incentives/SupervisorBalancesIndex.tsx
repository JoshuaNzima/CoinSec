import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui/page-header';
import BalancesSummaryGrid from './components/BalancesSummaryGrid';
import BalancePeriodFilterCard from './components/BalancePeriodFilterCard';
import BalancesTableCard from './components/BalancesTableCard';
import BalanceHowItWorksCard from './components/BalanceHowItWorksCard';
import type { BalancesPageProps } from './incentiveTypes';

/**
 * Every supervisor's incentive balance for one month.
 *
 * A shell since this cluster, and the page the standard's theme rule was
 * written for: it was built entirely on `bg-slate-900`, `border-slate-800` and
 * `text-white` with no `dark:` pair anywhere, so in the light theme every
 * figure sat white-on-white. It also had no layout, no way to change the month
 * it was showing, and an Export button with no handler.
 *
 * The period is changeable now (`BalancePeriodFilterCard`); the export button
 * is gone, because no controller behind this surface answers an export request
 * and a button that downloads nothing is worse than no button.
 */
const SupervisorBalances: React.FC<BalancesPageProps> = ({ balances, summary, filters, periodLabel }) => {
  return (
    <AuthenticatedLayout header="Supervisor Balances">
      <Head title="Supervisor Balances - Control Room" />

      <div className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Supervisor balances"
            description={`Incentive balances for ${periodLabel}. Each supervisor starts from a monthly base; unresolved issues deduct from it.`}
            className="mb-6"
          />

          <BalancesSummaryGrid summary={summary} />
          <BalancePeriodFilterCard period={filters} />
          <BalancesTableCard balances={balances} filters={filters} />

          <div className="mt-6">
            <BalanceHowItWorksCard
              title="How it works"
              items={[
                'Supervisors and sergeants start each month with a base incentive amount.',
                'Unresolved attendance issues reduce that amount until Control Room marks them as resolved.',
                'A resolved issue restores the deducted amount to the balance.',
                'The remaining balance is what gets disbursed at the end of the period.',
              ]}
            />
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default SupervisorBalances;
