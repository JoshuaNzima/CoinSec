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
import CertificationDialog from './CertificationDialog';
import DogFormDialog from './DogFormDialog';
import { certificationLabel, dogStatusMeta, expiryVariant, formatK9Date, worstCertificationExpiry } from './k9Meta';
import type { DogRow, NamedOption, Paginated } from './types';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

/**
 * The dog roster: every K9 in the unit, its handler, its state and the state of
 * its certifications.
 *
 * The roster is the module's hub - a dog is added, edited, assigned and
 * certified from here - so the expiry flag on the row is deliberately blunt:
 * a dog with a lapsed certification is visible before the row is opened, which
 * is the whole point of tracking expiry dates.
 */

/** Sentinel for "no filter", because a native option cannot carry `''`. */
const ALL = '__all__';

/** Matches the token `K9DogController@index` reads to mean "no handler". */
const UNASSIGNED = 'unassigned';

/** The dog roster's filters, echoed back by the controller. */
interface DogFilters {
  status: string | null;
  handler_id: string | null;
  search: string | null;
}

/** The roster's summary tiles. */
interface DogSummaryTiles {
  total: number;
  active: number;
  on_patrol: number;
  unassigned: number;
  certifications_expiring: number;
}

interface DogsProps {
  dogs: Paginated<DogRow>;
  filters: DogFilters;
  summary: DogSummaryTiles;
  handlers: NamedOption[];
  statuses: string[];
  sexes: string[];
  certificationTypes: string[];
}

type Props = PageProps & DogsProps;

/** The window the "certifications due" tile counts, in days. */
const EXPIRY_WINDOW_DAYS = 60;

/**
 * The three row controls, shared by the mobile list and the desktop table so a
 * control cannot exist on one surface and not the other.
 */
function DogActions({
  dog,
  onEdit,
  onCertify,
  onDelete,
}: {
  dog: DogRow;
  onEdit: (dog: DogRow) => void;
  onCertify: (dog: DogRow) => void;
  onDelete: (dog: DogRow) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <button
        type="button"
        onClick={() => onCertify(dog)}
        className="font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
      >
        Certifications
      </button>
      <button
        type="button"
        onClick={() => onEdit(dog)}
        className="font-medium text-gray-700 hover:text-gray-900 dark:text-gray-300 dark:hover:text-gray-100"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDelete(dog)}
        className="font-medium text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
      >
        Delete
      </button>
    </div>
  );
}

/** The certification summary a roster row carries: the worst expiry, or none. */
function CertificationCell({ dog }: { dog: DogRow }) {
  if (dog.certifications.length === 0) {
    return <span className="text-xs text-gray-400 dark:text-gray-500">None recorded</span>;
  }

  const worst = worstCertificationExpiry(dog.certifications);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-gray-600 dark:text-gray-300">
        {dog.certifications.map((certification) => certificationLabel(certification.name)).join(', ')}
      </span>
      {worst ? <Badge variant={expiryVariant(worst.tone)}>{worst.label}</Badge> : null}
    </div>
  );
}

