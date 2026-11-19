import React from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Card, CardContent, CardHeader } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { MapContainer, TileLayer, CircleMarker, Polygon, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLngTuple } from 'leaflet';
import { zoneRoutes } from './zoneRoutes';
import type { ZoneRef, ZoneSiteGeo } from '../types';
import { PageContainer } from '@/Components/ui/page-container';
import { PageHeader } from '@/Components/ui/page-header';
import SiteDetailsDialog from './components/SiteDetailsDialog';


/** A site whose coordinates have been coerced to numbers (or null). */
type NormalizedSite = Omit<ZoneSiteGeo, 'latitude' | 'longitude'> & {
  latitude: number | null;
  longitude: number | null;
};

/** The map's default centre, used until the sites set the bounds. */
const DEFAULT_CENTER: LatLngTuple = [-26.2041, 28.0473];

/** The padding `fitBounds` leaves around the marker set. */
const BOUNDS_PADDING: [number, number] = [24, 24];

/** The site-list status filter, including the "missing GPS" pseudo-status. */
type SiteStatusFilter = 'all' | 'active' | 'inactive' | 'no_coords';

/** Coerce an unknown latitude/longitude into a finite number or null. */
function toNumberOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Whether the document is in dark mode, read once on mount. */
function useIsDark(): boolean {
  const [isDark, setIsDark] = React.useState(false);
  React.useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);
  return isDark;
}

