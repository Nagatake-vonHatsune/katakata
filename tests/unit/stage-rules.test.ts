import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runAffixGuard } from '../../tools/affix-guard.mjs';
import { Checker, fixtureAgrees, isExtensionPlace, loadLedger, loadRules, placedChapter, ruleProblems, runFixtureCase } from '../../tools/stage-rules.mjs';

const rulesDir = join(__dirname, '../../content/rules');
const source = JSON.parse(readFileSync(join(rulesDir, 'SOURCE.json'), 'utf8'));
const cases = JSON.parse(readFileSync(join(rulesDir, 'stage-rules-fixtures.json'), 'utf8')).cases;
const checker = new Checker();

describe('stage rules (maintained in Kata-Kata since 30 Nov 2026)', () => {
  it('SOURCE.json says the rules are maintained here, with the Cikgu Sensai origin', () => {
    expect(source.maintained_here).toBe(true);
    expect(source.origin.repository).toContain('Cikgu-Sensai');
    expect(source.origin.commit).toBe('7e436f382c39654211f9535fa366e30c06ddfb61');
    expect(Object.keys(source.files).sort()).toEqual(['en-fixtures.json', 'en.json', 'malay-proper-nouns.json', 'malay-roots.json', 'stage-rules-fixtures.json', 'stage-rules.json']);
    for (const name of Object.keys(source.files)) expect(() => JSON.parse(readFileSync(join(rulesDir, name), 'utf8')), name).not.toThrow();
  });
  it('has well-formed fixtures: unique ids, an expectation, a check for every fail, segments with a chapter or null', () => {
    const ids = cases.map((c: any) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const c of cases) {
      expect(['pass', 'fail'], c.id).toContain(c.expect);
      if (c.expect === 'fail') expect(['affix', 'ledger', 'register', 'malaysian-form'], c.id).toContain(c.check);
      expect(c.segments.length, c.id).toBeGreaterThan(0);
      for (const s of c.segments) expect(s.chapter === null || typeof s.chapter === 'number', c.id).toBe(true);
    }
  });
  it('runs all 232 fixtures (including expect_gaps / expect_no_gaps, ledger_rows and extension) with the expected result', () => {
    expect(cases).toHaveLength(232);
    const wrong = cases.filter((c: any) => !fixtureAgrees(c, runFixtureCase(checker, c))).map((c: any) => c.id);
    expect(wrong).toEqual([]);
  });
  it('matches a two-word disallowed form as the two words in order', () => {
    const seg = (text: string, kind = 'model') => [{ unit: 'fixture-c01', chapter: 1, source: 'fixture', text, kind }];
    const bad = (text: string) => Object.values(checker.inspect(seg(text)).violations).filter((e: any) => e.check === 'malaysian-form').map((e: any) => e.term);
    expect(bad('Sila tanda tangan di sini.')).toEqual(['tanda tangan']);
    expect(bad('Sila tandatangan di sini.')).toEqual([]);
    expect(bad('tangan tanda')).toEqual([]);
  });
  it('reads placement strictly from the place column', () => {
    expect(placedChapter('Ch1 (moved from Ch2; reviewed in Ch2)')).toBe(1);
    expect(placedChapter('Ch12 (unit 12A); Jambatan · Daily life')).toBe(12);
    expect(placedChapter('Dunia · Rumah terbuka (primes Ch9)')).toBe(9);
    expect(placedChapter('Ch15 (waits for Ch10)')).toBe(15);
    expect(placedChapter('Retired: duplicate of L-0330')).toBeNull();
    expect(placedChapter('')).toBeNull();
  });
  it('gates ter- forms tagged root at 16, and superlatives at 6 only', () => {
    for (const w of ['tertinggal', 'terlepas', 'terlupa']) expect([...checker.families(w, 15)]).toEqual(['ter- accident']);
    expect(checker.families('termurah', 6).size).toBe(0);
    expect(checker.families('masakan', 2).size).toBe(0);
  });
});

