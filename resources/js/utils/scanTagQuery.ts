import { router } from '@inertiajs/react';
import type { ScanTagFilterOverrides, ScanTagFilters } from '@/types/scanTags';

/** The route names the scan-tags surfaces are reached by. */
export const SCAN_TAG_ROUTES = {
  index: 'control-room.scan-tags.index',
  history: 'control-room.scan-tags.history',
  site: 'control-room.scan-tags.site',
  summary: 'control-room.scan-tags.summary',
  export: 'control-room.scan-tags.export',
  show: 'control-room.scan-tags.show',
} as const;

/** The preset the Live tab opens on, and the one the server resolves for it. */
export const LIVE_PRESET = 'last_24_hours';

/** The preset the History tab opens on. */
export const HISTORY_PRESET = 'all';

export function scanTagsIndexUrl(): string {
  return route(SCAN_TAG_ROUTES.index);
}

export function scanTagHistoryUrl(): string {
  return route(SCAN_TAG_ROUTES.history);
}

export function scanTagSummaryUrl(): string {
  return route(SCAN_TAG_ROUTES.summary);
}

export function scanTagExportUrl(): string {
  return route(SCAN_TAG_ROUTES.export);
}

export function scanTagDetailUrl(scanTagId: number): string {
  return route(SCAN_TAG_ROUTES.show, scanTagId);
}

export function scanTagSiteUrl(siteId: number): string {
  return route(SCAN_TAG_ROUTES.site, siteId);
}

/**
 * Everything the server needs to rebuild the current view, minus the values
 * that would only be noise in a shareable URL.
 *
 * `page` and `site_page` are deliberately absent unless an override sets them,
 * so a filter change drops back to the first page of both paginators.
 *
 * @param filters the applied filters the server round-tripped
 * @param overrides the values being changed right now
 */
export function buildScanTagQuery(
  filters: Partial<ScanTagFilters>,
  overrides: ScanTagFilterOverrides = {},
): Record<string, string> {
  const merged: Record<string, string | number | null | undefined> = {
    tab: filters.tab,
    mode: filters.mode,
    preset: filters.preset,
    from: filters.from,
    to: filters.to,
    site: filters.site,
    client: filters.client,
    zone: filters.zone,
    supervisor: filters.supervisor,
    origin: filters.origin,
    quality: filters.quality,
    q: filters.q,
    ...overrides,
  };

  const query: Record<string, string> = {};

  Object.entries(merged).forEach(([key, value]) => {
    if (value === null || value === undefined || value === '') {
      return;
    }

    query[key] = String(value);
  });

  // A custom range is the only preset that carries from/to; every other preset
  // resolves to its own bounds server-side, so a stale range shipped next to
  // `preset=today` would only confuse the URL.
  if (query.preset !== 'custom') {
    delete query.from;
    delete query.to;
  }

  // The server already defaults these, so a plain view keeps a clean URL.
  if (query.tab === 'live') {
    delete query.tab;
  }

  if (query.mode === 'grouped') {
    delete query.mode;
  }

  return query;
}

/** Navigate to the grouped/flat page with the filters applied. */
export function navigateScanTags(filters: Partial<ScanTagFilters>, overrides: ScanTagFilterOverrides = {}): void {
  router.get(scanTagsIndexUrl(), buildScanTagQuery(filters, overrides), {
    preserveState: true,
    preserveScroll: true,
  });
}

/** Navigate to one site's timeline with the filters applied. */
export function navigateScanTagSite(
  siteId: number,
  filters: Partial<ScanTagFilters>,
  overrides: ScanTagFilterOverrides = {},
): void {
  router.get(scanTagSiteUrl(siteId), buildScanTagQuery(filters, overrides), {
    preserveState: true,
    preserveScroll: true,
  });
}

/** Leave the grouped view for one site's timeline, filters carried across. */
export function openScanTagSite(siteId: number, filters: Partial<ScanTagFilters>): void {
  router.get(scanTagSiteUrl(siteId), buildScanTagQuery(filters), { preserveScroll: true });
}

/** Back to the grouped overview from the single-site timeline. */
export function backToScanTags(filters: Partial<ScanTagFilters>): void {
  router.get(scanTagsIndexUrl(), buildScanTagQuery(filters), { preserveScroll: true });
}

/** The query string the CSV export and the JSON endpoints are called with. */
export function scanTagQueryString(filters: Partial<ScanTagFilters>, overrides: ScanTagFilterOverrides = {}): string {
  const query = buildScanTagQuery(filters, overrides);
  const encoded = new URLSearchParams(query).toString();

  return encoded ? `?${encoded}` : '';
}
