import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { PageHeader } from '@/Components/ui/page-header';
import EmptyState from '@/Components/ui/empty-state';
import { Dialog, DialogTrigger } from '@/Components/ui/dialog';
import ConfirmDialog from '@/Components/ui/ConfirmDialog';
import IconMapper from '@/Components/IconMapper';
import AddNvrModal from './AddNvrModal';
import ImportCamerasModal from './ImportCamerasModal';
import NvrDeviceFilters from './components/NvrDeviceFilters';
import NvrDeviceTable from './components/NvrDeviceTable';
import NvrDeviceCardList from './components/NvrDeviceCardList';
import { useServerFilters } from './useServerFilters';
import { cameraRoutes } from './cameraRoutes';
import { countLabel } from './cameraDisplay';
import type { NvrDeviceRow, NvrIndexPageProps } from './cameraTypes';

/**
 * The NVR/DVR device list.
 *
 * A shell since this cluster: the filter row, the desktop table, the phone
 * list, the five row actions and both dialogs are their own modules, and the
 * page holds only the state that ties them together - which device's import or
 * delete dialog is open, and whether a delete is in flight.
 *
 * The delete no longer asks with the browser's `confirm()` (design contract
 * 7.2.4 / 7.2.5): it opens `ConfirmDialog`, which names the device and cannot
 * be triggered by a stray Enter.
 */
const NvrDevicesPage: React.FC<NvrIndexPageProps> = ({
  nvrs = { data: [] },
  sites = [],
  filters = { device_types: [], statuses: [] },
  appliedFilters = {},
}) => {
  const filterState = useServerFilters(cameraRoutes.nvrIndex(), appliedFilters);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [importTarget, setImportTarget] = useState<NvrDeviceRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NvrDeviceRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const devices = nvrs?.data ?? [];

  const confirmDelete = () => {
    if (!deleteTarget) return;

    setIsDeleting(true);

    router.delete(cameraRoutes.nvrDestroy(deleteTarget.id), {
      onSuccess: () => setDeleteTarget(null),
      onFinish: () => setIsDeleting(false),
    });
  };

  return (
    <AuthenticatedLayout header="NVR/DVR Devices">
      <Head title="NVR/DVR Devices" />

      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="NVR/DVR Devices"
            description={`${countLabel(devices.length, 'device')} • Import cameras from existing CCTV setups`}
            actions={
              <>
                <Button variant="outline" size="sm" onClick={() => router.visit(cameraRoutes.index())}>
                  View Cameras
                </Button>
                <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <IconMapper name="Plus" size={16} className="mr-1" />
                      Add NVR/DVR
                    </Button>
                  </DialogTrigger>
                  <AddNvrModal onClose={() => setShowAddDialog(false)} sites={sites} />
                </Dialog>
              </>
            }
            className="mb-6"
          />

          <Card>
            <CardHeader>
              <NvrDeviceFilters
                sites={sites}
                statuses={filters?.statuses ?? []}
                clientId={filterState.clientId}
                siteId={filterState.siteId}
                status={filterState.status}
                onClientChange={filterState.setClientFilter}
                onSiteChange={filterState.setSiteFilter}
                onStatusChange={filterState.setStatusFilter}
              />
            </CardHeader>
            <CardContent>
              {devices.length === 0 ? (
                <EmptyState
                  title="No NVR/DVR devices found"
                  description="Add your first NVR/DVR device to import cameras from an existing CCTV setup."
                  size="sm"
                  action={
                    <Button onClick={() => setShowAddDialog(true)}>
                      <IconMapper name="Plus" size={16} className="mr-1" />
                      Add NVR/DVR
                    </Button>
                  }
                />
              ) : (
                <>
                  <NvrDeviceTable devices={devices} onImport={setImportTarget} onDelete={setDeleteTarget} />
                  <NvrDeviceCardList devices={devices} onImport={setImportTarget} onDelete={setDeleteTarget} />
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={importTarget !== null} onOpenChange={() => setImportTarget(null)}>
        {importTarget && <ImportCamerasModal nvr={importTarget} onClose={() => setImportTarget(null)} />}
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={() => setDeleteTarget(null)}
        title={`Delete device "${deleteTarget?.name ?? ''}"?`}
        description="The device is removed from this list. Its cameras must already be deleted or reassigned."
        confirmLabel="Delete device"
        processing={isDeleting}
        onConfirm={confirmDelete}
      />
    </AuthenticatedLayout>
  );
};

export default NvrDevicesPage;
