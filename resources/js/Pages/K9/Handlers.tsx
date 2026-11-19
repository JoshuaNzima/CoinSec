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
import HandlerFormDialog from './HandlerFormDialog';
import { formatK9Date, handlerRankLabel, handlerStatusMeta } from './k9Meta';
import type { HandlerRow, Paginated } from './types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * The handler roster: who is in the unit, who is available, and who is already
 * working a dog.
 *
 * `dogs_count` is the column that makes the roster useful - a handler with no
 * dogs is free for a deployment, and the delete path refuses to remove a
 * handler who still has one, so that count is surfaced before the delete, not
 * as an error after it.
 */

/** Sentinel for "no filter", because a native option cannot carry `''`. */
const ALL = '__all__';

/** The handler filters, echoed back by the controller. */
interface HandlerFilters {
  status: string | null;
  search: string | null;
}

/** The roster's summary tiles. */
interface HandlerSummaryTiles {
  total: number;
  active: number;
  on_leave: number;
  inactive: number;
}

interface HandlersProps {
  handlers: Paginated<HandlerRow>;
  filters: HandlerFilters;
  summary: HandlerSummaryTiles;
  statuses: string[];
  ranks: string[];
}

type Props = PageProps & HandlersProps;

/** The three row controls, shared by the mobile list and the desktop table. */
function HandlerActions({
  handler,
  onEdit,
  onDelete,
}: {
  handler: HandlerRow;
  onEdit: (handler: HandlerRow) => void;
  onDelete: (handler: HandlerRow) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <button
        type="button"
        onClick={() => onEdit(handler)}
        className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDelete(handler)}
        className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
      >
        Remove
      </button>
    </div>
  );
}

/** `0991 234 567` over `name@example.com`, or a note that neither is set. */
function ContactCell({ handler }: { handler: HandlerRow }) {
  if (!handler.phone && !handler.email) {
    return <span className="italic text-gray-400 dark:text-gray-500">No contact details</span>;
  }

  return (
    <div className="min-w-0">
      {handler.phone ? <div className="truncate text-gray-700 dark:text-gray-200">{handler.phone}</div> : null}
      {handler.email ? (
        <div className="truncate text-xs text-gray-500 dark:text-gray-400" title={handler.email}>
          {handler.email}
        </div>
      ) : null}
    </div>
  );
}

