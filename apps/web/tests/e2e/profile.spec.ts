import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect(
    results.violations.map((v) => ({
      rule: v.id,
      targets: v.nodes.map((node) => node.target.join(' ')),
    })),
  ).toEqual([]);
}

/** Picks the robot emoji on a green tint and keeps it. */
async function pickRobot(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Your picture' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('radio', { name: 'Robot' }).click();
  await dialog.getByRole('radio', { name: 'Green' }).first().click();
  await dialog.getByRole('button', { name: 'Use this picture' }).click();
  await expect(dialog).toBeHidden();
}

const headerAvatar = (page: Page) => page.locator('[data-profile-trigger] .avatar');

for (const colorScheme of ['light', 'dark'] as const) {
  test(`profile page welcomes, then shows the profile (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto('./user/');
    await expect(page.getByRole('heading', { level: 1, name: 'Your desk' })).toBeVisible();
    await expect(page.getByText('or bring your save', { exact: true })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole('button', { name: 'Set up your profile' }).click();
    await expectAccessible(page);
    await pickRobot(page);

    // The browser now holds a save: the example diagram, with the picture in the header.
    await expect(page.getByRole('heading', { name: 'Your diagrams' })).toBeVisible();
    await expect(page.getByRole('link', { name: /MNIST classifier/ })).toBeVisible();
    await expect(headerAvatar(page)).toHaveAttribute('data-kind', 'emoji');
    await expect(headerAvatar(page)).toHaveAttribute('data-tint', 'green');
    await expectAccessible(page);
  });
}

test('the name is edited in place and shows in the header menu', async ({ page }) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await page.getByRole('button', { name: 'Add your name' }).click();
  await page.getByRole('textbox', { name: 'Your name' }).fill('Ada Lovelace');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Ada Lovelace' })).toBeVisible();

  await page.goto('./');
  await page.getByRole('button', { name: 'Your profile: Ada Lovelace' }).click();
  const menu = page.locator('#profile-menu');
  await expect(menu).toBeVisible();
  await expect(menu).toContainText('1 diagram, saved only in this browser');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
});

test('a save file brings the profile and diagrams to another browser', async ({
  page,
  browser,
}) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  const download = page.waitForEvent('download');
  await page.getByRole('main').getByRole('button', { name: 'Download', exact: true }).click();
  const file = await (await download).path();

  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.goto('./user/');
  await other.locator('input[type="file"]').setInputFiles(file);
  await expect(other.getByRole('status')).toContainText('1 new diagram and your profile');
  await expect(other.getByRole('link', { name: /MNIST classifier/ })).toBeVisible();
  await expect(headerAvatar(other)).toHaveAttribute('data-kind', 'emoji');
  await fresh.close();
});

test('the gallery opens a diagram in the editor, which keeps the profile', async ({ page }) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await page.getByRole('link', { name: /MNIST classifier/ }).click();
  await expect(page).toHaveURL(/\/tool\/$/);
  await expect(page.getByRole('img', { name: 'MNIST classifier' })).toBeVisible();
  // The editor's own autosave must not drop the profile from the save.
  await page.goto('./user/');
  await expect(headerAvatar(page)).toHaveAttribute('data-kind', 'emoji');
});

test('signing out removes everything from this browser', async ({ page }) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await page.getByRole('button', { name: 'Sign out of this browser' }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Your desk' })).toBeVisible();
  await expect(headerAvatar(page)).toHaveAttribute('data-kind', '');
});

test('signing out from the header menu warns in the menu and stays on the page', async ({
  page,
}) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await page.goto('./examples/');
  await page.getByRole('button', { name: /^Your profile/ }).click();
  const menu = page.locator('#profile-menu');
  await menu.getByRole('button', { name: 'Sign out of this browser' }).click();
  // The only copy of the diagram is here, so the menu offers the save file first.
  await expect(menu).toContainText('kept only in this browser');
  await menu.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(menu).toContainText('Signed out of this browser.');
  await expect(page).toHaveURL(/\/examples\/$/);
  await expect(headerAvatar(page)).toHaveAttribute('data-kind', '');
});

test('the gallery switches views, sorts and finds diagrams', async ({ page }) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await page.getByRole('link', { name: 'New diagram' }).click();
  await expect(page).toHaveURL(/\/tool\/$/);
  // Wait for the editor's autosave to store the new document.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const open = indexedDB.open('xematics');
            open.onsuccess = () => {
              const get = open.result
                .transaction('workspace')
                .objectStore('workspace')
                .get('current');
              get.onsuccess = () =>
                resolve(
                  (JSON.parse(String(get.result)) as { documents: unknown[] }).documents.length,
                );
            };
          }),
      ),
    )
    .toBe(2);
  await page.goto('./user/');
  await expect(page.getByRole('heading', { name: /Your diagrams/ })).toContainText('2');

  await page.getByRole('button', { name: 'Details' }).click();
  const table = page.getByRole('table');
  await expect(table.getByRole('row')).toHaveCount(3);
  await page.getByRole('combobox', { name: 'Sort by' }).selectOption('size');
  await expect(table.getByRole('row').nth(1)).toContainText('MNIST classifier');
  await page.getByRole('searchbox', { name: 'Find a diagram' }).fill('mnist');
  await expect(table.getByRole('row')).toHaveCount(2);
  await expectAccessible(page);

  // The view is remembered.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Details' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

/** Opens the "…" menu of a diagram in the gallery and picks an item. */
async function itemAction(page: Page, name: string, action: string) {
  await page.getByRole('button', { name: `More for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: action }).click();
}

