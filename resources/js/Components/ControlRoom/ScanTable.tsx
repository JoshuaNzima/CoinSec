import React from 'react';
import { format } from 'date-fns';
import { Badge } from '@/Components/ui/badge';
import EmptyState from '@/Components/ui/empty-state';
import IconMapper from '@/Components/IconMapper';
import ScanOriginBadge from '@/Components/ControlRoom/ScanOriginBadge';
import type { LocationQuality, ScanTagRow } from '@/types/scanTags';

interface ScanTableProps {
  rows: ScanTagRow[];
  /** Flat mode spans every site, so it needs the column; a group card does not. */
  showSite?: boolean;
  emptyTitle: string;
  emptyDescription?: string;
  onSelect: (row: ScanTagRow) => void;
  /** Rows are on their way from the server. */
  loading?: boolean;
}

const QUALITY_TONE: Record<LocationQuality, 'success' | 'warning' | 'destructive'> = {
  high: 'success',
  medium: 'warning',
  low: 'destructive',
};

const COLUMNS = ['Time', 'Site', 'Checkpoint', 'Scanner', 'Origin', 'Location', 'Quality'] as const;

function formatScanTime(value: string | null): string {
  if (!value) {
    return 'Unknown';
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? 'Unknown' : format(parsed, 'PPp');
}

function qualityTone(quality: LocationQuality | null): 'success' | 'warning' | 'destructive' {
  return quality ? QUALITY_TONE[quality] : 'warning';
}

/**
 * The scan rows for one site group or for the flat history.
 *
 * Nothing here reads the raw `tags` payload: every value is a column the
 * server already resolved, so a legacy row and a new one render identically.
 */
export function ScanTable({
  rows,
  showSite = false,
  emptyTitle,
  emptyDescription,
  onSelect,
  loading = false,
}: ScanTableProps) {
  if (loading && rows.length === 0) {
    return (
      <div className="space-y-2 px-4 py-4" aria-busy="true">
        {[0, 1, 2].map((key) => (
          <div key={key} className="h-9 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
        ))}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        size="sm"
        icon={<IconMapper name="Inbox" size={20} />}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left">
        <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-800">
          <tr>
            {COLUMNS.map((column) => (
              <th
                key={column}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300 ${
                  column === 'Site' && !showSite ? 'hidden' : ''
                }`}
              >
                {column}
              </th>
            ))}
            <th
              scope="col"
              className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300"
            >
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
          {rows.map((row) => (
            <tr
              key={row.id}
              onClick={() => onSelect(row)}
              className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"
            >
              <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-200">
                {formatScanTime(row.scanned_at)}
              </td>
              <td
                className={`whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-200 ${
                  showSite ? '' : 'hidden'
                }`}
              >
                {row.site_name ?? <span className="italic text-gray-400">Unknown site</span>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-200">
                {row.checkpoint_name ?? <span className="italic text-gray-400">Unknown</span>}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-200">
                {row.scanner_name ??
                  (row.scanned_by ? `ID: ${row.scanned_by}` : <span className="italic text-gray-400">Unknown</span>)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-sm">
                <ScanOriginBadge origin={row.scan_origin} compact />
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-200">
                {row.latitude !== null && row.longitude !== null ? (
                  `${row.latitude.toFixed(6)}, ${row.longitude.toFixed(6)}`
                ) : (
                  <span className="italic text-gray-400">No GPS</span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-sm">
                <Badge variant={qualityTone(row.location_quality)}>
                  <IconMapper
                    name={row.location_verified ? 'CheckCircle2' : 'AlertTriangle'}
                    size={12}
                    className="mr-1 shrink-0"
                  />
                  <span>{row.location_quality ?? 'unknown'}</span>
                </Badge>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect(row);
                  }}
                  title="Open scan detail"
                  aria-label={`Open detail for the scan at ${formatScanTime(row.scanned_at)}`}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-coin-700 hover:bg-coin-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 dark:text-coin-300 dark:hover:bg-gray-800"
                >
                  <IconMapper name="Eye" size={14} />
                  <span>Detail</span>
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default ScanTable;