export default function K9Handlers() {
  const { auth, handlers, filters, summary, statuses, ranks, errors } = usePage<Props>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<HandlerRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<HandlerRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [search, setSearch] = useState(filters.search || '');
  const [status, setStatus] = useState(filters.status || ALL);

  const hasFilters = Boolean(filters.status || filters.search);

  const applyFilters = () => {
    router.get(
      safeRoute('admin.business-dev.k9.handlers'),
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
    router.get(safeRoute('admin.business-dev.k9.handlers'), {}, { preserveState: true, preserveScroll: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.business-dev.k9.handlers.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  // A handler with dogs is refused by the controller, so the reason is shown
  // here rather than swallowed into a silent failure.
  const blockError = errors?.handler ?? null;

  const emptyTitle = hasFilters ? 'No handlers match these filters' : 'No handlers in the unit yet';
  const emptyDescription = hasFilters
    ? 'Clear the filters to see every handler.'
    : 'Add the unit’s handlers, then assign dogs to them from the dog roster.';

  const emptyAction = hasFilters ? (
    <Button type="button" variant="outline" onClick={resetFilters}>
      Clear filters
    </Button>
  ) : (
    <Button type="button" onClick={() => setCreateOpen(true)}>
      <IconMapper name="Plus" size={16} className="mr-2" />
      Add handler
    </Button>
  );

  return (
    <AuthenticatedLayout header="K9 Handlers" user={auth.user}>
      <Head title="K9 Handlers" />

      <PageContainer>
        <PageHeader
          title="K9 Handlers"
          description="Handlers, their availability and the dogs they work."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                Add handler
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

        {blockError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">
            <div className="flex items-start gap-2">
              <IconMapper name="TriangleAlert" size={18} className="mt-0.5 shrink-0" />
              <span>{blockError}</span>
            </div>
          </div>
        ) : null}

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="Users" size={20} />}
            title="Handlers"
            value={summary.total || 0}
            subtitle="In the unit"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CircleCheckBig" size={20} />}
            title="Active"
            value={summary.active || 0}
            subtitle="Available for duty"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="CalendarClock" size={20} />}
            title="On leave"
            value={summary.on_leave || 0}
            subtitle="Temporarily unavailable"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="UserX" size={20} />}
            title="Inactive"
            value={summary.inactive || 0}
            subtitle="No longer deployed"
            color="rose"
          />
        </StatGrid>

        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full space-y-1.5 sm:w-64">
                <Label htmlFor="handler-search">Search</Label>
                <Input
                  id="handler-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Name, phone or email"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <Label htmlFor="handler-filter-status">Availability</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="handler-filter-status" />
                  <SelectContent>
                    <SelectItem value={ALL}>All availabilities</SelectItem>
                    {statuses.map((option) => (
                      <SelectItem key={option} value={option}>
                        {handlerStatusMeta(option).label}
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
              <IconMapper name="User" size={20} className="text-coin-500" />
              Unit
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {handlers.data.length === 0 ? (
              <EmptyState
                className="m-4"
                title={emptyTitle}
                description={emptyDescription}
                icon={<IconMapper name="User" size={28} />}
                action={emptyAction}
              />
            ) : (
              <>
                <ul className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
                  {handlers.data.map((handler) => {
                    const statusMeta = handlerStatusMeta(handler.status);

                    return (
                      <li key={handler.id} className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-900 dark:text-gray-100">{handler.name}</p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                              {handlerRankLabel(handler.rank)}
                            </p>
                          </div>
                          <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                        </div>

                        <dl className="grid grid-cols-2 gap-2 text-sm">
                          <div className="col-span-2">
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Contact</dt>
                            <dd className="mt-0.5">
                              <ContactCell handler={handler} />
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Dogs</dt>
                            <dd className="text-gray-900 dark:text-gray-100">
                              {handler.dogs_count === 0 ? 'None assigned' : handler.dogs_count}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Joined</dt>
                            <dd className="text-gray-900 dark:text-gray-100">{formatK9Date(handler.joined_at)}</dd>
                          </div>
                        </dl>

                        <HandlerActions
                          handler={handler}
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
                        <TableHead>Handler</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Availability</TableHead>
                        <TableHead className="text-right">Dogs</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {handlers.data.map((handler) => {
                        const statusMeta = handlerStatusMeta(handler.status);

                        return (
                          <TableRow key={handler.id}>
                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                              <span className="block max-w-xs truncate" title={handler.name}>
                                {handler.name}
                              </span>
                              <span className="block text-xs text-gray-500 dark:text-gray-400">
                                {handlerRankLabel(handler.rank)}
                              </span>
                            </TableCell>
                            <TableCell className="max-w-xs">
                              <ContactCell handler={handler} />
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                            </TableCell>
                            <TableCell className="text-right text-gray-700 dark:text-gray-200">
                              {handler.dogs_count === 0 ? (
                                <span className="italic text-gray-400 dark:text-gray-500">None</span>
                              ) : (
                                handler.dogs_count
                              )}
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
                              {formatK9Date(handler.joined_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end">
                                <HandlerActions
                                  handler={handler}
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
                  currentPage={handlers.current_page}
                  lastPage={handlers.last_page}
                  total={handlers.total}
                  perPage={handlers.per_page}
                  from={handlers.from ?? 0}
                  to={handlers.to ?? 0}
                  baseUrl={safeRoute('admin.business-dev.k9.handlers')}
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

      <HandlerFormDialog open={createOpen} onOpenChange={setCreateOpen} statuses={statuses} ranks={ranks} />

      {editing ? (
        <HandlerFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          statuses={statuses}
          ranks={ranks}
          handler={editing}
        />
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Remove ${pendingDelete?.name ?? ''} from the unit?`}
        description={
          pendingDelete && pendingDelete.dogs_count > 0
            ? `${pendingDelete.name} still has ${pendingDelete.dogs_count} dog${
                pendingDelete.dogs_count === 1 ? '' : 's'
              } assigned. Reassign them from the dog roster first.`
            : 'The handler record is removed. Deployments already logged keep their history.'
        }
        confirmLabel="Remove handler"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
