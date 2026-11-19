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
 * Resolves to `null` when the mode has no JSON endpoint or the request fails,
 * so the caller shows an empty dialog rather than an exception.
 */
export async function fetchGuardRecord(
  routes: GuardActionRoutes,
  guardId: number,
  signal?: AbortSignal,
): Promise<Record<string, unknown> | null> {
  if (routes.guardJson === null) return null;

  try {
    const response = await fetch(safeRoute(routes.guardJson, guardId), {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      signal,
    });

    if (!response.ok) return null;
    return (await response.json()) as Record<string, unknown>;
  } catch {
    // An abort is the dialog closing; a network failure is a missing record.
    // Both end the same way for the caller.
    return null;
  }
}

/**
 * Write a guard's compliance ticks and return the fields the server confirmed.
 *
 * Resolves to `null` when the mode cannot write compliance or the request
 * failed, so the caller leaves the record it already has untouched.
 */
export async function updateGuardCompliance(
  routes: GuardActionRoutes,
  guardId: number,
  data: ComplianceUpdate,
): Promise<Record<string, unknown> | null> {
  if (routes.compliance === null) return null;

  try {
    const response = await fetch(safeRoute(routes.compliance, guardId), {
      method: 'POST',
      headers: jsonWriteHeaders(),
      credentials: 'same-origin',
      body: JSON.stringify(data),
    });

    if (!response.ok) return null;

    const result = (await response.json()) as { success?: boolean; guard?: Record<string, unknown> };
    return result.success && result.guard ? result.guard : null;
  } catch {
    return null;
  }
}
