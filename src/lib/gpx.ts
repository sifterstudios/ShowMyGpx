import { bearing, distance, wrapLongitude, type Point } from './geo';

/** [lat, lon, heading, metres from start] */
export type Stop = [number, number, number, number];

export interface ParsedRoute {
  name: string;
  stops: Stop[];
  distance: number;
}

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
/** Finest spacing between stops. Longer routes get wider spacing to stay under MAX_STOPS. */
export const BASE_SPACING = 25;
const MAX_STOPS = 5000;
const MAX_SEGMENTS = 2000;

/** An error whose message is written for the person who uploaded the file. */
export class GpxError extends Error {}

export function parseGpx(xml: string, fileName: string): ParsedRoute {
  const invalid = () => new GpxError("This file isn't a valid GPX file. Try exporting it again from your watch or route planner.");
  if (xml.includes('<!DOCTYPE')) throw invalid();
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  const root = doc.documentElement;
  if (doc.getElementsByTagName('parsererror').length > 0 || root.localName !== 'gpx') throw invalid();

  // Recorded tracks first. Planners such as Garmin Connect also export <rte>.
  let lines = readLines(children(root, 'trk').flatMap((track) => children(track, 'trkseg')), 'trkpt');
  if (lines.length === 0) lines = readLines(children(root, 'rte'), 'rtept');
  if (lines.length === 0) {
    throw new GpxError('This GPX file has no route in it, only waypoints or empty tracks.');
  }

  const stops = toStops(lines);
  const total = stops[stops.length - 1][3];
  if (total < 1) throw new GpxError('This route has no length. Check that you exported the right file.');

  const named = ['metadata', 'trk', 'rte']
    .map((tag) => children(children(root, tag)[0], 'name')[0])
    .map((element) => element?.textContent?.trim())
    .find(Boolean);
  const name = named || fileName.replace(/\.gpx$/i, '').trim() || 'My route';
  return { name: name.match(/^.{1,200}/su)![0], stops, distance: total };
}

function children(parent: Element | undefined, tag: string): Element[] {
  return parent
    ? Array.from(parent.children).filter((child) => child.localName === tag && child.namespaceURI === parent.namespaceURI)
    : [];
}

function coordinate(value: string | null): number {
  const text = value?.trim() ?? '';
  return /^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/.test(text) ? Number(text) : NaN;
}

function readLines(segments: Element[], pointTag: string): Point[][] {
  return segments.map((line) =>
    children(line, pointTag)
      .map((p) => ({ lat: coordinate(p.getAttribute('lat')), lon: coordinate(p.getAttribute('lon')) }))
      .filter((p) => Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180),
  ).filter((points) => points.length > 1);
}

/**
 * Places stops at even spacing along the line, between recorded points where
 * needed. Gaps between segments (a paused watch) are jumped, not walked.
 */
export function toStops(lines: Point[][]): Stop[] {
  if (lines.length > MAX_SEGMENTS) throw new GpxError('This GPX has too many separate segments. Split it into smaller files.');
  const length = lines.reduce(
    (sum, points) => sum + points.reduce((s, p, i) => (i === 0 ? s : s + distance(points[i - 1], p)), 0),
    0,
  );
  if (length > 2_147_483_647) throw new GpxError('This route is too long. Split it into smaller files.');
  const spacing = Math.max(BASE_SPACING, length / (MAX_STOPS - 2 * lines.length));

  const stops: Stop[] = [];
  let travelled = 0;
  for (const points of lines) {
    let next = travelled;
    let heading = 0;
    const add = (p: Point, at: number) => stops.push([round(p.lat, 6), round(p.lon, 6), Math.round(heading) % 360, round(at, 1)]);

    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1], points[i]];
      const leg = distance(from, to);
      if (leg === 0) continue;
      heading = bearing(from, to);
      const end = travelled + leg;
      const longitudeDelta = wrapLongitude(to.lon - from.lon);

      while (next <= end) {
        const fraction = (next - travelled) / leg;
        add({ lat: from.lat + (to.lat - from.lat) * fraction, lon: wrapLongitude(from.lon + longitudeDelta * fraction) }, next);
        next += spacing;
      }
      travelled = end;
    }
    if (stops.length > 0 && travelled - stops[stops.length - 1][3] > 0.05) add(points[points.length - 1], travelled);
  }
  if (stops.length < 2) throw new GpxError('This route has no length. Check that you exported the right file.');
  return stops;
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** Same stops, same fingerprint: lets a repeated upload open the existing route. */
export async function fingerprint(stops: Stop[]): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(stops)));
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Indexes of the stops to visit at the chosen spacing. Always includes the finish. */
export function pickStops(stops: Stop[], metres: number): number[] {
  const picked = [0];
  for (let i = 1; i < stops.length; i++) {
    // Half a base step of slack absorbs rounding.
    if (stops[i][3] - stops[picked[picked.length - 1]][3] >= metres - BASE_SPACING / 2) picked.push(i);
  }
  if (picked[picked.length - 1] !== stops.length - 1) picked.push(stops.length - 1);
  return picked;
}

/**
 * A credit opens one stretch: a kilometre, counted from 0. The last one includes
 * what is left over, so a 42.2 km route has 42. open_stretch in the database
 * counts the same way.
 */
export const stretchCount = (distanceM: number) => Math.max(1, Math.floor(distanceM / 1000));
export const stretchAt = (metres: number, count: number) => Math.min(count - 1, Math.floor(metres / 1000));

/** Stop ranges for sampled kilometres. Each line ends at the next stop, even at a boundary. */
export function stretchBounds(stops: Stop[], count: number): Map<number, [from: number, to: number]> {
  const bounds = new Map<number, [number, number]>();
  stops.forEach((stop, index) => {
    const kilometre = stretchAt(stop[3], count);
    const previous = bounds.get(kilometre);
    bounds.set(kilometre, [previous?.[0] ?? index, Math.min(index + 1, stops.length - 1)]);
  });
  return bounds;
}
