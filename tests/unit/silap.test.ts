// Jangan Silap! (src/core/silap.ts): the guard (every right Malay string a step can show or speak runs the stage checker at the
// step's chapter, malaysian-form included, plus the Indonesian list; the slips, wrong on purpose, must still use only words placed
// by then), the items (the gap fills to the sentence, no slip or wrong fill is also a right wording), the questions and rounds,
// fresh repeat runs, and the interface strings in English and Japanese.
import { describe, expect, it } from 'vitest';
import { Checker } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import { indonesianForms } from '../../src/core/nombor';
import { forgetRecent, freshRound } from '../../src/core/fresh';
import {
  SILAP_JA_REVIEW, SILAP_PACKS, SILAP_STEPS, SPELLING_SLIPS, buildMatches, exampleItem, fillGap, itemId, normal, packSteps, silapPool, silapQuestion, silapRound, silapStrings, roundsOf, canDictate, tilesOf,
  type Rng, type SilapStep,
} from '../../src/core/silap';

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

function inspect(strings: string[], chapter: number) {
  return new Checker().inspect(strings.map((text, i) => ({ unit: 'silap', chapter, source: `silap|${i}`, text, source_text: text, kind: 'model' })));
}
function guard(strings: string[], chapter: number): string[] {
  const r = inspect(strings, chapter);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s)) found.push(`indonesian: ${s}: ${f}`);
  return found;
}
/** A spelling slip (dirumah, bukubuku) is no word of the ledger: the check reads the right spelling it stands for. */
const respell = (s: string) => s.replace(/[\p{L}\d-]+/gu, (w) => SPELLING_SLIPS.get(w.toLowerCase()) ?? w);
/** The slips are wrong on purpose (order, register, spelling), so only the ledger check applies: every word placed by the step's
 * chapter. */
