import { safeRoute } from '@/utils/route';
import type { CheckpointPrintLayout } from './checkpointTypes';

// ===================================================================
// Checkpoint route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// Every route the checkpoint surface posts to, links to or opens in a new tab,
// resolved once. The page used to spell eight named-route calls out inline -
// including the two QR print variants and the bulk-print query string - which
// is how a renamed route became a runtime 500 instead of a `#` link. Routing
// them through `safeRoute` means a missing route returns '#' rather than
// throwing and blanking the board (core 5.1, design contract 8.11).
// ===================================================================

/** The query the index round-trips through its filters. */
export interface CheckpointIndexQuery {
  site_id?: string;
  status?: string;
}

/** Every route the checkpoint surface reads, posts to or opens. */
export const checkpointRoutes = {
  /** The page itself. Query values are appended by the caller's `router.get`. */
  index: (): string => safeRoute('control-room.checkpoints.index'),

  store: (): string => safeRoute('control-room.checkpoints.store'),

  update: (id: number): string => safeRoute('control-room.checkpoints.update', id),

  destroy: (id: number): string => safeRoute('control-room.checkpoints.destroy', id),

  /** The checkpoint's QR PNG, shown in the view dialog. */
  qr: (id: number): string => safeRoute('control-room.checkpoints.qr', id),

  /**
   * The printable QR page. The layout travels as a query string, so a route
   * that fails to resolve returns a bare '#' rather than '#' with a query
   * glued on - the caller then opens the current page rather than a broken one.
   */
  qrPrint: (id: number, layout: CheckpointPrintLayout = 'portrait'): string => {
    const base = safeRoute('control-room.checkpoints.qr-print', id);
    if (base === '#') return base;
    return `${base}?layout=${layout}`;
  },

  /** The bulk-print page for a set of QR checkpoints and one layout. */
  bulkPrint: (ids: number[], layout: CheckpointPrintLayout): string => {
    const base = safeRoute('control-room.checkpoints.bulk-print');
    if (base === '#') return base;
    const params = new URLSearchParams();
    ids.forEach((id, index) => params.append(`ids[${index}]`, String(id)));
    params.set('layout', layout);
    return `${base}?${params.toString()}`;
  },

  /** The ZIP of every checkpoint's QR image. */
  downloadBulk: (): string => safeRoute('control-room.checkpoints.download-bulk'),
} as const;
