import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageHeader } from '@/Components/ui/page-header';
import IconMapper from '@/Components/IconMapper';
import CameraPlayerCard from './components/CameraPlayerCard';
import CameraRecordingsTable from './components/CameraRecordingsTable';
import { CameraAlertsCard, CameraNvrCard } from './components/CameraSidePanels';
import { cameraRoutes } from './cameraRoutes';
import { deviceTypeLabel, siteLabel } from './cameraDisplay';
import type { CameraShowPageProps } from './cameraTypes';

/**
 * One camera: its live view, the NVR it came from, its alerts and its clips.
 *
 * The page held all four inline as `type Camera = any`, so every field it read
 * - the stream URL, the retention days, the NVR's id - was untyped, and its
 * alerts were mapped with `(alert: any)`. It also had no page header at all: a
 * bare `<h2>` and a status badge stood in for one, which broke the shared
 * header every other page in the module opens with (S1), and left the page
 * without a Back control.
 *
 * The file is now the header, the grid and the components, and `camera` is
 * `CameraDetail` from `cameraTypes`.
 */
const CameraShow: React.FC<CameraShowPageProps> = ({ camera, recentRecordings = [], activeAlerts = [] }) => {
  return (
    <AuthenticatedLayout header={`Camera: ${camera.name}`}>
      <Head title={`Camera: ${camera.name}`} />

      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title={camera.name}
            description={`${siteLabel(camera.site)} • ${deviceTypeLabel(camera.type)}`}
            actions={
              <Button variant="outline" size="sm" onClick={() => router.visit(cameraRoutes.index())}>
                <IconMapper name="ArrowLeft" size={14} className="mr-1" />
                Back to cameras
              </Button>
            }
            className="mb-6"
          />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <CameraPlayerCard camera={camera} />
              <CameraRecordingsTable recordings={recentRecordings} />
            </div>

            <div className="lg:col-span-1 space-y-6">
              <CameraNvrCard camera={camera} />
              <CameraAlertsCard cameraId={camera.id} alerts={activeAlerts} />
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default CameraShow;
