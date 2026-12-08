// Warna & Saiz (src/core/sifat.ts): the word lists against the ledger, the guard (every Malay string the generators, the
// explorer and the Read-first cards can produce runs the stage checker at chapter 5, malaysian-form included, and must come out
// clean), the truth rule (an option is right exactly when its claim holds for the picture), curated wrong options, the rounds,
// the learner record, and the review file docs/review/sifat-ms-lines.csv.
//
// Remake the review file after a change to the generators: npm run sifat:review
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Checker, loadLedger } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';
import guruC02 from '../../content/guru/ms/c02.json';
import guruC03 from '../../content/guru/ms/c03.json';
import guruC05 from '../../content/guru/ms/c05.json';
import packC03 from '../../content/ms/kelas/c03.json';
import packC05 from '../../content/ms/kelas/c05.json';
import { indonesianForms } from '../../src/core/nombor';
import {
  allExchanges, allForms, allSentences, buildMatches, claimMeaning, claimPool, claimReading, claimsFor, COLOURS, curatedPicture,
  decoyWords, explorerPicks, explorerPicture, explorerSays, explorerStart, explorerStrings, FEEL_CONFUSABLE, FEELS, FOOD_TASTES, formsOf, holds,
  HS_CONCEPT, HS_EPISODES, NOUN_COLOURS, NOUNS, normal, PAIRS, PART_SOURCES, partClaims, partSentences, pictureFor, questionStrings,
  READ_FIRST_SLOTS, readFirstRows, readFirstStrings, round, sentenceQuestion, SIFAT_CHAPTER, SIFAT_JA_REVIEW, SIFAT_PART_MS, SIFAT_PARTS, sifatItem,
  TASTE_FOODS, TASTES, TEMPS, tilesOf, trueForms, WORDS, YANG_SETS, type Claim, type Rng, type SifatPart, type SifatQuestion, type SifatShown,
} from '../../src/core/sifat';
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
const NOTE = /(?:moved from|reviewed in|reused|was|waits for)\s+Ch\s*\d+/gi;
/** The Kelas chapter that places a row (as in sambung.test.ts): Dunia, Jambatan and «(extension)» places do not count. */
const kelasPlaced = (id: string): number | null => {
  const place = byId.get(id)?.['Kata-Kata place'] ?? '';
  if (/^retired/i.test(place.trim())) return null;
  const found = place
    .replace(NOTE, '')
    .split(';')
    .filter((part) => !/^\s*(Dunia|Jambatan)/i.test(part))
    .flatMap((part) => [...part.matchAll(/Ch\s*(\d+)(\s*\(extension\))?/gi)].filter((m) => !m[2]).map((m) => Number(m[1])));
  return found.length ? Math.min(...found) : null;
};
const forms = (w: string) => ledger.filter((r) => r['Review status'] !== 'Retired' && r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));

/** A Malay string as the drill shows it, with the label it carries on screen. */
interface Shown { text: string; label?: string }
const reading = (out: Shown[], r: { text: string; variants: Array<{ text: string; label: string }> }) => {
  out.push({ text: r.text });
  for (const v of r.variants) out.push({ text: v.text, label: v.label });
};

/** Every Malay string one part can show or speak (a standard form before its labelled spoken form). */
function everyString(part: SifatPart): Shown[] {
  const out: Shown[] = [];
  // Every claim a part's pictures can be asked about (its sentences and every wrong option a read question can offer), each
  // wording a build accepts, and the silent wordings («Saya mahu yang merah.», «Saya penat.»).
  for (const c of partClaims(part)) {
    for (const d of claimPool(part, pictureFor(c))) {
      const f = formsOf(d);
      reading(out, f.reading);
      for (const s of f.silent) out.push({ text: s });
    }
  }
  for (const s of partSentences(part)) reading(out, s.reading);
  for (const e of allExchanges().filter((x) => x.part === part)) {
    out.push({ text: e.question.ms });
    reading(out, e.answer);
    for (const o of e.options) out.push({ text: o });
  }
  for (const s of explorerStrings(part)) out.push(s);
  for (const s of readFirstStrings(part)) out.push(s);
  for (const r of readFirstRows(part)) if (r.wrong) out.push({ text: r.wrong });
  for (const w of decoyWords(part)) out.push({ text: w });
  out.push({ text: SIFAT_PART_MS[part].replace('/', ' ') });
  // The explorer's chips.
  for (const n of NOUNS) out.push({ text: n.ms });
  for (const c of COLOURS) { out.push({ text: c.ms }); if (c.variant) out.push({ text: c.variant.ms, label: c.variant.label }); }
  for (const P of PAIRS) for (const a of P.poles) out.push({ text: a.ms });
  for (const t of Object.values(TEMPS)) out.push({ text: t.ms });
  for (const t of TASTES) out.push({ text: t.ms });
  for (const f of FEELS) out.push({ text: f.ms });
  return out;
}

