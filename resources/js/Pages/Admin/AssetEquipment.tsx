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


interface Equipment {
  id: number;
  tag: string;
  name: string;
  category?: string | null;
  status: string;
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
interface CategoryStat {
  category: string | null;
  total: number;
  active: number;
  assigned: number;
}

const assetFieldClassName =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-coin-400 dark:focus:ring-coin-400';

const equipmentStatusBadgeClassName = (status: string) => {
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
  equipment?: AssetPaginated<Equipment>;
  options?: { statuses: string[]; users: UserOpt[]; categories: string[] };
  stats?: { total: number; active: number; assigned: number; category_count: number };
  categoryStats?: CategoryStat[];
  openHandovers?: Record<number, Handover>;
  filters?: { category?: string | null; q?: string | null; status?: string | null };
}

export default function AssetEquipment({
  auth,
  equipment,
  options,
  stats,
  categoryStats = [],
  openHandovers = {},
  filters,
}: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [handoverTarget, setHandoverTarget] = useState<Equipment | null>(null);
  const [returnTarget, setReturnTarget] = useState<{ asset: Equipment; handover: Handover } | null>(null);
  const [query, setQuery] = useState(filters?.q ?? '');
  const [status, setStatus] = useState(filters?.status ?? '');
  const fileInput = useRef<HTMLInputElement>(null);
  const importForm = useForm<{ file: File | null }>({ file: null });
  const bulkForm = useForm<{ ids: number[]; action: 'status' | 'category'; value: string }>({
    ids: [],
    action: 'status',
    value: options?.statuses?.[0] ?? 'active',
  });
  const visibleIds = equipment?.data?.map((item) => item.id) ?? [];
  const visiblePageKey = visibleIds.join(',');
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => bulkForm.data.ids.includes(id));
  const setBulkData = bulkForm.setData;
  const hasFilters = Boolean(filters?.category || filters?.q || filters?.status);

  useEffect(() => {
    setBulkData('ids', []);
  }, [visiblePageKey, setBulkData]);

  const applyFilters = (event: React.FormEvent) => {
    event.preventDefault();
    router.get(
      safeRoute('assets.equipment.index'),
      { category: filters?.category ?? '', q: query, status },
      { preserveState: true, preserveScroll: true, replace: true },
    );
  };
  const resetFilters = () => {
    setQuery('');
    setStatus('');
    router.get(safeRoute('assets.equipment.index'), {}, { preserveState: true, preserveScroll: true, replace: true });
  };

