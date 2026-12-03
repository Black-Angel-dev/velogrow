import { GUIDE_TITLE, type GuideSection } from '@/lib/guideContent';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

const tableCells = (line: string) =>
  line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());

/** Converts the guide's Markdown subset (headings, paragraphs, lists, tables, bold) to HTML.
 *  The guide content is written by us, not by users, so the output is safe to render. */
export function mdToHtml(md: string): string {
  const out: string[] = [];
  let list: 'ul' | 'ol' | null = null;
  let para: string[] = [];
  let table: string[] = [];

  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(' '))}</p>`);
      para = [];
    }
  };
  const closeList = () => {
    if (list) {
      out.push(`</${list}>`);
      list = null;
    }
  };
  const flushTable = () => {
    if (!table.length) return;
    const [head, ...rows] = table;
    out.push(
      '<div class="table-wrap"><table><thead><tr>' +
        tableCells(head).map((c) => `<th>${inline(c)}</th>`).join('') +
        '</tr></thead><tbody>' +
        rows.map((r) => '<tr>' + tableCells(r).map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>'
    );
    table = [];
  };

  for (const raw of md.split('\n')) {
    const line = raw.trimEnd();
    const trimmed = line.trim();

    if (trimmed.startsWith('|')) {
      flushPara();
      closeList();
      if (/^\|?\s*:?-{3,}/.test(trimmed)) continue; // separator row under the header
      table.push(trimmed);
      continue;
    }
    flushTable();

    if (!trimmed) {
      flushPara();
      closeList();
      continue;
    }

    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushPara();
      closeList();
      const level = heading[1].length + 1; // "#" -> h2 (the page title is h1)
      out.push(`<h${level}>${inline(heading[2])}</h${level}>`);
      continue;
    }

    const ul = /^-\s+(.*)$/.exec(trimmed);
    const ol = /^\d+\.\s+(.*)$/.exec(trimmed);
    if (ul || ol) {
      flushPara();
      const want = ul ? 'ul' : 'ol';
      if (list !== want) {
        closeList();
        out.push(`<${want}>`);
        list = want;
      }
      out.push(`<li>${inline((ul ?? ol)![1])}</li>`);
      continue;
    }

    closeList();
    para.push(trimmed);
  }

  flushPara();
  closeList();
  flushTable();
  return out.join('\n');
}

const PAGE_CSS = `
  :root { color-scheme: light dark; }
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; line-height: 1.65;
         margin: 0; background: #f8faf9; color: #1f2937; }
  main { max-width: 800px; margin: 0 auto; padding: 32px 20px 64px; background: #ffffff; min-height: 100vh; }
  h1 { font-size: 28px; margin: 0 0 8px; color: #065f46; }
  h2 { font-size: 22px; margin: 40px 0 8px; padding-bottom: 6px; border-bottom: 2px solid #d1fae5; color: #065f46; }
  h3 { font-size: 17px; margin: 24px 0 6px; color: #111827; }
  h4 { font-size: 15px; margin: 16px 0 4px; color: #111827; }
  p, li { font-size: 15px; }
  ul, ol { padding-left: 22px; }
  li { margin: 4px 0; }
  .meta { color: #6b7280; font-size: 13px; margin-bottom: 24px; }
  .toc { background: #ecfdf5; border-radius: 12px; padding: 14px 20px; margin: 20px 0 28px; }
  .toc ol { margin: 6px 0 0; }
  .toc a { color: #047857; text-decoration: none; }
  .table-wrap { overflow-x: auto; margin: 12px 0; }
  table { border-collapse: collapse; width: 100%; font-size: 14px; }
  th, td { border-bottom: 1px solid #e5e7eb; padding: 8px 10px; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; }
  section { page-break-inside: auto; }
  @media print { body { background: #fff; } main { padding: 0; } h2 { page-break-before: always; } .toc { page-break-after: always; } }
  @media (prefers-color-scheme: dark) {
    body { background: #0b1210; color: #e5e7eb; }
    main { background: #0f1a16; }
    h1, h2 { color: #6ee7b7; } h3, h4 { color: #f3f4f6; }
    h2 { border-bottom-color: #064e3b; }
    .toc { background: #052e26; }
    .toc a { color: #6ee7b7; }
    th { background: #1f2937; } th, td { border-bottom-color: #1f2937; }
  }
`;

function htmlPage(title: string, body: string): string {
  const generated = new Date().toLocaleDateString('en-NG', { dateStyle: 'long' });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${PAGE_CSS}</style>
</head>
<body>
<main>
<p class="meta">VeloGrow · downloaded ${esc(generated)} · works offline</p>
${body}
</main>
</body>
</html>`;
}

/** One section as a standalone HTML file. */
export function buildSectionHtml(section: GuideSection): string {
  return htmlPage(`${section.title} · ${GUIDE_TITLE}`, `<h1>${esc(section.title)}</h1>\n${mdToHtml(section.body)}`);
}

/** The whole guide as one HTML file, with a clickable contents list. */
export function buildGuideHtml(sections: GuideSection[]): string {
  const toc = `<div class="toc"><strong>Contents</strong><ol>${sections
    .map((s) => `<li><a href="#${esc(s.id)}">${esc(s.title)}</a></li>`)
    .join('')}</ol></div>`;
  const body = sections
    .map((s) => `<section id="${esc(s.id)}"><h2>${esc(s.title)}</h2>\n${mdToHtml(s.body)}</section>`)
    .join('\n');
  return htmlPage(GUIDE_TITLE, `<h1>${esc(GUIDE_TITLE)}</h1>\n${toc}\n${body}`);
}

/** The whole guide as Markdown, for any text editor. */
export function buildGuideMarkdown(sections: GuideSection[]): string {
  return [`# ${GUIDE_TITLE}\n`, ...sections.map((s) => `# ${s.title}\n\n${s.body}`)].join('\n');
}

/** Saves text as a file on the user's device. Works offline once the page is loaded. */
export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
