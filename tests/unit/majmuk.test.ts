// Kata Majmuk (src/core/majmuk.ts): every compound against the ledger (a live row with that Malay; its meaning is the row's whole
// Meaning, one of its «; » parts or a sense gloss, the same rule as card glosses), every word of every Malay sentence is a live
// ledger form or a standard affixed form of one (tools/tahap3-words.mjs, as Tahap 3), every spelling answer is what the rules give
// its compound and no wrong option is, no retired or Indonesian forms, and the rounds.
import { describe, expect, it } from 'vitest';
import { loadTabs } from '../../tools/ledger/multilingual.mjs';
import { unknownWords, wordIndex } from '../../tools/tahap3-words.mjs';
import { indonesianForms } from '../../src/core/nombor';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import {
  ALL_EJA, BLANK, EJA_CARDS, EJA_ITEMS, EJA_RULES, JARAK_ITEMS, MAJMUK, MAJMUK_SETS, ROUND_DIRS, SET_GLOSS, SET_MS, WORD_SETS, blankOf, frameOf, jarakWrong,
  majmukRound, majmukStrings, meaningText, partOf, question, spellings, wordsOf,
} from '../../src/core/majmuk';

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Row = Record<string, string>;
const tabs = loadTabs() as { ledger: { rows: Row[] }; senses: { rows: Row[] }; links: { rows: Row[] } };
const live = (s: string) => s !== 'Retired';
const byId = new Map(tabs.ledger.rows.map((r) => [r.ID, r]));
const senseById = new Map(tabs.senses.rows.map((s) => [s.ID, s]));
const glossesOf = (id: string, lang: 'en' | 'ja'): string[] =>
  tabs.links.rows
    .filter((l) => l.Type === 'sense' && live(l.Status) && l['From ID'] === id)
    .map((l) => senseById.get(l['To ID']))
    .filter((s): s is Row => !!s && live(s.Status))
    .map((s) => s[lang === 'en' ? 'Gloss (EN)' : 'Gloss (JA)'].trim());
