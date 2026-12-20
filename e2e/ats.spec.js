import { test, expect } from '@playwright/test';
import { editor, gotoApp, setMarkdown, setupPage } from './helpers/app.js';

const ONE_FIX_MARKDOWN = `# Riley ATS

## EXPERIENCE

### Acme Corp

- Led migration of billing APIs serving 2 million requests per day.
- Cut deploy time by 45% across 12 services.

## EDUCATION

BSc Computer Science

## SKILLS

React, TypeScript, Node.js`;

const TWO_FIXES_MARKDOWN = `# Quinn Bare

## EXPERIENCE

### Acme Corp

- Built APIs serving 2 million requests per day.
- Cut deploy time by 45% across 12 services.`;

const HISTORY_MARKDOWN = `# Skyler History

skyler.history@example.com | +1 555 010 6000 | linkedin.com/in/skyler-history

## SUMMARY

Frontend engineer with 6 years building accessible React applications.

## EXPERIENCE

### Acme Corp

- Built design systems used by 40 engineers and cut page load time by 35%.

## EDUCATION

BSc Computer Science

## SKILLS

React, TypeScript, CSS`;

const LONG_MARKDOWN = `# Morgan Long

morgan.long@example.com | +1 555 010 7777 | linkedin.com/in/morganlong

## SUMMARY

Platform engineer with ten years of experience building reliable services and developer tooling for product teams.

## EXPERIENCE

### Acme Corp

${Array.from(
  { length: 52 },
  (_, index) =>
    `- Led initiative ${index + 1} that reduced latency by ${index + 5}% across ${index + 2} services and improved reliability for ${index + 3} teams.`,
).join('\n')}

## EDUCATION

BSc Computer Science

## SKILLS

React, TypeScript, Node.js, PostgreSQL, Kubernetes`;

const sidebar = (page) => page.locator('[data-tour="sidebar"]');
const historySection = (page) =>
  sidebar(page).locator('section').filter({ hasText: 'Evaluation history' });
const historyButtons = (page) => historySection(page).locator('li > button[aria-expanded]');

const openAts = async (page) => {
  await page.getByTitle('ATS Score').click();
  await expect(
    sidebar(page).getByRole('heading', { name: 'ATS Score of the Real PDF' }),
  ).toBeVisible();
};

const evaluate = async (page) => {
  await sidebar(page).getByRole('button', { name: 'Evaluate', exact: true }).click();
  await expect(sidebar(page).getByRole('button', { name: 'Download report' })).toBeVisible({
    timeout: 30_000,
  });
};

test.describe('ATS evaluation actions', () => {
  test.beforeEach(async ({ page }) => {
    await setupPage(page);
    await gotoApp(page);
  });

  test('evaluates the real PDF, applies one check fix and re-scores the history', async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await setMarkdown(page, ONE_FIX_MARKDOWN);
    await openAts(page);

    await expect(sidebar(page)).toContainText('No evaluations yet.');
    await evaluate(page);

    const addContact = sidebar(page).getByRole('button', { name: 'Add contact block' });
    await expect(addContact).toBeVisible();
    await expect(
      sidebar(page).getByRole('button', { name: /Fix all \d+ safe issues/ }),
    ).toHaveCount(0);
    await expect(historyButtons(page)).toHaveCount(1);

    await addContact.click();

    await expect(editor(page)).toHaveValue(/email@example\.com/);
    await expect(editor(page)).toHaveValue(/\+1 555 000 0000/);
    await expect(editor(page)).toHaveValue(/linkedin\.com\/in\/username/);

    await expect(historyButtons(page)).toHaveCount(2, { timeout: 30_000 });
    await expect(addContact).toHaveCount(0);
    await expect
      .poll(() =>
        page.evaluate(
          () => JSON.parse(localStorage.getItem('downcv_ats_pdf_history') || '[]').length,
        ),
      )
      .toBe(2);
  });

  test('applies every safe fix at once with a single re-score', async ({ page }) => {
    test.setTimeout(60_000);
    await setMarkdown(page, TWO_FIXES_MARKDOWN);
    await openAts(page);
    await evaluate(page);

    const fixAll = sidebar(page).getByRole('button', { name: /Fix all 2 safe issues/ });
    await expect(fixAll).toBeVisible();
    await fixAll.click();

    await expect(editor(page)).toHaveValue(/email@example\.com/);
    await expect(editor(page)).toHaveValue(/linkedin\.com\/in\/username/);
    await expect(editor(page)).toHaveValue(/## PROFESSIONAL SUMMARY/);

    await expect(historyButtons(page)).toHaveCount(2, { timeout: 30_000 });
    await expect(
      sidebar(page).getByRole('button', { name: /Fix all \d+ safe issues/ }),
    ).toHaveCount(0);
  });

  test('fits a multi-page CV to one page and reverts the layout change', async ({ page }) => {
    test.setTimeout(90_000);
    await setMarkdown(page, LONG_MARKDOWN);
    await openAts(page);
    await evaluate(page);

    const fitButton = sidebar(page).getByRole('button', { name: /Fit on one page/ });
    await expect(fitButton).toBeVisible();
    await fitButton.click();

    const revertButton = sidebar(page).getByRole('button', { name: 'Undo layout change' });
    await expect(revertButton).toBeVisible({ timeout: 60_000 });
    await expect.poll(() => historyButtons(page).count(), { timeout: 60_000 }).toBeGreaterThan(1);

    await revertButton.click();
    await expect(revertButton).toHaveCount(0);
    await expect(
      sidebar(page).getByText(
        'Layout or styles changed since this evaluation. Run it again to score the current PDF.',
      ),
    ).toBeVisible();
  });

  test('detects stale evaluations and compares two runs in the history', async ({ page }) => {
    test.setTimeout(90_000);
    await setMarkdown(page, HISTORY_MARKDOWN);
    await openAts(page);
    await evaluate(page);

    const updated = `${HISTORY_MARKDOWN}

## PROJECTS

- Kubernetes migration platform for 40 engineers.`;
    await setMarkdown(page, updated);
    await expect(
      sidebar(page).getByText(
        'The CV changed since this evaluation. Run it again to refresh the score.',
      ),
    ).toBeVisible();

    await sidebar(page).getByRole('button', { name: 'Evaluate', exact: true }).click();
    await expect(historyButtons(page)).toHaveCount(2, { timeout: 30_000 });
    await expect(
      sidebar(page).getByText(
        'The CV changed since this evaluation. Run it again to refresh the score.',
      ),
    ).toHaveCount(0);

    await historyButtons(page).first().click();
    const compare = sidebar(page).getByRole('button', { name: 'Compare with previous' });
    await expect(compare).toBeVisible();
    await compare.click();
    await expect(sidebar(page).getByText(/\+\d+ added/)).toBeVisible();
    await expect(sidebar(page).locator('pre span').filter({ hasText: 'Kubernetes' })).toBeVisible();

    await page.getByTitle('Styles').click();
    const sliders = sidebar(page).locator('input[type="range"]');
    await sliders.first().focus();
    await page.keyboard.press('ArrowRight');
    await openAts(page);
    await expect(
      sidebar(page).getByText(
        'Layout or styles changed since this evaluation. Run it again to score the current PDF.',
      ),
    ).toBeVisible();
  });
});
