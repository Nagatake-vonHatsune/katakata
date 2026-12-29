// Pelajaran (Sam, 22 Dec 2026): every chapter has a whole class lesson whose steps all exist and fit about two hours; the exit
// check is built from the chapter; the teacher's place in the lesson moves and parses safely.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildSlides, CHECK_FRAMES, CHECK_REPLIES, CHECK_WORDS } from '../../src/core/classroom';
import { content } from '../../src/core/content';
import { IMB_PARTS } from '../../src/core/imbuhan';
import { DRILLS, goStage, lessonPlan, parsePlace, placeFor, STAGES, STAGE_MINUTES, stepCount } from '../../src/core/lesson';
import { drillPack } from '../../src/core/latihan';
import { silapStep } from '../../src/core/silap';
import { setTeacher } from '../../src/core/teacher';
// These tests cover every chapter, whether or not one is ever closed to students again (course.ts, `openTo`).
void setTeacher({ on: true });


const ROOT = join(__dirname, '../..');
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8');

describe('lesson plans', () => {
  it('the planned minutes add up to a two-hour block', () => {
    expect(Object.values(STAGE_MINUTES).reduce((a, b) => a + b, 0)).toBe(120);
  });
  it('every chapter has a lesson with all nine parts, each with at least one step that has something to show', () => {
    expect(content.chapters.length).toBeGreaterThanOrEqual(19);
    for (const c of content.chapters) {
      const l = lessonPlan(c.chapter)!;
      expect(l, `chapter ${c.chapter}`).toBeTruthy();
      expect(l.stages.map((s) => s.id), `chapter ${c.chapter}`).toEqual(STAGES);
      expect(l.minutes).toBe(120);
      for (const s of l.stages) {
        expect(s.steps.length, `chapter ${c.chapter} ${s.id}`).toBeGreaterThan(0);
        for (const step of s.steps) expect(stepCount(step), `chapter ${c.chapter} ${s.id} ${JSON.stringify(step)}`).toBeGreaterThan(0);
      }
    }
    expect(lessonPlan(0)).toBeNull();
    expect(lessonPlan(content.chapters.length + 1)).toBeNull();
  });
  it('class steps build their slides, and a limit caps them', () => {
    for (const c of content.chapters)
      for (const s of lessonPlan(c.chapter)!.stages)
        for (const step of s.steps) {
          if (step.kind !== 'class') continue;
          const slides = buildSlides(step.src, step.activity);
          expect(slides.length, `chapter ${c.chapter} ${s.id} ${step.activity}`).toBeGreaterThan(0);
          if (step.limit) expect(stepCount(step)).toBeLessThanOrEqual(step.limit);
        }
  });
  it('the warm-up races the chapter before; the drill of a chapter with trainers uses them', () => {
    expect(lessonPlan(5)!.stages[0].steps[0]).toMatchObject({ kind: 'class', src: { kind: 'chapter', chapter: 4 }, activity: 'laju' });
    expect(lessonPlan(4)!.stages.find((s) => s.id === 'drill')!.steps.some((s) => s.kind === 'class' && s.src.kind === 'kala')).toBe(true);
    expect(lessonPlan(6)!.stages.find((s) => s.id === 'drill')!.steps.some((s) => s.kind === 'class' && s.src.kind === 'banding')).toBe(true);
    // Chapters 1, 13 and 17 (no trainer link in Guru) drill the Jangan Silap packs made for them.
    for (const [n, pack] of [[1, 'salam'], [13, 'modal'], [17, 'cakap']] as const) {
      const drill = lessonPlan(n)!.stages.find((s) => s.id === 'drill')!.steps;
      expect(drill.length, `chapter ${n}`).toBeGreaterThan(1);
      for (const step of drill) expect(step, `chapter ${n}`).toMatchObject({ kind: 'route', route: expect.stringMatching(new RegExp(`^silap/ms/${pack}/`)) });
    }
  });
  it('chapter 19, the first in the format of the other courses, takes its page and its drill steps', () => {
    const at = (id: string) => lessonPlan(19)!.stages.find((s) => s.id === id)!.steps.flatMap((s) => (s.kind === 'route' ? [s.route] : []));
    expect(at('grammar')).toEqual(['guru/19/grammar', 'latihan/c19/a']);
    expect(at('drill')).toEqual(['latihan/c19/a', 'latihan/c19/b', 'latihan/c19/c']);
    expect(at('stretch')).toEqual(['latihan/c19/d']);
  });
  it('every practice-screen step names a screen that exists: Bacaan, Guru, a Jangan Silap step, an Imbuhan part', () => {
    const main = read('src/main.ts');
    for (const c of content.chapters)
      for (const s of lessonPlan(c.chapter)!.stages)
        for (const step of s.steps) {
          if (step.kind !== 'route') continue;
          const [route, a, b, d] = step.route.split('/');
          expect(main, step.route).toContain(`case '${route}':`);
          if (route === 'bacaan') expect(read(`content/bacaan/c${String(a).padStart(2, '0')}.json`)).toBeTruthy();
          if (route === 'guru') expect(read(`content/${Number(a) > 18 ? 'ms/guru' : 'guru/ms'}/c${String(a).padStart(2, '0')}.json`)).toBeTruthy();
          if (route === 'latihan') expect(drillPack(a, 'ms')!.steps.some((x) => x.id === b), step.route).toBe(true);
          if (route === 'silap') {
            const st = silapStep(b, d);
            expect(st, step.route).toBeTruthy();
            expect(st!.chapter, `${step.route} opens no later than chapter ${c.chapter}`).toBeLessThanOrEqual(c.chapter);
          }
          if (route === 'lanjut') {
            expect(a).toBe('imbuhan');
            expect(IMB_PARTS as string[]).toContain(b);
          }
        }
  });
  it('the drills follow the drill links in each chapter’s Guru file', () => {
    for (const [n, steps] of Object.entries(DRILLS)) {
      if (Number(n) === 18) continue; // the review chapter takes Level 2 rounds of the stage, which its Guru file reaches through Stage 2
      const guru = read(`content/guru/ms/c${n.padStart(2, '0')}.json`);
      for (const step of steps) {
        if (step.kind !== 'class' || step.src.kind === 'nombor' || step.src.kind === 'chapter') continue;
        const src = step.src as { kind: string; part: string; level?: 2 };
        // A trainer the lesson uses should be one the chapter's Guru file links (or one Level 2 part beside the linked ones).
        const linked = guru.includes(`#/${src.kind}/ms/${src.part}${src.level ? '/2' : ''}`) || guru.includes(`#/${src.kind}/ms/`);
        expect(linked, `chapter ${n}: ${src.kind}/${src.part}`).toBe(true);
      }
    }
  });
});

