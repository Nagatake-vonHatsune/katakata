// Simpulan Bahasa (src/core/simpulan.ts): every idiom against the ledger (a live row with that Malay; its meaning is the row's whole
// Meaning, one of its «; » parts or a sense gloss, the same rule as card glosses), every word of every example is a live ledger
// word, no retired or Indonesian forms, and the rounds (right answer present once, distractors from other meaning groups).
import { describe, expect, it } from 'vitest';
import { loadTabs } from '../../tools/ledger/multilingual.mjs';
import { indonesianForms } from '../../src/core/nombor';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import {
  BLANK, BODY_WORDS, IDIOMS, SET_WORDS, SIMPULAN_SETS, blankOf, frameOf, idiomsOf, meaningText, question, simpulanRound, simpulanStrings, type SimpulanDir,
} from '../../src/core/simpulan';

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
const liveWords = new Set(tabs.ledger.rows.filter((r) => live(r['Review status'])).flatMap((r) => forms(r.Malay)));
const tokens = (s: string) => s.toLowerCase().replace(/[.,!?«»"]/g, ' ').split(/\s+/).filter(Boolean);

describe('idioms against the ledger', () => {
  it('41 idioms in seven sets, each ID once', () => {
    expect(IDIOMS.length).toBe(41);
    expect(new Set(IDIOMS.map((x) => x.id)).size).toBe(IDIOMS.length);
    expect(new Set(IDIOMS.map((x) => x.ms)).size).toBe(IDIOMS.length);
    for (const s of SIMPULAN_SETS) expect(idiomsOf(s).length, s).toBeGreaterThanOrEqual(4);
  });
  for (const x of IDIOMS)
    it(`${x.ms} (${x.id})`, () => {
      const r = byId.get(x.id);
      expect(r, x.id).toBeTruthy();
      expect(r!['Review status']).not.toBe('Retired');
      expect(forms(r!.Malay)).toContain(x.ms);
      expect([...allowed(x.id, 'en')], `${x.id} en`).toContain(x.meaning.en);
      expect([...allowed(x.id, 'ja')], `${x.id} ja`).toContain(x.meaning.ja);
      expect(x.ms.split(' ')).toContain(x.body);
      expect(SET_WORDS[x.set]).toContain(x.body);
      if (BODY_WORDS.includes(x.body)) expect(liveWords.has(x.body), x.body).toBe(true);
    });
  it('every body word offered is a live ledger word', () => {
    for (const w of BODY_WORDS) expect(liveWords.has(w), w).toBe(true);
  });
});

describe('examples', () => {
  for (const x of IDIOMS)
    it(`${x.ms}: the idiom appears once, every other word is a live ledger word`, () => {
      expect(x.example.ms.split(x.ms).length - 1).toBe(1);
      const rest = tokens(x.example.ms.replace(x.ms, ' ')).filter((w) => !liveWords.has(w) && !liveWords.has(w.replace(/-.*$/, '')));
      expect(rest, x.example.ms).toEqual([]);
      expect(x.example.en.length).toBeGreaterThan(0);
      expect(x.example.ja.length).toBeGreaterThan(0);
    });
  it('no retired words (set, lupakan, fon) and no Indonesian forms in anything Malay', () => {
    for (const s of simpulanStrings()) {
      for (const w of ['set', 'lupakan', 'fon']) expect(tokens(s)).not.toContain(w);
      expect(indonesianForms(s), s).toEqual([]);
    }
  });
});

describe('questions', () => {
  it('blanks and frames', () => {
    for (const x of IDIOMS) {
      expect(blankOf(x)).toContain(BLANK);
      expect(blankOf(x)).not.toContain(x.ms);
      expect(frameOf(x).split(' ').filter((w) => w === BLANK).length).toBe(1);
    }
  });
  it('every direction: the answer once, no option from the same meaning group', () => {
    const rnd = seeded(7);
    for (const x of IDIOMS)
      for (const d of ['meaning', 'pick', 'use', 'body'] as SimpulanDir[])
        for (let k = 0; k < 5; k++) {
          const q = question(x, d, rnd);
          expect(q.options.length).toBe(4);
          expect(new Set(q.options).size).toBe(4);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          if (d === 'pick' || d === 'use') {
            expect(q.options[q.answer]).toBe(x.ms);
            for (const o of q.options) if (o !== x.ms) expect(IDIOMS.find((y) => y.ms === o)!.tag).not.toBe(x.tag);
          }
          if (q.dir === 'meaning') {
            expect(q.options[q.answer]).toBe(`m:${x.id}`);
            expect(q.options).toContain(`lit:${x.id}`);
            for (const o of q.options) if (o.startsWith('m:') && o !== `m:${x.id}`) expect(IDIOMS.find((y) => `m:${y.id}` === o)!.tag).not.toBe(x.tag);
            const texts = q.options.map((o) => meaningText(o, 'en'));
            expect(new Set(texts).size).toBe(4);
          }
          if (d === 'body') expect(q.options[q.answer]).toBe(BODY_WORDS.includes(x.body) ? x.body : `m:${x.id}`);
        }
  });
  it('a round is eight questions on one set and covers every idiom of a small set', () => {
    for (const s of SIMPULAN_SETS)
      for (let seed = 1; seed < 6; seed++) {
        const r = simpulanRound(s, seeded(seed));
        expect(r.length).toBe(8);
        for (const q of r) expect(q.set).toBe(s);
        if (idiomsOf(s).length <= 8) expect(new Set(r.map((q) => q.idiom.id)).size).toBe(idiomsOf(s).length);
      }
  });
});

describe('interface strings', () => {
  const keys = Object.keys(en).filter((k) => k.startsWith('lanjut.') || k.startsWith('simp.'));
  it('every key in both languages', () => {
    expect(keys.length).toBeGreaterThan(5);
    for (const k of keys) expect((ja as Record<string, string>)[k], k).toBeTruthy();
  });
});
