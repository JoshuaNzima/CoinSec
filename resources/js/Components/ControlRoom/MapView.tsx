import React, { useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, type MapContainerProps } from 'react-leaflet';
import { Icon, type LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { ScanTagRow } from '@/types/scanTags';
import { assetUrl } from '@/utils/assetUrl';

interface MapViewProps {
  /**
   * The resource rows - coordinates and site names are top-level columns, not
   * nested under a `tags` payload.
   */
  tags: ScanTagRow[];
  defaultCenter?: [number, number];
  defaultZoom?: number;
}

/** Zambia/Malawi border area - only used when no scan carries a fix. */
const FALLBACK_CENTER: [number, number] = [-13.9626, 33.7741];

function DisableScrollWheelZoom() {
  const map = useMap();

  React.useEffect(() => {
    const scrollWheelZoom = 'scrollWheelZoom' in map ? map.scrollWheelZoom : null;
    if (
      typeof scrollWheelZoom !== 'object' ||
      scrollWheelZoom === null ||
      !('disable' in scrollWheelZoom) ||
      typeof scrollWheelZoom.disable !== 'function'
    ) {
      throw new Error('Leaflet map does not expose its scroll-wheel zoom handler.');
    }

    scrollWheelZoom.disable();
  }, [map]);

  return null;
}

// Fix Leaflet icon issues
const icon = new Icon({
  iconUrl: assetUrl('images/marker-icon.png'),
  shadowUrl: assetUrl('images/marker-shadow.png'),
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

/**
 * The scans plotted on a map.
 *
 * Rows come straight from `ScanTagResource`, so nothing here reads the raw
 * `tags` payload. The view centres itself on the first scan that actually has a
 * fix rather than on a hard-coded city, so a page of scans from another region
 * does not open on empty tiles.
 */
export default function MapView({ tags, defaultCenter, defaultZoom = 12 }: MapViewProps) {
  const plotted = useMemo(
    () =>
      tags.filter(
        (tag): tag is ScanTagRow & { latitude: number; longitude: number } =>
          tag.latitude !== null && tag.longitude !== null,
      ),
    [tags],
  );

  const center = useMemo<[number, number]>(() => {
    if (defaultCenter) {
      return defaultCenter;
    }

    const first = plotted[0];

    return first && first.latitude !== null && first.longitude !== null
      ? [first.latitude, first.longitude]
      : FALLBACK_CENTER;
  }, [defaultCenter, plotted]);

  const containerProps: MapContainerProps = {
    center,
    zoom: defaultZoom,
    style: { height: '100%', width: '100%' },
  };

  return (
    <MapContainer {...containerProps}>
      <DisableScrollWheelZoom />
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      {plotted.map((tag) => (
        <Marker key={tag.id} position={[tag.latitude, tag.longitude] as LatLngTuple} icon={icon}>
          <Popup>
            <div>
              <h3 className="font-bold">{tag.site_name ?? 'Unknown site'}</h3>
              <p className="text-sm">{tag.client_name ?? 'No client recorded'}</p>
              <p className="text-xs text-gray-600">
                {tag.scanned_at ? new Date(tag.scanned_at).toLocaleString() : 'Time not recorded'}
              </p>
              <p className="text-xs text-gray-600">
                {tag.checkpoint_name ?? 'Unknown checkpoint'}
                {tag.location_quality ? ` · ${tag.location_quality} quality` : ''}
              </p>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
