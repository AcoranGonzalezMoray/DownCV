import { describe, expect, it } from 'vitest';
import { parseMarkdownToATS, safeHref } from '../../src/utils/markdownParser';
import { inlineHtml } from '../../src/utils/portfolioExport';
import { generateAtsReport } from '../../src/utils/atsReport';

describe('Markdown rendering security', () => {
  it('strips raw HTML event handlers and scripts from the preview', () => {
    const html = parseMarkdownToATS(
      '<img src=x onerror="alert(1)">\n\n<script>alert(2)</script>\n\n<svg onload="alert(3)"></svg>',
    );

    expect(html).not.toMatch(/onerror|onload|<script|<svg|<img/i);
  });

  it('drops javascript and data links while keeping safe links', () => {
    const html = parseMarkdownToATS(
      '[click](javascript:alert(1)) [data](data:text/html,<script>alert(1)</script>) [ok](https://example.com)',
    );

    expect(html).not.toMatch(/javascript:|data:text\/html/i);
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
  });

  it('allows only safe protocols in href helpers', () => {
    expect(safeHref('https://example.com/a b')).toBe('https://example.com/a%20b');
    expect(safeHref('mailto:ana@example.com')).toBe('mailto:ana@example.com');
    expect(safeHref('javascript:alert(1)')).toBeNull();
    expect(safeHref('data:text/html,hi')).toBeNull();
    expect(safeHref('  JaVaScRiPt:alert(1)')).toBeNull();
  });

  it('neutralizes dangerous links in inline portfolio HTML', () => {
    const html = inlineHtml('[click](javascript:alert(1))');

    expect(html).not.toContain('javascript:');
    expect(html).toContain('click');
  });
});

describe('ATS report security', () => {
  it('escapes numeric and text record fields and stays offline', () => {
    const html = generateAtsReport(
      {
        score: '<img src=x onerror=alert(1)>',
        maxScore: 100,
        grade: '<b>',
        pageCount: '<script>',
        checks: [],
        gaps: [{ lost: '<svg>', title: '<b>x</b>', msg: '<i>y</i>' }],
      },
      { t: null, title: '<script>alert(1)</script>' },
    );

    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('cdn.tailwindcss.com');
    expect(html).not.toContain('fonts.googleapis.com');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('<svg');
  });
});
