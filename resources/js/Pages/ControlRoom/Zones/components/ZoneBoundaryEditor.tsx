import React from 'react';
import { divIcon } from 'leaflet';
import type { Marker as LeafletMarker } from 'leaflet';
import { MapContainer, Marker, Polygon, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import type { LatLngTuple } from 'leaflet';
import type { ZoneBoundaryPoint } from '../../types';

const DEFAULT_CENTER: LatLngTuple = [-15.7861, 35.0058];
const BOUNDARY_POINT_ICON = divIcon({
  className: '',
  html: '<span class="block h-4 w-4 rounded-full border-2 border-white bg-red-700 shadow"></span>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function ClickToAddBoundaryPoint({ onAdd }: { onAdd: (point: ZoneBoundaryPoint) => void }) {
  useMapEvents({
    click(event: { latlng: { lat: number; lng: number } }) {
      onAdd({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

function ResizeMap() {
  const map = useMap();
  React.useEffect(() => {
    const timer = window.setTimeout(() => map.invalidateSize(), 0);
    return () => window.clearTimeout(timer);
  }, [map]);
  return null;
}

function DraggableBoundaryPoint({
  position,
  onMove,
}: {
  position: LatLngTuple;
  onMove: (point: ZoneBoundaryPoint) => void;
}) {
  const markerRef = React.useRef<LeafletMarker | null>(null);

  React.useEffect(() => {
    markerRef.current?.dragging.enable();
  }, []);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={BOUNDARY_POINT_ICON}
      eventHandlers={{
        dragend() {
          const point = markerRef.current?.getLatLng();
          if (point) onMove({ lat: point.lat, lng: point.lng });
        },
      }}
    />
  );
}

export default function ZoneBoundaryEditor({
  boundary,
  onChange,
}: {
  boundary: ZoneBoundaryPoint[];
  onChange: (boundary: ZoneBoundaryPoint[]) => void;
}) {
  const positions = boundary.map((point) => [point.lat, point.lng] as LatLngTuple);
  const center = positions[0] ?? DEFAULT_CENTER;
  const fittedBoundary = React.useRef(false);

  return (
    <div className="space-y-2">
      <p className="text-sm text-gray-600 dark:text-gray-300">
        Click to add points or drag a point to adjust the boundary. Sites inside exactly one active zone boundary are
        assigned automatically.
      </p>
      <div className="h-64 overflow-hidden rounded-md border dark:border-gray-700">
        <MapContainer center={center} zoom={13} className="h-full w-full">
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap contributors"
          />
          <ResizeMap />
          <FitBoundaryBounds
            positions={positions}
            hasFitted={fittedBoundary.current}
            onFit={() => {
              fittedBoundary.current = true;
            }}
          />
          <ClickToAddBoundaryPoint
            onAdd={(point) => {
              onChange([...boundary, point]);
            }}
          />
          {positions.map((position, index) => (
            <DraggableBoundaryPoint
              key={index}
              position={position}
              onMove={(point) =>
                onChange(boundary.map((current, pointIndex) => (pointIndex === index ? point : current)))
              }
            />
          ))}
          {positions.length >= 3 && (
            <Polygon positions={positions} pathOptions={{ color: '#b91c1c', fillOpacity: 0.15 }} />
          )}
          {positions.length === 2 && <Polyline positions={positions} pathOptions={{ color: '#b91c1c' }} />}
        </MapContainer>
      </div>
      <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-300">
        <span>
          {boundary.length} boundary point{boundary.length === 1 ? '' : 's'}
        </span>
        <div className="flex gap-3">
          <button
            type="button"
            className="text-red-700 hover:underline dark:text-red-300"
            disabled={boundary.length === 0}
            onClick={() => onChange(boundary.slice(0, -1))}
          >
            Undo point
          </button>
          <button
            type="button"
            className="text-red-700 hover:underline dark:text-red-300"
            disabled={boundary.length === 0}
            onClick={() => onChange([])}
          >
            Clear boundary
          </button>
        </div>
      </div>
    </div>
  );
}

function FitBoundaryBounds({
  positions,
  hasFitted,
  onFit,
}: {
  positions: LatLngTuple[];
  hasFitted: boolean;
  onFit: () => void;
}) {
  const map = useMap();

  React.useEffect(() => {
    if (hasFitted || positions.length < 3) return;
    map.fitBounds(positions, { padding: [16, 16], maxZoom: 15 });
    onFit();
  }, [hasFitted, map, onFit, positions]);

  return null;
}
