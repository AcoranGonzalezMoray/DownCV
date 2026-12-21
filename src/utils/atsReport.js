import { exportFilename } from './exportName';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
const num = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};
const clampPercent = (value) => Math.max(0, Math.min(100, num(value)));

const asciiEntities = (html) =>
  html.replace(/[^\x00-\x7f]/gu, (char) => `&#${char.codePointAt(0)};`);

const safeDate = (value) => {
  const date = value ? new Date(value) : new Date();
  return Number.isNaN(date.getTime()) ? new Date().toLocaleString() : date.toLocaleString();
};

const GRADE_TONE = {
  A: '#34d399',
  B: '#38bdf8',
  C: '#fbbf24',
  D: '#fb923c',
  F: '#f87171',
};

const STYLES = `
  * { box-sizing: border-box; }
  body { margin: 0; background: #020617; color: #e2e8f0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.5; }
  .wrap { max-width: 48rem; margin: 0 auto; padding: 3rem 1.5rem; }
  header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 1.5rem; border-bottom: 1px solid #1e293b; padding-bottom: 1.5rem; }
  h1 { margin: 0; color: #fff; font-size: 1.875rem; letter-spacing: -0.02em; }
  .meta { margin: 0.25rem 0 0; color: #94a3b8; font-size: 0.875rem; }
  .score { display: inline-flex; align-items: baseline; gap: 0.25rem; border: 1px solid currentColor; border-radius: 0.75rem; padding: 0.5rem 1rem; text-align: right; }
  .score strong { font-size: 1.875rem; }
  .score small { color: #94a3b8; font-family: ui-monospace, monospace; }
  main { margin-top: 2rem; display: grid; gap: 2rem; }
  h2 { margin: 0 0 0.5rem; font-size: 0.75rem; letter-spacing: 0.08em; text-transform: uppercase; color: #94a3b8; }
  .gaps h2 { color: #fbbf24; }
  ul { list-style: none; margin: 0; padding: 0; }
  .gaps li { color: #cbd5e1; font-size: 0.875rem; margin: 0.25rem 0; }
  .gaps b { color: #fbbf24; font-family: ui-monospace, monospace; }
  .dims { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.75rem; }
  .dim { border: 1px solid #1e293b; background: #0f172a; border-radius: 0.75rem; padding: 1rem; }
  .dim-head { display: flex; justify-content: space-between; font-size: 0.75rem; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.06em; }
  .track { height: 0.375rem; margin-top: 0.5rem; border-radius: 999px; background: #1e293b; overflow: hidden; }
  .bar { height: 100%; border-radius: 999px; background: #34d399; }
  .bar.warn { background: #fbbf24; }
  .check { display: flex; gap: 0.75rem; align-items: flex-start; padding: 0.5rem 0; border-bottom: 1px solid #1e293b; }
  .check:last-child { border-bottom: 0; }
  .state { width: 1.5rem; flex: none; font-family: ui-monospace, monospace; font-size: 0.75rem; }
  .ok { color: #34d399; }
  .fail { color: #f87171; }
  .check-title { display: block; font-size: 0.875rem; font-weight: 600; color: #f1f5f9; }
  .check-msg { display: block; font-size: 0.75rem; color: #94a3b8; }
  .examples { display: block; margin-top: 0.25rem; font-size: 11px; color: #64748b; }
  .points { margin-left: auto; flex: none; font-family: ui-monospace, monospace; font-size: 0.75rem; color: #94a3b8; }
  footer { margin-top: 3rem; border-top: 1px solid #1e293b; padding-top: 1.5rem; text-align: center; color: #64748b; font-size: 0.75rem; }
  @media print { .wrap { max-width: none; padding: 1rem; } body { background: #fff; color: #111; } h1, .check-title { color: #111; } .dim { background: #f8fafc; } }
`;

