// The quick class (Sam, 29 Dec 2026): any length, pace and wish gives a class whose minutes add up, whose steps all exist and which always has
// people speaking, in every course; the next class is another one; a part can be drawn again; the learner's weak words come up more.
import 'fake-indexeddb/auto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { buildSlides } from '../../src/core/classroom';
import { storyFor } from '../../src/core/cerita';
import { content, setCourse } from '../../src/core/content';
import { COURSES, routeIn } from '../../src/core/course';
import {
  chaptersOf, conceptOfStep, CORE_KINDS, drillsOf, inOrder, itemsOf, KILAT_FOCUS, KILAT_MINUTES, KILAT_PACES, KILAT_SPANS, MIX, PART_ICON, parsePlan, planKilat, remember, shapeOf, shareMinutes, swapPart,
  TALK_FROM, TALK_IDS, type KilatHistory, type KilatOptions, type KilatPlan, type KilatStep,
} from '../../src/core/kilat';
import { freshKilat, goPart, parseKilat } from '../../src/core/kilat-store';
import { stepCount } from '../../src/core/lesson';
import { isConceptItem } from '../../src/core/review';
import { silapStep } from '../../src/core/silap';
import { conceptDrill } from '../../src/core/latihan';
import { state } from '../../src/core/state';
import type { AppState } from '../../src/core/types';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import ms from '../../i18n/ms.json';

beforeAll(() => vi.stubGlobal('speechSynthesis', {}));
afterAll(() => {
  setCourse('ms');
  vi.unstubAllGlobals();
});

const options = (o: Partial<KilatOptions> = {}): KilatOptions => ({ minutes: 60, pace: 'steady', focus: 'balanced', upto: 12, span: 'last9', ...o });
const plan = (o: Partial<KilatOptions> = {}, history: KilatHistory = [], s: AppState = state): KilatPlan => planKilat(options(o), history, s)!;

function stepExists(step: KilatStep, where: string): void {
  if (step.kind === 'talk') {
    expect(step.cards.length, where).toBeGreaterThan(0);
    for (const c of step.cards) {
      if (c.frame) expect(content.frames.has(c.frame), where).toBe(true);
      for (const w of c.words ?? []) expect(content.cards.has(w), where).toBe(true);
      if (c.chapter) expect(content.chapters.some((x) => x.chapter === c.chapter), where).toBe(true);
      if (c.story) expect(storyFor(c.story), where).toBeTruthy();
    }
    return;
  }
  expect(stepCount(step), `${where} ${JSON.stringify(step)}`).toBeGreaterThan(0);
  if (step.kind === 'class') {
    const slides = buildSlides(step.src, step.activity);
    expect(slides.length, where).toBeGreaterThan(0);
    for (const s of slides) if (s.kind === 'laju') expect(s.options, where).toContain(s.cardId);
  } else {
    const [head, a, b, c] = step.route.split('/');
    if (head === 'silap') expect(silapStep(b, c), step.route).toBeTruthy();
    if (head === 'latihan') expect(conceptDrill(conceptOfStep(step)!), step.route).toBeTruthy();
    if (head === 'cerita') expect(storyFor(a), step.route).toBeTruthy();
    expect(['silap', 'latihan', 'cerita', 'bacaan', 'jaring', 'kedai', 'lanjut'], step.route).toContain(head);
  }
}

describe('the shape of a quick class', () => {
  it('the minutes of its parts add up to the length chosen, with a warm-up first, a check last and speaking in it', () => {
    for (const minutes of KILAT_MINUTES)
      for (const pace of KILAT_PACES)
        for (const focus of KILAT_FOCUS) {
          const shape = shapeOf({ minutes, pace, focus });
          const where = `${minutes} ${pace} ${focus}`;
          expect(shape.reduce((a, p) => a + p.minutes, 0), where).toBe(minutes);
          expect(shape[0].kind).toBe('warmup');
          expect(shape.at(-1)!.kind).toBe('check');
          expect(shape.some((p) => p.kind === 'speak'), where).toBe(true);
          for (const p of shape) expect(p.minutes, where).toBeGreaterThanOrEqual(3);
          // Two parts of the same kind never stand side by side.
          for (let i = 1; i < shape.length; i++) expect(shape[i].kind, `${where}: ${shape.map((p) => p.kind)}`).not.toBe(shape[i - 1].kind);
          expect(shape.filter((p) => p.kind === 'break').length, where).toBe(minutes >= 90 ? 1 : 0);
        }
  });
  it('a brisk class has more parts than a gentle one', () => {
    for (const minutes of [45, 60, 90, 120]) expect(shapeOf({ minutes, pace: 'brisk', focus: 'balanced' }).length).toBeGreaterThan(shapeOf({ minutes, pace: 'gentle', focus: 'balanced' }).length);
  });
  it('practice comes before its use, and speaking closes the middle', () => {
    expect(inOrder(['speak', 'drill'])).toEqual(['drill', 'speak']);
    for (const focus of KILAT_FOCUS)
      for (let n = 2; n <= MIX[focus].length; n++) {
        const line = inOrder(MIX[focus].slice(0, n));
        expect([...line].sort()).toEqual([...MIX[focus].slice(0, n)].sort());
        expect(['speak', 'act'], `${focus} ${n}: ${line}`).toContain(line.at(-1));
      }
  });
  it('minutes are shared out whole', () => {
    expect(shareMinutes(9, [1, 1.3])).toHaveLength(2);
    expect(shareMinutes(9, [1, 1.3]).reduce((a, b) => a + b, 0)).toBe(9);
    expect(shareMinutes(36, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1])).toEqual(Array(12).fill(3));
  });
});

