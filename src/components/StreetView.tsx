import { useEffect, useRef, useState } from 'react';
import { loadStreetView } from '../lib/street-view';
import type { Stop } from '../lib/gpx';
import { Button } from './ui/button';

/** Farthest a panorama may be from the stop before we call it "no imagery". */
const RADIUS = 40;

type State = 'loading' | 'shown' | 'none' | 'failed';

/**
 * One panorama that moves along the route. Google bills for each
 * StreetViewPanorama created, so it is made once and then reused.
 */
export function StreetView({ stop: [lat, lon, heading] }: { stop: Stop }) {
  const box = useRef<HTMLDivElement>(null);
  const panorama = useRef<google.maps.StreetViewPanorama | null>(null);
  const [state, setState] = useState<State>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    window.gm_authFailure = () => setState('failed');
    return () => { delete window.gm_authFailure; };
  }, []);

  useEffect(() => {
    let stale = false;
    // Dragging the slider passes many stops; only look up the one it rests on.
    const timer = setTimeout(async () => {
      try {
        const lib = await loadStreetView();
        const { data } = await new lib.StreetViewService().getPanorama({
          location: { lat, lng: lon },
          radius: RADIUS,
          preference: lib.StreetViewPreference.NEAREST,
          sources: [lib.StreetViewSource.OUTDOOR],
        });
        if (stale || !box.current) return;
        const pano = data.location!.pano;
        const pov = { heading, pitch: 0 };
        if (panorama.current) {
          panorama.current.setPano(pano);
          panorama.current.setPov(pov);
        } else {
          panorama.current = new lib.StreetViewPanorama(box.current, {
            pano, pov, zoom: 0, addressControl: false, fullscreenControl: false, motionTracking: false, linksControl: false,
          });
        }
        setState('shown');
      } catch (error) {
        if (stale) return;
        setState((error as { code?: string }).code === 'ZERO_RESULTS' ? 'none' : 'failed');
      }
    }, 120);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [lat, lon, heading, attempt]);

  return (
    <div className="relative h-full w-full bg-muted">
      <div ref={box} className="h-full w-full" data-testid="panorama" />
      {state !== 'shown' && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-muted p-6 text-center">
          {state === 'loading' && <p className="text-muted-foreground">Loading Street View…</p>}
          {state === 'none' && (
            <>
              <p className="font-medium">No Street View here</p>
              <p className="text-sm text-muted-foreground">Google hasn't photographed this spot. Keep going along the route.</p>
            </>
          )}
          {state === 'failed' && (
            <>
              <p className="font-medium">Street View didn't load</p>
              <p className="text-sm text-muted-foreground">Your place on the route is kept.</p>
              <Button variant="outline" onClick={() => { setState('loading'); setAttempt((n) => n + 1); }}>Try again</Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
