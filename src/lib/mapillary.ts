import { MAPILLARY_TOKEN } from './config';
import { distance, type Point } from './geo';

export interface Photo {
  id: string;
  url: string;
  author: string;
  takenAt: number;
}

export interface LoadedPhoto extends Photo {
  element: HTMLImageElement;
}

interface Position { coordinates: [number, number] }
/** Fields can be missing on any image, so nothing here is certain but the id. */
export interface MapillaryImage {
  id: string;
  thumb_1024_url?: string;
  is_pano?: boolean;
  captured_at?: number;
  creator?: { username?: string };
  geometry?: Position;
  computed_geometry?: Position;
  compass_angle?: number;
  computed_compass_angle?: number;
}

const FIELDS = 'id,thumb_1024_url,is_pano,captured_at,creator,geometry,computed_geometry,compass_angle,computed_compass_angle';
/** More than this far off the direction of travel isn't a view of the route. */
const MAX_TURN = 75;

/**
 * The nearest public photo facing along the route. Photos are shown straight
 * from Mapillary and never stored. Flat photos only: a 360° one needs a viewer.
 */
export async function findPhoto(at: Point, heading: number, radius: number, signal: AbortSignal): Promise<LoadedPhoto | null> {
  if (!MAPILLARY_TOKEN) return null;
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
  const searches = photoBounds(at, radius).map(async (bbox) => {
    const query = new URLSearchParams({
      access_token: MAPILLARY_TOKEN,
      fields: FIELDS,
      bbox: bbox.map((n) => n.toFixed(6)).join(','),
      is_pano: 'false',
      limit: '50',
    });
    const response = await fetch(`https://graph.mapillary.com/images?${query}`, { signal: requestSignal });
    if (!response.ok) throw new Error(`Mapillary answered ${response.status}`);
    const { data } = (await response.json()) as { data: MapillaryImage[] };
    return data;
  });
  const photo = pickPhoto((await Promise.all(searches)).flat(), at, heading, radius);
  if (!photo) return null;

  // Metadata can outlive a removed photo. Decode the actual image before
  // allowing a credit to be spent, then reuse that element in the viewer.
  requestSignal.throwIfAborted();
  const element = new Image();
  const abort = () => element.removeAttribute('src');
  requestSignal.addEventListener('abort', abort, { once: true });
  try {
    element.src = photo.url;
    await element.decode();
    requestSignal.throwIfAborted();
    return { ...photo, element };
  } finally {
    requestSignal.removeEventListener('abort', abort);
  }
}

/** Mapillary accepts ordinary west/south/east/north boxes, so split at ±180°. */
export function photoBounds(at: Point, radius: number): [number, number, number, number][] {
  const dLat = radius / 111_195;
  const dLon = dLat / Math.max(0.01, Math.cos((at.lat * Math.PI) / 180));
  const south = Math.max(-90, at.lat - dLat);
  const north = Math.min(90, at.lat + dLat);
  const west = at.lon - dLon;
  const east = at.lon + dLon;
  if (west < -180) return [[-180, south, east, north], [west + 360, south, 180, north]];
  if (east > 180) return [[west, south, 180, north], [-180, south, east - 360, north]];
  return [[west, south, east, north]];
}

export function pickPhoto(images: MapillaryImage[], at: Point, heading: number, radius: number): Photo | null {
  let best: Photo | null = null;
  let bestScore = Infinity;
  for (const image of images) {
    const place = (image.computed_geometry ?? image.geometry)?.coordinates;
    const angle = image.computed_compass_angle ?? image.compass_angle;
    const author = image.creator?.username;
    // Without a name we can't credit the photographer, as the licence asks.
    if (!place?.every(Number.isFinite) || !Number.isFinite(angle) || angle === undefined ||
      !author || !image.thumb_1024_url?.startsWith('https://') || image.is_pano !== false) continue;
    const away = distance(at, { lat: place[1], lon: place[0] });
    const turn = Math.abs(((angle - heading + 540) % 360) - 180);
    if (away > radius || turn > MAX_TURN) continue;
    // Facing the right way matters more than a few metres.
    const score = away + turn / 2;
    if (score < bestScore) {
      bestScore = score;
      best = { id: image.id, url: image.thumb_1024_url, author, takenAt: image.captured_at ?? 0 };
    }
  }
  return best;
}
