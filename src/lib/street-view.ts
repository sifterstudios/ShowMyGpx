import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { GOOGLE_MAPS_KEY } from './config';
import type { Point } from './geo';

let library: Promise<google.maps.StreetViewLibrary> | undefined;

/** Loads Google's Street View once per page load. A failed load can be retried. */
export function loadStreetView(): Promise<google.maps.StreetViewLibrary> {
  if (!library) {
    if (!GOOGLE_MAPS_KEY) return Promise.reject(new Error('Google Maps API key is missing'));
    setOptions({ key: GOOGLE_MAPS_KEY, v: 'quarterly' });
    library = importLibrary('streetView').catch((error) => {
      library = undefined;
      throw error;
    });
  }
  return library;
}

/** Id of the nearest outdoor panorama, or null when there is none. Google doesn't charge for looking. */
export async function findPanorama(at: Point, radius: number): Promise<string | null> {
  const lib = await loadStreetView();
  const { data, status } = await new Promise<{
    data: google.maps.StreetViewPanoramaData | null;
    status: google.maps.StreetViewStatusString;
  }>((resolve, reject) => {
    void new lib.StreetViewService().getPanorama({
      location: { lat: at.lat, lng: at.lon },
      radius,
      preference: lib.StreetViewPreference.NEAREST,
      sources: [lib.StreetViewSource.OUTDOOR],
    }, (data, status) => resolve({ data, status })).catch(reject);
  });
  if (status === lib.StreetViewStatus.ZERO_RESULTS) return null;
  const pano = data?.location?.pano;
  if (status !== lib.StreetViewStatus.OK || !pano) throw new Error(`Street View answered ${status}`);
  return pano;
}
