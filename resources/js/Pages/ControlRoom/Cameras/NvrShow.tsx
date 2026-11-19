import React from 'react';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Button } from '@/Components/ui/button';
import { PageHeader } from '@/Components/ui/page-header';
import IconMapper from '@/Components/IconMapper';
import NvrStatusBadge from './components/NvrStatusBadge';
import NvrCamerasTable from './components/NvrCamerasTable';
import { NvrConnectionCard, NvrSiteCard, NvrStatusCard } from './components/NvrDetailCards';
import { cameraRoutes } from './cameraRoutes';
import { deviceModelLine, deviceTypeLabel } from './cameraDisplay';
import type { NvrShowPageProps } from './cameraTypes';

/**
 * One NVR/DVR and the cameras it has imported.
 *
 * The page is a shell: the three panels beside the channel table are
 * `NvrDetailCards`, the table is `NvrCamerasTable`, and what is left here is the
 * header, its two device actions and the grid that arranges them - which is
 * what took it from 285 lines of inline card markup to a screen to read.
 */
const NvrShow: React.FC<NvrShowPageProps> = ({ nvr }) => {
  const cameras = nvr.cameras ?? [];

  return (
    <AuthenticatedLayout header={`NVR: ${nvr.name}`}>
      <Head title={`NVR: ${nvr.name}`} />

      <div className="py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageHeader
            title={nvr.name}
            description={`${deviceTypeLabel(nvr.device_type)} • ${deviceModelLine(nvr.brand, nvr.model)}`}
            actions={
              <>
                <Button variant="outline" size="sm" onClick={() => router.visit(cameraRoutes.nvrIndex())}>
                  <IconMapper name="ArrowLeft" size={14} className="mr-1" />
                  Back
                </Button>
                <Button variant="outline" size="sm" onClick={() => router.post(cameraRoutes.nvrTest(nvr.id))}>
                  Test Connection
                </Button>
                <Button variant="outline" size="sm" onClick={() => router.post(cameraRoutes.nvrSync(nvr.id))}>
                  <IconMapper name="RefreshCw" size={14} className="mr-1" />
                  Sync All Channels
                </Button>
              </>
            }
            className="mb-6"
          />

          <div className="mb-4">
            <NvrStatusBadge status={nvr.status} withIcon />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              <NvrStatusCard nvr={nvr} />
              <NvrConnectionCard nvr={nvr} />
              <NvrSiteCard nvr={nvr} />
            </div>

            <div className="lg:col-span-2">
              <NvrCamerasTable nvrId={nvr.id} cameras={cameras} />
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
};

export default NvrShow;
