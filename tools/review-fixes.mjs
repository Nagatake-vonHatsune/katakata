// npm run review:fixes -- <csv> [--pending]
//
// Reads a CSV export of Sam's "Review" sheet (same columns as docs/review/stretch-lines.csv:
// chapter, type, id, speaker, Malay, English, OK, Fix; a Google Sheets export is fine: no BOM, LF or CRLF, OK as TRUE / FALSE)
// and prints every row that has a Fix note beside the source file and key of that string, so a batch of notes can be applied quickly.
//
//   <row number> <id> <type>     Fix: <the note>
//       Malay / English as the sheet has them
//       source: content/source/stretch/x01.json  lines[8].ms  (the file to edit; then python3 -I tools/build_stretch.py 1)
//       built:  content/ms/stretch/x01.json      scenario.lines[8].ms
//
// A row whose Malay or English in the sheet no longer matches the source is marked "sheet is out of date" (the string was already
// changed), so a note on an old export is not applied twice. --pending also lists the rows with no tick and no note
// (not yet reviewed), as ranges of row numbers. After applying: python3 -I tools/build_stretch.py N, then
// python3 -I tools/export_stretch_review.py (the CSV keeps its row order).
//
// Row numbers are sheet rows: the header is row 1.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Parse CSV text (quotes, doubled quotes, CR LF or LF, a leading BOM) into an array of rows of strings. */
export function parseCsv(text) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += c;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const TICKED = /^(true|ok|yes|y|x|1|✓|✔|☑)$/i;

/** The sheet's rows as objects, with 1-based sheet row numbers. Columns are found by header name. */
export function sheetRows(text) {
  const all = parseCsv(text);
  const head = all[0].map((h) => h.trim().toLowerCase());
  const col = (name) => head.indexOf(name);
  const need = ['chapter', 'type', 'id', 'malay', 'english', 'ok', 'fix'];
  for (const n of need) if (col(n) < 0) throw new Error(`the CSV has no "${n}" column (header: ${all[0].join(', ')})`);
  const at = (r, n) => (r[col(n)] ?? '').trim();
  return all
    .slice(1)
    .filter((r) => r.some((c) => c.trim() !== ''))
    .map((r, i) => ({
      row: i + 2,
      chapter: at(r, 'chapter'),
      type: at(r, 'type'),
      id: at(r, 'id'),
      malay: at(r, 'malay'),
      english: at(r, 'english'),
      ok: TICKED.test(at(r, 'ok')),
      fix: at(r, 'fix'),
    }));
}

/**
 * Where a review ID lives. Line ms-x01-d09 is lines[8] of its ⚡ source (IDs follow source order, d01 first); a wrong reply
 * ms-x01-d09#w2 is choices[1]; a frame ms-x01-f03 is frames[2]; a decoy ms-x01-f03#d1 is decoys[0].
 */
