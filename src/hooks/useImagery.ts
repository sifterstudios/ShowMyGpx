import { useCallback, useEffect, useState } from 'react';
import type { Stop } from '../lib/gpx';
import { findPhoto, type Photo } from '../lib/mapillary';
import { findPanorama } from '../lib/street-view';

/** Farthest an image may be from the stop before we call it "no images". */
const RADIUS = 40;

export type Imagery =
  | { kind: 'loading' }
  | { kind: 'google'; pano: string }
  | { kind: 'photo'; photo: Photo }
  | { kind: 'none' }
  | { kind: 'failed' };

const LOADING: Imagery = { kind: 'loading' };
const FAILED: Imagery = { kind: 'failed' };

/** Finds out what can be shown at a stop: Google first, then a public Mapillary photo. */
export function useImagery(stop: Stop): { imagery: Imagery; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [found, setFound] = useState<{ stop: Stop; attempt: number; imagery: Imagery } | null>(null);
  const [keyRejected, setKeyRejected] = useState(false);

  useEffect(() => {
    window.gm_authFailure = () => setKeyRejected(true);
    return () => { delete window.gm_authFailure; };
  }, []);

  useEffect(() => {
    let stale = false;
    // Dragging the slider passes many stops; only look up the one it rests on.
    const timer = setTimeout(async () => {
      const imagery = await lookUp(stop).catch(() => FAILED);
      if (!stale) setFound({ stop, attempt, imagery });
    }, 120);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [stop, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  // An answer for an earlier stop must never count, or it could spend a credit here.
  const current = found?.stop === stop && found.attempt === attempt ? found.imagery : LOADING;
  return { imagery: keyRejected ? FAILED : current, retry };
}

async function lookUp([lat, lon, heading]: Stop): Promise<Imagery> {
  const at = { lat, lon };
  const pano = await findPanorama(at, RADIUS);
  if (pano) return { kind: 'google', pano };
  const photo = await findPhoto(at, heading, RADIUS);
  return photo ? { kind: 'photo', photo } : { kind: 'none' };
}
