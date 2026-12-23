import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';
import { FREE_CREDITS } from '../../supabase/functions/_shared/packs.ts';
import { localSupabase } from '../support/local.ts';
import { paidSession, refundedCharge, sendEvent } from '../support/stripe.ts';

const local = localSupabase();
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(local.API_URL, local.SERVICE_ROLE_KEY, options);

interface Person { id: string; db: SupabaseClient; token: string }

async function person(): Promise<Person> {
  const email = `${crypto.randomUUID()}@example.com`;
  const password = 'correct horse';
  const { data } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  const db = createClient(local.API_URL, local.ANON_KEY, options);
  const { data: login } = await db.auth.signInWithPassword({ email, password });
  return { id: data.user!.id, db, token: login.session!.access_token };
}

const hash = () => (crypto.randomUUID() + crypto.randomUUID()).replaceAll('-', '');
const route = () => ({ name: 'Race', fingerprint: hash(), distance_m: 42195, stops: [[60, 10, 0, 0], [60.38, 10, 0, 42195]] });
const addRoute = async (p: Person) => (await p.db.from('routes').insert(route()).select('id').single()).data!.id as string;
const credits = async (p: Person) => (await p.db.from('profiles').select('credits').single()).data!.credits;
const ledger = async (p: Person) =>
  (await p.db.from('credit_ledger').select('delta')).data!.reduce((sum, row) => sum + row.delta, 0);
const buy = (p: Person) => paidSession(p.id, 'small', 500);
const open = (p: Person, id: string, stretch: number) => p.db.rpc('open_stretch', { p_route_id: id, p_stretch: stretch });
/** Opens this many kilometres, one after the other. */
const openMany = async (p: Person, id: string, count: number, from = 0) => {
  for (let i = from; i < from + count; i++) expect((await open(p, id, i)).error).toBeNull();
};
const paid = 'checkout.session.completed';

let a: Person, b: Person;
beforeAll(async () => { [a, b] = await Promise.all([person(), person()]); });

describe('access', () => {
  it('starts a new account with the advertised free credits', async () => {
    expect([await credits(a), await ledger(a)]).toEqual([FREE_CREDITS, FREE_CREDITS]);
  });

  it('refuses every direct write to credits, orders and opened kilometres', async () => {
    const id = await addRoute(a);
    const attempts = await Promise.all([
      a.db.from('profiles').update({ credits: 999 }).eq('id', a.id),
      a.db.from('profiles').insert({ id: a.id, credits: 999 }),
      a.db.from('credit_ledger').insert({ user_id: a.id, delta: 5, reason: 'purchase' }),
      a.db.from('orders').insert({ user_id: a.id }),
      a.db.from('opened_stretches').insert({ route_id: id, stretch: 0 }),
      a.db.from('routes').update({ distance_m: 1 }).eq('id', id),
      a.db.rpc('add_profile', { p_user_id: a.id }),
      a.db.from('routes').insert({ ...route(), user_id: b.id }),
      a.db.rpc('fulfil_order', { p_user_id: a.id, p_session_id: 'x', p_payment_intent: 'x', p_pack: 'five', p_credits: 5, p_amount_total: 0, p_currency: 'usd' }),
      a.db.rpc('refund_order', { p_payment_intent: 'x' }),
    ]);
    for (const { error } of attempts) expect(error?.code).toBe('42501');
    expect(await credits(a)).toBe(50);
  });

  it("hides and protects one person's data from another and from visitors", async () => {
    const id = await addRoute(a);
    expect((await b.db.from('routes').select('id').eq('id', id)).data).toEqual([]);
    await b.db.from('routes').delete().eq('id', id);
    expect((await a.db.from('routes').select('id').eq('id', id)).data).toHaveLength(1);
    await open(a, id, 3);
    expect((await b.db.from('opened_stretches').select('stretch')).data).toEqual([]);
    expect((await open(b, id, 0)).error?.message).toBe('route_not_found');
    expect((await b.db.from('profiles').select('id')).data).toEqual([{ id: b.id }]);
    const visitor = createClient(local.API_URL, local.ANON_KEY, options);
    for (const table of ['profiles', 'routes', 'opened_stretches', 'orders', 'credit_ledger']) {
      expect((await visitor.from(table).select('*')).error?.code).toBe('42501');
    }
    expect((await visitor.rpc('open_stretch', { p_route_id: id, p_stretch: 0 })).error?.code).toBe('42501');
  });

  it('rejects malformed routes and caps their number, even in parallel', async () => {
    const p = await person();
    expect((await p.db.from('routes').insert({ ...route(), stops: [] })).error?.code).toBe('23514');
    expect((await p.db.from('routes').insert({ ...route(), stops: { a: 1 } })).error).toBeTruthy();
    expect((await p.db.from('routes').insert({ ...route(), stops: [[60, 10, 0, 0], null] })).error?.code).toBe('23514');
    const results = await Promise.all(Array.from({ length: 54 }, () => p.db.from('routes').insert(route())));
    expect(results.filter((r) => !r.error)).toHaveLength(50);
    expect(results.find((r) => r.error)?.error?.message).toBe('too_many_routes');
  });
});

