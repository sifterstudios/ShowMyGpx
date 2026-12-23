import Stripe from 'stripe';
import { WEBHOOK_SECRET } from './local.ts';

const stripe = new Stripe('sk_test_unused');

export async function sendEvent(apiUrl: string, type: string, object: object, secret = WEBHOOK_SECRET) {
  const payload = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, object: 'event', type, data: { object } });
  return fetch(`${apiUrl}/functions/v1/stripe-webhook`, {
    method: 'POST',
    headers: { 'stripe-signature': stripe.webhooks.generateTestHeaderString({ payload, secret }) },
    body: payload,
  });
}

export function paidSession(userId: string, pack: string, amount: number, id: string = crypto.randomUUID()) {
  return {
    id: `cs_${id}`, object: 'checkout.session', payment_status: 'paid', payment_intent: `pi_${id}`,
    amount_total: amount, currency: 'usd', metadata: { app: 'showmygpx', user_id: userId, pack },
  };
}

export const refundedCharge = (session: { payment_intent: string }, refunded = true) => ({
  id: 'ch_1', object: 'charge', payment_intent: session.payment_intent, refunded, metadata: { app: 'showmygpx' },
});
