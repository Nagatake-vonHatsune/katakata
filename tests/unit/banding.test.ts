// Lebih & Paling (src/core/banding.ts): the word lists against the ledger, the guard (every Malay string the generators can
// produce runs the stage checker at chapter 6, malaysian-form included, and must come out clean), the truth rule (an option is
// right exactly when its claim holds for the picture), the rounds, the learner record, and the review file
// docs/review/banding-ms-lines.csv.
//
// Remake the review file after a change to the generators: npm run banding:review
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Checker, isExtensionPlace, loadLedger, placedChapter } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';
import guruC06 from '../../content/guru/ms/c06.json';
import packC06 from '../../content/ms/kelas/c06.json';
import { accepted, indonesianForms } from '../../src/core/nombor';
import {
  ADJS, adjsFor, allExchanges, allSentences, BANDING_CHAPTER, BANDING_JA_REVIEW, BANDING_PART_MS, BANDING_PARTS, bandingItem, buildMatches, claimReading,
  DECOY_WORDS, DEGREE_ADJ_LEDGER, explorerItems, explorerSays, explorerStart, explorerStrings, DEGREE_ITEMS, holds, HS_EPISODES, LEVELS, levelOf, manaStrings, PART_SOURCES, partClaims, partSentences, pictureFor,
  questionStrings, round, SCENES, SCENES_ORDER, sceneClaims, scenesFor, sentenceQuestion, tilesOf, trueClaims, WORDS, type BandingQuestion, type BandingShown,
  type Claim, type Rng,
} from '../../src/core/banding';
import { allExchanges2, allSentences2, BANDING_L2_CHAPTER, claimPool2, explorerStrings2, L2_PARTS, partSentences2, type Claim2 } from '../../src/core/banding2';
import * as st from '../../src/core/state';
import { mergeStates } from '../../src/core/savefile';
import { buildReportHtml } from '../../src/core/progressreport';
import type { AppState } from '../../src/core/types';

function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ledger = loadLedger() as Array<Record<string, string>>;
const byId = new Map(ledger.map((r) => [r.ID, r]));
const corePlaced = (id: string) => {
  const r = byId.get(id)!;
  return isExtensionPlace(r['Kata-Kata place']) ? null : placedChapter(r['Kata-Kata place']);
};
const forms = (w: string) => ledger.filter((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));

/** A Malay string as the drill shows it, with the label it carries on screen. */
interface Shown { text: string; label?: string }

/** Every Malay string the drill can show or speak. */
function everyString(): Shown[] {
  const out: Shown[] = [];
  const reading = (r: { text: string; variants: Array<{ text: string; label: string }> }) => {
    out.push({ text: r.text });
    for (const v of r.variants) out.push({ text: v.text, label: v.label });
  };
  // Every claim of every scene (the sentences and every wrong option a read question can offer), and the degree claims.
  for (const sc of SCENES_ORDER) for (const c of sceneClaims(sc)) reading(claimReading(c));
  for (const c of partClaims('sangat')) reading(claimReading(c));
  for (const s of allSentences()) reading(s.reading);
  for (const e of allExchanges()) {
    out.push({ text: e.question.ms });
    for (const o of e.options) out.push({ text: o });
    reading(e.answer);
  }
  for (const s of manaStrings()) out.push({ text: s });
  for (const s of explorerStrings()) out.push({ text: s });
  for (const w of DECOY_WORDS) out.push({ text: w });
  for (const p of BANDING_PARTS) out.push({ text: BANDING_PART_MS[p] });
  // The explorer's chips: the adjectives, the degree words, the item names.
  for (const a of Object.values(ADJS)) out.push({ text: a.ms }, ...(a.se ? [{ text: a.se.word }] : []), ...(a.ter ? [{ text: a.ter.word }] : []));
  for (const l of LEVELS) out.push({ text: l });
  for (const w of ['sekali', 'amat', 'lebih', 'kurang', 'sama', 'paling', 'daripada', 'dengan', 'yang mana', 'pilih']) out.push({ text: w });
  for (const sc of SCENES_ORDER) for (const i of SCENES[sc].items) out.push({ text: i.ms });
  for (const d of DEGREE_ITEMS) out.push({ text: d.ms }, { text: d.adj });
  return out;
}

