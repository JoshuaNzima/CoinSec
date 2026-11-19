import React, { useCallback, useEffect, useRef, useState } from 'react';
import { format } from 'date-fns';
import { Badge } from '@/Components/ui/badge';
import IconMapper from '@/Components/IconMapper';
import ScanTable from '@/Components/ControlRoom/ScanTable';
import ScanQualityRollup from '@/Components/ControlRoom/ScanQualityRollup';
import { fetchScanTagRows } from '@/utils/scanTagApi';
import type { ScanTagFilters, ScanTagRow, SiteGroup } from '@/types/scanTags';

interface SiteGroupCardProps {
  group: SiteGroup;
  filters: ScanTagFilters;
  expanded: boolean;
  /** Scans pushed over the websocket since this group's rows were loaded. */
  pushedRows: ScanTagRow[];
  onToggle: (siteId: number) => void;
  onOpenSite: (siteId: number) => void;
  onSelectScan: (row: ScanTagRow) => void;
}

type LoadStatus = 'idle' | 'loading' | 'loadingMore' | 'ready' | 'error';

interface RowsMeta {
  current_page: number;
  last_page: number;
  total: number;
}

function formatLastScan(value: string | null): string {
  if (!value) {
    return 'No scans in this period';
  }

  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? 'Unknown time' : `Last scan ${format(parsed, 'PPp')}`;
}

/** Pushed rows lead, and a row that also came back from the server is not doubled. */
function mergeRows(pushed: ScanTagRow[], fetched: ScanTagRow[]): ScanTagRow[] {
  if (pushed.length === 0) {
    return fetched;
  }

  const pushedIds = new Set(pushed.map((row) => row.id));

  return [...pushed, ...fetched.filter((row) => !pushedIds.has(row.id))];
}

/**
 * One site's bucket: a header that always renders, and a body that loads that
 * site's scans only when the operator opens it.
 *
 * The body asks the paginated history endpoint for one site rather than the
 * page asking for every group's rows, so opening a group costs one query, not
 * one query per group on the page.
 */
export function SiteGroupCard({
  group,
  filters,
  expanded,
  pushedRows,
  onToggle,
  onOpenSite,
  onSelectScan,
}: SiteGroupCardProps) {
  const [rows, setRows] = useState<ScanTagRow[]>([]);
  const [meta, setMeta] = useState<RowsMeta | null>(null);
  const [status, setStatus] = useState<LoadStatus>('idle');
  const hasRequested = useRef(false);

  const siteId = group.client_site_id;

  const loadPage = useCallback(
    async (page: number) => {
      setStatus(page === 1 ? 'loading' : 'loadingMore');

      try {
        const payload = await fetchScanTagRows(filters, { site: siteId, page });
        setRows((previous) => (page === 1 ? payload.tags : [...previous, ...payload.tags]));
        setMeta(payload.meta);
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    },
    [filters, siteId],
  );

  useEffect(() => {
    if (!expanded || hasRequested.current) {
      return;
    }

    hasRequested.current = true;
    void loadPage(1);
  }, [expanded, loadPage]);

  const visibleRows = mergeRows(pushedRows, rows);
  const canLoadMore = meta !== null && meta.current_page < meta.last_page;
  const groupId = `site-group-${siteId}-body`;

  return (
    <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm shadow-black/5 dark:border-gray-800 dark:bg-gray-900/60 dark:shadow-none">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => onToggle(siteId)}
          aria-expanded={expanded}
          aria-controls={groupId}
          className="flex min-w-0 flex-1 items-start gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-coin-500"
        >
          <IconMapper
            name={expanded ? 'ChevronDown' : 'ChevronRight'}
            size={18}
            className="mt-0.5 shrink-0 text-gray-500 dark:text-gray-400"
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="truncate text-base font-semibold text-gray-900 dark:text-gray-50">
                {group.site_name ?? `Site #${siteId}`}
              </span>
              {pushedRows.length > 0 ? (
                <Badge variant="success">
                  <IconMapper name="Radio" size={12} className="mr-1 shrink-0" />
                  <span>{pushedRows.length} new</span>
                </Badge>
              ) : null}
            </span>
            <span className="mt-0.5 block truncate text-sm text-gray-600 dark:text-gray-300">
              {[group.client_name, group.zone_name].filter(Boolean).join(' · ') || 'No client recorded'}
            </span>
            <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
              {formatLastScan(group.last_scan_at)}
            </span>
          </span>
        </button>

        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <Badge variant="default">
            <IconMapper name="ScanLine" size={12} className="mr-1 shrink-0" />
            <span>{group.scan_count.toLocaleString()} scans</span>
          </Badge>
          <ScanQualityRollup quality={group.quality} />
          <button
            type="button"
            onClick={() => onOpenSite(siteId)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-coin-700 hover:bg-coin-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-coin-500 dark:text-coin-300 dark:hover:bg-gray-800"
            title="Open this site's timeline"
          >
            <IconMapper name="ExternalLink" size={14} />
            <span>Open site</span>
          </button>
        </div>
      </div>

      <div id={groupId} hidden={!expanded}>
        <div className="border-t border-gray-100 dark:border-gray-800">
          {status === 'error' && visibleRows.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
              <IconMapper name="AlertTriangle" size={20} className="text-red-600 dark:text-red-400" />
              <p className="text-sm text-gray-700 dark:text-gray-200">This site's scans could not be loaded.</p>
              <button
                type="button"
                onClick={() => void loadPage(1)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-coin-700 hover:bg-coin-50 dark:text-coin-300 dark:hover:bg-gray-800"
              >
                <IconMapper name="RotateCcw" size={14} />
                <span>Try again</span>
              </button>
            </div>
          ) : (
            <ScanTable
              rows={visibleRows}
              emptyTitle="No scans for this site in the period"
              emptyDescription="Widen the period or clear a filter to see this site's earlier scans."
              onSelect={onSelectScan}
              loading={status === 'loading'}
            />
          )}

          {canLoadMore ? (
            <div className="border-t border-gray-100 px-4 py-3 dark:border-gray-800">
              <button
                type="button"
                onClick={() => void loadPage((meta?.current_page ?? 1) + 1)}
                disabled={status === 'loadingMore'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-800 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-800 dark:text-gray-100 dark:hover:bg-gray-800"
              >
                <IconMapper name="ChevronDown" size={16} />
                <span>{status === 'loadingMore' ? 'Loading…' : 'Load more'}</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export default SiteGroupCard;
