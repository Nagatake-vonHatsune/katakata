// Bacaan (src/core/bacaan.ts, content/bacaan/cNN.json): the passages' shape, the guard (every Malay string a passage can
// show or speak runs the stage checker at its own chapter, malaysian-form included, and must come out clean, with no ledger
// gap), Sam's word rules, and the dynamic build (references filled, the right answer among the options, repeat visits differ).
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import Ajv from 'ajv';
import { STAGE3_FROM } from '../../tools/affix-guard.mjs';
import { Checker } from '../../tools/stage-rules.mjs';
import schema from '../../content/schema/bacaan.schema.json';
import { allMalay, askCount, build, PASSAGES, passageFor, refs, SECOND_PASSAGES, seeded, shapeProblems, type BPassage } from '../../src/core/bacaan';
import { content } from '../../src/core/content';
import { forgetRecent, freshPick } from '../../src/core/fresh';
import { setTeacher } from '../../src/core/teacher';
// These tests cover every chapter, whether or not one is ever closed to students again (course.ts, `openTo`).
void setTeacher({ on: true });


/** Words Sam has dropped or ruled out (11 Dec 2026): «set», «lupakan», «fon»; no Arabic greeting in class material. */
const BANNED = [/\bset\b/i, /\blupakan\b/i, /\bfon\b/i, /assalamualaikum/i];

function findings(p: BPassage): string[] {
  const r = new Checker().inspect(allMalay(p).map((text, i) => ({ unit: `bacaan-c${p.chapter}`, chapter: p.chapter, source: `bacaan|${i}`, text, kind: 'model', ...(p.chapter >= STAGE3_FROM ? { extension: true } : {}) })));
  return [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[]; evidence: Array<{ text: string }> }>).map(
      (v) => `${v.check}: ${v.term} (${v.reasons.join(' ')}) in «${v.evidence[0]?.text}»`,
    ),
    ...Object.values(r.ledger_gaps as Record<string, { term: string; evidence: Array<{ text: string }> }>).map((v) => `ledger gap: ${v.term} in «${v.evidence[0]?.text}»`),
  ];
}

/** Both texts of every chapter. */
const ALL = [...PASSAGES, ...SECOND_PASSAGES];

describe('bacaan passages', () => {
  it('has one passage for every Kelas chapter, in order', () => {
    expect(PASSAGES.map((p) => p.chapter)).toEqual(content.chapters.map((c) => c.chapter));
  });

  it('has a second text for every chapter, of its own, with questions that go past the facts', () => {
    expect(SECOND_PASSAGES.map((p) => p.chapter)).toEqual(content.chapters.map((c) => c.chapter));
    for (const p of SECOND_PASSAGES) {
      expect(passageFor(p.chapter, 'ms', 2)).toBe(p);
      expect(passageFor(p.chapter, 'ms')?.title.ms).not.toBe(p.title.ms);
      expect(p.questions.filter((q) => q.kind === 'choice').length, `c${p.chapter}b`).toBeGreaterThanOrEqual(2);
      expect(p.questions.length, `c${p.chapter}b`).toBeGreaterThanOrEqual(7);
    }
  });

  it('every file matches the schema', () => {
    const validate = new Ajv({ allErrors: true }).compile(schema);
    for (const p of ALL) expect(validate(p) ? [] : validate.errors, `c${p.chapter}`).toEqual([]);
  });

  it('every passage is well formed', () => {
    expect(ALL.flatMap(shapeProblems)).toEqual([]);
  });

  for (const p of ALL)
    it(`chapter ${p.chapter}${p.part === 2 ? ' (second text)' : ''}: every Malay string passes the stage checker at chapter ${p.chapter}`, () => {
      expect(findings(p)).toEqual([]);
    });

  it('uses none of the dropped words', () => {
    for (const p of ALL) for (const s of allMalay(p)) for (const re of BANNED) expect(re.test(s), `c${p.chapter}: «${s}»`).toBe(false);
  });

  it('has at least three questions and a text of at least three lines', () => {
    for (const p of ALL) {
      expect(p.lines.length, `c${p.chapter}`).toBeGreaterThanOrEqual(3);
      expect(p.questions.length, `c${p.chapter}`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('bacaan build', () => {
  it('fills every reference, in every language', () => {
    for (const p of ALL)
      for (let seed = 1; seed <= 20; seed++) {
        const v = build(p, seeded(seed));
        for (const l of [...v.lines, ...v.questions.map((q) => q.q), ...v.questions.flatMap((q) => q.options)])
          for (const lang of ['ms', 'en', 'ja'] as const) expect(refs(l[lang]), `c${p.chapter} ${l[lang]}`).toEqual([]);
        for (const l of v.lines) if (l.who) expect(refs(l.who)).toEqual([]);
      }
  });

  it('a pick question shows the value the text drew, once, among its options', () => {
    for (const p of ALL)
      for (let seed = 1; seed <= 20; seed++) {
        const v = build(p, seeded(seed));
        const text = v.lines.map((l) => `${l.who ?? ''} ${l.ms}`).join(' ');
        v.questions.forEach((q) => {
          if (q.kind === 'truefalse') return expect([0, 1]).toContain(q.answer);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          // A deeper question's options may stand in the interface languages alone (an empty `ms`).
          expect(new Set(q.options.map((o) => o.ms || o.en)).size, `c${p.chapter} ${q.q.en}`).toBe(q.options.length);
          // The text gives a value a capital where it opens a sentence.
          if (q.kind === 'pick') expect(text.toLowerCase(), `c${p.chapter}`).toContain(q.options[q.answer].ms.toLowerCase());
        });
      }
  });

  it('a false statement differs from the text, a true one does not', () => {
    for (const p of ALL) {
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
    for (const p of ALL) {
      const texts = new Set(Array.from({ length: 8 }, (_, i) => build(p, seeded(i + 1)).lines.map((l) => l.ms).join(' ')));
      expect(texts.size, `c${p.chapter}`).toBeGreaterThan(1);
      expect(build(p, seeded(5))).toEqual(build(p, seeded(5)));
    }
  });

  it('asks askCount questions, each once, in an order that changes between visits', () => {
    for (const p of ALL) {
      const orders = new Set<string>();
      for (let seed = 1; seed <= 30; seed++) {
        const v = build(p, seeded(seed));
        expect(v.questions.length, `c${p.chapter}`).toBe(askCount(p));
        expect(new Set(v.asked).size, `c${p.chapter}`).toBe(v.asked.length);
        orders.add(v.asked.join(','));
      }
      expect(orders.size, `c${p.chapter}`).toBeGreaterThan(1);
    }
  });

  it('a visit asks the questions it is given, in that order', () => {
    const p = PASSAGES[3];
    const v = build(p, seeded(3), [2, 0]);
    expect(v.asked).toEqual([2, 0]);
    expect(v.questions.map((q) => q.kind)).toEqual([p.questions[2].kind, p.questions[0].kind]);
  });

  it('with a bank longer than ask, back-to-back visits ask different questions where they can', () => {
    forgetRecent();
    for (const p of ALL.filter((x) => askCount(x) < x.questions.length)) {
      const first = freshPick(`t:${p.chapter}:${p.part ?? 1}`, p.questions.length, askCount(p));
      const second = freshPick(`t:${p.chapter}:${p.part ?? 1}`, p.questions.length, askCount(p));
      const left = p.questions.length - askCount(p);
      expect(second.filter((i) => first.includes(i)).length, `c${p.chapter}`).toBe(Math.max(0, askCount(p) - left));
    }
  });
});
