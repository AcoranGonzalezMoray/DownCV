import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';
import { editor, gotoApp, setupPage } from './helpers/app.js';

const CANDIDATE_FIXTURE = fileURLToPath(new URL('./fixtures/candidate.txt', import.meta.url));
const PDF_FIXTURE = fileURLToPath(new URL('./fixtures/candidate.pdf', import.meta.url));
const DOCX_FIXTURE = fileURLToPath(new URL('./fixtures/candidate.docx', import.meta.url));
const JSON_FIXTURE = fileURLToPath(new URL('./fixtures/candidate.json', import.meta.url));
const BLANK_PDF_FIXTURE = fileURLToPath(new URL('./fixtures/blank.pdf', import.meta.url));

test.describe('CV import', () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);
  });

  test('imports a text fixture, shows a preview and can be undone', async ({ page }) => {
    const original = await editor(page).inputValue();
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();

    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await expect(dialog).toBeVisible();
    await dialog.locator('input[type="file"]').setInputFiles(CANDIDATE_FIXTURE);
    await expect(dialog).toContainText('Jane Doe');
    await expect(dialog).toContainText('jane.doe@example.com');
    await expect(dialog.getByRole('button', { name: 'Import', exact: true })).toBeEnabled();

    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(dialog).toBeHidden();
    const textarea = editor(page);
    await expect(textarea).toHaveValue(/Jane Doe/);
    await expect(textarea).toHaveValue(/Acme Corp/);
    await expect(textarea).not.toHaveValue(original);

    await textarea.focus();
    await page.keyboard.press('Control+z');
    await expect(textarea).toHaveValue(original);
  });

  test('converts pasted text and imports it after confirmation', async ({ page }) => {
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('details summary').click();
    const pasteArea = dialog.getByPlaceholder(
      'Paste here the text of your CV, or drop a PDF, DOCX, TXT or MD file above.',
    );
    await pasteArea.fill(
      'Alex Rivera\nalex@example.com\n\nSKILLS\nReact, TypeScript\n\nEXPERIENCE\nAcme Corp',
    );
    await dialog.getByRole('button', { name: 'Convert the text' }).click();
    await expect(dialog).toContainText('Alex Rivera');
    await expect(dialog).toContainText('alex@example.com');

    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toHaveValue(/Alex Rivera/);
    await expect(editor(page)).toHaveValue(/- React/);
    await expect(editor(page)).toHaveValue(/- TypeScript/);
  });

  test('reads the text layer of a real PDF and imports it', async ({ page }) => {
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('input[type="file"]').setInputFiles(PDF_FIXTURE);

    await expect(dialog).toContainText('Elena PDF');
    await expect(dialog).toContainText('elena.pdf@example.com');
    await expect(dialog).toContainText('EXPERIENCE · 3');

    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(dialog).toBeHidden();
    const textarea = editor(page);
    await expect(textarea).toHaveValue(/Elena PDF/);
    await expect(textarea).toHaveValue(/## EXPERIENCE/);
    await expect(textarea).toHaveValue(/Acme PDF Corp/);
    await expect(textarea).toHaveValue(/Built design systems used by 40 engineers\./);
  });

  test('reads a real DOCX file and imports it', async ({ page }) => {
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('input[type="file"]').setInputFiles(DOCX_FIXTURE);

    await expect(dialog).toContainText('Dana DOCX');
    await expect(dialog).toContainText('dana.docx@example.com');

    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(dialog).toBeHidden();
    const textarea = editor(page);
    await expect(textarea).toHaveValue(/Dana DOCX/);
    await expect(textarea).toHaveValue(/Backend engineer focused on reliable APIs\./);
    await expect(textarea).toHaveValue(/Acme DOCX/);
  });

  test('converts a JSON Resume file into the Markdown CV', async ({ page }) => {
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('input[type="file"]').setInputFiles(JSON_FIXTURE);

    await expect(dialog).toContainText('Noah JSON');
    await expect(dialog).toContainText('noah.json@example.com');

    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(dialog).toBeHidden();
    const textarea = editor(page);
    await expect(textarea).toHaveValue(/# Noah JSON/);
    await expect(textarea).toHaveValue(/Platform Engineer/);
    await expect(textarea).toHaveValue(/Acme JSON/);
    await expect(textarea).toHaveValue(/Kubernetes/);
  });

  test('reports a PDF with no text layer instead of importing an empty CV', async ({ page }) => {
    const original = await editor(page).inputValue();
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('input[type="file"]').setInputFiles(BLANK_PDF_FIXTURE);

    await expect(dialog).toContainText('No text could be read from that file.');
    await expect(dialog.getByRole('button', { name: 'Import', exact: true })).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toHaveValue(original);
  });

  test('reports a damaged DOCX instead of crashing', async ({ page }) => {
    const original = await editor(page).inputValue();
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'damaged.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: Buffer.from('this is not a zip archive'),
    });

    await expect(dialog).toContainText(
      'The file could not be read. It may be encrypted or damaged.',
    );
    await expect(dialog.getByRole('button', { name: 'Import', exact: true })).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toHaveValue(original);
  });

  test('shows an error for unsupported files and leaves the CV untouched', async ({ page }) => {
    const original = await editor(page).inputValue();
    await page.getByRole('button', { name: 'Import CV', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Import CV' });
    await dialog.locator('input[type="file"]').setInputFiles({
      name: 'resume.exe',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from('not a cv'),
    });
    await expect(dialog).toContainText(
      'That file type is not supported. Use PDF, DOCX, TXT or MD.',
    );
    await expect(dialog.getByRole('button', { name: 'Import', exact: true })).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toHaveValue(original);
  });
});
