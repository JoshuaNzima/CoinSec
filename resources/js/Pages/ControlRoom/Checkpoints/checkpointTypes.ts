import type { PageProps } from '@/types';

// ===================================================================
// Checkpoints cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `ControlRoom\CheckpointController` actually returns.
// The page used to read its props through an unchecked cast to the shared
// Inertia props type and declare four loose interfaces inline in
// the page body, so its dialogs and its cards could disagree about what a
// checkpoint is. Declaring them once here is what lets the page drop the cast
// for a typed `usePage<CheckpointPageProps>()` (core 1.1, design contract 8.9).
// ===================================================================

/** A client, as a checkpoint's site names it. */
export interface CheckpointClientRef {
  id: number;
  name: string;
}

/** The site a checkpoint belongs to, as the index maps `clientSite`. */
export interface CheckpointSite {
  id: number;
  name: string;
  qr_code?: string | null;
  status?: string | null;
  client?: CheckpointClientRef | null;
}

/** The two checkpoint technologies the controller accepts (`in:qr,nfc`). */
export type CheckpointType = 'qr' | 'nfc';

/** One checkpoint, as `CheckpointController::index` maps it. */
export interface CheckpointRow {
  id: number;
  name: string;
  code: string;
  type: CheckpointType;
  description?: string | null;
  is_active: boolean;
  requires_photo: boolean;
  scan_radius_meters: number;
  /** A decimal column: Eloquent may serialise it as a string or a number. */
  latitude?: number | string | null;
  longitude?: number | string | null;
  site: CheckpointSite | null;
}

/** A site selectable into a checkpoint, as the index sends the `sites` list. */
export interface CheckpointSiteOption {
  id: number;
  name: string;
  client_name?: string | null;
}

/** The filter values the index round-trips through the query string. */
export interface CheckpointServerFilters {
  site_id?: string | null;
  status?: string | null;
}

/** The payload `ControlRoom\CheckpointController::index` renders the page with. */
export interface CheckpointPageData {
  checkpoints: CheckpointRow[];
  sites: CheckpointSiteOption[];
  filters: CheckpointServerFilters;
}

export type CheckpointPageProps = PageProps & CheckpointPageData;

/**
 * The create/edit form's payload.
 *
 * Every id and coordinate is a string, because they arrive from a `<select>`
 * or a number input and the controller validates them as `exists:`/`numeric`
 * keys; `scan_radius_meters` is the one number the form holds natively.
 */
export interface CheckpointFormValues {
  client_site_id: string;
  name: string;
  type: CheckpointType;
  description: string;
  is_active: boolean;
  requires_photo: boolean;
  scan_radius_meters: number;
  latitude: string;
  longitude: string;
}

/** The subset of an Inertia form the shared form dialog binds to. */
export interface CheckpointFormBinding {
  data: CheckpointFormValues;
  setData: <K extends keyof CheckpointFormValues>(key: K, value: CheckpointFormValues[K]) => void;
}

/** How the list groups its rows. */
export type CheckpointGroupMode = 'site' | 'type' | 'none';

/** The two print layouts the QR pages offer. */
export type CheckpointPrintLayout = 'portrait' | 'landscape';

/**
 * Everything a QR view dialog needs from the row it shows.
 *
 * Deliberately narrower than `CheckpointRow`: the QR page's controller sends
 * only `id`, `name`, `code`, `type`, `is_active` and the site, while the
 * checkpoint index also sends the form fields (`requires_photo`,
 * `scan_radius_meters`, the coordinates). Typing the dialog against this
 * instead of the full row is what lets both pages share one dialog without
 * either of them casting (core 1.1, standard S8).
 */
export interface CheckpointQrTarget {
  id: number;
  name: string;
  code: string;
}

/** The empty create/edit form, so the two dialogs start from one definition. */
export const EMPTY_CHECKPOINT_FORM: CheckpointFormValues = {
  client_site_id: '',
  name: '',
  type: 'qr',
  description: '',
  is_active: true,
  requires_photo: false,
  scan_radius_meters: 50,
  latitude: '',
  longitude: '',
};

/** The checkpoint a QR print page renders, a narrower row than the list's. */
export interface CheckpointQrPrintTarget {
  id: number;
  name: string;
  code: string;
  type: string;
  site: CheckpointSite | null;
}

/** The payload `ControlRoom\CheckpointController::qrPrint` sends the print page. */
export interface CheckpointQrPrintData {
  checkpoint: CheckpointQrPrintTarget;
  /** The controller-generated QR image URL, ready to drop into an `<img>`. */
  qrUrl: string;
  layout: CheckpointPrintLayout;
}

export type CheckpointQrPrintProps = PageProps & CheckpointQrPrintData;
