import { test, expect } from '@playwright/test';
import { editor, gotoApp, setupPage } from './helpers/app.js';

test.describe('Smoke and workspace views', () => {
  test('boots with editor, preview and contact review banner', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    await expect(page).toHaveTitle(/DownCV/);
    await expect(
      page.getByRole('heading', { name: 'DownCV', level: 1, exact: true }),
    ).toBeVisible();
    await expect(editor(page)).toHaveValue(/Carlos DownCV/);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('Carlos DownCV');
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
    await expect(page.getByText('Check your contact data', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Review and verify' })).toBeVisible();
  });

  test('switches between split, editor and preview views', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    await page.getByRole('button', { name: 'Editor', exact: true }).click();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper')).toHaveCount(0);

    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await expect(editor(page)).toHaveCount(0);

    await page.getByRole('button', { name: 'Split View', exact: true }).click();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
  });

  test('switches to Spanish and remembers the language after reload', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    await page.getByRole('button', { name: 'ES', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByRole('button', { name: 'ES', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('textbox', { name: 'Editor Markdown' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem('downcv_lang'))).toBe('es');

    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.getByRole('textbox', { name: 'Editor Markdown' })).toHaveValue(
      /Desarrollador Full-Stack Senior/,
    );
    await expect.poll(() => page.evaluate(() => localStorage.getItem('downcv_lang'))).toBe('es');
  });

  test('toggles theme and remembers it after reload', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Switch to Light Mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('button', { name: 'Switch to Dark Mode' })).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('downcv_theme')))
      .toBe('light');

    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.getByRole('button', { name: 'Switch to Dark Mode' })).toBeVisible();
  });
});
