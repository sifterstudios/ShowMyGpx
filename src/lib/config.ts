export const SITE_NAME = 'Show My GPX';
export const OPERATOR: string = import.meta.env.VITE_OPERATOR || 'the operator of this site';
export const SUPPORT_EMAIL: string = import.meta.env.VITE_SUPPORT_EMAIL || 'support@example.com';
export const GOOGLE_MAPS_KEY: string = import.meta.env.VITE_GOOGLE_MAPS_KEY || '';
/** Without a token, places Google hasn't photographed stay empty. */
export const MAPILLARY_TOKEN: string = import.meta.env.VITE_MAPILLARY_TOKEN || '';
/** OpenStreetMap's own tiles have no uptime promise. Set a paid provider here when traffic grows. */
export const TILE_URL: string = import.meta.env.VITE_TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION: string =
  import.meta.env.VITE_TILE_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