const allowed = (id: string, lang: 'en' | 'ja'): Set<string> => {
  const whole = byId.get(id)![lang === 'en' ? 'Meaning (EN)' : 'Meaning (JA)'].trim();
  return new Set([whole, ...whole.split(lang === 'en' ? /;\s+/ : /；/).map((x) => x.trim()), ...glossesOf(id, lang)]);
};
const forms = (cell: string) => [cell.trim(), ...cell.split('/').map((a) => a.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim())].map((x) => x.toLowerCase());
const tokens = (s: string) => s.toLowerCase().replace(/[.,!?«»"]/g, ' ').split(/\s+/).filter(Boolean);
const idx = wordIndex();
/** Names the sentences use (places, people). */
const NAMES = ['Melaka', 'Shah Alam', 'Jepun', 'Malaysia', 'Lim', 'Ali'];

describe('compounds against the ledger', () => {
  it('62 compounds in seven word sets, each ID and form once, every set with eight or more', () => {
    expect(MAJMUK.length).toBe(62);
    expect(new Set(MAJMUK.map((x) => x.id)).size).toBe(MAJMUK.length);
    expect(new Set(MAJMUK.map((x) => x.ms.toLowerCase())).size).toBe(MAJMUK.length);
    for (const s of WORD_SETS) expect(wordsOf(s).length, s).toBeGreaterThanOrEqual(8);
    expect(wordsOf('eja')).toEqual([]);
  });
  for (const x of MAJMUK)
    it(`${x.ms} (${x.id})`, () => {
      const r = byId.get(x.id);
      expect(r, x.id).toBeTruthy();
      expect(r!['Review status']).not.toBe('Retired');
      expect(forms(r!.Malay)).toContain(x.ms.toLowerCase());
      expect([...allowed(x.id, 'en')], `${x.id} en`).toContain(x.meaning.en);
      expect([...allowed(x.id, 'ja')], `${x.id} ja`).toContain(x.meaning.ja);
      // two or more words written apart, or a joined word made of its two parts
      if (x.joined) {
        expect(x.ms).not.toContain(' ');
        expect(x.parts.length).toBe(2);
        expect(x.parts.join('')).toBe(x.ms);
      } else {
        expect(x.parts.join(' ')).toBe(x.ms);
        expect(x.parts.length).toBeGreaterThanOrEqual(2);
      }
      expect(x.set === 'rapat').toBe(!!x.joined);
    });
  it('the new rows are placed in Lanjutan · Kata majmuk, with no chapter up to 18 (a later chapter may teach one)', () => {
    for (const x of MAJMUK) {
      const r = byId.get(x.id)!;
      if (r.Origin !== 'Kata-Kata Lanjutan kata majmuk trainer') continue;
      expect(r['Kata-Kata place'].replace(/^Ch(19|[2-3]\d); /, ''), x.id).toBe(`Lanjutan · Kata majmuk (${SET_MS[x.set]})`);
      expect(r['Action (open)'], x.id).toBe('KD4 check');
    }
    expect(MAJMUK.filter((x) => byId.get(x.id)!.Origin === 'Kata-Kata Lanjutan kata majmuk trainer').length).toBe(34);
  });
});

describe('sentences', () => {
  for (const x of MAJMUK)
    it(`${x.ms}: the compound appears once in its example`, () => {
      expect(x.example.ms.toLowerCase().split(x.ms.toLowerCase()).length - 1, x.example.ms).toBe(1);
      expect(blankOf(x)).toContain(BLANK);
      expect(x.example.en.length).toBeGreaterThan(0);
      expect(x.example.ja.length).toBeGreaterThan(0);
    });
  it('every word of every Malay sentence is a live ledger form or a standard affixed form of one', () => {
    const bad = majmukStrings().map((s) => [s, unknownWords(s, idx, NAMES)] as const).filter(([, u]) => u.length);
    expect(bad).toEqual([]);
  });
  it('no retired words (set, lupakan, fon) and no Indonesian forms in anything Malay', () => {
    const all = [...majmukStrings(), ...ALL_EJA().flatMap((x) => [x.right, ...x.wrong]), ...EJA_CARDS.flatMap((c) => [...c.right, ...c.wrong])];
    for (const s of all) {
      for (const w of ['set', 'lupakan', 'fon']) expect(tokens(s)).not.toContain(w);
      expect(indonesianForms(s), s).toEqual([]);
    }
  });
});

describe('spelling', () => {
  const base = (id: string) => MAJMUK.find((x) => x.id === id)!;
  it('every item: one gap, three different options, built from a compound of the list', () => {
    expect(JARAK_ITEMS.length).toBeGreaterThanOrEqual(55);
    expect(EJA_ITEMS.filter((x) => x.rule === 'imbuhan').length).toBeGreaterThanOrEqual(12);
    expect(EJA_ITEMS.filter((x) => x.rule === 'gandaan').length).toBeGreaterThanOrEqual(6);
    for (const it of ALL_EJA()) {
      expect(it.ms.split(BLANK).length, it.ms).toBe(2);
      expect(new Set([it.right, ...it.wrong]).size, it.ms).toBe(3);
      expect(base(it.base), it.base).toBeTruthy();
      expect(it.tr.en.length * it.tr.ja.length * it.why.en.length * it.why.ja.length).toBeGreaterThan(0);
    }
  });
  it('the right answer is what the rules give its compound, and no wrong option is', () => {
    for (const it of ALL_EJA()) {
      const ok = spellings(base(it.base))[it.rule];
      expect(ok, `${it.ms} → ${it.right}`).toContain(it.right.toLowerCase());
      // A spacing or affix slip is never a form the rules give; a doubling slip is never right where the item doubles (after a
      // number, banyak or semua the doubled forms are the slips).
      const sp = spellings(base(it.base));
      const never = it.rule === 'gandaan' ? (it.right.includes('-') ? sp.gandaan : [it.right.toLowerCase()]) : [...sp.jarak, ...sp.imbuhan];
      for (const w of it.wrong) expect(never, `${it.ms}: wrong ${w}`).not.toContain(w.toLowerCase());
    }
  });
  it('the affix items cover each rule: prefix alone apart, prefix and suffix joined, a joined word with affixes', () => {
    const imb = EJA_ITEMS.filter((x) => x.rule === 'imbuhan');
    expect(imb.some((x) => !base(x.base).joined && x.right.includes(' '))).toBe(true);
    expect(imb.some((x) => !base(x.base).joined && !x.right.includes(' '))).toBe(true);
    expect(imb.some((x) => base(x.base).joined)).toBe(true);
    const gan = EJA_ITEMS.filter((x) => x.rule === 'gandaan');
    expect(gan.some((x) => !base(x.base).joined && x.right.includes('-'))).toBe(true);
    expect(gan.some((x) => base(x.base).joined && x.right.includes('-'))).toBe(true);
    expect(gan.some((x) => !x.right.includes('-'))).toBe(true);
  });
  it('a spacing item offers the right spacing and the two others', () => {
    for (const x of MAJMUK) {
      const w = jarakWrong(x);
      expect(w).not.toContain(x.ms);
      expect(new Set(w).size).toBe(2);
    }
    expect(JARAK_ITEMS.every((it) => !it.right.includes('-'))).toBe(true);
  });
});

describe('questions', () => {
  it('blanks and frames', () => {
    for (const x of MAJMUK) {
      expect(blankOf(x)).not.toContain(x.ms);
      if (!x.joined) expect(frameOf(x).split(' ').filter((w) => w === BLANK).length).toBe(1);
    }
  });
  it('every direction: four (or three) different options, the answer once, no option that is also right', () => {
    const rnd = seeded(11);
    const made = new Set(MAJMUK.map((y) => y.ms.toLowerCase()));
    for (const x of MAJMUK)
      for (const d of ['meaning', 'pick', 'use', 'part'] as const)
        for (let k = 0; k < 5; k++) {
          const q = question(x, d, rnd);
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options.length).toBe(q.eja ? 3 : 4);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          if (q.dir === 'pick' || q.dir === 'use') expect(q.options[q.answer]).toBe(x.ms);
          if (q.dir === 'meaning') {
            expect(q.options[q.answer]).toBe(`m:${x.id}`);
            expect(new Set(q.options.map((o) => meaningText(o, 'en'))).size).toBe(4);
            expect(new Set(q.options.map((o) => meaningText(o, 'ja'))).size).toBe(4);
          }
          if (q.dir === 'part') {
            expect(q.options[q.answer]).toBe(partOf(x));
            const start = x.parts.slice(0, -1).join(' ');
            for (const o of q.options) if (o !== partOf(x)) expect(made.has(`${start} ${o}`.toLowerCase()), `${start} ${o}`).toBe(false);
          }
          if (q.eja) expect(q.options[q.answer]).toBe(q.eja.right);
        }
  });
  it('a word round is eight questions on one set, every compound of the set at least once', () => {
    for (const s of WORD_SETS)
      for (let seed = 1; seed < 8; seed++) {
        const r = majmukRound(s, seeded(seed));
        expect(r.length).toBe(ROUND_DIRS.length);
        for (const q of r) expect(q.set).toBe(s);
        if (wordsOf(s).length <= 8) expect(new Set(r.map((q) => q.word.id)).size).toBe(wordsOf(s).length);
        expect(new Set(r.map((q) => q.dir)).size).toBeGreaterThanOrEqual(3);
      }
  });
  it('a spelling round is eight different items: three spacing, three affixes, two doubling', () => {
    for (let seed = 1; seed < 8; seed++) {
      const r = majmukRound('eja', seeded(seed));
      expect(r.length).toBe(8);
      expect(new Set(r.map((q) => q.eja!.ms)).size).toBe(8);
      expect(r.filter((q) => q.dir === 'jarak').length).toBe(3);
      expect(r.filter((q) => q.dir === 'imbuhan').length).toBe(3);
      expect(r.filter((q) => q.dir === 'gandaan').length).toBe(2);
    }
  });
});

describe('interface', () => {
  it('every set has a name and en/ja glosses; every key in en and ja', () => {
    for (const s of MAJMUK_SETS) {
      expect(SET_MS[s].length).toBeGreaterThan(0);
      expect(SET_GLOSS[s].en.length * SET_GLOSS[s].ja.length).toBeGreaterThan(0);
    }
    const keys = ['lanjut.majmuk.sub', 'lanjut.part.majmuk', 'majmuk.lead', 'majmuk.play', 'majmuk.joined', ...['meaning', 'pick', 'use', 'part', ...EJA_RULES].map((d) => `majmuk.q.${d}`)];
    for (const k of keys) {
      expect((en as Record<string, string>)[k], k).toBeTruthy();
      expect((ja as Record<string, string>)[k], k).toBeTruthy();
    }
  });
});
