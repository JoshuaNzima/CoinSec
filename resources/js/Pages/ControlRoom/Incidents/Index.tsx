import React from 'react';
import { Head, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import { Pagination } from '@/Components/ui/Pagination';
import IconMapper from '@/Components/IconMapper';
import IncidentStatsGrid from './components/IncidentStatsGrid';
import IncidentFiltersBar from './components/IncidentFiltersBar';
import IncidentList from './components/IncidentList';
import CreateIncidentDialog from './components/CreateIncidentDialog';
import { useIncidentList } from './useIncidentList';
import { incidentRoutes } from './incidentRoutes';
import { incidentPageRange } from './incidentDisplay';
import type { IncidentIndexPageProps } from './incidentTypes';

// ===================================================================
// Incidents index (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is a shell: it reads its five server props through a typed
// `usePage<IncidentIndexPageProps>()` (core 1.1, no cast), hands the filter
// state to one hook, and lays out a header, a KPI row, a filter bar, the list
// and the shared paginator.
//
// What the old body did instead, and why each is gone:
//   - it used an unchecked auth cast and declared its own loose `Incident`;
//   - its four KPI tiles counted `incidents.data.filter(...)` - the twenty rows
//     on screen - so "Open: 3" meant three on this page, not three in the log;
//   - it had no filter, no search and no pager, so page two was unreachable;
//   - its create form was 300 lines of inline `Modal` markup with a native
//     `<select>` and its own copy of the site and guard searches;
//   - it imported `router` and `Link` it never used.
// The dialog is `CreateIncidentDialog` now, and `show_add=1` - the query the
// deprecated `create()` action redirects with - still opens it through the
// hook's `createOpen`.
// ===================================================================

export default function IncidentsIndex() {
  const { auth, incidents, incidentMeta, stats, filters, showAdd } = usePage<IncidentIndexPageProps>().props;
  const list = useIncidentList(incidents, filters, showAdd);
  const range = incidentPageRange(incidents);

  return (
    <AuthenticatedLayout header="Incident Management" user={auth.user}>
      <Head title="Incident Management" />

      <PageContainer>
        <PageHeader
          title="Incident Management"
          description="Track, manage and resolve security incidents across every site."
          actions={
            <Button onClick={list.openCreate} className="gap-1">
              <IconMapper name="Plus" size={16} />
              New Incident
            </Button>
          }
        />

        <IncidentStatsGrid stats={stats} />

        <IncidentFiltersBar
          search={list.search}
          status={list.status}
          severity={list.severity}
          incidentMeta={incidentMeta}
          isFiltered={list.isFiltered}
          onSearchChange={list.setSearch}
          onSelectStatus={list.selectStatus}
          onSelectSeverity={list.selectSeverity}
          onShowMine={list.showMine}
          onClear={list.clearFilters}
          onRefresh={list.reload}
        />

        <IncidentList
          rows={list.rows}
          incidentMeta={incidentMeta}
          isFiltered={list.isFiltered}
          onClearFilters={list.clearFilters}
          onCreate={list.openCreate}
        />

        <Pagination
          currentPage={incidents.current_page}
          lastPage={incidents.last_page}
          total={range.total}
          perPage={incidents.per_page}
          from={range.from}
          to={range.to}
          baseUrl={incidentRoutes.index()}
          filters={{ status: list.status || undefined, severity: list.severity || undefined }}
        />
      </PageContainer>

      <CreateIncidentDialog open={list.createOpen} incidentMeta={incidentMeta} onClose={list.closeCreate} />
    </AuthenticatedLayout>
  );
}
