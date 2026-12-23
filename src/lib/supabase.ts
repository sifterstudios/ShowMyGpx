import { createClient, FunctionsHttpError } from '@supabase/supabase-js';
import type { ParsedRoute, Stop } from './gpx';
import { fingerprint } from './gpx';

const url = import.meta.env.VITE_SUPABASE_URL;
// Keep the SDK's existing key so upgrades keep sessions already on this device.
const authStorageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`;
export const supabase = createClient(url, import.meta.env.VITE_SUPABASE_ANON_KEY, { auth: { storageKey: authStorageKey } });

export async function signOut() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) {
    // A failed logout request leaves the SDK's persisted session intact.
    window.localStorage.removeItem(authStorageKey);
    window.localStorage.removeItem(`${authStorageKey}-code-verifier`);
    window.localStorage.removeItem(`${authStorageKey}-user`);
  }
  // Clear the in-memory session and account data.
  window.location.assign('/');
}

export interface RouteSummary {
  id: string;
  name: string;
  distance_m: number;
  created_at: string;
  /** How many kilometres have been opened. */
  opened: number;
}
export interface SavedRoute {
  id: string;
  name: string;
  distance_m: number;
  stops: Stop[];
  opened: number[];
}
export interface Order {
  id: string;
  pack: string;
  credits: number;
  amount_total: number;
  currency: string;
  status: 'paid' | 'refunded';
  created_at: string;
}

/** Error codes from the database and functions, in words. */
const MESSAGES: Record<string, string> = {
  no_credits: 'You have no credits left.',
  too_many_routes: 'You have 50 routes, which is the most one account can hold. Delete one to add another.',
  route_not_found: "This route doesn't exist any more.",
  not_signed_in: 'Your session has ended. Sign in again.',
};
const FALLBACK = "That didn't work. Check your connection and try again.";

export class AppError extends Error {
  code: string;
  constructor(code: string) {
    super(MESSAGES[code] ?? FALLBACK);
    this.code = code;
  }
}

export const messageOf = (error: unknown) => (error instanceof AppError ? error.message : FALLBACK);

function check<T>({ data, error }: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (error) throw new AppError(error.message);
  return data as NonNullable<T>;
}

export async function getCredits(): Promise<number> {
  return check(await supabase.from('profiles').select('credits').single()).credits;
}

export async function listRoutes(): Promise<RouteSummary[]> {
  const rows = check(
    await supabase
      .from('routes')
      .select('id, name, distance_m, created_at, opened_stretches(count)')
      .order('created_at', { ascending: false }),
  );
  return rows.map(({ opened_stretches, ...route }) => ({ ...route, opened: opened_stretches[0].count }));
}

export async function getRoute(id: string): Promise<SavedRoute | null> {
  const { data, error } = await supabase
    .from('routes')
    .select('id, name, distance_m, stops')
    .eq('id', id)
    .maybeSingle();
  // 22P02: the address isn't a valid id, so there is no such route.
  if (error && error.code !== '22P02') throw new AppError(error.message);
  if (!data) return null;

  // The API returns at most 1000 rows at a time.
  const opened: number[] = [];
  for (let page: { stretch: number }[] = [], from = 0; from === 0 || page.length === 1000; from += 1000) {
    page = check(
      await supabase.from('opened_stretches').select('stretch').eq('route_id', id).order('stretch').range(from, from + 999),
    );
    opened.push(...page.map((row) => row.stretch));
  }
  return { ...data, stops: data.stops as Stop[], opened };
}

/** Saves a route, or finds the one already saved from the same file. */
export async function saveRoute(route: ParsedRoute): Promise<string> {
  const hash = await fingerprint(route.stops);
  // Keep the billing distance below the next kilometre until the route reaches it.
  const distanceM = Math.max(1, Math.floor(route.distance));
  const { data, error } = await supabase
    .from('routes')
    .insert({ name: route.name, stops: route.stops, distance_m: distanceM, fingerprint: hash })
    .select('id')
    .single();
  if (data) return data.id;
  const existing = await supabase.from('routes').select('id').eq('fingerprint', hash).maybeSingle();
  if (existing.data) return existing.data.id;
  throw new AppError(error?.message ?? 'unknown');
}

export async function deleteRoute(id: string) {
  const { error } = await supabase.from('routes').delete().eq('id', id);
  if (error) throw new AppError(error.message);
}

/** Opens a kilometre for one credit, or for nothing if it is open already. Returns the credits left. */
export async function openStretch(routeId: string, stretch: number): Promise<number> {
  return check(await supabase.rpc('open_stretch', { p_route_id: routeId, p_stretch: stretch }));
}

export async function listOrders(): Promise<Order[]> {
  return check(
    await supabase
      .from('orders')
      .select('id, pack, credits, amount_total, currency, status, created_at')
      .order('created_at', { ascending: false }),
  );
}

export async function findOrder(sessionId: string): Promise<Order | null> {
  const { data } = await supabase
    .from('orders')
    .select('id, pack, credits, amount_total, currency, status, created_at')
    .eq('stripe_session_id', sessionId)
    .maybeSingle();
  return data;
}

async function call<T>(name: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data;
  const detail = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
  throw new AppError(detail?.error ?? 'unknown');
}

export const startCheckout = (pack: string) => call<{ url: string }>('create-checkout', { pack });
export const deleteAccount = () => call<{ deleted: true }>('delete-account', {});
