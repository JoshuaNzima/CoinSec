// ===================================================================
// The guard record endpoints the dialogs read and write
// ===================================================================
// Two dialogs need a guard's full record - the details view and the edit form -
// and both need the compliance write. Keeping the JSON round trip here means
// the record shape and the error handling are decided once, and neither dialog
// has to know that the endpoint is a `fetch` rather than an Inertia visit.
// ===================================================================

import { safeRoute } from '@/utils/route';
import { jsonWriteHeaders } from '@/utils/csrf';
import type { GuardActionRoutes } from '@/Pages/Guards/guardActionRoutes';

/** The compliance fields a guard record carries. */
export interface ComplianceUpdate {
  fingerprint_registered?: boolean;
  uniform_issued?: boolean;
  equipment_issued?: string[];
}

/**
 * Read a guard's full record.
 *
 * Resolves to `null` when the mode has no JSON endpoint. Request failures
 * throw so the caller can explain why the record did not load.
 */
export async function fetchGuardRecord(
  routes: GuardActionRoutes,
  guardId: number,
  signal?: AbortSignal,
): Promise<Record<string, unknown> | null> {
  if (routes.guardJson === null) return null;

  let response: Response;
  try {
    response = await fetch(safeRoute(routes.guardJson, guardId), {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      signal,
    });
  } catch {
    if (signal?.aborted) throw new DOMException('The request was aborted.', 'AbortError');
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(body?.message || `Could not load guard details (error ${response.status}).`);
  }

  return (await response.json()) as Record<string, unknown>;
}

/**
 * Write a guard's compliance ticks and return the fields the server confirmed.
 *
 * Throws when the write did not land, with the server's own message where it
 * gave one. This used to resolve to `null` on every failure, which made a 403
 * (the role may not tick compliance) or a 500 look exactly like "nothing
 * happened": the box stayed unticked and nobody was told why. A tick that
 * cannot be saved now says so.
 */
export async function updateGuardCompliance(
  routes: GuardActionRoutes,
  guardId: number,
  data: ComplianceUpdate,
): Promise<Record<string, unknown>> {
  if (routes.compliance === null) {
    throw new Error('This view cannot change compliance.');
  }

  let response: Response;
  try {
    response = await fetch(safeRoute(routes.compliance, guardId), {
      method: 'POST',
      headers: jsonWriteHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(data),
    });
  } catch {
    throw new Error('Could not reach the server. Check your connection and try again.');
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    if (response.status === 403) {
      throw new Error(body?.message || 'You do not have permission to change this guard\'s compliance.');
    }
    if (response.status === 419) {
      throw new Error('Your session expired. Refresh the page and try again.');
    }
    throw new Error(body?.message || `Could not save compliance (error ${response.status}).`);
  }

  const result = (await response.json().catch(() => null)) as
    | { success?: boolean; message?: string; guard?: Record<string, unknown> }
    | null;

  if (!result?.success || !result.guard) {
    throw new Error(result?.message || 'The server did not confirm the change.');
  }

  return result.guard;
}
