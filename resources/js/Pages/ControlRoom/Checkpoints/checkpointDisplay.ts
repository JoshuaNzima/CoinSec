import type { CheckpointGroupMode, CheckpointRow, CheckpointType } from './checkpointTypes';

// ===================================================================
// Checkpoint presentation helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The derivations the page body used to compute inline: the four KPI figures
// and the site/type grouping the list renders. Extracting them keeps the page
// a shell and gives the stats grid and the list one definition each.
// ===================================================================

/** The four headline figures the stats grid renders. */
export interface CheckpointStats {
  total: number;
  active: number;
  qr: number;
  nfc: number;
}

/** Count the list once, rather than four `filter(...).length` passes per render. */
export function checkpointStats(checkpoints: CheckpointRow[]): CheckpointStats {
  return checkpoints.reduce<CheckpointStats>(
    (stats, checkpoint) => {
      stats.total += 1;
      if (checkpoint.is_active) stats.active += 1;
      if (checkpoint.type === 'qr') stats.qr += 1;
      else stats.nfc += 1;
      return stats;
    },
    { total: 0, active: 0, qr: 0, nfc: 0 },
  );
}

/** One rendered group: its label, and the rows under it. */
export interface CheckpointGroup {
  /** Stable key for React; the label is unique within a group-by. */
  key: string;
  label: string;
  checkpoints: CheckpointRow[];
}

/** The label an unassigned checkpoint falls under when grouped by site. */
const UNASSIGNED_LABEL = 'Unassigned';

/**
 * Group the list the way the "Group By" control selects.
 *
 * `none` yields a single pseudo-group so the caller has one render path.
 * `site` and `type` bucket and then sort their labels alphabetically, which is
 * what makes the list stable between renders.
 */
export function groupCheckpoints(checkpoints: CheckpointRow[], mode: CheckpointGroupMode): CheckpointGroup[] {
  if (mode === 'none') {
    return [{ key: 'all', label: 'All Checkpoints', checkpoints }];
  }

  const buckets = new Map<string, CheckpointRow[]>();
  for (const checkpoint of checkpoints) {
    const label = mode === 'site' ? checkpoint.site?.name || UNASSIGNED_LABEL : checkpoint.type.toUpperCase();
    const bucket = buckets.get(label);
    if (bucket) bucket.push(checkpoint);
    else buckets.set(label, [checkpoint]);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, rows]) => ({ key: label, label, checkpoints: rows }));
}

/** The ids of the QR checkpoints in a set - the only ones bulk-print accepts. */
export function printableQrIds(checkpoints: CheckpointRow[]): number[] {
  return checkpoints.filter((checkpoint) => checkpoint.type === 'qr').map((checkpoint) => checkpoint.id);
}

/** The label a checkpoint type is shown under. */
export function checkpointTypeLabel(type: CheckpointType): string {
  return type === 'qr' ? 'QR Code' : 'NFC Tag';
}
