import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card } from '@/Components/ui/card';
import { EmptyState } from '@/Components/ui/empty-state';
import Modal from '@/Components/Modal';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import type { PageProps } from '@/types';
import { safeRoute } from '@/utils/route';

const assetFieldClassName =
  'w-full rounded-md border border-gray-300 bg-white p-2 text-gray-900 focus:border-coin-600 focus:ring-1 focus:ring-coin-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:focus:border-coin-400 dark:focus:ring-coin-400';

interface VehicleOpt {
  id: number;
  tag: string;
  make?: string | null;
  model?: string | null;
}
interface DriverOpt {
  id: number;
  name: string;
}
interface SiteOpt {
  id: number;
  name: string;
}
interface OpenDispatch {
  id: number;
  vehicle: VehicleOpt;
  driver: DriverOpt;
  odometer_out?: number | null;
  fuel_level_out?: number | null;
  origin_site_id?: number | null;
  destination_site_id?: number | null;
  dispatched_at?: string | null;
  purpose?: string | null;
}
interface RecentDispatch {
  id: number;
  vehicle: VehicleOpt;
  driver: DriverOpt;
  status: string;
  dispatched_at?: string | null;
  returned_at?: string | null;
}

interface Props extends PageProps {
  openDispatches: OpenDispatch[];
  recentDispatches: RecentDispatch[];
  vehicles: VehicleOpt[];
  drivers: DriverOpt[];
  sites: SiteOpt[];
}

