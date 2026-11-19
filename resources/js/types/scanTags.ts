import type { PageProps } from '@/types';

/** The two read surfaces on the Scan Tags page. */
export type ScanTagTab = 'live' | 'history';

/** How the scan list is presented. */
export type ScanTagViewMode = 'grouped' | 'flat' | 'map';

/** Where a scan came from: a site QR code or a patrol checkpoint. */
export type ScanOrigin = 'site' | 'checkpoint';

/** The three-way location quality every scan carries. */
export type LocationQuality = 'high' | 'medium' | 'low';

/**
 * One scan row, exactly as `ScanTagResource` emits it.
 *
 * These are the keys the frontend groups and filters on, which is why nothing
 * here reaches into the raw `tags` payload - that survives only on the detail
 * payload.
 */
export interface ScanTagRow {
  id: number;
  client_site_id: number | null;
  client_id: number | null;
  zone_id: number | null;
  checkpoint_id: number | null;
  scanned_by: number | null;
  scanned_at: string | null;
  scan_origin: ScanOrigin;
  site_name: string | null;
  client_name: string | null;
  checkpoint_name: string | null;
  scanner_name: string | null;
  location_quality: LocationQuality | null;
  location_verified: boolean;
  latitude: number | null;
  longitude: number | null;
  geohash: string | null;
}

/** The quality rollup a site group header shows. */
export interface SiteGroupQuality {
  high: number;
  medium: number;
  low: number;
}

/** One site with scans in the active period. */
export interface SiteGroup {
  client_site_id: number;
  site_name: string | null;
  client_name: string | null;
  zone_name: string | null;
  scan_count: number;
  last_scan_at: string | null;
  quality: SiteGroupQuality;
}

/** A selector entry: an id to filter by and a label to show. */
export interface ScanTagFilterOption {
  id: number;
  label: string;
  client_name?: string | null;
  zone_name?: string | null;
}

export interface ScanTagFilterOptions {
  sites: ScanTagFilterOption[];
  clients: ScanTagFilterOption[];
  zones: ScanTagFilterOption[];
  supervisors: ScanTagFilterOption[];
}

/** The filter keys that are round-tripped through the URL. */
export type ScanTagFilterKey =
  | 'tab'
  | 'mode'
  | 'preset'
  | 'from'
  | 'to'
  | 'site'
  | 'client'
  | 'zone'
  | 'supervisor'
  | 'origin'
  | 'quality'
  | 'q'
  | 'page'
  | 'site_page';

/** Overrides handed to the navigation helper. */
export type ScanTagFilterOverrides = Partial<Record<ScanTagFilterKey, string | number | null | undefined>>;

/** The applied filter set, as the server round-trips it. */
export interface ScanTagFilters {
  tab: ScanTagTab;
  mode: ScanTagViewMode;
  preset: string;
  from: string | null;
  to: string | null;
  site: string | number | null;
  client: string | number | null;
  zone: string | number | null;
  supervisor: string | number | null;
  origin: string | null;
  quality: string | null;
  q: string | null;
}

/** The resolved period window, so the picker can re-render the selection. */
export interface ScanTagPeriod {
  preset: string;
  from: string | null;
  to: string | null;
}

/** The summary bar's figures. */
export interface ScanTagSummary {
  total: number;
  today: number;
  period: number;
  by_origin: Record<string, number>;
  by_quality: Record<string, number>;
  sites_with_scans: number;
}