test('gallery actions: rename, duplicate, favorite, delete with undo, restore', async ({
  page,
}) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  const notice = page.locator('p.notice');

  await itemAction(page, 'MNIST classifier', 'Rename…');
  const rename = page.getByRole('dialog', { name: 'Rename diagram' });
  await rename.getByRole('textbox', { name: 'Title' }).fill('Digits');
  await rename.getByRole('button', { name: 'Rename' }).click();
  await expect(page.getByRole('link', { name: /^Digits/ })).toBeVisible();

  await itemAction(page, 'Digits', 'Duplicate');
  await expect(notice).toContainText('Made a copy of Digits.');
  await expect(page.getByRole('link', { name: /Digits copy/ })).toBeVisible();

  // Favorites stay on top whatever the order.
  await itemAction(page, 'Digits copy', 'Add to favorites');
  await expect(page.locator('ul.cards > li').first()).toContainText('Digits copy');
  await page.getByRole('button', { name: /^Favorites/ }).click();
  await expect(page.locator('ul.cards > li')).toHaveCount(1);
  await page.getByRole('button', { name: /^All/ }).click();

  await itemAction(page, 'Digits', 'Delete');
  await expect(notice).toContainText('Moved Digits to Recently deleted.');
  await expect(page.locator('ul.cards > li')).toHaveCount(1);
  await notice.getByRole('button', { name: 'Undo' }).click();
  await expect(notice).toContainText('Restored Digits.');
  await expect(page.locator('ul.cards > li')).toHaveCount(2);

  await itemAction(page, 'Digits', 'Delete');
  await page.getByRole('button', { name: /^Recently deleted/ }).click();
  await expect(page.locator('ul.deleted li')).toContainText('30 days left');
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Restore' }).click();
  await expect(notice).toContainText('Restored Digits.');
  await expect(page.locator('ul.deleted li')).toHaveCount(0);
});

test('export all downloads one ZIP with every diagram shown', async ({ page }) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await itemAction(page, 'MNIST classifier', 'Duplicate');
  await expect(page.locator('ul.cards > li')).toHaveCount(2);

  await page.getByRole('button', { name: 'Export', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Export diagrams' });
  await dialog.getByRole('radio', { name: /TikZ/ }).check();
  const download = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Download ZIP' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^xematics-diagrams-\d{4}-\d{2}-\d{2}\.zip$/);
  const bytes = await readFile(await file.path());
  expect(bytes.subarray(0, 4)).toEqual(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  const names = bytes.toString('latin1');
  expect(names).toContain('mnist-classifier.tex');
  expect(names).toContain('mnist-classifier-copy.tex');
  expect(names).toContain('begin{tikzpicture}');
  await expect(page.locator('p.notice')).toContainText('Downloaded 2 diagrams as a ZIP file.');
});

test('defaults: new diagrams use the chosen style, and the editor follows', async ({ page }) => {
  await page.goto('./user/');
  await page.getByRole('button', { name: 'Set up your profile' }).click();
  await pickRobot(page);
  await page.getByRole('combobox', { name: 'Style for new diagrams' }).selectOption('mono');
  await page.getByRole('combobox', { name: 'Export button' }).selectOption('pdf');
  await expect(page.getByRole('combobox', { name: 'Export button' })).toHaveValue('pdf');
  await page.getByRole('link', { name: 'New diagram' }).click();
  await expect(page).toHaveURL(/\/tool\/$/);
  // The new document is saved in the default style.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            const open = indexedDB.open('xematics');
            open.onsuccess = () => {
              const get = open.result
                .transaction('workspace')
                .objectStore('workspace')
                .get('current');
              get.onsuccess = () => resolve(String(get.result));
            };
          }),
      ),
    )
    .toMatch(/preset: mono/);
});
