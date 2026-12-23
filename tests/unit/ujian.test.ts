import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { conceptDrill, drillPacks, drillSteps } from '../../src/core/latihan';
import { conceptCourse, conceptOf, noteMiss, noteRight } from '../../src/core/review';
import { silapPool, fillGap } from '../../src/core/silap';
import type { AppState } from '../../src/core/types';
import { buildUjian, byConcept, courseSources, toUjian, ujianScore, ujianSources, UJIAN_SIZES, type UjianLevels } from '../../src/core/ujian';

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const L1: UjianLevels = { sifat: 5, kala2: null, banding2: null, sambung2: null, sifat2: null };
const ALL: UjianLevels = { sifat: 6, kala2: 11, banding2: 16, sambung2: 14, sifat2: 15 };

describe('Ujian: questions in test form', () => {
  it('turns read and reply questions into text questions and leaves picture, tile and chart questions out', () => {
    const r = seeded(1);
    expect(toUjian({ dir: 'pick', shown: { kind: 'ms', text: 'A' }, options: [{ kind: 'line' }], answer: 0, reading: { text: 'A' } }, 'x:ms:p:A', 'kala', r)).toBeNull();
    expect(toUjian({ dir: 'build', shown: { kind: 'line' }, options: [], answer: -1, reading: { text: 'A' } }, 'x:ms:p:A', 'kala', r)).toBeNull();
    const q = toUjian(
      { dir: 'read', shown: { kind: 'line' }, options: [{ kind: 'ms', text: 'Dia belum makan.' }, { kind: 'ms', text: 'Dia sudah makan.' }, { kind: 'ms', text: 'Dia sedang makan.' }], answer: 1, reading: { text: 'Dia sudah makan.' }, meaning: { en: 'She has eaten.', ja: '食べました。' } },
      'kala:ms:sudah:Dia sudah makan.',
      'kala',
      r,
    )!;
    expect(q.kind).toBe('meaning');
    expect(q.concept).toBe('kala:ms:sudah');
    expect(q.options[q.answer]).toBe('Dia sudah makan.');
    expect(q.prompt.en).toBe('She has eaten.');
  });

  it('every concept at every level gives questions in test form, each with its right answer among the options', () => {
    const thin: string[] = [];
    const lines: string[] = [];
    for (const lv of [L1, ALL]) {
      for (const s of ujianSources(lv)) {
        const seen = new Set<string>();
        for (let i = 0; i < 40; i++)
          for (const q of s.make(seeded(100 + i))) {
            seen.add(q.item);
            expect(q.options[q.answer], q.item).toBe(q.right);
            expect(new Set(q.options).size).toBe(q.options.length);
            expect(q.options.length).toBeGreaterThanOrEqual(2);
            expect(q.concept).toBe(s.concept);
          }
        lines.push(`${s.concept}\t${seen.size}`);
        if (seen.size < 3) thin.push(`${s.concept}: ${seen.size}`);
      }
    }
    if (process.env.UJIAN_PROBE) writeFileSync('/tmp/ujian-probe.txt', lines.join('\n'));
    // A concept that gives no text question (all its questions need a picture or tiles) is simply not in the test.
    expect(thin.filter((x) => !x.endsWith(': 0'))).toEqual([]);
  });
});

describe('Ujian: building a test', () => {
  it('a test of 20 has 20 different questions, spread over as many concepts as it can', () => {
    for (let seed = 1; seed < 20; seed++) {
      const qs = buildUjian(ujianSources(L1), UJIAN_SIZES[20].questions, seeded(seed));
      expect(qs.length).toBe(20);
      expect(new Set(qs.map((q) => q.item)).size).toBe(20);
      const per = new Map<string, number>();
      for (const q of qs) per.set(q.concept, (per.get(q.concept) ?? 0) + 1);
      expect(Math.max(...per.values()) - Math.min(...per.values())).toBeLessThanOrEqual(1);
    }
  });

  it('a test of 40 at the top levels uses Level 2 concepts too', () => {
    const qs = buildUjian(ujianSources(ALL), 40, seeded(7));
    expect(qs.length).toBe(40);
    expect(qs.some((q) => q.concept.includes(':ms2:'))).toBe(true);
  });

  it('concepts waiting in review come first, and missed or recent items are left out where the concept has others', () => {
    const src = ujianSources(L1);
    const due = new Set(['banding:ms:lebih', 'kala:ms:akan']);
    const qs = buildUjian(src, 3, seeded(3), { due });
    expect(qs.filter((q) => due.has(q.concept)).length).toBe(2);
    const first = buildUjian(src, 20, seeded(4));
    const recent = new Set(first.map((q) => q.item));
    const again = buildUjian(src, 20, seeded(5), { recent, missed: recent });
    expect(again.filter((q) => recent.has(q.item)).length).toBeLessThanOrEqual(2);
  });

  it('scores by concept, weakest first; an unanswered question is not right', () => {
    const qs = buildUjian(ujianSources(L1), 6, seeded(9));
    const answers = qs.map((q, i) => (i < 3 ? q.answer : i === 3 ? null : (q.answer + 1) % q.options.length));
    expect(ujianScore(qs, answers)).toBe(3);
    const rows = byConcept(qs, answers);
    expect(rows.reduce((n, r) => n + r.total, 0)).toBe(6);
    for (let i = 1; i < rows.length; i++) expect(rows[i - 1].right / rows[i - 1].total).toBeLessThanOrEqual(rows[i].right / rows[i].total);
  });
});

