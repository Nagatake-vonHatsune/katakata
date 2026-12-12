// Fresh rounds (src/core/fresh.ts): a drill's next run repeats as little as it can of its last two runs.
import { beforeEach, describe, expect, it } from 'vitest';
import { FRESH_KEEP, forgetRecent, freshPick, freshRound, recentRuns } from '../../src/core/fresh';
import { round as kalaRound } from '../../src/core/kala';
import { round as sambungRound } from '../../src/core/sambung';
import { abcRound } from '../../src/core/sifat-abc';

function seeded(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Share of a run's items that the run before it showed, over many back-to-back runs. */
function repeatShare<Q>(runs: Q[][], id: (q: Q) => string): number {
  let rep = 0;
  let all = 0;
  for (let i = 1; i < runs.length; i++) {
    const prev = new Set(runs[i - 1].map(id));
    for (const q of runs[i]) (rep += prev.has(id(q)) ? 1 : 0), all++;
  }
  return rep / all;
}

describe('freshRound', () => {
  beforeEach(forgetRecent);

  it('remembers the last two runs of each drill, apart', () => {
    for (let i = 0; i < 4; i++) freshRound('a', () => [String(i)], (x) => x);
    freshRound('b', () => ['z'], (x) => x);
    expect(recentRuns('a')).toEqual([['3'], ['2']]);
    expect(recentRuns('a').length).toBe(FRESH_KEEP);
    expect(recentRuns('b')).toEqual([['z']]);
  });

  it('takes a round with no repeat when there is one', () => {
    let n = 0;
    const make = () => [['x', 'y'], ['x', 'z'], ['p', 'q']][n++ % 3];
    freshRound('c', () => ['x', 'y'], (x) => x);
    n = 0;
    expect(freshRound('c', make, (x) => x)).toEqual(['p', 'q']);
  });

  it('cuts back-to-back repeats in the concept trainers', () => {
    type Item = { reading: { text: string } };
    const drills: Array<[string, (r: () => number) => Item[]]> = [
      ['kala sudah', (r) => kalaRound('sudah', r)],
      ['sambung kalau', (r) => sambungRound('kalau', r)],
      ['abc a', (r) => abcRound('a', r)],
    ];
    for (const [name, make] of drills) {
      const r1 = seeded(7);
      const plain = Array.from({ length: 60 }, () => make(r1));
      const r2 = seeded(7);
      const fresh = Array.from({ length: 60 }, () => freshRound(name, () => make(r2), (q) => q.reading.text));
      const id = (q: Item) => q.reading.text;
      expect(repeatShare(fresh, id), name).toBeLessThan(repeatShare(plain, id) * 0.6);
    }
  }, 60000);
});

describe('freshPick', () => {
  beforeEach(forgetRecent);

  it('picks count distinct indexes and leaves out the last runs where it can', () => {
    const a = freshPick('q', 8, 4, seeded(1));
    const b = freshPick('q', 8, 4, seeded(2));
    expect(new Set(a).size).toBe(4);
    expect(b.filter((i) => a.includes(i))).toEqual([]);
    const c = freshPick('q', 8, 4, seeded(3));
    expect(c.every((i) => i >= 0 && i < 8)).toBe(true);
  });

  it('never asks for more than there is', () => {
    expect(freshPick('r', 3, 5, seeded(1)).sort()).toEqual([0, 1, 2]);
  });
});
