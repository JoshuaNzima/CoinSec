import { jsonWriteHeaders } from '@/utils/csrf';
import { cameraRoutes } from './cameraRoutes';
import type { CameraType, QuickImportResult } from './cameraTypes';

// ===================================================================
// The one camera endpoint that is not an Inertia visit
// ===================================================================
// Importing a whole device's channels answers with a JSON summary rather than
// a redirect, so the dialog can report "Imported 12 cameras" without a page
// reload. `ImportCamerasModal.tsx` reached it with a hand-rolled `fetch` that
// spelled the URL out as an inline named-route lookup, read the CSRF token from a local
// copy of the meta-tag lookup, and treated every failure - a rejected
// connection, a 500, a body that would not parse - as the same string.
//
// The request lives here so the dialog decides only what to show, and the
// result carries enough for it to tell "imported 0 because they already exist"
// from "the device refused us".
// ===================================================================

/** The outcome of a JSON call: whether it landed, and what it carried. */
export interface CameraRequestResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
}

/** What the dialog asks for. */
export interface QuickImportRequest {
  nvrId: number | string;
  /** How many channels the device has, as the operator entered it. */
  channelCount: number;
  cameraType: CameraType;
}

/**
 * Import a fixed number of channels from an NVR, in one request.
 *
 * The same endpoint updates the device's channel count, so it is also how the
 * operator corrects a count that was wrong when the device was added.
 */
export async function quickImportCameras({
  nvrId,
  channelCount,
  cameraType,
}: QuickImportRequest): Promise<CameraRequestResult<QuickImportResult>> {
  try {
    const response = await fetch(cameraRoutes.nvrQuickImport(nvrId), {
      method: 'POST',
      headers: jsonWriteHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify({
        channel_count: channelCount,
        camera_type: cameraType,
      }),
    });

    if (!response.ok) {
      return { ok: false, status: response.status, data: null };
    }

    return { ok: true, status: response.status, data: (await response.json()) as QuickImportResult };
  } catch {
    // A dropped connection is a failed import, not an exception the click
    // handler should have to catch.
    return { ok: false, status: 0, data: null };
  }
}