/** Multi-word Kelas rows placed at the chapter or earlier («merah jambu», «hari ini»): a word inside one is that row's. */
const chunksAt = (chapter: number) =>
  ledger
    .flatMap((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).filter((m) => m.includes(' ') && (kelasPlaced(r.ID) ?? 99) <= chapter))
    .sort((a, b) => b.length - a.length);
const stripChunks = (text: string, chunks: string[]) => chunks.reduce((t, c) => t.replace(new RegExp(`(^|\\s)${c}(?=\\s|$)`, 'g'), ' '), ` ${text} `).trim();

/** The guard at a chapter: the stage checker (every check, malaysian-form included), the Indonesian list, Kelas rows only. */
function guard(strings: Shown[], chapter: number): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({
    unit: 'sifat-ms', chapter, source: `sifat|${i}`, text: s.text,
    // On screen a spoken form carries its label («Spoken» / 話し言葉), as the chapter 5 cards «tidak / tak», «mahu / nak» do.
    source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text, kind: 'model',
  }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text)) found.push(`indonesian: ${s.text}: ${f}`);
  // Level 1 uses Kelas core rows only: a word must have a Kelas row placed at the chapter or earlier.
  const chunks = chunksAt(chapter);
  const seen = new Set<string>();
  for (const s of strings)
    for (const w of stripChunks(s.text.toLowerCase().replace(/[.?!,]/g, ''), chunks).split(/\s+/)) {
      if (!w || seen.has(w) || /^\d/.test(w)) continue;
      seen.add(w);
      const rows = forms(w);
      if (rows.length && rows.every((x) => { const ch = kelasPlaced(x.ID); return ch === null || ch > chapter; })) found.push(`not a Kelas row at chapter ${chapter}: ${w}`);
    }
  return found;
}

