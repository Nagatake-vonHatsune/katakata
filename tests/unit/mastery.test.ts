// How a learner is doing on the concept ladders (src/core/mastery.ts): every kind of Kata-Kata line, in every course, and nothing written.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLang } from '../../src/core/i18n';
import { ideaSources, stageStretches } from '../../src/core/kaji';
import { CONCEPTS, conceptPointers } from '../../src/core/konsep';
import { countStrong, pointerLevel, routeConcepts, together } from '../../src/core/mastery';
import { noteIdea, noteMiss } from '../../src/core/review';
import { defaultState } from '../../src/core/state';
import type { AppState } from '../../src/core/types';
import { conceptRoute } from '../../src/views/semak';

const strong = (s: AppState, c: string) => {
  for (let i = 0; i < 5; i++) noteIdea(s, `${c}:x${i}`, true);
};
const everything = CONCEPTS.flatMap((c) => conceptPointers(c, () => true));

beforeEach(() => {
  (globalThis as { document?: unknown }).document ??= { documentElement: {} };
  setLang('en');
});

describe('mastery on the ladders', () => {
  it('a new learner has begun nothing; Hanashishou lines and trainers without a record say nothing', () => {
    const s = defaultState();
    for (const p of everything) expect([null, 'new'], p).toContain(pointerLevel(p, s));
    for (const p of ['focus:tenses/pp_ps@2', 'ep:office/standup_update', 'lf:contrast@1', '#/lanjut/simpulan', '#/tahap3/6', '#/sifat/ms/abc', 'GAP']) expect(pointerLevel(p, s), p).toBeNull();
    // Every line that leads to a Kata-Kata page with a record has a level.
    const silent = everything.filter((p) => pointerLevel(p, s) === null && p.startsWith('#/') && !/^#\/(lanjut|tahap3|sifat\/ms\/abc)/.test(p));
    expect(silent).toEqual([]);
  });

  it('a trainer line follows the answers on its idea, at its own level', () => {
    const s = defaultState();
    strong(s, 'kala:ms:sudah');
    expect(pointerLevel('#/kala/ms/sudah', s)).toBe('solid');
    expect(pointerLevel('#/kala/ms/sudah/2', s)).toBe('new');
    noteIdea(s, 'kala:ms2:sudah:x', true);
    expect(pointerLevel('#/kala/ms/sudah/2', s)).toBe('learning');
    noteMiss(s, 'kala:ms:sudah:y', 'kala');
    expect(pointerLevel('#/kala/ms/sudah', s)).toBe('weak');
    strong(s, 'latihan:en:c04a');
    expect([pointerLevel('#/en/latihan/c04/a', s), pointerLevel('#/ja/latihan/c04/a', s), pointerLevel('#/en/latihan/c04/b', s)]).toEqual(['solid', 'new', 'new']);
  });

  it('a pack of steps is strong only when every step is', () => {
    const s = defaultState();
    const steps = routeConcepts('silap/ms/ganda');
    expect(steps).toEqual(['silap:ms:ganda-a', 'silap:ms:ganda-b', 'silap:ms:ganda-c']);
    strong(s, steps[0]);
    expect(pointerLevel('#/silap/ms/ganda', s)).toBe('learning');
    steps.slice(1).forEach((c) => strong(s, c));
    expect(pointerLevel('#/silap/ms/ganda', s)).toBe('solid');
    expect(together(['solid', 'weak', 'new'])).toBe('weak');
    expect(together([])).toBe('new');
  });

  it('sentence patterns, chapters and ⚡ stages follow what was built, the stamps and the revision tests', () => {
    const s = defaultState();
    s.frames['ms-c04-f03'] = { tries: 3, correct: 3 };
    expect([pointerLevel('f:c04-f03', s), pointerLevel('f:c04-f03..f04', s)]).toEqual(['solid', 'learning']);
    expect(pointerLevel('g:c04-g06', s)).toBe('new');
    s.stamps.push({ id: 'a', kind: 'ready', date: '2026-12-01', chapter: 4 });
    expect(pointerLevel('g:c04-g06', s)).toBe('learning');
    expect(pointerLevel('#/en/sedia/4', s)).toBe('new');
    s.kaji = { 'en:4-6': { best: { 1: 80 }, plays: 1, last: '2026-12-29' } };
    expect([pointerLevel('#/en/sedia/4', s), pointerLevel('#/en/sedia/7', s), pointerLevel('g:c04-g06', s)]).toEqual(['solid', 'new', 'learning']);
    s.kaji['4-6'] = { best: { 1: 79 }, plays: 1, last: '2026-12-29' };
    expect(pointerLevel('g:c04-g06', s)).toBe('learning');
    s.kaji['1-9'] = { best: { 2: 90 }, plays: 1, last: '2026-12-29' };
    expect(pointerLevel('g:c04-g06', s)).toBe('solid');
    s.stamps.push({ id: 'b', kind: 'stretch', date: '2026-12-01', chapter: 4 });
    expect([pointerLevel('x04', s), pointerLevel('x05', s)]).toEqual(['solid', 'new']);
  });

  it('counts the strong lines of a list', () => {
    const s = defaultState();
    expect(countStrong(['#/kala/ms/sudah', 'x04', 'focus:tenses'], s)).toEqual({ strong: 0, total: 2, begun: false });
    strong(s, 'kala:ms:sudah');
    expect(countStrong(['#/kala/ms/sudah', 'x04', 'focus:tenses'], s)).toEqual({ strong: 1, total: 2, begun: true });
  });

  it('an address and its idea are the same way round as in «Practise again»', () => {
    const ideas = ideaSources(stageStretches().flatMap((g) => g.list).flatMap((x) => x.chapters)).map((x) => x.concept);
    expect(ideas.length).toBeGreaterThan(50);
    for (const c of ideas.filter((x) => !x.startsWith('silap:'))) expect(routeConcepts(conceptRoute(c)!.replace(/^ms\//, '')), c).toEqual([c]);
  });

  it('writes nothing', () => {
    const src = readFileSync(join(process.cwd(), 'src/core/mastery.ts'), 'utf8').replace(/\/\/.*$/gm, '');
    expect(src).not.toMatch(/saveNow|update\(|indexedDB|localStorage|core\/db/);
  });
});
