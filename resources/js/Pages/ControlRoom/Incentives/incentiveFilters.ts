import { router } from '@inertiajs/react';
import type { BalancePeriod, EntryServerFilters, SupervisorServerFilters } from './incentiveTypes';
import { incentiveRoutes } from './incentiveRoutes';

// ===================================================================
// Incentives filter navigation (master Wave 3.1, Control Room)
// ===================================================================
// Both list pages filtered by assigning `window.location.href` to a URL they
// had assembled from `window.location.search`. That left Inertia entirely:
// every filter change reloaded the whole document, dropped scroll position and
// re-downloaded the bundle, and a filter value containing `&` or `#` was
// neither encoded nor escaped. These helpers go through the Inertia router,
// which sends an XHR, keeps the page instance and encodes the query itself.
// ===================================================================

/** A filter value as the query string carries it. */
type FilterValue = string | number | null | undefined;

/**
 * Drop empty values, so an unset filter is *absent* rather than `status=`.
 *
 * The controller tests `$request->has('status')`, and `?status=` would satisfy
 * `has()` and filter to nothing.
 */
function pruneEmpty(filters: Record<string, FilterValue>): Record<string, string | number> {
  const query: Record<string, string | number> = {};
  Object.entries(filters).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '' || value === 'all') return;
    query[key] = value;
  });
  return query;
}

/**
 * The filter set as a plain query record for the shared `Pagination`.
 *
 * `Pagination` declares `filters?: Record<string, any>`, and a TypeScript
 * `interface` has no implicit index signature, so passing one of the typed
 * filter interfaces straight in does not compile. Spreading into a plain
 * record - as this does - does.
 */
export function toQueryRecord(filters: Record<string, FilterValue>): Record<string, string | number> {
  return { ...pruneEmpty(filters) };
}

/**
 * Re-request the entries list with one filter changed, keeping the others.
 *
 * `replace: true` keeps every filter click out of the history stack, so Back
 * leaves the page instead of stepping through the eight filter combinations
 * the operator tried on the way.
 */
export function applyEntryFilters(current: EntryServerFilters, changed: Partial<EntryServerFilters>): void {
  const merged: Record<string, FilterValue> = { ...current, ...changed };
  delete merged.page;
  router.get(incentiveRoutes.entries(), pruneEmpty(merged), {
    preserveState: true,
    preserveScroll: true,
    replace: true,
  });
}

/** The same for the supervisor records list, whose filters are year/month/status. */
export function applySupervisorFilters(
  current: SupervisorServerFilters,
  changed: Partial<SupervisorServerFilters>,
): void {
  const merged: Record<string, FilterValue> = { ...current, ...changed };
  delete merged.page;
  router.get(incentiveRoutes.supervisor(), pruneEmpty(merged), {
    preserveState: true,
    preserveScroll: true,
    replace: true,
  });
}

/** Clear every entries filter, keeping the current page size out of it. */
export function clearEntryFilters(): void {
  router.get(incentiveRoutes.entries(), {}, { preserveState: true, preserveScroll: true, replace: true });
}

/**
 * Re-request the all-supervisors balance list for a different month.
 *
 * The controller has always read `year` and `month` from the request, but the
 * page offered no control that set them and its one button - Export - had no
 * handler at all, so the period could not be changed from the interface. This
 * is what the period picker now calls.
 */
export function applyBalanceFilters(current: BalancePeriod, changed: Partial<BalancePeriod>): void {
  const merged: Record<string, FilterValue> = { ...current, ...changed };
  delete merged.page;
  router.get(incentiveRoutes.supervisorBalances(), pruneEmpty(merged), {
    preserveState: true,
    preserveScroll: true,
    replace: true,
  });
}

/**
 * The CSV download URL for the current entries filters.
 *
 * Handed to `window.open`, which needs a real URL rather than a router visit,
 * so this is the one place on the surface that builds one by hand - through
 * `URLSearchParams`, which encodes it, and on top of `incentiveRoutes`, so a
 * renamed route still fails loudly rather than pointing at nothing.
 */
export function entryExportUrl(filters: EntryServerFilters): string {
  const params = new URLSearchParams();
  Object.entries(pruneEmpty({ ...filters })).forEach(([key, value]) => params.set(key, String(value)));
  params.set('export', 'csv');
  return `${incentiveRoutes.entries()}?${params.toString()}`;
}
