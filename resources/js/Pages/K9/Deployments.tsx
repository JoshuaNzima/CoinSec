import React, { useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import IconMapper from '@/Components/IconMapper';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import { Badge } from '@/Components/ui/badge';
import { Button } from '@/Components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Pagination } from '@/Components/ui/Pagination';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/Components/ui/select';
import { StatCard } from '@/Components/ui/StatCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import DeploymentFormDialog from './DeploymentFormDialog';
import { deploymentStatusMeta, formatK9DateTime } from './k9Meta';
import type { DeploymentRow, NamedOption, Paginated } from './types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * The deployment log: which dog went where, with whom, and when.
 *
 * A deployment targets a client site or a client event, and the controller
 * resolves whichever is set into a single `place`, so this page never asks the
 * reader to work out which column to look at. The mobile card repeats the same
 * resolution rather than showing two sources.
 */

/** Sentinel for "no filter", because a native option cannot carry `''`. */
const ALL = '__all__';

/** The deployment filters, echoed back by the controller. */
interface DeploymentFilters {
  status: string | null;
  search: string | null;
}

/** The log's summary tiles. */
interface DeploymentSummaryTiles {
  total: number;
  planned: number;
  active: number;
  this_month: number;
}

interface DeploymentsProps {
  deployments: Paginated<DeploymentRow>;
  filters: DeploymentFilters;
  summary: DeploymentSummaryTiles;
  dogs: NamedOption[];
  handlers: NamedOption[];
  sites: NamedOption[];
  events: NamedOption[];
  statuses: string[];
}

type Props = PageProps & DeploymentsProps;

/**
 * Where a deployment is: the resolved site or event name, the free-text
 * location note, or an honest "internal".
 */
function placeLabel(deployment: DeploymentRow): { primary: string; secondary: string | null } {
  const primary = deployment.place ?? deployment.location ?? 'Internal';

  // When both a place and a note are set the note refines the place; when only
  // one is set the row would otherwise repeat itself.
  const secondary = deployment.place && deployment.location ? deployment.location : null;

  return { primary, secondary };
}

/** The two row controls, shared by the mobile list and the desktop table. */
function DeploymentActions({
  deployment,
  onEdit,
  onDelete,
}: {
  deployment: DeploymentRow;
  onEdit: (deployment: DeploymentRow) => void;
  onDelete: (deployment: DeploymentRow) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <button
        type="button"
        onClick={() => onEdit(deployment)}
        className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDelete(deployment)}
        className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
      >
        Remove
      </button>
    </div>
  );
}

/** `29 Sep 2026, 08:00` through `29 Sep 2026, 16:00`, collapsing if unset. */
function DeploymentWindow({ deployment }: { deployment: DeploymentRow }) {
  const start = formatK9DateTime(deployment.starts_at);
  const end = formatK9DateTime(deployment.ends_at);

  return (
    <div className="whitespace-nowrap">
      <div className="text-gray-700 dark:text-gray-200">{start}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400">
        {deployment.ends_at ? `to ${end}` : 'No end time set'}
      </div>
    </div>
  );
}

