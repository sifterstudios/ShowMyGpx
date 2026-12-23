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
  const authFailed = useRef(false);
  const [state, setState] = useState<State>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    window.gm_authFailure = () => {
      authFailed.current = true;
      setState('failed');
    };
    const observer = new ResizeObserver(() => {
      if (panorama.current) google.maps.event.trigger(panorama.current, 'resize');
    });
    if (box.current) observer.observe(box.current);
    return () => {
      delete window.gm_authFailure;
      observer.disconnect();
      panorama.current?.setVisible(false);
      panorama.current = null;
    };
  }, []);

  useEffect(() => {
    let stale = false;
    let listener: google.maps.MapsEventListener | undefined;
    let renderTimeout: ReturnType<typeof setTimeout> | undefined;

    // Dragging the slider passes many stops; only look up the one it rests on.
    const timer = setTimeout(async () => {
      try {
        if (authFailed.current) return setState('failed');
        setState('loading');
        const lib = await loadStreetView();
        if (stale || authFailed.current) return;
        const result = await new Promise<{
          data: google.maps.StreetViewPanoramaData | null;
          status: google.maps.StreetViewStatusString;
        }>((resolve, reject) => {
          void new lib.StreetViewService().getPanorama({
            location: { lat, lng: lon },
            radius: RADIUS,
            preference: lib.StreetViewPreference.NEAREST,
            sources: [lib.StreetViewSource.OUTDOOR],
          }, (data, status) => resolve({ data, status })).catch(reject);
        });
        if (stale || !box.current || authFailed.current) return;
        if (result.status === lib.StreetViewStatus.ZERO_RESULTS) return setState('none');

        const pano = result.data?.location?.pano;
        if (result.status !== lib.StreetViewStatus.OK || !pano) return setState('failed');
        const pov = { heading, pitch: 0 };
        const view = panorama.current ??= new lib.StreetViewPanorama(box.current, {
          zoom: 0, addressControl: false, fullscreenControl: false,
          motionTracking: false, motionTrackingControl: false, clickToGo: false, linksControl: false,
        });

        const show = () => {
          if (stale || authFailed.current || view.getPano() !== pano) return;
          clearTimeout(renderTimeout);
          if (view.getStatus() !== lib.StreetViewStatus.OK) return setState('failed');
          view.setPov(pov);
          view.setVisible(true);
          setState('shown');
        };
        if (view.getPano() === pano && view.getStatus() === lib.StreetViewStatus.OK) return show();

        listener = view.addListener('status_changed', show);
        renderTimeout = setTimeout(() => setState('failed'), 8000);
        view.setPano(pano);
      } catch {
        if (!stale) setState('failed');
      }
    }, 120);
    return () => {
      stale = true;
      clearTimeout(timer);
      clearTimeout(renderTimeout);
      listener?.remove();
    };
  }, [lat, lon, heading, attempt]);

  return (
    <div className="relative h-full w-full bg-muted">
      <div ref={box} className="h-full w-full" data-testid="panorama" inert={state !== 'shown'} />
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
