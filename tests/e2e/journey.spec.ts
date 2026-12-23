import { expect, test } from '@playwright/test';
import { admin, gpxFile, jumpToEnd, local, mailedLink, mockMaps, newEmail, openKm, PASSWORD, signedIn, signIn, upload } from '../support/browser.ts';
import { paidSession, refundedCharge, sendEvent } from '../support/stripe.ts';

// Story ids refer to docs/stories.md.
test.beforeEach(async ({ page }) => {
  await mockMaps(page);
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(e.message));
  (page as unknown as { problems: string[] }).problems = problems;
});
test.afterEach(({ page }) => expect((page as unknown as { problems: string[] }).problems).toEqual([]));

const noSidewaysScroll = async (page: import('@playwright/test').Page) =>
  // A phone widens innerWidth to fit content that is too wide, so compare with the real screen.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);

test('S1 a visitor travels the example road and sees what kilometres cost', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'See the road before race day' })).toBeVisible();
  await expect(page.getByText('Kilometre 1 of 14')).toBeVisible();
  await page.getByRole('button', { name: 'Next kilometre' }).click();
  await expect(page.getByText('Kilometre 2 of 14')).toBeVisible();
  await page.getByRole('button', { name: 'Go to kilometre 14' }).click();
  await page.getByRole('button', { name: 'Back to km 1' }).click();
  await expect(page.getByText('Kilometre 1 of 14')).toBeVisible();
  await expect(page.getByRole('link', { name: 'KartaView Contributors' })).toBeVisible();

  await expect(page.getByText('2 credits', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Kilometre 1', exact: true }).click();
  await expect(page.getByText('3 credits', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'All of it' }).click();
  await expect(page.getByText('21 credits', { exact: false })).toBeVisible();
  // The example never loads Google, so it is never billed.
  expect(await page.evaluate(() => 'google' in window)).toBe(false);
});

test('S1–S3 narrow layouts keep navigation, imagery credits and the keyboard position usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'See the road before race day' })).toBeVisible();
  await noSidewaysScroll(page);
  const kilometre = page.getByRole('button', { name: 'Go to kilometre 1', exact: true });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 780 });
    expect((await kilometre.boundingBox())?.width).toBeGreaterThanOrEqual(24);
  }
  await page.setViewportSize({ width: 320, height: 780 });
  await page.getByRole('button', { name: 'Next kilometre' }).click();
  await expect(page.locator('.paint p')).toHaveCSS('animation-name', 'none');

  await signedIn(page);
  await noSidewaysScroll(page);
  await upload(page);
  await expect(page.getByRole('heading', { name: 'Fjord half marathon' })).toBeVisible();
  await noSidewaysScroll(page);
  const attribution = page.getByRole('link', { name: 'OpenStreetMap' });
  await attribution.scrollIntoViewIfNeeded();
  expect(await attribution.evaluate((link) => {
    const { x, y, width, height } = link.getBoundingClientRect();
    return link.contains(document.elementFromPoint(x + width / 2, y + height / 2));
  })).toBe(true);

  const open = page.getByRole('button', { name: 'Open for 1 credit' });
  await open.focus();
  await page.keyboard.press('Enter');
  const slider = page.getByRole('slider', { name: 'Position on the route' });
  await expect(page.getByRole('button', { name: 'Next stop' })).toBeFocused();
  await expect(page.getByText('Simulated Street View at 60.0000')).toBeVisible();
  // The arrow keys still take a whole step of 50 m, which is two stops.
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuenow', '2');

  await page.setViewportSize({ width: 1280, height: 600 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeInViewport({ ratio: 1 });
});

