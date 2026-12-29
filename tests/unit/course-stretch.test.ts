// The ⚡ stage of a course in another language (Sam, 29 Dec 2026: «Yes, both»): content/<lang>/stretch/xNN.json, read by readPack into the
// same stage the Malay ⚡ screens use. It opens on the course's own flames, keeps its words out of the chapter, saves under its own
// key, and is part of the game room and the class activities.
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { activities, buildSlides } from '../../src/core/classroom';
import { content, contentFor, courseContent, setCourse, srsKey } from '../../src/core/content';
import { chapterProgress, checkpoints, dialogueKey, dialogueReplyIds, recordDialogue, stretchOpen, stretchProgress, stretchSoon } from '../../src/core/progress';
import { buildSedia, buildStretch, buildStretchDialogue, buildToday, replyOptions, stretchReplyIds } from '../../src/core/session';
import { plain } from '../../src/core/ja';
import { Rating, review } from '../../src/core/srs';
import { defaultState, replaceState } from '../../src/core/state';
import type { AppState } from '../../src/core/types';
import { variants } from '../../src/core/susun';
import { bankTiles, tiles } from '../../src/games/susun-ayat';

const known = () => ({ ...review(undefined, Rating.Good), last: Date.now() });
const english = contentFor('en');

/** A learner who lit every flame of a chapter of the course now open. */
function finished(chapter: number): AppState {
  const s = defaultState();
  const ch = content.chapters.find((c) => c.chapter === chapter)!;
  for (const id of [...ch.sedia_kelas.cards, ...ch.cards.map((c) => c.id)]) s.srs[srsKey(id)] = known();
  for (const f of ch.sedia_kelas.frames) s.frames[f] = { tries: 1, correct: 1 };
  const n = dialogueReplyIds(chapter).length;
  recordDialogue(s, dialogueKey(chapter), n, n);
  return s;
}

beforeEach(async () => {
  await replaceState(defaultState());
  setCourse('en');
});
afterEach(() => setCourse('ms'));