describe('rule data against the ledger (ported from Cikgu Sensai, test_whole_words_match_the_ledger and test_local_roots_are_shared)', () => {
  const { rules } = loadRules();
  const roots = JSON.parse(readFileSync(join(rulesDir, 'malay-roots.json'), 'utf8')).roots;
  const ledger = loadLedger();
  it('is consistent with the current ledger snapshot (L-0001 to the last row, none missing)', () => {
    expect(ledger.length).toBeGreaterThanOrEqual(2492);
    expect(ledger.at(-1)!.ID).toBe(`L-${String(ledger.length).padStart(4, '0')}`);
    expect(ruleProblems({ rules, roots, ledger })).toEqual([]);
  });
  it('every whole word is the first ledger row of its form, at the chapter the rule says', () => {
    for (const w of rules.whole_words) {
      expect(checker.rowsOf(w.form)[0].ID, w.form).toBe(w.ledger_id);
      expect(placedChapter(ledger.find((r: any) => r.ID === w.ledger_id)!['Kata-Kata place']), w.form).toBe(w.chapter);
    }
  });
  it('reports a whole word whose row or chapter moved', () => {
    const moved = JSON.parse(JSON.stringify(rules));
    moved.whole_words.find((w: any) => w.form === 'mesti').chapter = 12;
    moved.whole_words.find((w: any) => w.form === 'mesej').ledger_id = 'L-0001';
    moved.whole_words.push({ form: 'tiada', chapter: 1, ledger_id: 'L-9999', reason: 'x' });
    const found = ruleProblems({ rules: moved, roots, ledger }).join('\n');
    expect(found).toContain('«mesti»');
    expect(found).toContain('«mesej»');
    expect(found).toContain('L-9999 does not exist');
  });
  it('«terbaru» (L-1779) and «tertinggi» (L-1780) are Ch6 extension rows, so they are no whole words and pass the superlative check', () => {
    expect(new Set(rules.ter_superlatives)).toEqual(new Set(['termurah', 'terbesar', 'terbaik', 'tercantik', 'terbaru', 'tertinggi']));
    expect(checker.rowsOf('terbaru').map((r: any) => `${r.ID} ${r['Kata-Kata place']}`)).toEqual(['L-1779 Ch6 (extension)']);
    expect(checker.rowsOf('tertinggi').map((r: any) => `${r.ID} ${r['Kata-Kata place']}`)).toEqual(['L-1780 Ch6 (extension)']);
    expect(rules.whole_words.map((w: any) => w.form)).not.toContain('terbaru');
    expect(rules.whole_words.map((w: any) => w.form)).not.toContain('tertinggi');
  });
  it('a superlative with a row anywhere else is a mismatch', () => {
    const rows = (place: string, status = 'Draft') => [...ledger, { ...ledger[0], ID: 'L-9001', Malay: 'terpanjang', 'Kata-Kata place': place, 'Review status': status }];
    const r2 = { ...rules, ter_superlatives: [...rules.ter_superlatives, 'terpanjang'] };
    expect(ruleProblems({ rules: r2, roots, ledger: rows('Ch6 (extension)') })).toEqual([]);
    expect(ruleProblems({ rules: r2, roots, ledger: rows('Ch7 (extension)') }).join()).toContain('terpanjang');
    expect(ruleProblems({ rules: r2, roots, ledger: rows('Ch6') }).join()).toContain('terpanjang');
    expect(ruleProblems({ rules: r2, roots, ledger: rows('Retired: duplicate', 'Retired') })).toEqual([]);
  });
  it('malay-roots.json equals lookalike_roots.sam_local, and holds Sam\'s 17 Nov additions', () => {
    expect(new Set(roots)).toEqual(new Set(rules.lookalike_roots.sam_local));
    for (const w of ['belon', 'mekanik', 'meriah']) expect(roots).toContain(w);
    expect(ruleProblems({ rules, roots: [...roots, 'xx'], ledger }).join()).toContain('malay-roots.json');
    expect(ruleProblems({ rules, roots: roots.slice(1), ledger }).join()).toContain('malay-roots.json');
  });
});

