import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Modal from '@/Components/Modal';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';
import type { AssetPaginated, AssetPaginationLink } from './assets.types';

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

const assetFieldClassName =
  'w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 p-2 focus:border-red-500 focus:ring-1 focus:ring-red-500';

const equipmentStatusBadgeClassName = (status: string) => {
  const s = (status || '').toLowerCase();
  if (s.includes('active') || s.includes('available')) {
    return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200';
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
  options?: { statuses: string[]; users: UserOpt[] };
  openHandovers?: Record<number, Handover>;
  filters?: { category?: string | null };
}

export default function AssetEquipment({ auth, equipment, options, openHandovers = {}, filters }: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [handoverTarget, setHandoverTarget] = useState<Equipment | null>(null);
  const [returnTarget, setReturnTarget] = useState<{ asset: Equipment; handover: Handover } | null>(null);

  return (
    <AuthenticatedLayout header="Equipment" user={auth.user}>
      <Head title="Equipment" />
      <PageContainer>
        <PageHeader
          title="Equipment"
          description="Track equipment inventory, status and assigned custodians."
          actions={
            <>
              <Link
                href={safeRoute('assets.index')}
                className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
              >
                Assets
              </Link>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
              >
                New Equipment
              </button>
            </>
          }
        />

        <div className="flex flex-wrap gap-2">
          <Link
            href={safeRoute('assets.equipment.index')}
            className={`px-3 py-1.5 rounded-full text-xs border ${!filters?.category ? 'bg-red-600 text-white border-red-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-700'}`}
          >
            All
          </Link>
          <Link
            href={safeRoute('assets.equipment.index', { category: 'uniform' })}
            className={`px-3 py-1.5 rounded-full text-xs border ${filters?.category === 'uniform' ? 'bg-red-600 text-white border-red-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-700'}`}
          >
            Uniforms
          </Link>
          <Link
            href={safeRoute('assets.equipment.index', { category: 'weapon' })}
            className={`px-3 py-1.5 rounded-full text-xs border ${filters?.category === 'weapon' ? 'bg-red-600 text-white border-red-600' : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 border-gray-300 dark:border-gray-700'}`}
          >
            Weapons
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          <>
            {equipment?.data?.length ? (
              <Table className="min-w-[860px] w-full text-sm">
                <TableHeader className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
                  <TableRow>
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
                            className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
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
                            className="text-gray-700 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Delete equipment?'))
                                router.delete(safeRoute('assets.equipment.destroy', item.id));
                            }}
                            className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950 rounded-md px-2 py-1"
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
                title={filters?.category ? 'No equipment matches this category' : 'No equipment yet'}
                description={
                  filters?.category
                    ? 'Try another category or return to the full equipment list.'
                    : 'Add equipment to build a searchable inventory and track assignments.'
                }
                icon={<span aria-hidden="true">▱</span>}
                action={
                  filters?.category ? (
                    <Link
                      href={safeRoute('assets.equipment.index')}
                      className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
                    >
                      Clear category
                    </Link>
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
                  className={`px-3 py-1 rounded text-xs ${link.active ? 'bg-red-600 text-white' : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'}`}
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
  equipment,
}: {
  open: boolean;
  onClose: () => void;
  statuses: string[];
  users: UserOpt[];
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
              value={data.category}
              onChange={(e) => setData('category', e.target.value)}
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
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:bg-gray-400 dark:disabled:bg-gray-700"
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
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:bg-gray-400 dark:disabled:bg-gray-700"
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
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700 disabled:bg-gray-400 dark:disabled:bg-gray-700"
            >
              Record return
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
