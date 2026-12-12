// Warna & Saiz · A·B·C (src/core/sifat-abc.ts): the word lists against the ledger, the guard (every correct Malay string a step can
// show runs the stage checker at the step's chapter, malaysian-form included, plus the Indonesian list; the slips, which are wrong
// on purpose, must still use only words placed by then), the truth rule (an option is right exactly when its claim holds for the
// picture), the rounds, and the interface strings.
import { describe, expect, it } from 'vitest';
import { Checker, isExtensionPlace, loadLedger, placedChapter } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import { indonesianForms } from '../../src/core/nombor';
import {
  ABC_ADJS, ABC_CARDS, ABC_JA_REVIEW, ABC_SETS, ABC_STEP_CHAPTER, ABC_STEPS, ABC_TER16, ABC_TER16_WORDS, ABC_WORDS, abcHolds, abcQuestion, abcReading, abcRound, abcStrings,
  buildMatches, normal, slipsOf, type AbcShown, type Rng,
} from '../../src/core/sifat-abc';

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
const corePlaced = (id: string): number | null => {
  const r = byId.get(id)!;
  return isExtensionPlace(r['Kata-Kata place']) ? null : placedChapter(r['Kata-Kata place']);
};
const live = (w: string) => ledger.filter((r) => r['Review status'] !== 'Retired' && r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));
/** The earliest core chapter of any live row that is the word (or null). */
const wordChapter = (w: string): number | null => {
  const chs = live(w).map((r) => corePlaced(r.ID)).filter((c): c is number => c !== null);
  return chs.length ? Math.min(...chs) : null;
};

function guard(strings: string[], chapter: number): string[] {
  const r = new Checker().inspect(strings.map((text, i) => ({ unit: 'sifat-abc', chapter, source: `abc|${i}`, text, source_text: text, kind: 'model' })));
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s)) found.push(`indonesian: ${s}: ${f}`);
  return found;
}
const words = (s: string) => normal(s).split(' ');

describe('word lists', () => {
  it('every ledger ID is a live core row with that word, placed no later than the step that uses it', () => {
    const ids: Array<[string, string, number]> = [
      ...ABC_SETS.flatMap((S) => [[S.noun.ledger, S.noun.ms, 5] as [string, string, number], ...S.colours.map((c) => [c.ledger, c.ms, 5] as [string, string, number])]),
      ...Object.values(ABC_ADJS).flatMap((a) => [[a.ledger, a.ms, 5] as [string, string, number], ...(a.se ? [[a.se.ledger, a.se.word, 6] as [string, string, number]] : []), ...(a.ter ? [[a.ter.ledger, a.ter.word, 6] as [string, string, number]] : [])]),
      ...Object.entries(ABC_WORDS).map(([w, id]) => [id, w, 6] as [string, string, number]),
      ...ABC_TER16_WORDS.map((w) => [w.ledger, w.ms, ABC_TER16] as [string, string, number]),
    ];
    for (const [id, word, ch] of ids) {
      const row = byId.get(id);
      expect(row, id).toBeTruthy();
      expect(row!['Review status']).not.toBe('Retired');
      expect(row!.Malay.toLowerCase().split('/').map((x) => x.trim()), id).toContain(word);
      expect(corePlaced(id), `${id} ${word}`).not.toBeNull();
      expect(corePlaced(id)!, `${id} ${word}`).toBeLessThanOrEqual(ch);
    }
  });
  it('ter- forms open no earlier than Lebih & Paling teaches them (chapter 6; the chapter 16 words only on the chapter 16 card)', () => {
    expect(ABC_STEP_CHAPTER.e).toBeGreaterThanOrEqual(6);
    for (const s of ABC_STEPS) for (const t of abcStrings(s).right) for (const w of words(t)) if (/^ter/.test(w)) expect(['terbesar', 'termurah']).toContain(w);
    for (const w of ABC_TER16_WORDS) expect(corePlaced(w.ledger)).toBe(16);
  });
  it('none of the retired words (set, lupakan, fon)', () => {
    for (const s of ABC_STEPS) for (const t of [...abcStrings(s).right, ...abcStrings(s).slips]) for (const w of ['set', 'lupakan', 'fon']) expect(words(t)).not.toContain(w);
  });
});