describe('word lists', () => {
  it('every ledger ID exists and is a Kelas row placed at chapter 5 or earlier that holds the word', () => {
    const ids: Array<[string, string]> = [
      ...NOUNS.flatMap((n) => n.ledger.map((id): [string, string] => [id, n.id === 'kopi' || n.id === 'teh' ? '' : n.ms])),
      ...COLOURS.map((c): [string, string] => [c.ledger, c.ms]),
      ...COLOURS.filter((c) => c.variant).map((c): [string, string] => [c.ledger, c.variant!.ms]),
      ...PAIRS.flatMap((P) => P.poles.map((a): [string, string] => [a.ledger, a.ms])),
      ...Object.values(TEMPS).map((t): [string, string] => [t.ledger, t.ms]),
      ...TASTES.map((t): [string, string] => [t.ledger, t.ms]),
      ...FEELS.map((f): [string, string] => [f.ledger, f.ms]),
      ...Object.entries(WORDS).flatMap(([w, list]) => list.map((id): [string, string] => [id, w])),
    ];
    for (const [id, word] of ids) {
      const row = byId.get(id);
      expect(row, id).toBeTruthy();
      expect(row!['Review status']).not.toBe('Retired');
      if (word && !word.includes(' ') && !['sentimeter', 'meter', 'kilo'].includes(word)) expect(row!.Malay.toLowerCase().split('/').map((x) => x.trim()), `${id} ${word}`).toContain(word);
      const ch = kelasPlaced(id);
      expect(ch, `${id} ${row!.Malay} ${row!['Kata-Kata place']}`).not.toBeNull();
      expect(ch!, `${id} ${row!.Malay}`).toBeLessThanOrEqual(SIFAT_CHAPTER);
    }
  });

  it('«jingga» is the standard colour word and «oren» its labelled everyday form, on one ledger row', () => {
    const j = COLOURS.find((c) => c.id === 'jingga')!;
    expect(j.ms).toBe('jingga');
    expect(j.variant).toEqual({ ms: 'oren', label: 'everyday' });
    expect(byId.get(j.ledger)!.Malay.toLowerCase().split('/').map((x) => x.trim()).sort()).toEqual(['jingga', 'oren']);
    for (const s of allSentences()) {
      expect(s.reading.text, 'the shown sentence uses «jingga»').not.toMatch(/\boren\b/);
      for (const v of s.reading.variants) if (/\boren\b/.test(v.text)) expect(v.label).toBe('everyday');
    }
  });

  it('«tinggi» pairs with «pendek» for people and «rendah» for things; the two pairs never meet', () => {
    const people = PAIRS.find((p) => p.id === 'tinggiorang')!;
    const things = PAIRS.find((p) => p.id === 'tinggi')!;
    expect(people.poles.map((a) => a.ms)).toEqual(['tinggi', 'pendek']);
    expect(people.nouns).toEqual(['orang']);
    expect(things.poles.map((a) => a.ms)).toEqual(['tinggi', 'rendah']);
    expect(things.nouns).not.toContain('orang');
    const all = SIFAT_PARTS.flatMap((p) => everyString(p).map((s) => s.text));
    expect(all.some((t) => /^Orang (ini|itu) (tidak )?rendah\.$/.test(t))).toBe(false);
    expect(all.some((t) => /^Rumah (ini|itu) (tidak )?pendek\.$/.test(t))).toBe(false);
  });

  it('words left out really are later, Dunia-only or missing in the ledger (the report lists them)', () => {
    for (const w of ['tua', 'muda', 'gemuk', 'kurus', 'gelap', 'cerah', 'baju', 'kasut', 'kereta', 'payung', 'garam', 'gula', 'cili', 'peria', 'limau', 'bangunan', 'beg', 'meja', 'pensel'])
      expect(forms(w).every((r) => (kelasPlaced(r.ID) ?? 99) > SIFAT_CHAPTER), w).toBe(true);
    // No row at all: the product word «sifat» is not a Kelas row.
    expect(forms('sifat').every((r) => kelasPlaced(r.ID) === null)).toBe(true);
  });

  it('the noun-colour table only lists colours the drill knows; every curated thing has a typical colour in its own list', () => {
    const ids = new Set(COLOURS.map((c) => c.id));
    for (const [n, list] of Object.entries(NOUN_COLOURS)) {
      expect(NOUNS.some((x) => x.id === n), n).toBe(true);
      for (const c of list) expect(ids.has(c), `${n} ${c}`).toBe(true);
    }
    // No «pisang ungu», no «epal biru», no «nasi biru».
    expect(NOUN_COLOURS.pisang).not.toContain('ungu');
    expect(NOUN_COLOURS.epal).not.toContain('biru');
    expect(NOUN_COLOURS.nasi).not.toContain('biru');
  });

  it('each part drills the Guru points and frames it names, and they exist', () => {
    const points = new Set([guruC02, guruC03, guruC05].flatMap((g: any) => g.grammar.points.map((p: any) => p.id)));
    const frames = new Set([packC03, packC05].flatMap((p: any) => p.frames.map((f: any) => f.id)));
    for (const p of SIFAT_PARTS) {
      for (const id of PART_SOURCES[p].points) expect(points.has(id), id).toBe(true);
      for (const id of PART_SOURCES[p].frames) expect(frames.has(id), id).toBe(true);
    }
  });

  it('the chapter 5 frame and Guru examples come out of the generators word for word', () => {
    const all = new Set(SIFAT_PARTS.flatMap((p) => everyString(p).map((s) => s.text)));
    for (const t of ['Kopi ini pahit.', 'Saya mahu kopi yang panas.', 'Saya rasa penat.', 'Ais sedikit.', 'Rumah ini merah.', 'Ini rumah merah.', 'Ini rumah besar.', 'Rumah ini tidak besar.', 'Ini bukan epal. Ini mangga.'])
      expect(all.has(t), t).toBe(true);
  });
});

