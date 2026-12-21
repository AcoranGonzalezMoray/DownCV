import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import {
  editor,
  gotoApp,
  openExportMenu,
  setMarkdown,
  setupPage,
  SIMPLE_MARKDOWN,
  startExport,
} from './helpers/app.js';

test.describe('Exports', () => {
  test('blocks export while contacts are unverified and unlocks after verifying them', async ({
    page,
  }) => {
    await setupPage(page);
    await gotoApp(page);

    await openExportMenu(page);
    await page.getByRole('menuitem', { name: /^Word \(\.docx\)/ }).click();

    const alert = page.getByRole('alertdialog', { name: 'Verify your contact data first' });
    await expect(alert).toBeVisible();
    await expect(alert).toContainText('unverified');
    await page.keyboard.press('Escape');
    await expect(alert).toBeHidden();

    await openExportMenu(page);
    await page.getByRole('menuitem', { name: /^Word \(\.docx\)/ }).click();
    await alert.getByRole('button', { name: 'Check the data' }).click();
    await expect(alert).toBeHidden();

    const verifyButtons = page.getByRole('button', { name: 'Verify', exact: true });
    const count = await verifyButtons.count();
    expect(count).toBeGreaterThan(0);
    for (let remaining = count - 1; remaining >= 0; remaining -= 1) {
      await verifyButtons.first().click();
      await expect(verifyButtons).toHaveCount(remaining);
    }
    await expect(page.getByText('Contact data verified', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Close', exact: true }).click();

    const docx = await startExport(page, /^Word \(\.docx\)/);
    expect(docx.suggestedFilename()).toMatch(/^CV_Carlos_DownCV_\d{4}-\d{2}-\d{2}\.docx$/);
    const bytes = await readFile(await docx.path());
    expect(bytes.subarray(0, 2).toString()).toBe('PK');
  });

  test('downloads real DOCX, RTF, JSON Resume, portfolio HTML and PNG files', async ({ page }) => {
    test.setTimeout(60_000);
    await setupPage(page);
    await gotoApp(page);
    await setMarkdown(page, SIMPLE_MARKDOWN);

    const docx = await startExport(page, /^Word \(\.docx\)/);
    expect(docx.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.docx$/);
    const docxBytes = await readFile(await docx.path());
    expect(docxBytes.subarray(0, 2).toString()).toBe('PK');

    const rtf = await startExport(page, /^RTF \(\.rtf\)/);
    expect(rtf.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.rtf$/);
    const rtfText = (await readFile(await rtf.path())).toString('utf8');
    expect(rtfText.startsWith('{\\rtf1')).toBe(true);
    expect(rtfText).toContain('E2E Tester');

    const json = await startExport(page, /^JSON Resume \(\.json\)/);
    expect(json.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.json$/);
    const parsed = JSON.parse(await readFile(await json.path(), 'utf8'));
    expect(parsed.basics.name).toBe('E2E Tester');
    expect(parsed.basics.summary).toContain('reliable web platforms');

    const portfolio = await startExport(page, /^Web portfolio \(\.html\)/);
    expect(portfolio.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.html$/);
    const html = await readFile(await portfolio.path(), 'utf8');
    expect(html.replace(/^\uFEFF/, '')).toMatch(/^<!DOCTYPE html>/i);
    expect(html).toContain('Content-Security-Policy');
    expect(html).toContain('E2E Tester');

    const png = await startExport(page, /^Image \(\.png\)/);
    expect(png.suggestedFilename()).toMatch(/^CV_E2E_Tester_\d{4}-\d{2}-\d{2}\.png$/);
    const pngBytes = await readFile(await png.path());
    expect(pngBytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(pngBytes.length).toBeGreaterThan(1000);
  });

  test('downloads Markdown and prints through the print layout', async ({ page }) => {
    await setupPage(page, { printStub: true });
    await gotoApp(page);
    await setMarkdown(page, SIMPLE_MARKDOWN);

    const [markdownDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Download .md file', exact: true }).click(),
    ]);
    expect(markdownDownload.suggestedFilename()).toMatch(/^CV_ATS_\d{4}-\d{2}-\d{2}\.md$/);
    expect(await readFile(await markdownDownload.path(), 'utf8')).toBe(SIMPLE_MARKDOWN);

    await openExportMenu(page);
    await page.getByRole('menuitem', { name: /^PDF\b/ }).click();
    await expect.poll(() => page.evaluate(() => window.__printCalls)).toBe(1);
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();

    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('header.no-print').first()).toBeHidden();
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeHidden();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await page.emulateMedia({ media: 'screen' });
    await expect(page.getByRole('button', { name: 'Export', exact: true })).toBeVisible();
  });
});
