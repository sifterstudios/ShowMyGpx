import Stripe from 'npm:stripe@17.7.0';
import { APP, orderFromSession } from '../_shared/billing.ts';
import { admin, env } from '../_shared/http.ts';

// Answers only after the database has the result. Any failure returns 500, and
// Stripe sends the event again.
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const stripe = new Stripe(env('STRIPE_SECRET_KEY'));
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(
      await req.text(),
      req.headers.get('stripe-signature') ?? '',
      env('STRIPE_WEBHOOK_SECRET'),
    );
  } catch {
    return new Response('Invalid signature', { status: 400 });
  }

  try {
    await handle(event);
    return Response.json({ received: true });
  } catch (error) {
    console.error(`${event.type} ${event.id} failed`, error);
    return Response.json({ error: 'processing_failed' }, { status: 500 });
  }
});

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const order = orderFromSession(event.data.object);
      if (order) await rpc('fulfil_order', order);
      return;
    }
    case 'charge.refunded': {
      const charge = event.data.object;
      // Partial refunds are a manual gesture and leave the credits alone.
      if (charge.metadata?.app !== APP || !charge.refunded) return;
      const intent = typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent?.id;
      if (!intent) throw new Error('Refunded charge is missing its payment intent');
      await rpc('refund_order', { p_payment_intent: intent });
    }
  }
}

async function rpc(name: string, args: Record<string, unknown>) {
  const { error } = await admin().rpc(name, args);
  if (error) throw error;
}
