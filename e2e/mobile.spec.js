import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { editor, gotoApp, setMarkdown, setupPage, SIMPLE_MARKDOWN } from './helpers/app.js';

test.describe('Mobile layout', () => {
  test('keeps the compact header, editor and preview inside the viewport', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editor', exact: true })).toBeVisible();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();

    const overflow = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    expect(overflow.documentWidth).toBeLessThanOrEqual(overflow.viewportWidth + 1);
    expect(overflow.bodyWidth).toBeLessThanOrEqual(overflow.viewportWidth + 1);

    await page.getByRole('button', { name: 'Editor', exact: true }).click();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper')).toHaveCount(0);

    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await expect(editor(page)).toHaveCount(0);

    await page.getByRole('button', { name: 'Split View', exact: true }).click();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();

    await setMarkdown(page, SIMPLE_MARKDOWN);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('E2E Tester');
  });

  test('opens the actions menu, closes with Escape and switches theme and language', async ({
    page,
  }) => {
    await setupPage(page);
    await gotoApp(page);

    const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
    await menuButton.click();
    const menu = page.getByRole('dialog', { name: 'Actions' });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Styles', exact: true })).toBeVisible();
    await expect(menu.getByRole('button', { name: /^ATS Score/ })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Commands', exact: true })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Import CV', exact: true })).toBeVisible();
    await expect(menu.getByRole('button', { name: 'Light mode', exact: true })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(menuButton).toBeFocused();

    await menuButton.click();
    await menu.getByRole('button', { name: 'Light mode', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(menu.getByRole('button', { name: 'Dark mode', exact: true })).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('downcv_theme')))
      .toBe('light');

    await menu.getByRole('button', { name: 'ES', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    const spanishMenu = page.getByRole('dialog', { name: 'Acciones' });
    await expect(spanishMenu.getByRole('button', { name: 'ES', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect.poll(() => page.evaluate(() => localStorage.getItem('downcv_lang'))).toBe('es');
  });

  test('opens the tools panels as mobile sheets without horizontal overflow', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);
    const viewport = page.viewportSize();

    const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
    await menuButton.click();
    const menu = page.getByRole('dialog', { name: 'Actions' });
    await menu.getByRole('button', { name: 'Styles', exact: true }).click();
    await expect(menu).toBeHidden();

    const stylesPanel = page.getByRole('dialog', { name: 'Styles' });
    await expect(stylesPanel).toBeVisible();
    await expect(stylesPanel).toContainText('ATS Layout Presets');
    const sheet = stylesPanel.locator('.mobile-sheet');
    await expect
      .poll(async () => {
        const box = await sheet.boundingBox();
        return Boolean(box && box.x >= -1 && box.x + box.width <= viewport.width + 1);
      })
      .toBe(true);
    const panelOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(panelOverflow).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(stylesPanel).toBeHidden();

    await menuButton.click();
    await menu.getByRole('button', { name: /^ATS Score/ }).click();
    const atsPanel = page.getByRole('dialog', { name: 'ATS Score' });
    await expect(atsPanel).toBeVisible();
    await expect(atsPanel.getByRole('button', { name: 'Evaluate' })).toBeVisible();
    await expect(atsPanel.getByRole('button', { name: 'Configure ATS rules' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(atsPanel).toBeHidden();
  });

  test('opens every tool and dialog from the actions menu', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
    const openMenu = async () => {
      await menuButton.click();
      const menu = page.getByRole('dialog', { name: 'Actions' });
      await expect(menu).toBeVisible();
      return menu;
    };

    let menu = await openMenu();
    await menu.getByRole('button', { name: 'Versions', exact: true }).click();
    await expect(menu).toBeHidden();
    const versions = page.getByRole('dialog', { name: 'Versions' });
    await expect(versions).toBeVisible();
    await expect(versions).toContainText('CV versions');
    await versions.getByPlaceholder('Acme · Frontend Engineer').fill('E2E Mobile');
    await versions.getByRole('button', { name: 'Save this CV as a new version' }).click();
    await expect(versions.getByRole('button', { name: 'E2E Mobile', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(versions).toBeHidden();

    menu = await openMenu();
    await menu.getByRole('button', { name: 'Commands', exact: true }).click();
    await expect(menu).toBeHidden();
    const commands = page.getByRole('dialog', { name: 'Commands' });
    await expect(commands).toBeVisible();
    await expect(commands.getByLabel('Search for a command')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(commands).toBeHidden();

    menu = await openMenu();
    await menu.getByRole('button', { name: 'AI Assistant', exact: true }).click();
    await expect(menu).toBeHidden();
    const aiDialog = page.getByRole('dialog', { name: 'AI Assistant' });
    await expect(aiDialog).toBeVisible();
    await expect(aiDialog.getByRole('switch', { name: 'Enable AI in the preview' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(aiDialog).toBeHidden();

    menu = await openMenu();
    await menu.getByRole('button', { name: 'Import CV', exact: true }).click();
    await expect(menu).toBeHidden();
    const importDialog = page.getByRole('dialog', { name: 'Import CV' });
    await expect(importDialog).toBeVisible();
    await expect(importDialog.getByRole('button', { name: 'Choose file' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(importDialog).toBeHidden();

    menu = await openMenu();
    await menu.getByRole('button', { name: 'Cover letter', exact: true }).click();
    await expect(menu).toBeHidden();
    const letterDialog = page.getByRole('dialog', { name: 'Cover letter' });
    await expect(letterDialog).toBeVisible();
    await expect(letterDialog.getByLabel('Role')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(letterDialog).toBeHidden();

    menu = await openMenu();
    await menu.getByRole('button', { name: 'About & Privacy', exact: true }).click();
    await expect(menu).toBeHidden();
    const aboutDialog = page.getByRole('dialog', { name: 'DownCV' });
    await expect(aboutDialog).toBeVisible();
    await expect(aboutDialog).toContainText('100% Client-Side Privacy');
    await page.keyboard.press('Escape');
    await expect(aboutDialog).toBeHidden();
    await expect(menuButton).toBeVisible();

    expect(
      await page.evaluate(
        () => JSON.parse(localStorage.getItem('downcv_cv_variants') || '[]')[0]?.name,
      ),
    ).toBe('E2E Mobile');
  });

  test('exports real DOCX, JSON Resume and print files from the actions menu', async ({ page }) => {
    test.setTimeout(60_000);
    await setupPage(page, { printStub: true });
    await gotoApp(page);
    await setMarkdown(page, SIMPLE_MARKDOWN);

    const menuButton = page.getByRole('button', { name: 'Menu', exact: true });
    const openMenu = async () => {
      await menuButton.click();
      const menu = page.getByRole('dialog', { name: 'Actions' });
      await expect(menu).toBeVisible();
      return menu;
    };

    let menu = await openMenu();
    const [docx] = await Promise.all([
      page.waitForEvent('download'),
      menu.getByRole('menuitem', { name: /^Word \(\.docx\)/ }).click(),
    ]);
    expect(docx.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.docx$/);
    const docxBytes = await readFile(await docx.path());
    expect(docxBytes.subarray(0, 2).toString()).toBe('PK');
    await expect(menu).toBeHidden();

    menu = await openMenu();
    const [json] = await Promise.all([
      page.waitForEvent('download'),
      menu.getByRole('menuitem', { name: /^JSON Resume \(\.json\)/ }).click(),
    ]);
    expect(json.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.json$/);
    const parsed = JSON.parse(await readFile(await json.path(), 'utf8'));
    expect(parsed.basics.name).toBe('E2E Tester');
    await expect(menu).toBeHidden();

    menu = await openMenu();
    await menu.getByRole('menuitem', { name: /^PDF\b/ }).click();
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await expect(menu).toBeHidden();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
  });

  test('tour card fits the mobile viewport and can be skipped', async ({ page }) => {
    await setupPage(page, { tourDone: false });
    await gotoApp(page);
    const viewport = page.viewportSize();

    const welcome = page.getByRole('dialog', { name: 'Welcome to DownCV' });
    await expect(welcome).toBeVisible();
    const box = await welcome.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height + 1);

    await welcome.getByRole('button', { name: 'Next', exact: true }).click();
    const editorStep = page.getByRole('dialog', { name: 'Write in Markdown' });
    await expect(editorStep).toBeVisible();
    await editorStep.getByRole('button', { name: 'Next', exact: true }).click();
    const previewStep = page.getByRole('dialog', { name: 'The preview reads along' });
    await expect(previewStep).toBeVisible();
    await previewStep.getByRole('button', { name: 'Skip tour', exact: true }).click();
    await expect(previewStep).toBeHidden();
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem('downcv_tour_done')))
      .toBe('true');
  });
});