export function generateAtsReport(
  record,
  { dimensions = [], t, title = 'ATS report', lang = 'en' } = {},
) {
  const checks = Array.isArray(record?.checks) ? record.checks : [];
  const gaps = Array.isArray(record?.gaps) ? record.gaps : [];
  const max = num(record?.maxScore, 100) || 100;
  const score = num(record?.score, 0);
  const grade = String(record?.grade ?? 'F').slice(0, 2);
  const tone = GRADE_TONE[grade] || GRADE_TONE.F;
  const locale = lang === 'es' ? 'es' : 'en';

  const rows = (list, withPoints) =>
    list
      .map((check) => {
        const pass = Boolean(check?.pass);
        const examples = Array.isArray(check?.examples) ? check.examples : [];
        return `
        <li class="check">
          <span class="state ${pass ? 'ok' : 'fail'}">${pass ? 'OK' : '--'}</span>
          <span>
            <span class="check-title">${escapeHtml(check?.title)}</span>
            <span class="check-msg">${escapeHtml(check?.msg)}</span>
            ${
              examples.length
                ? `<span class="examples">${examples
                    .slice(0, 3)
                    .map((example) => escapeHtml(example))
                    .join(' &middot; ')}</span>`
                : ''
            }
          </span>
          ${
            withPoints ? `<span class="points">${num(check?.points)}/${num(check?.max)}</span>` : ''
          }
        </li>`;
      })
      .join('');

  const dims = dimensions.length
    ? `<div class="dims">
            ${dimensions
              .map((dimension) => {
                const percent = clampPercent(dimension?.percent);
                return `
            <div class="dim">
              <div class="dim-head">
                <span>${escapeHtml(dimension?.id)}</span>
                <span>${percent}%</span>
              </div>
              <div class="track"><div class="bar${percent >= 80 ? '' : ' warn'}" style="width:${percent}%"></div></div>
            </div>`;
              })
              .join('')}
          </div>`
    : '';

  return asciiEntities(`<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
  <title>${escapeHtml(title)} - ${score}/${max}</title>
  <style>${STYLES}</style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>${escapeHtml(title)}</h1>
        <p class="meta">
          ${num(record?.pageCount)} ${escapeHtml(t?.atsPdfPages ?? 'pages')} &middot;
          ${num(record?.wordCount)} ${escapeHtml(t?.atsPdfWords ?? 'words')} &middot;
          ${num(record?.charCount)} ${escapeHtml(t?.atsPdfChars ?? 'characters')}
        </p>
      </div>
      <div class="score" style="color:${tone}">
        <strong>${score}</strong>
        <small>/${max}</small>
        <span>${escapeHtml(grade)}</span>
      </div>
    </header>

    <main>
      ${
        gaps.length
          ? `<section class="gaps">
        <h2>${escapeHtml(t?.atsReportGaps ?? 'What is missing')}</h2>
        <ul>
          ${gaps
            .map(
              (gap) =>
                `<li><b>-${num(gap?.lost)}</b> <strong>${escapeHtml(
                  gap?.title,
                )}</strong>: ${escapeHtml(gap?.msg)}</li>`,
            )
            .join('')}
        </ul>
      </section>`
          : ''
      }

      ${dims}

      <section>
        <h2>${escapeHtml(t?.atsReportChecks ?? 'Every check')}</h2>
        <ul>${rows(checks, true)}</ul>
      </section>
    </main>

    <footer>
      <p>${escapeHtml(safeDate(record?.createdAt))}</p>
      <p>${escapeHtml(t?.atsReportFooter ?? 'Generated with DownCV')}</p>
    </footer>
  </div>
</body>
</html>`);
}

export function downloadAtsReport(record, options = {}) {
  const html = generateAtsReport(record, options);
  const blob = new Blob(['\ufeff', html], { type: 'text/html;charset=utf-8' });
  const filename = exportFilename(options.sourceMarkdown || '', 'html').replace(
    /\.html$/i,
    '-ats.html',
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
