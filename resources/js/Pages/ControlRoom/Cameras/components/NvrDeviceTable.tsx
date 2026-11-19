import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/Components/ui/table';
import NvrStatusBadge from './NvrStatusBadge';
import NvrDeviceActions from './NvrDeviceActions';
import { channelSummary, connectionLabel, deviceModelLine, deviceTypeLabel, timestampLabel } from '../cameraDisplay';
import type { NvrDeviceRow } from '../cameraTypes';

/**
 * The desktop table of NVR/DVR devices.
 *
 * Split out of `NvrDevices.tsx`, which rendered this table and the mobile list
 * one after the other: 240 of its 413 lines were the two layouts, so the page's
 * own job - load, filter, own the dialogs - was buried between them.
 */
interface NvrDeviceTableProps {
  devices: NvrDeviceRow[];
  onImport: (nvr: NvrDeviceRow) => void;
  onDelete: (nvr: NvrDeviceRow) => void;
}

export function NvrDeviceTable({ devices, onImport, onDelete }: NvrDeviceTableProps) {
  return (
    <div className="hidden lg:block overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Device</TableHead>
            <TableHead>Site</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Connection</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Cameras</TableHead>
            <TableHead>Last Online</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {devices.map((nvr) => (
            <TableRow key={nvr.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <IconMapper name="HardDrive" size={20} className="text-gray-500 dark:text-gray-400" />
                  <div>
                    <div className="font-medium text-gray-900 dark:text-gray-100">{nvr.name}</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {deviceModelLine(nvr.brand, nvr.model)}
                    </div>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                {nvr.site?.name ?? '-'}
                {nvr.site?.client?.name && (
                  <div className="text-xs text-gray-500 dark:text-gray-400">{nvr.site.client.name}</div>
                )}
              </TableCell>
              <TableCell>{deviceTypeLabel(nvr.device_type)}</TableCell>
              <TableCell>
                <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                  {connectionLabel(nvr.public_host, nvr.public_port)}
                </span>
              </TableCell>
              <TableCell>
                <NvrStatusBadge status={nvr.status} withIcon />
              </TableCell>
              <TableCell>{channelSummary(nvr.active_channels, nvr.channel_count)}</TableCell>
              <TableCell>{timestampLabel(nvr.last_online_at)}</TableCell>
              <TableCell>
                <NvrDeviceActions nvr={nvr} variant="ghost" onImport={onImport} onDelete={onDelete} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export default NvrDeviceTable;
