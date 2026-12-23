import { describe, expect, it } from 'vitest';
import { checkoutParams, orderFromSession } from '../../supabase/functions/_shared/billing.ts';
import { findPack, PACKS } from '../../supabase/functions/_shared/packs.ts';
import { paidSession } from '../support/stripe.ts';

describe('checkout', () => {
  const params = checkoutParams({ id: 'user-1', email: 'a@example.com' }, findPack('small')!, 'https://site.test', false);
  it('charges the listed price and returns to our site', () => {
    expect(params.line_items[0].price_data.unit_amount).toBe(500);
    expect(params.success_url).toBe('https://site.test/success?session_id={CHECKOUT_SESSION_ID}');
  });
  it('labels the payment too, so its refund can be recognised', () => {
    expect(params.payment_intent_data.metadata).toEqual({ app: 'showmygpx', user_id: 'user-1', pack: 'small', credits: '50' });
  });
  it('makes bigger packs cheaper per credit', () => {
    const each = PACKS.map((p) => p.amount / p.credits);
    expect(each).toEqual([...each].sort((a, b) => b - a));
  });
});

describe('orderFromSession', () => {
  const session = paidSession('user-1', 'small', 500, 'x');
  it('takes the credits from our price list', () => {
    expect(orderFromSession(session)).toMatchObject({ p_user_id: 'user-1', p_credits: 50, p_payment_intent: 'pi_x' });
  });
  it('uses the promised credits even after a pack changes or is removed', () => {
    const metadata = { ...session.metadata, pack: 'retired', credits: '7' };
    expect(orderFromSession({ ...session, metadata })).toMatchObject({ p_pack: 'retired', p_credits: 7 });
  });
  it('ignores unpaid sessions and other products', () => {
    expect(orderFromSession({ ...session, payment_status: 'unpaid' })).toBeNull();
    expect(orderFromSession({ ...session, metadata: {} })).toBeNull();
  });
  it('fails loudly when a paid order makes no sense', () => {
    expect(() => orderFromSession({ ...session, metadata: { app: 'showmygpx', pack: 'gone' } })).toThrow();
  });
});