describe('casual register pairs (30 Nov 2026): standard first, spoken marked', () => {
  const { rules } = loadRules();
  const pair = (spoken: string) => rules.register_pairs.find((p: any) => p.spoken === spoken);
  it('has the four pairs, standard to spoken, from chapter 17', () => {
    for (const [spoken, standard] of [['kesian', 'kasihan'], ['makin', 'semakin'], ['mak', 'emak'], ['ngantuk', 'mengantuk']]) {
      expect(pair(spoken).standard, spoken).toBe(standard);
      expect(pair(spoken).from_chapter, spoken).toBe(17);
    }
    expect(pair('mak').except).toEqual(['mak cik']);
  });
  it('their ledger rows are the Ch17 extension rows (L-2028 to L-2034, L-0768; chapter 19 teaches «semakin» again)', () => {
    const rows = (t: string) => checker.rowsOf(t).map((r: any) => `${r.ID} ${r['Kata-Kata place']}`);
    for (const t of ['kasihan', 'kesian', 'semakin', 'makin', 'emak', 'mak', 'mengantuk', 'ngantuk']) expect(rows(t), t).toEqual([expect.stringMatching(/Ch17 \(extension\)(; Ch\d\d)?$/)]);
  });
  it('«mak cik» (L-0035, a title) is no spoken «mak»', () => {
    const seg = (text: string, chapter = 17) => [{ unit: `fixture-c${chapter}`, chapter, source: 'fixture', text, kind: 'model' }];
    const reg = (text: string) => Object.values(checker.inspect(seg(text)).violations).filter((e: any) => e.check === 'register').map((e: any) => e.term);
    expect(reg('Mak cik datang.')).toEqual([]);
    expect(reg('Pak cik dan mak cik datang.')).toEqual([]);
    expect(reg('Mak saya datang.')).toEqual(['mak']);
    expect(reg('Mak cik dan mak saya datang.')).toEqual(['mak']);
  });
  it('the ⚡ 17 pack still passes them (cards: standard first, spoken marked)', () => {
    const x17 = JSON.parse(readFileSync(join(__dirname, '../../content/ms/stretch/x17.json'), 'utf8'));
    const order = x17.cards.map((c: any) => c.term);
    for (const [standard, spoken] of [['kasihan', 'kesian'], ['semakin', 'makin'], ['emak', 'mak'], ['mengantuk', 'ngantuk']]) {
      expect(order.indexOf(standard), standard).toBeGreaterThanOrEqual(0);
      expect(order.indexOf(standard), standard).toBeLessThan(order.indexOf(spoken));
      expect(x17.cards[order.indexOf(spoken)].note, spoken).toMatch(/^Spoken:/);
    }
    // x17 alone (no core packs before it): only the four new pairs are asked about; the standard form comes from its own earlier cards.
    const words = ['kesian', 'makin', 'mak', 'ngantuk'];
    expect(runAffixGuard([x17]).flags.filter((f: any) => f.check === 'register' && words.includes(f.word))).toEqual([]);
  });
});

describe('written -lah (Kata-Kata addition, 13 Nov 2026)', () => {
  const seg = (chapter: number, text: string) => [{ unit: `fixture-c${chapter}`, chapter, source: 'fixture', text, kind: 'model' }];
  const found = (chapter: number, text: string) => {
    const r = checker.inspect(seg(chapter, text));
    return [...Object.values(r.violations), ...Object.values(r.ledger_gaps)].map((e: any) => `${e.check}:${e.term}`);
  };
  it('reads «takpelah» as takpe + lah, like bolehkah, from chapter 17', () => {
    expect(found(17, 'Takpelah. Kita cari kedai lain.')).toEqual([]);
    expect(found(17, 'Bolehkah saya masuk?')).toEqual([]);
  });
  it('does not read it before the particle row is placed, nor in words that only end in -lah', () => {
    expect(found(16, 'Takpelah.')).toContain('ledger gap:takpelah');
    // masalah and salah have no ledger row and adalah has one (L-2066, 12 Dec 2026); what matters is that none is read as a base + lah.
    const lah = (text: string) => checker.inspect(seg(17, text)).derivations.filter((d: any) => d.rule === '-lah');
    expect(lah('Itu masalah saya. Dia adalah guru. Itu salah.')).toEqual([]);
    expect(lah('Takpelah.')).toHaveLength(1);
    expect(found(17, 'Xyzlah.')).toContain('ledger gap:xyzlah');
  });
});

