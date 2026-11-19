import { safeRoute } from '@/utils/route';

// ===================================================================
// QR code route resolver (master Wave 3.1, Control Room cluster)
// ===================================================================
// The four routes this page owns. It deliberately holds *only* those: the site
// QR images and their print sheets already resolve through
// `Clients/clientRoutes`, and the checkpoint QR images, their two print sheets
// and the bulk checkpoint ZIP through `Checkpoints/checkpointRoutes`. The old
// body spelled all ten of them out inline - twelve named-route calls counting
// the two query-string layouts - so a renamed route threw and blanked the page
// instead of returning a dead link (core 5.1, design contract 8.11).
// ===================================================================

/** Every route the QR code management page owns. */
export const qrCodeRoutes = {
  /** The page itself. */
  index: (): string => safeRoute('control-room.qr-codes.index'),

  /**
   * Generate-and-download every site, zone and checkpoint QR as one ZIP.
   *
   * Despite the name it is a GET that writes: the controller backfills any
   * missing site `qr_code`, persists what it generates and streams the ZIP.
   */
  downloadBulk: (): string => safeRoute('control-room.qr-codes.download-bulk'),

  /** The ZIP of what `downloadBulk` persisted on earlier runs. */
  downloadSaved: (): string => safeRoute('control-room.qr-codes.download-saved'),

  /** JSON: the saved QR files, grouped by kind, with their public URLs. */
  listSaved: (): string => safeRoute('control-room.qr-codes.list-saved'),
} as const;
