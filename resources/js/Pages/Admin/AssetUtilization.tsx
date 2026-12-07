import React, { useMemo, useState } from 'react';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { EmptyState } from '@/Components/ui/empty-state';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import { safeRoute } from '@/utils/route';
import type { AssetLogPageProps, AssetPaginationLink, AssetUtilizationLog, AssetVehicleOption } from './assets.types';

const assetFieldClassName =
  'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-coin-400 dark:focus:ring-coin-400';

export default function AssetUtilization() {
  const { auth, logs, vehicles, filters } = usePage<AssetLogPageProps<AssetUtilizationLog>>().props;
  const [vehicleId, setVehicleId] = useState<number>(filters?.vehicle_id || 0);
  const [perPage, setPerPage] = useState<number>(filters?.perPage || 15);
  const [openCreate, setOpenCreate] = useState(false);
  const rows = useMemo(() => (Array.isArray(logs) ? logs : (logs?.data ?? [])), [logs]);
  const links: AssetPaginationLink[] = Array.isArray(logs) ? [] : (logs?.links ?? []);

  const doFilter = () =>
    router.get(
      safeRoute('assets.utilization.index'),
      { vehicle_id: vehicleId, perPage },
      { preserveState: true, preserveScroll: true, replace: true },
    );
  const reset = () => {
    setVehicleId(0);
    setPerPage(15);
    router.get(safeRoute('assets.utilization.index'), {}, { preserveState: false });
  };

  return (
    <AuthenticatedLayout header="Utilization" user={auth.user}>
      <Head title="Utilization" />
      <PageContainer>
        <PageHeader
          title="Vehicle Utilization"
          description="Log hours and kilometers by vehicle, shift and site."
          actions={
            <>
              <a
                href={safeRoute('assets.utilization.export', { vehicle_id: vehicleId })}
                className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
              >
                Export CSV
              </a>
              <button
                onClick={() => setOpenCreate(true)}
                className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
              >
                New Log
              </button>
            </>
          }
        />

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label className="space-y-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              Vehicle
              <select
                value={vehicleId}
                onChange={(e) => setVehicleId(parseInt(e.target.value))}
                className={assetFieldClassName}
              >
                <option value={0}>All Vehicles</option>
                {(vehicles || []).map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.tag} {v.make || ''} {v.model || ''}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm font-medium text-gray-700 dark:text-gray-300">
              Rows per page
              <select
                value={perPage}
                onChange={(e) => setPerPage(parseInt(e.target.value))}
                className={assetFieldClassName}
              >
                {[15, 25, 50].map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end lg:col-span-2">
              <button
                onClick={doFilter}
                className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
              >
                Filter
              </button>
              <button
                onClick={reset}
                className="inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
          {rows.length ? (
            <Table className="min-w-[980px] w-full text-sm">
              <TableHeader className="bg-gray-50 dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800">
                <TableRow>
                  <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                    Date
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                    Vehicle
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                    Hours
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                    Km
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                    Shift
                  </TableHead>
                  <TableHead className="px-3 sm:px-4 py-2 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wide">
                    Site
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-gray-200 dark:divide-gray-800">
                {rows.map((r) => (
                  <TableRow key={r.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <TableCell className="px-4 py-2 text-gray-900 dark:text-gray-100">{r.date}</TableCell>
                    <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">
                      {r.vehicle?.tag || '-'} {r.vehicle?.name ? `• ${r.vehicle.name}` : ''}
                    </TableCell>
                    <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{r.hours ?? '-'}</TableCell>
                    <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{r.kilometers ?? '-'}</TableCell>
                    <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{r.shift || '-'}</TableCell>
                    <TableCell className="px-4 py-2 text-gray-700 dark:text-gray-300">{r.site || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <EmptyState
              title={vehicleId ? 'No utilization logs match this vehicle' : 'No utilization logs yet'}
              description={
                vehicleId
                  ? 'Choose another vehicle or clear the filter to see all utilization activity.'
                  : 'Create a utilization log to understand how vehicles are used across shifts and sites.'
              }
              action={
                vehicleId ? (
                  <button
                    type="button"
                    onClick={reset}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
                  >
                    Clear filters
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOpenCreate(true)}
                    className="rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-900"
                  >
                    New Utilization Log
                  </button>
                )
              }
            />
          )}
          {!Array.isArray(logs) && (logs?.meta?.last_page ?? 1) > 1 && (
            <div className="bg-gray-50 dark:bg-gray-950 px-4 py-3 flex flex-wrap justify-center gap-2 border-t border-gray-200 dark:border-gray-800">
              {links.map((link, idx) => (
                <a
                  key={idx}
                  href={link.url || '#'}
                  className={`rounded px-3 py-1 text-xs ${link.active ? 'bg-coin-700 text-white dark:bg-coin-600' : 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-300 dark:hover:bg-gray-800'}`}
                  dangerouslySetInnerHTML={{ __html: link.label }}
                />
              ))}
            </div>
          )}
        </div>

        <CreateUtilizationModal open={openCreate} onClose={() => setOpenCreate(false)} vehicles={vehicles || []} />
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function CreateUtilizationModal({
  open,
  onClose,
  vehicles,
}: {
  open: boolean;
  onClose: () => void;
  vehicles: AssetVehicleOption[];
}) {
  const { data, setData, post, processing, reset, errors } = useForm<{
    vehicle_id: number | '';
    date: string;
    hours: string;
    kilometers: string;
    shift: string;
    site: string;
  }>({
    vehicle_id: '',
    date: '',
    hours: '',
    kilometers: '',
    shift: '',
    site: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('assets.utilization.store'), {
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
    <div className={`fixed inset-0 z-50 ${open ? 'block' : 'hidden'}`}>
      <div className="fixed inset-0 bg-black/40" onClick={handleClose} />
      <div className="fixed inset-x-0 bottom-0 md:inset-0 md:m-auto md:max-w-xl bg-white dark:bg-gray-900 rounded-t-2xl md:rounded-2xl shadow-lg">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">New Utilization Log</div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            ✕
          </button>
        </div>
        <form onSubmit={submit} className="px-6 py-4 grid grid-cols-1 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vehicle</label>
            <select
              required
              className={assetFieldClassName}
              value={data.vehicle_id}
              onChange={(e) => setData('vehicle_id', e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">Select vehicle…</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.tag} {v.make || ''} {v.model || ''}
                </option>
              ))}
            </select>
            {errors.vehicle_id && <p className="text-xs text-red-600 mt-1">{errors.vehicle_id}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
            <input
              type="date"
              required
              className={assetFieldClassName}
              value={data.date}
              onChange={(e) => setData('date', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Hours</label>
              <input
                type="number"
                step="0.01"
                className={assetFieldClassName}
                value={data.hours}
                onChange={(e) => setData('hours', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Kilometers</label>
              <input
                type="number"
                className={assetFieldClassName}
                value={data.kilometers}
                onChange={(e) => setData('kilometers', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Shift</label>
              <input
                className={assetFieldClassName}
                value={data.shift}
                onChange={(e) => setData('shift', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Site</label>
              <input
                className={assetFieldClassName}
                value={data.site}
                onChange={(e) => setData('site', e.target.value)}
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
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
