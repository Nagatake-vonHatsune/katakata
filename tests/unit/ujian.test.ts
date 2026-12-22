import { describe, expect, it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { buildUjian, byConcept, toUjian, ujianScore, ujianSources, UJIAN_SIZES, type UjianLevels } from '../../src/core/ujian';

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