  const submitImport = (event: React.FormEvent) => {
    event.preventDefault();
    importForm.post(safeRoute('assets.equipment.import'), {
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
    bulkForm.post(safeRoute('assets.equipment.bulk-update'), {
      preserveScroll: true,
      onSuccess: () => bulkForm.reset('ids'),
    });
  };

  return (
    <AuthenticatedLayout header="Equipment" user={auth.user}>
      <Head title="Equipment" />
      <PageContainer>
        <PageHeader
          title="Equipment"
          description="Track equipment inventory, status and assigned custodians."
          actions={
            <>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
              >
                New Equipment
              </button>
            </>
          }
        />

        <StatGrid columns={4}>
          <StatCard
            icon={<IconMapper name="Package" size={20} />}
            title="Equipment tracked"
            value={stats?.total ?? 0}
            subtitle="Across all categories"
            color="blue"
          />
          <StatCard
            icon={<IconMapper name="PackageCheck" size={20} />}
            title="In service"
            value={stats?.active ?? 0}
            subtitle="Active inventory"
            color="cyan"
          />
          <StatCard
            icon={<IconMapper name="UserRound" size={20} />}
            title="Assigned"
            value={stats?.assigned ?? 0}
            subtitle="Currently assigned"
            color="purple"
          />
          <StatCard
            icon={<IconMapper name="Tags" size={20} />}
            title="Categories"
            value={stats?.category_count ?? 0}
            subtitle="Distinct inventory categories"
            color="slate"
          />
        </StatGrid>

        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">Import equipment in bulk</h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                CSV only, up to 500 records. Tags and names are required; categories are free-form, and
                <code className="mx-1">assigned_to_id</code> uses a user ID. Blank status defaults to active.
              </p>
            </div>
            <a
              href={safeRoute('assets.equipment.import-template')}
              className="text-sm font-medium text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
            >
              Download CSV template
            </a>
          </div>
          <form onSubmit={submitImport} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label htmlFor="equipment-csv" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Equipment CSV
              </label>
              <input
                id="equipment-csv"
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
          <label className="sr-only" htmlFor="equipment-search">
            Search equipment
          </label>
          <input
            id="equipment-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tag, name, or category"
            className={assetFieldClassName}
          />
          <label className="sr-only" htmlFor="equipment-status">
            Filter by status
          </label>
          <select
            id="equipment-status"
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
            disabled={!hasFilters && !query && !status}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            Reset
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <Link
            href={safeRoute('assets.equipment.index', { q: query, status })}
            className={`rounded-full border px-3 py-1.5 text-xs ${!filters?.category ? 'border-coin-700 bg-coin-700 text-white dark:border-coin-600 dark:bg-coin-600' : 'border-gray-300 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'}`}
          >
            All
          </Link>
          {categoryStats
            .filter((item) => item.category !== null && item.category !== '')
            .map((item) => (
              <Link
                key={item.category ?? ''}
                href={safeRoute('assets.equipment.index', { category: item.category, q: query, status })}
                className={`rounded-full border px-3 py-1.5 text-xs ${filters?.category === item.category ? 'border-coin-700 bg-coin-700 text-white dark:border-coin-600 dark:bg-coin-600' : 'border-gray-300 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'}`}
              >
                {item.category} <span className="ml-1 opacity-75">{item.total}</span>
              </Link>
            ))}
        </div>

        {bulkForm.data.ids.length > 0 && (
          <form
            onSubmit={submitBulkUpdate}
            className="flex flex-col gap-3 rounded-xl border border-coin-200 bg-coin-50 p-4 dark:border-coin-900 dark:bg-coin-950/30 sm:flex-row sm:items-end"
          >
            <p className="text-sm font-medium text-gray-800 dark:text-gray-200 sm:mr-auto">
              {bulkForm.data.ids.length} item{bulkForm.data.ids.length === 1 ? '' : 's'} selected
            </p>
            <div>
              <label htmlFor="equipment-bulk-action" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Bulk action
              </label>
              <select
                id="equipment-bulk-action"
                value={bulkForm.data.action}
                onChange={(event) => {
                  const action = event.target.value as 'status' | 'category';
                  bulkForm.setData('action', action);
                  bulkForm.setData('value', action === 'status' ? options?.statuses?.[0] ?? 'active' : '');
                }}
                className={assetFieldClassName}
              >
                <option value="status">Change status</option>
                <option value="category">Change category</option>
              </select>
            </div>
            <div>
              <label htmlFor="equipment-bulk-value" className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                {bulkForm.data.action === 'status' ? 'New status' : 'New category'}
              </label>
              {bulkForm.data.action === 'status' ? (
                <select
                  id="equipment-bulk-value"
                  value={bulkForm.data.value}
                  onChange={(event) => bulkForm.setData('value', event.target.value)}
                  className={assetFieldClassName}
                >
                  {(options?.statuses ?? []).map((item) => (
                    <option key={item} value={item}>
                      {item.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="equipment-bulk-value"
                  list="equipment-category-suggestions"
                  value={bulkForm.data.value}
                  onChange={(event) => bulkForm.setData('value', event.target.value)}
                  placeholder="Type a category; blank clears it"
                  className={assetFieldClassName}
                />
              )}
              {bulkForm.errors.value && <p className="mt-1 text-sm text-red-600">{bulkForm.errors.value}</p>}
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
        <datalist id="equipment-category-suggestions">
          {(options?.categories ?? []).map((category) => (
            <option key={category} value={category} />
          ))}
        </datalist>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          <>
            {equipment?.data?.length ? (
              <Table className="min-w-[860px] w-full text-sm">
                <TableHeader className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
                  <TableRow>
                    <TableHead className="w-10 px-3 py-2">
                      <input
                        type="checkbox"
                        aria-label="Select all equipment on this page"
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
                      Name
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Category
                    </TableHead>
                    <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                      Status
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
                  {equipment.data.map((item) => (
                    <TableRow key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <TableCell className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.name}`}
                          checked={bulkForm.data.ids.includes(item.id)}
                          onChange={(event) => {
                            const ids = event.target.checked
                              ? [...bulkForm.data.ids, item.id]
                              : bulkForm.data.ids.filter((id) => id !== item.id);
                            bulkForm.setData('ids', ids);
                          }}
                          className="rounded border-gray-300 text-coin-700 focus:ring-coin-600"
                        />
                      </TableCell>
                      <TableCell className="px-4 py-2 text-gray-900 dark:text-gray-100">{item.tag}</TableCell>
                      <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{item.name}</TableCell>
                      <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">
                        {item.category || '—'}
                      </TableCell>
                      <TableCell className="px-4 py-2">
                        <span className={`px-2 py-1 rounded text-xs ${equipmentStatusBadgeClassName(item.status)}`}>
                          {item.status}
                        </span>
                      </TableCell>
                      <TableCell className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300">
                        {openHandovers[item.id] ? (
                          <div className="flex flex-col gap-1">
                            <span className="inline-flex items-center gap-2 text-amber-500">
                              <span className="h-2 w-2 rounded-full bg-amber-500" />
                              Out with {openHandovers[item.id].handed_to_user?.name || 'Officer'}
                            </span>
                            <button
                              onClick={() => setReturnTarget({ asset: item, handover: openHandovers[item.id] })}
                              className="text-xs inline-flex items-center gap-1 text-amber-600 hover:text-amber-700 dark:text-amber-300 dark:hover:text-amber-200 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1 -ml-2"
                            >
                              Record return
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setHandoverTarget(item)}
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
                              setSelected(item);
                              setEditOpen(true);
                            }}
                            className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
                          >
                            Edit
                          </button>
                          <button
                            onClick={async () => {
                              if (await showConfirm('Delete equipment?'))
                                router.delete(safeRoute('assets.equipment.destroy', item.id));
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
                title={hasFilters ? 'No equipment matches these filters' : 'No equipment yet'}
                description={
                  hasFilters
                    ? 'Adjust your search or filters, or reset them to see the full inventory.'
                    : 'Add equipment to build a searchable inventory and track assignments.'
                }
                icon={<span aria-hidden="true">▱</span>}
                action={
                  hasFilters ? (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
                    >
                      Reset filters
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCreateOpen(true)}
                      className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
                    >
                      New Equipment
                    </button>
                  )
                }
              />
            )}
          </>
          {(equipment?.meta?.last_page ?? 1) > 1 && (
            <div className="bg-gray-50 dark:bg-gray-950 px-4 py-3 flex flex-wrap justify-center gap-2 border-t border-gray-200 dark:border-gray-800">
              {(equipment?.links ?? []).map((link: AssetPaginationLink, idx: number) => (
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

        <EquipmentModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          statuses={options?.statuses || []}
          users={options?.users || []}
          categories={options?.categories || []}
        />
        {selected && (
          <EquipmentModal
            open={editOpen}
            onClose={() => {
              setEditOpen(false);
              setSelected(null);
            }}
            statuses={options?.statuses || []}
            users={options?.users || []}
            categories={options?.categories || []}
            equipment={selected}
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

function EquipmentModal({
  open,
  onClose,
  statuses,
  users,
  categories,
  equipment,
}: {
  open: boolean;
  onClose: () => void;
  statuses: string[];
  users: UserOpt[];
  categories: string[];
  equipment?: Equipment;
}) {
  const { data, setData, post, put, processing, errors, reset } = useForm<{
    tag: string;
    name: string;
    category: string;
    status: string;
    assigned_to: number | '';
    notes: string;
  }>({
    tag: equipment?.tag || '',
    name: equipment?.name || '',
    category: equipment?.category || '',
    status: equipment?.status || statuses[0] || 'active',
    assigned_to: equipment?.assigned_to ?? '',
    notes: equipment?.notes || '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (equipment) {
      put(safeRoute('assets.equipment.update', equipment.id), {
        onSuccess: () => {
          reset();
          onClose();
        },
      });
    } else {
      post(safeRoute('assets.equipment.store'), {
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
          {equipment ? 'Edit Equipment' : 'New Equipment'}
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
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
            <input
              className={assetFieldClassName}
              value={data.name}
              onChange={(e) => setData('name', e.target.value)}
            />
            {errors.name && <p className="text-sm text-red-600">{errors.name}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
            <input
              className={assetFieldClassName}
              list={`equipment-category-options-${equipment?.id ?? 'new'}`}
              value={data.category}
              onChange={(e) => setData('category', e.target.value)}
              placeholder="Choose an existing category or type a new one"
            />
            <datalist id={`equipment-category-options-${equipment?.id ?? 'new'}`}>
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
            {errors.category && <p className="mt-1 text-sm text-red-600">{errors.category}</p>}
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
  asset: Equipment;
  users: UserOpt[];
}) {
  const { data, setData, post, processing, errors, reset } = useForm<{
    asset_type: 'equipment';
    asset_id: number;
    handed_to: number | '';
    condition_out: string;
    serial: string;
    color: string;
    notes_out: string;
  }>({
    asset_type: 'equipment',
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
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Handover Equipment</h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form onSubmit={submit} className="space-y-4">
          <div className="text-sm text-gray-700 dark:text-gray-300">
            <div className="font-semibold text-gray-900 dark:text-gray-100">{asset.name}</div>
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
  asset: Equipment;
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
          <div className="font-semibold text-gray-900 dark:text-gray-100">{asset.name}</div>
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
