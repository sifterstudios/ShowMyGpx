import type { ReactNode } from 'react';
import { MAPILLARY_TOKEN, OPERATOR, SITE_NAME, SUPPORT_EMAIL } from '../lib/config';

const UPDATED = '23 December 2026';
const contact = <a href={`mailto:${SUPPORT_EMAIL}`} className="underline">{SUPPORT_EMAIL}</a>;

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl space-y-8">
      <header>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">Last updated {UPDATED}</p>
      </header>
      {children}
    </article>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-semibold">{title}</h2>
      <div className="space-y-2 text-muted-foreground">{children}</div>
    </section>
  );
}

export function TermsPage() {
  return (
    <Page title="Terms">
      <Part title="Who you deal with">
        <p>{SITE_NAME} is run by {OPERATOR}. Contact us at {contact}.</p>
      </Part>
      <Part title="What you buy">
        <p>One credit opens one kilometre of one route, for as long as you keep that route in your account. The last kilometre includes any metres left over. Credits don't expire. If you delete a route, opening it again costs new credits.</p>
        <p>Prices are shown before you pay, and payment is a single charge handled by Stripe. Nothing renews.</p>
        <p>Images come from Google Street View{MAPILLARY_TOKEN && ' and Mapillary'}. Coverage varies by road and trail. We look for images before asking for a credit, and a place without any costs nothing. An open kilometre can still have gaps. You choose whether to spend each credit yourself or to spend one at each new kilometre as you move along.</p>
      </Part>
      <Part title="Refunds">
        <p>We refund unused top-ups requested within 14 days of purchase. Write to {contact}.</p>
        <p>If you have already used credits or something we sold you doesn't work, tell us what happened. This refund policy leaves your rights under consumer law in place.</p>
      </Part>
      <Part title="Google Maps">
        <p>
          {SITE_NAME} includes Google Maps features and content. Using them is subject to the current{' '}
          <a className="underline" href="https://maps.google.com/help/terms_maps/">Google Maps/Google Earth Additional Terms of Service</a> and the{' '}
          <a className="underline" href="https://policies.google.com/privacy">Google Privacy Policy</a>. You may not copy, download or scrape Street View imagery from this site.
        </p>
      </Part>
      {MAPILLARY_TOKEN && <Part title="Mapillary">
        <p>
          Some photos are shared by the public through <a className="underline" href="https://www.mapillary.com">Mapillary</a> under the{' '}
          <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0 licence</a>. Each photo names its contributor. Your credits pay for opening stretches. These photos are free to view on Mapillary.
        </p>
      </Part>}
      <Part title="Using it safely">
        <p>Images can be years old. Roads, signs and closures change, so follow the organiser's instructions and what you see on the day.</p>
      </Part>
      <Part title="Ending your account">
        <p>You can delete your account at any time from the account page. We may close accounts that abuse the service, and refund unused credits when we do, unless the abuse was fraud.</p>
      </Part>
    </Page>
  );
}

export function PrivacyPage() {
  return (
    <Page title="Privacy">
      <Part title="Who is responsible">
        <p>{OPERATOR} is responsible for your data. Contact us at {contact}.</p>
      </Part>
      <Part title="What we store, and why">
        <p>To provide the service you ask for: your email address, a scrambled version of your password, your routes (name, path, length and the kilometres you opened) and your credits.</p>
        <p>A route can reveal where you live or train. Other customers cannot open it. We don't store the original GPX file, or its times, heart rate or other sensor data.</p>
        <p>To meet bookkeeping law: your purchases. We never see your card number.</p>
      </Part>
      <Part title="Who else receives data">
        <p>Supabase stores our database and handles sign-in. Our email provider delivers account messages. Vercel hosts the site. Stripe handles payments.</p>
        <p>When you visit a stop, Google receives your IP address and the stop's coordinates to check for imagery, even before you spend a credit. See the <a className="underline" href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
        {MAPILLARY_TOKEN && <p>If Google has no image, Mapillary (run by Meta) receives your IP address and the area around the stop to check for a photo. See the <a className="underline" href="https://www.mapillary.com/privacy">Mapillary Privacy Policy</a>.</p>}
        <p>The map provider, OpenStreetMap unless the map says otherwise, receives your IP address and the area shown.</p>
        <p>Some of these companies process data outside the EEA, under the safeguards in their agreements.</p>
      </Part>
      <Part title="Cookies">
        <p>We keep you signed in with storage in your browser. We use no advertising or analytics cookies. Google and Stripe may set their own when you open a route or pay.</p>
      </Part>
      <Part title="How long">
        <p>Routes stay until you delete them. Deleting your account removes your login, routes and credits from the active database. Purchase records are kept without a link to your account here for as long as bookkeeping law requires. Deleted data may remain in backups until those backups expire. Stripe keeps its own payment records.</p>
      </Part>
      <Part title="Your rights">
        <p>You can ask for a copy of your data, or to have it corrected, deleted or restricted. Write to {contact}. You can also complain to your data protection authority, in Norway <a className="underline" href="https://www.datatilsynet.no">Datatilsynet</a>.</p>
      </Part>
    </Page>
  );
}