/** Fit the map to every plotted point. */
function BoundsUpdater({ points }: { points: LatLngTuple[] }) {
  const map = useMap();
  React.useEffect(() => {
    if (points.length >= 2) {
      map.fitBounds(points, { padding: BOUNDS_PADDING });
    } else if (points.length === 1) {
      map.setView(points[0], Math.max(map.getZoom(), 14));
    }
    // `points` is rebuilt on every render and compared by value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, JSON.stringify(points)]);
  return null;
}

/** Recentre the map on the site the list asked to focus. */
function FocusUpdater({ focus }: { focus: { lat: number; lng: number } | null }) {
  const map = useMap();
  React.useEffect(() => {
    if (!focus) return;
    map.setView([focus.lat, focus.lng], Math.max(map.getZoom(), 15));
  }, [map, focus?.lat, focus?.lng]);
  return null;
}

/** The marker colour for a site status. */
function markerColor(status?: string | null): string {
  if (status === 'active') return '#16a34a';
  if (status === 'inactive') return '#6b7280';
  return '#b45309';
}

interface ZoneMapProps {
  zone: ZoneRef;
  sites?: ZoneSiteGeo[];
}

/**
 * Zone Map - the per-zone site map.
 *
 * The controller sends each site's raw latitude/longitude, which Laravel may
 * return as a string, so this page normalises every row once and keeps two
 * derived lists: the rows with usable coordinates (the markers) and the full
 * set (the side list, which reports the sites still missing GPS).
 */
export default function ZoneMap({ zone, sites = [] }: ZoneMapProps) {
  const isDark = useIsDark();
  const [query, setQuery] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<SiteStatusFilter>('all');
  const [selected, setSelected] = React.useState<NormalizedSite | null>(null);
  const [focus, setFocus] = React.useState<{ lat: number; lng: number } | null>(null);

  const normalized = React.useMemo<NormalizedSite[]>(
    () =>
      sites.map((site) => ({
        ...site,
        latitude: toNumberOrNull(site.latitude),
        longitude: toNumberOrNull(site.longitude),
      })),
    [sites],
  );

  const filteredSites = React.useMemo(() => {
    const text = query.trim().toLowerCase();
    return normalized
      .filter((site) => (text ? site.name.toLowerCase().includes(text) : true))
      .filter((site) => {
        if (statusFilter === 'all') return true;
        if (statusFilter === 'no_coords') return site.latitude === null || site.longitude === null;
        return (site.status || 'unknown') === statusFilter;
      });
  }, [normalized, query, statusFilter]);

  const mapSites = React.useMemo(
    () => normalized.filter((site) => site.latitude !== null && site.longitude !== null),
    [normalized],
  );

  const points = React.useMemo(
    () => [
      ...mapSites.map((site) => [site.latitude as number, site.longitude as number] as LatLngTuple),
      ...(zone.boundary ?? []).map((point) => [point.lat, point.lng] as LatLngTuple),
    ],
    [mapSites, zone.boundary],
  );
  const boundaryPoints = (zone.boundary ?? []).map((point) => [point.lat, point.lng] as LatLngTuple);

  const openGoogleMaps = (lat: number, lng: number) => {
    const url = `https://www.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const copyCoords = async (lat: number, lng: number) => {
    try {
      await navigator.clipboard.writeText(`${lat}, ${lng}`);
    } catch {
      // Clipboard access can be denied; nothing to do but leave it.
    }
  };

  return (
    <AuthenticatedLayout header={`Zone Map • ${zone.name}`}>
      <Head title={`Zone Map • ${zone.name}`} />
      <PageContainer>
        <PageHeader title={`Zone Map • ${zone.name}`} />
      <div className="space-y-4">
        <Card className="dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">Sites in {zone.name}</h3>
              <Link
                href={zoneRoutes.index()}
                className="text-sm text-coin-700 hover:text-coin-800 dark:text-coin-300 dark:hover:text-coin-200"
              >
                Back to Zones
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
              <div className="lg:col-span-3">
                <div className="h-[320px] sm:h-[420px] lg:h-[520px] rounded-md overflow-hidden border dark:border-gray-700">
                  <MapContainer center={DEFAULT_CENTER} zoom={12} className="h-full w-full" style={{ zIndex: 1 }}>
                    <TileLayer
                      url={
                        isDark
                          ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                          : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
                      }
                      attribution='&copy; OpenStreetMap contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                    />
                    <BoundsUpdater points={points} />
                    <FocusUpdater focus={focus} />
                    {boundaryPoints.length >= 3 && (
                      <Polygon
                        positions={boundaryPoints}
                        pathOptions={{ color: '#b91c1c', fillOpacity: 0.12, weight: 2 }}
                      />
                    )}

                    {mapSites.map((site) => (
                      <CircleMarker
                        key={site.id}
                        center={[site.latitude as number, site.longitude as number]}
                        radius={10}
                        pathOptions={{
                          color: markerColor(site.status),
                          fillColor: markerColor(site.status),
                          fillOpacity: 0.85,
                          weight: 2,
                        }}
                        eventHandlers={{ click: () => setSelected(site) }}
                      >
                        <Popup>
                          <div className="p-2">
                            <div className="font-medium">{site.name}</div>
                            <div className="text-xs text-gray-600 dark:text-gray-300">
                              Status: {site.status || 'unknown'}
                            </div>
                            <div className="text-xs text-gray-600 dark:text-gray-300">
                              {(site.latitude as number).toFixed(6)}, {(site.longitude as number).toFixed(6)}
                            </div>
                          </div>
                        </Popup>
                      </CircleMarker>
                    ))}
                  </MapContainer>
                </div>
                <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                  Showing {mapSites.length} site{mapSites.length === 1 ? '' : 's'} with GPS coordinates.
                </div>
              </div>

              <div className="lg:col-span-2 space-y-3">
                <div className="grid grid-cols-1 gap-2">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search sites"
                    className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2"
                  />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as SiteStatusFilter)}
                    className="w-full rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 px-3 py-2"
                  >
                    <option value="all">All</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="no_coords">Missing GPS</option>
                  </select>
                </div>

                <div className="text-xs text-gray-600 dark:text-gray-400">
                  Total: {normalized.length} • Active: {normalized.filter((site) => site.status === 'active').length} •
                  Missing GPS: {normalized.filter((site) => site.latitude === null || site.longitude === null).length}
                </div>

                <div className="max-h-[420px] lg:max-h-[520px] overflow-y-auto space-y-2">
                  {filteredSites.length === 0 ? (
                    <div className="text-sm text-gray-600 dark:text-gray-300">No sites match your filters.</div>
                  ) : (
                    filteredSites.map((site) => {
                      const hasCoords = site.latitude !== null && site.longitude !== null;
                      return (
                        <div
                          key={site.id}
                          className="p-3 rounded-md border dark:border-gray-700 bg-white dark:bg-gray-900"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-medium text-gray-900 dark:text-gray-100 truncate">{site.name}</div>
                              <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                                Status: {site.status || 'unknown'}
                              </div>
                              <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">
                                {hasCoords
                                  ? `${(site.latitude as number).toFixed(6)}, ${(site.longitude as number).toFixed(6)}`
                                  : 'GPS not set'}
                              </div>
                            </div>
                            <div className="flex flex-col gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={!hasCoords}
                                onClick={() => {
                                  if (site.latitude === null || site.longitude === null) return;
                                  setFocus({ lat: site.latitude, lng: site.longitude });
                                }}
                              >
                                Focus
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                className="bg-coin-700 hover:bg-coin-600 text-white"
                                onClick={() => setSelected(site)}
                              >
                                Details
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <SiteDetailsDialog
          site={selected}
          onClose={() => setSelected(null)}
          onFocus={(latitude, longitude) => setFocus({ lat: latitude, lng: longitude })}
          onOpenInGoogleMaps={openGoogleMaps}
          onCopyCoordinates={copyCoords}
        />
      </div>
    
      </PageContainer>
    </AuthenticatedLayout>
  );
}