test('S1 a visitor signs up, confirms and lands on their routes', async ({ page }) => {
  const email = newEmail();
  await page.goto('/');
  await noSidewaysScroll(page);
  await page.getByRole('link', { name: 'Try it free' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

  await signIn(page, email);
  await expect(page.getByRole('alert')).toContainText('Confirm your email address first');
  await page.goto(await mailedLink(email, /confirm/i));
  await expect(page.getByText('50 credits left')).toBeVisible();
});

test('S1 a forgotten password can be replaced', async ({ page }) => {
  const { email } = await signedIn(page);
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Try it free' })).toBeVisible();
  await signIn(page, email, 'wrong password');
  await expect(page.getByRole('alert')).toContainText("don't match");
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
  await page.goto(await mailedLink(email, /reset/i));
  await page.getByLabel('New password').fill('another good one');
  await page.getByRole('button', { name: 'Save password' }).click();
  await expect(page.getByRole('heading', { name: 'Your routes' })).toBeVisible();
});

test('S2 S3 pays per kilometre looked at, with photos and gaps', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  await expect(page.getByRole('heading', { name: 'Fjord half marathon' })).toBeVisible();
  await expect(page.getByText('0 of 2 km opened. 50 credits left.')).toBeVisible();
  await noSidewaysScroll(page);
  // Nothing is shown, billed by Google or charged until the person says so.
  await expect(page.getByRole('heading', { name: 'Look around from 0 m to 1.0 km' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { made: number }).made)).toBe(0);
  await openKm(page);
  await expect(page.getByText('Simulated Street View at 60.0000')).toBeVisible();
  await expect(page.getByTestId('panorama')).toHaveAttribute('data-click-to-go', 'false');
  await expect(page.getByText('1 of 2 km opened. 49 credits left.')).toBeVisible();

  // Google has nothing at 200 m, but a Mapillary user does, and gets the credit.
  const next = page.getByRole('button', { name: 'Next stop' });
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.getByRole('img', { name: 'shared by trail_walker' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Mapillary' })).toHaveAttribute('href', /pKey=123/);
  await expect(page.getByRole('link', { name: 'CC BY-SA' })).toBeVisible();
  for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('No images here')).toBeVisible();

  // The end costs one more credit; nothing in between does.
  await jumpToEnd(page);
  await noSidewaysScroll(page);
  await expect(page.getByRole('heading', { name: 'Look around from 1.0 km to 2.3 km' })).toBeVisible();
  await expect(page.getByText('49 credits left')).toBeVisible();
  await openKm(page);
  await expect(page.getByText('Simulated Street View at 60.0200')).toBeVisible();
  await expect(page.getByText('2 of 2 km opened. 48 credits left.')).toBeVisible();
  await expect(next).toBeDisabled();
  // Google bills per panorama object: one, however far we travel.
  expect(await page.evaluate(() => (window as unknown as { made: number }).made)).toBe(1);

  // The same file opens the same route with everything still open.
  const url = page.url();
  await page.getByRole('link', { name: 'All routes' }).click();
  await expect(page.getByText('2 of 2 km opened')).toBeVisible();
  await upload(page);
  await expect(page).toHaveURL(url);
  await expect(page.getByText('Simulated Street View at 60.0000')).toBeVisible();
});

test('S3 places without images never ask for a credit', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  await expect(page.getByRole('button', { name: 'Open for 1 credit' })).toBeVisible();
  for (let i = 0; i < 14; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('No images here')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open for 1 credit' })).toHaveCount(0);
  await expect(page.getByText('50 credits left')).toBeVisible();
});

test('S3 opening along the way needs agreement and never applies to jumps', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  await page.getByRole('checkbox', { name: /Use 1 credit for each new km/ }).check();
  await openKm(page);
  await expect(page.getByText('49 credits left')).toBeVisible();
  await jumpToEnd(page);
  await expect(page.getByRole('button', { name: 'Open for 1 credit' })).toBeVisible();
  await expect(page.getByText('49 credits left')).toBeVisible();
  await page.getByRole('button', { name: 'Previous stop' }).click();
  await expect(page.getByText('2 of 2 km opened. 48 credits left.')).toBeVisible();
  await page.getByRole('button', { name: 'Ask me each time' }).click();
  await expect(page.getByRole('button', { name: 'Ask me each time' })).toHaveCount(0);
});

test('S3 a Mapillary photo has to load before a credit can be spent', async ({ page }) => {
  await signedIn(page);
  const fail = (route: import('@playwright/test').Route) => route.fulfill({ status: 404, body: 'Photo removed' });
  await page.route('https://photos.test/**', fail);
  await upload(page);
  const next = page.getByRole('button', { name: 'Next stop' });
  for (let i = 0; i < 3; i++) await next.click();
  await page.getByRole('checkbox', { name: /Use 1 credit for each new km/ }).check();
  await next.click();
  await expect(page.getByText("The image didn't load")).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open for 1 credit' })).toHaveCount(0);
  await expect(page.getByText('50 credits left')).toBeVisible();

  await page.unroute('https://photos.test/**', fail);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('button', { name: 'Open for 1 credit' })).toBeEnabled();
  await expect(page.getByText('50 credits left')).toBeVisible();
  await openKm(page);
  await expect(page.getByRole('img', { name: 'shared by trail_walker' })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { made: number }).made)).toBe(0);
});

