import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageHeader } from '@/Components/ui/page-header';
import IconMapper from '@/Components/IconMapper';
import IncentiveSystemStatsCard from './components/IncentiveSystemStatsCard';
import SupervisorIncentiveStatsCard from './components/SupervisorIncentiveStatsCard';
import RecentEntriesCard from './components/RecentEntriesCard';
import { incentiveRoutes } from './incentiveRoutes';
import type { IncentivePageProps } from './incentiveTypes';

/**
 * The read-only incentives dashboard.
 *
 * A shell since this cluster. Two defects were fixed outright. First, the page
 * rendered no layout at all - it was a bare `<div className="min-h-screen ...">`
 * with its own hand-rolled `<h1>`, so an operator following a link into it lost
 * the navigation, the sidebar and the header and had no way back except the
 * browser button. Second, the dashboard's three icon imports (`Award`, `Users`,
 * `Settings`, `Eye`, `ArrowRight`, `Calculator`, `DollarSign`) were raw
 * `lucide-react` components rather than `IconMapper`, which is the one icon
 * path the design contract allows (4.1).
 *
 * What is left is the two routes an operator can leave by and one line per
 * section: the two KPI cards, the recent-entries table and the header actions.
 */
const IncentivesDashboard: React.FC<IncentivePageProps> = ({ stats, recentEntries = [] }) => {
  return (
    <AuthenticatedLayout header="Incentives">
      <Head title="Incentives - Control Room" />

      <div className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Incentives"
            description="Read-only view of the incentive system and the supervisor incentive records."
            actions={
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" onClick={() => router.visit(incentiveRoutes.entries())}>
                  <IconMapper name="eye" size={16} className="mr-1" />
                  View entries
                </Button>
                <Button variant="outline" onClick={() => router.visit(incentiveRoutes.supervisor())}>
                  <IconMapper name="users" size={16} className="mr-1" />
                  Supervisor incentives
                </Button>
                <Button variant="outline" onClick={() => router.visit(incentiveRoutes.supervisorBalances())}>
                  <IconMapper name="wallet" size={16} className="mr-1" />
                  Balances
                </Button>
              </div>
            }
            className="mb-6"
          />

          <IncentiveSystemStatsCard stats={stats.incentive_system} />
          <SupervisorIncentiveStatsCard stats={stats.supervisor_incentives} />
          <RecentEntriesCard entries={recentEntries} />
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default IncentivesDashboard;
