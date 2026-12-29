// A report on screen: the same description the PDF and Excel files are made from (report.ts), drawn with the browser's own elements, so both
// apps can use it whatever they are built with.
import { cellText, type Block, type ReportDoc } from './report';
import type { Lang } from './format';

function el(tag: string, cls: string | null, ...kids: Array<Node | string>): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids);
  return e;
}

function block(b: Block, lang: Lang): HTMLElement {
  switch (b.k) {
    case 'h':
      return el('h2', 'cr-h', b.text);
    case 'p':
      return el('p', b.muted ? 'cr-muted' : null, b.text);
    case 'facts':
      return el('dl', 'cr-facts', ...b.rows.map(([k, v]) => el('div', null, el('dt', null, k), el('dd', null, cellText(v, lang)))));
    case 'list':
      return el(b.numbered ? 'ol' : 'ul', 'cr-list', ...b.items.map((x, i) => {
        const li = el('li', null, x);
        if (b.start && !i) li.setAttribute('value', String(b.start));
        return li;
      }));
    case 'page':
      return el('hr', 'cr-page');
    case 'table': {
      const head = el('tr', null, ...b.head.map((x) => { const th = el('th', null, x); th.setAttribute('scope', 'col'); return th; }));
      const body = b.rows.map((r) => el('tr', null, ...r.map((c) => el('td', typeof c === 'number' ? 'cr-num' : null, cellText(c, lang)))));
      const table = el('table', 'cr-table', el('thead', null, head), el('tbody', null, ...body));
      // A wide table scrolls inside its own box; the box takes the keyboard's focus so it can be scrolled without a mouse.
      const box = el('div', 'cr-scroll', table);
      box.tabIndex = 0;
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', b.sheet ?? b.head.filter(Boolean).join(', '));
      return box;
    }
  }
}

export function reportEl(doc: ReportDoc): HTMLElement {
  const box = el('article', 'cr-report', el('p', 'cr-title', `${doc.title} · ${doc.sub}`), ...doc.blocks.map((b) => block(b, doc.lang)));
  box.lang = doc.lang;
  return box;
}

/** Make the file: a function of the document and how much of it is wanted. */
export async function reportFile(doc: ReportDoc, detail: boolean, as: 'pdf' | 'xlsx'): Promise<{ bytes: Uint8Array; mime: string }> {
  if (as === 'xlsx') {
    const { toXlsx } = await import('./xlsx');
    return { bytes: toXlsx(doc, detail), mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
  }
  const [{ toPdf, canvasRaster }, { deflate }] = await Promise.all([import('./pdf'), import('./link')]);
  return { bytes: await toPdf(doc, canvasRaster(), deflate), mime: 'application/pdf' };
}
