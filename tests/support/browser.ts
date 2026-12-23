import { createClient } from '@supabase/supabase-js';
import { expect, type Page } from '@playwright/test';
import { localSupabase, MAIL_URL } from './local.ts';

export const local = localSupabase();
export const admin = createClient(local.API_URL, local.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
export const PASSWORD = 'correct horse';
export const newEmail = () => `${crypto.randomUUID()}@example.com`;

/** Runs in the page instead of Google's script. Counts what Google would bill for. */
function fakeGoogle() {
  const w = window as unknown as { made: number; moves: string[]; google: { maps: Record<string, unknown> } };
  w.made = 0;
  w.moves = [];
  class StreetViewPanorama {
    box: HTMLElement;
    pano = '';
    status = 'OK';
    listeners = new Set<() => void>();
    constructor(box: HTMLElement, options: { clickToGo: boolean }) {
      w.made++;
      this.box = box;
      this.box.dataset.clickToGo = String(options.clickToGo);
    }
    getPano() { return this.pano; }
    getStatus() { return this.status; }
    setVisible(visible: boolean) { this.box.style.visibility = visible ? 'visible' : 'hidden'; }
    addListener(_event: string, listener: () => void) {
      this.listeners.add(listener);
      return { remove: () => this.listeners.delete(listener) };
    }
    setPano(pano: string) {
      // Google reports the result of setPano through an asynchronous status event.
      setTimeout(() => {
        this.pano = pano;
        w.moves.push(pano);
        this.box.style.cssText += ';display:grid;place-items:center;background:linear-gradient(#7aa7d9 55%,#55606b 55%);color:#fff';
        this.box.textContent = `Simulated Street View at ${pano}`;
        for (const listener of this.listeners) listener();
      }, 20);
    }
    setPov({ heading }: { heading: number }) { this.box.dataset.heading = String(heading); }
  }
  class StreetViewService {
    async getPanorama(
      { location }: { location: { lat: number; lng: number } },
      callback: (data: { location: { pano: string } } | null, status: string) => void,
    ) {
      // A stretch without imagery, about 180 to 240 m from the start.
      if (location.lat > 60.0016 && location.lat < 60.0021) {
        callback(null, 'ZERO_RESULTS');
        return;
      }
      const data = { location: { pano: `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` } };
      callback(data, 'OK');
      return { data };
    }
  }
  w.google.maps.event = { trigger: () => {} };
  w.google.maps.importLibrary = async () => ({
    StreetViewPanorama, StreetViewService, StreetViewPreference: { NEAREST: 'nearest' },
    StreetViewSource: { OUTDOOR: 'outdoor' }, StreetViewStatus: { OK: 'OK', ZERO_RESULTS: 'ZERO_RESULTS' },
  });
  (w.google.maps.__ib__ as () => void)();
}

const TILE = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#e8ede4" stroke="#cfd8c8"/></svg>';

/** Keeps tests off Google's and OpenStreetMap's servers. */
export async function mockMaps(page: Page) {
  await page.route('https://maps.googleapis.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: `(${fakeGoogle})()` }));
  await page.route('https://tile.openstreetmap.org/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: TILE }));
}

export async function signedIn(page: Page) {
  const email = newEmail();
  const { data } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true });
  await signIn(page, email);
  await expect(page.getByRole('heading', { name: 'Your routes' })).toBeVisible();
  return { id: data.user!.id, email };
}

export async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}

/** The link in the newest email to this address. */
export async function mailedLink(email: string, subject: RegExp): Promise<string> {
  let link = '';
  await expect(async () => {
    const found = await (await fetch(`${MAIL_URL}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`)).json();
    const mail = found.messages.find((m: { Subject: string }) => subject.test(m.Subject));
    const { HTML } = await (await fetch(`${MAIL_URL}/api/v1/message/${mail.ID}`)).json();
    link = HTML.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&');
  }).toPass({ timeout: 10_000 });
  return link;
}

/** 2.2 km due north. */
export const gpxFile = (name = 'Fjord half marathon') => ({
  name: 'race.gpx',
  mimeType: 'application/gpx+xml',
  buffer: Buffer.from(
    `<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${name}</name><trkseg><trkpt lat="60" lon="10"/><trkpt lat="60.01" lon="10.004"/><trkpt lat="60.02" lon="10"/></trkseg></trk></gpx>`,
  ),
});

export async function upload(page: Page, file = gpxFile()) {
  await page.getByLabel('GPX file').setInputFiles(file);
}
