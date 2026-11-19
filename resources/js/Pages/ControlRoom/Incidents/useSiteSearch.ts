import { incidentRoutes } from './incidentRoutes';
import { useJsonSearch, type JsonSearchController, type JsonSearchOptions } from './useJsonSearch';
import type { IncidentSiteOption } from './incidentTypes';

// ===================================================================
// Incident site picker (master Wave 3.1, Control Room cluster)
// ===================================================================
// The client-site search the create dialog, the detail page's edit dialog and
// the standalone edit page all need. The old bodies carried three copies of the
// same `loadSites` callback - byte-identical apart from their state names - so
// a fix to one left the other two behind. The machinery now lives once in
// `useJsonSearch`, and this file is only the endpoint and the label.
// ===================================================================

/** How a chosen site is labelled, matching the old bodies' summary line. */
export function siteLabel(site: IncidentSiteOption): string {
  return `${site.client_name} \u2022 ${site.name}`;
}

export type SiteSearchController = JsonSearchController<IncidentSiteOption>;

export type SiteSearchOptions = Omit<JsonSearchOptions<IncidentSiteOption>, 'url' | 'param' | 'label'>;

export function useSiteSearch(options: SiteSearchOptions = {}): SiteSearchController {
  return useJsonSearch<IncidentSiteOption>({
    url: incidentRoutes.sitesJson,
    param: 'search',
    label: siteLabel,
    ...options,
  });
}

export default useSiteSearch;