function slipWords(strings: string[], chapter: number): string[] {
  const r = inspect(strings.map(respell), chapter);
  return [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).filter((v) => v.check === 'ledger').map((v) => `${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
}
const name = (s: SilapStep) => `${s.pack} ${s.id.toUpperCase()}`;

describe('guard', () => {
  for (const step of SILAP_STEPS) {
    it(`${name(step)}: every right string is clean at chapter ${step.chapter}`, () => {
      expect(guard(silapStrings(step).right, step.chapter)).toEqual([]);
    });
    it(`${name(step)}: every slip uses only words placed by chapter ${step.chapter}`, () => {
      expect(slipWords(silapStrings(step).slips, step.chapter)).toEqual([]);
    });
  }
  it('a spelling slip differs from its right spelling only by a space or a hyphen', () => {
    for (const step of SILAP_STEPS) silapStrings(step);
    expect(SPELLING_SLIPS.size).toBeGreaterThan(0);
    for (const [w, right] of SPELLING_SLIPS) {
      expect(right.replace(/[\s-]/g, ''), right).toBe(w);
      expect(right).not.toBe(w);
    }
  });
  it('none of the retired words (set, lupakan, fon), no Assalamualaikum', () => {
    for (const step of SILAP_STEPS)
      for (const s of [...silapStrings(step).right, ...silapStrings(step).slips])
        for (const w of ['set', 'lupakan', 'fon', 'assalamualaikum']) expect(normal(s).split(' '), s).not.toContain(w);
  });
  it('steps open no earlier than the chapter of their key words (adalah: L-2066, chapter 5; ialah, bukan: chapter 3; yang: chapter 5)', () => {
    for (const step of SILAP_STEPS) {
      const words = new Set(silapStrings(step).right.flatMap((s) => normal(s).split(' ')));
      if (words.has('adalah')) expect(step.chapter, name(step)).toBeGreaterThanOrEqual(5);
      if (words.has('yang')) expect(step.chapter, name(step)).toBeGreaterThanOrEqual(5);
      if (words.has('ialah') || words.has('bukan')) expect(step.chapter, name(step)).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('items', () => {
  for (const step of SILAP_STEPS)
    it(`${name(step)}: a pool of 20 or more questions; each gap fills to its sentence; no slip is a right wording`, () => {
      const pool = silapPool(step);
      expect(new Set(pool.map(itemId)).size, name(step)).toBeGreaterThanOrEqual(20);
      expect(exampleItem(step), `example of ${name(step)}`).toBeTruthy();
      for (const it of pool) {
        expect(fillGap(it, it.gap.answer), it.ms).toBe(it.ms);
        const right = new Set([it.ms, ...(it.alts ?? [])].map(normal));
        expect(it.gap.wrong.length).toBeGreaterThanOrEqual(1);
        for (const w of it.gap.wrong) expect(right.has(normal(fillGap(it, w.w))), `${it.ms} / ${w.w}`).toBe(false);
        expect(it.slips.length).toBeGreaterThanOrEqual(2);
        for (const s of it.slips) expect(right.has(normal(s.w)), `${it.ms} / ${s.w}`).toBe(false);
        expect(new Set(it.slips.map((s) => s.w)).size).toBe(it.slips.length);
        expect(it.en.length && it.ja.length).toBeTruthy();
      }
    });
});
describe('questions and rounds', () => {
  it('every direction of every step: the answer is right, wrong options carry a note, build takes the sentence', () => {
    const rng = seeded(7);
    for (const step of SILAP_STEPS)
      for (const dir of ['read', 'gap', 'build', 'fix'] as const)
        for (let k = 0; k < 30; k++) {
          const q = silapQuestion(step, dir, rng);
          if (dir === 'read') {
            expect(q.options.length).toBe(3);
            expect(q.options[q.answer].meaning!.en).toBe(q.item.en);
            expect(new Set(q.options.map((o) => o.meaning!.en)).size).toBe(3);
          } else if (dir === 'gap') {
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(q.options[q.answer].w).toBe(q.item.gap.answer);
            q.options.forEach((o, i) => i !== q.answer && expect(o.note).toBeTruthy());
          } else if (dir === 'fix') {
            expect(q.options.length).toBe(3);
            expect(q.options[q.answer].ms).toBe(q.item.ms);
            q.options.forEach((o, i) => i !== q.answer && expect(o.note).toBeTruthy());
          } else {
            const words = q.item.ms.replace(/[.?!,]/g, ' ').split(/\s+/).filter(Boolean);
            expect(q.tiles!.length).toBeGreaterThanOrEqual(words.length);
            expect(buildMatches(q, words)).toBe(true);
            expect(q.accept).toContain(normal(q.item.ms));
          }
        }
  });
  it('a round is five items in the step\'s directions, no sentence twice', () => {
    const rng = seeded(11);
    for (const step of SILAP_STEPS)
      for (let k = 0; k < 20; k++) {
        const r = silapRound(step, rng, false);
        expect(r.map((q) => q.dir)).toEqual(step.round);
        expect(new Set(r.map((q) => q.item.ms)).size).toBe(5);
      }
  });
  it('later runs ask in other ways: say, judge and dictate take turns with the step\'s own kinds', () => {
    const rng = seeded(5);
    for (const step of SILAP_STEPS) {
      const seen = new Set<string>();
      for (let k = 0; k < 60; k++) {
        const r = silapRound(step, rng);
        expect(r.length).toBe(5);
        expect(new Set(r.map((q) => q.item.ms)).size, name(step)).toBe(5);
        expect(roundsOf(step).some((x) => x.every((d, i) => d === r[i].dir || (d === 'dictate' && r[i].dir === 'build'))), name(step)).toBe(true);
        r.forEach((q) => seen.add(q.dir));
      }
      expect(roundsOf(step).length, name(step)).toBeGreaterThanOrEqual(3);
      expect(seen.has('judge'), name(step)).toBe(true);
      // A step that never asks for a meaning has sentences that share one, so it is never asked «which sentence says this?».
      if (!step.round.includes('read') && !step.round.includes('hear')) expect(seen.has('say') || seen.has('hear'), name(step)).toBe(false);
    }
  });
  it('say, judge and dictate have one right answer each', () => {
    const rng = seeded(9);
    for (const step of SILAP_STEPS)
      for (let k = 0; k < 30; k++) {
        if (step.round.includes('read')) {
          const say = silapQuestion(step, 'say', rng);
          expect(say.options.length, name(step)).toBe(3);
          expect(say.options[say.answer].ms).toBe(say.item.ms);
          expect(say.options.filter((o) => [say.item.ms, ...(say.item.alts ?? [])].map(normal).includes(normal(o.ms!))).length, say.item.ms).toBe(1);
        }
        const judge = silapQuestion(step, 'judge', rng);
        expect(judge.options[judge.answer].ok).toBe(!judge.shown!.note);
        expect([judge.item.ms, ...(judge.item.alts ?? [])].map(normal).includes(normal(judge.shown!.ms!))).toBe(!judge.shown!.note);
        const it = silapPool(step).find(canDictate);
        if (it) {
          const d = silapQuestion(step, 'dictate', rng, it);
          expect(d.accept).toEqual([normal(it.ms)]);
          expect(buildMatches(d, tilesOf(it.ms)), it.ms).toBe(true);
          expect(d.tiles!.length, it.ms).toBeLessThanOrEqual(tilesOf(it.ms).length + 1);
        }
      }
  });
  it('a repeat run of a step shares no sentence with the run before it', () => {
    // Seeded, so the same rounds are drawn every time the test runs: a chance repeat can't fail it now and then.
    for (let seed = 1; seed <= 5; seed++) {
      forgetRecent();
      const rng = seeded(seed);
      for (const step of SILAP_STEPS) {
        const a = freshRound(`t:${step.pack}:${step.id}`, () => silapRound(step, rng), (q) => itemId(q.item));
        const b = freshRound(`t:${step.pack}:${step.id}`, () => silapRound(step, rng), (q) => itemId(q.item));
        const ids = new Set(a.map((q) => itemId(q.item)));
        expect(b.filter((q) => ids.has(itemId(q.item))).length, `${name(step)}, seed ${seed}`).toBe(0);
      }
    }
  });
});

describe('interface strings', () => {
  const E = en as Record<string, string>;
  const J = ja as Record<string, string>;
  const keys = new Set<string>(['mode.silap', 'silap.title', 'silap.lead', 'silap.drill_button', 'silap.none', 'silap.also', 'silap.more', 'silap.back', 'silap.q.read', 'silap.q.gap', 'silap.q.build', 'silap.q.fix', 'silap.q.say', 'silap.q.judge', 'silap.q.dictate', 'silap.yes', 'silap.no', 'silap.nosound']);
  for (const p of SILAP_PACKS) keys.add(`silap.pack.${p}`);
  for (const s of SILAP_STEPS) {
    keys.add(`silap.${s.pack}.${s.id}`);
    if (s.linkLabel) keys.add(s.linkLabel);
    for (let i = 1; i <= s.notes; i++) keys.add(`silap.${s.pack}.${s.id}.note.${i}`);
    for (const it of silapPool(s)) [...it.slips, ...it.gap.wrong].forEach((w) => keys.add(`silap.slip.${w.note}`));
  }
  it('every key the trainers use is in English and Japanese', () => {
    for (const k of keys) {
      expect(E[k], `en ${k}`).toBeTruthy();
      expect(J[k], `ja ${k}`).toBeTruthy();
    }
  });
  it('no unused silap key', () => {
    for (const k of Object.keys(E).filter((k) => k.startsWith('silap.'))) expect(keys.has(k), k).toBe(true);
  });
  it('every pack has steps, and the Japanese is marked as a draft', () => {
    for (const p of SILAP_PACKS) expect(packSteps(p).length).toBeGreaterThan(0);
    expect(SILAP_JA_REVIEW).toBe('pending');
  });
});
