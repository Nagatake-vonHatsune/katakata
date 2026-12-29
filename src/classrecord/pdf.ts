// The report as a PDF, written here so that nothing but the report is in it: the file has no title, author, producer or date in its
// properties, which printing to PDF from a browser always fills in. Letters of English and Malay are real text in the PDF's own Helvetica.
// Anything else (Japanese) is drawn by the device's own font as a one-bit picture of each line, at print sharpness, with its text behind it for
// search and screen readers, so no font has to be shipped with the app or be on the reader's device.
import type { Cell, ReportDoc } from './report';
import { cellText } from './report';
import { tr } from './strings';

/** Draws letters that Helvetica has not got. `size` in points; sizes returned in points, `base` from the top of the picture to the baseline. */
export interface Raster {
  width(text: string, size: number, bold: boolean): number;
  draw(text: string, size: number, bold: boolean): { w: number; h: number; base: number; px: number; py: number; bits: Uint8Array };
}

// Widths of Helvetica and Helvetica-Bold, characters 32 to 126, thousandths of the size.
const W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const WB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
// Beyond them: WinAnsi code, width, bold width.
const MORE: Record<string, [number, number, number]> = {
  '…': [0x85, 1000, 1000], '‘': [0x91, 222, 278], '’': [0x92, 222, 278], '“': [0x93, 333, 500], '”': [0x94, 333, 500], '•': [0x95, 350, 350], '–': [0x96, 556, 556], '—': [0x97, 1000, 1000],
  '£': [0xa3, 556, 556], '«': [0xab, 556, 556], '°': [0xb0, 400, 400], '·': [0xb7, 278, 278], '»': [0xbb, 556, 556], '½': [0xbd, 834, 834], '×': [0xd7, 584, 584], '÷': [0xf7, 584, 584],
  à: [0xe0, 556, 556], á: [0xe1, 556, 556], â: [0xe2, 556, 556], ã: [0xe3, 556, 556], ä: [0xe4, 556, 556], ç: [0xe7, 500, 556], è: [0xe8, 556, 556], é: [0xe9, 556, 556], ê: [0xea, 556, 556], ë: [0xeb, 556, 556],
  ì: [0xec, 278, 278], í: [0xed, 278, 278], î: [0xee, 278, 278], ï: [0xef, 278, 278], ñ: [0xf1, 556, 611], ò: [0xf2, 556, 611], ó: [0xf3, 556, 611], ô: [0xf4, 556, 611], õ: [0xf5, 556, 611], ö: [0xf6, 556, 611],
  ù: [0xf9, 556, 611], ú: [0xfa, 556, 611], û: [0xfb, 556, 611], ü: [0xfc, 556, 611], É: [0xc9, 667, 667], Ö: [0xd6, 778, 778], Ü: [0xdc, 722, 722], Ä: [0xc4, 667, 722], Ñ: [0xd1, 722, 722],
};

/** The code and width of a letter Helvetica has, or null. */
function latin(c: string, bold: boolean): [number, number] | null {
  const n = c.codePointAt(0)!;
  if (n >= 32 && n < 127) return [n, (bold ? WB : W)[n - 32]];
  if (n === 0xa0) return [32, 278];
  const m = MORE[c];
  return m ? [m[0], bold ? m[2] : m[1]] : null;
}

/** Emoji have no place on a printed page: they are left out. */
export const plainText = (s: string): string => s.replace(/[\p{Extended_Pictographic}\u{1f1e6}-\u{1f1ff}\u{fe0f}\u{200d}\u{20e3}]/gu, '').replace(/[ \t]+/g, ' ').trim();

interface Run {
  text: string;
  own: boolean;
  w: number;
}

function runs(text: string, size: number, bold: boolean, ra: Raster): Run[] {
  const out: Run[] = [];
  for (const c of text) {
    const own = !!latin(c, bold);
    const was = out[out.length - 1];
    if (was && was.own === own) was.text += c;
    else out.push({ text: c, own, w: 0 });
  }
  for (const r of out) r.w = r.own ? ([...r.text].reduce((n, c) => n + latin(c, bold)![1], 0) * size) / 1000 : ra.width(r.text, size, bold);
  return out;
}
const widthOf = (text: string, size: number, bold: boolean, ra: Raster): number => runs(text, size, bold, ra).reduce((n, r) => n + r.w, 0);

/** Marks that may not start a line in Japanese. */
const NO_START = /[、。，．・：；？！」』）】〕ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ,.:;?!)\]}»”’]/;

