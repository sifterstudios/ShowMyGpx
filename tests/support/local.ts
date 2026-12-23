import { execFileSync } from 'node:child_process';

interface Local {
  API_URL: string;
  ANON_KEY: string;
  SERVICE_ROLE_KEY: string;
}

/** Addresses and keys of the local Supabase. Never points at a hosted project. */
export function localSupabase(): Local {
  const out = execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const local = JSON.parse(out.slice(out.indexOf('{'))) as Local;
  if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(local.API_URL)) throw new Error(`Refusing to test against ${local.API_URL}`);
  return local;
}

export const MAIL_URL = 'http://127.0.0.1:57324';
export const SITE_URL = 'http://127.0.0.1:4173';
/** Same made-up value as supabase/functions/env.test. */
export const WEBHOOK_SECRET = 'whsec_local_test_secret';
