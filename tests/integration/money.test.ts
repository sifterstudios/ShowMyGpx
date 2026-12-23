import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, describe, expect, it } from 'vitest';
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
const route = () => ({ name: 'Race', fingerprint: hash(), distance_m: 1000, stops: [[60, 10, 0, 0], [60.01, 10, 0, 1000]] });
const addRoute = async (p: Person) => (await p.db.from('routes').insert(route()).select('id').single()).data!.id as string;
const credits = async (p: Person) => (await p.db.from('profiles').select('route_credits').single()).data!.route_credits;
const ledger = async (p: Person) =>
  (await p.db.from('credit_ledger').select('delta')).data!.reduce((sum, row) => sum + row.delta, 0);
const buy = (p: Person) => paidSession(p.id, 'five', 1499);
const paid = 'checkout.session.completed';

let a: Person, b: Person;
beforeAll(async () => { [a, b] = await Promise.all([person(), person()]); });

describe('access', () => {
  it('starts a new account with one credit', async () => expect(await credits(a)).toBe(1));

  it('refuses every direct write to credits, orders and unlocks', async () => {
    const id = await addRoute(a);
    const attempts = await Promise.all([
      a.db.from('profiles').update({ route_credits: 999 }).eq('id', a.id),
      a.db.from('profiles').insert({ id: a.id, route_credits: 999 }),
      a.db.from('credit_ledger').insert({ user_id: a.id, delta: 5, reason: 'purchase' }),
      a.db.from('orders').insert({ user_id: a.id }),
      a.db.from('routes').update({ unlocked_at: new Date().toISOString() }).eq('id', id),
      a.db.from('routes').insert({ ...route(), unlocked_at: new Date().toISOString() }),
      a.db.from('routes').insert({ ...route(), user_id: b.id }),
      a.db.rpc('fulfil_order', { p_user_id: a.id, p_session_id: 'x', p_payment_intent: 'x', p_pack: 'five', p_credits: 5, p_amount_total: 0, p_currency: 'usd' }),
      a.db.rpc('refund_order', { p_payment_intent: 'x' }),
    ]);
    for (const { error } of attempts) expect(error?.code).toBe('42501');
    expect(await credits(a)).toBe(1);
  });

  it("hides and protects one person's data from another and from visitors", async () => {
    const id = await addRoute(a);
    expect((await b.db.from('routes').select('id').eq('id', id)).data).toEqual([]);
    await b.db.from('routes').delete().eq('id', id);
    expect((await a.db.from('routes').select('id').eq('id', id)).data).toHaveLength(1);
    expect((await b.db.rpc('unlock_route', { p_route_id: id })).error?.message).toBe('route_not_found');
    expect((await b.db.from('profiles').select('id')).data).toEqual([{ id: b.id }]);
    const visitor = createClient(local.API_URL, local.ANON_KEY, options);
    for (const table of ['profiles', 'routes', 'orders', 'credit_ledger']) {
      expect((await visitor.from(table).select('*')).error?.code).toBe('42501');
    }
    expect((await visitor.rpc('unlock_route', { p_route_id: id })).error?.code).toBe('42501');
  });

  it('rejects malformed routes and caps locked ones, even in parallel', async () => {
    const p = await person();
    expect((await p.db.from('routes').insert({ ...route(), stops: [] })).error?.code).toBe('23514');
    expect((await p.db.from('routes').insert({ ...route(), stops: { a: 1 } })).error).toBeTruthy();
    expect((await p.db.from('routes').insert({ ...route(), stops: [[60, 10, 0, 0], null] })).error?.code).toBe('23514');
    const results = await Promise.all(Array.from({ length: 24 }, () => p.db.from('routes').insert(route())));
    expect(results.filter((r) => !r.error)).toHaveLength(20);
    expect(results.find((r) => r.error)?.error?.message).toBe('too_many_locked_routes');
  });
});

describe('unlocking', () => {
  it('spends one credit once, however often it is asked', async () => {
    const p = await person();
    const id = await addRoute(p);
    const results = await Promise.all(Array.from({ length: 8 }, () => p.db.rpc('unlock_route', { p_route_id: id })));
    expect(results.every((r) => r.data)).toBe(true);
    expect(await credits(p)).toBe(0);
  });

  it('cannot spend the same credit on two routes', async () => {
    const p = await person();
    const ids = await Promise.all([addRoute(p), addRoute(p), addRoute(p)]);
    const results = await Promise.all(ids.map((id) => p.db.rpc('unlock_route', { p_route_id: id })));
    expect(results.filter((r) => r.data)).toHaveLength(1);
    expect(results.filter((r) => r.error?.message === 'no_credits')).toHaveLength(2);
    expect([await credits(p), await ledger(p)]).toEqual([0, 0]);
  });
});

describe('Stripe webhook', () => {
  it('credits a payment exactly once, even when delivered many times at once', async () => {
    const p = await person();
    const session = buy(p);
    const replies = await Promise.all(Array.from({ length: 6 }, () => sendEvent(local.API_URL, paid, session)));
    expect(replies.map((r) => r.status)).toEqual(Array(6).fill(200));
    expect([await credits(p), await ledger(p)]).toEqual([6, 6]);
    expect((await p.db.from('orders').select('credits, status')).data).toEqual([{ credits: 5, status: 'paid' }]);
    expect((await b.db.from('orders').select('id')).data).toEqual([]);
  });

  it('rejects a forged signature', async () => {
    const p = await person();
    expect((await sendEvent(local.API_URL, paid, buy(p), 'whsec_wrong')).status).toBe(400);
    expect(await credits(p)).toBe(1);
  });

  it('waits for the money on delayed payment methods', async () => {
    const p = await person();
    const session = buy(p);
    await sendEvent(local.API_URL, paid, { ...session, payment_status: 'unpaid' });
    expect(await credits(p)).toBe(1);
    await sendEvent(local.API_URL, 'checkout.session.async_payment_succeeded', session);
    expect(await credits(p)).toBe(6);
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
    for (const id of [await addRoute(p), await addRoute(p)]) await p.db.rpc('unlock_route', { p_route_id: id });
    await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session, false)); // partial
    expect(await credits(p)).toBe(9);
    await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session));
    await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(session));
    expect([await credits(p), await ledger(p)]).toEqual([5, 5]);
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
    expect([await credits(p), await ledger(p)]).toEqual([1, 1]);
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
    expect((await call('create-checkout', { pack: 'five' })).status).toBe(401);
    expect((await call('create-checkout', { pack: 'five' }, local.ANON_KEY)).status).toBe(401);
    expect((await call('delete-account', {})).status).toBe(401);
    const reply = await call('create-checkout', { pack: 'free' }, a.token);
    expect([reply.status, await reply.json()]).toEqual([400, { error: 'unknown_pack' }]);
  });

  it('deletes everything but the sales record, and survives a late payment', async () => {
    const p = await person();
    const session = buy(p);
    await sendEvent(local.API_URL, paid, session);
    await p.db.rpc('unlock_route', { p_route_id: await addRoute(p) });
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