test('S3 consent applies to a new step and hiding the tab cancels a pending spend', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  const next = page.getByRole('button', { name: 'Next stop' });
  const open = page.getByRole('button', { name: 'Open for 1 credit' });
  await expect(open).toBeEnabled();
  await next.click();
  await page.getByRole('checkbox', { name: /Use 1 credit for each new km/ }).check();
  await expect(open).toBeEnabled();
  await expect(page.getByText('50 credits left')).toBeVisible();
  await openKm(page);
  await expect(page.getByText('49 credits left')).toBeVisible();

  await page.getByRole('combobox', { name: 'Step', exact: true }).selectOption('500');
  await page.evaluate(() => {
    (window as unknown as { holdLookupFrom: number }).holdLookupFrom = 60.008;
  });
  await next.click();
  await next.click();
  await expect.poll(() => page.evaluate(() => typeof (window as unknown as { releaseLookup?: unknown }).releaseLookup))
    .toBe('function');
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
    const control = window as unknown as { releaseLookup: () => void; holdLookupFrom?: number };
    delete control.holdLookupFrom;
    control.releaseLookup();
  });
  await expect(page.getByRole('heading', { name: 'Look around from 1.0 km to 2.3 km' })).toBeVisible();
  await expect(open).toBeEnabled();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.getByText('1 of 2 km opened. 49 credits left.')).toBeVisible();
});

test('S3 a distance just below two kilometres costs one credit', async ({ page }) => {
  await signedIn(page);
  const file = {
    ...gpxFile(),
    // 1999.7 m: rounding the stored distance up would invent a second stretch.
    buffer: Buffer.from('<gpx><rte><rtept lat="0" lon="0"/><rtept lat="0.017984" lon="0"/></rte></gpx>'),
  };
  await upload(page, file);
  await expect(page.getByText('0 of 1 km opened. 50 credits left.')).toBeVisible();
  await openKm(page);
  await jumpToEnd(page);
  await expect(page.getByText('1 of 1 km opened. 49 credits left.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open for 1 credit' })).toHaveCount(0);
});

test('S3 running out of credits leads to a top-up', async ({ page }) => {
  const { id } = await signedIn(page);
  await admin.from('profiles').update({ credits: 0, welcome_credits_left: 0 }).eq('id', id);
  await upload(page);
  await expect(page.getByText('You have no credits left.')).toBeVisible();
  await page.getByRole('link', { name: 'Top up credits' }).click();
  await expect(page.getByRole('heading', { name: 'Pay for the kilometres you look at' })).toBeVisible();
});

