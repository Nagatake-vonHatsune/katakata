// The report as an Excel file, written here so that nothing but the report is in it: no title, author, company or application in the file's
// properties (the parts of the file that hold them, docProps, are left out; Excel, Numbers and Google Sheets open it as usual).
import type { Block, Cell, ReportDoc } from './report';

const enc = new TextEncoder();
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(u: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of u) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A zip of plain (uncompressed) files, every date the same (1 Jan 1980), so the same report is the same file. */
export function zip(files: Array<[string, string]>): Uint8Array {
  const central: number[][] = [];
  const le = (n: number, k: number) => Array.from({ length: k }, (_, i) => (n >>> (8 * i)) & 255);
  let at = 0;
  const parts: Uint8Array[] = [];
  for (const [name, text] of files) {
    const n = enc.encode(name);
    const d = enc.encode(text);
    const head = [...le(20, 2), ...le(0x0800, 2), ...le(0, 2), ...le(0, 2), ...le(0x21, 2), ...le(crc32(d), 4), ...le(d.length, 4), ...le(d.length, 4), ...le(n.length, 2), ...le(0, 2)];
    const local = Uint8Array.from([...le(0x04034b50, 4), ...head, ...n]);
    parts.push(local, d);
    central.push([...le(0x02014b50, 4), ...le(20, 2), ...head, ...le(0, 2), ...le(0, 2), ...le(0, 2), ...le(0, 4), ...le(at, 4), ...n]);
    at += local.length + d.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  parts.push(...[...central, [...le(0x06054b50, 4), ...le(0, 2), ...le(0, 2), ...le(files.length, 2), ...le(files.length, 2), ...le(size, 4), ...le(at, 4), ...le(0, 2)]].map((x) => Uint8Array.from(x)));
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    all.set(p, o);
    o += p.length;
  }
  return all;
}

// eslint-disable-next-line no-control-regex
const esc = (s: string): string => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const col = (i: number): string => (i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + String.fromCharCode(65 + (i % 26)));

// Cell styles (cellXfs in STYLES).
const ST = { text: 1, title: 2, head: 3, h: 4, muted: 5, day: 6, label: 7, para: 8 } as const;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FF2F6B4F"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF5D6A62"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFE8D8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFDDD3BF"/></left><right style="thin"><color rgb="FFDDD3BF"/></right><top style="thin"><color rgb="FFDDD3BF"/></top><bottom style="thin"><color rgb="FFDDD3BF"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

/** The day as Excel counts days. */
export function serial(iso: string): number {
  const d = new Date(iso);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000) + 25569;
}

function cell(ref: string, c: Cell, style: number): string {
  if (typeof c === 'number') return `<c r="${ref}" s="${style}"><v>${c}</v></c>`;
  if (typeof c === 'object') return `<c r="${ref}" s="${ST.day}"><v>${serial(c.day)}</v></c>`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(c)}</t></is></c>`;
}

interface Sheet {
  name: string;
  widths: number[];
  rows: Array<Array<{ c: Cell; s: number }>>;
  /** Row heights in points, by row number (1-based), for joined cells: Excel does not fit those by itself. */
  high: Record<number, number>;
  /** Rows that stay in view when the sheet scrolls. */
  freeze: number;
  /** Cells joined across the sheet (long lines of text). */
  merge: string[];
}

const sheetXml = (s: Sheet): string => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${s.freeze ? `><pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/></sheetView>` : '/>'}</sheetViews><cols>${s.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows
  .map((r, y) => `<row r="${y + 1}"${s.high[y + 1] ? ` ht="${s.high[y + 1]}" customHeight="1"` : ''}>${r.map((x, i) => cell(col(i) + (y + 1), x.c, x.s)).join('')}</row>`)
  .join('')}</sheetData>${s.merge.length ? `<mergeCells count="${s.merge.length}">${s.merge.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/></worksheet>`;

const COLS = 5;
/** Letters that fit on one line across the joined columns. */
const LINE = 105;
/** Column widths of the first sheet, which holds tables of different shapes one under another. */
const FRONT = [34, 26, 26, 14, 16];

/** A sheet name Excel accepts, used once. */
function sheetName(want: string, used: Set<string>): string {
  const base = want.replace(/[[\]:*?/\\']/g, ' ').trim().slice(0, 28) || 'Sheet';
  let n = base;
  for (let i = 2; used.has(n.toLowerCase()); i++) n = `${base} ${i}`;
  used.add(n.toLowerCase());
  return n;
}

export function sheets(doc: ReportDoc, detail: boolean): Sheet[] {
  const used = new Set<string>();
  const front: Sheet = { name: sheetName(doc.title, used), widths: FRONT, rows: [], freeze: 0, merge: [], high: {} };
  const extra: Sheet[] = [];
  const line = (c: Cell, s: number) => {
    front.rows.push([{ c, s }]);
    const n = front.rows.length;
    front.merge.push(`A${n}:${col(COLS - 1)}${n}`);
    const wide = typeof c === 'string' ? [...c].reduce((w, x) => w + (x > '\u2e7f' ? 2 : 1), 0) : 0;
    if (s === ST.para && wide > LINE) front.high[n] = Math.ceil(wide / LINE) * 15;
  };
  line(doc.name, ST.title);
  line(`${doc.title} · ${doc.sub}`, ST.muted);
  const blocks: Block[] = doc.blocks;
  blocks.forEach((b, i) => {
    const own = detail && b.k === 'table' && !!b.sheet;
    if (b.k === 'h') {
      // The heading of a table that has a sheet of its own goes with it.
      const next = blocks[i + 1];
      if (detail && next?.k === 'table' && next.sheet) return;
      front.rows.push([]);
      line(b.text, ST.h);
    } else if (b.k === 'p') for (const t of b.text.split('\n')) line(t, b.muted ? ST.muted : ST.para);
    else if (b.k === 'list') b.items.forEach((t, n) => line(b.numbered ? `${n + (b.start ?? 1)}. ${t}` : `• ${t}`, ST.para));
    else if (b.k === 'facts') for (const [k, v] of b.rows) front.rows.push([{ c: k, s: ST.label }, { c: v, s: ST.text }]);
    else if (b.k === 'table') {
      const rows = [b.head.map((c) => ({ c: c as Cell, s: ST.head as number })), ...b.rows.map((r) => r.map((c) => ({ c, s: ST.text as number })))];
      if (own) extra.push({ name: sheetName(b.sheet!, used), widths: b.w.map((w) => Math.max(9, Math.round(w * 110))), rows, freeze: 1, merge: [], high: {} });
      else front.rows.push(...rows);
    }
  });
  return [front, ...extra];
}

export function toXlsx(doc: ReportDoc, detail: boolean): Uint8Array {
  const ss = sheets(doc, detail);
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ss.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${ss.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ss.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${ss.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', STYLES],
    ...ss.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)]),
  ]);
}