/** Lines no wider than `max`: broken at spaces, and between any two Japanese letters. A word too long for a line is cut. */
export function wrap(text: string, size: number, bold: boolean, max: number, ra: Raster): string[] {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const bits = plainText(para).match(/[\u0021-\u2e7f]+| |[\u2e80-\u{10ffff}]/gu) ?? [];
    let line = '';
    const fits = (s: string) => widthOf(s, size, bold, ra) <= max;
    for (const b of bits) {
      if (fits(line + b) || (line && NO_START.test(b) && b.length === 1)) {
        line += b;
        continue;
      }
      if (line.trim()) out.push(line.trimEnd());
      line = b === ' ' ? '' : b;
      while (!fits(line) && [...line].length > 1) {
        const cs = [...line];
        let n = cs.length - 1;
        while (n > 1 && !fits(cs.slice(0, n).join(''))) n--;
        out.push(cs.slice(0, n).join(''));
        line = cs.slice(n).join('');
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

const PAGE = { w: 595.28, h: 841.89, x: 48, top: 52, bottom: 56 };
const INNER = PAGE.w - 2 * PAGE.x;
const GREEN = '0.184 0.42 0.31';
const INK = '0.12 0.16 0.14';
const GREY = '0.36 0.42 0.38';
const RULE = '0.87 0.83 0.75';
const FILL = '0.94 0.91 0.85';
const f = (n: number): string => String(Math.round(n * 100) / 100);

const hex16 = (s: string): string => {
  let h = 'FEFF';
  for (let i = 0; i < s.length; i++) h += s.charCodeAt(i).toString(16).padStart(4, '0').toUpperCase();
  return h;
};

interface Pic {
  name: string;
  px: number;
  py: number;
  bits: Uint8Array;
}

class Paper {
  pages: string[][] = [[]];
  y = PAGE.top; // from the top of the page
  pics = new Map<string, Pic & { w: number; h: number; base: number }>();
  constructor(readonly ra: Raster) {}

  put(s: string): void {
    this.pages[this.pages.length - 1].push(s);
  }
  room(h: number): boolean {
    return this.y + h <= PAGE.h - PAGE.bottom;
  }
  newPage(): void {
    this.pages.push([]);
    this.y = PAGE.top;
  }
  /** One line of text with its baseline `base` below the top of the page. */
  text(s: string, x: number, base: number, size: number, bold: boolean, color: string): void {
    const y = PAGE.h - base;
    for (const r of runs(s, size, bold, this.ra)) {
      if (r.own) {
        const codes = [...r.text].map((c) => latin(c, bold)![0].toString(16).padStart(2, '0')).join('');
        this.put(`BT ${color} rg /F${bold ? 2 : 1} ${f(size)} Tf ${f(x)} ${f(y)} Td <${codes}> Tj ET`);
      } else {
        const key = `${bold ? 'b' : 'n'}${size}:${r.text}`;
        let p = this.pics.get(key);
        if (!p) this.pics.set(key, (p = { name: `I${this.pics.size + 1}`, ...this.ra.draw(r.text, size, bold) }));
        this.put(`/Span <</ActualText <${hex16(r.text)}>>> BDC q ${color} rg ${f(p.w)} 0 0 ${f(p.h)} ${f(x)} ${f(y - (p.h - p.base))} cm /${p.name} Do Q EMC`);
      }
      x += r.w;
    }
  }
  /** A paragraph, over as many pages as it needs. */
  para(s: string, o: { size: number; bold?: boolean; color?: string; x?: number; max?: number; gap?: number }): void {
    const lh = o.size * 1.42;
    for (const l of wrap(s, o.size, !!o.bold, o.max ?? INNER, this.ra)) {
      if (!this.room(lh)) this.newPage();
      this.text(l, o.x ?? PAGE.x, this.y + o.size, o.size, !!o.bold, o.color ?? INK);
      this.y += lh;
    }
    this.y += o.gap ?? 3;
  }
  rect(x: number, top: number, w: number, h: number, fill?: string): void {
    if (fill) this.put(`${fill} rg ${f(x)} ${f(PAGE.h - top - h)} ${f(w)} ${f(h)} re f`);
    this.put(`${RULE} RG 0.6 w ${f(x)} ${f(PAGE.h - top - h)} ${f(w)} ${f(h)} re S`);
  }
}

const CELL = 9;
const CELL_LH = CELL * 1.36;
const PAD = 4;

function table(p: Paper, head: string[] | null, rows: Cell[][], w: number[], doc: ReportDoc, boldFirst = false): void {
  const ws = w.map((x) => x * INNER);
  const cells = (r: Cell[], bold: boolean) => r.map((c, i) => wrap(cellText(c, doc.lang), CELL, bold || (boldFirst && i === 0), ws[i] - 2 * PAD, p.ra));
  const tall = (c: string[][]) => Math.max(1, ...c.map((x) => x.length)) * CELL_LH + 2 * PAD;
  const row = (c: string[][], bold: boolean, h: number) => {
    let x = PAGE.x;
    c.forEach((ls, i) => {
      p.rect(x, p.y, ws[i], h, bold ? FILL : undefined);
      ls.forEach((l, n) => p.text(l, x + PAD, p.y + PAD + CELL + n * CELL_LH, CELL, bold || (boldFirst && i === 0), INK));
      x += ws[i];
    });
    p.y += h;
  };
  const top = head ? cells(head, true) : null;
  const header = () => top && row(top, true, tall(top));
  const page = PAGE.h - PAGE.top - PAGE.bottom - (top ? tall(top) : 0);
  const first = rows.length ? Math.min(page, tall(cells(rows[0], false))) : 0;
  if (!p.room((top ? tall(top) : 0) + first)) p.newPage();
  header();
  for (const r of rows) {
    let c = cells(r, false);
    // A row taller than a page goes on over the next one.
    const most = Math.floor((page - 2 * PAD) / CELL_LH);
    while (c.some((x) => x.length)) {
      const now = c.map((x) => x.slice(0, most));
      const h = tall(now);
      if (!p.room(h)) {
        p.newPage();
        header();
      }
      row(now, false, h);
      c = c.map((x) => x.slice(most));
    }
  }
  p.y += 8;
}

function lay(doc: ReportDoc, ra: Raster): Paper {
  const p = new Paper(ra);
  p.para(doc.title, { size: 11, bold: true, color: GREEN, gap: 0 });
  p.para(doc.name, { size: 20, bold: true, gap: 0 });
  p.para(doc.sub, { size: 10, color: GREY, gap: 6 });
  p.put(`${GREEN} RG 1.5 w ${f(PAGE.x)} ${f(PAGE.h - p.y)} m ${f(PAGE.w - PAGE.x)} ${f(PAGE.h - p.y)} l S`);
  p.y += 10;
  for (const b of doc.blocks) {
    if (b.k === 'h') {
      p.y += 6;
      if (!p.room(70)) p.newPage(); // never a heading alone at the foot of a page
      p.para(b.text, { size: 13, bold: true, color: GREEN, gap: 4 });
    } else if (b.k === 'p') p.para(b.text, { size: 10.5, color: b.muted ? GREY : INK });
    else if (b.k === 'list')
      b.items.forEach((t, i) => {
        const lines = t.split('\n');
        if (!p.room(16 * lines.length)) p.newPage(); // a question and its options stay together
        p.text(b.numbered ? `${i + (b.start ?? 1)}.` : '•', PAGE.x, p.y + 10.5, 10.5, false, INK);
        lines.forEach((x, n) => p.para(x, { size: 10.5, x: PAGE.x + 22, max: INNER - 22, gap: n < lines.length - 1 ? 2 : lines.length > 1 ? 9 : 2 }));
      });
    else if (b.k === 'page') p.newPage();
    else if (b.k === 'facts') table(p, null, b.rows, [0.28, 0.72], doc, true);
    else table(p, b.head, b.rows, b.w, doc);
  }
  p.pages.forEach((ops, i) => {
    const s = `${plainText(doc.name)} · ${tr(doc.lang, 'r.page', { n: i + 1, m: p.pages.length })}`;
    const at = p.pages.length;
    // The foot of each page is written on that page, not on the last one.
    p.pages.push(ops);
    p.text(s, PAGE.w - PAGE.x - widthOf(s, 8.5, false, ra), PAGE.h - 30, 8.5, false, GREY);
    p.pages.length = at;
  });
  return p;
}

/** The file. `deflate` packs the pictures and the pages (zlib); without it they go in as they are. */
export async function toPdf(doc: ReportDoc, ra: Raster, deflate: (u: Uint8Array) => Promise<Uint8Array | null>): Promise<Uint8Array> {
  const p = lay(doc, ra);
  const enc = new TextEncoder();
  const objs: Uint8Array[][] = [];
  const add = (...parts: Array<string | Uint8Array>): number => objs.push(parts.map((x) => (typeof x === 'string' ? enc.encode(x) : x)));
  const stream = async (dict: string, data: Uint8Array): Promise<number> => {
    const z = await deflate(data);
    const d = z && z.length < data.length ? z : data;
    return add(`<<${dict}${d === z ? '/Filter/FlateDecode' : ''}/Length ${d.length}>>\nstream\n`, d, '\nendstream');
  };
  const pagesAt = 2;
  objs.push([], []); // 1: the catalogue, 2: the list of pages, filled in below
  const f1 = add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
  const f2 = add('<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
  const pics: string[] = [];
  for (const x of p.pics.values()) pics.push(`/${x.name} ${await stream(`/Type/XObject/Subtype/Image/ImageMask true/Decode[1 0]/BitsPerComponent 1/Width ${x.px}/Height ${x.py}`, x.bits)} 0 R`);
  const res = add(`<</Font<</F1 ${f1} 0 R/F2 ${f2} 0 R>>${pics.length ? `/XObject<<${pics.join('')}>>` : ''}>>`);
  const kids: number[] = [];
  for (const ops of p.pages) {
    const c = await stream('', enc.encode(ops.join('\n')));
    kids.push(add(`<</Type/Page/Parent ${pagesAt} 0 R/MediaBox[0 0 ${PAGE.w} ${PAGE.h}]/Resources ${res} 0 R/Contents ${c} 0 R>>`));
  }
  objs[0] = [enc.encode(`<</Type/Catalog/Pages ${pagesAt} 0 R/Lang(${doc.lang})>>`)];
  objs[1] = [enc.encode(`<</Type/Pages/Kids[${kids.map((k) => `${k} 0 R`).join(' ')}]/Count ${kids.length}>>`)];
  const parts: Uint8Array[] = [enc.encode('%PDF-1.5\n%'), Uint8Array.of(0xe2, 0xe3, 0xcf, 0xd3, 10)];
  let at = parts.reduce((n, x) => n + x.length, 0);
  const push = (u: Uint8Array) => {
    parts.push(u);
    at += u.length;
  };
  const offs: number[] = [];
  objs.forEach((o, i) => {
    offs.push(at);
    push(enc.encode(`${i + 1} 0 obj\n`));
    o.forEach(push);
    push(enc.encode('\nendobj\n'));
  });
  const xref = at;
  push(enc.encode(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF\n`));
  const all = new Uint8Array(at);
  let o = 0;
  for (const x of parts) {
    all.set(x, o);
    o += x.length;
  }
  return all;
}

const FONTS = `"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP","Yu Gothic",Meiryo,sans-serif`;
/** Picture dots per point: 8 is 576 to the inch. */
const DOTS = 8;

/** The device's own fonts, through a canvas. */
export function canvasRaster(make: () => HTMLCanvasElement = () => document.createElement('canvas')): Raster {
  const cv = make();
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const font = (px: number, bold: boolean) => `${bold ? '700' : '400'} ${px}px ${FONTS}`;
  const seen = new Map<string, number>();
  const width = (text: string, size: number, bold: boolean): number => {
    const key = `${bold}${text}`;
    let em = seen.get(key);
    if (em === undefined) {
      ctx.font = font(100, bold);
      seen.set(key, (em = ctx.measureText(text).width / 100));
    }
    return em * size;
  };
  return {
    width,
    draw(text, size, bold) {
      const w = width(text, size, bold);
      const px = Math.max(1, Math.ceil(w * DOTS));
      const base = size * 1.0;
      const h = size * 1.3;
      const py = Math.ceil(h * DOTS);
      cv.width = px;
      cv.height = py;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, px, py);
      ctx.fillStyle = '#000';
      ctx.font = font(size * DOTS, bold);
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(text, 0, base * DOTS);
      const img = ctx.getImageData(0, 0, px, py).data;
      const stride = Math.ceil(px / 8);
      const bits = new Uint8Array(stride * py);
      for (let y = 0; y < py; y++) for (let x = 0; x < px; x++) if (img[(y * px + x) * 4] < 128) bits[y * stride + (x >> 3)] |= 0x80 >> (x & 7);
      return { w: px / DOTS, h: py / DOTS, base, px, py, bits };
    },
  };
}
