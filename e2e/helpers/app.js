import { expect } from '@playwright/test';

export const APP_ORIGIN = 'http://127.0.0.1:4173';

export const SIMPLE_MARKDOWN = `# E2E Tester

**Engineer**

## SUMMARY

Engineer focused on reliable web platforms.

## EXPERIENCE

### Acme Corp

- Built APIs reaching 99% uptime.

## EDUCATION

BSc Computer Science`;

export const XSS_MARKDOWN = `# XSS Tester

**Engineer**

<img src=x onerror="window.__xss=1">
<script>window.__xss=2</script>
[click](javascript:window.__xss=3)

## EXPERIENCE

- Built **safe** apps.`;

export const REORDER_MARKDOWN = `# Reorder Tester

**Engineer**

## SUMMARY

Summary text.

## EXPERIENCE

- Built APIs.

## EDUCATION

BSc Computer Science.`;

export async function setupPage(
  page,
  { lang = 'en', theme = 'dark', tourDone = true, storage = {}, printStub = false } = {},
) {
  await page.addInitScript(
    ({ lang, theme, tourDone, storage, printStub }) => {
      try {
        if (localStorage.getItem('__downcv_e2e_bootstrapped') !== 'true') {
          localStorage.clear();
          localStorage.setItem('downcv_lang', lang);
          localStorage.setItem('downcv_theme', theme);
          if (tourDone) {
            localStorage.setItem('downcv_tour_done', 'true');
          }
          for (const [key, value] of Object.entries(storage)) {
            localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
          }
          localStorage.setItem('__downcv_e2e_bootstrapped', 'true');
        }
      } catch {
        // Storage may be unavailable in opaque contexts; the app still renders.
      }
      if (printStub) {
        window.__printCalls = 0;
        window.print = () => {
          window.__printCalls += 1;
        };
      }
    },
    { lang, theme, tourDone, storage, printStub },
  );

  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return route.continue();
    }
    const parsed = new URL(url);
    if (parsed.origin === APP_ORIGIN && !parsed.pathname.startsWith('/api/')) {
      return route.continue();
    }
    return route.abort();
  });
}

export async function gotoApp(page) {
  await page.goto('/');
  await expect(page.locator('.cv-page .cv-paper').first()).toBeVisible();
}

export function editor(page) {
  return page.getByRole('textbox', { name: 'Markdown Editor' });
}

export async function setMarkdown(page, text) {
  const textarea = editor(page);
  await textarea.fill(text);
  await expect(textarea).toHaveValue(text);
}

export async function openExportMenu(page) {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await expect(page.getByRole('menu', { name: 'Export' })).toBeVisible();
}

export async function startExport(page, itemName) {
  await openExportMenu(page);
  const item = page.getByRole('menuitem', { name: itemName });
  const [download] = await Promise.all([page.waitForEvent('download'), item.click()]);
  return download;
}

export async function installLocalFileStub(
  page,
  { content = '# Ana from disk\n', name = 'cv.md', failWrite = false } = {},
) {
  await page.addInitScript(
    ({ initialContent, fileName, shouldFail }) => {
      const state = {
        content: initialContent,
        name: fileName,
        writes: [],
        openCalls: 0,
        saveCalls: 0,
        failWrite: shouldFail,
      };
      window.__localFileStub = state;
      window.FileSystemFileHandle = function FileSystemFileHandle() {};
      window.showOpenFilePicker = async () => {
        state.openCalls += 1;
        return [
          {
            name: fileName,
            getFile: async () => ({ text: async () => state.content }),
            createWritable: async () => {
              if (state.failWrite) {
                throw new Error('disk error');
              }
              let buffer = '';
              return {
                write: async (chunk) => {
                  buffer += chunk;
                },
                close: async () => {
                  state.writes.push(buffer);
                  state.content = buffer;
                },
              };
            },
          },
        ];
      };
      window.showSaveFilePicker = async () => {
        state.saveCalls += 1;
        return null;
      };
    },
    { initialContent: content, fileName: name, shouldFail: failWrite },
  );
}

export async function removeLocalFileApi(page) {
  await page.addInitScript(() => {
    for (const key of ['showOpenFilePicker', 'showSaveFilePicker', 'FileSystemFileHandle']) {
      try {
        Object.defineProperty(window, key, { value: undefined, configurable: true });
      } catch {
        // Ignore non-configurable properties; the supported check reads them anyway.
      }
    }
  });
}