describe('a quick class in each course', () => {
  for (const c of COURSES)
    it(`${c.id}: every length, pace and stretch of chapters makes a class whose steps exist`, () => {
      setCourse(c.id);
      const last = content.chapters.at(-1)!.chapter;
      for (const upto of [1, 2, 3, 7, 12, 18, 19, 24, last])
        for (const span of KILAT_SPANS)
          for (const [minutes, pace] of [[15, 'steady'], [30, 'brisk'], [60, 'gentle'], [120, 'brisk']] as const) {
            const p = plan({ upto, span, minutes, pace, focus: KILAT_FOCUS[(upto + minutes) % KILAT_FOCUS.length] });
            const where = `${c.id} to ${upto} ${span} ${minutes} ${pace}`;
            expect(p.parts.reduce((a, x) => a + x.minutes, 0), where).toBe(minutes);
            expect(p.chapters.every((n) => n <= upto), where).toBe(true);
            for (const part of p.parts) {
              expect(part.steps.length > 0, `${where} ${part.kind}`).toBe(part.kind !== 'break');
              for (const step of part.steps) stepExists(step, `${where} ${part.kind}`);
            }
            expect(p.parts.some((x) => x.steps.some((s) => s.kind === 'talk' && s.task !== 'wrap' && s.task !== 'hello')), where).toBe(true);
            // Nothing from a chapter the class has not reached.
            for (const id of p.parts.flatMap((x) => x.steps.flatMap(itemsOf))) {
              const at = content.cards.get(id)?.chapter ?? content.frames.get(id)?.chapter ?? content.lines.get(id)?.chapter;
              if (at) expect(p.chapters, `${where} ${id}`).toContain(at);
            }
          }
    });
  it('the address of the class is the course’s own', () => {
    expect(routeIn('en', 'kilat/now')).toBe('en/kilat/now');
    expect(routeIn('ms', 'kilat')).toBe('kilat');
  });
  it('speaking cards wait until the class has the words for them', () => {
    setCourse('ms');
    for (let i = 0; i < 40; i++)
      for (const s of plan({ upto: 3, minutes: 120, pace: 'brisk', focus: 'speaking' }).parts.flatMap((p) => p.steps)) if (s.kind === 'talk') expect(TALK_FROM[s.task], s.task).toBeLessThanOrEqual(3);
  });
  it('the stretch of chapters is the last three, the last nine or all', () => {
    setCourse('ms');
    expect(chaptersOf({ upto: 12, span: 'last3' })).toEqual([10, 11, 12]);
    expect(chaptersOf({ upto: 12, span: 'last9' })).toHaveLength(9);
    expect(chaptersOf({ upto: 12, span: 'all' })).toHaveLength(12);
    expect(planKilat(options({ upto: 0 }))).toBeNull();
  });
  it('drills are rounds, not explorers, and each is an idea the review knows', () => {
    setCourse('ms');
    for (const c of content.chapters)
      for (const s of drillsOf(c.chapter)) {
        if (s.kind === 'class') expect(s.activity).not.toBe('explore');
        const idea = conceptOfStep(s);
        if (idea) expect(isConceptItem(`${idea}:x`), idea).toBe(true);
      }
  });
});