/** Multi-word core rows placed at chapter 6 or earlier («yang mana», «hari ini»): a word inside one is that row's. */
const CHUNKS = ledger
  .flatMap((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).filter((m) => m.includes(' ') && (corePlaced(r.ID) ?? 99) <= BANDING_CHAPTER))
  .sort((a, b) => b.length - a.length);
const stripChunks = (text: string) => CHUNKS.reduce((t, c) => t.replace(new RegExp(`(^|\\s)${c}(?=\\s|$)`, 'g'), ' '), ` ${text} `).trim();

/** The guard: the stage checker at chapter 6 (every check, malaysian-form included) plus Nombor & Masa's Indonesian list. */
function guard(strings: Shown[]): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({ unit: 'banding-ms', chapter: BANDING_CHAPTER, source: `banding|${i}`, text: s.text, source_text: s.text, kind: 'model' }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text)) found.push(`indonesian: ${s.text}: ${f}`);
  // The drill's own rule on top of the checker: a word whose only rows are extension rows or later chapters is out
  // (the checker lets «Ch6 (extension)» rows through for packs; Level 1 uses core rows only).
  const seen = new Set<string>();
  for (const s of strings)
    for (const w of stripChunks(s.text.toLowerCase().replace(/[.?!,]/g, '')).split(/\s+/)) {
      if (!w || seen.has(w)) continue;
      seen.add(w);
      const rows = forms(w);
      if (rows.length && rows.every((r) => { const ch = corePlaced(r.ID); return ch === null || ch > BANDING_CHAPTER; })) found.push(`not core at chapter ${BANDING_CHAPTER}: ${w}`);
    }
  return found;
}

/** The se- and ter- whole words chapter 6 teaches (Guru g03, g04); the drill makes no other (the building rule is later). */
const WHOLE_WORDS = ['setinggi', 'semahal', 'termurah', 'terbesar', 'terbaik'];