describe('exit check', () => {
  it('is words, then frames, then reply steps of the chapter, at most 8 slides', () => {
    for (const c of content.chapters) {
      const slides = buildSlides({ kind: 'chapter', chapter: c.chapter }, 'check');
      expect(slides.length, `chapter ${c.chapter}`).toBeGreaterThan(0);
      expect(slides.length).toBeLessThanOrEqual(CHECK_WORDS + CHECK_FRAMES + CHECK_REPLIES);
      const kinds = slides.map((s) => s.kind);
      const order = { laju: 0, frame: 1, reply: 2 } as Record<string, number>;
      for (let i = 1; i < kinds.length; i++) expect(order[kinds[i]]).toBeGreaterThanOrEqual(order[kinds[i - 1]]);
      for (const s of slides) {
        if (s.kind === 'frame') expect(c.frames.some((f) => f.id === s.frameId)).toBe(true);
        if (s.kind === 'reply') expect(c.scenario.lines.some((l) => l.id === s.lineId)).toBe(true);
      }
    }
  });
  it('a chapter with Sedia Kelas words asks those first', () => {
    const c = content.chapters.find((x) => x.chapter === 4)!;
    const words = buildSlides({ kind: 'chapter', chapter: 4 }, 'check').filter((s) => s.kind === 'laju') as Array<{ cardId: string }>;
    for (const w of words) expect(c.sedia_kelas.cards).toContain(w.cardId);
  });
});

describe('the teacher’s place in a lesson', () => {
  it('moving on marks the part done and restarts the clock; it stays within the lesson', () => {
    let p = placeFor(4, 1000);
    p = goStage(p, 1, 9, 2000);
    expect(p).toEqual({ chapter: 4, stage: 1, done: [0], since: 2000 });
    p = goStage(p, 99, 9, 3000);
    expect(p.stage).toBe(8);
    expect(p.done).toEqual([0, 1]);
    expect(goStage(p, 8, 9, 4000)).toBe(p);
    expect(goStage(p, -5, 9, 5000).stage).toBe(0);
  });
  it('a stored place that is malformed is ignored', () => {
    expect(parsePlace(null)).toBeNull();
    expect(parsePlace('nonsense')).toBeNull();
    expect(parsePlace('{"chapter":"4","stage":0,"done":[],"since":1}')).toBeNull();
    expect(parsePlace('{"chapter":4,"stage":0,"done":["x"],"since":1}')).toBeNull();
    expect(parsePlace(JSON.stringify(placeFor(3, 7)))).toEqual({ chapter: 3, stage: 0, done: [], since: 7 });
  });
  it('the lesson screen keeps its place in sessionStorage only, never in learner data', () => {
    const src = read('src/views/lesson.ts');
    expect(src).toContain('sessionStorage');
    expect(src).not.toMatch(/\bupdate\(|saveNow|core\/state/);
    expect(read('src/core/lesson.ts')).not.toMatch(/core\/state|sessionStorage|localStorage/);
  });
});
