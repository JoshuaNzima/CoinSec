import React from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { Button } from '@/Components/ui/button';
import { Dialog } from '@/Components/ui/dialog';
import { Pagination } from '@/Components/ui/Pagination';
import IconMapper from '@/Components/IconMapper';
import FlagStatsGrid from './components/FlagStatsGrid';
import FlagFiltersBar from './components/FlagFiltersBar';
import FlagList from './components/FlagList';
import CreateFlagForm from './CreateFlagForm';
import { useFlagList } from './useFlagList';
import { flagRoutes } from './flagRoutes';
import { flagPageRange } from './flagDisplay';
import type { FlagIndexPageProps, FlagRow } from './flagTypes';

// ===================================================================
// Flags index (master Wave 3.1, Control Room cluster)
// ===================================================================
// The page is now a shell: it reads its four server props through a typed
// `usePage<FlagIndexPageProps>()` (no cast, core 1.1), hands the filter state to
// one hook, and lays out a header, a KPI row, a filter bar and the list, plus
// the shared paginator.
//
// Four defects the old body carried are gone with it. The header was a
// hand-rolled `h1`/`p` pair rather than the shared `PageHeader` (design
// contract 2.3.1); the KPI tiles were built by spreading a `useMemo` of props,
// which hid them from an audit that reads JSX; the pager read
// `flags.meta.current_page` - a shape Laravel does not send - so it never drew
// and, when forced, reported the page length as the total; and the "New Flag"
// tile carried a `CreateFlagForm` inside a `Dialog` while the "My Reports" and
// "Export" tiles fired a filter the controller ignored and a no-op. The tiles
// are now header actions and real filter controls, and the pager is the shared
// `Pagination`.
// ===================================================================

export default function FlagsIndex() {
  const { auth, flags, guards, statuses, stats, filters } = usePage<FlagIndexPageProps>().props;
  const list = useFlagList(flags, filters);
  const range = flagPageRange(flags);

  const viewFlag = (flag: FlagRow) => router.visit(flagRoutes.show(flag.id));

  return (
    <AuthenticatedLayout header="Review Flags" user={auth.user}>
      <Head title="Review Flags" />

      <PageContainer>
        <PageHeader
          title="Review Flags"
          description="Track and manage flagged items for investigation."
          actions={
            <Button onClick={list.openCreate} className="gap-1">
              <IconMapper name="Plus" size={16} />
              New Flag
            </Button>
          }
        />

        <FlagStatsGrid stats={stats} />

        <FlagFiltersBar
          search={list.search}
          status={list.status}
          type={list.type}
          statuses={statuses}
          isFiltered={list.isFiltered}
          onSearchChange={list.setSearch}
          onSelectStatus={list.selectStatus}
          onSelectType={list.selectType}
          onShowMine={list.showMyFlags}
          onClear={list.clearFilters}
          onRefresh={list.reload}
        />

        <FlagList
          rows={list.rows}
          isFiltered={list.isFiltered}
          onView={viewFlag}
          onClearFilters={list.clearFilters}
          onCreate={list.openCreate}
        />

        <Pagination
          currentPage={flags.current_page}
          lastPage={flags.last_page}
          total={range.total}
          from={range.from}
          to={range.to}
          baseUrl={flagRoutes.index()}
          filters={{ status: list.status || undefined, type: list.type || undefined }}
        />
      </PageContainer>

      <Dialog
        open={list.createOpen}
        onOpenChange={(open) => {
          if (open) list.openCreate();
          else list.closeCreate();
        }}
      >
        <CreateFlagForm guards={guards} onClose={list.closeCreate} />
      </Dialog>
    </AuthenticatedLayout>
  );
}
