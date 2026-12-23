import { useEffect, useMemo } from 'react';
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from 'react-leaflet';
import type { LatLngTuple } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { TILE_ATTRIBUTION, TILE_URL } from '../lib/config';
import { distance, wrapLongitude } from '../lib/geo';
import type { Stop } from '../lib/gpx';

interface Props {
  stops: Stop[];
  currentIndex: number;
  /** Pairs of first and last stop index that have been opened. */
  opened: [number, number][];
  onPick: (index: number) => void;
}

export function RouteMap({ stops, currentIndex, opened, onPick }: Props) {
  const line = useMemo(() => {
    let previous = stops[0][1];
    return stops.map(([lat, lon]): LatLngTuple => {
      previous += wrapLongitude(lon - previous);
      return [lat, previous];
    });
  }, [stops]);
  const current = line[currentIndex];
  const pick = ({ latlng }: { latlng: { lat: number; lng: number } }) => {
    const point = { lat: latlng.lat, lon: latlng.lng };
    let best = 0;
    let bestDistance = Infinity;
    stops.forEach(([lat, lon], i) => {
      const d = distance({ lat, lon }, point);
      if (d < bestDistance) [best, bestDistance] = [i, d];
    });
    onPick(best);
  };

  return (
    <MapContainer bounds={line} boundsOptions={{ padding: [24, 24] }} className="isolate h-full w-full" keyboard={false}>
      <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
      <Polyline positions={line} pathOptions={{ color: '#64748b', weight: 4 }} />
      <Polyline positions={opened.map(([from, to]) => line.slice(from, to + 1))} pathOptions={{ color: '#2563eb', weight: 5 }} />
      {/* Wide invisible line, so a finger can hit the route. */}
      <Polyline positions={line} pathOptions={{ opacity: 0, weight: 30 }} eventHandlers={{ click: pick }} />
      <CircleMarker center={current} radius={9} interactive={false}
        pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }} />
      <KeepInView stop={current} />
    </MapContainer>
  );
}

function KeepInView({ stop: [lat, lon] }: { stop: LatLngTuple }) {
  const map = useMap();
  useEffect(() => {
    if (!map.getBounds().pad(-0.1).contains([lat, lon])) map.panTo([lat, lon]);
  }, [map, lat, lon]);
  return null;
}