describe('a different class each time', () => {
  it('the next two classes choose other texts, drills, words and patterns while there are any', () => {
    setCourse('ms');
    for (let i = 0; i < 25; i++) {
      let history: KilatHistory = [];
      const seen: string[] = [];
      for (let k = 0; k < 3; k++) {
        const p = plan({ upto: 18, minutes: 60 }, history);
        history = remember(p, history);
        // The kinds with one source only (sentences, word rounds) and the talk tasks may come again; texts, drills, conversations and games may not.
        const own = history[0].keys.filter((x) => !/^(words|talk|frames)/.test(x));
        for (const key of own) expect(seen, key).not.toContain(key);
        const items = history[0].items.filter((x) => content.cards.has(x) || content.frames.has(x));
        for (const id of items) expect(seen, id).not.toContain(id);
        seen.push(...own, ...items);
      }
    }
  });
  it('within a class no text, drill or word is used twice before the check', () => {
    for (let i = 0; i < 40; i++) {
      const p = plan({ upto: 18, minutes: 120, pace: 'brisk' });
      const keys = p.parts.flatMap((x) => x.keys).filter((x) => !/^(words|talk|frames)/.test(x));
      expect(new Set(keys).size).toBe(keys.length);
      const words = p.parts.slice(0, -1).flatMap((x) => x.steps.flatMap(itemsOf)).filter((x) => content.cards.has(x));
      expect(new Set(words).size).toBe(words.length);
    }
  });
  it('the check asks what this class went over', () => {
    const p = plan({ upto: 18, minutes: 60, focus: 'words' });
    const before = new Set(p.parts.slice(0, -1).flatMap((x) => x.steps.flatMap(itemsOf)));
    const step = p.parts.at(-1)!.steps[0];
    if (step.kind !== 'class' || step.src.kind !== 'mix') throw new Error('no check');
    for (const w of step.src.words!) expect(before).toContain(w);
  });
  it('words the learner keeps missing come up more often', () => {
    const cards = content.chapters.filter((c) => c.chapter <= 9).flatMap((c) => c.cards).filter((c) => !c.recognise_only);
    const hard = cards.slice(0, 12).map((c) => c.id);
    const srs = Object.fromEntries(hard.map((id) => [id, { ease: 1.5, interval: 0, reps: 0, lapses: 4, due: new Date(0).toISOString(), last: 1 }]));
    const weak = { ...state, srs } as unknown as AppState;
    const count = (s: AppState): number => {
      let n = 0;
      for (let i = 0; i < 40; i++) n += plan({ upto: 9, minutes: 45, focus: 'words' }, [], s).parts.slice(0, -1).flatMap((x) => x.steps.flatMap(itemsOf)).filter((x) => hard.includes(x)).length;
      return n;
    };
    expect(count(weak)).toBeGreaterThan(1.5 * count(state));
  });
});

describe('changing a part', () => {
  it('«another one» keeps the minutes and the other parts, and gives something else', () => {
    setCourse('ms');
    const p = plan({ upto: 18, minutes: 60 });
    p.parts.forEach((part, i) => {
      const q = swapPart(p, i)!;
      expect(q, part.kind).toBeTruthy();
      expect(q.parts[i].minutes).toBe(part.minutes);
      expect(q.parts[i].kind).toBe(part.kind);
      expect(JSON.stringify(q.parts[i].steps)).not.toBe(JSON.stringify(part.steps));
      q.parts.forEach((x, k) => k !== i && expect(x).toBe(p.parts[k]));
    });
  });
  it('a part can become any other kind', () => {
    const p = plan({ upto: 18, minutes: 45 });
    for (const kind of CORE_KINDS) expect(swapPart(p, 1, kind)?.parts[1].kind, kind).toBe(kind);
  });
});

describe('the class in hand', () => {
  it('moving on marks the part done and starts its clock; the class starts with the first part', () => {
    let x = goPart(freshKilat(plan()), 0, 1000);
    expect(x).toMatchObject({ part: 0, done: [], since: 1000, started: 1000 });
    x = goPart(x, 1, 5000);
    expect(x).toMatchObject({ part: 1, done: [0], since: 5000, started: 1000 });
    expect(goPart(x, 99, 6000).part).toBe(x.plan.parts.length - 1);
  });
  it('a stored class reads back the same, and anything malformed is no class', () => {
    const x = goPart(freshKilat(plan()), 0, 1000);
    expect(parseKilat(JSON.stringify(x))).toEqual(x);
    expect(parseKilat(null)).toBeNull();
    expect(parseKilat('nonsense')).toBeNull();
    expect(parseKilat(JSON.stringify({ ...x, part: 99 }))).toBeNull();
    expect(parseKilat(JSON.stringify({ ...x, plan: { ...x.plan, parts: [{ kind: 'party' }] } }))).toBeNull();
    expect(parsePlan({ v: 2 })).toBeNull();
  });
});

describe('its words on screen', () => {
  it('every kind of part and speaking card has a name and a how-to in the three interface languages', () => {
    for (const [lang, dict] of Object.entries({ en, ja, ms }) as Array<[string, Record<string, string>]>) {
      for (const k of Object.keys(PART_ICON)) for (const key of [`kilat.part.${k}`, `kilat.tip.${k}`]) expect(dict[key], `${lang} ${key}`).toBeTruthy();
      for (const k of TALK_IDS) for (const key of [`kilat.talk.${k}`, `kilat.how.${k}`]) expect(dict[key], `${lang} ${key}`).toBeTruthy();
      for (const k of KILAT_PACES) for (const key of [`kilat.pace.${k}`, `kilat.pace_about.${k}`]) expect(dict[key], `${lang} ${key}`).toBeTruthy();
      for (const k of KILAT_FOCUS) expect(dict[`kilat.focus.${k}`], `${lang} ${k}`).toBeTruthy();
      for (const k of KILAT_SPANS) expect(dict[`kilat.span.${k}`], `${lang} ${k}`).toBeTruthy();
    }
    const keys = (d: object) => Object.keys(d).filter((k) => k.startsWith('kilat.')).sort();
    expect(keys(ja)).toEqual(keys(en));
    expect(keys(ms)).toEqual(keys(en));
  });
});
