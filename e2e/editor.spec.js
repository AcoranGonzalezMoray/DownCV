import { test, expect } from '@playwright/test';
import {
  editor,
  gotoApp,
  REORDER_MARKDOWN,
  setMarkdown,
  setupPage,
  SIMPLE_MARKDOWN,
  XSS_MARKDOWN,
} from './helpers/app.js';

test.describe('Editor, persistence and preview', () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);
  });

  test('edits update the preview and undo/redo work from the keyboard', async ({ page }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('E2E Tester');
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText(
      'Built APIs reaching 99% uptime.',
    );

    await page.keyboard.press('Control+z');
    await expect(editor(page)).toHaveValue(/Carlos DownCV/);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('Carlos DownCV');

    await page.keyboard.press('Control+y');
    await expect(editor(page)).toHaveValue(SIMPLE_MARKDOWN);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('E2E Tester');
  });

  test('search shortcut highlights matches and Escape returns focus to the editor', async ({
    page,
  }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);
    await page.locator('.cv-page .cv-paper').first().click();
    await page.keyboard.press('/');

    const search = page.locator('input[placeholder="Search word in Markdown..."]');
    await expect(search).toBeVisible();
    await expect(search).toBeFocused();
    await search.fill('uptime');
    await expect(page.getByText('1/1', { exact: true })).toBeVisible();
    await expect(page.locator('[data-testid="editor-search-backdrop"]')).toContainText('uptime');

    await page.keyboard.press('Escape');
    await expect(search).toHaveCount(0);
    await expect(editor(page)).toBeFocused();
  });

  test('sanitizes raw HTML, scripts and javascript links in the preview', async ({ page }) => {
    await setMarkdown(page, XSS_MARKDOWN);

    const pages = page.locator('.cv-page .cv-paper');
    await expect(pages.first()).toContainText('XSS Tester');
    await expect(pages.first()).toContainText('Built safe apps.');
    await expect(pages.locator('script, img')).toHaveCount(0);
    await expect(pages.locator('[onerror]')).toHaveCount(0);
    await expect(pages.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(pages).not.toContainText('window.__xss');
    expect(await page.evaluate(() => window.__xss)).toBeUndefined();
  });

  test('validates and persists a saved draft that can be reopened after reload', async ({
    page,
  }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);
    await page.getByRole('button', { name: 'Save - Unsaved changes' }).click();

    const dialog = page.getByRole('dialog', { name: 'Save CV Draft' });
    await expect(dialog).toBeVisible();
    const nameInput = dialog.locator('input[type="text"]');
    await nameInput.fill('');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('Enter a name for the CV.');

    await nameInput.fill('E2E Draft');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const drafts = JSON.parse(localStorage.getItem('downcv_drafts') || '[]');
          return drafts[0]?.name;
        }),
      )
      .toBe('E2E Draft');
    await expect
      .poll(() =>
        page.evaluate(() => {
          const drafts = JSON.parse(localStorage.getItem('downcv_drafts') || '[]');
          return drafts[0]?.markdown;
        }),
      )
      .toBe(SIMPLE_MARKDOWN);

    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await page.getByRole('button', { name: 'Open CV...', exact: true }).click();
    await expect(page.getByRole('menu', { name: 'Open CV...' })).toBeVisible();
    await page.getByRole('menuitem', { name: /E2E Draft/ }).click();
    await expect(editor(page)).toHaveValue(SIMPLE_MARKDOWN);
    await expect(page.getByText('E2E Draft', { exact: true })).toBeVisible();
  });

  test('saves the default draft with Ctrl+S and reopens it after reload', async ({ page }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);
    await editor(page).focus();
    await page.keyboard.press('Control+s');

    await expect
      .poll(() =>
        page.evaluate(() => {
          const drafts = JSON.parse(localStorage.getItem('downcv_drafts') || '[]');
          return drafts.length === 1 ? drafts[0].name : null;
        }),
      )
      .toBe('My ATS CV');
    await expect
      .poll(() =>
        page.evaluate(() => JSON.parse(localStorage.getItem('downcv_drafts') || '[]')[0]?.markdown),
      )
      .toBe(SIMPLE_MARKDOWN);
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();

    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await page.getByRole('button', { name: 'Open CV...', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'Open CV...' });
    await menu.getByRole('menuitem', { name: /My ATS CV/ }).click();
    await expect(editor(page)).toHaveValue(SIMPLE_MARKDOWN);
    await expect(page.getByText('My ATS CV', { exact: true })).toBeVisible();
  });

  test('reorders sections from the preview toolbar and updates the Markdown', async ({ page }) => {
    await setMarkdown(page, REORDER_MARKDOWN);

    await page.getByRole('button', { name: 'Reorder sections', exact: true }).click();
    const group = page.getByRole('group', { name: 'Reorder sections' });
    await expect(group).toBeVisible();
    await group.getByRole('button', { name: 'Move section down: SUMMARY' }).click();

    const value = await editor(page).inputValue();
    expect(value.indexOf('## EXPERIENCE')).toBeLessThan(value.indexOf('## SUMMARY'));
    expect(value.indexOf('## SUMMARY')).toBeLessThan(value.indexOf('## EDUCATION'));
    const previewText = await page.locator('.cv-page .cv-paper').first().innerText();
    expect(previewText.indexOf('EXPERIENCE')).toBeLessThan(previewText.indexOf('SUMMARY'));
    expect(previewText.indexOf('SUMMARY')).toBeLessThan(previewText.indexOf('EDUCATION'));

    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(group).toBeHidden();
  });

  test('inserts sections from the editor toolbar, reports merges and clears the notice', async ({
    page,
  }) => {
    await setMarkdown(page, '# Sam Snippet\n\n**Engineer**\n\n## EXPERIENCE\n\n- Built things.');
    const notice = page.getByTestId('snippet-notice');

    await page.getByRole('button', { name: 'Summary', exact: true }).click();
    await expect(editor(page)).toHaveValue(/## PROFESSIONAL SUMMARY/);
    await expect(notice).toContainText('Section added:');
    await expect(notice).toContainText('PROFESSIONAL SUMMARY');

    await page.getByRole('button', { name: 'Skills', exact: true }).click();
    await expect(editor(page)).toHaveValue(/## TECHNICAL SKILLS/);
    await expect(notice).toContainText('TECHNICAL SKILLS');

    await page.getByRole('button', { name: 'Certification', exact: true }).click();
    await expect(editor(page)).toHaveValue(/## CERTIFICATIONS/);
    await expect(notice).toContainText('CERTIFICATIONS');
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('CERTIFICATIONS');

    await page.getByRole('button', { name: 'Experience', exact: true }).click();
    await expect(notice).toContainText(
      'That section already existed, the block was added at the end of it:',
    );
    await expect(editor(page)).toHaveValue(/Company Name/);
    await expect(editor(page)).toHaveValue(/## EXPERIENCE[\s\S]*Company Name/);

    await notice.getByRole('button', { name: 'Go to it', exact: true }).click();
    await expect(notice).toHaveCount(0);
  });

  test('formats a real editor selection with the keyboard and toggles it back', async ({
    page,
  }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);
    const textarea = editor(page);

    await textarea.evaluate((el, needle) => {
      const value = el.value;
      const start = value.indexOf(needle);
      el.focus();
      el.setSelectionRange(start, start + needle.length);
    }, 'Built APIs');
    await page.keyboard.press('Control+b');
    await expect(textarea).toHaveValue(/- \*\*Built APIs\*\* reaching 99% uptime\./);
    await expect(page.locator('.cv-page .cv-paper li strong')).toHaveText('Built APIs');

    await textarea.evaluate((el, needle) => {
      const value = el.value;
      const start = value.indexOf(needle);
      el.focus();
      el.setSelectionRange(start, start + needle.length);
    }, 'reaching');
    await page.keyboard.press('Control+i');
    await expect(textarea).toHaveValue(/- \*\*Built APIs\*\* \*reaching\* 99% uptime\./);

    await textarea.evaluate((el, needle) => {
      const value = el.value;
      const start = value.indexOf(needle);
      el.focus();
      el.setSelectionRange(start, start + needle.length);
    }, 'Built APIs');
    await page.keyboard.press('Control+b');
    await expect(textarea).toHaveValue(/- Built APIs \*reaching\* 99% uptime\./);
  });

  test('formats and aligns selected preview text with the toolbar, undo and redo', async ({
    page,
  }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);

    const selectPreviewText = async (text) => {
      const selected = await page.evaluate((needle) => {
        const root = document.querySelector('.cv-page .cv-paper');
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let node = walker.nextNode();
        while (node) {
          const index = node.nodeValue.indexOf(needle);
          if (index !== -1) {
            const range = document.createRange();
            range.setStart(node, index);
            range.setEnd(node, index + needle.length);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            return true;
          }
          node = walker.nextNode();
        }
        return false;
      }, text);
      expect(selected).toBe(true);
      await page.locator('.cv-paper-container').dispatchEvent('mouseup');
    };

    const bulletText = 'Built APIs reaching 99% uptime.';
    await selectPreviewText(bulletText);
    await expect(page.getByText(/^Selected: \d+ chars$/)).toBeVisible();

    const bold = page.getByRole('button', { name: 'Bold', exact: true });
    await expect(bold).toBeEnabled();
    await bold.click();
    await expect(editor(page)).toHaveValue(/- \*\*Built APIs reaching 99% uptime\.\*\*/);
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.cv-page .cv-paper li strong')).toHaveText(bulletText);

    await page.getByRole('button', { name: 'Clear formatting', exact: true }).click();
    await expect(editor(page)).toHaveValue(/\nBuilt APIs reaching 99% uptime\./);

    await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
    await expect(editor(page)).toHaveValue(/- \*\*Built APIs reaching 99% uptime\.\*\*/);
    await page.getByRole('button', { name: 'Redo (Ctrl+Y)', exact: true }).click();
    await expect(editor(page)).toHaveValue(/\nBuilt APIs reaching 99% uptime\./);

    await selectPreviewText(bulletText);
    await expect(page.getByText(/^Selected: \d+ chars$/)).toBeVisible();
    await page.getByRole('button', { name: 'Align center', exact: true }).click();
    await expect(editor(page)).toHaveValue(/<div align="center">/);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText(bulletText);
    await page.getByRole('button', { name: 'Align center', exact: true }).click();
    await expect(editor(page)).not.toHaveValue(/<div align="center">/);

    await page.getByRole('button', { name: 'Clear selection', exact: true }).click();
    await expect(page.getByText('Select text in the preview to format it')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bold', exact: true })).toBeDisabled();
  });

  test('overwrites, saves as new, validates names, deletes and opens a sample', async ({
    page,
  }) => {
    const storedDrafts = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('downcv_drafts') || '[]'));

    await setMarkdown(page, SIMPLE_MARKDOWN);
    await page.getByRole('button', { name: 'Save - Unsaved changes' }).click();
    const dialog = page.getByRole('dialog', { name: 'Save CV Draft' });
    await expect(dialog).toBeVisible();
    await dialog.locator('input[type="text"]').fill('E2E Base');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText('E2E Base', { exact: true })).toBeVisible();
    await expect.poll(async () => (await storedDrafts()).length).toBe(1);
    await expect.poll(async () => (await storedDrafts())[0].name).toBe('E2E Base');
    await expect.poll(async () => (await storedDrafts())[0].markdown).toBe(SIMPLE_MARKDOWN);

    const updatedBase = SIMPLE_MARKDOWN.replace('reliable web platforms', 'reliable APIs');
    await setMarkdown(page, updatedBase);
    await page.getByRole('button', { name: 'Save - Unsaved changes' }).click();
    await expect.poll(async () => (await storedDrafts())[0].markdown).toBe(updatedBase);
    await expect.poll(async () => (await storedDrafts()).length).toBe(1);
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Save as new CV', exact: true }).click();
    await expect(dialog).toBeVisible();
    const nameInput = dialog.locator('input[type="text"]');
    await nameInput.fill('E2E Base');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText(
      'A CV with that name already exists. Pick a different name.',
    );
    await nameInput.fill('E2E Copy');
    await dialog.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect.poll(async () => (await storedDrafts()).length).toBe(2);
    const copyBefore = await storedDrafts();
    const original = copyBefore.find((draft) => draft.name === 'E2E Base');
    const copy = copyBefore.find((draft) => draft.name === 'E2E Copy');
    expect(original.id).toBeTruthy();
    expect(copy.id).toBeTruthy();
    expect(copy.id).not.toBe(original.id);
    expect(copy.markdown).toBe(updatedBase);
    await expect(page.getByText('E2E Copy', { exact: true })).toBeVisible();

    const updatedCopy = updatedBase.replace('Engineer focused', 'Copywriter focused');
    await setMarkdown(page, updatedCopy);
    await page.getByRole('button', { name: 'Save - Unsaved changes' }).click();
    await expect
      .poll(async () => {
        const drafts = await storedDrafts();
        return drafts.find((draft) => draft.name === 'E2E Copy').markdown;
      })
      .toBe(updatedCopy);
    expect((await storedDrafts()).find((draft) => draft.name === 'E2E Base').markdown).toBe(
      updatedBase,
    );

    await page.getByRole('button', { name: 'Open CV...', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'Open CV...' });
    await expect(menu).toBeVisible();
    await expect(menu).toContainText('My Saved CVs');
    await expect(menu).toContainText('Sample Templates');
    await menu.getByRole('button', { name: 'Delete CV: E2E Base', exact: true }).click();
    await expect(menu).toContainText('Are you sure you want to delete this CV?');
    await menu.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(menu).not.toContainText('Are you sure you want to delete this CV?');
    await expect.poll(async () => (await storedDrafts()).length).toBe(2);

    await menu.getByRole('button', { name: 'Delete CV: E2E Base', exact: true }).click();
    await menu.getByRole('button', { name: 'Delete CV', exact: true }).click();
    await expect(menu.getByRole('menuitem', { name: /E2E Base/ })).toHaveCount(0);
    await expect(menu.getByRole('menuitem', { name: /E2E Copy/ })).toBeVisible();
    await expect.poll(async () => (await storedDrafts()).length).toBe(1);
    expect((await storedDrafts())[0].name).toBe('E2E Copy');

    await menu.getByRole('menuitem', { name: /Senior Software Engineer/ }).click();
    await expect(menu).toBeHidden();
    await expect(editor(page)).toHaveValue(/^# Alex DownCV/);
    await expect(
      page.locator('[data-tour="editor"]').getByText('Senior Software Engineer', { exact: true }),
    ).toBeVisible();
    await expect.poll(async () => (await storedDrafts()).length).toBe(1);
  });
});
