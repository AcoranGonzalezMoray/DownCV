import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
const preview = readFileSync(resolve(process.cwd(), 'src/components/CVPreview.jsx'), 'utf8');
const app = readFileSync(resolve(process.cwd(), 'src/App.jsx'), 'utf8');

const rulesFor = (selector) => {
  const pattern = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/["']/g, '["\']');
  return [...css.matchAll(new RegExp(`([^{}]*${pattern}[^{}]*)\\{([^}]*)\\}`, 'g'))].map(
    (match) => ({ selector: match[1].trim(), body: match[2] }),
  );
};

describe('the space between sections', () => {
  it('hangs from the section heading, which is what the preview renders', () => {
    const [rule] = rulesFor('h3.cv-section-title').filter((entry) =>
      entry.body.includes('--cv-section-gap'),
    );
    expect(rule, 'no rule gives the section heading the section gap').toBeTruthy();
    expect(rule.body).toMatch(/margin-top:\s*var\(--cv-section-gap\)/);
  });

  it('does not depend on a section wrapper the markdown parser never emits', () => {
    expect(css).not.toMatch(/section\.cv-section\s*\{/);
    expect(rulesFor(':has(+ h3.cv-section-title)').length).toBeGreaterThan(0);
  });

  it('is fed by the value the slider moves', () => {
    expect(preview).toMatch(/'--cv-section-gap':\s*`\$\{styles\.sectionGap\}px`/);
    expect(css).toMatch(/--cv-section-gap:\s*16px;/);
  });
});

describe('the sheet of the preview', () => {
  it('has a shadow in light mode strong enough to draw the edge of the page', () => {
    const [rule] = rulesFor('[data-theme="light"] .cv-paper');
    expect(rule, 'no rule gives the sheet a shadow of its own in light mode').toBeTruthy();
    expect(rule.body).toMatch(/box-shadow:/);
    expect(rule.body).not.toMatch(/box-shadow:\s*none/);
  });

  it('prints at the real size, never at the zoom of the pane', () => {
    const printed = css.slice(css.indexOf('@media print'));
    expect(printed).toMatch(/\.cv-paper\s*\{[^}]*zoom:\s*1\s*!important/);
  });

  it('keeps the sheet A4 on every screen, so the measured pages are the printed pages', () => {
    const small = [...css.matchAll(/@media \(max-width: 768px\) \{([\s\S]*?)\n\}/g)].map(
      (match) => match[1],
    );
    expect(small.join('\n')).not.toMatch(/\.cv-paper(?![\w-])[^}]*width:/);

    const [sheet] = rulesFor('.cv-paper').filter((entry) => entry.selector.trim() === '.cv-paper');
    expect(sheet.body).toMatch(/width:\s*210mm/);

    const [measure] = rulesFor('.cv-paper-measure').filter(
      (entry) => entry.selector.trim() === '.cv-paper-measure',
    );
    expect(
      measure.body,
      'the hidden sheet must measure at the width of the printed one',
    ).not.toMatch(/width:/);
  });

  it('keeps the left half of the zoomed sheet reachable', () => {
    const rules = rulesFor('.cv-paper-container').filter(
      (entry) => entry.selector.trim() === '.cv-paper-container',
    );
    expect(
      rules.some((entry) => entry.body.includes('justify-content: safe center')),
      'the pane must centre the sheet safely, or the overflow to the left is unreachable',
    ).toBe(true);
    expect(preview).not.toMatch(/cv-paper-container[^"']*justify-center/);
  });

  it('prints every sheet, because the app shell cannot clip the stack', () => {
    const printed = css.slice(css.indexOf('@media print'));
    const [rule] = rulesFor('.app-shell,');
    expect(rule, 'no print rule releases the app shell').toBeTruthy();
    expect(rule.body).toMatch(/height:\s*auto\s*!important/);
    expect(rule.body).toMatch(/overflow:\s*visible\s*!important/);
    expect(printed).toMatch(/\.app-main/);
    expect(printed).toMatch(/\.app-preview-body/);
    expect(app).toMatch(/app-shell/);
    expect(preview).toMatch(/app-preview-body/);
  });

  it('takes the accent colour from the style panel, using the name the sheet reads', () => {
    expect(preview).toMatch(/'--cv-paper-primary':\s*styles\.primaryColor/);
    expect(preview).toMatch(/'--cv-paper-text':\s*styles\.textColor/);
    expect(preview).toMatch(/'--cv-paper-subtext':\s*styles\.subtextColor/);
    expect(css).toMatch(/color:\s*var\(--cv-paper-primary\)/);
  });

  it('draws the minimalist heading with the thinnest rule of every option', () => {
    const widthOf = (selector) => Number(/([\d.]+)px/.exec(rulesFor(selector)[0].body)[1]);
    const widths = [
      widthOf('.border-style-minimal h3.cv-section-title'),
      widthOf('.border-style-line h3.cv-section-title'),
      widthOf('.border-style-double h3.cv-section-title'),
      widthOf('.border-style-thick-left h3.cv-section-title'),
    ];

    expect(widths.every((width) => Number.isInteger(width))).toBe(true);
    expect(widths[0]).toBeLessThan(widths[1]);
    expect(widths[0]).toBeLessThan(widths[2]);
    expect(widths[0]).toBeLessThan(widths[3]);
    expect(Math.min(...widths)).toBe(widths[0]);
    expect(preview).toMatch(/'--cv-paper-border':\s*`color-mix/);
  });
});

describe('the bar of actions', () => {
  it('keeps every label on one line, so the bar does not grow a second row', () => {
    const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));

    const classes = [
      ...header.matchAll(/<button[\s\S]*?className=(?:"([^"]*)"|\{`([^`]*)`\})/g),
    ].map((match) => match[1] || match[2] || '');
    expect(classes.length).toBeGreaterThan(4);
    const wrapped = classes.filter((value) => !value.includes('whitespace-nowrap'));
    expect(wrapped, `these topbar buttons may wrap: ${wrapped.join(' | ')}`).toHaveLength(0);
  });

  it('drops the text of the quietest controls before it drops the controls', () => {
    expect(app).toMatch(/className="hidden laptop:inline">\{t\.stylesTab\}/);
    expect(app).toMatch(/className="hidden laptop:inline">\{t\.importTitle\}/);
  });

  it('keeps the switch in the flow, so it can never land on the tabs', () => {
    const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));

    expect(header).not.toMatch(/absolute/);
    expect(header).toMatch(/flex-wrap/);
    expect(header).toMatch(/switchCentered \? 'topbar-switch-centered' : ''/);
  });

  it('gives the three views the same width, which is what puts the middle one in the middle', () => {
    const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));

    expect(header).toMatch(/grid-cols-3 items-center/);

    const [, viewButton] = /<button[\s\S]*?className=\{`([^`]*)`\}/.exec(header).slice(0, 2) || [];
    expect(viewButton).toMatch(/justify-center/);
    expect(viewButton).toMatch(/whitespace-nowrap/);
  });

  it('lets the bar grow a second row instead of clipping on narrow screens', () => {
    const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));
    expect(header).toMatch(/min-h-14/);
    expect(header).toMatch(/flex-wrap/);

    const sidebar = [...css.matchAll(/^\.app-sidebar \{([^}]*)\}/gm)].map((m) => m[1]);
    expect(sidebar.some((body) => body.includes('width: var(--app-sidebar-width)'))).toBe(true);
    const root = css.slice(css.indexOf(':root'), css.indexOf('}', css.indexOf(':root')));
    expect(root).toMatch(/--app-sidebar-width:\s*20rem/);
  });

  it('centres the switch on the panes only through the measured class', () => {
    const [rule] = [...css.matchAll(/^\.topbar-switch-centered \{([^}]*)\}/gm)].map((m) => m[1]);
    expect(rule, 'missing .topbar-switch-centered rule').toBeTruthy();
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/left:\s*calc\(50% - var\(--app-sidebar-width\) \/ 2\)/);
    expect(rule).toMatch(/transform:\s*translate\(-50%, -50%\)/);
  });

  it('declares the laptop range once, in the theme, with no hard-coded width left', () => {
    const theme = css.slice(css.indexOf('@theme'), css.indexOf('}', css.indexOf('@theme')));
    expect(theme, 'the theme must own the laptop breakpoint').toMatch(
      /--breakpoint-laptop:\s*\d+px/,
    );
    expect(theme).not.toMatch(/1700px/);
    expect(css, 'the hard-coded big-screen media query must be gone').not.toMatch(
      /min-width:\s*1700px/,
    );
    expect(css, 'only the measured class may position the switch').not.toMatch(
      /\.topbar-switch\s*\{[^}]*position:\s*absolute/,
    );
    expect(app, 'every quiet label must use the shared breakpoint').not.toMatch(/min-\[\d+px\]/);
    expect(preview).not.toMatch(/min-\[\d+px\]/);
  });

  it('always names the three views, since the switch is the primary navigation', () => {
    const header = app.slice(app.indexOf('<header'), app.indexOf('</header>'));
    expect(header).toMatch(/<span className="inline">\{v\.label\}<\/span>/);
    expect(header).not.toMatch(/hidden laptop:inline">\{v\.label\}/);
  });
});

describe('focus visibility and text contrast', () => {
  const block = (selector) => {
    const start = css.indexOf(selector);
    return css.slice(start, css.indexOf('}', start));
  };
  const token = (blockText, name) => {
    const match = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(blockText);
    return match ? match[1].toLowerCase() : null;
  };
  const luminance = (hex) => {
    const channels = [1, 3, 5].map((index) => {
      const value = Number.parseInt(hex.slice(index, index + 2), 16) / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const contrast = (foreground, background) => {
    const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
  };

  it('shows a visible outline for keyboard focus everywhere, even on the sheet', () => {
    expect(css).toMatch(
      /(^|\n):focus-visible\s*\{[^}]*outline:\s*2px solid var\(--ui-accent-text\)/,
    );
    expect(css).toMatch(/\.cv-paper h3\.cv-section-handle:focus-visible\s*\{/);
  });

  it('keeps secondary, muted, accent and inverse text at AA contrast in dark mode', () => {
    const dark = block("[data-theme='dark']");
    const background = '#111111';
    expect(contrast(token(dark, '--ui-text-secondary'), background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(dark, '--ui-text-tertiary'), '#1e1e1e')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(dark, '--ui-text-muted'), '#1e1e1e')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(dark, '--ui-accent-text'), background)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(token(dark, '--ui-text-inverse'), token(dark, '--ui-accent')),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(token(dark, '--ui-text-inverse'), token(dark, '--ui-accent-hover')),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps secondary, muted and accent text at AA contrast in light mode', () => {
    const lightStart = css.indexOf('--ui-bg-primary', css.indexOf("[data-theme='light']"));
    const light = css.slice(lightStart, css.indexOf('}', lightStart));
    expect(contrast(token(light, '--ui-text-secondary'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(light, '--ui-text-tertiary'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(light, '--ui-text-muted'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token(light, '--ui-accent-text'), '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(token(light, '--ui-text-inverse'), token(light, '--ui-accent')),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(token(light, '--ui-text-inverse'), token(light, '--ui-accent-hover')),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
