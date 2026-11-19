import React from 'react';
import { router } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import CameraStatusBadge from './CameraStatusBadge';
import { cameraRoutes } from '../cameraRoutes';
import { countLabel, deviceTypeLabel } from '../cameraDisplay';
import type { NvrCameraRow } from '../cameraTypes';

/**
 * The cameras an NVR has imported, by channel.
 *
 * An empty list is the normal state for a device nobody has synced yet, so the
 * empty case is the sync action rather than a message with nothing to do - and
 * the button calls the same endpoint the row's Sync action does.
 */
interface NvrCamerasTableProps {
  nvrId: number | string;
  cameras: NvrCameraRow[];
}

export function NvrCamerasTable({ nvrId, cameras }: NvrCamerasTableProps) {
  const syncChannels = () => router.post(cameraRoutes.nvrSync(nvrId));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Cameras ({cameras.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {cameras.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <p>No cameras imported yet.</p>
            <Button className="mt-4" onClick={syncChannels}>
              Import Cameras
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Channel</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {cameras.map((camera) => (
                  <TableRow key={camera.id}>
                    <TableCell className="font-mono">{camera.nvr_channel}</TableCell>
                    <TableCell className="font-medium">{camera.name}</TableCell>
                    <TableCell>{deviceTypeLabel(camera.type)}</TableCell>
                    <TableCell>
                      <CameraStatusBadge status={camera.status} />
                    </TableCell>
                    <TableCell>{camera.location || '-'}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.visit(cameraRoutes.show(camera.id))}
                      >
                        <IconMapper name="Play" size={14} className="mr-1" />
                        View
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {cameras.length > 0 && (
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            {countLabel(cameras.length, 'camera')} imported from this device.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default NvrCamerasTable;