describe('word lists', () => {
  it('every ledger ID exists, its Malay is the word, and it is a core row placed at chapter 6 or earlier', () => {
    const ids: Array<[string, string]> = [
      ...SCENES_ORDER.flatMap((sc) => SCENES[sc].items.flatMap((i) => i.ledger.map((id) => [id, ''] as [string, string]))),
      ...Object.values(ADJS).flatMap((a) => [[a.ledger, a.ms] as [string, string], ...(a.se ? [[a.se.ledger, a.se.word] as [string, string]] : []), ...(a.ter ? [[a.ter.ledger, a.ter.word] as [string, string]] : [])]),
      ...DEGREE_ITEMS.flatMap((d) => d.ledger.map((id) => [id, ''] as [string, string])),
      ...Object.entries(DEGREE_ADJ_LEDGER).map(([w, id]) => [id, w] as [string, string]),
      ...Object.entries(WORDS).flatMap(([w, list]) => list.map((id) => [id, w] as [string, string])),
    ];
    for (const [id, word] of ids) {
      const row = byId.get(id);
      expect(row, id).toBeTruthy();
      expect(row!['Review status']).not.toBe('Retired');
      if (word) expect(row!.Malay.toLowerCase().split('/').map((x) => x.trim()), id).toContain(word.toLowerCase());
      const ch = corePlaced(id);
      expect(ch, `${id} ${row!.Malay} ${row!['Kata-Kata place']}`).not.toBeNull();
      expect(ch!).toBeLessThanOrEqual(BANDING_CHAPTER);
    }
    // Every word of an item's name is its ledger row, or a letter / proper noun (the checks skip names).
    for (const sc of SCENES_ORDER)
      for (const i of SCENES[sc].items) {
        const words = i.ledger.flatMap((id) => byId.get(id)!.Malay.toLowerCase().split('/').map((x) => x.trim()));
        const rest = words.reduce((t, w) => t.replace(w, ' '), i.ms.toLowerCase()).split(' ').filter(Boolean);
        expect(rest.every((w) => /^[a-d]$/.test(w) || ['tanaka', 'mei', 'ling', 'rahman', 'aini', 'ini'].includes(w)), `${i.ms}: ${rest}`).toBe(true);
      }
  });

  it('the only se- and ter- words are the five chapter 6 whole words (the checker alone would let «sebesar» or «termahal» through)', () => {
    const words = new Set(everyString().flatMap((s) => s.text.toLowerCase().replace(/[.?!,]/g, '').split(/\s+/)));
    const affixed = [...words].filter((w) => !['sejuk', 'semalam'].includes(w) && /^(se|ter)[a-z]{3,}$/.test(w) && !['sedikit', 'sekali', 'sesuai', 'terima'].includes(w));
    expect(affixed.sort()).toEqual(['terlalu', ...WHOLE_WORDS].sort());
    // «terlalu» is its own row (L-0273), not ter- + a root. «tercantik» (L-0278) is a chapter 6 row the drill leaves out: no number shows beauty.
    expect(corePlaced('L-0278')).toBe(6);
    expect(words.has('tercantik')).toBe(false);
    for (const w of ['sebesar', 'semurah', 'termahal', 'terkecil', 'seluas']) expect(forms(w), w).toEqual([]);
  });

  it('words left out really are later or missing in the ledger (the report lists them)', () => {
    expect(forms('kereta').map((r) => placedChapter(r['Kata-Kata place']))).toEqual([7]);
    for (const w of ['suhu', 'darjah', 'bintang', 'perbandingan']) expect(forms(w).every((r) => placedChapter(r['Kata-Kata place'])! > 18), w).toBe(true);
    // berbanding: L-2138 since 22 Dec 2026 (Hanashishou Level Check word, Sam: «develop everything»); chapter 24 teaches it.
    expect(forms('berbanding').map((r) => placedChapter(r['Kata-Kata place']))).toEqual([24]);
    expect(forms('kedua-dua').every((r) => isExtensionPlace(r['Kata-Kata place']))).toBe(true);
    expect(forms('tertinggi').every((r) => isExtensionPlace(r['Kata-Kata place']))).toBe(true);
    // beg, cuaca, gula: Dunia scene words, not Kelas rows up to chapter 18 (the drill keeps to Kelas chapter rows; chapter 22 teaches gula).
    for (const w of ['beg', 'cuaca', 'gula']) expect(forms(w).every((r) => /^(Ch(19|[23]\d); )?Dunia/.test(r['Kata-Kata place'])), w).toBe(true);
  });

  it('each part drills the Guru point and frames it names, and they exist in chapter 6', () => {
    const points = new Set((guruC06 as any).grammar.points.map((p: any) => p.id));
    const frames = new Set((packC06 as any).frames.map((f: any) => f.id));
    for (const p of BANDING_PARTS) {
      for (const id of PART_SOURCES[p].points) expect(points.has(id), id).toBe(true);
      for (const id of PART_SOURCES[p].frames) expect(frames.has(id), id).toBe(true);
    }
    expect(new Set(BANDING_PARTS.flatMap((p) => PART_SOURCES[p].points))).toEqual(points);
    expect(new Set(BANDING_PARTS.flatMap((p) => PART_SOURCES[p].frames))).toEqual(frames);
  });

  it('the frame examples of chapter 6 come out of the generators word for word', () => {
    const all = new Set(everyString().map((s) => s.text));
    for (const t of ['Kondo A lebih besar daripada kondo B.', 'Kondo B kurang mahal daripada kondo A.', 'Kondo D semahal kondo A.', 'Kondo C paling murah.', 'Kondo C termurah.', 'Saya pilih kondo D.', 'Kondo ini terlalu bising.']) {
      // f01 uses «besar» with condos; the drill's sizes are rooms, so f01 appears as «Bilik A lebih besar daripada bilik B.».
      const alt = t.replace('Kondo A lebih besar daripada kondo B.', 'Bilik A lebih besar daripada bilik B.').replace('Saya pilih kondo D.', 'Saya pilih kondo D.');
      expect(all.has(alt), alt).toBe(true);
    }
  });
});

