import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Imagery } from '../hooks/useImagery';
import type { Photo } from '../lib/mapillary';
import { loadStreetView } from '../lib/street-view';
import { Button } from './ui/button';

interface Props {
  imagery: Imagery;
  heading: number;
  /** Shown instead of the image while its kilometre hasn't been opened. */
  gate: ReactNode | null;
  onRetry: () => void;
}

export function StopImage({ imagery, heading, gate, onRetry }: Props) {
  const pano = imagery.kind === 'google' && !gate ? imagery.pano : null;
  const [broken, setBroken] = useState<Imagery | null>(null);
  const [shown, setShown] = useState<string | null>(null);
  const failed = imagery.kind === 'failed' || broken === imagery;
  const showsPanorama = pano !== null && shown === pano && !failed;
  const showsPhoto = imagery.kind === 'photo' && !gate && !failed;

  return (
    <div className="relative h-full w-full bg-muted">
      <Panorama pano={pano} heading={heading} visible={showsPanorama} onShown={setShown} onFailed={() => setBroken(imagery)} />
      {showsPhoto && <PublicPhoto key={imagery.photo.id} photo={imagery.photo} onFailed={() => setBroken(imagery)} />}
      {!showsPanorama && !showsPhoto && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-muted p-4 text-center">
          {failed ? (
            <div role="status" className="space-y-3">
              <p className="font-medium">The image didn't load</p>
              <p className="text-sm text-muted-foreground">Your place on the route is kept.</p>
              <Button variant="outline" onClick={onRetry}>Try again</Button>
            </div>
          ) : imagery.kind === 'none' ? (
            <div role="status" className="space-y-1">
              <p className="font-medium">No images here</p>
              <p className="text-sm text-muted-foreground">Nobody has photographed this spot, so it costs nothing. Keep going along the route.</p>
            </div>
          ) : gate && imagery.kind !== 'loading' ? gate : (
            <p role="status" className="text-muted-foreground">Loading the view…</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * One panorama that moves along the route. Google bills for each
 * StreetViewPanorama created, so it is made once, when first needed, and reused.
 */
function Panorama({ pano, heading, visible, onShown, onFailed }: {
  pano: string | null; heading: number; visible: boolean; onShown: (pano: string) => void; onFailed: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const panorama = useRef<google.maps.StreetViewPanorama | null>(null);
  const report = useRef({ onShown, onFailed });
  useEffect(() => { report.current = { onShown, onFailed }; });

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (panorama.current) google.maps.event.trigger(panorama.current, 'resize');
    });
    if (box.current) observer.observe(box.current);
    return () => {
      observer.disconnect();
      panorama.current?.setVisible(false);
      panorama.current = null;
    };
  }, []);

  useEffect(() => {
    if (pano === null) return;
    let stale = false;
    let listener: google.maps.MapsEventListener | undefined;
    const timeout = setTimeout(() => report.current.onFailed(), 8000);

    void loadStreetView().then((lib) => {
      if (stale || !box.current) return;
      const view = panorama.current ??= new lib.StreetViewPanorama(box.current, {
        zoom: 0, addressControl: false, fullscreenControl: false,
        motionTracking: false, motionTrackingControl: false, clickToGo: false, linksControl: false,
      });
      const show = () => {
        if (stale || view.getPano() !== pano) return;
        clearTimeout(timeout);
        if (view.getStatus() !== lib.StreetViewStatus.OK) return report.current.onFailed();
        view.setPov({ heading, pitch: 0 });
        view.setVisible(true);
        report.current.onShown(pano);
      };
      if (view.getPano() === pano && view.getStatus() === lib.StreetViewStatus.OK) return show();
      listener = view.addListener('status_changed', show);
      view.setPano(pano);
    }).catch(() => { if (!stale) report.current.onFailed(); });

    return () => {
      stale = true;
      clearTimeout(timeout);
      listener?.remove();
    };
  }, [pano, heading]);

  return <div ref={box} className="h-full w-full" data-testid="panorama" inert={!visible} />;
}

/** Mapillary's terms ask for its logo, a link and the photographer's name on every photo. */
function PublicPhoto({ photo, onFailed }: { photo: Photo; onFailed: () => void }) {
  return (
    <figure className="absolute inset-0 bg-black">
      <img src={photo.url} alt={`View along the route, photographed by ${photo.author}`} onError={onFailed}
        className="h-full w-full object-contain" />
      <figcaption className="absolute bottom-0 left-0 flex max-w-full flex-wrap items-center gap-x-2 bg-black/75 px-3 py-2 text-xs text-white">
        <a href={`https://www.mapillary.com/app/?pKey=${encodeURIComponent(photo.id)}`} target="_blank" rel="noopener noreferrer">
          <img src="/mapillary.svg" alt="Mapillary" className="h-3.5" />
        </a>
        <span className="break-all">by {photo.author}{photo.takenAt > 0 && `, ${new Date(photo.takenAt).getFullYear()}`}</span>
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer" className="underline">CC BY-SA</a>
      </figcaption>
    </figure>
  );
}
