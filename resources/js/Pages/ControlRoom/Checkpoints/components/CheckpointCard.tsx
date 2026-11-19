import React from 'react';
import { Button } from '@/Components/ui/button';
import IconMapper from '@/Components/IconMapper';
import type { CheckpointRow } from '../checkpointTypes';

/** The status pill classes, active versus inactive, both dark-aware. */
function statusClasses(isActive: boolean): string {
  return isActive
    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
    : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
}

/** The type pill classes, QR versus NFC, both dark-aware. */
function typeClasses(type: CheckpointRow['type']): string {
  return type === 'qr'
    ? 'bg-coin-100 text-coin-800 dark:bg-coin-900/30 dark:text-coin-200'
    : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200';
}

export interface CheckpointCardProps {
  checkpoint: CheckpointRow;
  /** Whether this QR checkpoint is ticked for bulk print. */
  selected: boolean;
  onToggleSelect: (id: number) => void;
  onShowQr: (checkpoint: CheckpointRow) => void;
  onPrintQr: (checkpoint: CheckpointRow) => void;
  onEdit: (checkpoint: CheckpointRow) => void;
  onDelete: (checkpoint: CheckpointRow) => void;
  /** Show the site name under the code - true whenever the list is not grouped by site. */
  showSite: boolean;
}

/**
 * One checkpoint tile: its name, its two pills, its code, its scan attributes
 * and its four row actions. Lifted out of the page body so the group section
 * renders a component rather than a nested map.
 */
export default function CheckpointCard({
  checkpoint,
  selected,
  onToggleSelect,
  onShowQr,
  onPrintQr,
  onEdit,
  onDelete,
  showSite,
}: CheckpointCardProps) {
  const hasCoordinates = Boolean(checkpoint.latitude && checkpoint.longitude);

  return (
    <div
      className={`rounded-lg border p-3 ${
        selected
          ? 'border-coin-500 bg-coin-50 dark:border-coin-400 dark:bg-coin-900/20'
          : 'border-gray-200 bg-white/80 dark:border-gray-700 dark:bg-gray-800/60'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-2">
          {checkpoint.type === 'qr' && (
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggleSelect(checkpoint.id)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-coin-600 focus:ring-coin-500 dark:border-gray-600"
              aria-label={`Select ${checkpoint.name} for bulk print`}
            />
          )}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{checkpoint.name}</span>
              <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs ${statusClasses(checkpoint.is_active)}`}>
                {checkpoint.is_active ? 'active' : 'inactive'}
              </span>
              <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-xs ${typeClasses(checkpoint.type)}`}>
                {checkpoint.type.toUpperCase()}
              </span>
            </div>
            <div className="mt-1 font-mono text-xs text-coin-600 dark:text-coin-400">{checkpoint.code}</div>
            <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-500 dark:text-gray-400">
              <span className="inline-flex items-center gap-1">
                <IconMapper name="Radio" size={12} />
                {checkpoint.scan_radius_meters}m radius
              </span>
              {hasCoordinates && (
                <span className="inline-flex items-center gap-1">
                  <IconMapper name="MapPin" size={12} />
                  GPS
                </span>
              )}
            </div>
            {showSite && checkpoint.site && (
              <div className="mt-1 truncate text-xs text-gray-500 dark:text-gray-400">{checkpoint.site.name}</div>
            )}
          </div>
        </div>

        <div className="flex flex-shrink-0 gap-1">
          {checkpoint.type === 'qr' && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onShowQr(checkpoint)}
                className="h-8 w-8 p-0"
                aria-label={`Show QR for ${checkpoint.name}`}
              >
                <IconMapper name="QrCode" size={14} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onPrintQr(checkpoint)}
                className="h-8 w-8 p-0"
                aria-label={`Print QR for ${checkpoint.name}`}
              >
                <IconMapper name="Printer" size={14} />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(checkpoint)}
            className="h-8 w-8 p-0"
            aria-label={`Edit ${checkpoint.name}`}
          >
            <IconMapper name="Pencil" size={14} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(checkpoint)}
            className="h-8 w-8 p-0 text-red-600 hover:text-red-700 dark:text-red-400"
            aria-label={`Delete ${checkpoint.name}`}
          >
            <IconMapper name="Trash2" size={14} />
          </Button>
        </div>
      </div>
    </div>
  );
}