/** Laravel's paginator envelope, narrowed to the fields the UI reads. */
export interface ScanTagPaginator<T> {
  data: T[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  from?: number | null;
  to?: number | null;
}

/** What the viewer is allowed to do. */
export interface ScanTagViewerCan {
  view_all_zones: boolean;
}

/** The site header on the single-site timeline. */
export interface ScanTagSiteHeader {
  id: number;
  name: string;
  address: string | null;
  client_name: string | null;
  zone_name: string | null;
  latitude: number | null;
  longitude: number | null;
  checkpoint_count: number;
}

/** Per-site period counts for the site timeline. */
export interface ScanTagSiteSummary {
  today: number;
  week: number;
  month: number;
  total: number;
  quality: SiteGroupQuality;
}

/** The side drawer's payload, mirroring `ScanTagDetailResource`. */
export interface ScanTagDetail {
  success: boolean;
  id: number;
  checkpoint_scan_id: number | null;
  scanned_at: string | null;
  guard: {
    name: string;
    phone: string | null;
    position: string;
  };
  checkpoint: {
    id: number | null;
    name: string;
    code: string | null;
    type: string;
    scan_radius_meters: number;
  };
  site: {
    id: number | null;
    name: string;
    address: string | null;
  };
  client: {
    id: number | null;
    name: string;
  };
  scan_type: string;
  scan_origin: ScanOrigin;
  location: {
    latitude: number | null;
    longitude: number | null;
    verified: boolean;
    quality: string;
  };
  device_info: string | null;
  notes: string | null;
  tags: Record<string, unknown>;
}

/** Props shared by every scan-tags surface. */
export interface ScanTagCommonProps {
  summary: ScanTagSummary;
  filterOptions: ScanTagFilterOptions;
  filters: ScanTagFilters;
  period: ScanTagPeriod;
  viewerCan: ScanTagViewerCan;
}

/**
 * `usePage` constrains its generic to `Record<string, unknown>`, and an
 * interface carries no index signature, so the page-props payloads below are
 * intersected with one rather than loosening the interfaces themselves.
 */
type PagePropsFor<T> = PageProps<T & Record<string, unknown>>;

/** The grouped / flat overview and the history view. */
export type ScanTagsPageProps = PagePropsFor<
  ScanTagCommonProps & {
    tab: ScanTagTab;
    mode: ScanTagViewMode;
    groups: ScanTagPaginator<SiteGroup> | null;
    tags: ScanTagPaginator<ScanTagRow> | null;
  }
>;

/** The single-site timeline. */
export type ScanTagSitePageProps = PagePropsFor<
  Pick<ScanTagCommonProps, 'filterOptions' | 'filters' | 'period' | 'viewerCan'> & {
    site: ScanTagSiteHeader;
    summary: ScanTagSiteSummary;
    scans: ScanTagPaginator<ScanTagRow>;
  }
>;

/** The JSON payload the history endpoint answers when asked for JSON. */
export interface ScanTagRowsResponse {
  tags: ScanTagRow[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

/** The JSON payload the summary endpoint answers with. */
export interface ScanTagSummaryResponse {
  summary: ScanTagSummary;
  groups: SiteGroup[];
  groups_meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  period: ScanTagPeriod;
}

/** One row of the live push the `ScanTagged` broadcast carries. */
export interface ScanTaggedPayload {
  id: number;
  tags: Record<string, unknown>;
  created_at: string | null;
  checkpoint_scan_id: number | null;
  client_site_id: number | null;
  site_name: string | null;
  scan_origin: ScanOrigin | null;
  scanned_at: string | null;
}

/**
 * Turn a broadcast row into something the table can render, so a pushed scan
 * looks the same as one that came back from the server.
 */
export function rowFromBroadcast(payload: ScanTaggedPayload): ScanTagRow {
  const tags = payload.tags ?? {};
  const string = (key: string): string | null => {
    const value = tags[key];

    return typeof value === 'string' && value !== '' ? value : null;
  };
  const number = (key: string): number | null => {
    const value = tags[key];

    return value === null || value === undefined || value === '' ? null : Number(value);
  };

  return {
    id: payload.id,
    client_site_id: payload.client_site_id,
    client_id: number('client_id'),
    zone_id: number('zone_id'),
    checkpoint_id: number('checkpoint_id'),
    scanned_by: number('supervisor_id'),
    scanned_at: payload.scanned_at ?? string('scanned_at'),
    scan_origin: payload.scan_origin ?? (string('scan_origin') as ScanOrigin | null) ?? 'checkpoint',
    site_name: payload.site_name ?? string('site_name'),
    client_name: string('client_name'),
    checkpoint_name: string('checkpoint_name'),
    scanner_name: string('supervisor_name'),
    location_quality: (string('location_quality') as LocationQuality | null) ?? null,
    location_verified: Boolean(tags['location_verified']),
    latitude: number('latitude'),
    longitude: number('longitude'),
    geohash: string('geohash'),
  };
}
