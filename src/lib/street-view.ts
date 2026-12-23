import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { GOOGLE_MAPS_KEY } from './config';
import type { Point } from './geo';

let optionsSet = false;
let library: Promise<google.maps.StreetViewLibrary> | undefined;

/** Loads Google's Street View once per page load. A failed load can be retried. */
export function loadStreetView(): Promise<google.maps.StreetViewLibrary> {
  if (!library) {
    if (!GOOGLE_MAPS_KEY) return Promise.reject(new Error('Google Maps API key is missing'));
    if (!optionsSet) {
      setOptions({ key: GOOGLE_MAPS_KEY, v: 'quarterly' });
      optionsSet = true;
    }
    library = importLibrary('streetView').catch((error) => {
      library = undefined;
      throw error;
    });
  }
  return library;
}

/** Id of the nearest outdoor panorama, or null when there is none. Google doesn't charge for looking. */
export async function findPanorama(at: Point, radius: number, signal: AbortSignal): Promise<string | null> {
  const requestSignal = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
  requestSignal.throwIfAborted();
  let abort: () => void = () => {};
  try {
    return await new Promise<string | null>((resolve, reject) => {
      abort = () => reject(requestSignal.reason);
      requestSignal.addEventListener('abort', abort, { once: true });
      void loadStreetView().then((lib) => {
        requestSignal.throwIfAborted();
        return new lib.StreetViewService().getPanorama({
          location: { lat: at.lat, lng: at.lon },
          radius,
          preference: lib.StreetViewPreference.NEAREST,
          sources: [lib.StreetViewSource.OUTDOOR],
        }, (data, status) => {
          if (status === lib.StreetViewStatus.ZERO_RESULTS) return resolve(null);
          const pano = data?.location?.pano;
          if (status === lib.StreetViewStatus.OK && pano) return resolve(pano);
          reject(new Error(`Street View answered ${status}`));
        });
      }).catch(reject);
    });
  } finally {
    requestSignal.removeEventListener('abort', abort);
  }
}
