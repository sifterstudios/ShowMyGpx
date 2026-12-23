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
      {/* Same marks as the dashes: tarmac is the route, and an open part is wider with a yellow middle. */}
      <Polyline positions={line} pathOptions={{ color: '#fff', weight: 11 }} />
      <Polyline positions={line} pathOptions={{ color: '#33363a', weight: 7 }} />
      <Polyline positions={opened.map(([from, to]) => line.slice(from, to + 1))} pathOptions={{ color: '#33363a', weight: 11, lineCap: 'butt' }} />
      <Polyline positions={opened.map(([from, to]) => line.slice(from, to + 1))} pathOptions={{ color: '#ffc81e', weight: 6, lineCap: 'butt' }} />
      {/* Wide invisible line, so a finger can hit the route. */}
      <Polyline positions={line} pathOptions={{ opacity: 0, weight: 30 }} eventHandlers={{ click: pick }} />
      <CircleMarker center={current} radius={11} interactive={false}
        pathOptions={{ color: '#33363a', weight: 5, fillColor: '#ffc81e', fillOpacity: 1 }} />
      <KeepInView stop={current} />
      <FollowSize />
    </MapContainer>
  );
}

/** The map's box changes with the window and with the controls below it. */
function FollowSize() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function KeepInView({ stop: [lat, lon] }: { stop: LatLngTuple }) {
  const map = useMap();
  useEffect(() => {
    if (!map.getBounds().pad(-0.1).contains([lat, lon])) {
      map.panTo([lat, lon], { animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches });
    }
  }, [map, lat, lon]);
  return null;
}