describe('opening kilometres', () => {
  it('charges once for a kilometre, however often it is asked', async () => {
    const p = await person();
    const id = await addRoute(p);
    const results = await Promise.all(Array.from({ length: 8 }, () => open(p, id, 10)));
    expect(results.map((r) => r.data)).toEqual(Array(8).fill(49));
    expect((await p.db.from('opened_stretches').select('stretch')).data).toEqual([{ stretch: 10 }]);
    expect([await credits(p), await ledger(p)]).toEqual([49, 49]);
  });

  it('opens a whole marathon for 42 credits and nothing outside the route', async () => {
    const p = await person();
    const id = await addRoute(p);
    await openMany(p, id, 42);
    expect(await credits(p)).toBe(8);
    for (const stretch of [42, -1, null]) {
      expect((await p.db.rpc('open_stretch', { p_route_id: id, p_stretch: stretch })).error?.message).toBe('no_such_stretch');
    }
    expect(await credits(p)).toBe(8);
  });

  it('counts a route shorter than a kilometre as one', async () => {
    const p = await person();
    const { data } = await p.db.from('routes').insert({ ...route(), distance_m: 300 }).select('id').single();
    expect((await open(p, data!.id, 0)).data).toBe(49);
    expect((await open(p, data!.id, 1)).error?.message).toBe('no_such_stretch');
  });

  it('cannot spend the last credit twice', async () => {
    const p = await person();
    const [first, second] = [await addRoute(p), await addRoute(p)];
    await openMany(p, first, 42);
    await openMany(p, second, 7);
    const results = await Promise.all([20, 21, 22, 23].map((n) => open(p, second, n)));
    expect(results.filter((r) => r.data === 0)).toHaveLength(1);
    expect(results.filter((r) => r.error?.message === 'no_credits')).toHaveLength(3);
    expect([await credits(p), await ledger(p)]).toEqual([0, 0]);
    // What was opened stays open without credits.
    expect((await open(p, first, 5)).data).toBe(0);
  });
});

