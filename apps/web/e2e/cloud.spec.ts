// Cloud save with Dropbox answered by a stand-in (cloud-stub.ts, shared with the other projects):
// no test reaches a real cloud. Needs a build made with GOOGLE_CLIENT_ID and DROPBOX_APP_KEY set,
// because a cloud button only shows when its id is known.
import { expect, test, type Page } from '@playwright/test';
import { dropboxReturnScript, stubCloud } from './cloud-stub.ts';

const FILE = 'xematics-save.json';
const PKCE = 'xm-dropbox-pkce';
const notice = (page: Page) => page.getByRole('status');

/** A browser with a profile, so there is a save to put in the cloud. */
async function withProfile(page: Page) {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  const dialog = page.getByRole('dialog', { name: 'Your picture' });
  await dialog.getByRole('radio', { name: 'Robot' }).click();
  await dialog.getByRole('button', { name: 'Use this picture' }).click();
  await expect(page.getByRole('heading', { name: 'Your diagrams' })).toBeVisible();
}

const stored = (page: Page, key: string) =>
  page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);

test.describe('cloud save', () => {
  test('coming back from Dropbox connects it and uploads the save', async ({ page }) => {
    const cloud = await stubCloud(page);
    await withProfile(page);
    await page.evaluate(...dropboxReturnScript({ pkceKey: PKCE }));
    await page.goto('./user/?code=code-1&state=state-1');
    await expect(notice(page)).toContainText('Saved to Dropbox');
    await expect(page).toHaveURL(/\/user\/$/);
    expect(cloud.tokenBodies[0]).toContain('code_verifier=verifier-1');
    expect(cloud.uploads).toHaveLength(1);
    expect(JSON.parse(cloud.uploads[0] ?? '{}').profile.emoji).toBeTruthy();
    expect(await stored(page, 'xm-cloud')).toMatchObject({
      provider: 'dropbox',
      refresh: 'refresh-1',
      rev: cloud.files.get(FILE)?.rev,
      account: { email: 'sam@example.com' },
    });
  });

  test('an answer that does not belong to this browser connects nothing', async ({ page }) => {
    await stubCloud(page);
    await page.goto('./user/?code=code-1&state=someone-else');
    await expect(notice(page)).toContainText('does not belong to this browser');
    expect(await stored(page, 'xm-cloud')).toBeNull();
  });

  test('a save from another device is merged in, not overwritten', async ({ page }) => {
    const cloud = await stubCloud(page);
    await withProfile(page);
    await page.evaluate(...dropboxReturnScript({ pkceKey: PKCE }));
    await page.goto('./user/?code=code-1&state=state-1');
    await expect(notice(page)).toContainText('Saved to Dropbox');
    // The laptop saved a newer profile name.
    const mine = JSON.parse(cloud.files.get(FILE)?.text ?? '{}');
    const theirs = {
      ...mine,
      profile: { ...mine.profile, name: 'From the laptop', updatedAt: '2999-01-01T00:00:00.000Z' },
    };
    cloud.put(FILE, JSON.stringify(theirs));
    // A page checks for a save from another device at most every two minutes: force the check.
    await page.evaluate(() => sessionStorage.clear());
    await page.goto('./user/');
    await expect(page.getByRole('heading', { level: 1, name: 'From the laptop' })).toBeVisible();
    expect(await stored(page, 'xm-cloud')).toMatchObject({ rev: cloud.files.get(FILE)?.rev });
  });

  test('when Dropbox needs you again the status says so', async ({ page }) => {
    const cloud = await stubCloud(page);
    await withProfile(page);
    await page.evaluate(...dropboxReturnScript({ pkceKey: PKCE }));
    await page.goto('./user/?code=code-1&state=state-1');
    await expect(notice(page)).toContainText('Saved to Dropbox');
    cloud.revoked = true;
    // A save that cannot be renewed: the access is gone, so the dot asks for a new sign-in.
    await page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('xm-cloud') ?? '{}');
      localStorage.setItem(
        'xm-cloud',
        JSON.stringify({ ...s, token: { access: 'old', expires: 1 } }),
      );
      localStorage.setItem(
        'xm-changed',
        JSON.stringify(new Date(Date.now() + 60_000).toISOString()),
      );
    });
    await page.goto('./user/');
    await expect
      .poll(async () => (await stored(page, 'xm-cloud'))?.problem, { timeout: 15_000 })
      .toBe('auth');
  });
});