test('S2 play waits for the kilometre, moves along and pauses', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  await page.getByRole('button', { name: 'Play' }).click();
  await openKm(page);
  await expect(page.getByText('50 m of')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('S2 images failing to load can be retried in place without paying', async ({ page }) => {
  await signedIn(page);
  await page.route('https://maps.googleapis.com/**', (r) => r.abort());
  await upload(page);
  await expect(page.getByText("The image didn't load")).toBeVisible();
  await expect(page.getByText('50 credits left')).toBeVisible();
  await page.unroute('https://maps.googleapis.com/**');
  await mockMaps(page);
  await page.getByRole('button', { name: 'Try again' }).click();
  await openKm(page);
  await expect(page.getByText('Simulated Street View at')).toBeVisible();
});

test('S2 a bad file is explained and another can be chosen', async ({ page }) => {
  await signedIn(page);
  await upload(page, { ...gpxFile(), buffer: Buffer.from('nope') });
  await expect(page.getByRole('alert')).toContainText("isn't a valid GPX file");
  await upload(page);
  await expect(page.getByRole('heading', { name: 'Fjord half marathon' })).toBeVisible();
});

test('S4 buying credits: slow confirmation, then credits', async ({ page }) => {
  const { id } = await signedIn(page);
  const session = paidSession(id, 'small', 500);
  let asked: unknown;
  await page.route('**/functions/v1/create-checkout', (r) => {
    asked = r.request().postDataJSON();
    return r.fulfill({ json: { url: `/success?session_id=${session.id}` } });
  });
  await page.goto('/pricing');
  await noSidewaysScroll(page);
  await page.getByRole('button', { name: 'Buy 50 credits' }).click();
  await expect(page.getByText('Confirming your payment')).toBeVisible();
  expect(asked).toEqual({ pack: 'small' });
  await sendEvent(local.API_URL, 'checkout.session.completed', session);
  await expect(page.getByText('50 credits added to your account for $5.00')).toBeVisible();
  await page.goto('/account');
  await expect(page.getByText('100 credits left')).toBeVisible();
});

test('S4 changing Checkout sessions clears old results and reports a refund', async ({ page }) => {
  const { id } = await signedIn(page);
  const first = paidSession(id, 'small', 500);
  const second = paidSession(id, 'medium', 1000);
  await sendEvent(local.API_URL, 'checkout.session.completed', first);
  await page.goto(`/success?session_id=${first.id}`);
  await expect(page.getByText('50 credits added', { exact: false })).toBeVisible();

  await page.evaluate((url) => {
    history.pushState(null, '', url);
    dispatchEvent(new PopStateEvent('popstate'));
  }, `/success?session_id=${second.id}`);
  await expect(page.getByText('Confirming your payment')).toBeVisible();
  await expect(page.getByText('50 credits added', { exact: false })).toHaveCount(0);

  await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(second));
  await sendEvent(local.API_URL, 'checkout.session.completed', second);
  await expect(page.getByRole('heading', { name: 'This payment was refunded' })).toBeVisible();
});

test('S4 a checkout that cannot start says so', async ({ page }) => {
  await signedIn(page);
  await page.route('**/functions/v1/create-checkout', (r) => r.fulfill({ status: 500, json: { error: 'server_error' } }));
  await page.goto('/pricing');
  await page.getByRole('button', { name: 'Buy 50 credits' }).click();
  await expect(page.getByRole('alert')).toContainText("You haven't been charged");
  await expect(page.getByRole('button', { name: 'Buy 50 credits' })).toBeEnabled();
});

test('S5 deleting the account signs out for good', async ({ page }) => {
  const { email } = await signedIn(page);
  await page.goto('/account');
  await page.route('**/auth/v1/logout?**', (route) => route.abort());
  page.once('dialog', (d) => { expect(d.message()).toContain('lose 50 credits'); void d.accept(); });
  await page.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByRole('link', { name: 'Try it free' })).toBeVisible();
  await signIn(page, email);
  await expect(page.getByRole('alert')).toContainText("don't match");
});

test('S5 terms, privacy and private links', async ({ page }) => {
  await page.goto('/terms');
  await expect(page.getByText('is run by Tormod Liseth')).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'Your rights' })).toBeVisible();
  await page.goto('/routes/00000000-0000-0000-0000-000000000000');
  await expect(page).toHaveURL(/sign-in\?next=%2Froutes/);
  await signedIn(page);
  await page.goto('/routes/nonsense');
  await expect(page.getByRole('heading', { name: 'Nothing here' })).toBeVisible();
});
