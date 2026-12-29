// Concept ladder screens (#/konsep, #/konsep/<id>): the pointer parser shared with tools/concepts-check.mjs, the Hanashishou link builder, the
// model every concept renders from (three interface languages), and the «See the whole ladder» hub links. The DOM itself is covered by tests/e2e/konsep.cjs.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadKataKata } from '../../tools/concepts-check.mjs';
import { Checker } from '../../tools/stage-rules.mjs';
import { parsePointer, resolvePointer } from '../../src/core/pointers.mjs';
import { IMB_PARTS } from '../../src/core/imbuhan';
import { BACK_KONSEP, CONCEPTS, conceptById, conceptIndex, conceptName, conceptView, HUB_FALLBACK, HUB_ROUTE, hsLink, hubConcepts, konsepBack, LEVEL_LIST, NAME_MS, type Hub } from '../../src/core/konsep';
import type { Lang } from '../../src/core/i18n';
import { drillPacks } from '../../src/core/latihan';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';

const root = join(__dirname, '../..');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
});
const packs = walk(join(root, 'content', 'ms')).filter((f) => !/\/(latihan|guru)\/c\d\d/.test(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')));
const hs = JSON.parse(readFileSync(join(root, 'content', 'concepts', 'hanashishou-index.json'), 'utf8'));
const kk = loadKataKata(packs);
const BASE = 'https://hanashishou.example/';
const UI: Lang[] = ['ja', 'en', 'ms'];

// Hanashishou's own side, copied from Hanashishou main 33f34cc: `parseRoute` (src/app/hooks.ts) reads the path and the query after the first «?»;
// `safeBack` (src/app/links.ts) accepts only a back that matches its allowlist, the concept page pattern being the one named in the brief.
const HS_KONSEP_BACK = /^#\/konsep(\/[A-Za-z0-9_-]{1,40}){1,2}$/;
function hsRoute(url: string) {
  const hash = new URL(url).hash;
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  return { parts: path.split('/').filter(Boolean).map(decodeURIComponent), q: new URLSearchParams(query) };
}

describe('pointer parser (src/core/pointers.mjs, shared with the content check)', () => {
  it('says what each kind of pointer is', () => {
    expect(parsePointer('GAP')).toEqual({ kind: 'gap' });
    expect(parsePointer('#/kala/ms/sudah')).toMatchObject({ kind: 'route', route: 'kala', arg: 'ms', sub: 'sudah', extra: 0 });
    expect(parsePointer('#/nombor/hari')).toMatchObject({ kind: 'route', route: 'nombor', arg: 'hari' });
    expect(parsePointer('f:c04-f03..f06')).toMatchObject({ kind: 'frame', chapter: 4, stage: false, from: 3, to: 6 });
    expect(parsePointer('g:c04-g06')).toMatchObject({ kind: 'guru', chapter: 4, from: 6, to: 6 });
    expect(parsePointer('f:x04-f01')).toMatchObject({ kind: 'frame', chapter: 4, stage: true });
    expect(parsePointer('x18')).toEqual({ kind: 'stretch', chapter: 18 });
    expect(parsePointer('focus:tenses/pp_ps@2')).toEqual({ kind: 'focus', pack: 'tenses', topic: 'pp_ps', band: 2 });
    expect(parsePointer('focus:softening@3')).toEqual({ kind: 'focus', pack: 'softening', band: 3 });
    expect(parsePointer('focus:emails@2')).toEqual({ kind: 'focus', pack: 'emails', band: 2 });
    expect(parsePointer('lesson:biz-numbers@2')).toEqual({ kind: 'lesson', id: 'biz-numbers', band: 2 });
    expect(parsePointer('lesson:tenses-lesson')).toEqual({ kind: 'lesson', id: 'tenses-lesson' });
    expect(parsePointer('talk:intro-company@2')).toEqual({ kind: 'talk', id: 'intro-company', band: 2 });
    expect(parsePointer('email:ask-info')).toEqual({ kind: 'email', id: 'ask-info' });
    expect(parsePointer('ep:office/standup_update')).toEqual({ kind: 'episode', pack: 'office', episode: 'standup_update' });
    expect(parsePointer('fw:present_past_future')).toEqual({ kind: 'framework', id: 'present_past_future' });
    expect(parsePointer('lf:*@3')).toEqual({ kind: 'feature', id: '*', band: 3 });
    expect(parsePointer('lf:specifies_time')).toEqual({ kind: 'feature', id: 'specifies_time' });
  });
  it('rejects what is not a pointer', () => {
    for (const bad of ['', 'sudah', 'f:c04', 'g:c04-f01', 'f:c04-f06..f03', 'x4', 'focus:Tenses', 'ep:office', 'lf:', 'http://example.com']) expect(parsePointer(bad), bad).toBeNull();
  });
  it('resolves through the same parse: a wrong language, a missing id, a route that is not a page', () => {
    const bad = (p: string, lang = 'ms') => resolvePointer(p, lang, kk, hs).length > 0;
    expect(bad('f:c04-f03..f06')).toBe(false);
    expect(bad('f:c04-f03..f06', 'en')).toBe(true);
    expect(bad('g:c04-g99')).toBe(true);
    expect(bad('#/sedia/4')).toBe(false);
    expect(bad('#/sedia/4/x')).toBe(false);
    expect(bad('#/sedia/99')).toBe(true);
    expect(bad('#/kala/ms/sudah/more')).toBe(true);
    expect(bad('focus:tenses/pp_ps@2', 'en')).toBe(false);
    expect(bad('focus:tenses/pp_ps@2', 'ms')).toBe(true);
    expect(bad('nonsense')).toBe(true);
    // The English course (Sam, 23 Dec 2026): its chapters and drills, English rungs only
    expect(bad('#/en/sedia/9', 'en')).toBe(false);
    expect(bad('#/en/latihan/c03', 'en')).toBe(false);
    expect(bad('#/en/latihan/c03/a', 'en')).toBe(false);
    expect(bad('#/en/sedia/9')).toBe(true);
    expect(bad('#/en/sedia/18', 'en')).toBe(false);
    expect(bad('#/en/sedia/99', 'en')).toBe(true);
    expect(bad('#/en/latihan/c03/z', 'en')).toBe(true);
    expect(bad('#/en/latihan/c03/a/b', 'en')).toBe(true);
    expect(bad('#/en/bacaan/1', 'en')).toBe(true);
    // The Japanese course (Sam, 24 Dec 2026): the same, on Japanese rungs only
    expect(bad('#/ja/sedia/9', 'ja')).toBe(false);
    expect(bad('#/ja/latihan/c03/a', 'ja')).toBe(false);
    expect(bad('#/ja/sedia/9', 'en')).toBe(true);
    expect(bad('#/ja/sedia/18', 'ja')).toBe(false);
    expect(bad('#/ja/sedia/55', 'ja')).toBe(true);
    expect(bad('#/ja/latihan/c03/d', 'ja')).toBe(true);
    expect(bad('#/en/sedia/9', 'ja')).toBe(true);
    // Lanjutan (Sam, 12 Dec 2026, «Add the links»): the two trainers, a set or a part, Malay rungs only
    expect(bad('#/lanjut/simpulan')).toBe(false);
    expect(bad('#/lanjut/simpulan/hati')).toBe(false);
    expect(bad('#/lanjut/imbuhan/meN')).toBe(false);
    expect(bad('#/lanjut/imbuhan/peNan')).toBe(false);
    expect(bad('#/lanjut/imbuhan/men')).toBe(true);
    expect(bad('#/lanjut/simpulan/telinga')).toBe(true);
    expect(bad('#/lanjut/imbuhan/di/more')).toBe(true);
    expect(bad('#/lanjut/other')).toBe(true);
    expect(bad('#/lanjut/imbuhan/di', 'en')).toBe(true);
    // Kata Majmuk (23 Dec 2026): the trainer or one of its sets, Malay rungs only
    expect(bad('#/lanjut/majmuk')).toBe(false);
    expect(bad('#/lanjut/majmuk/eja')).toBe(false);
    expect(bad('#/lanjut/majmuk/rumah')).toBe(false);
    expect(bad('#/lanjut/majmuk/people')).toBe(true);
    expect(bad('#/lanjut/majmuk/eja/more')).toBe(true);
    expect(bad('#/lanjut/majmuk/eja', 'en')).toBe(true);
    // Tahap 3 (Sam, 22 Dec 2026, «Add to ladders»): the stage, a unit, or a unit's part, Malay rungs only
    expect(bad('#/tahap3')).toBe(false);
    expect(bad('#/tahap3/2')).toBe(false);
    expect(bad('#/tahap3/6/laras')).toBe(false);
    expect(bad('#/tahap3/1/bacaan')).toBe(false);
    expect(bad('#/tahap3/7')).toBe(true);
    expect(bad('#/tahap3/2/other')).toBe(true);
    expect(bad('#/tahap3/2/kata/more')).toBe(true);
    expect(bad('#/tahap3/2', 'en')).toBe(true);
  });
});

describe('Hanashishou link builder (hsLink)', () => {
  const link = (ptr: string, lang: 'ms' | 'en' | 'ja', concept: string) => hsLink(parsePointer(ptr)!, lang, concept, BASE);
  const chip = (concept: string) => `from=katakata&concept=${concept}&back=%23%2Fkonsep%2F${concept}`;

  it('grammar rounds: focus pack/topic@band → #/focus/<pack>?mode=<band>&topic=<topic>', () => {
    expect(link('focus:tenses/pp_ps@2', 'en', 'tense-aspect')).toBe(`${BASE}#/focus/tenses?mode=2&topic=pp_ps&target=en&${chip('tense-aspect')}`);
    expect(link('focus:softening@3', 'en', 'requests-politeness')).toBe(`${BASE}#/focus/softening?mode=3&target=en&${chip('requests-politeness')}`);
    expect(link('focus:tenses/future@4', 'en', 'tense-aspect')).toBe(`${BASE}#/focus/tenses?mode=4&topic=future&target=en&${chip('tense-aspect')}`);
    expect(link('focus:emails@2', 'en', 'register')).toBe(`${BASE}#/focus/emails?mode=2&target=en&${chip('register')}`);
    // The Malay and Japanese question sets, each in its own language (Sam, 24 Dec 2026: «Link them»)
    expect(link('focus:ms-change/pairs@3', 'ms', 'ms-affixes')).toBe(`${BASE}#/focus/ms-change?mode=3&topic=pairs&target=ms&${chip('ms-affixes')}`);
    expect(link('focus:ja-must-might@4', 'ja', 'modality')).toBe(`${BASE}#/focus/ja-must-might?mode=4&target=ja&${chip('modality')}`);
  });
  it('lessons, talk cards and emails', () => {
    expect(link('lesson:tenses-lesson', 'en', 'tense-aspect')).toBe(`${BASE}#/focus/lesson/tenses-lesson?target=en&${chip('tense-aspect')}`);
    expect(link('lesson:biz-numbers@2', 'en', 'numbers-quantity')).toBe(`${BASE}#/focus/lesson/biz-numbers?target=en&${chip('numbers-quantity')}`);
    expect(link('talk:intro-company@2', 'en', 'tense-aspect')).toBe(`${BASE}#/focus/talk/intro-company?target=en&${chip('tense-aspect')}`);
    expect(link('email:ask-info', 'en', 'questions')).toBe(`${BASE}#/focus/emails/ask-info?target=en&${chip('questions')}`);
  });
  it('episodes: #/play/<pack>/<episode> with target = the language of the rung', () => {
    expect(link('ep:office/standup_update', 'ms', 'tense-aspect')).toBe(`${BASE}#/play/office/standup_update?target=ms&${chip('tense-aspect')}`);
    expect(link('ep:daily-life/ask_directions', 'en', 'place-direction')).toBe(`${BASE}#/play/daily-life/ask_directions?target=en&${chip('place-direction')}`);
  });
  it('ladder features and frameworks have no route: no link; Kata-Kata pointers none either', () => {
    expect(link('lf:specifies_time@3', 'ms', 'time-dates')).toBeNull();
    expect(link('lf:*@3', 'ms', 'time-dates')).toBeNull();
    expect(link('fw:present_past_future', 'ms', 'tense-aspect')).toBeNull();
    expect(link('g:c04-g06', 'ms', 'tense-aspect')).toBeNull();
    expect(link('#/kala/ms/sudah', 'ms', 'tense-aspect')).toBeNull();
    expect(link('GAP', 'ms', 'tense-aspect')).toBeNull();
  });
  it('refuses a concept id Hanashishou would not take or whose back would fail its allowlist', () => {
    expect(link('ep:office/standup_update', 'ms', 'Bad Id')).toBeNull();
    expect(link('ep:office/standup_update', 'ms', 'x'.repeat(41))).toBeNull();
    expect(link('ep:office/standup_update', 'ms', '../etc')).toBeNull();
  });
  it('the back parameter is built by URLSearchParams and survives the round trip; it is never a raw «#/» in the query', () => {
    const url = link('ep:office/standup_update', 'ms', 'tense-aspect')!;
    expect(url.split('?')[1]).not.toMatch(/[#]/);
    const { parts, q } = hsRoute(url);
    expect(parts).toEqual(['play', 'office', 'standup_update']);
    expect([...q.keys()]).toEqual(['target', 'from', 'concept', 'back']);
    expect(q.get('back')).toBe('#/konsep/tense-aspect');
  });
  it('every concept id gives a back that passes Hanashishou\'s allowlist', () => {
    for (const c of CONCEPTS) {
      expect(konsepBack(c.id), c.id).toMatch(HS_KONSEP_BACK);
      expect(BACK_KONSEP.test(konsepBack(c.id)), c.id).toBe(true);
    }
    expect(BACK_KONSEP.source).toBe(HS_KONSEP_BACK.source);
    for (const bad of ['#/konsep', '#/konsep/', '#/konsep/a/b/c', '#/konsep/a.b', '#/konsep/a%2Fb', '#/other/a', 'https://x.example/#/konsep/a', `#/konsep/${'a'.repeat(41)}`]) expect(HS_KONSEP_BACK.test(bad), bad).toBe(false);
  });
  it('every Hanashishou pointer in concepts.json builds a link that Hanashishou\'s router reads back, or is text only (lf, fw)', () => {
    let linked = 0;
    let text = 0;
    for (const c of CONCEPTS) {
      for (const lang of c.langs) {
        for (const lv of LEVEL_LIST) {
          for (const ptr of c.rungs[lang]![lv]) {
            const p = parsePointer(ptr)!;
            if (!['focus', 'lesson', 'talk', 'email', 'episode', 'feature', 'framework'].includes(p.kind)) continue;
            const url = hsLink(p, lang, c.id, BASE);
            if (p.kind === 'feature' || p.kind === 'framework') {
              expect(url, ptr).toBeNull();
              text++;
              continue;
            }
            expect(url, `${c.id} ${lang} ${lv} ${ptr}`).not.toBeNull();
            linked++;
            expect(url!.startsWith(BASE + '#/'), ptr).toBe(true);
            const { parts, q } = hsRoute(url!);
            expect(q.get('from'), ptr).toBe('katakata');
            expect(q.get('concept'), ptr).toBe(c.id);
            expect(HS_KONSEP_BACK.test(q.get('back')!), ptr).toBe(true);
            expect(q.get('back')).toBe(`#/konsep/${c.id}`);
            if (p.kind === 'episode') expect(parts, ptr).toEqual(['play', p.pack, p.episode]);
            if (p.kind === 'episode') expect(q.get('target'), ptr).toBe(lang);
            if (p.kind === 'lesson') expect(parts, ptr).toEqual(['focus', 'lesson', p.id]);
            if (p.kind === 'focus') {
              expect(parts, ptr).toEqual(['focus', p.pack]);
              expect(q.get('mode'), ptr).toBe(p.band ? String(p.band) : null);
              expect(q.get('topic'), ptr).toBe(p.topic ?? null);
            }
            // Everything opens in one learnt language, so every link names it (Hanashishou's links.ts, SPEC 8.2); topic only on grammar rounds.
            expect(q.get('target'), ptr).toBe(lang);
            expect(q.has('topic'), ptr).toBe(p.kind === 'focus' && !!p.topic);
          }
        }
      }
    }
    expect(linked).toBeGreaterThan(40);
    expect(text).toBeGreaterThan(40);
  });
});

describe('every concept renders, in every interface language', () => {
  it('has the 21 concepts; the list shows each in the interface language, Japanese names as drafts', () => {
    expect(CONCEPTS).toHaveLength(21);
    for (const ui of UI) {
      const index = conceptIndex(ui);
      expect(index.map((i) => i.id)).toEqual(CONCEPTS.map((c) => c.id));
      for (const i of index) {
        expect(i.name, i.id).toBe(conceptName(conceptById(i.id)!, ui));
        expect(i.draft, i.id).toBe(ui === 'ja');
        expect(i.practised).toBeLessThanOrEqual(i.total);
        expect(i.total).toBe(i.langs.length * 5);
      }
    }
    expect(Object.keys(NAME_MS).sort()).toEqual(CONCEPTS.map((c) => c.id).sort());
    expect(conceptIndex('ms')[0].name).toBe('Kala dan aspek');
    expect(conceptIndex('ja')[0].name).toBe(CONCEPTS[0].name.ja);
  });
  it('builds a block per language with rungs A1 to C1, a line per pointer, GAP as «not yet», English rungs with their level check', () => {
    for (const ui of UI) {
      for (const c of CONCEPTS) {
        const v = conceptView(c, ui, BASE, () => true);
        expect(v.blocks.map((b) => b.lang), c.id).toEqual(c.langs);
        for (const b of v.blocks) {
          expect(b.rungs.map((r) => r.level)).toEqual(LEVEL_LIST);
          for (const r of b.rungs) {
            const ptrs = c.rungs[b.lang]![r.level];
            const gap = ptrs.length === 1 && ptrs[0] === 'GAP';
            expect(r.gap, `${c.id} ${b.lang} ${r.level}`).toBe(gap);
            expect(r.lines.map((l) => l.ptr)).toEqual(gap ? [] : ptrs);
            expect(r.unverified, `${c.id} ${b.lang} ${r.level}`).toBe(b.lang !== 'ms' && c.level_check![b.lang]![r.level]!.startsWith('unverified'));
            for (const l of r.lines) {
              expect(l.label.trim(), l.ptr).not.toBe('');
              expect(l.label, l.ptr).not.toMatch(/\{\w+\}|konsep\./);
              expect(!!l.app || !!l.hs || !!l.note, l.ptr).toBe(true);
              expect(!!l.app && !!l.hs, l.ptr).toBe(false);
            }
          }
          // The brief: English rungs carry «level not yet verified», and so do Japanese ones; Malay rungs do not.
          expect(b.rungs.every((r) => r.unverified) === (b.lang !== 'ms'), `${c.id} ${b.lang}`).toBe(true);
        }
      }
    }
  });
  it('shows the English course on the ladders only while it is open to the learner (Sam, 23 Dec 2026: «Yes, link them»)', () => {
    const a1 = (id: string, open: boolean, ui: Lang = 'en') => conceptView(conceptById(id)!, ui, BASE, (c) => c === 'ms' || (c === 'en' && open)).blocks.find((b) => b.lang === 'en')!.rungs[0];
    expect(a1('greetings-self', true).lines.map((l) => l.label)).toContain('🇬🇧 English · Chapter 1 · Hello and goodbye');
    expect(a1('greetings-self', true, 'ja').lines.find((l) => l.ptr === '#/en/latihan/c01/b')).toMatchObject({ app: 'en/latihan/c01/b', label: '🇬🇧 English · 第1課 · 🎯 ドリル · Mr Tanaka, Ms Kimura' });
    expect(a1('greetings-self', false)).toMatchObject({ gap: true, lines: [] });
    expect(a1('tense-aspect', false).lines.map((l) => l.ptr)).toEqual(['#/kala/en/past', '#/kala/en/now']);
    const n = (open: boolean) => conceptIndex('en', (c) => c === 'ms' || (c === 'en' && open)).find((c) => c.id === 'greetings-self')!.practised;
    expect(n(true)).toBe(n(false) + 1);
    // Every chapter is on a ladder, by its own page or a drill.
    const all = CONCEPTS.flatMap((c) => Object.values(c.rungs.en ?? {}).flat()).filter((x) => x.startsWith('#/en/'));
    for (let ch = 1; ch <= 9; ch++) expect(all.some((x) => x === `#/en/sedia/${ch}`), `chapter ${ch}`).toBe(true);
  });
  it('shows the Japanese course on the ladders only while it is open to the learner, with no empty Japanese block before that (Sam, 24 Dec 2026: «Link them»)', () => {
    const ja = (id: string, open: boolean, ui: Lang = 'en') => conceptView(conceptById(id)!, ui, BASE, (c) => c === 'ms' || c === 'en' || open).blocks.find((b) => b.lang === 'ja');
    expect(ja('greetings-self', false)).toBeUndefined();
    expect(ja('greetings-self', true)!.rungs[0].lines[0]).toMatchObject({ app: 'ja/sedia/1', label: '🇯🇵 日本語 · Chapter 1 · はじめまして' });
    expect(ja('place-direction', true)!.rungs[1].lines.map((l) => l.app)).toEqual(['ja/latihan/c07/b']);
    // The passive and register are on the Japanese ladders since the question sets (Sam, 24 Dec 2026: «Link them»); mishaps came with chapters 12 and 16, the passive's A2 with 16 («Add both»).
    // Chapters from 19 on add theirs at B1 and above («yes both too», 29 Dec 2026).
    expect(ja('passive', true)!.rungs.map((r) => r.lines.map((l) => l.ptr).filter((p) => !/\/c(19|[2-5]\d)\//.test(p)).join())).toEqual(['', '#/ja/latihan/c16/b', 'focus:ja-passive@2', 'focus:ja-passive@3', 'focus:ja-passive@4']);
    expect(ja('mishaps-apology', false)).toBeUndefined();
    expect(ja('mishaps-apology', true)!.rungs[1].lines.map((l) => l.app)).toEqual(['ja/sedia/12', 'ja/latihan/c12/c', 'ja/sedia/16']);
    const item = (open: boolean) => conceptIndex('en', (c) => c === 'ms' || c === 'en' || open).find((c) => c.id === 'greetings-self')!;
    expect(item(false).langs).toEqual(['ms', 'en']);
    expect(item(true).langs).toEqual(['ms', 'en', 'ja']);
    expect([item(true).practised - item(false).practised, item(true).total - item(false).total]).toEqual([5, 5]);
    // Every chapter page and every drill step is on a ladder; Japanese rungs hold the course and Hanashishou's Japanese question sets.
    const all = new Set(CONCEPTS.flatMap((c) => Object.values(c.rungs.ja ?? {}).flat()).filter((x) => x !== 'GAP' && !x.startsWith('focus:ja-')));
    const want = drillPacks('ja').flatMap((p) => [`#/ja/sedia/${p.chapter}`, ...p.steps.map((s) => `#/ja/latihan/${p.id}/${s.id}`)]);
    expect([...all].sort()).toEqual(want.sort());
  });
  it('shows each kind of pointer as the brief says (one example each)', () => {
    const view = (id: string, ui: Lang = 'en') => conceptView(conceptById(id)!, ui, BASE, () => true);
    const line = (id: string, lang: 'ms' | 'en', level: string, ptr: string, ui: Lang = 'en') => view(id, ui).blocks.find((b) => b.lang === lang)!.rungs.find((r) => r.level === level)!.lines.find((l) => l.ptr === ptr)!;
    // Kata-Kata route, in the app
    expect(line('tense-aspect', 'ms', 'A1', '#/kala/ms/sudah')).toMatchObject({ app: 'kala/ms/sudah', label: expect.stringContaining('Sudah & Selalu') });
    // Tenses & Frequency (Sam, 12 Dec 2026): English rungs link the English side of Sudah & Selalu under its own name
    expect(line('tense-aspect', 'en', 'A1', '#/kala/en/past')).toMatchObject({ app: 'kala/en/past', label: expect.stringMatching(/^⏳ Tenses & Frequency · What happened/) });
    expect(line('frequency', 'en', 'A1', '#/kala/en/often')).toMatchObject({ app: 'kala/en/often', label: expect.stringContaining('Tenses & Frequency') });
    expect(line('time-dates', 'ms', 'A1', '#/nombor/hari')).toMatchObject({ app: 'nombor/hari', label: expect.stringContaining('Nombor & Masa') });
    // Warna & Saiz Level 2 (Sam, 9 Dec 2026, Journal 325): the in-app link is the three-segment route and the label says Level 2
    expect(line('comparison', 'ms', 'A1', '#/sifat/ms/abc')).toMatchObject({ app: 'sifat/ms/abc', label: expect.stringMatching(/Warna & Saiz · A·B·C/) });
    expect(line('describing', 'ms', 'A2', '#/sifat/ms/warna/2')).toMatchObject({ app: 'sifat/ms/warna/2', label: expect.stringMatching(/Warna & Saiz · .+ · Level 2/) });
    // Lanjutan (Sam, 12 Dec 2026): the trainer, then an Imbuhan part's description
    expect(line('describing', 'ms', 'B1', '#/lanjut/simpulan')).toMatchObject({ app: 'lanjut/simpulan', label: '🧩 Lanjutan · Simpulan Bahasa (idioms)' });
    expect(line('passive', 'ms', 'B1', '#/lanjut/imbuhan/di')).toMatchObject({ app: 'lanjut/imbuhan/di', label: expect.stringMatching(/^🧩 Lanjutan · Imbuhan \(affixes\) · The passive/) });
    expect(line('passive', 'ms', 'B1', '#/lanjut/imbuhan/di', 'ja').label).toMatch(/^🧩 発展（Lanjutan） · Imbuhan（接辞） · 受け身/);
    expect(line('ms-affixes', 'ms', 'B1', '#/lanjut/majmuk/eja')).toMatchObject({ app: 'lanjut/majmuk/eja', label: '🧩 Lanjutan · Kata Majmuk (compound words) · Ejaan kata majmuk' });
    expect(line('greetings-self', 'ms', 'B1', '#/lanjut/majmuk/orang', 'ja').label).toBe('🧩 発展（Lanjutan） · Kata Majmuk（複合語） · Orang dan keluarga');
    expect(line('register', 'ms', 'B1', '#/tahap3/2/laras')).toMatchObject({ app: 'tahap3/2/laras', label: '🎓 Tahap 3 · Bab 2 · Emel dan surat rasmi · Laras bahasa' });
    expect(line('linking', 'ms', 'B1', '#/tahap3/6')).toMatchObject({ app: 'tahap3/6', label: '🎓 Tahap 3 · Bab 6 · Pendapat dan perbincangan' });
    // Hanashishou's question sets carry their own names, in the interface language (Sam, 24 Dec 2026: «Link them»)
    expect(line('ms-affixes', 'ms', 'B1', 'focus:ms-change/cause@2').label).toBe('Hanashishou · Grammar round · Making something happen: -kan · band 2');
    expect(line('describing', 'en', 'B2', 'focus:describing@3', 'ja').label).toContain('Hanashishou');
    // Guru point and frames: «Chapter N» lines to Sedia Kelas chapter N
    expect(line('tense-aspect', 'ms', 'A1', 'g:c04-g06')).toEqual({ ptr: 'g:c04-g06', app: 'sedia/4', label: 'Chapter 4 · grammar point 6' });
    expect(line('tense-aspect', 'ms', 'A1', 'f:c04-f03..f06')).toEqual({ ptr: 'f:c04-f03..f06', app: 'sedia/4', label: 'Chapter 4 · sentence patterns 3 to 6' });
    // ⚡ stage to its stage route
    expect(line('tense-aspect', 'ms', 'A1', 'x04')).toEqual({ ptr: 'x04', app: 'sedia/4/x', label: 'Chapter 4 · ⚡ stage' });
    // Hanashishou: a link with the chip parameters, or text
    expect(line('tense-aspect', 'ms', 'B1', 'ep:office/standup_update')).toMatchObject({ hs: `${BASE}#/play/office/standup_update?target=ms&from=katakata&concept=tense-aspect&back=%23%2Fkonsep%2Ftense-aspect`, label: 'Hanashishou · Episode · office · standup update' });
    expect(line('tense-aspect', 'en', 'B1', 'focus:tenses/pp_ps@2').hs).toBe(`${BASE}#/focus/tenses?mode=2&topic=pp_ps&target=en&from=katakata&concept=tense-aspect&back=%23%2Fkonsep%2Ftense-aspect`);
    expect(line('tense-aspect', 'ms', 'B1', 'fw:present_past_future')).toEqual({ ptr: 'fw:present_past_future', label: 'Hanashishou · Framework · present past future', note: 'no page of its own' });
    expect(line('time-dates', 'ms', 'B1', 'lf:specifies_time').hs).toBeUndefined();
    // Japanese interface
    expect(line('tense-aspect', 'ms', 'A1', 'g:c04-g06', 'ja').label).toBe('第4課 · 文法ポイント 6');
  });
  it('writes nothing: the screens and their model never touch learner data', () => {
    for (const f of ['src/core/konsep.ts', 'src/core/pointers.mjs', 'src/views/konsep.ts']) {
      const src = readFileSync(join(root, f), 'utf8').replace(/\/\/.*$/gm, '');
      expect(src, f).not.toMatch(/core\/state|from '\.\/state'|saveNow|update\(|indexedDB|localStorage|core\/db/);
    }
  });
});

describe('every Kata-Kata link resolves to a real screen', () => {
  const links = new Set<string>();
  for (const c of CONCEPTS) for (const ui of UI) for (const b of conceptView(c, ui, BASE, () => true).blocks) for (const r of b.rungs) for (const l of r.lines) if (l.app) links.add(l.app);

  it('links to chapters, ⚡ stages and drill pages that exist, and a route the router knows', () => {
    expect(links.size).toBeGreaterThan(40);
    for (const app of links) {
      // «en/sedia/1» is a screen of the English course («ja/…» of the Japanese one): the router reads the course first, then the route inside it.
      const inCourse = /^(en|ja)\//.exec(app)?.[1];
      const [route, a, sub] = (inCourse ? app.slice(3) : app).split('/');
      expect(kk.top.has(route), `route ${route} in src/main.ts`).toBe(true);
      expect(resolvePointer('#/' + app, inCourse ?? (app.startsWith('kala/en/') ? 'en' : 'ms'), kk, hs), app).toEqual([]);
      if (route === 'sedia' && !inCourse) {
        expect(kk.chapters.has(Number(a)), `Kelas chapter ${a}`).toBe(true);
        if (sub === 'x') expect(kk.stretch.has(`x${String(a).padStart(2, '0')}`), `⚡ stage ${a}`).toBe(true);
      }
    }
  });
  it('the router has the konsep route', () => {
    expect(kk.top.has('konsep')).toBe(true);
  });
});

describe('«See the whole ladder» on the drill hubs', () => {
  const ids = (hub: Hub) => hubConcepts(hub).map((c) => c.id);
  it('lists the concepts whose Malay ladders list the drill route', () => {
    expect(ids('kala')).toEqual(['tense-aspect', 'frequency', 'time-dates']);
    expect(ids('nombor')).toEqual(['time-dates', 'numbers-quantity']);
    // Warna & Saiz: the four Level 2 pointers (Sam, 9 Dec 2026, Journal 325) on describing ms A2 list the drill.
    // and the A·B·C pack on comparison ms A1 (Sam, 12 Dec 2026, «Add it to the ladder»).
    expect(ids('sifat')).toEqual(['comparison', 'describing']);
    expect(CONCEPTS.find((c) => c.id === 'comparison')!.rungs.ms!.A1).toContain('#/sifat/ms/abc');
    expect(CONCEPTS.find((c) => c.id === 'describing')!.rungs.ms!.A2.filter((p) => p.startsWith('#/sifat/')))
      .toEqual(['#/sifat/ms/warna/2', '#/sifat/ms/saiz/2', '#/sifat/ms/susunan/2', '#/sifat/ms/yang/2']);
    // and the seven Level 1 parts on describing ms A1 (Sam, 11 Dec 2026, HANDOFF backlog item 7)
    expect(CONCEPTS.find((c) => c.id === 'describing')!.rungs.ms!.A1.filter((p) => p.startsWith('#/sifat/')))
      .toEqual(['warna', 'saiz', 'susunan', 'tidak', 'yang', 'rasa', 'perasaan'].map((p) => `#/sifat/ms/${p}`));
    for (const hub of ['kala', 'nombor', 'sifat'] as Hub[]) {
      for (const c of hubConcepts(hub)) {
        const base = `#/${HUB_ROUTE[hub]}`;
        expect(Object.values(c.rungs.ms!).flat().some((p) => p === base || p.startsWith(base + '/')), `${hub} ${c.id}`).toBe(true);
      }
    }
  });
  it('Lanjutan: Simpulan Bahasa and Imbuhan list the concepts whose Malay B1 rungs point at them (Sam, 12 Dec 2026, «Add the links»)', () => {
    expect(ids('simpulan')).toEqual(['describing']);
    expect(ids('imbuhan')).toEqual(['comparison', 'passive', 'mishaps-apology', 'ms-affixes', 'word-building', 'giving-lending']);
    // Without the patterns of the chapters from 19 on, which come after the trainers (Sam, 29 Dec 2026: «Yes, link it», and the later chapters).
    const b1 = (id: string) => CONCEPTS.find((c) => c.id === id)!.rungs.ms!.B1.filter((p) => !/^f:c(19|[2-3]\d)/.test(p));
    expect(b1('ms-affixes')).toEqual([...IMB_PARTS.map((p) => `#/lanjut/imbuhan/${p}`), '#/lanjut/majmuk/eja', '#/lanjut/majmuk/rapat', 'focus:ms-change/pairs@2', 'focus:ms-change/cause@2']);
    // Kata Majmuk at B1 (23 Dec 2026, Sam left the call to Claude): spelling sets on the affix ladder, places on place-direction, family on greetings-self
    expect(b1('place-direction')).toEqual(['lf:precise_landmark', '#/lanjut/majmuk/bandar', '#/lanjut/majmuk/rumah']);
    expect(b1('greetings-self')).toEqual(['ep:office/new_joiner', '#/lanjut/majmuk/orang']);
    expect(b1('comparison')).toEqual(['#/lanjut/imbuhan/ter']);
    expect(b1('passive')[0]).toBe('#/lanjut/imbuhan/di');
    expect(b1('mishaps-apology')[0]).toBe('#/lanjut/imbuhan/ter');
    expect(b1('describing')[0]).toBe('#/lanjut/simpulan');
    // Tahap 3 at B1 (Sam, 22 Dec 2026): Laras bahasa fills the register gap; single units on requests, linking, passive and time
    expect(b1('register')).toEqual([1, 2, 3, 4, 5, 6].map((n) => `#/tahap3/${n}/laras`));
    expect(b1('requests-politeness')).toContain('#/tahap3/2');
    expect(b1('linking')).toContain('#/tahap3/6');
    expect(b1('passive')).toEqual(expect.arrayContaining(['#/tahap3/2', '#/tahap3/3']));
    expect(b1('time-dates')).toContain('#/tahap3/1');
  });
  it('falls back to the drill\'s own concept only while concepts.json lists no pointer to the drill (Sebab & Kalau today; Warna & Saiz is listed since 9 Dec 2026, Lebih & Paling since 12 Dec 2026)', () => {
    for (const hub of ['sambung'] as Hub[]) {
      const base = `#/${HUB_ROUTE[hub]}`;
      const listed = CONCEPTS.filter((c) => Object.values(c.rungs.ms!).flat().some((p) => p === base || p.startsWith(base + '/')));
      expect(listed, `${hub}: concepts.json lists the drill, so the fallback is no longer needed`).toEqual([]);
      expect(ids(hub)).toEqual(HUB_FALLBACK[hub]);
      for (const id of ids(hub)) expect(conceptById(id)?.langs).toContain('ms');
    }
    expect(ids('banding')).toEqual(['comparison']);
    expect(ids('sambung')).toEqual(['linking']);
  });
  it('every hub gets at least one concept page that exists', () => {
    for (const hub of Object.keys(HUB_ROUTE) as Hub[]) expect(hubConcepts(hub).length, hub).toBeGreaterThan(0);
  });
});

describe('interface text', () => {
  it('every konsep.* key in English exists in Japanese; Malay has every one of them and passes the Malaysian-form check', () => {
    const e = Object.keys(en).filter((k) => k.startsWith('konsep.'));
    expect(e.length).toBeGreaterThan(20);
    expect(e.filter((k) => !(k in ja))).toEqual([]);
    const m = Object.keys(msUi).filter((k) => k.startsWith('konsep.'));
    expect(e.filter((k) => !m.includes(k))).toEqual([]);
    const texts = m.map((k) => (msUi as Record<string, string>)[k]);
    const r = new Checker().inspect(texts.map((text, i) => ({ unit: 'konsep-ui', chapter: null, source: `ui|${i}`, text, kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
  });
});