export default function K9Deployments() {
  const { auth, deployments, filters, summary, dogs, handlers, sites, events, statuses } = usePage<Props>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<DeploymentRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DeploymentRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [search, setSearch] = useState(filters.search || '');
  const [status, setStatus] = useState(filters.status || ALL);

  const hasFilters = Boolean(filters.status || filters.search);

  const applyFilters = () => {
    router.get(
      safeRoute('admin.business-dev.k9.deployments'),
      {
        search: search || undefined,
        status: status === ALL ? undefined : status,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const resetFilters = () => {
    setSearch('');
    setStatus(ALL);
    router.get(safeRoute('admin.business-dev.k9.deployments'), {}, { preserveState: true, preserveScroll: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.business-dev.k9.deployments.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const emptyTitle = hasFilters ? 'No deployments match these filters' : 'No deployments logged yet';
  const emptyDescription = hasFilters
    ? 'Clear the filters to see the whole log.'
    : 'Schedule a deployment to record which dog went where, with which handler.';

  const emptyAction = hasFilters ? (
    <Button type="button" variant="outline" onClick={resetFilters}>
      Clear filters
    </Button>
  ) : (
    <Button type="button" onClick={() => setCreateOpen(true)}>
      <IconMapper name="Plus" size={16} className="mr-2" />
      Schedule deployment
    </Button>
  );

  return (
    <AuthenticatedLayout header="K9 Deployments" user={auth.user}>
      <Head title="K9 Deployments" />

      <PageContainer>
        <PageHeader
          title="K9 Deployments"
          description="Where the unit is working, and what is scheduled next."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                Schedule deployment
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.business-dev.k9.dogs')}>
                  <IconMapper name="Dog" size={16} className="mr-2" />
                  Dogs
                </a>
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.business-dev.k9.dashboard')}>
                  <IconMapper name="LayoutDashboard" size={16} className="mr-2" />
                  K9 Dashboard
                </a>
              </Button>
            </>
          }
        />

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="ClipboardList" size={20} />}
            title="Deployments"
            value={summary.total || 0}
            subtitle="All time"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CalendarClock" size={20} />}
            title="Planned"
            value={summary.planned || 0}
            subtitle="Awaiting start"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="Activity" size={20} />}
            title="Active"
            value={summary.active || 0}
            subtitle="Under way now"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="CalendarDays" size={20} />}
            title="This month"
            value={summary.this_month || 0}
            subtitle="Scheduled or run"
            color="indigo"
          />
        </StatGrid>

        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full space-y-1.5 sm:w-64">
                <Label htmlFor="deployment-search">Search</Label>
                <Input
                  id="deployment-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Dog, site, event or location"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <Label htmlFor="deployment-filter-status">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="deployment-filter-status" />
                  <SelectContent>
                    <SelectItem value={ALL}>All statuses</SelectItem>
                    {statuses.map((option) => (
                      <SelectItem key={option} value={option}>
                        {deploymentStatusMeta(option).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-2">
                <Button type="button" onClick={applyFilters}>
                  Apply
                </Button>
                <Button type="button" variant="ghost" onClick={resetFilters} disabled={!hasFilters}>
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IconMapper name="MapPin" size={20} className="text-coin-500" />
              Deployment log
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {deployments.data.length === 0 ? (
              <EmptyState
                className="m-4"
                title={emptyTitle}
                description={emptyDescription}
                icon={<IconMapper name="MapPin" size={28} />}
                action={emptyAction}
              />
            ) : (
              <>
                <ul className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
                  {deployments.data.map((deployment) => {
                    const statusMeta = deploymentStatusMeta(deployment.status);
                    const place = placeLabel(deployment);

                    return (
                      <li key={deployment.id} className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-900 dark:text-gray-100">{place.primary}</p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                              {[deployment.dog, deployment.handler].filter(Boolean).join(' · ') ||
                                'No dog or handler assigned'}
                            </p>
                          </div>
                          <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                        </div>

                        <dl className="grid grid-cols-2 gap-2 text-sm">
                          <div className="col-span-2">
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Window</dt>
                            <dd className="mt-0.5">
                              <DeploymentWindow deployment={deployment} />
                            </dd>
                          </div>
                          {place.secondary ? (
                            <div className="col-span-2">
                              <dt className="text-xs text-gray-500 dark:text-gray-400">Location note</dt>
                              <dd className="text-gray-900 dark:text-gray-100">{place.secondary}</dd>
                            </div>
                          ) : null}
                        </dl>

                        {deployment.notes ? (
                          <p className="text-xs text-gray-600 dark:text-gray-300">{deployment.notes}</p>
                        ) : null}

                        <DeploymentActions
                          deployment={deployment}
                          onEdit={(row) => setEditing(row)}
                          onDelete={(row) => setPendingDelete(row)}
                        />
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden lg:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Dog</TableHead>
                        <TableHead>Handler</TableHead>
                        <TableHead>Deployed to</TableHead>
                        <TableHead>Window</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {deployments.data.map((deployment) => {
                        const statusMeta = deploymentStatusMeta(deployment.status);
                        const place = placeLabel(deployment);

                        return (
                          <TableRow key={deployment.id}>
                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                              {deployment.dog ?? (
                                <span className="italic text-gray-400 dark:text-gray-500">No dog</span>
                              )}
                            </TableCell>
                            <TableCell className="text-gray-700 dark:text-gray-200">
                              {deployment.handler ?? (
                                <span className="italic text-gray-400 dark:text-gray-500">No handler</span>
                              )}
                            </TableCell>
                            <TableCell className="max-w-xs text-gray-700 dark:text-gray-200">
                              <span className="block truncate" title={place.primary}>
                                {place.primary}
                              </span>
                              {place.secondary ? (
                                <span className="block truncate text-xs text-gray-500 dark:text-gray-400">
                                  {place.secondary}
                                </span>
                              ) : null}
                            </TableCell>
                            <TableCell>
                              <DeploymentWindow deployment={deployment} />
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end">
                                <DeploymentActions
                                  deployment={deployment}
                                  onEdit={(row) => setEditing(row)}
                                  onDelete={(row) => setPendingDelete(row)}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                <Pagination
                  currentPage={deployments.current_page}
                  lastPage={deployments.last_page}
                  total={deployments.total}
                  perPage={deployments.per_page}
                  from={deployments.from ?? 0}
                  to={deployments.to ?? 0}
                  baseUrl={safeRoute('admin.business-dev.k9.deployments')}
                  filters={{
                    search: filters.search || undefined,
                    status: filters.status || undefined,
                  }}
                />
              </>
            )}
          </CardContent>
        </Card>
      </PageContainer>

      <DeploymentFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        dogs={dogs}
        handlers={handlers}
        sites={sites}
        events={events}
        statuses={statuses}
      />

      {editing ? (
        <DeploymentFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          dogs={dogs}
          handlers={handlers}
          sites={sites}
          events={events}
          statuses={statuses}
          deployment={editing}
        />
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Remove the deployment at ${pendingDelete ? placeLabel(pendingDelete).primary : ''}?`}
        description="The deployment record is deleted. The dog, the handler and the client are not affected."
        confirmLabel="Remove deployment"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
