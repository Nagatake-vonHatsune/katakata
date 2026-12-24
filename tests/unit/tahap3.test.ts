// Tahap 3 (src/core/tahap3.ts, content/tahap3/bNN.json): every card is a live ledger row whose meaning is that row's Meaning (the
// card-gloss rule) and that no Kelas chapter teaches; every word of every Malay string (cards, examples, passages with every
// pool value, register sentences) is accounted for by the ledger (tools/tahap3-words.mjs); no retired or Indonesian forms; the
// passages pass the Bacaan shape check; the register items and the rounds are well formed.
import { describe, expect, it } from 'vitest';
import { wordIndex, unknownWords } from '../../tools/tahap3-words.mjs';
import { indonesianForms } from '../../src/core/nombor';
import { allMalay, build, seeded, shapeProblems } from '../../src/core/bacaan';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import {
  BLANK, OPTIONS, UNITS, blankOf, larasQuestion, larasRound, plainWords, unitStrings, wordAt, wordQuestion, wordRound, wordsOf, type WordDir,
} from '../../src/core/tahap3';

type Row = Record<string, string>;
const idx = wordIndex() as unknown as { tabs: { ledger: { rows: Row[] }; senses: { rows: Row[] }; links: { rows: Row[] } }; forms: Map<string, Row> };
const live = (s: string) => s !== 'Retired';
const senseById = new Map(idx.tabs.senses.rows.map((s) => [s.ID, s]));
const glossesOf = (id: string, lang: 'en' | 'ja'): string[] =>
  idx.tabs.links.rows
    .filter((l) => l.Type === 'sense' && live(l.Status) && l['From ID'] === id)
    .map((l) => senseById.get(l['To ID']))
    .filter((s): s is Row => !!s && live(s.Status))
    .map((s) => s[lang === 'en' ? 'Gloss (EN)' : 'Gloss (JA)'].trim());
const allowed = (r: Row, lang: 'en' | 'ja'): string[] => {
  const whole = r[lang === 'en' ? 'Meaning (EN)' : 'Meaning (JA)'].trim();
  return [whole, ...whole.split(lang === 'en' ? /;\s+/ : /；/).map((x) => x.trim()), ...glossesOf(r.ID, lang)];
};
/** Place names in the passages that are not in content/rules/malay-proper-nouns.json (states, countries, estate names). */
const PLACES = ['Thailand', 'China', 'Jepun', 'Kelantan', 'Terengganu', 'Pahang', 'Johor', 'Meteorologi', 'Melati', 'Mawar', 'Cempaka'];
/** Spoken forms a wrong «formal» option may keep (with each item's own spoken words). */
const SPOKEN = ['tak', 'dah', 'nak', 'je', 'tu', 'ni', 'kat', 'sikit', 'okey', 'tau', 'bagi', 'lepas', 'ke', 'kena', 'pasal', 'hai', 'jom', 'aku', 'bawak', 'kitorang', 'diorang', 'takde', 'hal', 'tapi', 'minta', 'suruh', 'cakap', 'telefon', 'sampai', 'tutup', 'pindah', 'datang', 'macam-macam', 'dari', 'sebab', 'buat'];
/** nombor's Indonesian-form list, except its «minggu» entry (meant for day names): «minggu depan» (next week) is standard Malay;
 *  «hari Minggu» for Sunday is still caught. */
