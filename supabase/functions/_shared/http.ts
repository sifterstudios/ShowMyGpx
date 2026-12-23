import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

export function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing ${name}`);
  return value;
}

export const siteUrl = () => env('SITE_URL').replace(/\/$/, '');

export const admin = () =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

/** Wraps a function the site calls: CORS for our own origin, sign-in required, errors as JSON. */
export function serveForUser(
  handle: (user: { id: string; email?: string }, body: Record<string, unknown>) => Promise<Record<string, unknown>>,
) {
  Deno.serve(async (req) => {
    const headers = {
      'Access-Control-Allow-Origin': siteUrl(),
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    };
    const reply = (status: number, body: unknown) => Response.json(body, { status, headers });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (req.method !== 'POST') return reply(405, { error: 'method_not_allowed' });

    try {
      const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
      const { data } = token ? await admin().auth.getUser(token) : { data: { user: null } };
      if (!data.user) return reply(401, { error: 'not_signed_in' });
      const body: unknown = await req.json().catch(() => null);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BadRequest('invalid_body');
      return reply(200, await handle(data.user, body as Record<string, unknown>));
    } catch (error) {
      if (error instanceof BadRequest) return reply(400, { error: error.message });
      console.error(error);
      return reply(500, { error: 'server_error' });
    }
  });
}

export class BadRequest extends Error {}
