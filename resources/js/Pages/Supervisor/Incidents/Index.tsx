import React from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { EmptyState } from '@/Components/ui/empty-state';
import { Pagination } from '@/Components/ui/Pagination';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import IncidentFilterBar from '@/Components/Incidents/IncidentFilterBar';
import { severityLabel, statusLabel, typeLabel } from '@/lib/incidentTaxonomy';
import { formatDateTime, incidentStatusVariant, severityVariant } from '@/lib/statusBadges';
import { safeRoute } from '@/utils/route';
import type { PageProps } from '@/types';
import type { Incident } from '@/types/incidents';
import type { IncidentFilters, IncidentsIndexPageProps } from '@/types/supervisor';

type PagePropsWithIncidents = PageProps & IncidentsIndexPageProps;

/** Strip empty filter values so the query string only carries real filters. */
function toQuery(filters: IncidentFilters): Record<string, string | number> {
  const query: Record<string, string | number> = {};

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      query[key] = value as string | number;
    }
  });

  return query;
}

export default function IncidentsIndex() {
  const { auth, incidents, stats, filters, incidentMeta } = usePage<PagePropsWithIncidents>().props;

  const indexUrl = safeRoute('supervisor.incidents.index');
  const activeFilters = toQuery(filters);
  const hasFilters = Object.keys(activeFilters).length > 0;

  const applyFilters = (next: IncidentFilters) => {
    router.get(indexUrl, toQuery(next), { preserveState: true, preserveScroll: true });
  };

  const resetFilters = () => {
    router.get(indexUrl, {}, { preserveState: true, preserveScroll: true });
  };

  return (
    <AuthenticatedLayout header="Incidents" user={auth.user}>
      <Head title="Incidents" />

      <PageContainer>
        <PageHeader
          title="Incidents"
          description="Log, escalate and resolve incidents for the guards and sites you manage."
          actions={
            <Link href={safeRoute('supervisor.incidents.create')}>
              <Button>
                <IconMapper name="Plus" size={16} className="mr-2" />
                Log Incident
              </Button>
            </Link>
          }
        />

        <StatGrid>
          <StatCard
            icon={<IconMapper name="ShieldAlert" size={20} />}
            title="Open"
            value={stats.open}
            subtitle="Awaiting action"
            color="red"
          />
          <StatCard
            icon={<IconMapper name="Clock" size={20} />}
            title="In Progress"
            value={stats.in_progress}
            subtitle="Being handled"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="ArrowRight" size={20} />}
            title="Escalated"
            value={stats.escalated}
            subtitle="With the Control Room"
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="CheckCircle2" size={20} />}
            title="Resolved"
            value={stats.resolved}
            subtitle="Closed out"
            color="green"
          />
        </StatGrid>

        <IncidentFilterBar meta={incidentMeta} filters={filters} onApply={applyFilters} onReset={resetFilters} />

        <Card>
          <CardContent className="space-y-3">
            {incidents.data.length === 0 ? (
              <EmptyState
                title={hasFilters ? 'No incidents match these filters' : 'No incidents in your scope yet'}
                description={
                  hasFilters
                    ? 'Try widening the date range or clearing a filter.'
                    : 'Incidents you log, and those raised for your guards and sites, appear here.'
                }
                icon={<IconMapper name="ShieldAlert" size={28} />}
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={resetFilters}>
                      Clear filters
                    </Button>
                  ) : (
                    <Link href={safeRoute('supervisor.incidents.create')}>
                      <Button>
                        <IconMapper name="Plus" size={16} className="mr-2" />
                        Log Incident
                      </Button>
                    </Link>
                  )
                }
              />
            ) : (
              incidents.data.map((incident: Incident) => (
                <div
                  key={incident.id}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-coin-300 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-coin-700"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={safeRoute('supervisor.incidents.show', { incident: incident.id })}
                          className="font-medium text-gray-900 hover:text-coin-700 dark:text-gray-100 dark:hover:text-coin-300"
                        >
                          {incident.title}
                        </Link>
                        <Badge variant={severityVariant(incident.severity)}>
                          {severityLabel(incidentMeta, incident.severity)}
                        </Badge>
                        <Badge variant={incidentStatusVariant(incident.status)}>
                          {statusLabel(incidentMeta, incident.status)}
                        </Badge>
                        {incident.escalation_level > 0 ? (
                          <Badge variant="outline">Level {incident.escalation_level}</Badge>
                        ) : null}
                      </div>

                      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                        <span className="font-medium">Type:</span> {typeLabel(incidentMeta, incident.type)}
                        {incident.clientSite?.name ? (
                          <>
                            {' '}
                            &middot; <span className="font-medium">Site:</span> {incident.clientSite.name}
                          </>
                        ) : null}
                        {incident.guardRelation?.name ? (
                          <>
                            {' '}
                            &middot; <span className="font-medium">Guard:</span> {incident.guardRelation.name}
                          </>
                        ) : null}
                        {incident.reporter?.name ? (
                          <>
                            {' '}
                            &middot; <span className="font-medium">Reported by:</span> {incident.reporter.name}
                          </>
                        ) : null}
                      </p>

                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Logged {formatDateTime(incident.logged_at ?? incident.created_at)}
                      </p>
                    </div>

                    <Link href={safeRoute('supervisor.incidents.show', { incident: incident.id })} className="sm:ml-4">
                      <Button size="sm" variant="outline">
                        <IconMapper name="Eye" size={14} className="mr-1.5" />
                        View
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </CardContent>

          {incidents.data.length > 0 ? (
            <Pagination
              currentPage={incidents.current_page}
              lastPage={incidents.last_page}
              total={incidents.total}
              perPage={incidents.per_page}
              from={incidents.from ?? undefined}
              to={incidents.to ?? undefined}
              baseUrl={indexUrl}
              filters={activeFilters}
            />
          ) : null}
        </Card>
      </PageContainer>
    </AuthenticatedLayout>
  );
}
