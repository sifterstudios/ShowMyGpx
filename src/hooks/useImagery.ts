import { useCallback, useEffect, useState } from 'react';
import type { Stop } from '../lib/gpx';
import { findPhoto, type LoadedPhoto } from '../lib/mapillary';
import { findPanorama } from '../lib/street-view';

/** Farthest an image may be from the stop before we call it "no images". */
const RADIUS = 40;

export type Imagery =
  | { kind: 'loading' }
  | GoogleImagery
  | { kind: 'photo'; photo: LoadedPhoto }
  | { kind: 'none' }
  | { kind: 'failed' };

export interface GoogleImagery { kind: 'google'; pano: string }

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
    const controller = new AbortController();
    // Dragging the slider passes many stops; only look up the one it rests on.
    const timer = setTimeout(async () => {
      const imagery = await lookUp(stop, controller.signal).catch(() => FAILED);
      if (!controller.signal.aborted) setFound({ stop, attempt, imagery });
    }, 120);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [stop, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  // An answer for an earlier stop must never count, or it could spend a credit here.
  const current = found?.stop === stop && found.attempt === attempt ? found.imagery : LOADING;
  return { imagery: keyRejected ? FAILED : current, retry };
}

async function lookUp([lat, lon, heading]: Stop, signal: AbortSignal): Promise<Imagery> {
  const at = { lat, lon };
  const pano = await findPanorama(at, RADIUS, signal);
  signal.throwIfAborted();
  if (pano) return { kind: 'google', pano };
  const photo = await findPhoto(at, heading, RADIUS, signal);
  return photo ? { kind: 'photo', photo } : { kind: 'none' };
}
