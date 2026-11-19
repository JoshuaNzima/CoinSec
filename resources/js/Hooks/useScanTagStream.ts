import { useCallback, useEffect, useMemo, useState } from 'react';
import { rowFromBroadcast } from '@/types/scanTags';
import type { ScanTagRow, ScanTaggedPayload } from '@/types/scanTags';

interface UseScanTagStreamOptions {
  /** Only the Live tab listens; History is a read surface. */
  enabled: boolean;
  /** Anything whose change makes the pushed rows stale - the filter set. */
  resetKey: string;
}

interface ScanTagStream {
  /** Pushed rows, newest first, for the flat view. */
  pushedRows: ScanTagRow[];
  /** Pushed rows bucketed by site, for the grouped view. */
  pushedRowsBySite: Record<number, ScanTagRow[]>;
  /** A pushed scan that carries no site cannot be bucketed, so it is counted. */
  unsitedCount: number;
  /** Drops every pushed row; called when the filters change under them. */
  clear: () => void;
}

/** The event name Laravel broadcasts this on. */
const EVENT = '.ScanTagged';

/**
 * The live push for the Scan Tags page.
 *
 * A pushed scan carries enough of the grouping columns to be placed under its
 * site without a refetch, so a site that is already on the page grows in place
 * instead of the operator having to reload to see it. A scan for a site that is
 * not on the page is kept too rather than dropped, so it cannot be lost
 * silently when the operator pages over to it.
 */
export function useScanTagStream({ enabled, resetKey }: UseScanTagStreamOptions): ScanTagStream {
  const [rows, setRows] = useState<ScanTagRow[]>([]);

  const clear = useCallback(() => setRows([]), []);

  // A different filter set means a different result set; rows pushed under the
  // old one no longer belong on the page.
  useEffect(() => {
    clear();
  }, [resetKey, clear]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const echo = (window as Window).Echo;

    if (!echo) {
      return;
    }

    const channel = echo.private('control-room');

    channel.listen(EVENT, (event: { scan_tag?: ScanTaggedPayload }) => {
      const payload = event?.scan_tag;

      if (!payload) {
        return;
      }

      const row = rowFromBroadcast(payload);

      setRows((previous) => (previous.some((existing) => existing.id === row.id) ? previous : [row, ...previous]));
    });

    return () => {
      channel.stopListening(EVENT);
    };
  }, [enabled]);

  const pushedRowsBySite = useMemo(() => {
    const bySite: Record<number, ScanTagRow[]> = {};

    rows.forEach((row) => {
      if (row.client_site_id === null) {
        return;
      }

      bySite[row.client_site_id] = [...(bySite[row.client_site_id] ?? []), row];
    });

    return bySite;
  }, [rows]);

  const unsitedCount = useMemo(() => rows.filter((row) => row.client_site_id === null).length, [rows]);

  return { pushedRows: rows, pushedRowsBySite, unsitedCount, clear };
}

export default useScanTagStream;
