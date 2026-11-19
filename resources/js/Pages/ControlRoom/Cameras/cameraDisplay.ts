import { formatDateMW } from '@/Components/format';
import type { CameraSiteOption } from '../types';

// ===================================================================
// How the camera surface renders a status, a device and a timestamp
// ===================================================================
// The same two status maps - one for cameras, one for NVRs - were pasted into
// `Index.tsx`, `CameraCard.tsx`, `Show.tsx`, `NvrDevices.tsx`, `NvrShow.tsx`
// and `ImportCamerasModal.tsx`, and the same "endpoint:port" line and site
// label were written out in three of them. Six copies of a colour pair is six
// places to miss when the palette changes, and the copies had already drifted:
// `Show.tsx` and `CameraCard.tsx` carried a `maintenance` entry the NVR pages
// did not, and every one of them defaulted differently for an unknown status.
//
// This module is the one definition. It holds strings only - the icon-bearing
// badges are components (`CameraStatusBadge`, `NvrStatusBadge`) so this file
// stays importable from anywhere, including a test.
// ===================================================================

/** The fallback colour pair for a status the payload does not describe. */
const NEUTRAL_STYLE = 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-100';

/**
 * The camera statuses, in the order the forms and filters list them.
 *
 * `CameraController` validates exactly these four.
 */
export const CAMERA_STATUS_OPTIONS = [
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'disabled', label: 'Disabled' },
] as const;

/**
 * The NVR device statuses, in list order.
 *
 * `NvrDeviceController` validates exactly these four, and `error` is the one
 * that differs from the camera set.
 */
export const NVR_STATUS_OPTIONS = [
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
  { value: 'error', label: 'Error' },
  { value: 'disabled', label: 'Disabled' },
] as const;

/** Badge colours per camera status, each with its `dark:` counterpart. */
export const CAMERA_STATUS_STYLES: Record<string, string> = {
  online: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
  offline: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
  maintenance: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
  disabled: NEUTRAL_STYLE,
};

/** Badge colours per NVR status. */
export const NVR_STATUS_STYLES: Record<string, string> = {
  online: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200',
  offline: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
  error: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200',
  disabled: NEUTRAL_STYLE,
};

/** The badge classes for a camera status, neutral when it is not one we know. */
export function cameraStatusStyle(status?: string | null): string {
  if (!status) return NEUTRAL_STYLE;
  return CAMERA_STATUS_STYLES[status] ?? NEUTRAL_STYLE;
}

/** The badge classes for an NVR status, neutral when it is not one we know. */
export function nvrStatusStyle(status?: string | null): string {
  if (!status) return NEUTRAL_STYLE;
  return NVR_STATUS_STYLES[status] ?? NEUTRAL_STYLE;
}

/** A status as prose: `online` -> `Online`, an empty value -> `-`. */
export function statusLabel(status?: string | null): string {
  if (!status) return '-';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

/** `nvr` -> `NVR`, `dvr` -> `DVR`, anything else upper-cased. */
export function deviceTypeLabel(deviceType?: string | null): string {
  return (deviceType ?? '').toUpperCase();
}

/**
 * A site as the selectors and rows label it.
 *
 * `NVR/DVR` rows and both filter bars show the client ahead of the site so two
 * sites with the same name under different clients stay distinguishable.
 */
export function siteLabel(site?: CameraSiteOption | null | { name?: string; client?: { name?: string } | null }): string {
  if (!site) return '-';
  const siteName = String(site.name ?? '').trim();
  const clientName = String(site.client?.name ?? '').trim();
  if (clientName && siteName) return `${clientName} • ${siteName}`;
  return siteName || clientName || '-';
}

/** A device's brand and model as one line: `Hikvision DS-7608NI-K2`. */
export function deviceModelLine(brand?: string | null, model?: string | null): string {
  return [brand, model].map((part) => String(part ?? '').trim()).filter(Boolean).join(' ') || '-';
}

/** A device's public endpoint as the rows print it, defaulting the port to 80. */
export function connectionLabel(host?: string | null, port?: number | null): string {
  const target = String(host ?? '').trim();
  if (!target) return '-';
  return `${target}:${port || 80}`;
}

/**
 * The public URL as the detail page prints it: protocol, host, port and path.
 *
 * Kept separate from `connectionLabel` because the detail card shows the path
 * the stream is fetched from, and the list row has no room for it.
 */
export function publicUrlLabel(device: {
  public_protocol?: string | null;
  public_host?: string | null;
  public_port?: number | null;
  public_path?: string | null;
}): string {
  const host = String(device.public_host ?? '').trim();
  if (!host) return '-';
  const protocol = String(device.public_protocol ?? '').trim() || 'http';
  const port = device.public_port ? `:${device.public_port}` : '';
  const path = String(device.public_path ?? '').trim();
  return `${protocol}://${host}${port}${path}`;
}

/** `3 / 16` - the imported channels over the device's channel count. */
export function channelSummary(active?: number | null, total?: number | null): string {
  return `${active ?? 0} / ${total ?? 0}`;
}

/** `1 camera` / `4 cameras`, for the page descriptions and section headers. */
export function countLabel(count: number, singular: string, plural?: string): string {
  return `${count} ${count === 1 ? singular : (plural ?? `${singular}s`)}`;
}

/**
 * A timestamp as the viewer's own date and time, or `Never` when absent.
 *
 * `formatDateMW` is the repository's formatter; the old bodies called
 * `new Date(value).toLocaleString()` directly, which rendered the same instant
 * differently on each surface.
 */
export function timestampLabel(value?: string | null): string {
  if (!value) return 'Never';
  return formatDateMW('en-MW', value);
}

/**
 * How long a clip ran, from its own start and end times.
 *
 * The recordings table used to read a `duration` column off the payload. There
 * is no such column on `camera_recordings` (the model even listed it as
 * fillable), so every row printed "0 min" - the panel's duration column could
 * not be right. The table does store `start_time` and `end_time`, so the length
 * is derived from those, and an incomplete pair reads as '-' rather than "0".
 */
export function recordingDurationLabel(startTime?: string | null, endTime?: string | null): string {
  if (!startTime || !endTime) return '-';

  const start = new Date(startTime).getTime();
  const end = new Date(endTime).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return '-';

  return `${Math.round((end - start) / 60000)} min`;
}

/**
 * The channel numbers an import covers when it takes "all channels".
 *
 * One-based, because the NVR's channels are numbered from 1 in the controller,
 * in `cameras.nvr_channel` and on the device itself.
 */
export function channelRange(channelCount: number): number[] {
  const total = Number.isFinite(channelCount) && channelCount > 0 ? Math.floor(channelCount) : 0;
  return Array.from({ length: total }, (_, index) => index + 1);
}
