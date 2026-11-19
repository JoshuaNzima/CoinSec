import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui/page-header';
import SupervisorStatsGrid from './components/SupervisorStatsGrid';
import SupervisorFilterCard from './components/SupervisorFilterCard';
import SupervisorProfilesCard from './components/SupervisorProfilesCard';
import SupervisorRecordsCard from './components/SupervisorRecordsCard';
import type { SupervisorPageProps } from './incentiveTypes';

/**
 * Supervisor incentive records for one month.
 *
 * A shell since this cluster. The page rendered no layout; it kept three
 * `useState` copies of the filters that only took effect when "Apply Filters"
 * was pressed, so the table could disagree with the selects above it; it
 * hardcoded the years `[2024, 2025, 2026]`, which would have gone stale
 * silently; and it declared its own month-name array and status switch.
 *
 * What is left is the header and four components. The months, the year list and
 * the status map are in `incentiveDisplay`; the filtering is
 * `applySupervisorFilters`, which visits through Inertia.
 */
const SupervisorIncentives: React.FC<SupervisorPageProps> = ({ records, stats, profiles = [], filters }) => {
  return (
    <AuthenticatedLayout header="Supervisor Incentives">
      <Head title="Supervisor Incentives - Control Room" />

      <div className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Supervisor incentives"
            description="Legacy monthly records: base, performance bonus, deductions and net, per supervisor."
            className="mb-6"
          />

          <SupervisorStatsGrid stats={stats} />
          <SupervisorFilterCard filters={filters} />
          <SupervisorProfilesCard profiles={profiles} />
          <SupervisorRecordsCard records={records} filters={filters} />
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default SupervisorIncentives;
