// The multilingual ledger seed (content/ledger/seed/, tools/ledger/seed_multilingual.py; design note v2, phase P1).
// The checks here read the committed CSVs with their own parser, so they do not trust the tool's own `check`.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '../..');
const seedDir = join(root, 'content', 'ledger', 'seed');
const tool = join(root, 'tools', 'ledger', 'seed_multilingual.py');
const TABS = ['senses', 'english', 'japanese', 'links', 'languages'];

/** RFC 4180 CSV: quoted fields, doubled quotes, CRLF or LF. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const table = (dir: string, name: string) => {
  const [head, ...rows] = parseCsv(readFileSync(join(dir, name), 'utf8'));
  return rows.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
};
const build = (out: string, ...args: string[]) =>
  execFileSync('python3', ['-I', tool, 'build', '--out', out, ...args], { cwd: root, encoding: 'utf8' });
const gitBlob = (buf: Buffer) => createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buf.length}\0`), buf])).digest('hex');

const ledger = table(join(root, 'content', 'ledger'), 'malay-ledger.csv');
const senses = table(seedDir, 'senses.csv');
const english = table(seedDir, 'english.csv');
const japanese = table(seedDir, 'japanese.csv');
const links = table(seedDir, 'links.csv');
const review = table(seedDir, 'seed-review.csv');
const rules = JSON.parse(readFileSync(join(root, 'content', 'rules', 'stage-rules.json'), 'utf8'));
const concepts = JSON.parse(readFileSync(join(root, 'content', 'concepts', 'concepts.json'), 'utf8'));
const source = JSON.parse(readFileSync(join(seedDir, 'SOURCE.json'), 'utf8'));

describe('multilingual ledger seed (content/ledger/seed/)', () => {
  it('a second run gives identical bytes, and equals the committed seed while its inputs are unchanged', () => {
    const a = mkdtempSync(join(tmpdir(), 'seed-a-'));
    const b = mkdtempSync(join(tmpdir(), 'seed-b-'));
    build(a);
    build(b);
    const files = readdirSync(a).sort();
    expect(files).toEqual(['SOURCE.json', 'english.csv', 'japanese.csv', 'languages.csv', 'links.csv', 'seed-report.md', 'seed-review.csv', 'senses.csv']);
    for (const f of files) expect(readFileSync(join(b, f)).equals(readFileSync(join(a, f))), f).toBe(true);
    const ledgerNow = gitBlob(readFileSync(join(root, 'content', 'ledger', 'malay-ledger.csv')));
    if (ledgerNow === source.ledger.blob) {
      // the seed was built from this snapshot: the committed files must be what the tool makes now
      for (const f of files) expect(readFileSync(join(seedDir, f)).equals(readFileSync(join(a, f))), f).toBe(true);
    }
  }, 60_000);

  it('has the header of each tab (design note section 1, English with the v2 TSL and TOEIC topic columns)', () => {
    const head = (t: string) => parseCsv(readFileSync(join(seedDir, `${t}.csv`), 'utf8'))[0];
    expect(head('senses')).toEqual(['ID', 'Gloss (EN)', 'Gloss (JA)', 'Word class', 'Concepts', 'Domain', 'Distinction', 'JA review', 'Status', 'Merged into', 'Origin', "Sam's notes", 'Last changed', 'Changed by']);
    expect(head('english')).toContain('TSL');
    expect(head('english')).toContain('TOEIC topic');
    expect(head('english').indexOf('TSL')).toBe(head('english').indexOf('EVP level') + 1);
    expect(head('japanese')[10]).toBe('ja_review');
    expect(head('links')).toEqual(['ID', 'From ID', 'From form', 'Type', 'Fit / subtype', 'To ID', 'To form', 'Trap form', 'Correct ID', 'Note (EN)', 'Note (JA)', 'Evidence', 'Status', 'JA review', 'Last changed', 'Changed by']);
    for (const t of TABS) expect(readFileSync(join(seedDir, `${t}.csv`)).subarray(0, 3).equals(Buffer.from([0xef, 0xbb, 0xbf])), t).toBe(false);
  });

  it('numbers every tab from 0001 without gaps, changed by «Claude (seed)», and leaves TSL, TOEIC topic and EVP blank', () => {
    for (const [rows, p] of [[senses, 'S-'], [english, 'E-'], [japanese, 'J-'], [links, 'R-']] as const) {
      rows.forEach((r, i) => expect(r.ID).toBe(`${p}${String(i + 1).padStart(4, '0')}`));
      // Rows retired after the seed (Sam, 11 Dec 2026) were changed on his decision.
      for (const r of rows) expect(r['Changed by']).toBe(r.Status === 'Retired' ? "Claude (Sam's decision)" : 'Claude (seed)');
    }
    for (const r of english) {
      expect([r.TSL, r['TOEIC topic'], r['EVP level'], r['EVP checked']]).toEqual(['', '', '', '']);
      expect(['standard', 'British', 'American', 'Malaysian English', 'Japanese-English']).toContain(r.Variety);
    }
    for (const r of japanese) expect(r.ja_review).toBe('pending');
    for (const r of senses) expect(r['JA review']).toBe('pending');
  });

  it('records the source commits', () => {
    expect(source.ledger.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(source.hanashishou.commit).toBe('0c6cef2805adb5b603152eddb602167c666a24d7');
    const input = JSON.parse(readFileSync(join(seedDir, 'hanashishou-input.json'), 'utf8'));
    expect(input.source).toBe(`hanashishou@${input.commit}`);
    for (const r of senses) expect(r.Origin).toMatch(/@[0-9a-f]{7}/);
  });

  it('resolves every Links ID within the seed (or to a live ledger row)', () => {
    const ids = new Set([...senses, ...english, ...japanese, ...links].map((r) => r.ID));
    const live = new Set(ledger.filter((r) => r['Review status'] !== 'Retired').map((r) => r.ID));
    for (const l of links.filter((l) => l.Status !== 'Retired')) {
      for (const k of ['From ID', 'To ID', 'Correct ID']) {
        const v = l[k];
        if (!v) continue;
        expect(v.startsWith('L-') ? live.has(v) : ids.has(v), `${l.ID} ${k} ${v}`).toBe(true);
      }
      if (l.Type === 'sense') expect(l['To ID'], l.ID).toMatch(/^S-/);
    }
    const byId = new Map(senses.map((s) => [s.ID, s]));
    for (const l of links.filter((l) => l.Type === 'sense')) expect(byId.get(l['To ID'])!.Status, l.ID).not.toBe('Merged');
  });

  it('gives every live ledger row and every English and Japanese row a sense link, and no Retired L- row a live link', () => {
    const live = links.filter((l) => l.Status !== 'Retired');
    const withSense = new Set(live.filter((l) => l.Type === 'sense').map((l) => l['From ID']));
    // Retired after the seed (Sam, 11 Dec 2026): set, lupakan, fon keep their senses (no ID moves); their links are Retired.
    const after = ['L-0703', 'L-1689', 'L-1841'];
    const retired = ledger.filter((r) => r['Review status'] === 'Retired').map((r) => r.ID);
    expect(retired).toHaveLength(12); // L-2040 kotak retired 9 Dec (merged into L-0359); the three above on 11 Dec; L-2047 bas 12 Dec (merged into L-0339 «bas / teksi»); L-2437 mata air 22 Dec (a duplicate of L-2419)
    // Rows added after the seed (L-2042 on, Sam 12 Dec 2026) take their senses and links in content/ledger/ (checked by content:check); the seed stays as built.
    const seeded = ledger.filter((r) => r.ID <= 'L-2041');
    for (const r of seeded) expect(withSense.has(r.ID), r.ID).toBe(r['Review status'] !== 'Retired');
    for (const r of [...english, ...japanese]) expect(withSense.has(r.ID), r.ID).toBe(true);
    for (const l of live) for (const id of retired) expect([l['From ID'], l['To ID'], l['Correct ID']]).not.toContain(id);
    for (const s of senses) for (const id of retired.filter((x) => !after.includes(x))) expect(s.Origin.includes(`${id} `) || s.Origin.endsWith(id)).toBe(false);
    for (const l of links.filter((l) => l.Status === 'Retired')) expect([l['From ID'], l['To ID'], l['Correct ID']].some((x) => after.includes(x)), l.ID).toBe(true);
    const byId = new Map(senses.map((s) => [s.ID, s]));
    expect(['S-0708', 'S-1691', 'S-1843'].map((id) => byId.get(id)!.Origin)).toEqual(after.map((id) => `Seed from ${id} @d18aeac`));
    // A sense only a retired row linked to is Retired too; «Deal!» stays, as Hanashishou's English «deal» still links to it.
    expect(['S-0708', 'S-1691', 'S-1843'].map((id) => byId.get(id)!.Status)).toEqual(['Draft', 'Retired', 'Retired']);
  });

  it('keeps every register link in agreement with the register pairs of content/rules/', () => {
    const malay = new Map(ledger.map((r) => [r.ID, r.Malay]));
    const pairs = new Set(rules.register_pairs.map((p: any) => `${p.standard.toLowerCase()} > ${p.spoken.toLowerCase()}`));
    // A link of a row retired after the seed (setuju > set, R-2081) shows Retired; its pair left content/rules/ on 11 Dec 2026.
    const reg = links.filter((l) => l.Type === 'register' && l.Status !== 'Retired');
    expect(reg.length).toBeGreaterThan(20);
    for (const l of reg) {
      const from = (l['From form'] || malay.get(l['From ID'])!).toLowerCase();
      const to = (l['To form'] || malay.get(l['To ID'])!).toLowerCase();
      expect(pairs.has(`${from} > ${to}`), `${l.ID} ${from} > ${to}`).toBe(true);
      expect(malay.get(l['From ID'])).toContain(l['From form']);
      expect(malay.get(l['To ID'])).toContain(l['To form']);
      expect(l['Fit / subtype']).toBe('spoken');
    }
  });

  it('uses only concept IDs from content/concepts/concepts.json', () => {
    const known = new Set(concepts.concepts.map((c: any) => c.id));
    let tagged = 0;
    for (const s of senses) {
      const tags = s.Concepts ? s.Concepts.split('; ') : [];
      if (tags.length) tagged++;
      for (const t of tags) expect(known.has(t), `${s.ID} ${t}`).toBe(true);
    }
    expect(tagged).toBeGreaterThan(100);
  });

  it('holds the 37 Hanashishou false friends with their subtypes, a trap form and a correct word each', () => {
    const ff = links.filter((l) => l.Type === 'false_friend');
    expect(ff).toHaveLength(37);
    const subs: Record<string, number> = {};
    for (const l of ff) {
      subs[l['Fit / subtype']] = (subs[l['Fit / subtype']] ?? 0) + 1;
      expect(l['Trap form'], l.ID).not.toBe('');
      expect(l['Correct ID'], l.ID).toMatch(/^E-/);
      expect(l.Evidence, l.ID).toMatch(/^lesson:[a-z-]+#[a-z]+-[le]\d+/);
      expect(l['Note (EN)'] && l['Note (JA)'], l.ID).toBeTruthy();
      if (['wasei', 'loan'].includes(l['Fit / subtype']) && l['Trap form'] !== 'viking') expect(l['To ID'], l.ID).toBe('');
    }
    expect(Object.keys(subs).sort()).toEqual(['calque', 'katakana', 'loan', 'local', 'wasei']);
    expect(ff.reduce((n, l) => n + l.Evidence.split('; ').length, 0)).toBe(43);
    const cooler = ff.find((l) => l['Trap form'] === 'cooler')!;
    expect(japanese.find((j) => j.ID === cooler['From ID'])!.Japanese).toBe('クーラー');
    expect(english.find((e) => e.ID === cooler['Correct ID'])!.English).toBe('aircon');
  });

  it('stores no equivalent or partial links (they are derived from shared senses)', () => {
    expect(new Set(links.map((l) => l.Type))).toEqual(new Set(['sense', 'register', 'variant', 'false_friend']));
  });

  it('lists every decision in seed-review.csv with a proposal and Sam\'s verdict, and merges only on a verdict', () => {
    const cats = new Set(review.map((r) => r.Category));
    for (const c of ['M2 split', 'M3 same EN and JA gloss', 'M5 same EN gloss, different JA', 'M6 extra gloss', 'M7 standard and spoken rows',
      'English word, no sense match', 'Japanese word, no sense match']) expect(cats.has(c), c).toBe(true);
    for (const r of review) {
      expect(r.Proposed, r['Review ID']).not.toBe('');
      expect(r["Sam's verdict"], r['Review ID']).not.toBe('');
    }
    expect(new Set(review.map((r) => r['Review ID'])).size).toBe(review.length);
    // every merge comes from one of Sam's verdicts
    for (const s of senses.filter((x) => x.Status === 'Merged')) expect(s["Sam's notes"], s.ID).toMatch(/^Sam's verdict on /);
  });

  /** Builds from the committed review file with every verdict cleared and then the given ones set. */
  const buildWith = (verdicts: Record<string, [string, string?]>) => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-v-'));
    const [head, ...rows] = parseCsv(readFileSync(join(seedDir, 'seed-review.csv'), 'utf8'));
    for (const r of rows) {
      const [v, n = ''] = verdicts[r[0]] ?? [''];
      r[9] = v;
      r[10] = n;
    }
    const q = (c: string) => (/[",\r\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c);
    writeFileSync(join(dir, 'review.csv'), [head, ...rows].map((r) => r.map(q).join(',')).join('\r\n') + '\r\n');
    build(join(dir, 'out'), '--review', join(dir, 'review.csv'));
    expect(spawnSync('python3', ['-I', tool, 'check', join(dir, 'out')], { cwd: root }).status).toBe(0);
    return { senses: table(join(dir, 'out'), 'senses.csv'), links: table(join(dir, 'out'), 'links.csv') };
  };
  const senseOf = (ls: Record<string, string>[], lid: string) => ls.filter((l) => l['From ID'] === lid && l.Type === 'sense').map((l) => l['To ID']);

  it('applies Sam\'s verdicts on the next build and keeps every existing ID', () => {
    const base = buildWith({});
    expect(base.senses.filter((a) => a.Status === 'Merged')).toHaveLength(0);
    const after = buildWith({ 'M3:L-0128+L-1123': ['Accept'], 'M2:L-0261': ['Keep one sense'], 'CT:passive': ['Reject'], 'M6:L-0168:1': ['Accept'] }).senses;
    for (const s of base.senses) expect(after.find((a) => a.ID === s.ID)!['Gloss (EN)']).toBe(s['Gloss (EN)']);
    // the committed seed keeps every seeded ID too, while the ledger snapshot is the one it was built from (after P3 the sheet's
    // tabs, snapshot in content/ledger/, are the record: a later Meaning edit in the ledger changes what a rebuild would gloss)
    if (gitBlob(readFileSync(join(root, 'content', 'ledger', 'malay-ledger.csv'))) === source.ledger.blob)
      for (const s of base.senses) expect(senses.find((a) => a.ID === s.ID)!['Gloss (EN)']).toBe(s['Gloss (EN)']);
    // Ledger rows added after P3 get their senses in the sheet (Senses tab), so a rebuild may number past the seed's last ID
    // (269 Hanashishou Level Check rows, 22 Dec 2026): within the seed's own range every rebuilt ID still exists.
    else for (const s of base.senses.filter((a) => a.ID <= senses.at(-1)!.ID)) expect(senses.some((a) => a.ID === s.ID)).toBe(true);
    const sid = (lid: string) => senseOf(base.links, lid)[0];
    expect(after.find((a) => a.ID === sid('L-1123'))).toMatchObject({ Status: 'Merged', 'Merged into': sid('L-0128') });
    expect(after.filter((a) => a.Status === 'Merged')).toHaveLength(2);
    expect(after.some((a) => a.Concepts.includes('passive'))).toBe(false);
    expect(after.at(-1)).toMatchObject({ 'Gloss (EN)': 'moon', 'Gloss (JA)': '月' });
  }, 120_000);

  it('takes New, another row\'s sense, gloss notes and a partial merge as verdicts', () => {
    const base = buildWith({});
    const sid = (lid: string) => senseOf(base.links, lid)[0];
    const out = buildWith({
      'M6:L-2036:1': ['New', 'EN: light (of colours) | JA new: （色が）薄い | JA main: 若い'],
      'M6:L-0432:1': ['M6:L-2036:1'],
      'M5:L-0479+L-0644+L-1689': [`Merge ${sid('L-0644')} into ${sid('L-0479')}`],
      'M7:L-1255+L-0703': ['Keep apart', 'not in common use'],
    });
    const made = out.senses.at(-1)!;
    expect(made).toMatchObject({ 'Gloss (EN)': 'light (of colours)', 'Gloss (JA)': '（色が）薄い' });
    expect(senseOf(out.links, 'L-2036')).toContain(made.ID);
    expect(senseOf(out.links, 'L-0432')).toContain(made.ID);
    expect(out.senses.find((s) => s.ID === sid('L-2036'))!['Gloss (JA)']).toBe('若い');
    expect(senseOf(out.links, 'L-0644')).toEqual([sid('L-0479')]);
    expect(senseOf(out.links, 'L-1689')).toEqual([sid('L-1689')]);
    expect(out.senses.find((s) => s.ID === sid('L-0703'))!.Distinction).toBe('not in common use');
  }, 120_000);

  it('verify accepts a faithful read-back and reports a changed cell', () => {
    const dir = mkdtempSync(join(tmpdir(), 'seed-r-'));
    const rows = parseCsv(readFileSync(join(seedDir, 'english.csv'), 'utf8'));
    // what get_values returns: trailing empty cells dropped, a date in the sheet's own format
    const read = rows.map((r) => { const c = [...r]; while (c.length && c.at(-1) === '') c.pop(); return c; });
    read[1][18] = '04/12/2026';
    writeFileSync(join(dir, 'a.json'), JSON.stringify({ values: read.slice(0, 200) }));
    writeFileSync(join(dir, 'b.json'), JSON.stringify({ values: read.slice(200) }));
    const ok = spawnSync('python3', ['-I', tool, 'verify', 'english', join(dir, 'a.json'), join(dir, 'b.json')], { cwd: root, encoding: 'utf8' });
    expect(ok.status, ok.stdout).toBe(0);
    read[5][1] = 'changed';
    writeFileSync(join(dir, 'a.json'), JSON.stringify({ values: read.slice(0, 200) }));
    const bad = spawnSync('python3', ['-I', tool, 'verify', 'english', join(dir, 'a.json'), join(dir, 'b.json')], { cwd: root, encoding: 'utf8' });
    expect(bad.status).toBe(1);
    expect(bad.stdout).toContain('B6');
  });
});
