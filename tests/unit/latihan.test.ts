// A course's own drills (src/core/latihan.ts): one pack per English chapter, run by the Jangan Silap engine. The words, the slips and
// the format are held by tools/course-check.mjs (tests/unit/course-check.test.ts); here: the questions and rounds they make.
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { contentFor } from '../../src/core/content';
import { readRoute, routeIn } from '../../src/core/course';
import { drillPack, drillPacks, drillSource, drillSteps } from '../../src/core/latihan';
import { SILAP_STEPS, buildMatches, itemId, normal, silapPool, silapQuestion, silapRound } from '../../src/core/silap';
import { setTeacher } from '../../src/core/teacher';
// These tests cover every chapter, whether or not one is ever closed to students again (course.ts, `openTo`).
void setTeacher({ on: true });


const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const packs = drillPacks('en');
const steps = packs.flatMap(drillSteps);

describe('the English drills', () => {
  it('has a pack for every chapter, and Malay only from chapter 19 (chapters 1 to 18 have the trainers)', () => {
    expect(packs.map((p) => p.chapter)).toEqual(contentFor('en').chapters.map((c) => c.chapter));
    expect(drillPacks('ms').map((p) => p.chapter)).toEqual(contentFor('ms').chapters.map((c) => c.chapter).filter((n) => n > 18));
    expect(drillPack(3, 'en')).toBe(drillPack('c03', 'en'));
    for (const s of steps) expect(drillSource(s).step.text).toBe(s.ms);
    // The two engines' pools are kept by pack name: no English pack is named like a Malay one.
    const malay = new Set(SILAP_STEPS.map((s) => s.pack));
    for (const s of steps) expect(malay.has(s.pack)).toBe(false);
  });

  it('every step gives six or more different questions of each kind in its round', () => {
    for (const s of steps)
      for (const dir of new Set(s.round)) {
        const r = rng(7);
        const ids = new Set(Array.from({ length: 200 }, () => itemId(silapQuestion(s, dir, r).item)));
        expect(ids.size, `${s.pack} ${s.id} ${dir}`).toBeGreaterThanOrEqual(6);
      }
  });

  it('every question of every item has one right answer, in all three support languages', () => {
    for (const s of steps)
      for (const it of silapPool(s))
        for (const dir of ['read', 'hear', 'gap', 'fix'] as const) {
          if ((dir === 'read' || dir === 'hear') && !s.round.includes(dir)) continue;
          for (let k = 1; k <= 4; k++) {
            const q = silapQuestion(s, dir, rng(k), it);
            const at = `${s.pack} ${s.id} ${dir} «${it.ms}»`;
            expect(q.options.length, at).toBe(3);
            expect(q.answer, at).toBeGreaterThanOrEqual(0);
            for (const l of ['en', 'ja', 'my'] as const) if (q.options[0].meaning) expect(new Set(q.options.map((o) => o.meaning![l])).size, `${at} ${l}`).toBe(3);
            if (dir === 'gap') expect(new Set(q.options.map((o) => o.w)).size, at).toBe(3);
          }
        }
  });

  it('the tiles build the sentence, with one tile too many', () => {
    for (const s of steps)
      for (const it of silapPool(s)) {
        const q = silapQuestion(s, 'build', rng(3), it);
        expect(buildMatches(q, normal(it.ms).split(' ')), it.ms).toBe(true);
        expect(q.tiles!.length, it.ms).toBe(normal(it.ms).split(' ').length + 1);
        // «I» and names keep their capital on a tile.
        for (const w of q.tiles!) expect(w, it.ms).not.toMatch(/^(?:i|i'm|i'd|mr|ms|mrs)$/);
      }
  });

  it('a round has no sentence twice, and a repeat round is another one', () => {
    for (const s of steps) {
      const a = silapRound(s, rng(11)).map((q) => itemId(q.item));
      expect(new Set(a).size).toBe(a.length);
      expect(a.length).toBe(s.round.length);
      expect(silapRound(s, rng(12)).map((q) => itemId(q.item))).not.toEqual(a);
    }
  });

  it('opens inside the English course only', () => {
    expect(routeIn('en', 'latihan/c03/a')).toBe('en/latihan/c03/a');
    expect(readRoute('en/latihan/c03/a', 'ms')).toEqual({ course: 'en', route: 'latihan/c03/a', keep: false });
  });
});
