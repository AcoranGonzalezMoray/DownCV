import { test, expect } from '@playwright/test';
import { gotoApp, setupPage } from './helpers/app.js';

test.describe('Guided tour', () => {
  test('walks through all steps and remembers completion after reload', async ({ page }) => {
    await setupPage(page, { tourDone: false });
    await gotoApp(page);

    const steps = [
      ['Welcome to DownCV', 'Next'],
      ['Write in Markdown', 'Next'],
      ['The preview reads along', 'Next'],
      ['Style it, score it, version it', 'Next'],
      ['Private AI rewriting', 'Next'],
      ['Send it anywhere', 'Next'],
      ['Everything behind Ctrl+K', 'Start writing'],
    ];

    for (const [title, action] of steps) {
      const dialog = page.getByRole('dialog', { name: title });
      await expect(dialog).toBeVisible();
      await dialog.getByRole('button', { name: action, exact: true }).click();
    }

    await expect(page.getByRole('dialog', { name: 'Welcome to DownCV' })).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('downcv_tour_done')))
      .toBe('true');

    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Welcome to DownCV' })).toHaveCount(0);
  });

  test('can be skipped and reopened from the command palette', async ({ page }) => {
    await setupPage(page, { tourDone: false });
    await gotoApp(page);

    const welcome = page.getByRole('dialog', { name: 'Welcome to DownCV' });
    await expect(welcome).toBeVisible();
    await welcome.getByRole('button', { name: 'Skip tour', exact: true }).click();
    await expect(welcome).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('downcv_tour_done')))
      .toBe('true');

    await page.locator('[data-tour="palette"]').click();
    const palette = page.getByRole('dialog', { name: 'Commands' });
    await palette.getByLabel('Search for a command').fill('guided tour');
    await expect(palette.getByRole('button', { name: /Take the guided tour/ })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(palette).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Welcome to DownCV' })).toBeVisible();
  });
});
