import { useCallback, useMemo, useState } from 'react';
import { router } from '@inertiajs/react';
import { checkpointRoutes } from './checkpointRoutes';
import { openBulkPrint, openQrPrint } from './checkpointPrint';
import { checkpointStats, groupCheckpoints, printableQrIds } from './checkpointDisplay';
import type { CheckpointStats, CheckpointGroup } from './checkpointDisplay';
import type {
  CheckpointGroupMode,
  CheckpointPrintLayout,
  CheckpointQrTarget,
  CheckpointRow,
  CheckpointServerFilters,
} from './checkpointTypes';

// ===================================================================
// Checkpoint list state (master Wave 3.1, Control Room cluster)
// ===================================================================
// Everything the list owns and derives: the grouping mode, the pending filter
// values, the bulk-print selection and layout, and the print/open handlers.
// Lifting them out of the page body is what lets the page be a shell that hands
// one `list` object to the header, the filters bar and the list.
//
// The two derivations - the KPI figures and the grouping - come from
// `checkpointDisplay`, so the stats grid and the list can never disagree with
// each other or with the array they both render.
// ===================================================================

export interface CheckpointListController {
  stats: CheckpointStats;
  groups: CheckpointGroup[];
  groupBy: CheckpointGroupMode;
  setGroupBy: (mode: CheckpointGroupMode) => void;
  printLayout: CheckpointPrintLayout;
  setPrintLayout: (layout: CheckpointPrintLayout) => void;
  selectedIds: number[];
  toggleSelect: (id: number) => void;
  /** Pending site filter, round-tripped to the server by `applyFilters`. */
  filterSite: string;
  setFilterSite: (value: string) => void;
  /** Pending status filter, round-tripped to the server by `applyFilters`. */
  filterStatus: string;
  setFilterStatus: (value: string) => void;
  applyFilters: () => void;
  clearFilters: () => void;
  /** Bulk-print the ticked QR checkpoints in the chosen layout. */
  printSelected: () => void;
  /** Bulk-print every QR checkpoint in a group. */
  printGroup: (group: CheckpointGroup) => void;
  /**
   * Open one checkpoint's printable QR sheet in the portrait layout.
   *
   * Typed against `CheckpointQrTarget`, not `CheckpointRow`: these two are
   * handed to the shared `CheckpointQrDialog`, which the QR code management
   * page renders over a narrower row, so they must accept that row too. They
   * read only the id.
   */
  printQr: (checkpoint: CheckpointQrTarget) => void;
  /** Open one checkpoint's printable QR sheet in the landscape layout. */
  printLandscapeQr: (checkpoint: CheckpointQrTarget) => void;
}

/**
 * The checkpoint list's own state and handlers.
 *
 * `filters` are the server's last-applied values, used only to seed the two
 * pending filter inputs - once mounted, the inputs are the source of truth
 * until `applyFilters` posts them back.
 */
export function useCheckpointList(
  checkpoints: CheckpointRow[],
  filters: CheckpointServerFilters,
): CheckpointListController {
  const [groupBy, setGroupBy] = useState<CheckpointGroupMode>('site');
  const [printLayout, setPrintLayout] = useState<CheckpointPrintLayout>('portrait');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [filterSite, setFilterSite] = useState(filters.site_id || '');
  const [filterStatus, setFilterStatus] = useState(filters.status || '');

  const stats = useMemo(() => checkpointStats(checkpoints), [checkpoints]);
  const groups = useMemo(() => groupCheckpoints(checkpoints, groupBy), [checkpoints, groupBy]);

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds((previous) =>
      previous.includes(id) ? previous.filter((selected) => selected !== id) : [...previous, id],
    );
  }, []);

  const printSelected = useCallback(() => {
    openBulkPrint(selectedIds, printLayout);
  }, [selectedIds, printLayout]);

  const printGroup = useCallback(
    (group: CheckpointGroup) => {
      openBulkPrint(printableQrIds(group.checkpoints), printLayout);
    },
    [printLayout],
  );

  const printQr = useCallback((checkpoint: CheckpointQrTarget) => {
    openQrPrint(checkpoint.id, 'portrait');
  }, []);

  const printLandscapeQr = useCallback((checkpoint: CheckpointQrTarget) => {
    openQrPrint(checkpoint.id, 'landscape');
  }, []);

  const applyFilters = useCallback(() => {
    router.get(
      checkpointRoutes.index(),
      { site_id: filterSite || undefined, status: filterStatus || undefined },
      { preserveState: true },
    );
  }, [filterSite, filterStatus]);

  const clearFilters = useCallback(() => {
    setFilterSite('');
    setFilterStatus('');
    router.get(checkpointRoutes.index(), {}, { preserveState: true });
  }, []);

  return {
    stats,
    groups,
    groupBy,
    setGroupBy,
    printLayout,
    setPrintLayout,
    selectedIds,
    toggleSelect,
    filterSite,
    setFilterSite,
    filterStatus,
    setFilterStatus,
    applyFilters,
    clearFilters,
    printSelected,
    printGroup,
    printQr,
    printLandscapeQr,
  };
}
