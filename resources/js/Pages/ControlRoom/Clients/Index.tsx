import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { Pagination } from '@/Components/ui/Pagination';
import ClientHeader from './components/ClientHeader';
import ClientStatsGrid from './components/ClientStatsGrid';
import ClientFiltersBar from './components/ClientFiltersBar';
import ClientList from './components/ClientList';
import { useClientList } from './useClientList';
import { clientRoutes } from './clientRoutes';
import { clientPageRange } from './clientDisplay';
import type { ClientIndexPageProps } from './clientTypes';
import { PageHeader } from '@/Components/ui/page-header';


// ===================================================================
// Clients index (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is now a shell: it reads its three server props through a typed
// `usePage<ClientIndexPageProps>()` (no cast, core 1.1), hands the filter
// state to one hook, and lays out four sections plus the shared paginator.
//
// Two defects the old body carried are gone with it: the KPI figures are the
// controller's real counts rather than a `stats` prop that never arrived, and
// the paginator reads the paginator's own `from`/`to`/`total` rather than a
// `meta` object Laravel does not send - which had it reporting the page length
// as the total on every page.
// ===================================================================

export default function ClientsIndex() {
  const { clients, filters, stats } = usePage<ClientIndexPageProps>().props;
  const list = useClientList(filters);
  const range = clientPageRange(clients);

  return (
    <AuthenticatedLayout header="Clients">
      <Head title="Clients" />

      <PageContainer>
        <PageHeader title={"Clients"} />
        <ClientHeader total={stats.total} />

        <ClientStatsGrid stats={stats} />

        <ClientFiltersBar
          search={list.search}
          status={list.status}
          onSearchChange={list.setSearch}
          onApply={list.apply}
          onReset={list.reset}
          onSelectStatus={list.selectStatus}
        />

        <ClientList clients={clients.data} />

        <Pagination
          currentPage={clients.current_page}
          lastPage={clients.last_page}
          total={range.total}
          from={range.from}
          to={range.to}
          baseUrl={clientRoutes.index()}
          filters={{ search: list.search || undefined, status: list.status || undefined }}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}
