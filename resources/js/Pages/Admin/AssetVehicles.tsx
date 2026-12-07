import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import IconMapper from '@/Components/IconMapper';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer, StatGrid } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { StatCard } from '@/Components/ui/StatCard';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import type { AssetPaginated, AssetPaginationLink } from './assets.types';
import { showConfirm } from '@/Components/ui/dialog-service';


interface Vehicle {
  id: number;
  tag: string;
  make?: string | null;
  model?: string | null;
  year?: number | null;
  status: string;
  odometer?: number | null;
  assigned_to?: number | null;
  notes?: string | null;
}
interface UserOpt {
  id: number;
  name: string;
}
interface Handover {
  id: number;
  asset_id: number;
  handed_to: number;
  handed_to_user?: { id: number; name: string };
  condition_out: string;
  serial?: string | null;
  color?: string | null;
  notes_out?: string | null;
}

const assetFieldClassName =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-coin-400 dark:focus:ring-coin-400';

const vehicleStatusBadgeClassName = (status: string) => {
  const s = (status || '').toLowerCase();
  if (s.includes('active') || s.includes('available')) {
    return 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200';
  }
  if (s.includes('maint') || s.includes('repair') || s.includes('service')) {
    return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200';
  }
  if (s.includes('inactive') || s.includes('disabled') || s.includes('retired')) {
    return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
  }
  return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200';
};

interface Props extends PageProps {
  vehicles?: AssetPaginated<Vehicle>;
  options?: { statuses: string[]; users: UserOpt[] };
  stats?: { total: number; active: number; maintenance: number; retired: number; assigned: number };
  openHandovers?: Record<number, Handover>;
  filters?: { q?: string | null; status?: string | null };
}

