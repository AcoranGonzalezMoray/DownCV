import { exportFilename } from './exportName';
import { safeHref } from './markdownParser';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);

const CODE_PLACEHOLDER = 'CODE';

const SPACER_RE = /^(?:<br\s*\/?>|<hr\s*\/?>|\s|[-*_=])+$/i;

export function inlineHtml(markdown = '') {
  let html = escapeHtml(markdown).replace(/`([^`]+)`/g, `${CODE_PLACEHOLDER}$1${CODE_PLACEHOLDER}`);
  html = html
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong class="font-semibold text-white">$1</strong>')
    .replace(/__([^_\n]+)__/g, '<span class="underline">$1</span>')
    .replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_\n]+)_/g, '$1<em>$2</em>')
    .replace(/~~([^~\n]+)~~/g, '<s>$1</s>')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label, rawHref) => {
      const href = safeHref(rawHref.replace(/&amp;/g, '&'));
      if (!href) {
        return label;
      }
      return `<a href="${escapeHtml(href)}" class="text-cyan-400 hover:underline" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
  html = html.replace(/\*\*/g, '').replace(/__/g, '');
  return html.replace(
    new RegExp(`${CODE_PLACEHOLDER}([^]+)${CODE_PLACEHOLDER}`, 'g'),
    '<code class="rounded bg-slate-900 px-1 py-0.5 text-xs text-cyan-300">$1</code>',
  );
}

const asciiEntities = (html) =>
  html.replace(/[^\x00-\x7f]/gu, (char) => `&#${char.codePointAt(0)};`);

const STYLES = `
  * { box-sizing: border-box; }
  html { scroll-behavior: smooth; }
  body { margin: 0; background: #020617; color: #e2e8f0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.6; }
  a { color: #22d3ee; text-decoration: none; }
  a:hover { text-decoration: underline; }
  .wrap { max-width: 56rem; margin: 0 auto; padding: 4rem 1.5rem; }
  header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1.5rem; padding-bottom: 2.5rem; border-bottom: 1px solid #1e293b; }
  h1 { margin: 0; color: #fff; font-size: clamp(2.25rem, 6vw, 3rem); line-height: 1.1; letter-spacing: -0.03em; }
  .headline { margin: 0.5rem 0 0; color: #22d3ee; font-size: 1.25rem; font-weight: 500; }
  .contacts { display: flex; flex-wrap: wrap; gap: 0.5rem 1.25rem; margin-top: 1rem; color: #94a3b8; font-size: 0.875rem; }
  .available { display: inline-flex; align-items: center; gap: 0.5rem; border: 1px solid #065f46; border-radius: 999px; padding: 0.35rem 0.8rem; background: #022c22; color: #34d399; font-size: 0.75rem; font-weight: 600; }
  main { margin-top: 1rem; }
  section { margin-top: 3rem; }
  h2 { display: flex; align-items: center; gap: 0.5rem; margin: 0 0 1.25rem; padding-bottom: 0.75rem; border-bottom: 1px solid #1e293b; color: #fff; font-size: 1.25rem; }
  h2::before { content: ""; width: 0.5rem; height: 0.5rem; border-radius: 999px; background: #22d3ee; }
  h3 { margin: 0; color: #fff; font-size: 1rem; }
  p { margin: 0.5rem 0; color: #cbd5e1; }
  .stack { display: grid; gap: 1.25rem; }
  .card { border: 1px solid #1e293b; border-radius: 0.75rem; background: #0f172a; padding: 1.25rem; }
  ul { margin: 0.75rem 0 0; padding-left: 1.25rem; color: #cbd5e1; }
  li { margin: 0.25rem 0; }
  .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
  .chip { border: 1px solid #334155; border-radius: 0.5rem; background: #1e293b; padding: 0.35rem 0.65rem; color: #22d3ee; font-size: 0.75rem; font-weight: 500; }
  footer { margin-top: 5rem; padding-top: 2rem; border-top: 1px solid #1e293b; text-align: center; color: #64748b; font-size: 0.75rem; }
  @media print { body { background: #fff; color: #111; } h1, h2, h3 { color: #111; } .card { background: #f8fafc; break-inside: avoid; } p, li { color: #222; } }
`;

const SECTION_RE =
  /\b(summary|resumen|profile|perfil|experience|experiencia|education|educaci[oó]n|skills|habilidades|competenc|certific|projects|proyectos|idiomas|languages|about|acerca)\b/i;