export default function K9Dogs() {
  const { auth, dogs, filters, summary, handlers, statuses, sexes, certificationTypes } = usePage<Props>().props;

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<DogRow | null>(null);
  const [certifying, setCertifying] = useState<DogRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<DogRow | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [search, setSearch] = useState(filters.search || '');
  const [status, setStatus] = useState(filters.status || ALL);
  const [handler, setHandler] = useState(filters.handler_id || ALL);

  const hasFilters = Boolean(filters.status || filters.handler_id || filters.search);

  const applyFilters = () => {
    router.get(
      safeRoute('admin.business-dev.k9.dogs'),
      {
        search: search || undefined,
        status: status === ALL ? undefined : status,
        handler_id: handler === ALL ? undefined : handler,
      },
      { preserveState: true, preserveScroll: true },
    );
  };

  const resetFilters = () => {
    setSearch('');
    setStatus(ALL);
    setHandler(ALL);
    router.get(safeRoute('admin.business-dev.k9.dogs'), {}, { preserveState: true, preserveScroll: true });
  };

  const confirmDelete = () => {
    if (!pendingDelete) return;

    setDeleteBusy(true);
    router.delete(safeRoute('admin.business-dev.k9.dogs.destroy', pendingDelete.id), {
      preserveScroll: true,
      onFinish: () => {
        setDeleteBusy(false);
        setPendingDelete(null);
      },
    });
  };

  const emptyTitle = hasFilters ? 'No dogs match these filters' : 'No dogs on the roster yet';
  const emptyDescription = hasFilters
    ? 'Clear the filters to see the whole unit.'
    : 'Add the unit’s dogs, then assign a handler and record their certifications.';

  const emptyAction = hasFilters ? (
    <Button type="button" variant="outline" onClick={resetFilters}>
      Clear filters
    </Button>
  ) : (
    <Button type="button" onClick={() => setCreateOpen(true)}>
      <IconMapper name="Plus" size={16} className="mr-2" />
      Add dog
    </Button>
  );

  return (
    <AuthenticatedLayout header="K9 Dogs" user={auth.user}>
      <Head title="K9 Dogs" />

      <PageContainer>
        <PageHeader
          title="K9 Dogs"
          description="The unit’s dogs, their handlers and their certifications."
          actions={
            <>
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <IconMapper name="Plus" size={16} className="mr-2" />
                Add dog
              </Button>
              <Button type="button" variant="outline" asChild>
                <a href={safeRoute('admin.business-dev.k9.handlers')}>
                  <IconMapper name="User" size={16} className="mr-2" />
                  Handlers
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
            icon={<IconMapper name="Dog" size={20} />}
            title="Dogs"
            value={summary.total || 0}
            subtitle={`${summary.unassigned || 0} unassigned`}
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CircleCheckBig" size={20} />}
            title="Active"
            value={summary.active || 0}
            subtitle="Ready for duty"
            color="emerald"
          />
          <StatCard
            icon={<IconMapper name="MapPin" size={20} />}
            title="On patrol"
            value={summary.on_patrol || 0}
            subtitle="Deployed right now"
            color="indigo"
          />
          <StatCard
            icon={<IconMapper name="TriangleAlert" size={20} />}
            title="Certifications due"
            value={summary.certifications_expiring || 0}
            subtitle={`Lapsing within ${EXPIRY_WINDOW_DAYS} days`}
            color="rose"
          />
        </StatGrid>

        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <div className="w-full space-y-1.5 sm:w-64">
                <Label htmlFor="dog-search">Search</Label>
                <Input
                  id="dog-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') applyFilters();
                  }}
                  placeholder="Name, breed or registration"
                />
              </div>

              <div className="w-full space-y-1.5 sm:w-48">
                <Label htmlFor="dog-filter-status">Status</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="dog-filter-status" />
                  <SelectContent>
                    <SelectItem value={ALL}>All statuses</SelectItem>
                    {statuses.map((option) => (
                      <SelectItem key={option} value={option}>
                        {dogStatusMeta(option).label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="w-full space-y-1.5 sm:w-52">
                <Label htmlFor="dog-filter-handler">Handler</Label>
                <Select value={handler} onValueChange={setHandler}>
                  <SelectTrigger id="dog-filter-handler" />
                  <SelectContent>
                    <SelectItem value={ALL}>Any handler</SelectItem>
                    <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
                    {handlers.map((option) => (
                      <SelectItem key={option.id} value={String(option.id)}>
                        {option.name ?? `Handler #${option.id}`}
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
              <IconMapper name="Dog" size={20} className="text-coin-500" />
              Roster
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {dogs.data.length === 0 ? (
              <EmptyState
                className="m-4"
                title={emptyTitle}
                description={emptyDescription}
                icon={<IconMapper name="Dog" size={28} />}
                action={emptyAction}
              />
            ) : (
              <>
                {/* Narrow viewports get one card per dog: a six column roster
                    does not survive a phone width. */}
                <ul className="divide-y divide-gray-200 dark:divide-gray-800 lg:hidden">
                  {dogs.data.map((dog) => {
                    const statusMeta = dogStatusMeta(dog.status);

                    return (
                      <li key={dog.id} className="space-y-3 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-medium text-gray-900 dark:text-gray-100">{dog.name}</p>
                            <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                              {[dog.breed, dog.registration_number].filter(Boolean).join(' · ') || 'No breed recorded'}
                            </p>
                          </div>
                          <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                        </div>

                        <dl className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Handler</dt>
                            <dd className="text-gray-900 dark:text-gray-100">{dog.handler ?? 'Unassigned'}</dd>
                          </div>
                          <div>
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Joined</dt>
                            <dd className="text-gray-900 dark:text-gray-100">{formatK9Date(dog.joined_at)}</dd>
                          </div>
                          <div className="col-span-2">
                            <dt className="text-xs text-gray-500 dark:text-gray-400">Certifications</dt>
                            <dd className="mt-0.5">
                              <CertificationCell dog={dog} />
                            </dd>
                          </div>
                        </dl>

                        <DogActions
                          dog={dog}
                          onEdit={(row) => setEditing(row)}
                          onCertify={(row) => setCertifying(row)}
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
                        <TableHead>Status</TableHead>
                        <TableHead>Certifications</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dogs.data.map((dog) => {
                        const statusMeta = dogStatusMeta(dog.status);

                        return (
                          <TableRow key={dog.id}>
                            <TableCell className="font-medium text-gray-900 dark:text-gray-100">
                              <span className="block max-w-xs truncate" title={dog.name}>
                                {dog.name}
                              </span>
                              <span className="block max-w-xs truncate text-xs text-gray-500 dark:text-gray-400">
                                {[dog.breed, dog.registration_number].filter(Boolean).join(' · ') ||
                                  'No breed recorded'}
                              </span>
                            </TableCell>
                            <TableCell className="text-gray-700 dark:text-gray-200">
                              {dog.handler ?? (
                                <span className="italic text-gray-400 dark:text-gray-500">Unassigned</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant={statusMeta.badge}>{statusMeta.label}</Badge>
                            </TableCell>
                            <TableCell className="max-w-xs">
                              <CertificationCell dog={dog} />
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-gray-700 dark:text-gray-200">
                              {formatK9Date(dog.joined_at)}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end">
                                <DogActions
                                  dog={dog}
                                  onEdit={(row) => setEditing(row)}
                                  onCertify={(row) => setCertifying(row)}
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
                  currentPage={dogs.current_page}
                  lastPage={dogs.last_page}
                  total={dogs.total}
                  perPage={dogs.per_page}
                  from={dogs.from ?? 0}
                  to={dogs.to ?? 0}
                  baseUrl={safeRoute('admin.business-dev.k9.dogs')}
                  filters={{
                    search: filters.search || undefined,
                    status: filters.status || undefined,
                    handler_id: filters.handler_id || undefined,
                  }}
                />
              </>
            )}
          </CardContent>
        </Card>
      </PageContainer>

      <DogFormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        handlers={handlers}
        statuses={statuses}
        sexes={sexes}
      />

      {editing ? (
        <DogFormDialog
          key={editing.id}
          open
          onOpenChange={(open) => {
            if (!open) setEditing(null);
          }}
          handlers={handlers}
          statuses={statuses}
          sexes={sexes}
          dog={editing}
        />
      ) : null}

      {certifying ? (
        <CertificationDialog
          key={certifying.id}
          open
          onOpenChange={(open) => {
            if (!open) setCertifying(null);
          }}
          dog={certifying}
          types={certificationTypes}
        />
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title={`Remove ${pendingDelete?.name ?? ''} from the roster?`}
        description="The dog and its certification records are deleted. Deployments already logged keep their history."
        confirmLabel="Remove dog"
        processing={deleteBusy}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
}
