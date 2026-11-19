import {
  DISPATCH_STATUS_LABELS,
  type DispatchDriverRef,
  type DispatchOpenRow,
  type DispatchRecentRow,
  type DispatchStats,
  type DispatchVehicleRef,
} from './dispatchTypes';

// ===================================================================
// Dispatches presentation helpers (master Wave 3.1, Control Room cluster)
// ===================================================================
// The label, tone and formatting derivations the open list, the recent list and
// the two dialogs all need. They were re-declared inline in the page body -
// `d.vehicle?.tag`, `d.driver?.name || '—'` and the raw `dispatched_at` string
// each written out three times - which is how three copies of one rule drift.
// One definition, every component reads it.
// ===================================================================

/** The neutral badge classes an unknown status falls back to. */
const STATUS_FALLBACK_CLASSES = 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';

/** The badge classes for each status the dispatch surface can produce. */
const STATUS_CLASSES: Record<string, string> = {
  dispatched: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  returned: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
  cancelled: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
};

/** Turn a stored status into its label, or a spaced form of the raw value. */
export function dispatchStatusLabel(status: string | null | undefined): string {
  if (!status) return 'Unknown';
  return DISPATCH_STATUS_LABELS[status] ?? status.replace(/_/g, ' ');
}

/** Turn a stored status into badge classes readable in both themes (contract 8.13). */
export function dispatchStatusClasses(status: string | null | undefined): string {
  if (!status) return STATUS_FALLBACK_CLASSES;
  return STATUS_CLASSES[status] ?? STATUS_FALLBACK_CLASSES;
}

/** The vehicle's tag, or a placeholder when the vehicle row is gone. */
export function vehicleTag(vehicle: DispatchVehicleRef | null | undefined): string {
  return vehicle?.tag || 'Unknown vehicle';
}

/** A vehicle's make and model joined for display, or an empty string. */
export function vehicleModel(vehicle: DispatchVehicleRef | null | undefined): string {
  return [vehicle?.make, vehicle?.model].filter(Boolean).join(' ');
}

/** The driver's name, or a placeholder when the guard row is gone. */
export function driverName(driver: DispatchDriverRef | null | undefined): string {
  return driver?.name || 'Unassigned';
}

/**
 * A timestamp as date and time on one line, or an em dash when the column is
 * empty. The controller sends `toDateTimeString()` output (`Y-m-d H:i:s`),
 * which Safari will not parse without the date/time separator normalised.
 */
export function formatDispatchDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value.replace(' ', 'T'));
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A fuel reading as a percentage, or an em dash when it was never recorded. */
export function formatFuelLevel(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${value}%`;
}

/** An odometer reading, or an em dash when it was never recorded. */
export function formatOdometer(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return value.toLocaleString();
}

/**
 * The four headline figures, derived once from the payload the controller sent.
 *
 * Every figure is a count over rows already in the page's props, so nothing is
 * queried twice and no second copy of a count exists (standard S8). `fleet` is
 * the length of the option list the controller offered, which is the active fleet.
 */
export function dispatchStats(
  open: DispatchOpenRow[],
  recent: DispatchRecentRow[],
  vehicleCount: number,
): DispatchStats {
  const returned = recent.filter((dispatch) => dispatch.status === 'returned').length;
  return {
    open: open.length,
    returned,
    tracked: recent.length,
    fleet: vehicleCount,
  };
}
