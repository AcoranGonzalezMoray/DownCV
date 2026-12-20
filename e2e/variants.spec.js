import { test, expect } from '@playwright/test';
import {
  editor,
  gotoApp,
  installLocalFileStub,
  removeLocalFileApi,
  setMarkdown,
  setupPage,
  SIMPLE_MARKDOWN,
} from './helpers/app.js';

const sidebar = (page) => page.locator('[data-tour="sidebar"]');

const versionRow = (page, name) =>
  sidebar(page)
    .locator('li')
    .filter({ has: page.getByRole('button', { name, exact: true }) });

const storedVariants = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('downcv_cv_variants') || '[]'));

test.describe('CV versions', () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);
  });

  test('creates, switches, renames, duplicates and deletes versions with persistence', async ({
    page,
  }) => {
    await setMarkdown(page, SIMPLE_MARKDOWN);
    await page.getByTitle('Versions').click();
    const panel = sidebar(page);

    await expect(panel.getByRole('heading', { name: 'CV versions' })).toBeVisible();
    await expect(panel).toContainText('No versions yet.');

    const nameInput = panel.getByPlaceholder('Acme · Frontend Engineer');
    await nameInput.fill('Acme · Frontend');
    await panel.getByRole('button', { name: 'Save this CV as a new version' }).click();

    await expect(panel.getByRole('button', { name: 'Acme · Frontend', exact: true })).toBeVisible();
    await expect(versionRow(page, 'Acme · Frontend')).toContainText(
      'Identical to the CV on screen.',
    );
    await expect(page.getByTitle('This version has changes that are not stored yet.')).toHaveCount(
      0,
    );

    const withKubernetes = `${SIMPLE_MARKDOWN}\n\n## SKILLS\n\n- Kubernetes`;
    await setMarkdown(page, withKubernetes);
    await expect(
      page.getByTitle('This version has changes that are not stored yet.'),
    ).toBeVisible();
    await expect(versionRow(page, 'Acme · Frontend')).toContainText('kubernetes');

    await panel.getByRole('button', { name: 'Save the changes into this version' }).click();
    await expect(page.getByTitle('This version has changes that are not stored yet.')).toHaveCount(
      0,
    );
    await expect(versionRow(page, 'Acme · Frontend')).toContainText(
      'Identical to the CV on screen.',
    );
    await expect.poll(async () => (await storedVariants(page))[0].markdown).toBe(withKubernetes);

    const withTerraform = `${SIMPLE_MARKDOWN}\n\n## SKILLS\n\n- Terraform`;
    await setMarkdown(page, withTerraform);
    await nameInput.fill('Product · Frontend');
    await panel.getByRole('button', { name: 'Save this CV as a new version' }).click();

    await expect(
      panel.getByRole('button', { name: 'Product · Frontend', exact: true }),
    ).toBeVisible();
    await expect(page.getByTitle('This version has changes that are not stored yet.')).toHaveCount(
      0,
    );
    const acmeRow = versionRow(page, 'Acme · Frontend');
    await expect(acmeRow).toContainText('kubernetes');
    await expect(acmeRow).toContainText('terraform');

    await panel.getByRole('button', { name: 'Acme · Frontend', exact: true }).click();
    await expect(editor(page)).toHaveValue(withKubernetes);
    await expect(page.locator('.cv-page .cv-paper').first()).toContainText('Kubernetes');

    await panel.getByRole('button', { name: 'Rename: Acme · Frontend' }).click();
    const renameInput = panel.locator('li input');
    await renameInput.fill('Acme · Senior');
    await renameInput.press('Enter');
    await expect(panel.getByRole('button', { name: 'Acme · Senior', exact: true })).toBeVisible();

    await panel.getByRole('button', { name: 'Duplicate: Acme · Senior' }).click();
    await expect(
      panel.getByRole('button', { name: 'Acme · Senior (copy)', exact: true }),
    ).toBeVisible();
    await expect.poll(async () => (await storedVariants(page)).length).toBe(3);

    await panel.getByRole('button', { name: 'Delete: Acme · Senior (copy)' }).click();
    await expect(
      panel.getByRole('button', { name: 'Acme · Senior (copy)', exact: true }),
    ).toHaveCount(0);
    await expect.poll(async () => (await storedVariants(page)).length).toBe(2);

    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await page.getByTitle('Versions').click();
    await expect(panel.getByRole('button', { name: 'Acme · Senior', exact: true })).toBeVisible();
    await expect(
      panel.getByRole('button', { name: 'Product · Frontend', exact: true }),
    ).toBeVisible();
  });

  test('links a local Markdown file, writes edits back to it and unlinks it', async ({ page }) => {
    const diskContent = '# Ana from disk\n\n**Frontend Engineer**\n';
    await installLocalFileStub(page, { content: diskContent });
    await gotoApp(page);
    await page.getByTitle('Versions').click();
    const panel = sidebar(page);

    await panel.getByRole('button', { name: 'Link a .md file' }).click();
    await expect(editor(page)).toHaveValue(diskContent);
    await expect.poll(() => page.evaluate(() => window.__localFileStub.openCalls)).toBe(1);
    await expect(panel.getByText('cv.md', { exact: true })).toBeVisible();
    await expect(panel.getByText('saved', { exact: true })).toBeVisible();

    const edited = `${diskContent}\n- Kubernetes\n`;
    await setMarkdown(page, edited);
    await expect(panel.getByText('unsaved changes', { exact: true })).toBeVisible();

    await panel.getByRole('button', { name: 'Write to the file' }).click();
    await expect.poll(() => page.evaluate(() => window.__localFileStub.writes)).toEqual([edited]);
    await expect(panel.getByText('saved', { exact: true })).toBeVisible();
    await expect(panel.getByText('unsaved changes', { exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => window.__localFileStub.saveCalls)).toBe(0);

    const editedAgain = `${edited}- Terraform\n`;
    await setMarkdown(page, editedAgain);
    await editor(page).focus();
    await page.keyboard.press('Control+s');
    await expect
      .poll(() => page.evaluate(() => window.__localFileStub.writes))
      .toEqual([edited, editedAgain]);
    expect(await page.evaluate(() => window.__localFileStub.saveCalls)).toBe(0);

    await panel.getByRole('button', { name: 'Stop using this file' }).click();
    await expect(panel.getByRole('button', { name: 'Link a .md file' })).toBeVisible();
    await expect(panel.getByText('cv.md', { exact: true })).toHaveCount(0);

    const afterUnlink = '# Changed after unlink\n';
    await setMarkdown(page, afterUnlink);
    await editor(page).focus();
    await page.keyboard.press('Control+s');
    await expect
      .poll(() =>
        page.evaluate(() => JSON.parse(localStorage.getItem('downcv_drafts') || '[]').length),
      )
      .toBeGreaterThan(0);
    expect(await page.evaluate(() => window.__localFileStub.writes)).toEqual([edited, editedAgain]);
    expect(await page.evaluate(() => window.__localFileStub.saveCalls)).toBe(0);
  });

  test('reports a write error and succeeds when the file is writable again', async ({ page }) => {
    const diskContent = '# Ana from disk\n';
    await installLocalFileStub(page, { content: diskContent, failWrite: true });
    await gotoApp(page);
    await page.getByTitle('Versions').click();
    const panel = sidebar(page);

    await panel.getByRole('button', { name: 'Link a .md file' }).click();
    await expect(editor(page)).toHaveValue(diskContent);

    await setMarkdown(page, `${diskContent}\n- Retry me\n`);
    await panel.getByRole('button', { name: 'Write to the file' }).click();
    await expect(
      page.getByText('The file could not be read or written. It may be open somewhere else.'),
    ).toBeVisible();
    expect(await page.evaluate(() => window.__localFileStub.writes)).toEqual([]);

    await page.evaluate(() => {
      window.__localFileStub.failWrite = false;
    });
    await panel.getByRole('button', { name: 'Write to the file' }).click();
    await expect
      .poll(() => page.evaluate(() => window.__localFileStub.writes))
      .toEqual([`${diskContent}\n- Retry me\n`]);
  });

  test('ignores a cancelled picker and explains when the browser cannot link files', async ({
    page,
  }) => {
    await installLocalFileStub(page, { content: '# Ana from disk\n' });
    await gotoApp(page);
    await page.getByTitle('Versions').click();
    const panel = sidebar(page);

    await page.evaluate(() => {
      window.showOpenFilePicker = async () => {
        throw Object.assign(new Error('cancelled'), { name: 'AbortError' });
      };
    });
    await panel.getByRole('button', { name: 'Link a .md file' }).click();
    await expect(panel.getByRole('button', { name: 'Link a .md file' })).toBeVisible();
    await expect(
      page.getByText('The file could not be read or written. It may be open somewhere else.'),
    ).toHaveCount(0);

    await removeLocalFileApi(page);
    await page.reload();
    await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
    await page.getByTitle('Versions').click();
    await expect(panel).toContainText('This browser cannot write to a file directly.');
    await expect(panel.getByRole('button', { name: 'Link a .md file' })).toHaveCount(0);
  });
});
