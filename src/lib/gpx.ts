import { bearing, distance, type Point } from './geo';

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

/** An error whose message is written for the person who uploaded the file. */
export class GpxError extends Error {}

export function parseGpx(xml: string, fileName: string): ParsedRoute {
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length > 0 || doc.documentElement.localName !== 'gpx') {
    throw new GpxError("This file isn't a valid GPX file. Try exporting it again from your watch or route planner.");
  }

  // Recorded tracks first. Planners such as Garmin Connect also export <rte>.
  let lines = readLines(doc, 'trkseg', 'trkpt');
  if (lines.length === 0) lines = readLines(doc, 'rte', 'rtept');
  if (lines.length === 0) {
    throw new GpxError('This GPX file has no route in it, only waypoints or empty tracks.');
  }

  const stops = toStops(lines);
  const total = stops[stops.length - 1][3];
  if (total < 1) throw new GpxError('This route has no length. Check that you exported the right file.');

  const named = ['metadata', 'trk', 'rte']
    .map((tag) => [...(doc.getElementsByTagNameNS('*', tag)[0]?.children ?? [])].find((c) => c.localName === 'name'))
    .map((element) => element?.textContent?.trim())
    .find(Boolean);
  const name = named || fileName.replace(/\.gpx$/i, '').trim() || 'My route';
  return { name: name.slice(0, 200), stops, distance: total };
}

function readLines(doc: Document, lineTag: string, pointTag: string): Point[][] {
  return [...doc.getElementsByTagNameNS('*', lineTag)]
    .map((line) =>
      [...line.getElementsByTagNameNS('*', pointTag)]
        .map((p) => ({ lat: Number(p.getAttribute('lat') ?? NaN), lon: Number(p.getAttribute('lon') ?? NaN) }))
        .filter((p) => Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180),
    )
    .filter((points) => points.length > 1);
}

/**
 * Places stops at even spacing along the line, between recorded points where
 * needed. Gaps between segments (a paused watch) are jumped, not walked.
 */
export function toStops(lines: Point[][]): Stop[] {
  const length = lines.reduce(
    (sum, points) => sum + points.reduce((s, p, i) => (i === 0 ? s : s + distance(points[i - 1], p)), 0),
    0,
  );
  const spacing = Math.max(BASE_SPACING, length / (MAX_STOPS - 2 * lines.length));

  const stops: Stop[] = [];
  let travelled = 0;
  for (const points of lines) {
    let sinceLast = 0;
    let heading = 0;
    const add = (p: Point, at: number) => stops.push([round(p.lat, 6), round(p.lon, 6), Math.round(heading), round(at, 1)]);

    for (let i = 1; i < points.length; i++) {
      const [from, to] = [points[i - 1], points[i]];
      const leg = distance(from, to);
      if (leg === 0) continue;
      heading = bearing(from, to);
      if (sinceLast === 0 && (stops.length === 0 || i === 1)) add(from, travelled);

      let along = spacing - sinceLast;
      while (along <= leg) {
        const f = along / leg;
        add({ lat: from.lat + (to.lat - from.lat) * f, lon: from.lon + (to.lon - from.lon) * f }, travelled + along);
        along += spacing;
      }
      sinceLast = leg - (along - spacing);
      travelled += leg;
    }
    if (stops.length > 0 && travelled - stops[stops.length - 1][3] > 1) add(points[points.length - 1], travelled);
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

/** How much of a locked route can be tried. */
export const PREVIEW_METRES = 500;
