# Launch checklist

The code is ready for these steps. Each needs an account owner. Do them in order.

## 1. Decide

- [ ] Prices in `supabase/functions/_shared/packs.ts`: $4.99, $14.99 and $34.99 are proposals.
- [ ] Read the terms and privacy pages (`src/pages/LegalPages.tsx`). They are drafts and haven't been checked by a lawyer.
- [ ] VAT. Selling digital services to consumers can require registration at home and in the EU. Ask an accountant. Prices are sent to Stripe as tax-inclusive; set `STRIPE_TAX=true` once Stripe Tax is set up.

## 2. Google Cloud

- [ ] Enable only the Maps JavaScript API, with a billing address in the EEA. The site shows Street View beside an OpenStreetMap map, which the standard terms outside the EEA don't allow.
- [ ] Create a browser key. Restrict it to the site's address and to the Maps JavaScript API. It is visible in the page, so these limits are what protect it.
- [ ] Set a daily quota for Street View panoramas and a budget alert.
- [ ] Travel one route of 100+ stops, then check the billing report the next day. Google says each panorama *created* is billed, and the site creates one per visit. If moving it is billed too, revisit the prices.

## 3. Supabase

- [ ] Back up, then `npx supabase link` and `npx supabase db push`. **This drops the July 2025 prototype tables.** The project may never have recorded the older migrations; if `db push` tries to run them again, mark them as applied with `npx supabase migration repair --status applied 20250717131153 20250717181306 20250717182026`.
- [ ] Set the function secrets `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `SITE_URL`, then `npx supabase functions deploy`. Delete the old `stripe-checkout` function.
- [ ] Auth: require email confirmation, minimum password length 8, set the site URL and allow `<site>/**` as redirect.
- [ ] Auth: connect an email provider. Supabase's built-in sender is for testing and allows only a few emails an hour.
- [ ] Use a paid plan. Free projects are paused when idle.

## 4. Stripe

- [ ] Webhook to `<supabase url>/functions/v1/stripe-webhook` with `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded`.
- [ ] Turn on email receipts, and set the business name and support address.
- [ ] In test mode: buy with card 4242 4242 4242 4242, refund it, and check the credits both times. Then switch to live keys and repeat with a real card.

## 5. Hosting

- [ ] Create the Vercel project, set the variables in `.env.example`, and connect the domain. Production builds stop if a required variable is missing.
- [ ] Set up an uptime check on the site and an alert for failed Stripe webhooks.

## Running it

- **Refund:** refund the full payment in Stripe. Unused credits from the pack are taken back automatically. Partial refunds don't change credits.
- **Chargeback:** not automatic. Adjust credits by hand.
- **Paid after deleting the account:** the order is saved with no user. Find these with `select * from orders where user_id is null and status = 'paid'` and refund any whose credits were never delivered. Orders of deleted customers appear here too.
- **Map tiles:** OpenStreetMap's own servers make no uptime promise. Set `VITE_TILE_URL` to a paid provider as traffic grows, and update the privacy page.
