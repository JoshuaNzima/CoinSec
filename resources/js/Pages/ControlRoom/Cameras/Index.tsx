import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { PageHeader } from '@/Components/ui/page-header';
import EmptyState from '@/Components/ui/empty-state';
import { Dialog, DialogTrigger } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import AddCameraForm from './AddCameraForm';
import AddNvrModal from './AddNvrModal';
import CameraCardGrid from './components/CameraCardGrid';
import CameraListFilters from './components/CameraListFilters';
import CameraTable from './components/CameraTable';
import { cameraRoutes } from './cameraRoutes';
import { countLabel } from './cameraDisplay';
import { groupCameras, ungroupedCameras } from './cameraGrouping';
import { useServerFilters } from './useServerFilters';
import type { CameraIndexPageProps } from './cameraTypes';

/**
 * The CCTV camera list.
 *
 * A shell since this cluster. The page used to be 573 lines holding four
 * renderings - a grid and a table, each with grouped and ungrouped variants -
 * plus the grouping itself, the three filters, six table header cells repeated
 * per camera, and its own status colour map. Every one of those was also its
 * own copy of something the NVR list next door did differently.
 *
 * What is left is the state an operator changes on this screen (which view,
 * grouped or not, which dialog is open) and five lines of markup per section.
 * The views are `CameraCardGrid` and `CameraTable`, both driven by the same
 * `CameraGroup[]`; the filters are `useServerFilters`, which the NVR list
 * shares; and the grouping is `cameraGrouping`, which the ungrouped mode turns
 * into a single unnamed block.
 */
const CameraList: React.FC<CameraIndexPageProps> = ({
  cameras = { data: [] },
  sites = [],
  clients = [],
  filters = { statuses: [] },
  appliedFilters = {},
}) => {
  const filterState = useServerFilters(cameraRoutes.index(), appliedFilters);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [groupedView, setGroupedView] = useState(true);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showAddNvrDialog, setShowAddNvrDialog] = useState(false);

  // Memoised so the row list keeps one identity: grouping it below is a
  // `useMemo`, and a fresh `[]` on every render would re-group the whole list
  // on every keystroke anywhere on the page.
  const cameraList = useMemo(() => cameras?.data ?? [], [cameras]);

  const groups = useMemo(
    () => (groupedView ? groupCameras(cameraList) : ungroupedCameras(cameraList)),
    [cameraList, groupedView],
  );

  return (
    <AuthenticatedLayout header="CCTV Management">
      <Head title="CCTV Management" />

      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title="CCTV Cameras"
            description={`${countLabel(cameraList.length, 'camera')} • Filter by site and status`}
            actions={
              <>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => router.visit(cameraRoutes.nvrIndex())}>
                    <IconMapper name="HardDrive" size={16} className="mr-1" />
                    Manage NVRs
                  </Button>
                  <Button
                    variant={groupedView ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setGroupedView((value) => !value)}
                  >
                    Grouped
                  </Button>
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                  >
                    Grid
                  </Button>
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                  >
                    List
                  </Button>
                </div>
                <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                  <DialogTrigger asChild>
                    <Button>Add Camera</Button>
                  </DialogTrigger>
                  <AddCameraForm onClose={() => setShowAddDialog(false)} sites={sites} />
                </Dialog>
                <Dialog open={showAddNvrDialog} onOpenChange={setShowAddNvrDialog}>
                  <DialogTrigger asChild>
                    <Button variant="secondary">Add NVR/DVR</Button>
                  </DialogTrigger>
                  <AddNvrModal onClose={() => setShowAddNvrDialog(false)} sites={sites} />
                </Dialog>
              </>
            }
            className="mb-6"
          />

          <Card>
            <CardHeader>
              <CameraListFilters
                clients={clients}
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
              {cameraList.length === 0 ? (
                <EmptyState
                  title="No cameras found"
                  description="Use the Add Camera button to create a new camera, or import one from an NVR/DVR device."
                  size="sm"
                  action={<Button onClick={() => setShowAddDialog(true)}>Add Camera</Button>}
                />
              ) : viewMode === 'grid' ? (
                <CameraCardGrid groups={groups} />
              ) : (
                <CameraTable groups={groups} />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default CameraList;
