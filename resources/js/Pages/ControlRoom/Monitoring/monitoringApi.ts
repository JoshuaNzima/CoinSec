// ===================================================================
// The Monitoring JSON round trips
// ===================================================================
// Two endpoints feed this surface and neither is an Inertia visit: the board
// polls `monitoring.data` and the site drilldown fetches `monitoring.site`.
// Both were hand-rolled `fetch` calls inside the page body, so the snapshot's
// error handling and the drilldown's "missing record" fallback lived next to
// the render code. Keeping them here means each endpoint's failure mode is
// decided once, and the hook and the dialog only see a value or null.
// ===================================================================

import { monitoringRoutes } from './monitoringRoutes';
import type { MonitoringSiteDetails, MonitoringSnapshot } from './monitoringTypes';

/**
 * Fetch the live snapshot for a window.
 *
 * Throws on a non-2xx response so the caller can surface the failure and retry;
 * an abort (the window changing, the component unmounting) also throws, and the
 * caller distinguishes it by name so it is not reported as an error.
 */
export async function fetchMonitoringSnapshot(range: string, signal?: AbortSignal): Promise<MonitoringSnapshot> {
  const response = await fetch(monitoringRoutes.data(range), {
    headers: { Accept: 'application/json' },
    credentials: 'same-origin',
    signal,
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return (await response.json()) as MonitoringSnapshot;
}

/**
 * Fetch one site's drilldown record.
 *
 * Resolves to `null` when the request fails, so the dialog shows "not found"
 * rather than throwing inside a click handler.
 */
export async function fetchMonitoringSite(
  siteId: number,
  signal?: AbortSignal,
): Promise<MonitoringSiteDetails | null> {
  try {
    const response = await fetch(monitoringRoutes.site(siteId), {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
      signal,
    });

    if (!response.ok) return null;
    return (await response.json()) as MonitoringSiteDetails;
  } catch {
    // An abort is the dialog closing; a network failure is a missing record.
    // Both end the same way for the caller.
    return null;
  }
}
