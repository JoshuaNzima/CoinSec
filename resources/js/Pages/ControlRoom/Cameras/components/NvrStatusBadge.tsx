import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { nvrStatusStyle, statusLabel } from '../cameraDisplay';

/**
 * An NVR/DVR device's status as a badge.
 *
 * Same shape as `CameraStatusBadge`, different colour map and a different
 * `error` status: `NvrDeviceController` records `error` where a camera records
 * `maintenance`, so the two sets cannot share one table.
 */
interface NvrStatusBadgeProps {
  status?: string | null;
  withIcon?: boolean;
  className?: string;
}

const STATUS_ICONS: Record<string, { name: string; className: string }> = {
  online: { name: 'Wifi', className: 'text-green-600 dark:text-green-400' },
  offline: { name: 'WifiOff', className: 'text-red-600 dark:text-red-400' },
  error: { name: 'AlertTriangle', className: 'text-orange-600 dark:text-orange-400' },
  disabled: { name: 'Settings', className: 'text-gray-600 dark:text-gray-400' },
};

export function NvrStatusBadge({ status, withIcon = false, className }: NvrStatusBadgeProps) {
  const icon = status ? STATUS_ICONS[status] : undefined;

  return (
    <Badge className={[nvrStatusStyle(status), className].filter(Boolean).join(' ')}>
      {withIcon && icon && (
        <IconMapper name={icon.name} size={14} className={`mr-1 ${icon.className}`} />
      )}
      {statusLabel(status)}
    </Badge>
  );
}

export default NvrStatusBadge;
