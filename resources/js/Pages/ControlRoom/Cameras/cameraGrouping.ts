import type { CameraRow } from '../types';

// ===================================================================
// Grouping the camera list by company and site
// ===================================================================
// The camera list offers a grouped view - one block per company, one box per
// site inside it - and the same grouping had to be produced twice: once for the
// grid of cards and once for the table and its phone layout. `Index.tsx`
// computed it in a `useMemo`, then wrote three separate renderings from the
// result, which is why the page ran to 573 lines.
//
// The grouping lives here as a pure function over the rows, so the page's
// render tree only has to decide which view to draw.
// ===================================================================

/** One site inside a group, with the cameras that belong to it. */
export interface CameraGroupSite {
  key: string;
  /** The site's name, or `Unassigned Site` when the row carries none. */
  title: string;
  cameras: CameraRow[];
}

/** One company block: a heading and the sites under it. */
export interface CameraGroup {
  key: string;
  /** The company's name, or `Unassigned Company`. */
  title: string;
  sites: CameraGroupSite[];
}

/** The placeholder names an unassigned camera is grouped under. */
const UNASSIGNED_COMPANY = 'Unassigned Company';
const UNASSIGNED_SITE = 'Unassigned Site';

/** A group id for a camera with no site, or a site with no client. */
const NO_SITE_KEY = '__no_site__';
const NO_CLIENT_KEY = '__no_client__';

/**
 * Group the rows by company then site, sorting each level by name.
 *
 * Cameras sort by name inside their site, sites by name inside their company,
 * and companies by name - the order the list rendered before this module
 * existed, kept so the grouped view does not reshuffle under the operator.
 */
export function groupCameras(cameras: CameraRow[]): CameraGroup[] {
  const groups = new Map<string, { key: string; title: string; sites: Map<string, CameraGroupSite> }>();

  for (const camera of cameras) {
    const siteName = camera.site?.name?.trim() || UNASSIGNED_SITE;
    const siteId = camera.site?.id !== undefined && camera.site?.id !== null ? String(camera.site.id) : NO_SITE_KEY;
    const clientName = camera.site?.client?.name?.trim() || UNASSIGNED_COMPANY;
    const clientId =
      camera.site?.client?.id !== undefined && camera.site?.client?.id !== null
        ? String(camera.site.client.id)
        : NO_CLIENT_KEY;

    if (!groups.has(clientId)) {
      groups.set(clientId, { key: clientId, title: clientName, sites: new Map() });
    }

    const group = groups.get(clientId)!;

    if (!group.sites.has(siteId)) {
      group.sites.set(siteId, { key: `${clientId}-${siteId}`, title: siteName, cameras: [] });
    }

    group.sites.get(siteId)!.cameras.push(camera);
  }

  return Array.from(groups.values())
    .map((group) => ({
      key: group.key,
      title: group.title,
      sites: Array.from(group.sites.values())
        .map((site) => ({
          ...site,
          cameras: [...site.cameras].sort((a, b) => String(a.name).localeCompare(String(b.name))),
        }))
        .sort((a, b) => a.title.localeCompare(b.title)),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
}

/**
 * The ungrouped list, shaped as one unnamed group.
 *
 * Both views read a `CameraGroup[]`, so the ungrouped rendering is the same
 * component with a single group whose headings are empty - which is what lets
 * `Index.tsx` pick a view without also picking a data shape.
 */
export function ungroupedCameras(cameras: CameraRow[]): CameraGroup[] {
  if (cameras.length === 0) return [];

  return [
    {
      key: '__all__',
      title: '',
      sites: [
        {
          key: '__all__',
          title: '',
          cameras: [...cameras].sort((a, b) => String(a.name).localeCompare(String(b.name))),
        },
      ],
    },
  ];
}

/** How many cameras every site in the groups holds. */
export function countGroupedCameras(groups: CameraGroup[]): number {
  return groups.reduce((total, group) => total + group.sites.reduce((sum, site) => sum + site.cameras.length, 0), 0);
}
