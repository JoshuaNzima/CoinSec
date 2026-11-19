import React from 'react';
import IconMapper from '@/Components/IconMapper';
import { Badge } from '@/Components/ui/badge';
import { cameraStatusStyle, statusLabel } from '../cameraDisplay';

/**
 * A camera's status as a badge.
 *
 * The colour pair came from `cameraDisplay` before this component existed; the
 * icon is chosen here because `cameraDisplay` holds strings only, and an
 * unknown status gets no icon rather than the wrong one.
 */
interface CameraStatusBadgeProps {
  status?: string | null;
  /** Render the status' icon ahead of the label. */
  withIcon?: boolean;
  /** Wrapper classes, for the rows that position the badge absolutely. */
  className?: string;
}

/** The icon for each status, and no entry for a status we do not know. */
const STATUS_ICONS: Record<string, { name: string; className: string }> = {
  online: { name: 'Wifi', className: 'text-green-600 dark:text-green-400' },
  offline: { name: 'WifiOff', className: 'text-red-600 dark:text-red-400' },
  maintenance: { name: 'AlertTriangle', className: 'text-yellow-600 dark:text-yellow-400' },
  disabled: { name: 'Settings', className: 'text-gray-600 dark:text-gray-400' },
};

export function CameraStatusBadge({ status, withIcon = false, className }: CameraStatusBadgeProps) {
  const icon = status ? STATUS_ICONS[status] : undefined;

  return (
    <Badge className={[cameraStatusStyle(status), className].filter(Boolean).join(' ')}>
      {withIcon && icon && (
        <IconMapper name={icon.name} size={14} className={`mr-1 ${icon.className}`} />
      )}
      {statusLabel(status)}
    </Badge>
  );
}

export default CameraStatusBadge;
