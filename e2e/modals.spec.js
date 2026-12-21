import { readFile } from 'node:fs/promises';
import { test, expect } from '@playwright/test';
import { editor, gotoApp, setMarkdown, setupPage, SIMPLE_MARKDOWN } from './helpers/app.js';

test.describe('Command palette', () => {
  test('opens with the shortcut, filters commands, closes with Escape and runs a command', async ({
    page,
  }) => {
    await setupPage(page);
    await gotoApp(page);

    const trigger = page.locator('[data-tour="palette"]');
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Commands' });
    await expect(dialog).toBeVisible();
    const input = dialog.getByLabel('Search for a command');
    await expect(input).toBeFocused();

    await input.fill('zzzz-no-match');
    await expect(dialog).toContainText('No commands match that.');
    await input.fill('editor only');
    await expect(dialog.getByRole('button', { name: /Editor only/ })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();

    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();
    await input.fill('editor only');
    await input.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toBeVisible();
    await expect(page.locator('.cv-page .cv-paper')).toHaveCount(0);
  });
});

test.describe('ATS analyzer and rules', () => {
  test('evaluates the PDF, downloads the report and matches a job description', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await setupPage(page);
    await gotoApp(page);

    await page.getByTitle('ATS Score').click();
    await page.getByRole('button', { name: 'Evaluate' }).click();
    const reportButton = page.getByRole('button', { name: 'Download report' });
    await expect(reportButton).toBeVisible({ timeout: 30_000 });

    const [download] = await Promise.all([page.waitForEvent('download'), reportButton.click()]);
    expect(download.suggestedFilename()).toMatch(/^CV_Carlos_DownCV_\d{4}-\d{2}-\d{2}-ats\.html$/);
    const html = await readFile(await download.path(), 'utf8');
    expect(html).toContain('DownCV');
    expect(html).toContain('Content-Security-Policy');

    await page.getByRole('button', { name: 'Job Matcher' }).click();
    await page.getByLabel('Job posting description').fill('React TypeScript COBOL Fortran');
    await page.getByRole('button', { name: 'Analyze match and skill gaps' }).click();
    await expect(page.getByText('Match with the offer')).toBeVisible();
    await expect(page.getByText(/Matching keywords/)).toBeVisible();
    await expect(page.getByText(/Missing keywords/)).toBeVisible();
  });

  test('closes ATS rules with Escape, restores focus and persists custom groups', async ({
    page,
  }) => {
    await setupPage(page);
    await gotoApp(page);

    await page.getByTitle('ATS Score').click();
    const rulesTrigger = page.getByRole('button', { name: 'Configure ATS rules' });
    await rulesTrigger.click();
    const dialog = page.getByRole('dialog', { name: 'ATS rules' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('These 19 checks always run and add up to 100 points.');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(rulesTrigger).toBeFocused();

    await rulesTrigger.click();
    await dialog.getByRole('button', { name: 'Custom rules' }).click();
    await expect(dialog).toContainText('No custom groups yet.');
    await dialog.getByRole('button', { name: 'Add group' }).click();
    await dialog.getByLabel('Group name').fill('E2E Group');
    await dialog.getByLabel('Description').fill('English description');
    await dialog.getByRole('button', { name: /^ES\b/ }).click();
    await dialog.getByLabel('Group name').fill('E2E Grupo');
    await dialog.getByLabel('Description').fill('Descripción en español');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toContainText('E2E Group');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const groups = JSON.parse(localStorage.getItem('downcv_ats_rule_groups') || '[]');
          return groups.length;
        }),
      )
      .toBe(1);

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await page.getByTitle('ATS Score').click();
    await rulesTrigger.click();
    await dialog.getByRole('button', { name: 'Custom rules' }).click();
    await expect(dialog).toContainText('E2E Group');
  });
});

test.describe('Modals', () => {
  test('generates a cover letter and downloads its PDF', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);
    await setMarkdown(page, SIMPLE_MARKDOWN);

    const trigger = page.locator('button[title="Cover letter"]').first();
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Cover letter' });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel('Role').fill('Frontend Engineer');
    await dialog.getByLabel('Company').fill('Globex');
    await dialog.getByLabel('Sign as').fill('E2E Tester');
    await dialog.getByRole('button', { name: 'Write the letter', exact: true }).click();

    const letter = dialog.getByRole('textbox', { name: 'Cover letter' });
    await expect(letter).toBeVisible();
    await expect(letter).toHaveValue(/Frontend Engineer/);
    await expect(letter).toHaveValue(/Globex/);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      dialog.getByRole('button', { name: 'Download PDF', exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('E2E_Tester_Cover_Letter.pdf');
    const pdf = await readFile(await download.path());
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF');

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test('opens and closes About and AI Assistant dialogs with Escape', async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);

    const aboutTrigger = page.getByRole('button', { name: 'About & Privacy' });
    await aboutTrigger.click();
    const aboutDialog = page.getByRole('dialog', { name: 'DownCV' });
    await expect(aboutDialog).toBeVisible();
    await expect(aboutDialog).toContainText('100% Client-Side Privacy');
    await expect(aboutDialog).toContainText('No Remote Database');
    await page.keyboard.press('Escape');
    await expect(aboutDialog).toBeHidden();
    await expect(aboutTrigger).toBeFocused();

    const aiTrigger = page.locator('[data-tour="ai"]');
    await aiTrigger.click();
    const aiDialog = page.getByRole('dialog', { name: 'AI Assistant' });
    await expect(aiDialog).toBeVisible();
    const toggle = aiDialog.getByRole('switch', { name: 'Enable AI in the preview' });
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect
      .poll(() =>
        page.evaluate(() => JSON.parse(localStorage.getItem('downcv_ai_settings') || '{}').enabled),
      )
      .toBe(true);
    await page.keyboard.press('Escape');
    await expect(aiDialog).toBeHidden();
    await expect(aiTrigger).toBeFocused();
  });
});
