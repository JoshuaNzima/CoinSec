import { clientRoutes } from '../Clients/clientRoutes';
import type { ClientQrLayout } from '../Clients/clientRoutes';
import { checkpointRoutes } from '../Checkpoints/checkpointRoutes';
import type { CheckpointPrintLayout } from '../Checkpoints/checkpointTypes';

// ===================================================================
// QR code window actions (master Wave 3.1, Control Room cluster)
// ===================================================================
// Opening a print sheet and starting a ZIP download, in one place. The old page
// repeated `window.open(url + '?layout=landscape', '_blank',
// 'width=900,height=700')` four times and built `window.location.href` from a named route
// three times, so a change to a window size or a route name had seven copies to
// find. The layout decides the window shape, so it is declared once.
// ===================================================================

/** The popup dimensions each layout prints at. */
const PRINT_WINDOW_SIZE: Record<'portrait' | 'landscape', string> = {
  portrait: 'width=600,height=800',
  landscape: 'width=900,height=700',
};

/**
 * Open a resolved URL in a popup.
 *
 * A resolver that could not find its route hands back `'#'` instead of
 * throwing; opening that would navigate the operator to the current page in a
 * popup, so it is refused (core 5.1).
 */
function openIfResolved(url: string, features: string): void {
  if (url === '#') return;
  window.open(url, '_blank', features);
}

/** Print one client site's sheet in the given layout. */
export function openSiteQrPrint(siteId: number, layout: ClientQrLayout = 'portrait'): void {
  openIfResolved(clientRoutes.siteQrPrint(siteId, layout), PRINT_WINDOW_SIZE[layout]);
}

/** Print one checkpoint's sheet in the given layout. */
export function openCheckpointQrPrint(
  checkpointId: number,
  layout: CheckpointPrintLayout = 'portrait',
): void {
  openIfResolved(checkpointRoutes.qrPrint(checkpointId, layout), PRINT_WINDOW_SIZE[layout]);
}

/**
 * Start a download.
 *
 * The QR ZIP routes stream a file from a GET, so a plain navigation is the
 * download; a `#` is refused for the same reason as above.
 */
export function startDownload(url: string): void {
  if (url === '#') return;
  window.location.href = url;
}
