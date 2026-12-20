import { test, expect } from '@playwright/test';
import { gotoApp, setMarkdown, setupPage, SIMPLE_MARKDOWN } from './helpers/app.js';

const sidebar = (page) => page.locator('[data-tour="sidebar"]');

test.describe('Styles panel', () => {
  test('switches presets, tunes typography, color, borders, bullets and spacing, then resets', async ({
    page,
  }) => {
    await setupPage(page);
    await gotoApp(page);
    await setMarkdown(page, SIMPLE_MARKDOWN);

    const panel = sidebar(page);
    await expect(panel.getByRole('heading', { name: 'ATS Customization' })).toBeVisible();

    const paper = page.locator('.cv-page .cv-paper').first();
    const paperStyle = () =>
      paper.evaluate((element) => ({
        font: element.style.getPropertyValue('--cv-font-family'),
        size: element.style.getPropertyValue('--cv-font-size'),
        lineHeight: element.style.getPropertyValue('--cv-line-height'),
        primary: element.style.getPropertyValue('--cv-paper-primary'),
        bullet: element.style.getPropertyValue('--cv-bullet-style'),
        marginY: element.style.getPropertyValue('--cv-margin-y'),
      }));
    const customized = panel.getByText(
      'The layout no longer matches any preset: the sliders have the last word.',
    );

    await expect(paper).toHaveClass(/border-style-line/);
    await expect(customized).toBeVisible();

    const serif = panel.getByRole('button', { name: /Serif Premium/ });
    await expect(serif).toHaveAttribute('aria-pressed', 'false');
    await serif.click();
    await expect(serif).toHaveAttribute('aria-pressed', 'true');
    await expect(paper).toHaveClass(/border-style-double/);
    await expect(customized).toHaveCount(0);
    expect(await paperStyle()).toMatchObject({
      font: "'Merriweather', serif",
      size: '12.5px',
      lineHeight: '1.55',
      primary: '#881337',
      bullet: "'• '",
      marginY: '28px',
    });

    const selects = panel.locator('select');
    await selects.nth(0).selectOption("'Lora', serif");
    await expect(serif).toHaveAttribute('aria-pressed', 'false');
    await expect(customized).toBeVisible();
    expect((await paperStyle()).font).toBe("'Lora', serif");

    await panel.getByTitle('Emerald').click();
    expect((await paperStyle()).primary).toBe('#064e3b');

    await selects.nth(1).selectOption('badge');
    await expect(paper).toHaveClass(/border-style-badge/);

    await selects.nth(2).selectOption('-');
    expect((await paperStyle()).bullet).toBe("'- '");

    const sliders = panel.locator('input[type="range"]');
    await sliders.nth(0).focus();
    await page.keyboard.press('ArrowRight');
    expect((await paperStyle()).size).toBe('13px');

    await sliders.nth(2).focus();
    await page.keyboard.press('ArrowRight');
    expect((await paperStyle()).marginY).toBe('30px');
    await expect(customized).toBeVisible();

    await panel.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(paper).toHaveClass(/border-style-line/);
    expect(await paperStyle()).toMatchObject({
      font: "'Inter', sans-serif",
      size: '13px',
      lineHeight: '1.48',
      primary: '#1e293b',
      bullet: "'• '",
      marginY: '24px',
    });
    await expect(panel.locator('button[aria-pressed="true"]')).toHaveCount(0);
  });
});