describe('the guard', () => {
  for (const part of SIFAT_PARTS)
    it(`every Malay string of «${SIFAT_PART_MS[part]}» passes the stage checker at chapter 5 and the Malaysian-form checks`, () => {
      const strings = everyString(part);
      const unique = new Set(strings.map((s) => s.text));
      console.log(`sifat guard ${part} (chapter ${SIFAT_CHAPTER}): ${unique.size} distinct Malay strings`);
      expect(unique.size).toBeGreaterThan(30);
      expect(guard(strings, SIFAT_CHAPTER)).toEqual([]);
    }, 120_000);

  it('counts the distinct strings across the parts', () => {
    console.log(`sifat guard: ${new Set(SIFAT_PARTS.flatMap((p) => everyString(p).map((s) => s.text))).size} distinct Malay strings across the parts`);
  }, 120_000);

  it('fails on a blocked word: a later chapter, an unlabelled spoken form', () => {
    const blocked: Array<[string, RegExp]> = [
      ['Baju ini merah.', /baju/],
      ['Kereta ini besar.', /kereta/],
      ['Rumah ini tak besar.', /register: tak/],
      ['Saya nak epal yang merah.', /register: nak/],
      ['Nasi sikit.', /register: sikit/],
    ];
    for (const [text, re] of blocked) expect(guard([{ text }], SIFAT_CHAPTER).join('\n'), text).toMatch(re);
    expect(guard([{ text: 'Rumah ini tidak besar.' }, { text: 'Rumah ini tak besar.', label: 'spoken' }], SIFAT_CHAPTER)).toEqual([]);
  });

  it('the guard is complete: every string a round shows is in the enumerated set', () => {
    const rng = seeded(42);
    for (const p of SIFAT_PARTS) {
      const strings = everyString(p);
      const known = new Set(strings.map((s) => s.text));
      const tiles = new Set(strings.flatMap((s) => tilesOf(s.text).map((x) => x.toLowerCase())));
      for (let k = 0; k < 150; k++)
        for (const q of round(p, rng)) {
          for (const t of q.blocks ?? []) expect(tiles.has(t.toLowerCase()), `${p} tile: ${t}`).toBe(true);
          for (const s of questionStrings(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}: ${s}`).toBe(true);
        }
    }
  });

  it('standard forms first: «tak», «nak», «sikit» and «oren» are only ever labelled variants, never required', () => {
    const spoken = /\b(tak|nak|sikit)\b/;
    for (const s of allSentences()) {
      expect(s.reading.text).not.toMatch(spoken);
      expect(s.reading.text).not.toMatch(/\boren\b/);
      for (const v of s.reading.variants) if (spoken.test(v.text)) expect(v.label).toBe('spoken');
    }
    for (const e of allExchanges()) for (const o of e.options) expect(o, e.question.ms).not.toMatch(spoken);
    for (const p of SIFAT_PARTS) for (const s of explorerStrings(p)) if (spoken.test(s.text)) expect(s.label, s.text).toBe('spoken');
  });
});

describe('the explorer', () => {
  it('every sentence it says is true of the picture the learner made; it starts on the chapter 5 example', () => {
    for (const p of SIFAT_PARTS) {
      for (const pick of explorerPicks(p)) {
        const pic = explorerPicture(pick);
        const e = explorerSays(p, pick);
        for (const s of [e.main, ...e.also]) expect(holds(s.claim, pic), `${p} ${s.reading.text}`).toBe(true);
      }
      expect(explorerStrings(p).length).toBeGreaterThan(10);
    }
    expect(explorerSays('warna', explorerStart('warna')).main.reading.text).toBe('Rumah ini merah.');
    expect(explorerSays('susunan', explorerStart('susunan')).main.reading.text).toBe('Ini rumah merah.');
    expect(explorerSays('tidak', explorerStart('tidak')).main.reading.text).toBe('Rumah ini tidak besar.');
    expect(explorerSays('rasa', explorerStart('rasa')).main.reading.text).toBe('Kopi ini pahit.');
  });
});

describe('the truth rule', () => {
  it('a claim holds on its own picture; the other pole, the other colour and the other taste never do', () => {
    for (const p of SIFAT_PARTS)
      for (const c of partClaims(p)) {
        const pic = pictureFor(c);
        expect(holds(c, pic), JSON.stringify(c)).toBe(true);
        expect(curatedPicture(pic), JSON.stringify(pic)).toBe(true);
        if (c.rel === 'size') expect(holds({ ...c, pole: (1 - c.pole) as 0 | 1 }, pic)).toBe(false);
        if (c.rel === 'size' || c.rel === 'temp') expect(holds({ ...c, neg: !c.neg }, pic)).toBe(false);
        if (c.rel === 'colour') for (const o of NOUN_COLOURS[c.noun]) if (o !== c.colour) expect(holds({ ...c, colour: o }, pic)).toBe(false);
        if (c.rel === 'taste') for (const t of FOOD_TASTES[c.food].drawn) if (t !== c.taste) expect(holds({ ...c, taste: t }, pic)).toBe(false);
      }
  });

  it('equivalent sentences are true together: «ini besar» and «itu kecil», «tidak besar» and «kecil», «mahu yang merah»', () => {
    const pair: SifatShown = { kind: 'pair', pair: 'besar', noun: 'rumah', big: 0, mark: 0 };
    const t = trueForms('saiz', pair);
    expect([...t]).toEqual(expect.arrayContaining(['rumah ini besar', 'rumah itu kecil']));
    expect(t.has('rumah ini kecil')).toBe(false);
    expect(t.has('rumah itu besar')).toBe(false);
    const neg = trueForms('tidak', { kind: 'pair', pair: 'besar', noun: 'rumah', big: 0, mark: 1 });
    expect([...neg]).toEqual(expect.arrayContaining(['rumah ini tidak besar', 'rumah ini tak besar', 'rumah ini kecil']));
    expect(neg.has('rumah ini tidak kecil')).toBe(false);
    const cold = trueForms('tidak', { kind: 'temp', noun: 'kopi', t: 'sejuk' });
    expect([...cold]).toEqual(expect.arrayContaining(['kopi ini tidak panas', 'kopi ini sejuk']));
    const choice = trueForms('yang', { kind: 'choice', noun: 'epal', opts: ['merah', 'hijau'], pick: 0 });
    expect([...choice]).toEqual(expect.arrayContaining(['saya mahu epal yang merah', 'saya nak epal yang merah', 'saya mahu yang merah', 'yang merah']));
    expect(choice.has('saya mahu epal yang hijau')).toBe(false);
    // Orange: both words are true of an orange house.
    expect([...trueForms('warna', { kind: 'obj', noun: 'rumah', colour: 'jingga', swatch: true })]).toEqual(expect.arrayContaining(['rumah ini jingga', 'rumah ini oren']));
  });

  it('«bukan» names a thing, «tidak» a quality: «Ini tidak epal.» and «Rumah ini bukan besar.» are never generated', () => {
    const all = new Set(SIFAT_PARTS.flatMap((p) => partClaims(p).flatMap((c) => claimPool(p, pictureFor(c)).flatMap(allForms))).map(normal));
    for (const bad of ['ini tidak epal', 'rumah ini bukan besar', 'ini merah rumah', 'ini besar rumah', 'kopi ini bukan panas']) expect(all.has(bad), bad).toBe(false);
  });
});

describe('rounds', () => {
  const trueOf = (q: SifatQuestion, o: SifatShown): boolean => o.kind === 'ms' && trueForms(q.part, q.shown).has(normal(o.text));

  it('8 questions per part; exactly one option is true; build tiles hold the sentence; every part has a reply and a build step', () => {
    const rng = seeded(7);
    for (const p of SIFAT_PARTS)
      for (let k = 0; k < 60; k++) {
        const qs = round(p, rng);
        expect(qs).toHaveLength(8);
        for (const q of qs) {
          if (q.dir === 'build') {
            expect(buildMatches(q, q.tilesAnswer!)).toBe(true);
            for (const w of q.tilesAnswer!) expect(q.blocks).toContain(w);
            expect(q.blocks!.length).toBe(q.tilesAnswer!.length + 2);
            expect(tilesOf(q.reading.text)).toEqual(q.tilesAnswer);
            continue;
          }
          expect(q.options.length, `${p} ${q.dir}`).toBeGreaterThanOrEqual(3);
          expect(q.options.length).toBeLessThanOrEqual(4);
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
          if (q.dir === 'read') {
            const truths = q.options.map((o) => trueOf(q, o));
            expect(truths.filter(Boolean), `${p}: ${q.options.map((o) => (o as any).text).join(' / ')}`).toHaveLength(1);
            expect(truths[q.answer]).toBe(true);
          }
          if (q.dir === 'pick') {
            const truths = q.options.map((o) => holds(q.claim!, o));
            expect(truths.filter(Boolean), q.reading.text).toHaveLength(1);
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

  it('a build is right when it says anything true of the picture: «Rumah itu kecil» for «Rumah ini besar»', () => {
    const s = partSentences('saiz').find((x) => x.reading.text === 'Rumah ini besar.')!;
    const q = sentenceQuestion(s, 'build', seeded(1));
    expect(buildMatches(q, ['Rumah', 'ini', 'besar'])).toBe(true);
    expect(buildMatches(q, ['Rumah', 'itu', 'kecil'])).toBe(true);
    expect(buildMatches(q, ['Rumah', 'ini', 'kecil'])).toBe(false);
    const w = sentenceQuestion(partSentences('susunan').find((x) => x.reading.text === 'Ini rumah merah.')!, 'build', seeded(2));
    expect(buildMatches(w, ['Ini', 'rumah', 'merah'])).toBe(true);
    expect(buildMatches(w, ['Ini', 'merah', 'rumah'])).toBe(false);
  });

  it('every claim of a part can be asked as build; read and pick leave out only the day (its one fair wrong picture)', () => {
    for (const p of SIFAT_PARTS) {
      expect(claimsFor(p, 'build')).toHaveLength(partClaims(p).length);
      for (const dir of ['read', 'pick'] as const) {
        const asked = new Set(claimsFor(p, dir).map((c) => JSON.stringify(c)));
        const left = partClaims(p).filter((c) => !asked.has(JSON.stringify(c)));
        for (const c of left) expect(c.rel === 'temp' && c.noun === 'hari', `${p} ${dir} ${JSON.stringify(c)}`).toBe(true);
      }
    }
    const rng = seeded(5);
    for (const p of SIFAT_PARTS)
      for (const dir of ['read', 'pick'] as const)
        for (const c of claimsFor(p, dir)) {
          const s = partSentences(p).find((x) => JSON.stringify(x.claim) === JSON.stringify(c))!;
          expect(sentenceQuestion(s, dir, rng).options.length, `${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
        }
  });

  it('replies: the first option is the answer, options are distinct, and at least two are wrong', () => {
    for (const e of allExchanges()) {
      expect(e.options[0]).toBe(e.answer.text);
      expect(new Set(e.options).size, e.question.ms).toBe(e.options.length);
      expect(e.options.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('every sentence has an English and a Japanese meaning (Japanese is a draft)', () => {
    expect(SIFAT_JA_REVIEW).toBe('pending');
    for (const s of allSentences()) {
      expect(s.en, s.reading.text).toMatch(/^[A-Z].*[.!]$/);
      expect(s.ja, s.reading.text).toMatch(/。$/);
      expect(`${s.en} ${s.ja}`).not.toMatch(/undefined|\{/);
    }
    for (const e of allExchanges()) expect(`${e.question.en} ${e.question.ja} ${e.answerMeaning.en} ${e.answerMeaning.ja}`).not.toMatch(/undefined|\{/);
  });

  it('the mistake-log item ID names the part and the answer', () => {
    const q = round('warna', seeded(3))[0];
    expect(sifatItem(q)).toMatch(/^sifat:ms:warna:/);
  });
});

// ---------------------------------------------------------------- wrong options

describe('wrong options are curated', () => {
  it('read: every wrong sentence comes from the curated pool for the picture and is false of it', () => {
    const rng = seeded(11);
    for (const p of SIFAT_PARTS)
      for (const c of claimsFor(p, 'read'))
        for (let k = 0; k < 2; k++) {
          const s = partSentences(p).find((x) => JSON.stringify(x.claim) === JSON.stringify(c))!;
          const q = sentenceQuestion(s, 'read', rng);
          const pool = new Set(claimPool(p, q.shown).flatMap(allForms).map(normal));
          q.options.forEach((o, i) => {
            if (i === q.answer || o.kind !== 'ms') return;
            expect(pool.has(normal(o.text)), `${p}: «${s.reading.text}» offered «${o.text}»`).toBe(true);
            expect(trueForms(p, q.shown).has(normal(o.text)), `${p}: «${o.text}» is true of the picture`).toBe(false);
          });
        }
  });

  it('pick: every wrong picture is a curated picture and false of the sentence', () => {
    const rng = seeded(12);
    for (const p of SIFAT_PARTS)
      for (const c of claimsFor(p, 'pick'))
        for (let k = 0; k < 2; k++) {
          const s = partSentences(p).find((x) => JSON.stringify(x.claim) === JSON.stringify(c))!;
          const q = sentenceQuestion(s, 'pick', rng);
          q.options.forEach((o, i) => {
            if (i === q.answer) return;
            const label = `${p}: «${s.reading.text}» offered ${JSON.stringify(o)}`;
            expect(curatedPicture(o), label).toBe(true);
            expect(holds(s.claim, o), label).toBe(false);
          });
        }
  });

  it('no implausible thing is ever offered: no blue tea, no purple banana, no sour coffee, no spicy tea, no look-alike faces', () => {
    const texts = new Set(SIFAT_PARTS.flatMap((p) => [
      ...partClaims(p).flatMap((c) => claimPool(p, pictureFor(c)).flatMap(allForms)),
      ...allExchanges().filter((e) => e.part === p).flatMap((e) => e.options),
    ]).map(normal));
    for (const bad of ['teh ini biru', 'pisang ini ungu', 'epal ini biru', 'kopi ini masam', 'teh ini pedas', 'mangga ini pedas', 'mi ini manis', 'ini teh biru', 'saya mahu pisang yang ungu'])
      expect(texts.has(bad), bad).toBe(false);
    // A face is never offered against the face it could be read as.
    for (const F of FEELS) {
      const q = sentenceQuestion(partSentences('rasa').find((s) => s.claim.rel === 'feel' && s.claim.feel === F.id)!, 'read', seeded(3));
      for (const o of q.options) if (o.kind === 'ms' && o.text !== q.reading.text)
        for (const [a, b] of FEEL_CONFUSABLE) if (F.id === a || F.id === b) expect(normal(o.text)).not.toBe(normal(`Saya rasa ${F.id === a ? b : a}.`));
    }
    // A taste is drawn only where its cue reads clearly; wrong tastes for a food are its own plausible ones.
    for (const f of TASTE_FOODS) for (const t of FOOD_TASTES[f].drawn) expect(TASTES.some((x) => x.id === t)).toBe(true);
  });

  it('«yang» choices offer the thing\'s own kinds, or the chosen kind on another thing that comes in it', () => {
    for (const S of YANG_SETS) for (const attr of S.opts) {
      const shown = pictureFor({ rel: 'want', noun: S.noun, attr });
      for (const c of claimPool('yang', shown)) {
        if (c.rel !== 'want') throw new Error('not a want claim');
        if (c.noun === S.noun) continue;
        expect(YANG_SETS.some((x) => x.noun === c.noun && x.opts.includes(c.attr)), JSON.stringify(c)).toBe(true);
      }
    }
  });
});

// ---------------------------------------------------------------- Read first

describe('Read-first cards', () => {
  it('each part has rows; every example is true of its own picture; slots are the known ones; wrong orders are crossed out only', () => {
    for (const p of SIFAT_PARTS) {
      const rows = readFirstRows(p);
      expect(rows.length, p).toBeGreaterThanOrEqual(3);
      for (const r of rows) {
        expect(holds(r.example, pictureFor(r.example)), r.form).toBe(true);
        for (const m of r.form.matchAll(/\[(\w+)\]/g)) expect(READ_FIRST_SLOTS, r.form).toContain(m[1]);
        if (typeof r.use === 'string') expect((en as Record<string, string>)[r.use], r.use).toBeTruthy();
        if (typeof r.use === 'string') expect((ja as Record<string, string>)[r.use], r.use).toBeTruthy();
        if (r.wrong) {
          // Never a sentence any question accepts.
          const all = new Set(partClaims(p).flatMap((c) => [...trueForms(p, pictureFor(c))]));
          expect(all.has(normal(r.wrong)), r.wrong).toBe(false);
        }
      }
    }
    // The colour card lists every colour once, «jingga» with «oren».
    const warna = readFirstRows('warna');
    expect(warna.filter((r) => !r.form.includes('[')).map((r) => r.form)).toEqual(COLOURS.map((c) => (c.variant ? `${c.ms} · ${c.variant.ms}` : c.ms)));
    // The pairs card lists every pair.
    expect(readFirstRows('saiz').map((r) => r.form)).toEqual(PAIRS.map((P) => `${P.poles[0].ms} ↔ ${P.poles[1].ms}`));
  });
});

describe('Hanashishou links', () => {
  it('each part names Malay episodes in the pinned index; all after this level; the concept is «describing»', () => {
    const index = JSON.parse(readFileSync(new URL('../../content/concepts/hanashishou-index.json', import.meta.url), 'utf8'));
    const text = JSON.stringify(index);
    expect(HS_CONCEPT).toBe('describing');
    for (const p of SIFAT_PARTS) {
      expect(HS_EPISODES[p].length, p).toBeGreaterThan(0);
      for (const e of HS_EPISODES[p]) {
        expect(text, `${e.pack}/${e.episode}`).toContain(e.episode);
        expect(e.chapter).toBeGreaterThan(SIFAT_CHAPTER);
        expect((en as Record<string, string>)[`sifat.hs.ep.${e.episode}`], e.episode).toBeTruthy();
      }
    }
  });

  it('hsPlayUrl carries target=ms, from, concept=describing and an allowed back route', async () => {
    const { hsPlayUrl } = await import('../../src/core/kala');
    const BACK = /^#\/sifat(\/[A-Za-z0-9_-]{1,40}){0,3}$/;
    for (const part of SIFAT_PARTS) for (const e of HS_EPISODES[part]) {
      const u = new URL(hsPlayUrl('https://hanashishou.vonhatsune.workers.dev/', e.pack, e.episode, HS_CONCEPT, `#/sifat/ms/${part}`));
      const q = new URLSearchParams(u.hash.slice(u.hash.indexOf('?') + 1));
      expect(q.get('target')).toBe('ms');
      expect(q.get('from')).toBe('katakata');
      expect(q.get('concept')).toBe('describing');
      expect(q.get('back')).toBe(`#/sifat/ms/${part}`);
      expect(BACK.test(q.get('back')!)).toBe(true);
    }
  });
});

describe('learner record and report', () => {
  it('migrate() fills state.sifat; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.sifat;
    expect(st.migrate(old).sifat).toEqual({});
    const a = st.migrate({ ...st.defaultState(), sifat: { ms: { warna: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), sifat: { ms: { warna: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, rasa: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.sifat.ms.warna).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.sifat.ms.rasa.best).toBe(5);
  });

  it('the progress report has one Warna & Saiz line', () => {
    const s = st.migrate({ ...st.defaultState(), sifat: { ms: { rasa: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(s, lang, new Date('2026-12-08T09:00:00Z'));
      expect(html.match(/<b>Warna &amp; Saiz<\/b>/g)).toHaveLength(1);
      expect(html).toContain('<span lang="ms" class="ms">Rasa</span>');
      expect(report.sifat).toEqual({ ms: { rasa: { plays: 3, best: 7, total: 8 } } });
    }
  });
});

describe('interface text', () => {
  it('every sifat.* key exists in en and ja; the Malay interface text passes the Malaysian-form check', () => {
    const keys = (o: object) => Object.keys(o).filter((k) => k.startsWith('sifat.') || k === 'mode.sifat' || k.startsWith('rf.'));
    const e = keys(en);
    const j = new Set(Object.keys(ja));
    expect(e.length).toBeGreaterThan(50);
    expect(e.filter((k) => !j.has(k))).toEqual([]);
    expect(keys(ja).filter((k) => !(k in en))).toEqual([]);
    const m = keys(msUi);
    expect(m.length).toBeGreaterThan(10);
    const texts = m.map((k) => (msUi as Record<string, string>)[k]);
    const r = new Checker().inspect(texts.map((text, i) => ({ unit: 'sifat-ui', chapter: null, source: `ui|${i}`, text, kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
    for (const t of texts) expect(indonesianForms(t), t).toEqual([]);
  });
});

// ---------------------------------------------------------------- review file

const csv = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
const claimType = (c: Claim) => `sentence (${c.rel}${'neg' in c && c.neg ? ', tidak' : ''})`;

/** One row per distinct Malay string, in part order: what Sam reads (G = OK, H = Fix, as the ⚡ review sheet). */
function reviewCsv(): string {
  const rows: string[][] = [];
  const seen = new Set<string>();
  const add = (part: string, type: string, ms: string, enText: string, jaText: string) => {
    if (seen.has(ms)) return;
    seen.add(ms);
    rows.push([part, type, ms, enText, jaText, SIFAT_JA_REVIEW, '', '']);
  };
  for (const p of SIFAT_PARTS) {
    const at = `${p} (ch${SIFAT_CHAPTER})`;
    for (const s of partSentences(p)) {
      add(at, claimType(s.claim), s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(at, `variant: ${v.label}`, v.text, s.en, s.ja);
      for (const f of formsOf(s.claim).silent) add(at, 'also accepted in a build', f, s.en, s.ja);
    }
    for (const e of allExchanges().filter((x) => x.part === p)) {
      add(at, 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(at, 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(at, `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(at, 'reply option (wrong for that picture)', o, '', '');
    }
    // Every other sentence a read question can offer (true of some picture, wrong for the one shown), then the explorer's and
    // the Read-first card's.
    for (const c of partClaims(p))
      for (const d of claimPool(p, pictureFor(c))) {
        const r = claimReading(d);
        const m = claimMeaning(d);
        add(at, `${claimType(d)}: option`, r.text, m.en, m.ja);
        for (const v of r.variants) add(at, `${claimType(d)}: option variant: ${v.label}`, v.text, m.en, m.ja);
      }
    for (const s of explorerStrings(p)) add(at, s.label ? `explorer: ${s.label}` : 'explorer', s.text, '', '');
    for (const r of readFirstRows(p)) {
      add(at, 'read-first pattern', r.form, typeof r.use === 'string' ? (en as Record<string, string>)[r.use] : r.use.en, typeof r.use === 'string' ? (ja as Record<string, string>)[r.use] : r.use.ja);
      if (r.wrong) add(at, 'read-first: crossed out (wrong order, never asked)', r.wrong, '', '');
    }
  }
  const head = ['part', 'type', 'Malay', 'English', 'Japanese (draft)', 'ja_review', 'OK', 'Fix'];
  return '﻿' + [head, ...rows].map((r) => r.map(csv).join(',')).join('\n') + '\n';
}

describe('review file', () => {
  it('docs/review/sifat-ms-lines.csv lists every generated sentence (remake: npm run sifat:review)', () => {
    const file = new URL('../../docs/review/sifat-ms-lines.csv', import.meta.url);
    const want = reviewCsv();
    if (process.env.SIFAT_REVIEW_WRITE) writeFileSync(file, want);
    expect(readFileSync(file, 'utf8')).toBe(want);
    console.log(`sifat review file: ${want.split('\n').length - 2} rows`);
  });
});