import { NUMBER_LEVELS, PARTS as NOMBOR_PARTS, round as nomborRound } from '../../src/core/nombor';

describe('Nombor & Masa rounds at every level', () => {
  it('always find three wrong options (a decimal such as 14.14 turned round is itself; 22 Dec 2026 fix)', () => {
    for (const lv of NUMBER_LEVELS)
      for (const p of NOMBOR_PARTS) for (let i = 0; i < 300; i++) expect(() => nomborRound(p, seeded(5000 + i), lv.id)).not.toThrow();
    // The value that used to fail: whole part = digits after the point.
    expect(() => nomborRound('pecahan', seeded(1), 'n19')).not.toThrow();
  });
});

describe('Ujian for the English course: its drills in test form', () => {
  it('has a source for every drill step up to the chapter, and every question has one right answer', () => {
    expect(courseSources('en', 99)).toHaveLength(drillPacks('en').flatMap(drillSteps).length);
    expect(courseSources('en', 1).map((s) => s.concept)).toEqual(['latihan:en:c01a', 'latihan:en:c01b', 'latihan:en:c01c']);
    expect(courseSources('en', 0)).toEqual([]);
    for (const s of courseSources('en', 99)) {
      const kinds = new Set<string>();
      const seen = new Set<string>();
      const pool = silapPool(drillPacks('en').flatMap(drillSteps).find((x) => conceptDrill(s.concept)!.step.id === x.id && x.pack.endsWith(conceptDrill(s.concept)!.pack.id))!);
      for (let i = 0; i < 20; i++)
        for (const q of s.make(seeded(200 + i))) {
          kinds.add(q.kind);
          seen.add(q.item);
          expect(q.concept).toBe(s.concept);
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.options.length).toBeGreaterThanOrEqual(2);
          expect((q.whole ?? q.options)[q.answer], q.item).toBe(q.right);
          // No wrong option is itself a right sentence of the item.
          const it = pool.find((x) => q.item.endsWith(x.ask ? `${x.ask} ${x.ms}` : x.ms))!;
          const right = new Set([it.ms, ...(it.alts ?? [])]);
          (q.whole ?? q.options).forEach((o, k) => expect(right.has(o), `${q.item}: ${o}`).toBe(k === q.answer));
          for (const m of [q.prompt.en, q.prompt.ja, q.prompt.my]) expect(m).toBeTruthy();
          // The cue never gives the sentence away.
          expect(q.prompt.en).not.toBe(q.right);
        }
      expect([...kinds].sort(), s.concept).toEqual(['gap', 'meaning']);
      expect(seen.size, s.concept).toBeGreaterThanOrEqual(8);
    }
  });

  it('builds a full test of 20 and 40, and one of 20 from chapter 1 alone, with no question twice', () => {
    for (const [ch, size] of [[99, 20], [99, 40], [1, 20]] as const) {
      const qs = buildUjian(courseSources('en', ch), size, seeded(ch + size));
      expect(qs).toHaveLength(size);
      expect(new Set(qs.map((q) => q.item)).size).toBe(size);
    }
  });

  it('a miss is noted as an idea of the English course, cleared by other sentences', () => {
    const s = {} as AppState;
    const step = drillSteps(drillPacks('en')[2])[0];
    const id = (k: number) => `latihan:en:c03a:${silapPool(step)[k].ms}`;
    noteMiss(s, id(0), 'latihan');
    expect(Object.keys(s.review!)).toEqual(['latihan:en:c03a']);
    expect(conceptOf(id(0))).toBe('latihan:en:c03a');
    expect(conceptCourse('latihan:en:c03a')).toBe('en');
    expect(conceptCourse('kala:en:past')).toBe('ms');
    expect(conceptDrill('latihan:en:c03a')!.pack.chapter).toBe(3);
    expect(conceptDrill('latihan:en:c03z')).toBeNull();
    expect(conceptDrill('kala:ms:sudah')).toBeNull();
    noteRight(s, id(0));
    expect(s.review!['latihan:en:c03a'].need).toBe(2);
    noteRight(s, id(1));
    noteRight(s, id(2));
    expect(s.review!['latihan:en:c03a'].step).toBe(1);
    expect(fillGap(silapPool(step)[0], silapPool(step)[0].gap.answer)).toBe(silapPool(step)[0].ms);
  });
});
