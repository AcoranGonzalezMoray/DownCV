import { test, expect } from '@playwright/test';
import { editor, gotoApp, setMarkdown, setupPage } from './helpers/app.js';

const AI_MARKDOWN = `# Aria AI

aria.ai@example.com | +1 555 010 8080 | linkedin.com/in/aria-ai

## SUMMARY

Frontend engineer focused on accessible interfaces.

## EXPERIENCE

### Acme Corp

- Helped with the checkout redesign for returning customers.

## EDUCATION

BSc Computer Science

## SKILLS

React, TypeScript, CSS`;

const AI_ENDPOINT = 'http://localhost:11434/v1/chat/completions';

const aiStorage = {
  downcv_ai_settings: {
    enabled: true,
    endpoint: AI_ENDPOINT,
    model: 'llama3',
    apiKey: 'test-key',
  },
};

async function selectBulletText(page) {
  const bullet = page
    .locator('.cv-page .cv-paper li')
    .filter({ hasText: 'Helped with the checkout redesign for returning customers.' });
  await expect(bullet).toBeVisible();
  const box = await bullet.boundingBox();
  await page.mouse.move(box.x + 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2, { steps: 12 });
  await page.mouse.up();
}

test.describe('AI rewrite in the preview', () => {
  test('rewrites real selected text with a local suggestion and supports undo', async ({
    page,
  }) => {
    await setupPage(page, { storage: aiStorage });
    await gotoApp(page);
    await setMarkdown(page, AI_MARKDOWN);

    await expect(page.getByText('Select text in the preview to format it')).toBeVisible();
    await selectBulletText(page);
    await expect(page.getByText(/^Selected: \d+ chars$/)).toBeVisible();

    const improve = page.getByRole('button', { name: 'Improve with AI' });
    await expect(improve).toBeEnabled();
    await improve.click();

    const dialog = page.getByRole('dialog', { name: 'Same meaning, stronger words' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(
      'Helped with the checkout redesign for returning customers.',
    );

    await dialog.getByRole('button', { name: /Spearheaded the checkout redesign/ }).click();
    await expect(dialog).toBeHidden();

    await expect(editor(page)).toHaveValue(
      /- Spearheaded the checkout redesign for returning customers\. \(improving performance by 25%\)/,
    );
    await expect(editor(page)).not.toHaveValue(/Helped with the checkout redesign/);

    await editor(page).focus();
    await page.keyboard.press('Control+z');
    await expect(editor(page)).toHaveValue(
      /Helped with the checkout redesign for returning customers\./,
    );
  });

  test('generates wording with the configured local endpoint, shows errors and applies the result', async ({
    page,
  }) => {
    const requests = [];
    let failNext = true;
    await setupPage(page, { storage: aiStorage });
    await page.route(AI_ENDPOINT, async (route) => {
      const request = route.request();
      requests.push({
        body: request.postDataJSON(),
        authorization: request.headers().authorization,
      });
      if (failNext) {
        failNext = false;
        await route.fulfill({
          status: 503,
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({ error: 'unavailable' }),
        });
        return;
      }
      await route.fulfill({
        status: 200,
        headers: {
          'content-type': 'application/json',
          'access-control-allow-origin': '*',
        },
        body: JSON.stringify({
          choices: [
            {
              message: { content: '"Architected the checkout redesign for returning customers."' },
            },
          ],
        }),
      });
    });

    await gotoApp(page);
    await setMarkdown(page, AI_MARKDOWN);
    await selectBulletText(page);
    await page.getByRole('button', { name: 'Improve with AI' }).click();

    const dialog = page.getByRole('dialog', { name: 'Same meaning, stronger words' });
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Generate with Ollama' }).click();

    await expect(dialog).toContainText('The local model did not answer.');
    await expect.poll(() => requests.length).toBe(1);

    await dialog.getByRole('button', { name: 'Generate with Ollama' }).click();
    const generated = dialog.getByRole('button', {
      name: 'Architected the checkout redesign for returning customers.',
      exact: true,
    });
    await expect(generated).toBeVisible();
    await expect.poll(() => requests.length).toBe(2);

    expect(requests[0].body.model).toBe('llama3');
    expect(requests[0].authorization).toBe('Bearer test-key');
    expect(requests[0].body.messages.at(-1).content).toContain(
      'Helped with the checkout redesign for returning customers.',
    );

    await generated.click();
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toHaveValue(
      /- Architected the checkout redesign for returning customers\.\n/,
    );
    await expect(editor(page)).not.toHaveValue(/Helped with the checkout redesign/);
    await expect(editor(page)).not.toHaveValue(/"Architected/);
  });

  test('closes the rewrite popover with Escape without touching the CV', async ({ page }) => {
    await setupPage(page, { storage: aiStorage });
    await gotoApp(page);
    await setMarkdown(page, AI_MARKDOWN);

    await selectBulletText(page);
    await page.getByRole('button', { name: 'Improve with AI' }).click();
    const dialog = page.getByRole('dialog', { name: 'Same meaning, stronger words' });
    await expect(dialog).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(editor(page)).toHaveValue(AI_MARKDOWN);
  });
});