export default function AssetDispatches({
  auth,
  openDispatches = [],
  recentDispatches = [],
  vehicles = [],
  drivers = [],
  sites = [],
}: Props) {
  const [createOpen, setCreateOpen] = useState(false);
  const [returnTarget, setReturnTarget] = useState<OpenDispatch | null>(null);

  return (
    <AuthenticatedLayout header="Vehicle Dispatches" user={auth.user}>
      <Head title="Vehicle Dispatches" />
      <PageContainer>
        <PageHeader
          title="Vehicle Dispatches"
          description="Create, track and close vehicle dispatches."
          actions={
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center justify-center rounded-lg bg-coin-700 px-4 py-2 text-sm font-semibold text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-600 focus:ring-offset-2 dark:bg-coin-600 dark:hover:bg-coin-500 dark:focus:ring-coin-400 dark:focus:ring-offset-gray-950"
            >
              New Dispatch
            </button>
          }
        />

        <Card className="p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">Open Dispatches</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {openDispatches.length ? (
              openDispatches.map((d) => (
                <div key={d.id} className="p-3 rounded-lg border bg-white dark:bg-gray-800 dark:border-gray-700">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{d.vehicle?.tag}</div>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">
                      Dispatched
                    </span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">Driver: {d.driver?.name || '—'}</div>
                  <div className="text-xs text-gray-600 dark:text-gray-400">Out: {d.dispatched_at || '—'}</div>
                  <div className="mt-3 flex justify-end">
                    <button
                      onClick={() => setReturnTarget(d)}
                      className="rounded-md bg-coin-700 px-3 py-1.5 text-xs text-white hover:bg-coin-800 focus:outline-none focus:ring-2 focus:ring-coin-500 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-950"
                    >
                      Record Return
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No open dispatches"
                description="Active vehicle dispatches will appear here."
                icon={<span aria-hidden="true">↗</span>}
                size="sm"
                className="md:col-span-2 lg:col-span-3"
              />
            )}
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-3">Recent</h2>
          <div className="space-y-2">
            {recentDispatches.length ? (
              recentDispatches.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-lg border bg-white dark:bg-gray-800 dark:border-gray-700 flex items-center justify-between"
                >
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{d.vehicle?.tag}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">Driver: {d.driver?.name || '—'}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-gray-600 dark:text-gray-400">Out: {d.dispatched_at || '—'}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">In: {d.returned_at || '—'}</div>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No recent dispatches"
                description="Completed dispatch activity will appear here."
                icon={<span aria-hidden="true">◷</span>}
                size="sm"
              />
            )}
          </div>
        </Card>
        <CreateDispatchModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          vehicles={vehicles}
          drivers={drivers}
          sites={sites}
        />
        <ReturnDispatchModal
          open={!!returnTarget}
          onClose={() => setReturnTarget(null)}
          dispatch={returnTarget}
        />
      </PageContainer>
    </AuthenticatedLayout>
  );
}

function CreateDispatchModal({
  open,
  onClose,
  vehicles,
  drivers,
  sites,
}: {
  open: boolean;
  onClose: () => void;
  vehicles: VehicleOpt[];
  drivers: DriverOpt[];
  sites: SiteOpt[];
}) {
  const { data, setData, post, processing, errors, reset } = useForm<{
    vehicle_id: number | '';
    driver_id: number | '';
    origin_site_id: number | '';
    destination_site_id: number | '';
    odometer_out: number | '';
    fuel_level_out: number | '';
    purpose: string;
    notes_out: string;
  }>({
    vehicle_id: '',
    driver_id: '',
    origin_site_id: '',
    destination_site_id: '',
    odometer_out: '',
    fuel_level_out: '',
    purpose: '',
    notes_out: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post(safeRoute('assets.dispatches.store'), {
      onSuccess: () => {
        reset();
        onClose();
      },
    });
  };

  const handleClose = () => {
    if (!processing) {
      reset();
      onClose();
    }
  };

  return (
    <Modal show={open} onClose={handleClose} maxWidth="2xl">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">New Dispatch</h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Vehicle</label>
            <select
              className={assetFieldClassName}
              value={data.vehicle_id}
              onChange={(e) => setData('vehicle_id', e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.tag} {v.make || ''} {v.model || ''}
                </option>
              ))}
            </select>
            {vehicles.length === 0 && (
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                No available active vehicles. Return an open dispatch or update a vehicle's status.
              </p>
            )}
            {errors.vehicle_id && <p className="text-sm text-red-600 mt-1">{errors.vehicle_id}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Driver</label>
            <select
              className={assetFieldClassName}
              value={data.driver_id}
              onChange={(e) => setData('driver_id', e.target.value ? Number(e.target.value) : '')}
              required
            >
              <option value="">Select driver</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
            {errors.driver_id && <p className="text-sm text-red-600 mt-1">{errors.driver_id}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Origin</label>
            <select
              className={assetFieldClassName}
              value={data.origin_site_id}
              onChange={(e) => setData('origin_site_id', e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">—</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Destination</label>
            <select
              className={assetFieldClassName}
              value={data.destination_site_id}
              onChange={(e) => setData('destination_site_id', e.target.value ? Number(e.target.value) : '')}
            >
              <option value="">—</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Odometer Out</label>
            <input
              type="number"
              className={assetFieldClassName}
              value={data.odometer_out}
              onChange={(e) => setData('odometer_out', e.target.value ? Number(e.target.value) : '')}
              min={0}
            />
            {errors.odometer_out && <p className="text-sm text-red-600 mt-1">{errors.odometer_out}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Fuel Level Out (%)
            </label>
            <input
              type="number"
              min={0}
              max={100}
              className={assetFieldClassName}
              value={data.fuel_level_out}
              onChange={(e) => setData('fuel_level_out', e.target.value ? Number(e.target.value) : '')}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Purpose</label>
            <input
              className={assetFieldClassName}
              value={data.purpose}
              onChange={(e) => setData('purpose', e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              rows={3}
              className={assetFieldClassName}
              value={data.notes_out}
              onChange={(e) => setData('notes_out', e.target.value)}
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
              disabled={processing || vehicles.length === 0}
              className="w-full rounded-md bg-coin-700 px-4 py-2 text-sm text-white hover:bg-coin-800 disabled:bg-gray-400 dark:disabled:bg-gray-700 sm:w-auto"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

function ReturnDispatchModal({
  open,
  onClose,
  dispatch,
}: {
  open: boolean;
  onClose: () => void;
  dispatch: OpenDispatch | null;
}) {
  const { data, setData, post, processing, errors, reset } = useForm<{
    odometer_in: number | '';
    fuel_level_in: number | '';
    notes_in: string;
  }>({ odometer_in: '', fuel_level_in: '', notes_in: '' });

  const handleClose = () => {
    if (!processing) {
      reset();
      onClose();
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatch) return handleClose();
    post(safeRoute('assets.dispatches.return', dispatch.id), {
      onSuccess: () => {
        reset();
        handleClose();
      },
    });
  };
  return (
    <Modal show={open} onClose={handleClose} maxWidth="md">
      <div className="px-6 py-4 border-b flex items-center justify-between bg-white dark:bg-gray-900">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Record Return</h2>
        <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          ✕
        </button>
      </div>
      <div className="px-6 py-4 bg-white dark:bg-gray-900">
        <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 rounded-lg bg-gray-50 p-3 text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-200">
            <span className="font-semibold">{dispatch?.vehicle.tag}</span>
            {dispatch?.odometer_out != null && (
              <span className="ml-2 text-gray-500 dark:text-gray-400">
                Odometer out: {dispatch.odometer_out.toLocaleString()}
              </span>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Odometer In</label>
            <input
              type="number"
              className={assetFieldClassName}
              value={data.odometer_in}
              onChange={(e) => setData('odometer_in', e.target.value ? Number(e.target.value) : '')}
              min={dispatch?.odometer_out ?? 0}
            />
            {errors.odometer_in && <p className="text-sm text-red-600 mt-1">{errors.odometer_in}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fuel Level In (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              className={assetFieldClassName}
              value={data.fuel_level_in}
              onChange={(e) => setData('fuel_level_in', e.target.value ? Number(e.target.value) : '')}
            />
            {errors.fuel_level_in && <p className="text-sm text-red-600 mt-1">{errors.fuel_level_in}</p>}
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
            <textarea
              rows={3}
              className={assetFieldClassName}
              value={data.notes_in}
              onChange={(e) => setData('notes_in', e.target.value)}
            />
            {errors.notes_in && <p className="text-sm text-red-600 mt-1">{errors.notes_in}</p>}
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
              className="w-full sm:w-auto px-4 py-2 text-sm rounded-md bg-green-600 text-white hover:bg-green-700 disabled:bg-gray-400 dark:disabled:bg-gray-700"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
