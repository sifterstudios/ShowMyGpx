import { CURRENCY, findPack, type Pack } from './packs.ts';

/** Marks our payments, so refunds of other products on the Stripe account are ignored. */
export const APP = 'showmygpx';

export function checkoutParams(user: { id: string; email?: string }, pack: Pack, siteUrl: string, tax: boolean) {
  const metadata = { app: APP, user_id: user.id, pack: pack.id, credits: String(pack.credits) };
  return {
    mode: 'payment' as const,
    client_reference_id: user.id,
    customer_email: user.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: CURRENCY,
          unit_amount: pack.amount,
          tax_behavior: 'inclusive' as const,
          product_data: { name: `Show My GPX: ${pack.name.toLowerCase()}` },
        },
      },
    ],
    automatic_tax: { enabled: tax },
    metadata,
    payment_intent_data: { metadata },
    success_url: `${siteUrl}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${siteUrl}/pricing`,
  };
}

interface SessionLike {
  id: string;
  payment_status: string;
  payment_intent: string | { id: string } | null;
  amount_total: number | null;
  currency: string | null;
  metadata: Record<string, string> | null;
}

/** Arguments for fulfil_order, or null when the session is not a paid order of ours. */
export function orderFromSession(session: SessionLike) {
  if (session.metadata?.app !== APP || session.payment_status !== 'paid') return null;
  // New Checkout sessions carry the credit count at purchase time. Keep
  // accepting sessions issued before this field was added.
  const { pack, user_id, credits } = session.metadata;
  const creditCount = credits === undefined ? findPack(pack)?.credits : Number(credits);
  const intent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
  if (!user_id || !pack || !creditCount || !Number.isSafeInteger(creditCount) || creditCount < 1 ||
    !intent || session.amount_total === null || !session.currency) {
    throw new Error(`Paid session ${session.id} is missing order details`);
  }
  return {
    p_user_id: user_id,
    p_session_id: session.id,
    p_payment_intent: intent,
    p_pack: pack,
    p_credits: creditCount,
    p_amount_total: session.amount_total,
    p_currency: session.currency,
  };
}
