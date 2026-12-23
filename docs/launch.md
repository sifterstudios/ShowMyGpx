# Launch checklist

Complete these steps before opening the service to paying customers. Each needs an account owner.

## 1. Decide

- [x] Prices in `supabase/functions/_shared/packs.ts`: 50 credits for $5, 110 for $10 and 250 for $20. One credit opens 1 km and new accounts get 50. On 23 December 2026 the owner chose $0.10 per credit, the $5, $10 and $20 amounts and a discount for larger ones. The owner approved these amounts.
- [ ] Read the terms and privacy pages (`src/pages/LegalPages.tsx`). They are drafts and haven't been checked by a lawyer.
- [ ] Seller details. The site names Tormod Liseth and tormod@sifterstudios.no (`src/lib/config.ts`). Ask the lawyer whether a postal address and organisation number must be shown too, and check that the address receives mail.
- [ ] Read the front page as the person it speaks for. "Who runs this" in `src/pages/LandingPage.tsx` is a neutral stand-in until the owner writes their own words.
- [ ] VAT. Selling digital services to consumers can require registration at home and in the EU. Ask an accountant. Prices are sent to Stripe as tax-inclusive; set `STRIPE_TAX=true` once Stripe Tax is set up.

## 2. Google Cloud

- [ ] Enable only the Maps JavaScript API, with a billing address in the EEA. The site shows Street View beside an OpenStreetMap map, which the standard terms outside the EEA don't allow.
- [ ] Create a browser key. Restrict it to the site's address and to the Maps JavaScript API. It is visible in the page, so these limits are what protect it.
- [ ] Set a daily quota for Street View panoramas and a budget alert.
- [ ] Travel one route of 100+ stops, then check the billing report the next day. Google says each panorama *created* is billed, and the site creates one per visit. If moving it is billed too, revisit the prices.

## 3. Mapillary

- [ ] Write to support@mapillary.com, describe the product and ask them to confirm that showing photos in a paid service is fine. Their [terms](https://www.mapillary.com/terms) allow commercial use for listed purposes and rule out mere redistribution. Leave `VITE_MAPILLARY_TOKEN` empty until they confirm the use. The site then works with Google only and omits Mapillary from the landing, terms and privacy pages.
- [ ] Register an application and use its client token. It is visible in the page. Never use the client secret.
- [ ] Try three real routes, at least one on trails. Check that photos appear, are the right way up and face along the route. This has only been tested with made-up photos.

## 4. Supabase

- [ ] Back up, then `npx supabase link` and `npx supabase db push`. **This drops the July 2025 prototype tables.** Check `npx supabase migration list --linked` against the hosted schema before pushing. If the three older changes are already present but absent from migration history, mark only those confirmed versions as applied with `npx supabase migration repair --status applied 20250717131153 20250717181306 20250717182026`.
- [ ] Set the function secrets `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `SITE_URL`, then `npx supabase functions deploy`. Delete the old `stripe-checkout` function.
- [ ] Auth: require email confirmation, minimum password length 8, set the site URL and allow `<site>/**` as redirect.
- [ ] Auth: connect an email provider. Supabase's built-in sender is for testing and allows only a few emails an hour.
- [ ] Use a paid plan. Free projects are paused when idle.

## 5. Stripe

- [ ] Webhook to `<supabase url>/functions/v1/stripe-webhook` with `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded`.
- [ ] Turn on email receipts, and set the business name and support address.
- [ ] In test mode: buy with card 4242 4242 4242 4242, refund it, and check the credits both times. Then switch to live keys and repeat with a real card.

## 6. Hosting

- [ ] Create the Vercel project, set the variables in `.env.example`, and connect the domain. Production builds stop if a required variable is missing. Then paste the address into a link preview tool: the picture's full address comes from Vercel's `VERCEL_PROJECT_PRODUCTION_URL`.
- [ ] Set up an uptime check on the site and an alert for failed Stripe webhooks.

## Running it

- **Refund:** refund the full payment in Stripe. Free credits are used first, then paid credits from the oldest top-up with credits left. A full refund takes back only the credits left in that top-up. Partial refunds don't change credits.
- **Failed or canceled refund, or chargeback:** reconcile Stripe with the order and credit ledger. These events do not change credits automatically. Any correction must keep the order, credit balance and ledger consistent.
- **Paid after deleting the account:** the order is saved with no user. Find undelivered payments with `select * from orders where user_id is null and status = 'paid' and credited_at is null` and refund them.
- **Map tiles:** OpenStreetMap's own servers make no uptime promise. Set `VITE_TILE_URL` to a paid provider as traffic grows, and update the privacy page.