describe('stage-aware affix guard', () => {
  const pack = (chapter: number, term: string, tag = 'root') => ({ kind: 'kelas', id: `t${chapter}`, chapter, cards: [{ id: `ms-t-${chapter}`, term, affix_tag: tag }] });
  it('checks each text at its own chapter', () => {
    expect(runAffixGuard([pack(9, 'bercakap')]).flags).toHaveLength(1);
    expect(runAffixGuard([pack(10, 'bercakap')]).flags).toHaveLength(0);
  });
  it('a later chapter chunk never exempts its words in Stage 1', () => {
    // Even tagged chunk, a Stage 2 form in a chapter 9 pack fails: exemptions start at their own chapter.
    expect(runAffixGuard([pack(9, 'berjumpa', 'chunk')]).flags.some((f) => f.check === 'affix')).toBe(true);
    expect(runAffixGuard([pack(9, 'Selamat berkenalan', 'chunk')]).flags).toHaveLength(0);
  });
  it('holds Stage 2 Kelas packs to every check (ledger placement and gaps too)', () => {
    expect(runAffixGuard([pack(10, 'menyewa')]).flags.some((f) => f.check === 'affix')).toBe(true);
    expect(runAffixGuard([pack(10, 'jiran')]).flags).toHaveLength(0);
    expect(runAffixGuard([pack(10, 'blok')]).flags.some((f) => f.check === 'ledger')).toBe(true);
    expect(runAffixGuard([pack(9, 'blok')]).flags).toHaveLength(0);
  });
});