const indonesian = (s: string) => indonesianForms(s).filter((r) => !r.includes('minggu') || /hari minggu/i.test(s));
const tokens = (s: string) => s.toLowerCase().replace(/[.,!?«»"]/g, ' ').split(/\s+/).filter(Boolean);

describe('units', () => {
  it('six units, numbered 1 to 6, ten words each, no word twice', () => {
    expect(UNITS.map((u) => u.unit)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(new Set(UNITS.map((u) => u.id)).size).toBe(6);
    for (const u of UNITS) expect(u.words.length, `Bab ${u.unit}`).toBe(10);
    const all = UNITS.flatMap((u) => u.words.map((w) => w.ms));
    expect(new Set(all).size).toBe(all.length);
  });
  for (const u of UNITS)
    it(`Bab ${u.unit}: titles, focus and Japanese marked as a draft`, () => {
      for (const k of ['ms', 'en', 'ja'] as const) expect(u.title[k].length).toBeGreaterThan(0);
      expect(u.focus.en.length).toBeGreaterThan(20);
      expect(u.focus.ja.length).toBeGreaterThan(5);
      expect(u.ja_review).toBe('pending');
      expect(u.passage.ja_review).toBe('pending');
    });
});

describe('cards against the ledger', () => {
  for (const u of UNITS)
    for (const w of u.words)
      it(`Bab ${u.unit}: ${w.ms}`, () => {
        const r = idx.forms.get(w.ms.toLowerCase());
        expect(r, `${w.ms} has a live ledger row`).toBeTruthy();
        expect(allowed(r!, 'en'), `${w.ms} en`).toContain(w.meaning.en);
        expect(allowed(r!, 'ja'), `${w.ms} ja`).toContain(w.meaning.ja);
        // Tahap 3 teaches words that chapters 1 to 18 don't. Chapters from 19 on are Stage 3 too, so a word can be in both.
        expect(r!['Kata-Kata place'].split(';').map((p) => p.trim()).filter((p) => Number(/^Ch(\d+)/.exec(p)?.[1] ?? 99) <= 18), `${w.ms} place`).toEqual([]);
        if (r!['Kata-Kata place'].includes('Tahap 3')) expect(r!['Kata-Kata place']).toMatch(new RegExp(`(^|; )Tahap 3 · Bab ${u.unit} `));
        expect(wordAt(w), `${w.ms} is in its example`).toBeGreaterThanOrEqual(0);
        expect(blankOf(w)).toContain(BLANK);
        expect(w.example.en.length).toBeGreaterThan(0);
        expect(w.example.ja.length).toBeGreaterThan(0);
      });
});

describe('every Malay word is accounted for', () => {
  for (const u of UNITS)
    it(`Bab ${u.unit}`, () => {
      const strings = [...unitStrings(u), ...allMalay(u.passage), u.passage.title.ms, ...Object.values(u.passage.pools).flatMap((v) => v.map((x) => x.ms))];
      const unknown = new Set(strings.flatMap((s) => unknownWords(s, idx, PLACES)));
      expect([...unknown]).toEqual([]);
      for (const s of strings) {
        for (const w of ['set', 'lupakan', 'fon', 'haribulan']) expect(tokens(s), s).not.toContain(w);
        expect(indonesian(s), s).toEqual([]);
      }
    });
});

describe('passages', () => {
  for (const u of UNITS)
    it(`Bab ${u.unit}: shape, a bank of nine or more, five asked, builds fill every slot`, () => {
      const p = u.passage;
      expect(p.chapter).toBe(u.unit);
      expect(shapeProblems(p)).toEqual([]);
      expect(p.lines.length).toBeGreaterThanOrEqual(8);
      expect(p.questions.length).toBeGreaterThanOrEqual(9);
      expect(p.ask).toBe(5);
      for (let seed = 1; seed < 40; seed++) {
        const s = build(p, seeded(seed));
        expect(s.questions.length).toBe(5);
        for (const l of s.lines) for (const k of ['ms', 'en', 'ja'] as const) expect(l[k]).not.toMatch(/[{}]/);
        for (const q of s.questions) {
          expect(q.answer).toBeGreaterThanOrEqual(0);
          if (q.kind !== 'truefalse') expect(q.answer).toBeLessThan(q.options.length);
        }
      }
    });
});

describe('register (laras bahasa)', () => {
  for (const u of UNITS)
    it(`Bab ${u.unit}: spoken words in the spoken sentence only; each wrong option keeps a spoken form`, () => {
      expect(u.laras.length).toBeGreaterThanOrEqual(5);
      for (const l of u.laras) {
        const casual = wordsOf(l.casual).map((w) => w.toLowerCase());
        const formal = tokens(l.formal);
        expect(l.casual_words.length, l.casual).toBeGreaterThan(0);
        for (const w of l.casual_words) {
          expect(casual, l.casual).toContain(w.toLowerCase());
          expect(formal, l.formal).not.toContain(w.toLowerCase());
        }
        expect(new Set([l.formal, ...l.near]).size).toBe(3);
        for (const n of l.near) {
          const keeps = tokens(n).filter((w) => l.casual_words.includes(w) || SPOKEN.includes(w));
          expect(keeps.length, `«${n}» keeps a spoken form`).toBeGreaterThan(0);
        }
        expect(l.en.length).toBeGreaterThan(0);
        expect(l.ja.length).toBeGreaterThan(0);
      }
    });
});

describe('rounds', () => {
  it('word questions: four options from the unit, the answer once, meanings that differ', () => {
    const rnd = seeded(3);
    for (const u of UNITS)
      for (const w of u.words)
        for (const d of ['meaning', 'pick', 'use'] as WordDir[]) {
          const q = wordQuestion(u, w, d, rnd);
          expect(q.options.length).toBe(OPTIONS);
          expect(new Set(q.options).size).toBe(OPTIONS);
          expect(q.options[q.answer]).toBe(w.ms);
          for (const o of q.options) expect(u.words.some((x) => x.ms === o)).toBe(true);
          expect(new Set(q.options.map((o) => u.words.find((x) => x.ms === o)!.meaning.en)).size).toBe(OPTIONS);
        }
  });
  it('a word round is eight questions on eight different words, with all three kinds', () => {
    for (const u of UNITS)
      for (let seed = 1; seed < 8; seed++) {
        const r = wordRound(u, seeded(seed));
        expect(r.length).toBe(8);
        expect(new Set(r.map((q) => q.word.ms)).size).toBe(8);
        expect(new Set(r.map((q) => q.dir)).size).toBe(3);
      }
  });
  it('register questions: formal picks the formal sentence; spot picks a spoken word', () => {
    const rnd = seeded(5);
    for (const u of UNITS)
      for (const l of u.laras) {
        const f = larasQuestion(u, l, 'formal', rnd);
        expect(f.options.length).toBe(3);
        expect(f.options[f.answer]).toBe(l.formal);
        const s = larasQuestion(u, l, 'spot', rnd);
        if (plainWords(l).length >= OPTIONS - 1) {
          expect(s.dir).toBe('spot');
          expect(s.options.length).toBe(OPTIONS);
          expect(l.casual_words).toContain(s.options[s.answer].toLowerCase());
          for (const [k, o] of s.options.entries()) if (k !== s.answer) expect(l.casual_words).not.toContain(o.toLowerCase());
        } else expect(s.dir).toBe('formal');
      }
  });
  it('a register round asks every item once', () => {
    for (const u of UNITS) {
      const r = larasRound(u, seeded(11));
      expect(r.length).toBe(u.laras.length);
      expect(new Set(r.map((q) => q.item.casual)).size).toBe(u.laras.length);
    }
  });
});

describe('interface strings', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('tahap3.') || k === 'mode.tahap3');
  it('every key in both languages', () => {
    expect(keys.length).toBeGreaterThan(10);
    for (const k of keys) expect((ja as Record<string, string>)[k], k).toBeTruthy();
  });
});