function parsePortfolio(markdown) {
  const text = String(markdown || '').trim();
  const lines = text.split('\n').map((line) => line.trim());

  let name = 'My Portfolio';
  let title = 'Professional';
  const contacts = [];

  for (let i = 0; i < Math.min(lines.length, 8); i++) {
    const line = lines[i];
    if (!line || SPACER_RE.test(line) || /^#{2,}\s/.test(line)) {
      continue;
    }
    if (line.startsWith('# ') && name === 'My Portfolio') {
      name = line.replace(/^#\s+/, '').trim();
    } else if (line.startsWith('**') && line.endsWith('**') && title === 'Professional') {
      title = line.replace(/^\*\*|\*\*$/g, '').trim();
    } else if (line.includes('@') || line.includes('|') || line.includes('http')) {
      line.split('|').forEach((entry) => {
        const item = entry.trim();
        if (item && !contacts.includes(item)) {
          contacts.push(item);
        }
      });
    }
  }

  const sections = [];
  let currentSection = null;
  let currentEntry = null;
  let currentSectionExists = false;

  lines.forEach((line) => {
    const heading = line.match(/^(#{2,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const headingText = heading[2].trim();
      const isSection =
        level === 2 || (level === 3 && (SECTION_RE.test(headingText) || !currentSectionExists));
      if (isSection) {
        currentSection = { title: headingText, entries: [], paragraphs: [], bullets: [] };
        currentEntry = null;
        currentSectionExists = true;
        sections.push(currentSection);
        return;
      }
      if (currentSection && level >= 3) {
        currentEntry = { title: headingText, bullets: [], notes: [] };
        currentSection.entries.push(currentEntry);
        return;
      }
    }
    if (!currentSection || !line || SPACER_RE.test(line)) {
      return;
    }
    const bulletMatch = line.match(/^[-*+]\s+(.*)$/);
    if (bulletMatch) {
      if (currentEntry) {
        currentEntry.bullets.push(bulletMatch[1]);
      } else {
        currentSection.bullets.push(bulletMatch[1]);
      }
      return;
    }
    if (currentEntry) {
      currentEntry.notes.push(line);
    } else {
      currentSection.paragraphs.push(line);
    }
  });

  return { text, name, title, contacts, sections };
}

export function generatePortfolioHtml(markdown = '') {
  const { text, name, title, contacts, sections } = parsePortfolio(markdown);
  const spanish = /\b(experiencia|educaci[oó]n|habilidades|resumen|perfil|idiomas)\b/i.test(text);
  const availableLabel = spanish ? 'Disponible para trabajar' : 'Available for hire';
  const footerLabel = spanish ? 'Creado y exportado con' : 'Created and exported with';
  const inline = (value) => inlineHtml(value);

  const sectionsHtml = sections
    .map((section) => {
      const isSkills = /skill|habilidad|competencia|language|idioma/i.test(section.title);
      let bodyHtml = '';

      if (isSkills) {
        const values = [
          ...section.paragraphs,
          ...section.bullets,
          ...section.entries.flatMap((entry) => [entry.title, ...entry.bullets, ...entry.notes]),
        ]
          .map((item) =>
            item
              .replace(/^[-*\u2022]\s*/, '')
              .replace(/^__|__$/g, '')
              .replace(/^\*\*.*?\*\*:\s*/, ''),
          )
          .join(',')
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);

        bodyHtml = `<div class="chips">${values
          .map((value) => `<span class="chip">${inline(value)}</span>`)
          .join('')}</div>`;
      } else {
        const paragraphs = section.paragraphs.map((line) => `<p>${inline(line)}</p>`).join('');
        const bullets = section.bullets.length
          ? `<ul>${section.bullets.map((line) => `<li>${inline(line)}</li>`).join('')}</ul>`
          : '';
        const entries = section.entries
          .map((entry) => {
            const notes = entry.notes.filter((line) => line && !SPACER_RE.test(line));
            const entryBullets = entry.bullets.length
              ? `<ul>${entry.bullets.map((line) => `<li>${inline(line)}</li>`).join('')}</ul>`
              : '';
            const entryNotes = notes.map((line) => `<p>${inline(line)}</p>`).join('');
            return `<article class="card"><h3>${inline(entry.title)}</h3>${entryNotes}${entryBullets}</article>`;
          })
          .join('');
        bodyHtml = `<div class="stack">${paragraphs}${bullets}${entries}</div>`;
      }

      return `<section><h2>${inline(section.title)}</h2>${bodyHtml}</section>`;
    })
    .join('\n');

  return asciiEntities(`<!DOCTYPE html>
<html lang="${spanish ? 'es' : 'en'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
  <title>${escapeHtml(name)} - ${escapeHtml(title)}</title>
  <style>${STYLES}</style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <h1>${inline(name)}</h1>
        <p class="headline">${inline(title)}</p>
        <div class="contacts">
          ${contacts.map((contact) => `<span>&bull; ${inline(contact)}</span>`).join('')}
        </div>
      </div>
      <div><span class="available">&bull; ${availableLabel}</span></div>
    </header>

    <main>${sectionsHtml}</main>

    <footer>
      <p>${footerLabel} <a href="https://github.com/AcoranGonzalezMoray/DownCV">DownCV</a></p>
    </footer>
  </div>
</body>
</html>`);
}

export function exportToPortfolioHtml(markdown = '') {
  const html = generatePortfolioHtml(markdown);
  const blob = new Blob(['\ufeff', html], { type: 'text/html;charset=utf-8' });
  const filename = exportFilename(markdown, 'html');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
