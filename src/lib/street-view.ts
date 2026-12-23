import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import { GOOGLE_MAPS_KEY } from './config';

let library: Promise<google.maps.StreetViewLibrary> | undefined;

/** Loads Google's Street View once per page load. A failed load can be retried. */
export function loadStreetView(): Promise<google.maps.StreetViewLibrary> {
  if (!library) {
    setOptions({ key: GOOGLE_MAPS_KEY, v: 'quarterly' });
    library = importLibrary('streetView').catch((error) => {
      library = undefined;
      throw error;
    });
  }
  return library;
}