export default function AssetVehicles({ auth, vehicles, options, stats, openHandovers = {}, filters }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<Vehicle | null>(null);
  const [handoverTarget, setHandoverTarget] = useState<Vehicle | null>(null);
  const [returnTarget, setReturnTarget] = useState<{ asset: Vehicle; handover: Handover } | null>(null);
  const [query, setQuery] = useState(filters?.q ?? '');
  const [status, setStatus] = useState(filters?.status ?? '');
  const fileInput = useRef<HTMLInputElement>(null);
  const importForm = useForm<{ file: File | null }>({ file: null });
  const bulkForm = useForm<{ ids: number[]; status: string }>({
    ids: [],
    status: options?.statuses?.[0] ?? 'active',
  });
  const visibleIds = vehicles?.data?.map((vehicle) => vehicle.id) ?? [];
  const visiblePageKey = visibleIds.join(',');
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => bulkForm.data.ids.includes(id));
  const setBulkData = bulkForm.setData;

  useEffect(() => {
    setBulkData('ids', []);
  }, [visiblePageKey, setBulkData]);

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    router.get(
      safeRoute('assets.vehicles.index'),
      { q: query, status },
      { preserveState: true, preserveScroll: true, replace: true },
    );
  };
  const resetFilters = () => {
    setQuery('');
    setStatus('');
    router.get(safeRoute('assets.vehicles.index'), {}, { preserveState: true, preserveScroll: true, replace: true });
  };

  const submitImport = (event: React.FormEvent) => {
    event.preventDefault();
    importForm.post(safeRoute('assets.vehicles.import'), {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => {
        importForm.reset('file');
        if (fileInput.current) fileInput.current.value = '';
      },
    });
  };

  const submitBulkUpdate = (event: React.FormEvent) => {
    event.preventDefault();
    bulkForm.post(safeRoute('assets.vehicles.bulk-update'), {
      preserveScroll: true,
      onSuccess: () => bulkForm.reset('ids'),
    });
  };

  return (
    <AuthenticatedLayout header="Vehicles" user={auth.user}>
      <Head title="Vehicles" />
      <PageContainer>
        <PageHeader
          title="Vehicles"
          description="Manage fleet vehicles, availability and assignments."
          actions={
            <>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
              >
                New Vehicle
              </button>
            </>
          }
        />

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="Truck" size={20} />}
            title="Vehicles tracked"
            value={stats?.total ?? 0}
            subtitle="Across the fleet"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="CircleCheck" size={20} />}
            title="In service"
            value={stats?.active ?? 0}
            subtitle="Available for operations"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="Wrench" size={20} />}
            title="In maintenance"
            value={stats?.maintenance ?? 0}
            subtitle="Unavailable for dispatch"
            color="amber"
          />
          <StatCard
            icon={<IconMapper name="UserRound" size={20} />}
            title="Assigned"
            value={stats?.assigned ?? 0}
            subtitle="Currently assigned"
            color="purple"
          />
        </StatGrid>

        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Import vehicles in bulk</h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                CSV only, up to 500 records. Tags are required, and <code className="mx-1">assigned_to_id</code> uses a
                user ID. Blank status defaults to active.
              </p>
            </div>
            <a
              href={safeRoute('assets.vehicles.import-template')}
              className="text-sm font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
            >
              Download CSV template
            </a>
          </div>
          <form onSubmit={submitImport} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="vehicle-csv" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Vehicle CSV
              </label>
              <input
                id="vehicle-csv"
                ref={fileInput}
                type="file"
                accept=".csv,.txt,text/csv"
                required
                onChange={(event) => importForm.setData('file', event.target.files?.[0] ?? null)}
                className={assetFieldClassName}
              />
              {importForm.errors.file && <p className="mt-1 text-sm text-red-600">{importForm.errors.file}</p>}
            </div>
            <button
              type="submit"
              disabled={importForm.processing || !importForm.data.file}
              className="rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {importForm.processing ? 'Importing…' : 'Import CSV'}
            </button>
          </form>
        </section>

        <form
          onSubmit={applyFilters}
          className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-[minmax(0,1fr)_12rem_auto_auto]"
        >
          <label className="sr-only" htmlFor="vehicle-search">
            Search vehicles
          </label>
          <input
            id="vehicle-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tag, make, or model"
            className={assetFieldClassName}
          />
          <label className="sr-only" htmlFor="vehicle-status">
            Filter by status
          </label>
          <select
            id="vehicle-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className={assetFieldClassName}
          >
            <option value="">All statuses</option>
            {(options?.statuses ?? []).map((item) => (
              <option key={item} value={item}>
                {item.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800"
          >
            Apply filters
          </button>
          <button
            type="button"
            onClick={resetFilters}
            disabled={!query && !status}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Reset
          </button>
        </form>

        {bulkForm.data.ids.length > 0 && (
          <form
            onSubmit={submitBulkUpdate}
            className="flex flex-col gap-3 rounded-xl border border-coin-200 bg-coin-50 p-4 dark:border-coin-900 dark:bg-coin-950/30 sm:flex-row sm:items-end"
          >
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 sm:mr-auto">
              {bulkForm.data.ids.length} vehicle{bulkForm.data.ids.length === 1 ? '' : 's'} selected
            </p>
            <div>
              <label htmlFor="vehicle-bulk-status" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Set status
              </label>
              <select
                id="vehicle-bulk-status"
                value={bulkForm.data.status}
                onChange={(event) => bulkForm.setData('status', event.target.value)}
                className={assetFieldClassName}
              >
                {(options?.statuses ?? []).map((item) => (
                  <option key={item} value={item}>
                    {item.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
              {bulkForm.errors.status && <p className="mt-1 text-sm text-red-600">{bulkForm.errors.status}</p>}
            </div>
            <button
              type="submit"
              disabled={bulkForm.processing}
              className="rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 disabled:opacity-50"
            >
              {bulkForm.processing ? 'Updating…' : 'Apply'}
            </button>
            <button
              type="button"
              onClick={() => bulkForm.setData('ids', [])}
              className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            >
              Clear selection
            </button>
          </form>
        )}

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          <>
            {vehicles?.data?.length ? (
              <Table className="min-w-[980px] w-full text-sm">
                <TableHeader className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
                  <TableRow>
                    <TableHead className="w-10 px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label="Select all vehicles on this page"
                        checked={allVisibleSelected}
                        onChange={(event) => {
                          const ids = event.target.checked
                            ? Array.from(new Set([...bulkForm.data.ids, ...visibleIds]))
                            : bulkForm.data.ids.filter((id) => !visibleIds.includes(id));
                          bulkForm.setData('ids', ids);
                        }}
                        className="rounded border-gray-300 text-coin-700 focus:ring-coin-600"
                      />
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Tag
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Make/Model
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Year
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Status
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Odometer
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Handover
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
                  {vehicles.data.map((v) => (
                    <TableRow key={v.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <TableCell className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${v.tag}`}
                          checked={bulkForm.data.ids.includes(v.id)}
                          onChange={(event) => {
                            const ids = event.target.checked
                              ? [...bulkForm.data.ids, v.id]
                              : bulkForm.data.ids.filter((id) => id !== v.id);
                            bulkForm.setData('ids', ids);
                          }}
                          className="rounded border-gray-300 text-coin-700 focus:ring-coin-600"
                        />
                      </TableCell>
                      <TableCell className="px-4 py-2 text-gray-900 dark:text-gray-100">{v.tag}</TableCell>
                      <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">
                        {[v.make, v.model].filter(Boolean).join(' ') || '—'}
                      </TableCell>
                      <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{v.year || '—'}</TableCell>
                      <TableCell className="px-4 py-2">
                        <span className={`px-2 py-1 rounded text-xs ${vehicleStatusBadgeClassName(v.status)}`}>
                          {v.status}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{v.odometer ?? '—'}</TableCell>
                      <TableCell className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                        {openHandovers[v.id] ? (
                          <div className="flex flex-col gap-1">
                            <span className="inline-flex items-center gap-2 text-amber-500">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              Out with {openHandovers[v.id].handed_to_user?.name || 'Officer'}
                            </span>
                            <button
                              onClick={() => setReturnTarget({ asset: v, handover: openHandovers[v.id] })}
                              className="text-xs inline-flex items-center gap-1 text-amber-600 hover:text-amber-700 dark:text-amber-300 dark:hover:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1 -ml-2"
                            >
                              Record return
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setHandoverTarget(v)}
                            className="inline-flex items-center rounded-lg bg-coin-700 px-3 py-1 text-xs font-medium text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
                          >
                            Handover
                          </button>
                        )}
                      </TableCell>
                      <TableCell className="px-4 py-2 text-right">
                        <div className="inline-flex gap-2">
                          <button
                            onClick={() => {
                              setSelected(v);
                              setEditOpen(true);
                            }}
                            className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              if (await showConfirm('Delete vehicle?')) router.delete(safeRoute('assets.vehicles.destroy', v.id));
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
                          >
                            Delete
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <EmptyState
                title={query || status ? 'No vehicles match these filters' : 'No vehicles yet'}
                description={
                  query || status
                    ? 'Adjust your search or status filter, or reset the filters to see the full fleet.'
                    : 'Add a vehicle to begin tracking fleet status and assignments.'
                }
                icon={<span aria-hidden="true">▰</span>}
                action={
                  <button
                    type="button"
                    onClick={() => setCreateOpen(true)}
                    className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
                  >
                    New Vehicle
                  </button>
                }
              />
            )}
          </>
          {(vehicles?.meta?.last_page ?? 1) > 1 && (
            <div className="bg-gray-50 dark:bg-gray-950 px-4 py-3 flex flex-wrap justify-center gap-2 border-t border-gray-200 dark:border-gray-800">
              {(vehicles?.links ?? []).map((link: AssetPaginationLink, idx: number) => (
                <Link
                  key={idx}
                  href={link.url || '#'}
                  className={`rounded px-3 py-1 text-xs ${link.active ? 'bg-coin-700 text-white dark:bg-coin-600' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'}`}
                  dangerouslySetInnerHTML={{ __html: link.label }}
                />
              ))}
            </div>
          )}
        </div>

        <VehicleModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          statuses={options?.statuses || []}
          users={options?.users || []}
        />
        {selected && (
          <VehicleModal
            open={editOpen}
            onClose={() => {
              setEditOpen(false);
              setSelected(null);
            }}
            statuses={options?.statuses || []}
            users={options?.users || []}
            vehicle={selected}
          />
        )}
        {handoverTarget && (
          <HandoverModal
            open={!!handoverTarget}
            onClose={() => setHandoverTarget(null)}
            asset={handoverTarget}
            users={options?.users || []}
          />
        )}
        {returnTarget && (
          <ReturnModal
            open={!!returnTarget}
            onClose={() => setReturnTarget(null)}
            asset={returnTarget.asset}
            handover={returnTarget.handover}
          />
        )}
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function VehicleModal({
  open,
  onClose,
  statuses,
  users,
  vehicle,
}: {
  open: boolean;
  onClose: () => void;
  statuses: string[];
  users: UserOpt[];
  vehicle?: Vehicle;
}) {
  const { data, setData, post, put, processing, errors, reset } = useForm<{
    tag: string;
    make: string;
    model: string;
    year: string;
    status: string;
    odometer: string;
    assigned_to: number | '';
    notes: string;
  }>({
    tag: vehicle?.tag || '',
    make: vehicle?.make || '',
    model: vehicle?.model || '',
    year: vehicle?.year ? String(vehicle.year) : '',
    status: vehicle?.status || statuses[0] || 'active',
    odometer: vehicle?.odometer ? String(vehicle.odometer) : '',
    assigned_to: vehicle?.assigned_to ?? '',
    notes: vehicle?.notes || '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (vehicle) {
      put(safeRoute('assets.vehicles.update', vehicle.id), {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    } else {
      post(safeRoute('assets.vehicles.store'), {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    }
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
          {vehicle ? 'Edit Vehicle' : 'New Vehicle'}
        </h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tag</label>
            <input className={assetFieldClassName} value={data.tag} onChange={(e) => setData('tag', e.target.value)} />
            {errors.tag && <p className="text-sm text-red-600">{errors.tag}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Make</label>
            <input
              className={assetFieldClassName}
              value={data.make}
              onChange={(e) => setData('make', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Model</label>
            <input
              className={assetFieldClassName}
              value={data.model}
              onChange={(e) => setData('model', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Year</label>
            <input
              type="number"
              className={assetFieldClassName}
              value={data.year}
              onChange={(e) => setData('year', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Odometer</label>
            <input
              type="number"
              className={assetFieldClassName}
              value={data.odometer}
              onChange={(e) => setData('odometer', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
            <select
              className={assetFieldClassName}
              value={data.status}
              onChange={(e) => setData('status', e.target.value)}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assigned to</label>
            <select
              className={assetFieldClassName}
              value={data.assigned_to}
              onChange={(e) => setData('assigned_to', e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Unassigned</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              className={assetFieldClassName}
              rows={3}
              value={data.notes}
              onChange={(e) => setData('notes', e.target.value)}
            />
          </div>
          <div className="sm:col-span-2 flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-800 disabled:bg-gray-400 dark:disabled:bg-gray-700 sm:w-auto"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function HandoverModal({
  open,
  onClose,
  asset,
  users,
}: {
  open: boolean;
  onClose: () => void;
  asset: Vehicle;
  users: UserOpt[];
}) {
  const { data, setData, post, processing, errors, reset } = useForm<{
    asset_type: 'vehicle';
    asset_id: number;
    handed_to: number | '';
    condition_out: string;
    serial: string;
    color: string;
    notes_out: string;
  }>({
    asset_type: 'vehicle',
    asset_id: asset.id,
    handed_to: '',
    condition_out: '',
    serial: '',
    color: '',
    notes_out: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('assets.handovers.store'), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Handover Vehicle</h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form onSubmit={submit} className="space-y-4">
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <div className="font-semibold text-gray-900 dark:text-gray-100">
              {[asset.make, asset.model].filter(Boolean).join(' ') || 'Vehicle'}
            </div>
            <div className="text-gray-600 dark:text-gray-400">Tag: {asset.tag}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hand over to</label>
            <select
              className={assetFieldClassName}
              value={data.handed_to}
              onChange={(e) => setData('handed_to', e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select person</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
            {errors.handed_to && <p className="text-sm text-red-600 mt-1">{errors.handed_to}</p>}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Condition (out)</label>
              <input
                className={assetFieldClassName}
                value={data.condition_out}
                onChange={(e) => setData('condition_out', e.target.value)}
                required
              />
              {errors.condition_out && <p className="text-sm text-red-600 mt-1">{errors.condition_out}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Serial</label>
              <input
                className={assetFieldClassName}
                value={data.serial}
                onChange={(e) => setData('serial', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
              <input
                className={assetFieldClassName}
                value={data.color}
                onChange={(e) => setData('color', e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <textarea
                className={assetFieldClassName}
                rows={3}
                value={data.notes_out}
                onChange={(e) => setData('notes_out', e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-800 disabled:bg-gray-400 dark:disabled:bg-gray-700 sm:w-auto"
            >
              Handover
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function ReturnModal({
  open,
  onClose,
  asset,
  handover,
}: {
  open: boolean;
  onClose: () => void;
  asset: Vehicle;
  handover: Handover;
}) {
  const { data, setData, post, processing, errors, reset } = useForm<{ condition_in: string; notes_in: string }>({
    condition_in: '',
    notes_in: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('assets.handovers.return', handover.id), {
      preserveScroll: true,
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const handleClose = () => {
    if (!processing) onClose();
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Record Return</h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900 space-y-4">
        <div className="text-sm text-gray-700 dark:text-gray-300">
          <div className="font-semibold text-gray-900 dark:text-gray-100">
            {[asset.make, asset.model].filter(Boolean).join(' ') || 'Vehicle'}
          </div>
          <div className="text-gray-600 dark:text-gray-400">Tag: {asset.tag}</div>
          <div className="text-gray-600 dark:text-gray-400">
            Issued to: {handover.handed_to_user?.name || 'Officer'}
          </div>
          <div className="text-gray-600 dark:text-gray-400">Condition out: {handover.condition_out || '—'}</div>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Condition on return
            </label>
            <input
              className={assetFieldClassName}
              value={data.condition_in}
              onChange={(e) => setData('condition_in', e.target.value)}
              required
            />
            {errors.condition_in && <p className="text-sm text-red-600 mt-1">{errors.condition_in}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              className={assetFieldClassName}
              rows={3}
              value={data.notes_in}
              onChange={(e) => setData('notes_in', e.target.value)}
            />
          </div>
          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-100 hover:bg-gray-300 dark:hover:bg-gray-600"
              disabled={processing}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={processing}
              className="w-full rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-800 disabled:bg-gray-400 dark:disabled:bg-gray-700 sm:w-auto"
            >
              Record return
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
