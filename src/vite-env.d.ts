/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_GOOGLE_MAPS_KEY?: string;
  readonly VITE_MAPILLARY_TOKEN?: string;
  readonly VITE_OPERATOR?: string;
  readonly VITE_SUPPORT_EMAIL?: string;
  readonly VITE_TILE_URL?: string;
  readonly VITE_TILE_ATTRIBUTION?: string;
}

interface Window {
  /** Google calls this when it rejects the API key. */
  gm_authFailure?: () => void;
}
