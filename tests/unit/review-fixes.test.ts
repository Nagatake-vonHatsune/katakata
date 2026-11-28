import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { collectFixes, format, locate, parseCsv, pendingRanges, sheetRows } from '../../tools/review-fixes.mjs';

const root = join(__dirname, '../..');
const csvPath = join(root, 'docs/review/stretch-lines.csv');
const HEAD = 'chapter,type,id,speaker,Malay,English,OK,Fix';

describe('npm run review:fixes (tools/review-fixes.mjs)', () => {
  it('parses quotes, doubled quotes, embedded commas and newlines, CRLF and LF, and a BOM', () => {
    expect(parseCsv('﻿a,"b,c","d ""e"""\r\n1,"x\ny",\r\n')).toEqual([
      ['a', 'b,c', 'd "e"'],
      ['1', 'x\ny', ''],
    ]);
    expect(parseCsv('a,b\n1,2')).toEqual([['a', 'b'], ['1', '2']]);
  });

  it('reads the repo CSV (BOM, CRLF): 635 rows, row numbers are sheet rows (header = 1)', () => {
    const rows = sheetRows(readFileSync(csvPath, 'utf8'));
    expect(rows).toHaveLength(635);
    expect(rows[0].row).toBe(2);
    expect(rows[0].id).toBe('ms-x01-d01');
    expect(rows[12].row).toBe(14);
    expect(rows[12].id).toBe('ms-x01-d09');
    expect(rows.every((r) => !r.ok && !r.fix)).toBe(true);
  });

  it('finds the source file and key of every ⚡ ID in the CSV (lines, wrong replies, frames, decoys)', () => {
    for (const r of sheetRows(readFileSync(csvPath, 'utf8'))) {
      const w: any = locate(r.id, root);
      expect(w, r.id).not.toBeNull();
      expect(w.missing, r.id).toBeFalsy();
      // The located source string is the CSV's own Malay (the CSV is made from the packs).
      expect(w.malay, r.id).toBe(r.malay);
      if (w.englishKey) expect(w.english, r.id).toBe(r.english);
    }
    expect(locate('ms-x01-d09', root)).toMatchObject({ source: 'content/source/stretch/x01.json', malayKey: 'lines[8].ms', englishKey: 'lines[8].en', builtKey: 'scenario.lines[8].ms' });
    expect(locate('ms-x01-d09#w2', root)).toMatchObject({ malayKey: 'lines[8].choices[1]', englishKey: 'lines[8].choices_en[1]' });
    expect(locate('ms-x01-f03', root)).toMatchObject({ malayKey: 'frames[2].example', englishKey: 'frames[2].meaning_en' });
    expect(locate('ms-x01-f03#d1', root)).toMatchObject({ malayKey: 'frames[2].decoys[0]', englishKey: null });
    expect((locate('ms-x04-d02', root) as any).source).toBe('content/source/stretch/x04.json');
    expect(locate('not-an-id', root)).toBeNull();
  });

  it('prints each Fix row beside its source file and key, from a Google-Sheets-style export (LF, TRUE / FALSE)', () => {
    const csv = [
      HEAD,
      '1,line,ms-x04-d01,Tanaka,"Selamat pagi.","Good morning.",TRUE,',
      '1,reply (wrong),ms-x01-d09#w1,Encik Rahman,"Baik. Selamat datang, Cik Mei Ling.","All right. Welcome, Ms Mei Ling.",FALSE,"Say ""Selamat datang"" differently"',
      '1,frame,ms-x01-f05,,"Selamat malam, Pak cik. Jaga diri, ya!","Good night, uncle. Take care of yourself!",FALSE,',
      '1,decoy,ms-x01-f05#d1,,minta,,FALSE,Not a good decoy',
    ].join('\n');
    const fixes = collectFixes(sheetRows(csv), root);
    expect(fixes.map((f: any) => [f.row, f.id, f.fix])).toEqual([
      [3, 'ms-x01-d09#w1', 'Say "Selamat datang" differently'],
      [5, 'ms-x01-f05#d1', 'Not a good decoy'],
    ]);
    const text = format(fixes);
    expect(text).toContain('row 3  ms-x01-d09#w1');
    expect(text).toContain('content/source/stretch/x01.json  lines[8].choices[0]  (English: lines[8].choices_en[0])');
    expect(text).toContain('content/ms/stretch/x01.json  scenario.lines[8].choices[0]  (then python3 -I tools/build_stretch.py 1)');
    expect(text).toContain('content/source/stretch/x01.json  frames[4].decoys[0]');
    expect(text).not.toContain('out of date');
  });

  it('marks a row whose text in the sheet is not what the source says any more (an old export)', () => {
    const csv = [HEAD, '1,reply (right),ms-x01-d09,Encik Rahman,"Baik. Terima kasih, Cik Mei Ling. Jaga diri.","All right. Thank you, Ms Mei Ling. Take care.",FALSE,Drop jaga diri'].join('\n');
    const [f] = collectFixes(sheetRows(csv), root);
    expect(f.stale).toBe(true);
    expect(format([f])).toContain('the sheet is out of date for this row; the source now reads: Baik. Terima kasih, Cik Mei Ling.');
  });

  it('says so for an ID it cannot place, and for a header with a missing column', () => {
    const [f] = collectFixes(sheetRows([HEAD, '1,line,hello,,a,b,,fix me'].join('\n')), root);
    expect(format([f])).toContain('not a ⚡ ID');
    expect(() => sheetRows('chapter,id\n1,x')).toThrow(/no "type" column/);
  });

  it('lists the rows with no tick and no note as ranges (--pending)', () => {
    const rows = sheetRows([HEAD, 'a,line,i1,,m,e,TRUE,', 'a,line,i2,,m,e,FALSE,', 'a,line,i3,,m,e,FALSE,', 'a,line,i4,,m,e,TRUE,', 'a,line,i5,,m,e,FALSE,note', 'a,line,i6,,m,e,,'].join('\n'));
    expect(pendingRanges(rows)).toEqual([
      { from: 3, to: 4, ids: ['i2', 'i3'] },
      { from: 7, to: 7, ids: ['i6', 'i6'] },
    ]);
  });

  it('runs as a command: node tools/review-fixes.mjs <csv> prints a summary and the Fix rows', () => {
    const dir = mkdtempSync(join(tmpdir(), 'review-fixes-'));
    const p = join(dir, 'review.csv');
    writeFileSync(p, [HEAD, '1,decoy,ms-x01-f05#d1,,minta,,FALSE,Not a good decoy', '1,line,ms-x01-d01,,m,e,TRUE,'].join('\n'));
    const out = execFileSync('node', [join(root, 'tools/review-fixes.mjs'), p, '--pending'], { cwd: root, encoding: 'utf8' });
    expect(out).toContain('2 rows: 1 ticked, 1 with a Fix note, 0 with neither');
    expect(out).toContain('row 2  ms-x01-f05#d1  (decoy)');
    expect(out).toContain('Not yet reviewed');
    expect(() => execFileSync('node', [join(root, 'tools/review-fixes.mjs')], { cwd: root, stdio: 'pipe' })).toThrow();
  });
});
