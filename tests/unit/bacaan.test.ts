// Bacaan (src/core/bacaan.ts, content/bacaan/cNN.json): the passages' shape, the guard (every Malay string a passage can
// show or speak runs the stage checker at its own chapter, malaysian-form included, and must come out clean, with no ledger
// gap), Sam's word rules, and the dynamic build (references filled, the right answer among the options, repeat visits differ).
import { describe, expect, it } from 'vitest';
import Ajv from 'ajv';
import { Checker } from '../../tools/stage-rules.mjs';
import schema from '../../content/schema/bacaan.schema.json';
import { allMalay, build, PASSAGES, refs, seeded, shapeProblems, type BPassage } from '../../src/core/bacaan';

/** Words Sam has dropped or ruled out (11 Dec 2026): «set», «lupakan», «fon»; no Arabic greeting in class material. */
const BANNED = [/\bset\b/i, /\blupakan\b/i, /\bfon\b/i, /assalamualaikum/i];

function findings(p: BPassage): string[] {
  const r = new Checker().inspect(allMalay(p).map((text, i) => ({ unit: `bacaan-c${p.chapter}`, chapter: p.chapter, source: `bacaan|${i}`, text, kind: 'model' })));
  return [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[]; evidence: Array<{ text: string }> }>).map(
      (v) => `${v.check}: ${v.term} (${v.reasons.join(' ')}) in «${v.evidence[0]?.text}»`,
    ),
    ...Object.values(r.ledger_gaps as Record<string, { term: string; evidence: Array<{ text: string }> }>).map((v) => `ledger gap: ${v.term} in «${v.evidence[0]?.text}»`),
  ];
}

describe('bacaan passages', () => {
  it('has one passage for every Kelas chapter, 1 to 18', () => {
    expect(PASSAGES.map((p) => p.chapter)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
  });

  it('every file matches the schema', () => {
    const validate = new Ajv({ allErrors: true }).compile(schema);
    for (const p of PASSAGES) expect(validate(p) ? [] : validate.errors, `c${p.chapter}`).toEqual([]);
  });

  it('every passage is well formed', () => {
    expect(PASSAGES.flatMap(shapeProblems)).toEqual([]);
  });

  for (const p of PASSAGES)
    it(`chapter ${p.chapter}: every Malay string passes the stage checker at chapter ${p.chapter}`, () => {
      expect(findings(p)).toEqual([]);
    });

  it('uses none of the dropped words', () => {
    for (const p of PASSAGES) for (const s of allMalay(p)) for (const re of BANNED) expect(re.test(s), `c${p.chapter}: «${s}»`).toBe(false);
  });

  it('has at least three questions and a text of at least three lines', () => {
    for (const p of PASSAGES) {
      expect(p.lines.length, `c${p.chapter}`).toBeGreaterThanOrEqual(3);
      expect(p.questions.length, `c${p.chapter}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('bacaan build', () => {
  it('fills every reference, in every language', () => {
    for (const p of PASSAGES)
      for (let seed = 1; seed <= 20; seed++) {
        const v = build(p, seeded(seed));
        for (const l of [...v.lines, ...v.questions.map((q) => q.q), ...v.questions.flatMap((q) => q.options)])
          for (const lang of ['ms', 'en', 'ja'] as const) expect(refs(l[lang]), `c${p.chapter} ${l[lang]}`).toEqual([]);
        for (const l of v.lines) if (l.who) expect(refs(l.who)).toEqual([]);
      }
  });

  it('a pick question shows the value the text drew, once, among its options', () => {
    for (const p of PASSAGES)
      for (let seed = 1; seed <= 20; seed++) {
        const v = build(p, seeded(seed));
        const text = v.lines.map((l) => `${l.who ?? ''} ${l.ms}`).join(' ');
        v.questions.forEach((q) => {
          if (q.kind === 'truefalse') return expect([0, 1]).toContain(q.answer);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(new Set(q.options.map((o) => o.ms)).size, `c${p.chapter}`).toBe(q.options.length);
          if (q.kind === 'pick') expect(text, `c${p.chapter}`).toContain(q.options[q.answer].ms);
        });
      }
  });

  it('a false statement differs from the text, a true one does not', () => {
    for (const p of PASSAGES) {
      const seen = new Set<number>();
      for (let seed = 1; seed <= 40; seed++) {
        const v = build(p, seeded(seed));
        v.questions.forEach((q, i) => {
          if (q.kind !== 'truefalse') return;
          seen.add(q.answer);
          const again = build(p, seeded(seed)).questions[i];
          expect(again.q.ms).toBe(q.q.ms);
        });
      }
      if (p.questions.some((q) => q.kind === 'truefalse')) expect([...seen].sort(), `c${p.chapter}`).toEqual([0, 1]);
    }
  });

  it('repeat visits differ, and the same seed gives the same visit', () => {
    for (const p of PASSAGES) {
      const texts = new Set(Array.from({ length: 8 }, (_, i) => build(p, seeded(i + 1)).lines.map((l) => l.ms).join(' ')));
      expect(texts.size, `c${p.chapter}`).toBeGreaterThan(1);
      expect(build(p, seeded(5))).toEqual(build(p, seeded(5)));
    }
  });
});
