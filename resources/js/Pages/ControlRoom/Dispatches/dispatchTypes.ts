import type { PageProps } from '@/types';

// ===================================================================
// Dispatches cluster types (master Wave 3.1, Control Room)
// ===================================================================
// One interface per shape `ControlRoom\VehicleDispatchController` actually
// returns. The page used to declare four loose interfaces inline and read its
// props through a `Props` type carrying `auth?: any`, which is where 25 of the
// module's remaining casts sat. Declaring the shapes once here is what lets the
// page drop the cast for a typed `usePage<DispatchIndexPageProps>()` (core 1.1,
// design contract 8.9).
// ===================================================================

/** A vehicle as the controller's `vehicles` option list serialises it. */
export interface DispatchVehicleOption {
  id: number;
  tag: string;
  make?: string | null;
  model?: string | null;
}

/**
 * A vehicle as a dispatch row references it. Every field is nullable: the
 * controller maps `$d->vehicle?->tag`, so a dispatch whose vehicle row was
 * deleted still serialises, with nulls.
 */
export interface DispatchVehicleRef {
  id: number | null;
  tag: string | null;
  make?: string | null;
  model?: string | null;
}

/** A driver as the controller's `drivers` option list serialises it. */
export interface DispatchDriverOption {
  id: number;
  name: string;
}

/** A driver as a dispatch row references them; null once the guard is gone. */
export interface DispatchDriverRef {
  id: number | null;
  name: string | null;
}

/** An active client site, selectable as a dispatch origin or destination. */
export interface DispatchSiteOption {
  id: number;
  name: string;
}

/** One dispatch still out, as `VehicleDispatchController::index` serialises it. */
export interface DispatchOpenRow {
  id: number;
  vehicle: DispatchVehicleRef;
  driver: DispatchDriverRef;
  odometer_out: number | null;
  fuel_level_out: number | null;
  origin_site_id: number | null;
  destination_site_id: number | null;
  dispatched_at: string | null;
  purpose: string | null;
}

/** One row of the recent-activity list. */
export interface DispatchRecentRow {
  id: number;
  vehicle: DispatchVehicleRef;
  driver: DispatchDriverRef;
  status: string;
  dispatched_at: string | null;
  returned_at: string | null;
}

/**
 * The four headline figures the page derives from the payload it was sent.
 *
 * `open` is dispatches still out, `returned` and `tracked` count the recent log,
 * and `fleet` is the length of the controller's option list.
 */
export interface DispatchStats {
  open: number;
  returned: number;
  tracked: number;
  fleet: number;
}

/** The payload `VehicleDispatchController::index` renders the page with. */
export interface DispatchIndexPageData {
  openDispatches: DispatchOpenRow[];
  recentDispatches: DispatchRecentRow[];
  vehicles: DispatchVehicleOption[];
  drivers: DispatchDriverOption[];
  sites: DispatchSiteOption[];
}

export type DispatchIndexPageProps = PageProps & DispatchIndexPageData;

/**
 * The create form's payload. A select holds a string, so `''` is a real value
 * here - it means "nothing chosen" - and the field unions carry it rather than
 * casting it away; the empty string is assignable to `number | ''`, which is
 * why the old body's empty-string casts are gone.
 */
export interface CreateDispatchFormValues {
  vehicle_id: number | '';
  driver_id: number | '';
  origin_site_id: number | '';
  destination_site_id: number | '';
  odometer_out: number | '';
  fuel_level_out: number | '';
  purpose: string;
  notes_out: string;
}

/** The create form's starting values, so the dialog starts from one definition. */
export const EMPTY_CREATE_DISPATCH: CreateDispatchFormValues = {
  vehicle_id: '',
  driver_id: '',
  origin_site_id: '',
  destination_site_id: '',
  odometer_out: '',
  fuel_level_out: '',
  purpose: '',
  notes_out: '',
};

/** The subset of an Inertia form the shared create-field body binds to. */
export interface CreateDispatchFormBinding {
  data: CreateDispatchFormValues;
  setData: <K extends keyof CreateDispatchFormValues>(key: K, value: CreateDispatchFormValues[K]) => void;
  errors: Partial<Record<keyof CreateDispatchFormValues, string>>;
}

/** The return form's payload. */
export interface ReturnDispatchFormValues {
  odometer_in: number | '';
  fuel_level_in: number | '';
  notes_in: string;
}

/** The return form's starting values. */
export const EMPTY_RETURN_DISPATCH: ReturnDispatchFormValues = {
  odometer_in: '',
  fuel_level_in: '',
  notes_in: '',
};

/** The status values this surface can render, keyed for the display helper. */
export const DISPATCH_STATUS_LABELS: Record<string, string> = {
  dispatched: 'Dispatched',
  returned: 'Returned',
  cancelled: 'Cancelled',
};
