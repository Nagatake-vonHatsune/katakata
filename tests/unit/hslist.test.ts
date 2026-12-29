// Hanashishou's weak ideas on «Practise again» (src/core/hslist.ts): what a link may bring, and what is shown from it.
import { beforeEach, describe, expect, it } from 'vitest';
import setsJson from '../../content/concepts/hanashishou-sets.json';
import { setLang } from '../../src/core/i18n';
import { HS_MAX, hsIdea, hsIdeas, hsLabel, hsPractice, mergeHs, readHsLink } from '../../src/core/hslist';
import { mergeStates } from '../../src/core/savefile';
import { defaultState, migrate } from '../../src/core/state';

const NOW = new Date('2026-12-29T04:00:00Z');
const at = NOW.toISOString();
beforeEach(() => {
  (globalThis as { document?: unknown }).document ??= { documentElement: {} };
  setLang('en');
});

describe('the one list of weak ideas', () => {
  it('takes Hanashishou\'s own topics from its link, and counts the rest', () => {
    expect(readHsLink('#/semak?hs=en.tenses.pp_ps,ms.ms-change.pairs&more=2', NOW)).toEqual({ at, ideas: ['en.tenses.pp_ps', 'ms.ms-change.pairs'], more: 2 });
    expect(readHsLink('#/en/semak?hs=en.tenses.pp_ps', NOW)!.ideas).toHaveLength(1);
    // only others wait there
    expect(readHsLink('#/semak?hs=&more=4', NOW)).toEqual({ at, ideas: [], more: 4 });
  });

  it('is not fooled by other addresses or odd values', () => {
    for (const h of ['', '#/', '#/semak', '#/semak?x=1', '#/kaji?hs=en.tenses.pp_ps', 'https://evil.example/#/semak?hs=en.tenses.pp_ps']) expect(readHsLink(h, NOW), h).toBeNull();
    const odd = ['en.tenses.nope', 'ms.tenses.pp_ps', 'xx.tenses.pp_ps', 'en.__proto__.x', 'en.constructor.name', 'en.tenses.__proto__', 'en.tenses', 'en.tenses.pp_ps.x', '<img src=x onerror=alert(1)>', 'javascript:alert(1)'];
    for (const x of odd) expect(hsIdea(x), x).toBeNull();
    const got = readHsLink(`#/semak?hs=${encodeURIComponent([...odd, 'en.tenses.pp_ps'].join(','))}&more=-5`, NOW)!;
    expect(got.ideas).toEqual(['en.tenses.pp_ps']);
    expect(got.more).toBe(odd.length);
    for (const more of ['1e9', '99999', 'x', '%00']) expect(readHsLink(`#/semak?hs=en.tenses.pp_ps&more=${more}`, NOW)!.more, more).toBe(0);
    const long = readHsLink(`#/semak?hs=${Array.from({ length: 500 }, (_, i) => `en.tenses.t${i}`).join(',')}`, NOW)!;
    expect(long.more).toBe(HS_MAX);
  });

  it('every topic of every set has a name in three languages and a round to practise it', () => {
    let n = 0;
    for (const [pack, set] of Object.entries(setsJson as Record<string, { topics: object }>))
      for (const topic of Object.keys(set.topics)) {
        const lang = /^(ms|ja)-/.exec(pack)?.[1] ?? 'en';
        const x = hsIdea(`${lang}.${pack}.${topic}`)!;
        expect(x, `${pack}.${topic}`).not.toBeNull();
        for (const ui of ['en', 'ja', 'ms'] as const) expect(hsLabel(x, ui)).toBeTruthy();
        const url = new URL(hsPractice(x));
        expect([url.origin, url.search]).toEqual(['https://hanashishou.vonhatsune.workers.dev', '']);
        expect(url.hash).toBe(`#/focus/${pack}?mode=mix&topic=${topic}&target=${lang}&from=katakata&back=${encodeURIComponent('#/semak')}`);
        n++;
      }
    expect(n).toBeGreaterThan(150);
  });

  it('is kept with the learner; the later list wins when two copies meet, and old copies have none', () => {
    const a = { at: '2026-12-01T00:00:00Z', ideas: ['en.tenses.pp_ps'], more: 0 };
    const b = { at: '2026-12-02T00:00:00Z', ideas: [], more: 3 };
    expect(mergeHs(a, b)).toBe(b);
    expect(mergeHs(undefined, a)).toBe(a);
    const s = defaultState();
    expect(s).not.toHaveProperty('hs');
    expect(mergeStates(s, defaultState())).not.toHaveProperty('hs');
    expect(mergeStates({ ...s, hs: a }, { ...defaultState(), hs: b }).hs).toEqual(b);
    expect(migrate({ ...s, hs: a } as never).hs).toEqual(a);
    expect(hsIdeas({ ...s, hs: { ...a, ideas: ['en.gone.x', 'en.tenses.pp_ps'] } }).map((x) => x.topic)).toEqual(['pp_ps']);
  });
});