describe('⚡ in the English course', () => {
  it('has a stage for chapters 1 to 18, each with words, patterns and a dialogue of its own', () => {
    expect(english.stretch.map((x) => x.chapter)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    for (const x of english.stretch) {
      expect(x.title, x.id).toEqual(english.chapters[x.chapter - 1].title);
      expect(x.cards.length, x.id).toBeGreaterThanOrEqual(20);
      expect(x.frames, x.id).toHaveLength(6);
      expect(stretchReplyIds(x.chapter).length, x.id).toBeGreaterThanOrEqual(3);
      for (const c of x.cards) expect(courseContent('ms').cards.has(c.id), c.id).toBe(false);
    }
  });

  it('asks every pattern with three sentences, and a decoy that belongs to none of them', () => {
    for (const x of english.stretch)
      for (const f of x.frames) {
        const own = variants(f);
        expect(own.length, f.id).toBeGreaterThanOrEqual(3);
        expect(new Set(own.map((v) => v.ms)).size, f.id).toBe(own.length);
        for (const v of own) {
          const words = tiles(v.ms).map((w) => w.toLowerCase().replace(/[.,!?]+$/, ''));
          for (const d of f.decoys!) expect(words, `${f.id} «${v.ms}»`).not.toContain(d.toLowerCase());
          expect(bankTiles(v.ms, f.decoys)).toHaveLength(words.length + f.decoys!.length);
        }
      }
  });

  it('gives every reply two wrong ones, each with a reason in the three languages', () => {
    for (const x of english.stretch)
      for (const id of stretchReplyIds(x.chapter)) {
        const r = replyOptions(id);
        expect(r.options, id).toHaveLength(3);
        for (const o of r.options.filter((o) => !o.correct)) expect([o.why, !!o.en, !!o.ja, !!o.my], `${id} «${o.ms}»`).toEqual([true, true, true, true]);
      }
  });

  it('opens on the English flames only, and the chapters after 18 still say «⚡ soon»', () => {
    const s = finished(4);
    expect(checkpoints(4, s).every((c) => c.lit)).toBe(true);
    expect([stretchOpen(4, defaultState()), stretchOpen(4, s), stretchSoon(4, s)]).toEqual([false, true, false]);
    expect(stretchSoon(19, finished(19))).toBe(true);
    setCourse('ms');
    expect(stretchOpen(4, s)).toBe(false);
  });

  it('keeps its words out of the class prep, the chapter count and today until the learner is there', () => {
    const ids = new Set(english.stretch.flatMap((x) => x.cards.map((c) => c.id)));
    const s = defaultState();
    const before = chapterProgress(4, s);
    for (const c of english.stretch[3].cards) s.srs[srsKey(c.id)] = known();
    expect(chapterProgress(4, s)).toEqual(before);
    for (const run of [buildToday(defaultState()), buildSedia(4, defaultState())]) expect(run.steps.some((x) => 'cardId' in x && ids.has(x.cardId))).toBe(false);
  });

  it('a run meets eight new words, builds two patterns and asks three replies; done needs all of it, under its own key', () => {
    const s = finished(4);
    const run = buildStretch(4, s);
    expect(run.steps.filter((x) => x.kind === 'intro')).toHaveLength(8);
    expect(run.steps.filter((x) => x.kind === 'susun').map((x) => (x as { frameId: string }).frameId.startsWith('en-x04-f'))).toEqual([true, true]);
    expect(run.steps.filter((x) => x.kind === 'reply')).toHaveLength(3);
    const x = english.stretch[3];
    for (const c of x.cards) s.srs[srsKey(c.id)] = known();
    for (const f of x.frames) s.frames[f.id] = { tries: 1, correct: 1 };
    expect(stretchProgress(4, s)).toMatchObject({ known: x.cards.length, total: x.cards.length, framesBuilt: 6, framesTotal: 6, done: false });
    const n = stretchReplyIds(4).length;
    recordDialogue(s, 'x04', n, n);
    expect(stretchProgress(4, s).done).toBe(false);
    recordDialogue(s, 'en:x04', n, n);
    expect(stretchProgress(4, s).done).toBe(true);
    expect(buildStretchDialogue(4).steps).toHaveLength(n);
  });

  it('gives the class its ⚡ activities', () => {
    for (const x of english.stretch) {
      const source = { kind: 'chapter', chapter: x.chapter } as const;
      const own = activities(source).filter((a) => a.id.startsWith('x') && a.count);
      expect(own.length, x.id).toBeGreaterThanOrEqual(2);
      for (const a of own) expect(buildSlides(source, a.id).length, `${x.id} ${a.id}`).toBeGreaterThan(0);
    }
  });
});

// The Japanese course's own stages (same day, after its chapters 19 to 54): the shared engine is tested above, so only what Japanese changes.
describe('⚡ in the Japanese course', () => {
  const japanese = contentFor('ja');
  beforeEach(() => setCourse('ja'));

  it('has a stage for chapters 1 to 18, each with words, patterns and a dialogue of its own', () => {
    expect(japanese.stretch.map((x) => x.chapter)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    for (const x of japanese.stretch) {
      expect(x.title, x.id).toEqual(japanese.chapters[x.chapter - 1].title);
      expect(x.cards.length, x.id).toBeGreaterThanOrEqual(20);
      expect(x.frames, x.id).toHaveLength(6);
      expect(stretchReplyIds(x.chapter).length, x.id).toBeGreaterThanOrEqual(3);
    }
  });

  it('cuts the tiles at every particle, and no decoy is a tile of the sentence', () => {
    for (const x of japanese.stretch)
      for (const f of x.frames) {
        const own = variants(f);
        expect(own.length, f.id).toBeGreaterThanOrEqual(3);
        for (const v of own) {
          const words = tiles(v.ms).map((w) => plain(w).replace(/[。、？！]+$/, ''));
          expect(words.length, `${f.id} «${v.ms}»`).toBeGreaterThan(1);
          for (const d of f.decoys!) expect(words, `${f.id} «${v.ms}»`).not.toContain(plain(d));
          expect(bankTiles(v.ms, f.decoys)).toHaveLength(words.length + f.decoys!.length);
        }
      }
  });

  it('gives every reply two wrong ones, each with a reason in the three languages', () => {
    for (const x of japanese.stretch)
      for (const id of stretchReplyIds(x.chapter)) {
        const r = replyOptions(id);
        expect(r.options, id).toHaveLength(3);
        for (const o of r.options.filter((o) => !o.correct)) expect([o.why, !!o.en, !!o.ja, !!o.my], `${id} «${o.ms}»`).toEqual([true, true, true, true]);
      }
  });

  it('opens on the Japanese flames, saves under its own key, and the chapters after 18 still say «⚡ soon»', () => {
    const s = finished(4);
    expect([stretchOpen(4, defaultState()), stretchOpen(4, s), stretchSoon(19, finished(19))]).toEqual([false, true, true]);
    expect(buildStretch(4, s).steps.filter((x) => x.kind === 'reply')).toHaveLength(3);
    const x = japanese.stretch[3];
    for (const c of x.cards) s.srs[srsKey(c.id)] = known();
    for (const f of x.frames) s.frames[f.id] = { tries: 1, correct: 1 };
    const n = stretchReplyIds(4).length;
    recordDialogue(s, 'en:x04', n, n);
    expect(stretchProgress(4, s).done).toBe(false);
    recordDialogue(s, 'ja:x04', n, n);
    expect(stretchProgress(4, s).done).toBe(true);
  });
});
