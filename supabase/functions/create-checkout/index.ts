import Stripe from 'npm:stripe@17.7.0';
import { checkoutParams } from '../_shared/billing.ts';
import { BadRequest, env, serveForUser, siteUrl } from '../_shared/http.ts';
import { findPack } from '../_shared/packs.ts';

serveForUser(async (user, body) => {
  const pack = findPack(body.pack);
  if (!pack) throw new BadRequest('unknown_pack');

  const stripe = new Stripe(env('STRIPE_SECRET_KEY'));
  const session = await stripe.checkout.sessions.create(
    checkoutParams(user, pack, siteUrl(), Deno.env.get('STRIPE_TAX') === 'true'),
  );
  return { url: session.url };
});
