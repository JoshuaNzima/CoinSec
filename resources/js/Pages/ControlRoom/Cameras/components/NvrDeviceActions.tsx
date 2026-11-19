import React from 'react';
import { router } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import { cameraRoutes } from '../cameraRoutes';
import type { NvrDeviceRow } from '../cameraTypes';

/**
 * The five actions a device row offers.
 *
 * Written once here because `NvrDevices.tsx` rendered them twice - as outline
 * buttons in the mobile list and ghost buttons in the desktop table - from two
 * copies of the same five handlers. The two copies had already drifted: only
 * the desktop copy carried the `text-red-600` class on Delete, so the same
 * action looked destructive on one layout and ordinary on the other.
 *
 * View, Test and Sync are plain navigations or writes and are fired here;
 * Import and Delete open dialogs, so the page owns them.
 */
interface NvrDeviceActionsProps {
  nvr: NvrDeviceRow;
  /** `ghost` in the desktop table, `outline` in the mobile list. */
  variant: 'ghost' | 'outline';
  onImport: (nvr: NvrDeviceRow) => void;
  onDelete: (nvr: NvrDeviceRow) => void;
}

export function NvrDeviceActions({ nvr, variant, onImport, onDelete }: NvrDeviceActionsProps) {
  /**
   * A device with cameras attached cannot be deleted.
   *
   * `NvrDeviceController::destroy` refuses and answers with an error, so the
   * button stays disabled and says why rather than letting the operator find
   * out from a flash message.
   */
  const hasCameras = (nvr.active_channels ?? 0) > 0;

  return (
    <div className="flex flex-wrap gap-1">
      <Button variant={variant} size="sm" onClick={() => router.visit(cameraRoutes.nvrShow(nvr.id))}>
        View
      </Button>
      <Button variant={variant} size="sm" onClick={() => router.post(cameraRoutes.nvrTest(nvr.id))}>
        Test
      </Button>
      <Button variant={variant} size="sm" onClick={() => onImport(nvr)}>
        <IconMapper name="Download" size={12} className="mr-1" />
        Import
      </Button>
      <Button variant={variant} size="sm" onClick={() => router.post(cameraRoutes.nvrSync(nvr.id))}>
        <IconMapper name="RefreshCw" size={12} className="mr-1" />
        Sync
      </Button>
      <Button
        variant={variant}
        size="sm"
        className="text-red-600 dark:text-red-400"
        onClick={() => onDelete(nvr)}
        disabled={hasCameras}
        title={hasCameras ? 'Remove this device’s cameras before deleting it' : 'Delete this device'}
      >
        <IconMapper name="Trash2" size={12} className="mr-1" />
        Delete
      </Button>
    </div>
  );
}

export default NvrDeviceActions;