describe('rows with no chapter (shared rule, Cikgu Sensai step 6c-1, rules commit 909596e)', () => {
  const seg = (chapter: number, text: string) => [{ unit: `fixture-c${chapter}`, chapter, source: 'fixture', text, kind: 'model' }];
  const row = (id: string, malay: string, place = '', extra: Record<string, string> = {}) => ({ ID: id, Malay: malay, 'Kata-Kata place': place, 'Affix tag': 'root', Origin: 'Hanashishou bridge batch 1', 'Review status': 'Draft', POS: '', ...extra });
  const keys = (c: any, text: string, ch = 10) => Object.values(c.inspect(seg(ch, text)).violations).map((e: any) => `${e.check}:${e.term}`);
  const gaps = (c: any, text: string, ch = 10) => Object.values(c.inspect(seg(ch, text)).ledger_gaps).map((e: any) => e.term);
  it('an unplaced row is no root: «biasanya» (placed) stays a whole word, with no exemption by origin', () => {
    const base = [row('L-0001', 'biasanya', 'Ch10', { Origin: 'Vocab Bank v2' })];
    const withRoot = [...base, row('L-1351', 'biasa')];
    expect(keys(new Checker({ ledger: base }), 'Biasanya saya pergi.')).toEqual([]);
    expect(keys(new Checker({ ledger: withRoot }), 'Biasanya saya pergi.')).toEqual([]);
    expect(gaps(new Checker({ ledger: withRoot }), 'Biasanya saya pergi.')).not.toContain('biasa');
  });
  it('a row with no chapter counts as no row in a chaptered unit (a gap), whatever its origin', () => {
    const other = [row('L-0001', 'biasanya', 'Ch10', { Origin: 'Vocab Bank v2' }), row('L-0002', 'biasa', '', { Origin: 'Vocab Bank v2' })];
    expect(keys(new Checker({ ledger: other }), 'Biasa sahaja.')).toEqual([]);
    expect(gaps(new Checker({ ledger: other }), 'Biasa sahaja.')).toEqual(['biasa', 'sahaja']);
  });
  it('whole word from its row, or earlier only as a taught affix sense plus a placed root (Sam, 10 Dec 2026); a retired row is not live', () => {
    // se- + a time noun is taught in no chapter, so a seminggu whose row is Ch10 is not se- + minggu in chapter 4.
    const l = [row('L-0001', 'minggu', 'Ch2', { Origin: 'Vocab Bank v2' }), row('L-0002', 'seminggu', 'Ch10', { Origin: 'Vocab Bank v2' })];
    expect(keys(new Checker({ ledger: l }), 'seminggu', 4)).toEqual(['ledger:seminggu']);
    expect(new Checker({ ledger: l }).derivation('seminggu', 4)).toBeNull();
    expect(new Checker({ ledger: l }).derivation('seminggu', 10)).toBeNull();
    expect(keys(new Checker({ ledger: l }), 'seminggu', 10)).toEqual([]);
    // Placed from Ch4 (L-1275, L-1063 after Journal 341), it is a whole word at 4.
    const placed = [row('L-0001', 'minggu', 'Ch4', { Origin: 'Vocab Bank v2' }), row('L-0002', 'seminggu', 'Ch4; Ch10 (unit 10A)', { Origin: 'Vocab Bank v2' })];
    expect(keys(new Checker({ ledger: placed }), 'seminggu', 4)).toEqual([]);
    expect(new Checker({ ledger: placed }).derivation('seminggu', 4)).toBeNull();
    // di- is taught from chapter 9, so disemak (row Ch18) is di- + the placed semak from chapter 11 on, not before 9.
    const d = [row('L-0003', 'semak', 'Ch11', { 'Affix tag': 'root' }), row('L-0004', 'disemak', 'Kata-Kata practice pool (not core); Dunia · Kata biasa (primes Ch18)', { 'Affix tag': 'di-' })];
    expect(new Checker({ ledger: d }).derivation('disemak', 11)).toEqual(['semak', 'di- passive']);
    expect(new Checker({ ledger: d }).derivation('disemak', 8)).toBeNull();
    const retired = [row('L-0001', 'minggu', 'Ch2'), row('L-0002', 'seminggu', 'Retired: duplicate', { 'Review status': 'Retired' })];
    expect(new Checker({ ledger: retired }).ownRow('seminggu')).toBe(false);
  });
});

describe('extension rows (shared rule, rules commit fc7dec4)', () => {
  const rows = [
    { ID: 'X-1', Malay: 'pertandingan', 'Kata-Kata place': 'Ch6 (extension)', POS: 'n' },
    { ID: 'X-2', Malay: 'tanding', 'Kata-Kata place': 'Ch4 (extension)', POS: 'v' },
  ];
  const seg = (chapter: number, text: string, extension?: boolean | number) => ({ unit: `fixture-c${chapter}`, chapter, source: 'fixture', text, kind: 'model', extension });
  const found = (c: any, segs: any[]) => {
    const r = c.inspect(segs);
    return [...Object.values(r.violations), ...Object.values(r.ledger_gaps)].map((e: any) => `${e.check}:${e.term}`);
  };
  it('reads the extension mark from the place column (a core ChN at the same chapter wins)', () => {
    expect(placedChapter('Ch4 (extension)')).toBe(4);
    expect(isExtensionPlace('Ch4 (extension)')).toBe(true);
    expect(isExtensionPlace('Ch4')).toBe(false);
    expect(isExtensionPlace('Ch12 (unit 12A); Jambatan · Daily life')).toBe(false);
    expect(isExtensionPlace('Retired: was Ch4 (extension)')).toBe(false);
    expect(isExtensionPlace('Ch4; Ch4 (extension)')).toBe(false);
    expect(isExtensionPlace('Ch4 (extension); Ch9')).toBe(true);
  });
  it('one call can mix core and extension segments', () => {
    const c = new Checker({ extraRows: rows });
    expect(found(c, [seg(8, 'pertandingan', true)])).toEqual([]);
    expect(found(c, [seg(9, 'pertandingan')])).toEqual(['ledger gap:pertandingan']);
  });
  it("Kata-Kata's own-chapter view (a ⚡ pack of chapter N) places only ChN (extension) rows", () => {
    const c = new Checker({ extraRows: rows });
    expect(found(c, [seg(6, 'pertandingan', 6)])).toEqual([]);
    // ⚡ 9 may not use chapter 6's extension word: it counts as no row there.
    expect(found(c, [seg(9, 'pertandingan', 9)])).toEqual(['ledger gap:pertandingan']);
    expect(found(c, [seg(4, 'tanding', 4)])).toEqual([]);
  });
});

