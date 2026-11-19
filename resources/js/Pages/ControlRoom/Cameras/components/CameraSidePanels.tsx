import React from 'react';
import { router } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/Components/ui/alert';
import { cameraRoutes } from '../cameraRoutes';
import { statusLabel } from '../cameraDisplay';
import type { CameraAlertRow, CameraDetail } from '../cameraTypes';

/**
 * The two panels that are not the video: the NVR this camera hangs off, and
 * the alerts it has raised.
 *
 * Both were inline in `Show.tsx`, where the alert list mapped its rows with
 * `(alert: any)` because the page's `Camera` was `any` from end to end. The
 * acknowledgements they fire keep the old endpoint, now through the resolver.
 */

interface CameraNvrCardProps {
  camera: CameraDetail;
}

/** The device and channel a camera was imported from. */
export function CameraNvrCard({ camera }: CameraNvrCardProps) {
  const nvrDevice = camera.nvr_device;
  if (!nvrDevice) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>NVR Device</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">Device:</span>
          <span className="font-medium">{nvrDevice.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500 dark:text-gray-400">Channel:</span>
          <span className="font-mono">{camera.nvr_channel}</span>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => router.visit(cameraRoutes.nvrShow(nvrDevice.id))}
        >
          View NVR
        </Button>
      </CardContent>
    </Card>
  );
}

interface CameraAlertsCardProps {
  cameraId: number | string;
  alerts: CameraAlertRow[];
}

/** The camera's active alerts, each acknowledged from here. */
export function CameraAlertsCard({ cameraId, alerts }: CameraAlertsCardProps) {
  if (alerts.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Alerts</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {alerts.map((alert) => (
            <Alert key={alert.id}>
              <AlertTitle>{statusLabel(alert.type)}</AlertTitle>
              <AlertDescription>
                {alert.description}
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2"
                  onClick={() => router.post(cameraRoutes.acknowledgeAlert(cameraId, alert.id))}
                >
                  Acknowledge
                </Button>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
