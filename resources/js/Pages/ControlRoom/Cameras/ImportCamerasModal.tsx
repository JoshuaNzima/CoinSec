import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { DialogBody, DialogContent, DialogHeader, DialogTitle } from '@/Components/ui/dialog';
import IconMapper from '@/Components/IconMapper';
import NvrStatusBadge from './components/NvrStatusBadge';
import ImportChannelPicker from './components/ImportChannelPicker';
import ImportOutcomePanel from './components/ImportOutcomePanel';
import { cameraRoutes } from './cameraRoutes';
import { quickImportCameras } from './cameraApi';
import { channelRange, connectionLabel, deviceModelLine, deviceTypeLabel } from './cameraDisplay';
import type { CameraType, ImportMode, NvrDeviceRow } from './cameraTypes';

/**
 * Import cameras from an existing NVR/DVR.
 *
 * Two routes reach the same idea and the dialog offers both, because they are
 * genuinely different jobs:
 *
 * - **All channels** posts to `cameras.nvrs.quick-import`, which answers with a
 *   JSON summary and also corrects the device's channel count - so it is how an
 *   operator fixes a count that was wrong when the device was added.
 * - **Selected channels** posts to `cameras.nvrs.import`, which is an Inertia
 *   write that redirects back, and answers with a flash message.
 *
 * The old body sent the second through `router` and the first through a
 * hand-rolled `fetch` carrying its own CSRF header, then reported both through
 * one `result` object shaped like neither response - which is why a failed
 * quick import and a successful one with zero new cameras read the same. Here
 * the JSON path lives in `cameraApi` and each path reports what it actually
 * got.
 */
interface ImportCamerasModalProps {
  nvr: NvrDeviceRow;
  onClose: () => void;
}

/** The camera types the controller accepts, in the order it validates them. */
const CAMERA_TYPE_OPTIONS: { value: CameraType; label: string }[] = [
  { value: 'fixed', label: 'Fixed' },
  { value: 'dome', label: 'Dome' },
  { value: 'ptz', label: 'PTZ' },
  { value: 'thermal', label: 'Thermal' },
];

export default function ImportCamerasModal({ nvr, onClose }: ImportCamerasModalProps) {
  const [mode, setMode] = useState<ImportMode>('all');
  const [channelCount, setChannelCount] = useState<number>(() => nvr.channel_count || 16);
  const [cameraType, setCameraType] = useState<CameraType>('fixed');
  const [selectedChannels, setSelectedChannels] = useState<number[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** Imported cameras inherit the device's site, as the controller defaults them. */
  const defaultLocation = nvr.site?.name ?? 'Unknown';

  const importAllChannels = async () => {
    setIsImporting(true);
    setError(null);

    const result = await quickImportCameras({ nvrId: nvr.id, channelCount, cameraType });

    setIsImporting(false);

    if (result.ok && result.data) {
      setOutcome(result.data.message);
      return;
    }

    setError('Failed to import cameras. Check the device connection and try again.');
  };

  const importSelectedChannels = () => {
    if (selectedChannels.length === 0) {
      setError('Select at least one channel.');
      return;
    }

    setIsImporting(true);
    setError(null);

    router.post(
      cameraRoutes.nvrImport(nvr.id),
      {
        channels: selectedChannels,
        camera_type: cameraType,
        default_location: defaultLocation,
      },
      {
        onSuccess: (page) => {
          setIsImporting(false);
          // The controller reports the count with `withSuccess()`, which flashes
          // a toast rather than the `flash` prop - so the controller's own
          // wording ("Imported 2 cameras. 1 already existed.") is read from
          // `toasts`, and the plain local sentence is only the fallback.
          const toasts = page.props.toasts ?? [];
          const reported = toasts.length > 0 ? toasts[toasts.length - 1].message : undefined;
          setOutcome(reported ?? `${selectedChannels.length} cameras imported.`);
        },
        onError: () => {
          setIsImporting(false);
          setError('Import failed. Please try again.');
        },
      },
    );
  };

  const toggleChannel = (channel: number) => {
    setSelectedChannels((previous) =>
      previous.includes(channel) ? previous.filter((value) => value !== channel) : [...previous, channel],
    );
  };

  const requestedCount = mode === 'all' ? channelCount : selectedChannels.length;

  return (
    <DialogContent size="550px">
      <DialogHeader>
        <DialogTitle>Import Cameras from {nvr.name}</DialogTitle>
      </DialogHeader>

      <DialogBody className="space-y-4">
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 p-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{nvr.name}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">
                {deviceModelLine(nvr.brand, nvr.model)} • {deviceTypeLabel(nvr.device_type)}
              </div>
            </div>
            <NvrStatusBadge status={nvr.status} />
          </div>
          <div className="mt-2 text-xs font-mono text-gray-500 dark:text-gray-400">
            {connectionLabel(nvr.public_host, nvr.public_port)}
          </div>
        </div>

        {outcome ? (
          <ImportOutcomePanel
            message={outcome}
            onViewCameras={() => router.visit(cameraRoutes.index())}
            onClose={onClose}
          />
        ) : (
          <>
            <div>
              <Label>Import Mode</Label>
              <div className="mt-2 flex gap-2">
                <Button
                  type="button"
                  variant={mode === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMode('all')}
                >
                  All Channels
                </Button>
                <Button
                  type="button"
                  variant={mode === 'selected' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setMode('selected')}
                >
                  Select Channels
                </Button>
              </div>
            </div>

            {mode === 'all' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="channel_count">Number of Channels</Label>
                  <Input
                    id="channel_count"
                    type="number"
                    min="1"
                    max="256"
                    value={channelCount}
                    onChange={(event) => setChannelCount(parseInt(event.target.value) || 1)}
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Max channels on this device</p>
                </div>

                <div>
                  <Label htmlFor="camera_type">Default Camera Type</Label>
                  <Select value={cameraType} onValueChange={(value) => setCameraType(value as CameraType)}>
                    <SelectTrigger id="camera_type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CAMERA_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            ) : (
              <>
                <ImportChannelPicker
                  channelCount={channelCount}
                  selected={selectedChannels}
                  onToggle={toggleChannel}
                  onSelectAll={() => setSelectedChannels(channelRange(channelCount))}
                  onSelectNone={() => setSelectedChannels([])}
                />

                <div>
                  <Label htmlFor="camera_type_selected">Camera Type</Label>
                  <Select value={cameraType} onValueChange={(value) => setCameraType(value as CameraType)}>
                    <SelectTrigger id="camera_type_selected">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CAMERA_TYPE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            {error && (
              <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-3 flex items-start gap-2">
                <IconMapper name="AlertCircle" size={16} className="mt-0.5 shrink-0 text-red-600 dark:text-red-400" />
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            <div className="flex gap-3 pt-2">
              <Button
                onClick={mode === 'all' ? importAllChannels : importSelectedChannels}
                disabled={isImporting || requestedCount === 0}
              >
                {isImporting ? (
                  <>
                    <IconMapper name="Loader2" size={16} className="mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  `Import ${requestedCount} Cameras`
                )}
              </Button>
              <Button type="button" variant="outline" onClick={onClose} disabled={isImporting}>
                Cancel
              </Button>
            </div>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              Camera names are generated as "Device Name - Camera 1", and can be edited afterwards. Channels
              that already have a camera are skipped.
            </p>
          </>
        )}
      </DialogBody>
    </DialogContent>
  );
}
