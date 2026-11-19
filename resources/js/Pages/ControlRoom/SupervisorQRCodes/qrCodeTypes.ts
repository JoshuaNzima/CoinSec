import type { PageProps } from '@/types';

// ===================================================================
// QR code surface types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `SupervisorQRCodesController::index` returns. The
// page used to declare three loose interfaces inline and type `checkpoints`
// as an array, while the controller sends a *paginator* (`paginate(500)
// ->through(...)`): on the page `checkpoints.filter` was therefore not a
// function, and the throw took the whole render with it. The paginator's
// shape is declared here so the page reads `checkpoints.data` and the type
// cannot drift back.
// ===================================================================

/** A client, as a checkpoint's site names it. */
export interface QrClientRef {
  id: number;
  name: string;
}

/** One site inside a zone, as the controller maps it. */
export interface QrSite {
  id: number;
  name: string;
  qr_code: string | null;
  status: string;
}

/** One zone with the sites the controller eager-loaded for it. */
export interface QrZone {
  id: number;
  name: string;
  code?: string | null;
  description?: string | null;
  sites?: QrSite[];
}

/** The site a checkpoint sits on. */
export interface QrCheckpointSite {
  id: number;
  name: string;
  qr_code?: string | null;
  status?: string | null;
  client?: QrClientRef | null;
}

/** One checkpoint, as the controller's paginator maps it. */
export interface QrCheckpoint {
  id: number;
  name: string;
  code: string;
  type: string;
  is_active: boolean;
  site: QrCheckpointSite | null;
}

/**
 * The checkpoint list as Inertia serialises a paginator.
 *
 * `links` and `meta` are omitted: nothing on this page pages through the list,
 * and naming fields no component reads would invite them to be trusted.
 */
export interface QrCheckpointPage {
  data: QrCheckpoint[];
}

/** The headline figures the stats row shows. */
export interface QrCodeTotals {
  zones: number;
  sites: number;
  sitesWithQr: number;
  sitesWithoutQr: number;
  checkpoints: number;
  activeCheckpoints: number;
}

/** The payload `SupervisorQRCodesController::index` renders the page with. */
export interface QrCodePageProps extends PageProps {
  zones: QrZone[];
  checkpoints: QrCheckpointPage;
}

/**
 * Which of the two lists the tabs show.
 *
 * The two print layouts are *not* redeclared here: the site sheets take the
 * clients cluster's `ClientQrLayout` and the checkpoint sheets take the
 * checkpoints cluster's `CheckpointPrintLayout`, so there stays one definition
 * per concept (standard S8).
 */
export type QrTab = 'sites' | 'checkpoints';
