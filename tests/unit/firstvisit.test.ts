import { afterEach, describe, expect, it } from 'vitest';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import ms from '../../i18n/ms.json';
import { content, setCourse } from '../../src/core/content';
import { COURSES, readRoute } from '../../src/core/course';
import { buildFirst, buildTaste, FIRST_WORDS, funPick, newcomer, TASTE_BOARD, tasteOf, TASTES, type FunPick } from '../../src/core/firstvisit';
import { defaultState } from '../../src/core/state';
import { newSrs } from '../../src/core/srs';
import { deviceLang } from '../../src/views/onboarding';

afterEach(() => setCourse('ms'));

describe('the guided first practice', () => {
  it.each(COURSES.map((c) => c.id))('%s: three greetings, each shown before it is asked, then one the other way round', (c) => {
    setCourse(c);
    for (const id of FIRST_WORDS[c]) expect(content.cards.has(id), id).toBe(true);
    const { steps, kind } = buildFirst(defaultState());
    expect(kind).toBe('first');
    expect(steps.map((s) => s.kind)).toEqual(['intro', 'intro', 'mc', 'intro', 'mc', 'mc', 'mc']);
    expect(steps.at(-1)).toMatchObject({ dir: 'x2ms', cardId: FIRST_WORDS[c][0] });
  });
  it('takes the next new words when those are known already', () => {
    const s = defaultState();
    s.srs[FIRST_WORDS.ms[0]] = newSrs();
    const ids = buildFirst(s).steps.filter((x) => x.kind === 'intro').map((x) => (x as { cardId: string }).cardId);
    expect(ids).toHaveLength(3);
    expect(ids).not.toContain(FIRST_WORDS.ms[0]);
  });
});

describe('something to try for fun', () => {
  it.each(TASTES)('$id: three words are shown, then looked for on a board of six', (x) => {
    expect(tasteOf(x.id)).toBe(x);
    const { steps } = buildTaste(x);
    expect(steps.map((s) => s.kind)).toEqual(['intro', 'intro', 'intro', 'cari', 'cari', 'cari']);
    for (const id of x.words) expect(content.cards.get(id)?.image, id).toBeTruthy();
    for (const s of steps) if (s.kind === 'cari') {
      expect(new Set(s.board).size).toBe(TASTE_BOARD);
      expect(s.board).toContain(s.cardId);
    }
  });
  it('picture scenes belong to the Malay course', () => {
    setCourse('en');
    expect(tasteOf('pasar')).toBeUndefined();
  });
  it('one a day, and «Something else» walks through all of them', () => {
    const picks = ['a', 'b', 'c'].map((id): FunPick => ({ id, kind: 'web', route: id }));
    expect(new Set([0, 1, 2].map((o) => funPick(picks, o, 20_000)!.id)).size).toBe(3);
    expect(funPick(picks, 0, 20_000)).toBe(funPick(picks, 3, 20_000));
    expect(funPick([], 0)).toBeNull();
  });
  it('has an address of its own in every course', () => {
    expect(readRoute('en/cuba', 'ms')).toEqual({ course: 'en', route: 'cuba', keep: false });
    expect(readRoute('cuba/pasar', 'en')).toEqual({ course: 'ms', route: 'cuba/pasar', keep: false });
  });
});

describe('the short Home', () => {
  it('is only for a learner who came in through the first visit and is still new', () => {
    const s = defaultState();
    expect(newcomer(s)).toBe(false); // everyone who had the app before
    s.profile.fresh = true;
    expect(newcomer(s)).toBe(true);
    for (let i = 0; i < 20; i++) s.srs[`x${i}`] = newSrs();
    expect(newcomer(s)).toBe(false);
    s.srs = {};
    s.howToSeen['home-all'] = true;
    expect(newcomer(s)).toBe(false);
  });
});

describe('words on the screen', () => {
  const home = Object.keys(en).filter((k) => /^(mode\.sub\.|first\.|onb\.)/.test(k));
  it.each([['ja', ja], ['ms', ms]] as const)('%s has every first-visit string', (_l, d) => {
    expect(home.length).toBeGreaterThan(50);
    expect(home.filter((k) => !(d as Record<string, string>)[k])).toEqual([]);
  });
  it('no two activities share a name', () => {
    for (const d of [en, ja, ms] as Array<Record<string, string>>) {
      const names = Object.keys(d).filter((k) => /^mode\.[a-z0-9]+$/.test(k)).map((k) => d[k]);
      expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    }
  });
  it('the device language is suggested when the app speaks it', () => {
    expect(deviceLang(['ja-JP', 'en-US'])).toBe('ja');
    expect(deviceLang(['zh-CN', 'ms-MY'])).toBe('ms');
    expect(deviceLang(['fr'])).toBeNull();
  });
});