describe('guard', () => {
  for (const step of ABC_STEPS)
    it(`step ${step.toUpperCase()}: every correct string is clean at chapter ${ABC_STEP_CHAPTER[step]}`, () => {
      const { right } = abcStrings(step);
      expect(right.length).toBeGreaterThan(5);
      expect(guard(right, ABC_STEP_CHAPTER[step])).toEqual([]);
    });
  it('the chapter 16 card words are clean at chapter 16', () => {
    expect(guard(ABC_TER16_WORDS.map((w) => w.ms), ABC_TER16)).toEqual([]);
  });
  for (const step of ABC_STEPS)
    it(`step ${step.toUpperCase()}: every slip uses only words placed by chapter ${ABC_STEP_CHAPTER[step]}, and is never a correct string`, () => {
      const { right, slips } = abcStrings(step);
      expect(slips.length).toBeGreaterThan(0);
      const ok = new Set(right.map(normal));
      for (const s of slips) {
        expect(ok.has(normal(s)), s).toBe(false);
        for (const w of words(s)) expect(wordChapter(w) ?? 99, `${s}: ${w}`).toBeLessThanOrEqual(ABC_STEP_CHAPTER[step]);
      }
    });
});

describe('truth and questions', () => {
  it('each card example holds for its picture, and its slips differ from it', () => {
    for (const s of ABC_STEPS) {
      const C = ABC_CARDS[s];
      expect(abcHolds(C.example, C.shown), s).toBe(true);
      for (const sl of slipsOf(C.example)) expect(normal(sl.text)).not.toBe(normal(abcReading(C.example).text));
    }
  });
  it('600 seeded rounds: the right option holds, the wrong ones do not, and every build accepts its own sentence', () => {
    for (let seed = 1; seed <= 600; seed++) {
      const step = ABC_STEPS[seed % ABC_STEPS.length];
      const qs = abcRound(step, seeded(seed));
      expect(qs.map((q) => q.dir)).toEqual(['read', 'pick', 'build', 'read', 'fix']);
      for (const q of qs) {
        expect(abcHolds(q.claim, q.shown)).toBe(true);
        if (q.dir === 'read') {
          expect(q.options[q.answer]).toBe(q.reading.text);
          expect(new Set(q.options).size).toBe(3);
          for (const [k, o] of q.options.entries()) if (k !== q.answer) expect(right(step).has(o as string), o as string).toBe(true);
        }
        if (q.dir === 'pick') {
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(3);
          q.options.forEach((o, k) => expect(abcHolds(q.claim, o as AbcShown)).toBe(k === q.answer));
        }
        if (q.dir === 'fix') {
          expect(q.options[q.answer]).toBe(q.reading.text);
          expect(q.slips!.map((s) => s.text).sort()).toEqual(q.options.filter((_, k) => k !== q.answer).sort());
        }
        if (q.dir === 'build') {
          expect(buildMatches(q, words(q.reading.text))).toBe(true);
          expect(q.tiles!.length).toBe(words(q.reading.text).length + 1);
        }
      }
    }
  });
  it('a read question never offers a true sentence as wrong', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const step = ABC_STEPS[seed % 5];
      const q = abcQuestion(step, 'read', seeded(seed));
      expect(q.options.filter((o) => o !== q.reading.text).every((o) => !trueOf(step, q.shown).has(o as string))).toBe(true);
    }
  });
});

const rightCache = new Map<string, Set<string>>();
const right = (step: (typeof ABC_STEPS)[number]) => rightCache.get(step) ?? rightCache.set(step, new Set(abcStrings(step).right)).get(step)!;
/** Every correct sentence of a step that holds for a picture (via a fresh question pool). */
function trueOf(step: (typeof ABC_STEPS)[number], shown: AbcShown): Set<string> {
  const out = new Set<string>();
  for (let seed = 1; seed <= 400; seed++) {
    const q = abcQuestion(step, 'read', seeded(seed * 7));
    if (abcHolds(q.claim, shown)) out.add(q.reading.text);
  }
  return out;
}

describe('interface strings', () => {
  it('every abc key in English has a Japanese draft, and the pack says so', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('abc.'));
    expect(keys.length).toBeGreaterThan(30);
    for (const k of keys) expect((ja as Record<string, string>)[k], k).toBeTruthy();
    expect(ABC_JA_REVIEW).toBe('pending');
    for (const s of ABC_STEPS) for (let n = 1; n <= ABC_CARDS[s].notes; n++) expect((en as Record<string, string>)[`abc.${s}.note.${n}`]).toBeTruthy();
    for (const s of ABC_STEPS) for (const sl of slipsOf(ABC_CARDS[s].example)) expect((en as Record<string, string>)[`abc.slip.${sl.note}`], sl.note).toBeTruthy();
  });
});
