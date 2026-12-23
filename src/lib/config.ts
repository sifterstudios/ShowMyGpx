export const SITE_NAME = 'Show My GPX';
/** Shown in the terms and privacy pages as the seller. */
export const OPERATOR = 'Tormod Liseth';
export const SUPPORT_EMAIL = 'tormod@sifterstudios.no';
export const GOOGLE_MAPS_KEY: string = import.meta.env.VITE_GOOGLE_MAPS_KEY || '';
/** Without a token, places Google hasn't photographed stay empty. */
export const MAPILLARY_TOKEN: string = import.meta.env.VITE_MAPILLARY_TOKEN || '';
/** OpenStreetMap's own tiles have no uptime promise. Set a paid provider here when traffic grows. */
export const TILE_URL: string = import.meta.env.VITE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION: string =
  import.meta.env.VITE_TILE_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