describe('Stripe webhook', () => {
  it('credits a payment exactly once, even when delivered many times at once', async () => {
    const p = await person();
    const session = buy(p);
    const replies = await Promise.all(Array.from({ length: 6 }, () => sendEvent(local.API_URL, paid, session)));
    expect(replies.map((r) => r.status)).toEqual(Array(6).fill(200));
    expect([await credits(p), await ledger(p)]).toEqual([100, 100]);
    expect((await p.db.from('orders').select('credits, status')).data).toEqual([{ credits: 50, status: 'paid' }]);
    expect((await b.db.from('orders').select('id')).data).toEqual([]);
  });

  it('rejects a forged signature', async () => {
    const p = await person();
    expect((await sendEvent(local.API_URL, paid, buy(p), 'whsec_wrong')).status).toBe(400);
    expect(await credits(p)).toBe(50);
  });

  it('waits for the money on delayed payment methods', async () => {
    const p = await person();
    const session = buy(p);
    await sendEvent(local.API_URL, paid, { ...session, payment_status: 'unpaid' });
    expect(await credits(p)).toBe(50);
    await sendEvent(local.API_URL, 'checkout.session.async_payment_succeeded', session);
    expect(await credits(p)).toBe(100);
  });

  it('asks Stripe to retry when it cannot process a paid order', async () => {
    const p = await person();
    expect((await sendEvent(local.API_URL, paid, paidSession(p.id, 'gone', 1))).status).toBe(500);
  });

  it('takes back unused credits once on a full refund, never below zero', async () => {
    const p = await person();
    const session = buy(p);
    await sendEvent(local.API_URL, paid, session);
    const second = buy(p);
    await sendEvent(local.API_URL, paid, second);
    // Spends the 50 free credits, then 3 from the first top-up.
    const [one, two] = [await addRoute(p), await addRoute(p)];
    await openMany(p, one, 42);
    await openMany(p, two, 11);
    await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session, false)); // partial
    expect(await credits(p)).toBe(97);
    await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session));
    await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session));
    expect([await credits(p), await ledger(p)]).toEqual([50, 50]);
    expect((await p.db.from('orders').select('status, unspent_credits').eq('stripe_session_id', session.id)).data)
      .toEqual([{ status: 'refunded', unspent_credits: 0 }]);
  });

  it('records a refund delivered first without ever granting credits for its payment', async () => {
    const p = await person();
    const session = buy(p);
    const refund = () => sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session));
    expect((await refund()).status).toBe(200);
    const replies = await Promise.all([sendEvent(local.API_URL, paid, session), refund(), sendEvent(local.API_URL, paid, session)]);
    expect(replies.map((reply) => reply.status)).toEqual([200, 200, 200]);
    expect([await credits(p), await ledger(p)]).toEqual([50, 50]);
    expect((await p.db.from('orders').select('status, credited_at')).data)
      .toEqual([{ status: 'refunded', credited_at: null }]);
  });

  it('ignores refunds of other products', async () => {
    const reply = await sendEvent(local.API_URL, 'charge.refunded', { object: 'charge', payment_intent: 'pi_other', refunded: true, metadata: {} });
    expect(reply.status).toBe(200);
  });
});

describe('functions the site calls', () => {
  const call = (name: string, body: object, token?: string) =>
    fetch(`${local.API_URL}/functions/v1/${name}`, {
      method: 'POST',
      headers: { apikey: local.ANON_KEY, ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    });

  it('requires sign-in and a known pack', async () => {
    expect((await call('create-checkout', { pack: 'small' })).status).toBe(401);
    expect((await call('create-checkout', { pack: 'small' }, local.ANON_KEY)).status).toBe(401);
    expect((await call('delete-account', {})).status).toBe(401);
    const reply = await call('create-checkout', { pack: 'free' }, a.token);
    expect([reply.status, await reply.json()]).toEqual([400, { error: 'unknown_pack' }]);
  });

  it('deletes everything but the sales record, and survives a late payment', async () => {
    const p = await person();
    const session = buy(p);
    await sendEvent(local.API_URL, paid, session);
    await open(p, await addRoute(p), 0);
    expect((await call('delete-account', {}, p.token)).status).toBe(200);

    for (const [table, column] of [['profiles', 'id'], ['routes', 'user_id'], ['credit_ledger', 'user_id']]) {
      expect((await admin.from(table).select(column).eq(column, p.id)).data).toEqual([]);
    }
    const late = buy(p);
    expect((await sendEvent(local.API_URL, paid, late)).status).toBe(200);
    const kept = await admin.from('orders').select('stripe_session_id, user_id, credited_at').in('stripe_session_id', [session.id, late.id]);
    expect(kept.data).toEqual(expect.arrayContaining([
      { stripe_session_id: session.id, user_id: null, credited_at: expect.any(String) },
      { stripe_session_id: late.id, user_id: null, credited_at: null },
    ]));
    expect((await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(late))).status).toBe(200);
  });
});
