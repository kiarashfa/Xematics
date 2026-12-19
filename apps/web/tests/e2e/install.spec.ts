// Where Xematics shows installing and updating (the shared offline suite tests the behavior itself):
// a row in the profile menu, and a strip along the top that moves the page down.
import type { Page } from '@playwright/test';
import { expect, test } from './standards/fixtures.ts';

async function offerInstall(page: Page) {
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & {
      prompt: () => Promise<void>;
    };
    event.prompt = async () => {
      (window as unknown as { prompted: boolean }).prompted = true;
    };
    window.dispatchEvent(event);
  });
}

test('installing is a row in the profile menu, set like its other items', async ({ page }) => {
  await page.goto('./');
  await offerInstall(page);
  await page.locator('[data-profile-trigger]').click();
  const row = page.locator('.menu [data-install]');
  await expect(row).toBeVisible();
  const size = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e) => {
        const s = getComputedStyle(e);
        return `${s.fontFamily} ${s.fontSize}`;
      });
  expect(await size('.menu .pwa-install')).toBe(await size('.menu nav a'));
  await row.click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { prompted?: boolean }).prompted))
    .toBe(true);
  await expect(row).toBeHidden();
});

test('the update strip pushes the page down instead of covering the header', async ({ page }) => {
  await page.goto('./');
  const before = await page.locator('header.masthead').boundingBox();
  await page.evaluate(() => {
    const note = document.createElement('div');
    note.className = 'pwa-update';
    note.setAttribute('data-update', '');
    note.innerHTML =
      '<span class="pwa-update-text">A new version is ready.</span>' +
      '<button type="button" class="pwa-button pwa-primary" data-update-reload>Update now</button>' +
      '<button type="button" class="pwa-button" data-update-later>Later</button>';
    document.body.append(note);
  });
  const top = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((e) => e.getBoundingClientRect().top);
  // (the strip fades in: wait for it to settle)
  await expect.poll(() => top('[data-update]')).toBe(0);
  const height = await page
    .locator('[data-update]')
    .evaluate((e) => e.getBoundingClientRect().height);
  const after = { y: await top('header.masthead') };
  expect(after.y).toBeGreaterThanOrEqual(height - 1);
  expect(after!.y).toBeGreaterThan(before!.y);
});
