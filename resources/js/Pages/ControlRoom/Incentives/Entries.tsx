import React from 'react';
import { Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageHeader } from '@/Components/ui/page-header';
import EntryFiltersCard from './components/EntryFiltersCard';
import EntryTableCard from './components/EntryTableCard';
import type { EntryPageProps } from './incentiveTypes';

/**
 * Every incentive entry, filtered by status, type and period.
 *
 * A shell since this cluster. The page rendered no layout, so it arrived
 * without the navigation; it filtered by assigning `window.location.href` from
 * `window.location.search`, which left Inertia and reloaded the document on
 * every select; it told the paginator `perPage={20}` as a literal rather than
 * reading the payload's `per_page`; and its Export button opened
 * `entries?export=csv`, a parameter the controller ignored - so the button
 * re-rendered this same page in a new tab and downloaded nothing.
 *
 * What is left is two components and the header. The filtering is
 * `incentiveFilters`, the table is `EntryTableCard`, and the controller now
 * answers `export=csv` with a streamed file.
 */
const IncentiveEntries: React.FC<EntryPageProps> = ({ entries, types = [], statuses = [], filters }) => {
  return (
    <AuthenticatedLayout header="Incentive Entries">
      <Head title="Incentive Entries - Control Room" />

      <div className="py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="Incentive entries"
            description="Every entry the incentive rules have calculated, with the period, the rule and the amount paid."
            className="mb-6"
          />

          <EntryFiltersCard filters={filters} types={types} statuses={statuses} />
          <EntryTableCard entries={entries} filters={filters} />
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default IncentiveEntries;
