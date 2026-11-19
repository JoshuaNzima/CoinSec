import { useCallback, useState } from 'react';
import { router } from '@inertiajs/react';

// ===================================================================
// The company / site / status filters both camera lists share
// ===================================================================
// The camera list and the NVR/DVR list filter on the same three values, read
// them the same way from the same controller shape, and each re-reads its own
// index with the selection in the query string. `NvrDevices.tsx` and
// `Index.tsx` each carried their own copy of that state, a
// `normalizeFilter`/`initialFilterValue` pair and an `applyFilters` closure -
// and the two had already drifted, because only one of them cleared the site
// when the company changed.
//
// The hook is written once here against a route the caller supplies. The state
// is sentinel-free: an empty string means "all", which is what the query string
// carries and what the selects compare against (the Radix selects translate
// their own `__all__` option before they call in).
// ===================================================================

/** The three filter values, each `''` when unset. */
export interface ServerFilterValues {
  clientId: string;
  siteId: string;
  status: string;
}

/** The applied filters a controller echoes back, as it seeds the selects. */
export interface AppliedServerFilters {
  client_id?: number | string | null;
  site_id?: number | string | null;
  status?: string | null;
}

/** A filter value as the select reads it: anything empty becomes `''`. */
function toFilterValue(value: number | string | null | undefined): string {
  if (value === undefined || value === null) return '';
  const asString = String(value).trim();
  return asString === '' ? '' : asString;
}

export interface ServerFiltersState extends ServerFilterValues {
  /** Change the company, and clear the site with it. */
  setClientFilter: (clientId: string) => void;
  setSiteFilter: (siteId: string) => void;
  setStatusFilter: (status: string) => void;
}

/**
 * Keep the three filters and re-read a list with them.
 *
 * `reloadUrl` is resolved by the caller through its surface's route module, so
 * this hook never names an endpoint itself.
 */
export function useServerFilters(reloadUrl: string, applied: AppliedServerFilters): ServerFiltersState {
  const [clientId, setClientId] = useState<string>(() => toFilterValue(applied.client_id));
  const [siteId, setSiteId] = useState<string>(() => toFilterValue(applied.site_id));
  const [status, setStatus] = useState<string>(() => toFilterValue(applied.status));

  /**
   * Read the list again with the given selection.
   *
   * The selects update first so the control shows what was picked while the
   * request is in flight, which is what both old bodies did - but through one
   * closure rather than a copied pair of helpers.
   */
  const reload = useCallback(
    (next: ServerFilterValues) => {
      const params: Record<string, string> = {};
      if (next.clientId) params.client_id = next.clientId;
      if (next.siteId) params.site_id = next.siteId;
      if (next.status) params.status = next.status;

      router.get(reloadUrl, params, {
        preserveState: true,
        preserveScroll: true,
      });
    },
    [reloadUrl],
  );

  /**
   * Changing the company clears the site.
   *
   * Both controllers scope their `sites` list to the selected client, so a site
   * id chosen under the previous company may not exist under the new one -
   * leaving it selected would filter the list to nothing.
   */
  const setClientFilter = useCallback(
    (nextClientId: string) => {
      setClientId(nextClientId);
      setSiteId('');
      reload({ clientId: nextClientId, siteId: '', status });
    },
    [reload, status],
  );

  const setSiteFilter = useCallback(
    (nextSiteId: string) => {
      setSiteId(nextSiteId);
      reload({ clientId, siteId: nextSiteId, status });
    },
    [clientId, reload, status],
  );

  const setStatusFilter = useCallback(
    (nextStatus: string) => {
      setStatus(nextStatus);
      reload({ clientId, siteId, status: nextStatus });
    },
    [clientId, reload, siteId],
  );

  return { clientId, siteId, status, setClientFilter, setSiteFilter, setStatusFilter };
}
