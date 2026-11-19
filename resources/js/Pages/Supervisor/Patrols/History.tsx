import React from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Pagination } from '@/Components/ui/Pagination';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import ScanHistoryFilterBar from '@/Components/Patrols/ScanHistoryFilterBar';
import ScanTable from '@/Components/Patrols/ScanTable';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { PatrolFilters, PatrolsHistoryPageProps } from '@/types/supervisor';

type PagePropsWithHistory = PageProps & PatrolsHistoryPageProps;

/** Strip empty filter values so the query string only carries real filters. */
function toQuery(filters: PatrolFilters): Record<string, string | number> {
  const query: Record<string, string | number> = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      query[key] = value as string | number;
    }
  });

  return query;
}

export default function PatrolsHistory() {
  const { auth, scans, stats, filters, sites, checkpoints, verificationOptions } =
    usePage<PagePropsWithHistory>().props;

  const historyUrl = safeRoute('supervisor.patrols.history');
  const activeFilters = toQuery(filters);

  const applyFilters = (next: PatrolFilters) => {
    router.get(historyUrl, toQuery(next), { preserveState: true, preserveScroll: true });
  };

  const resetFilters = () => {
    router.get(historyUrl, {}, { preserveState: true, preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="Scan history" user={auth.user}>
      <Head title="Scan history" />

      <PageContainer>
        <PageHeader
          title="My scan history"
          description="Every checkpoint you have scanned, with whether your location was verified at the time."
          actions={
            <Link href={safeRoute('supervisor.patrols.index')}>
              <Button variant="outline">
                <IconMapper name="ArrowLeft" size={16} className="mr-2" />
                All patrols
              </Button>
            </Link>
          }
        />

        <StatGrid>
          <StatCard
            icon={<IconMapper name="History" size={20} />}
            title="Scans"
            value={stats.total}
            subtitle="Matching these filters"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CheckCircle2" size={20} />}
            title="Verified"
            value={stats.verified}
            subtitle="Location confirmed"
            color="green"
          />
          <StatCard
            icon={<IconMapper name="AlertTriangle" size={20} />}
            title="Unverified"
            value={stats.unverified}
            subtitle="Location not confirmed"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Today"
            value={stats.today}
            subtitle="Scans you made today"
            color="indigo"
          />
        </StatGrid>

        <ScanHistoryFilterBar
          filters={filters}
          sites={sites}
          checkpoints={checkpoints}
          verificationOptions={verificationOptions}
          onApply={applyFilters}
          onReset={resetFilters}
        />

        <Card>
          <CardHeader>
            <CardTitle>Scans</CardTitle>
          </CardHeader>
          <CardContent>
            <ScanTable
              scans={scans.data}
              emptyDescription={
                Object.keys(activeFilters).length > 0
                  ? 'No scans match these filters.'
                  : 'You have not scanned any checkpoints yet.'
              }
            />
          </CardContent>
          <Pagination
            currentPage={scans.current_page}
            lastPage={scans.last_page}
            total={scans.total}
            perPage={scans.per_page}
            from={scans.from ?? undefined}
            to={scans.to ?? undefined}
            baseUrl={historyUrl}
            filters={activeFilters}
          />
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
