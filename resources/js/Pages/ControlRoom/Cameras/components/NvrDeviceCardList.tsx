import React from 'react';
import { Card } from '@/Components/ui/card';
import IconMapper from '@/Components/IconMapper';
import NvrStatusBadge from './NvrStatusBadge';
import NvrDeviceActions from './NvrDeviceActions';
import { channelSummary, connectionLabel, deviceModelLine, deviceTypeLabel, timestampLabel } from '../cameraDisplay';
import type { NvrDeviceRow } from '../cameraTypes';

/**
 * The phone-width list of NVR/DVR devices.
 *
 * The desktop table cannot be read on a phone, so the surface keeps a second
 * layout - but it is a card per device rather than the table's rows restated,
 * and both layouts draw their fields from `cameraDisplay` so the two cannot
 * disagree about what a device looks like.
 */
interface NvrDeviceCardListProps {
  devices: NvrDeviceRow[];
  onImport: (nvr: NvrDeviceRow) => void;
  onDelete: (nvr: NvrDeviceRow) => void;
}

/** One labelled figure in the card's detail grid. */
function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
      <div className="text-gray-700 dark:text-gray-200">{value}</div>
    </div>
  );
}

export function NvrDeviceCardList({ devices, onImport, onDelete }: NvrDeviceCardListProps) {
  return (
    <div className="lg:hidden space-y-3">
      {devices.map((nvr) => (
        <Card key={nvr.id} className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2">
              <IconMapper name="HardDrive" size={20} className="text-gray-500 dark:text-gray-400" />
              <div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 break-words">{nvr.name}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {deviceModelLine(nvr.brand, nvr.model)}
                </div>
              </div>
            </div>
            <NvrStatusBadge status={nvr.status} withIcon />
          </div>

          <div className="mt-3 text-xs font-mono text-gray-500 dark:text-gray-400">
            {connectionLabel(nvr.public_host, nvr.public_port)}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <Detail label="Type" value={deviceTypeLabel(nvr.device_type)} />
            <Detail label="Cameras" value={channelSummary(nvr.active_channels, nvr.channel_count)} />
            <Detail label="Site" value={nvr.site?.name ?? '-'} />
            <Detail label="Last Online" value={timestampLabel(nvr.last_online_at)} />
          </div>

          <div className="mt-4">
            <NvrDeviceActions nvr={nvr} variant="outline" onImport={onImport} onDelete={onDelete} />
          </div>
        </Card>
      ))}
    </div>
  );
}

export default NvrDeviceCardList;