describe('se- and ter- forms with no row of their own (Sam, 9 and 10 Dec 2026, Journal 340 and 342)', () => {
  const rules = loadRules().rules;
  const seg = (chapter: number, text: string, extension?: number) => [{ unit: `fixture-c${chapter}`, chapter, source: 'fixture', text, kind: 'model', extension }];
  const bad = (chapter: number, text: string) => Object.values(checker.inspect(seg(chapter, text)).violations).map((e: any) => `${e.check}:${e.term}`);
  it('keeps the sense table: counter 8, ter- 16, equative and time not taught', () => {
    const by = Object.fromEntries(rules.affix_senses.map((x: any) => [x.sense, x.chapter]));
    expect(by).toEqual({ 'se- counter': 8, 'se- equative': null, 'se- + time noun': null, 'ter- superlative': 16, 'ter- accident': 16 });
  });
  it('«disemak» passes at chapter 11 (di- + semak) and fails at 8; «seminggu» and «sebulan» pass at chapter 4 as whole words (L-1275, L-1063)', () => {
    expect(bad(11, 'disemak')).toEqual([]);
    expect(bad(8, 'disemak')).toContain('ledger:disemak');
    for (const w of ['seminggu', 'sebulan']) {
      expect(bad(4, w), w).toEqual([]);
      expect(bad(3, w), `${w} before its row`).toContain(`ledger:${w}`);
    }
  });
  it('«semasa» fails at chapter 13 and passes at 14', () => {
    expect(bad(13, 'semasa')).toEqual(['ledger:semasa']);
    expect(bad(14, 'semasa')).toEqual([]);
  });
  it('sebesar, semurah, termahal, terkecil and seluas fail at chapter 6', () => {
    for (const w of ['sebesar', 'semurah', 'termahal', 'terkecil', 'seluas']) expect(bad(6, w), w).toContain(`affix:${w}`);
  });
  it('seorang and sebuah pass at their teaching chapter (8) and not before', () => {
    expect(bad(8, 'seorang')).toEqual([]);
    expect(bad(8, 'sebuah')).toEqual([]);
    expect(bad(7, 'seorang')).toContain('affix:seorang');
    expect(bad(7, 'sebuah')).toContain('ledger:sebuah');
  });
  it('sekolah, sekarang, selalu, setiap, sebab, semua, terima and terus pass at their own rows', () => {
    for (const [ch, w] of [[2, 'sekolah'], [4, 'sekarang'], [4, 'selalu'], [4, 'setiap'], [5, 'sebab'], [8, 'semua'], [7, 'terus']] as const) {
      expect(bad(ch, w), w).toEqual([]);
      expect(bad(ch - 1, w), `${w} before its row`).toContain(`ledger:${w}`);
    }
    // terima is L-1349, Ch9 (extension): placed in ⚡ 9 content only
    expect(Object.values(checker.inspect(seg(9, 'terima', 9)).violations)).toEqual([]);
  });
  it('productive ter- + an adjective opens at 16, the listed superlatives at 6', () => {
    expect(bad(15, 'termahal')).toContain('affix:termahal');
    expect(bad(16, 'termahal')).toEqual([]);
    expect(bad(6, 'terbaru')).toEqual([]);
    expect(bad(5, 'terbaru')).toContain('affix:terbaru');
  });
});
