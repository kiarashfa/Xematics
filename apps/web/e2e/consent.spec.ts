import { expect, test, type Page } from '@playwright/test';
import { GA_MEASUREMENT_ID } from '../src/config/measurement-id.ts';

test.use({ storageState: { cookies: [], origins: [] } });

const GOOGLE = /googletagmanager\.com|google-analytics\.com/;

/** Records requests to Google and answers them locally, so tests never reach the network. */
async function watchGoogle(page: Page) {
  const urls: string[] = [];
  await page.route(GOOGLE, (route) => {
    urls.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
  });
  return urls;
}

/** Local hosts never report; this flag lets one test see what a real visit would send. */
async function reportFromLocalhost(page: Page) {
  await page.addInitScript(() => localStorage.setItem('kfa-consent-debug', '1'));
}

const consentBar = (page: Page) => page.getByRole('region', { name: 'Cookie consent' });

/** The page addresses queued for Google Analytics. */
const pageLocations = (page: Page) =>
  page.evaluate(() =>
    ((window as { dataLayer?: IArguments[] }).dataLayer ?? [])
      .map((args) => Array.from(args)[2] as { page_location?: string } | undefined)
      .flatMap((fields) => (fields?.page_location ? [fields.page_location] : [])),
  );

test('first visit shows the bar and loads nothing from Google', async ({ page }) => {
  const google = await watchGoogle(page);
  await page.goto('./');
  await expect(consentBar(page)).toBeVisible();
  expect(google).toEqual([]);
});

test('rejecting hides the bar for good and loads nothing', async ({ page }) => {
  const google = await watchGoogle(page);
  await page.goto('./');
  const bar = consentBar(page);
  await bar.getByRole('button', { name: 'Reject' }).click();
  await expect(bar).toBeHidden();
  const stored = await page.evaluate(() => localStorage.getItem('kfa-consent'));
  expect(JSON.parse(stored ?? '{}')).toMatchObject({ v: 1, analytics: 'denied' });
  await page.reload();
  await expect(bar).toBeHidden();
  expect(google).toEqual([]);
});

test('accepting on localhost reports nothing without the debug flag', async ({ page }) => {
  const google = await watchGoogle(page);
  await page.goto('./');
  await consentBar(page).getByRole('button', { name: 'Accept' }).click();
  await expect(consentBar(page)).toBeHidden();
  await page.reload();
  await expect(consentBar(page)).toBeHidden();
  expect(google).toEqual([]);
});

test('accepting sends only the origin and path, never the share link', async ({ page }) => {
  const google = await watchGoogle(page);
  await reportFromLocalhost(page);
  await page.goto('./?ref=private#v1.private');
  await consentBar(page).getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => google.length).toBeGreaterThan(0);
  expect(google[0]).toContain(`googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`);
  expect(google.every((url) => !url.includes('private'))).toBe(true);
  const { origin, pathname } = new URL(page.url());
  expect(await pageLocations(page)).toEqual([origin + pathname]);

  // A returning visitor who accepted: no bar, and analytics start by themselves.
  google.length = 0;
  await page.reload();
  await expect(consentBar(page)).toBeHidden();
  await expect.poll(() => google.length).toBeGreaterThan(0);
  for (const location of await pageLocations(page)) expect(location).not.toMatch(/[?#]/);
});

test('cookie settings reopen the bar from the footer', async ({ page }) => {
  await watchGoogle(page);
  await page.goto('./');
  await consentBar(page).getByRole('button', { name: 'Reject' }).click();
  await expect(consentBar(page)).toBeHidden();
  await page.getByRole('contentinfo').getByRole('button', { name: 'Cookie settings' }).click();
  await expect(consentBar(page)).toBeVisible();
});

test('cookie settings reopen the bar from the editor Help tab', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Phones reach cookie settings from the Files menu');
  await watchGoogle(page);
  await page.goto('./tool/');
  await consentBar(page).getByRole('button', { name: 'Reject' }).click();
  await expect(consentBar(page)).toBeHidden();
  await page.getByRole('tab', { name: 'Help' }).click();
  await page.getByRole('button', { name: 'Cookie settings' }).click();
  await expect(consentBar(page)).toBeVisible();
});

test('the About page explains privacy and reopens cookie settings', async ({ page }) => {
  await watchGoogle(page);
  await page.goto('./about/#privacy');
  await consentBar(page).getByRole('button', { name: 'Reject' }).click();
  await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible();
  await expect(page.locator('#cloud-save')).toHaveText('Cloud save');
  await page.locator('main').getByRole('button', { name: 'Cookie settings' }).click();
  await expect(consentBar(page)).toBeVisible();
  await expect(consentBar(page).getByRole('link', { name: 'Privacy' })).toHaveAttribute(
    'href',
    '/Xematics/about/#privacy',
  );
});
