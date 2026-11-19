import { scanTagDetailUrl, scanTagHistoryUrl, scanTagQueryString, scanTagSummaryUrl } from '@/utils/scanTagQuery';
import type {
  ScanTagDetail,
  ScanTagFilterOverrides,
  ScanTagFilters,
  ScanTagRowsResponse,
  ScanTagSummaryResponse,
} from '@/types/scanTags';

/** Headers that make Laravel answer JSON rather than an Inertia page. */
const JSON_HEADERS: HeadersInit = {
  Accept: 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
};

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    method: 'GET',
    headers: JSON_HEADERS,
    credentials: 'same-origin',
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

/**
 * A page of scan rows for the active filters - used by a site group's body,
 * which loads its own scans on expand rather than one query per group.
 */
export function fetchScanTagRows(
  filters: Partial<ScanTagFilters>,
  overrides: ScanTagFilterOverrides = {},
): Promise<ScanTagRowsResponse> {
  return getJson<ScanTagRowsResponse>(`${scanTagHistoryUrl()}${scanTagQueryString(filters, overrides)}`);
}

/** The group headers and counts, for the Live tab's periodic refresh. */
export function fetchScanTagSummary(filters: Partial<ScanTagFilters>): Promise<ScanTagSummaryResponse> {
  return getJson<ScanTagSummaryResponse>(`${scanTagSummaryUrl()}${scanTagQueryString(filters)}`);
}

/** One scan, for the side drawer. */
export function fetchScanTagDetail(scanTagId: number): Promise<ScanTagDetail> {
  return getJson<ScanTagDetail>(scanTagDetailUrl(scanTagId));
}