describe('the guard', () => {
  const strings = everyString();

  it('every generated Malay string passes the stage checker at chapter 6 and the Malaysian-form checks', () => {
    const unique = new Set(strings.map((s) => s.text));
    console.log(`banding guard: ${unique.size} distinct Malay strings (${strings.length} in all)`);
    expect(unique.size).toBeGreaterThan(1000);
    expect(guard(strings)).toEqual([]);
  });

  it('fails on a blocked word: a later chapter, no ledger row, an affix, an Indonesian form', () => {
    const blocked: Array<[string, RegExp]> = [
      ['Kereta A lebih cepat daripada kereta B.', /ledger: kereta/],
      ['Beg A lebih berat daripada beg B.', /ledger: beg/],
      ['Zirafah itu tinggi.', /ledger gap: zirafah/],
      ['Kedua-dua kondo sama mahal.', /ledger gap: kedua-dua/],
      ['Kafe A dapat lima bintang.', /ledger gap: (dapat|bintang)/],
      ['Kondo A tertinggi.', /tertinggi/],
      ['Dia bekerja di kondo A.', /affix: bekerja/],
    ];
    for (const [text, re] of blocked) expect(guard([{ text }]).join('\n'), text).toMatch(re);
  });

  it('the guard is complete: every string a round shows is in the enumerated set', () => {
    const known = new Set(strings.map((s) => s.text));
    const tiles = new Set(strings.flatMap((s) => tilesOf(s.text).map((x) => x.toLowerCase())));
    const rng = seeded(42);
    for (const p of BANDING_PARTS)
      for (let k = 0; k < 150; k++)
        for (const q of round(p, rng)) {
          for (const t of q.blocks ?? []) expect(tiles.has(t.toLowerCase()), `${p} tile: ${t}`).toBe(true);
          for (const s of questionStrings(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}: ${s}`).toBe(true);
        }
  });
});

describe('the explorer', () => {
  it('says the part\'s own sentence on its starting picture, and every sentence it says is true of the picture', () => {
    const rng = seeded(7);
    for (const p of BANDING_PARTS) {
      if (p === 'sangat') {
        for (const d of DEGREE_ITEMS) for (let v = 0; v <= 100; v += 5) {
          const e = explorerSays(p, { kind: 'gauge', item: d.id, value: v });
          expect(holds(e.main!.claim, { kind: 'gauge', item: d.id, value: v })).toBe(true);
        }
        continue;
      }
      for (const sc of scenesFor(p === 'mana' ? 'paling' : p)) {
        const items = explorerItems(p, sc);
        const start: BandingShown = { kind: 'bars', scene: sc, items, values: explorerStart(p, sc) };
        const first = explorerSays(p, start);
        if (['lebih', 'kurang', 'sama', 'paling'].includes(p) && first.main) expect(first.note, `${p} ${sc}`).toBeUndefined();
        for (let k = 0; k < 40; k++) {
          const S = SCENES[sc];
          const shown: BandingShown = { kind: 'bars', scene: sc, items, values: items.map(() => S.min + Math.floor(rng() * 4) * S.step) };
          const as = adjsFor(p, sc);
          const e = explorerSays(p, shown, as[Math.floor(rng() * as.length)].ms);
          for (const s of [...(e.main ? [e.main] : []), ...e.also]) expect(holds(s.claim, shown), `${p} ${s.reading.text} ${shown.values}`).toBe(true);
          if (p === 'mana') expect(e.ask?.ms).toMatch(/^Yang mana paling /);
        }
      }
    }
    expect(explorerStrings().length).toBeGreaterThan(100);
  });
});

describe('the truth rule', () => {
  it('a claim holds on its own picture; equivalent wordings hold together; a picture of two never takes «paling»', () => {
    const rng = seeded(1);
    for (const p of BANDING_PARTS)
      for (const c of partClaims(p)) {
        const pic = pictureFor(c, rng);
        expect(holds(c, pic), JSON.stringify(c)).toBe(true);
        if (c.rel === 'more') expect(holds({ ...c, x: c.y, y: c.x }, pic)).toBe(false);
        if (c.rel === 'more' || c.rel === 'less' || c.rel === 'equal') expect((pic as any).items).toHaveLength(2);
        if (c.rel === 'most') expect((pic as any).items.length).toBeGreaterThanOrEqual(3);
      }
    // «Kondo A lebih mahal daripada kondo B» and «Kondo B lebih murah daripada kondo A» and «Kondo B kurang mahal daripada kondo A».
    const pic: BandingShown = { kind: 'bars', scene: 'sewa', items: ['kondo-A', 'kondo-B'], values: [2500, 1800] };
    const texts = trueClaims(pic).map((c) => claimReading(c).text);
    expect(texts).toEqual(expect.arrayContaining(['Kondo A lebih mahal daripada kondo B.', 'Kondo B lebih murah daripada kondo A.', 'Kondo B kurang mahal daripada kondo A.']));
    expect(texts.some((t) => /paling|termurah/.test(t))).toBe(false);
  });

  it('the gauge: up to 40 kurang, to 75 sangat, above 75 terlalu (the limit line)', () => {
    expect([0, 40, 41, 75, 76, 100].map(levelOf)).toEqual(['kurang', 'kurang', 'sangat', 'sangat', 'terlalu', 'terlalu']);
  });
});

describe('rounds', () => {
  const trueOf = (q: BandingQuestion, o: BandingShown): boolean => {
    // A read option is a sentence: true when one of the picture's true claims says it.
    if (o.kind === 'ms') return trueClaims(q.shown).some((c) => accepted(claimReading(c)).includes(o.text));
    return false;
  };

  it('8 questions per part; exactly one option is true; build tiles hold the sentence; every part has a reply step', () => {
    const rng = seeded(7);
    for (const p of BANDING_PARTS)
      for (let k = 0; k < 60; k++) {
        const qs = round(p, rng);
        expect(qs).toHaveLength(8);
        for (const q of qs) {
          if (q.dir === 'build') {
            expect(buildMatches(q, q.tilesAnswer!)).toBe(true);
            for (const w of q.tilesAnswer!) expect(q.blocks).toContain(w);
            expect(q.blocks!.length).toBe(q.tilesAnswer!.length + 2);
            // No decoy can be added to make another accepted answer by accident: the tiles answer is the main text.
            expect(tilesOf(q.reading.text)).toEqual(q.tilesAnswer);
            continue;
          }
          expect(q.options.length, `${p} ${q.dir}`).toBeGreaterThanOrEqual(3);
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
          const ok = new Set(accepted(q.reading));
          q.options.forEach((o, i) => i !== q.answer && o.kind === 'ms' && expect(ok.has(o.text)).toBe(false));
          if (q.dir === 'read') {
            const truths = q.options.map((o) => trueOf(q, o));
            expect(truths.filter(Boolean), `${p}: ${q.options.map((o) => (o as any).text).join(' / ')}`).toHaveLength(1);
            expect(truths[q.answer]).toBe(true);
          }
          if (q.dir === 'pick') {
            // The sentence is true of the right picture only.
            const claim = [...BANDING_PARTS.flatMap(partClaims)].find((c) => claimReading(c).text === q.reading.text)!;
            expect(claim, q.reading.text).toBeTruthy();
            const truths = q.options.map((o) => holds(claim, o));
            expect(truths.filter(Boolean)).toHaveLength(1);
            expect(truths[q.answer]).toBe(true);
          }
          if (q.dir === 'reply') {
            expect(q.cue).toBeTruthy();
            expect(q.options[q.answer]).toEqual({ kind: 'ms', text: q.reading.text });
          }
        }
        expect(qs.some((q) => q.dir === 'reply'), p).toBe(true);
        expect(qs.some((q) => q.dir === 'build'), p).toBe(true);
      }
  });

  it('replies answer the picture: «Ya, …» exactly when the asked claim holds', () => {
    const rng = seeded(9);
    for (let k = 0; k < 300; k++)
      for (const p of ['lebih', 'kurang', 'paling'] as const) {
        const q = round(p, rng).find((x) => x.dir === 'reply')!;
        const asked = q.shown.kind === 'ms' ? q.shown.text.replace(/\?$/, '.') : '';
        const claim = sceneClaims((q.cue as any).scene).find((c) => claimReading(c).text === asked)!;
        expect(claim, asked).toBeTruthy();
        expect(q.reading.text.startsWith('Ya,')).toBe(holds(claim, q.cue!));
      }
  });

  it('every claim of every part can be asked as read, pick and build, with at least two fair wrong options', () => {
    const rng = seeded(5);
    for (const p of BANDING_PARTS)
      for (const s of partSentences(p))
        for (const dir of ['read', 'pick', 'build'] as const) {
          const q = sentenceQuestion(s, dir, rng);
          if (dir !== 'build') expect(q.options.length, `${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
        }
  });

  it('standard forms first: «sekali» after the adjective and formal «amat» are labelled variants of «sangat», never required', () => {
    for (const c of partClaims('sangat')) {
      const r = claimReading(c);
      expect(r.text).not.toMatch(/\bamat\b|\bsekali\b/);
      for (const v of r.variants) expect(v.label === 'also' || v.label === 'formal').toBe(true);
    }
  });

  it('every sentence has an English and a Japanese meaning (Japanese is a draft)', () => {
    expect(BANDING_JA_REVIEW).toBe('pending');
    for (const s of allSentences()) {
      expect(s.en).toMatch(/^[A-Z].*\.$/);
      expect(s.ja).toMatch(/。$/);
      expect(`${s.en} ${s.ja}`).not.toMatch(/undefined|\{/);
    }
    for (const e of allExchanges()) expect(`${e.question.en} ${e.question.ja} ${e.answerMeaning.en} ${e.answerMeaning.ja}`).not.toMatch(/undefined|\{|: [A-Z]/);
  });

  it('the mistake-log item ID names the part and the answer', () => {
    const q = round('paling', seeded(3))[0];
    expect(bandingItem(q)).toMatch(/^banding:ms:paling:/);
  });
});

describe('wrong options are plausible', () => {
  // Every wrong option, in every direction, is a comparison of the pictured items on the scene's own adjectives (or the same
  // thing on the gauge), never an adjective from another scene or an item that is not in the picture. Checked from the scene
  // lists, not from the generators' own pool.
  const norm = (t: string) => t.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' ');
  const claimsByText = new Map<string, Claim[]>();
  const put = (c: Claim) => { for (const t of accepted(claimReading(c))) claimsByText.set(norm(t), [...(claimsByText.get(norm(t)) ?? []), c]); };
  for (const sc of SCENES_ORDER) sceneClaims(sc).forEach(put);
  for (const d of DEGREE_ITEMS) for (const level of LEVELS) put({ rel: 'degree', item: d.id, level });
  const sensible = (c: Claim, shown: BandingShown): boolean => {
    if (c.rel === 'degree') return shown.kind === 'gauge' && shown.item === c.item;
    if (shown.kind !== 'bars' || c.scene !== shown.scene) return false;
    const sc = SCENES[c.scene];
    const a = sc.adjs.find((x) => x.ms === c.adj);
    if (!a || !shown.items.includes(c.x) || (c.rel !== 'most' && !shown.items.includes(c.y))) return false;
    if (c.rel === 'less') return !!a.kurang;
    if (c.rel === 'equal') return a === sc.adjs.find((x) => x.pole === 1);
    if (c.rel === 'most') return shown.items.length >= 3;
    return true;
  };

  it('read: every wrong sentence compares the pictured items on the scene\'s adjectives and is false of the picture', () => {
    const rng = seeded(21);
    for (const part of BANDING_PARTS)
      for (const s of partSentences(part)) {
        const q = sentenceQuestion(s, 'read', rng);
        q.options.forEach((o, i) => {
          if (i === q.answer || o.kind !== 'ms') return;
          const cs = claimsByText.get(norm(o.text));
          expect(cs, `${part}: «${s.reading.text}» offered «${o.text}»`).toBeTruthy();
          expect(cs!.some((c) => sensible(c, q.shown) && !holds(c, q.shown)), `${part}: «${s.reading.text}» offered «${o.text}»`).toBe(true);
        });
      }
  });

  it('pick: every wrong picture shows the same items (or the same gauge) with other values, and the sentence is false of it', () => {
    const rng = seeded(22);
    for (const part of BANDING_PARTS)
      for (const s of partSentences(part)) {
        const q = sentenceQuestion(s, 'pick', rng);
        const right = q.options[q.answer];
        q.options.forEach((o, i) => {
          if (i === q.answer) return;
          expect(holds(s.claim, o), `${part}: ${s.reading.text}`).toBe(false);
          if (o.kind === 'bars' && right.kind === 'bars') { expect(o.scene).toBe(right.scene); expect(o.items).toEqual(right.items); }
          else if (o.kind === 'gauge' && right.kind === 'gauge') expect(o.item).toBe(right.item);
          else throw new Error(`${part}: ${s.reading.text}`);
        });
      }
  });

  it('reply: every wrong answer names pictured items on the scene\'s adjectives (or the three degree words of the thing asked about)', () => {
    for (const e of allExchanges()) {
      const wrong = e.options.filter((o) => o !== e.answer.text);
      expect(wrong.length, e.question.ms).toBeGreaterThanOrEqual(2);
      for (const o of wrong) {
        const label = `${e.part}: «${e.question.ms}» offered «${o}»`;
        if (e.cue.kind === 'gauge') {
          const d = DEGREE_ITEMS.find((x) => x.id === (e.cue as { item: string }).item)!;
          expect([`Ya, sangat ${d.adj}.`, `Ya, terlalu ${d.adj}.`, `Tidak, kurang ${d.adj}.`], label).toContain(o);
          continue;
        }
        if (e.cue.kind !== 'bars') throw new Error(label);
        const sc = SCENES[e.cue.scene];
        const names = e.cue.items.map((id) => sc.items.find((i) => i.id === id)!.ms);
        const adjs = sc.adjs.map((a) => a.ms);
        const body = o.replace(/^(Ya|Tidak), /, '');
        const ok = [
          ...names.flatMap((n) => adjs.flatMap((a) => [`${n} lebih ${a}.`, `${n} kurang ${a}.`, `${n} paling ${a}.`])),
          ...adjs.flatMap((a) => [`sama ${a}.`, `Sama ${a}.`]),
          ...names.flatMap((n) => [`${n[0].toUpperCase()}${n.slice(1)}.`, `Saya pilih ${n}.`]),
        ];
        expect(ok, label).toContain(body);
      }
    }
  });
});

describe('Hanashishou links', () => {
  it('none: no episode in the pinned index is known to practise comparison (plan A.3: Malay B1 comparison is a GAP)', () => {
    for (const p of BANDING_PARTS) expect(HS_EPISODES[p]).toEqual([]);
  });
});

describe('learner record and report', () => {
  it('migrate() fills state.banding; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.banding;
    expect(st.migrate(old).banding).toEqual({});
    const a = st.migrate({ ...st.defaultState(), banding: { ms: { lebih: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), banding: { ms: { lebih: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, mana: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.banding.ms.lebih).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.banding.ms.mana.best).toBe(5);
  });

  it('the progress report has one Lebih & Paling line', () => {
    const s = st.migrate({ ...st.defaultState(), banding: { ms: { paling: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(s, lang, new Date('2026-12-04T09:00:00Z'));
      expect(html.match(/<b>Lebih &amp; Paling<\/b>/g)).toHaveLength(1);
      expect(html).toContain('<span lang="ms" class="ms">Paling</span>');
      expect(report.banding).toEqual({ ms: { paling: { plays: 3, best: 7, total: 8 } } });
    }
  });
});

describe('interface text', () => {
  it('every banding.* key exists in en and ja; the Malay interface text passes the Malaysian-form check', () => {
    const e = Object.keys(en).filter((k) => k.startsWith('banding.') || k === 'mode.banding');
    const j = new Set(Object.keys(ja));
    expect(e.filter((k) => !j.has(k))).toEqual([]);
    const m = Object.keys(msUi).filter((k) => k.startsWith('banding.') || k === 'mode.banding');
    expect(m.length).toBeGreaterThan(10);
    const texts = m.map((k) => (msUi as Record<string, string>)[k]);
    const r = new Checker().inspect(texts.map((text, i) => ({ unit: 'banding-ui', chapter: null, source: `ui|${i}`, text, kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
  });
});

// ---------------------------------------------------------------- review file

const csv = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
const claimType = (c: Claim) => (c.rel === 'degree' ? `sentence (${c.level})` : `sentence (${c.rel}${'whole' in c && c.whole ? ', whole word' : ''})`);

/** One row per distinct Malay string, in part order: what Sam reads (G = OK, H = Fix, as the ⚡ review sheet). */
function reviewCsv(): string {
  const rows: string[][] = [];
  const seen = new Set<string>();
  const add = (part: string, type: string, ms: string, enText: string, jaText: string) => {
    if (seen.has(ms)) return;
    seen.add(ms);
    rows.push([part, type, ms, enText, jaText, BANDING_JA_REVIEW, '', '']);
  };
  for (const p of BANDING_PARTS) {
    for (const s of partSentences(p)) {
      add(p, claimType(s.claim), s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(p, `variant: ${v.label}`, v.text, s.en, s.ja);
    }
    for (const e of allExchanges().filter((x) => x.part === p)) {
      add(p, 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(p, 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(p, `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(p, 'reply option (wrong for that picture)', o, '', '');
    }
  }
  // Wrong options a read question can offer that no part lists as its own sentence (e.g. «A lebih murah daripada B»).
  for (const sc of SCENES_ORDER)
    for (const c of sceneClaims(sc)) {
      const r = claimReading(c);
      const { en: e, ja: j } = (allSentences().find((s) => s.reading.text === r.text) ?? { en: '', ja: '' }) as { en: string; ja: string };
      add('(any)', `${claimType(c)}: wrong option`, r.text, e, j);
    }
  // Level 2 (chapter 16): the new lines only, each part marked with its level («lebih L2 (ch16)»); Level 2 itself is tested in
  // banding2.test.ts.
  const tag = (p: string) => `${p} L2 (ch${BANDING_L2_CHAPTER})`;
  const type2 = (c: Claim2) => (c.rel === 'oops' ? `sentence (oops: ${c.oops.what})` : claimType(c));
  for (const p of L2_PARTS) {
    for (const s of partSentences2(p)) {
      add(tag(p), type2(s.claim), s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(tag(p), `variant: ${v.label}`, v.text, s.en, s.ja);
    }
    for (const e of allExchanges2().filter((x) => x.part === p)) {
      add(tag(p), 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(tag(p), 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(tag(p), `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(tag(p), 'reply option (wrong for that picture)', o, '', '');
    }
  }
  for (const t of claimPool2()) {
    const m = allSentences2().find((x) => x.reading.text === t) ?? { en: '', ja: '' };
    add(tag('(any)'), 'wrong option', t, m.en, m.ja);
  }
  for (const t of explorerStrings2()) add(tag('(any)'), 'explorer', t, '', '');
  const head = ['part', 'type', 'Malay', 'English', 'Japanese (draft)', 'ja_review', 'OK', 'Fix'];
  return '﻿' + [head, ...rows].map((r) => r.map(csv).join(',')).join('\n') + '\n';
}

describe('review file', () => {
  it('docs/review/banding-ms-lines.csv lists every generated sentence (remake: npm run banding:review)', () => {
    const file = new URL('../../docs/review/banding-ms-lines.csv', import.meta.url);
    const want = reviewCsv();
    if (process.env.BANDING_REVIEW_WRITE) writeFileSync(file, want);
    expect(readFileSync(file, 'utf8')).toBe(want);
    console.log(`banding review file: ${want.split('\n').length - 2} rows`);
  });
});
