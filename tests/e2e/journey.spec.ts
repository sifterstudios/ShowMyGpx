import { expect, test } from '@playwright/test';
import { gpxFile, local, mailedLink, mockMaps, newEmail, PASSWORD, signedIn, signIn, upload } from '../support/browser.ts';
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('S1 a visitor signs up, confirms and lands on their routes', async ({ page }) => {
  const email = newEmail();
  await page.goto('/');
  await noSidewaysScroll(page);
  await page.getByRole('link', { name: 'Try your first route' }).click();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();

  await signIn(page, email);
  await expect(page.getByRole('alert')).toContainText('Confirm your email address first');
  await page.goto(await mailedLink(email, /confirm/i));
  await expect(page.getByText('1 route credit left')).toBeVisible();
});

test('S1 a forgotten password can be replaced', async ({ page }) => {
  const { email } = await signedIn(page);
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Try your first route' })).toBeVisible();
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

test('S2 S3 preview, gap in coverage, end of preview, unlock, whole route', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  await expect(page.getByRole('heading', { name: 'Fjord half marathon' })).toBeVisible();
  await expect(page.getByText('Simulated Street View at 60.0000')).toBeVisible();
  await expect(page.getByTestId('panorama')).toHaveAttribute('data-click-to-go', 'false');
  await noSidewaysScroll(page);

  const next = page.getByRole('button', { name: 'Next stop' });
  for (let i = 0; i < 4; i++) await next.click();
  await expect(page.getByText('No Street View here')).toBeVisible();
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: "That's the end of the preview" })).toBeVisible();

  await page.getByRole('button', { name: 'Unlock for 1 credit' }).click();
  await expect(page.getByRole('region', { name: 'Unlock this route' })).toHaveCount(0);
  await page.getByRole('slider').focus();
  await page.keyboard.press('End');
  await expect(page.getByText('Simulated Street View at 60.0200')).toBeVisible();
  await expect(next).toBeDisabled();
  // Google bills per panorama object: one, however far we travel.
  expect(await page.evaluate(() => (window as unknown as { made: number }).made)).toBe(1);

  // The same file opens the unlocked route instead of charging again.
  const url = page.url();
  await page.getByRole('link', { name: 'All routes' }).click();
  await expect(page.getByText('0 route credits left')).toBeVisible();
  await upload(page);
  await expect(page).toHaveURL(url);
});

test('S2 play moves along the route and pause holds it', async ({ page }) => {
  await signedIn(page);
  await upload(page);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.getByText('50 m of')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});

test('S2 Street View failing to load can be retried in place', async ({ page }) => {
  await signedIn(page);
  await page.route('https://maps.googleapis.com/**', (r) => r.abort());
  await upload(page);
  await expect(page.getByText("Street View didn't load")).toBeVisible();
  await page.unroute('https://maps.googleapis.com/**');
  await mockMaps(page);
  await page.getByRole('button', { name: 'Try again' }).click();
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
  const session = paidSession(id, 'five', 1499);
  let asked: unknown;
  await page.route('**/functions/v1/create-checkout', (r) => {
    asked = r.request().postDataJSON();
    return r.fulfill({ json: { url: `/success?session_id=${session.id}` } });
  });
  await page.goto('/pricing');
  await noSidewaysScroll(page);
  await page.getByRole('button', { name: 'Buy five routes' }).click();
  await expect(page.getByText('Confirming your payment')).toBeVisible();
  expect(asked).toEqual({ pack: 'five' });
  await sendEvent(local.API_URL, 'checkout.session.completed', session);
  await expect(page.getByText('5 route credits were added to your account for $14.99')).toBeVisible();
  await page.goto('/account');
  await expect(page.getByText('6 route credits left')).toBeVisible();
});

test('S4 changing Checkout sessions clears old results and reports a refund', async ({ page }) => {
  const { id } = await signedIn(page);
  const first = paidSession(id, 'five', 1499);
  const second = paidSession(id, 'single', 499);
  await sendEvent(local.API_URL, 'checkout.session.completed', first);
  await page.goto(`/success?session_id=${first.id}`);
  await expect(page.getByText('5 route credits were added', { exact: false })).toBeVisible();

  await page.evaluate((url) => {
    history.pushState(null, '', url);
    dispatchEvent(new PopStateEvent('popstate'));
  }, `/success?session_id=${second.id}`);
  await expect(page.getByText('Confirming your payment')).toBeVisible();
  await expect(page.getByText('5 route credits were added', { exact: false })).toHaveCount(0);

  await sendEvent(local.API_URL, 'charge.refunded', refundedCharge(second));
  await sendEvent(local.API_URL, 'checkout.session.completed', second);
  await expect(page.getByRole('heading', { name: 'This payment was refunded' })).toBeVisible();
});

test('S4 a checkout that cannot start says so', async ({ page }) => {
  await signedIn(page);
  await page.route('**/functions/v1/create-checkout', (r) => r.fulfill({ status: 500, json: { error: 'server_error' } }));
  await page.goto('/pricing');
  await page.getByRole('button', { name: 'Buy one route' }).click();
  await expect(page.getByRole('alert')).toContainText("You haven't been charged");
  await expect(page.getByRole('button', { name: 'Buy one route' })).toBeEnabled();
});

test('S5 deleting the account signs out for good', async ({ page }) => {
  const { email } = await signedIn(page);
  await page.goto('/account');
  await page.route('**/auth/v1/logout?**', (route) => route.abort());
  page.once('dialog', (d) => { expect(d.message()).toContain('lose 1 unused credit'); void d.accept(); });
  await page.getByRole('button', { name: 'Delete account' }).click();
  await expect(page.getByRole('link', { name: 'Try your first route' })).toBeVisible();
  await signIn(page, email);
  await expect(page.getByRole('alert')).toContainText("don't match");
});

test('S5 terms, privacy and private links', async ({ page }) => {
  await page.goto('/terms');
  await expect(page.getByText('Example Operator')).toBeVisible();
  await page.goto('/privacy');
  await expect(page.getByRole('heading', { name: 'Your rights' })).toBeVisible();
  await page.goto('/routes/00000000-0000-0000-0000-000000000000');
  await expect(page).toHaveURL(/sign-in\?next=%2Froutes/);
  await signedIn(page);
  await page.goto('/routes/nonsense');
  await expect(page.getByRole('heading', { name: 'Nothing here' })).toBeVisible();
});
