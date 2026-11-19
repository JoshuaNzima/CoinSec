import { checkpointRoutes } from './checkpointRoutes';
import type { CheckpointPrintLayout } from './checkpointTypes';

// ===================================================================
// Checkpoint print helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The three `window.open` calls the page body used to spell out inline: the
// single-checkpoint QR print in each layout, and the bulk-print page for a set
// of ids. They live here so the QR dialog and the list header share one
// definition of each window's size - the portrait and landscape sheets open at
// different sizes, which the page used to encode in two nearly identical
// functions.
// ===================================================================

/** Window features for the portrait QR sheet, matching the A4-ish portrait print. */
const PORTRAIT_WINDOW = 'width=600,height=800';

/** Window features for the landscape QR sheet - wider and shorter than portrait. */
const LANDSCAPE_WINDOW = 'width=900,height=700';

/** Open the printable QR page for one checkpoint in the given layout. */
export function openQrPrint(checkpointId: number, layout: CheckpointPrintLayout): void {
  const features = layout === 'landscape' ? LANDSCAPE_WINDOW : PORTRAIT_WINDOW;
  window.open(checkpointRoutes.qrPrint(checkpointId, layout), '_blank', features);
}

/** Open the bulk-print page for a set of checkpoint ids in the given layout. */
export function openBulkPrint(ids: number[], layout: CheckpointPrintLayout): void {
  if (ids.length === 0) return;
  window.open(checkpointRoutes.bulkPrint(ids, layout), '_blank');
}