export function locate(id, root = ROOT) {
  const m = /^ms-x(\d\d)-([df])(\d\d)(?:#([wd])(\d+))?$/.exec(id);
  if (!m) return null;
  const [, nn, kind, num, sub, subNum] = m;
  const k = Number(num) - 1;
  const source = `content/source/stretch/x${nn}.json`;
  const built = `content/ms/stretch/x${nn}.json`;
  const src = JSON.parse(fs.readFileSync(path.join(root, source), 'utf8'));
  const pack = JSON.parse(fs.readFileSync(path.join(root, built), 'utf8'));
  const sub0 = Number(subNum) - 1;
  const out = { id, chapter: Number(nn), source, built, build: `python3 -I tools/build_stretch.py ${Number(nn)}` };
  if (kind === 'd') {
    const line = src.lines[k];
    const bl = pack.scenario.lines[k];
    if (!line || !bl || bl.id !== `ms-x${nn}-d${num}`) return { ...out, missing: true };
    if (sub === 'w') {
      Object.assign(out, {
        malayKey: `lines[${k}].choices[${sub0}]`,
        englishKey: `lines[${k}].choices_en[${sub0}]`,
        malay: line.choices?.[sub0],
        english: line.choices_en?.[sub0],
        builtKey: `scenario.lines[${k}].choices[${sub0}]`,
      });
    } else {
      Object.assign(out, { malayKey: `lines[${k}].ms`, englishKey: `lines[${k}].en`, malay: line.ms, english: line.en, builtKey: `scenario.lines[${k}].ms` });
    }
  } else {
    const f = src.frames[k];
    const bf = pack.frames[k];
    if (!f || !bf || bf.id !== `ms-x${nn}-f${num}`) return { ...out, missing: true };
    if (sub === 'd') {
      Object.assign(out, { malayKey: `frames[${k}].decoys[${sub0}]`, englishKey: null, malay: f.decoys?.[sub0], english: '', builtKey: `frames[${k}].decoys[${sub0}]` });
    } else {
      Object.assign(out, { malayKey: `frames[${k}].example`, englishKey: `frames[${k}].meaning_en`, malay: f.example, english: f.meaning_en, builtKey: `frames[${k}].example` });
    }
  }
  if (out.malay === undefined) out.missing = true;
  return out;
}

/** Every row with a Fix note, with its location and whether the sheet's text still matches the source. */
export function collectFixes(rows, root = ROOT) {
  return rows
    .filter((r) => r.fix)
    .map((r) => {
      const where = locate(r.id, root);
      const stale = !where || where.missing ? null : where.malay !== r.malay || (where.englishKey !== null && where.english !== r.english);
      return { ...r, where, stale };
    });
}

/** Rows with neither a tick nor a note, as ranges of row numbers ("90 to 636"). */
export function pendingRanges(rows) {
  const ranges = [];
  for (const r of rows.filter((x) => !x.ok && !x.fix)) {
    const last = ranges[ranges.length - 1];
    if (last && last.to === r.row - 1) {
      last.to = r.row;
      last.ids[1] = r.id;
    } else ranges.push({ from: r.row, to: r.row, ids: [r.id, r.id] });
  }
  return ranges;
}

export function format(fixes) {
  const out = [];
  for (const f of fixes) {
    out.push(`row ${f.row}  ${f.id}  (${f.type})`);
    out.push(`  Fix:     ${f.fix}`);
    out.push(`  Malay:   ${f.malay}`);
    if (f.english) out.push(`  English: ${f.english}`);
    const w = f.where;
    if (!w) out.push('  source:  (not a ⚡ ID: find it by hand)');
    else if (w.missing) out.push(`  source:  ${w.source} has no string for this ID (the ⚡ pack changed since the export)`);
    else {
      out.push(`  source:  ${w.source}  ${w.malayKey}${w.englishKey ? `  (English: ${w.englishKey})` : ''}`);
      out.push(`  built:   ${w.built}  ${w.builtKey}  (then ${w.build})`);
      if (f.stale) out.push(`  NOTE:    the sheet is out of date for this row; the source now reads: ${w.malay}${w.english ? ' / ' + w.english : ''}`);
    }
    out.push('');
  }
  return out.join('\n');
}

function main(argv) {
  const args = argv.filter((a) => !a.startsWith('--'));
  const pending = argv.includes('--pending');
  if (args.length !== 1) {
    console.error('usage: npm run review:fixes -- <csv export of the Review sheet> [--pending]');
    process.exit(2);
  }
  const rows = sheetRows(fs.readFileSync(args[0], 'utf8'));
  const fixes = collectFixes(rows);
  const ticked = rows.filter((r) => r.ok).length;
  console.log(`${rows.length} rows: ${ticked} ticked, ${fixes.length} with a Fix note, ${rows.filter((r) => !r.ok && !r.fix).length} with neither\n`);
  console.log(fixes.length ? format(fixes) : 'No Fix notes.\n');
  if (pending) {
    console.log('Not yet reviewed (no tick, no note):');
    for (const r of pendingRanges(rows)) console.log(r.from === r.to ? `  row ${r.from}  ${r.ids[0]}` : `  rows ${r.from} to ${r.to}  ${r.ids[0]} to ${r.ids[1]}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
