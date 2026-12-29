// «What's next» (src/core/next.ts): every end screen leads to one related exercise, what went wrong and the next 🔥 first, and never round
// in a circle.
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import ms from '../../i18n/ms.json';
import { storyKey, storyOfChapter } from '../../src/core/cerita';
import { content, setCourse, srsKey } from '../../src/core/content';
import { setLang } from '../../src/core/i18n';
import { chapterSteps, forgetDone, ideaId, nextFor, noteDone, ofIdea, timesDone, workingChapter, type Finished } from '../../src/core/next';
import { checkpoints, dialogueKey, dialogueReplyIds, stretchPack } from '../../src/core/progress';
import { noteIdea, noteMiss } from '../../src/core/review';
import { buildKata, buildSedia } from '../../src/core/session';
import { defaultState, replaceState, state } from '../../src/core/state';
import type { AppState, SrsState } from '../../src/core/types';
import { conceptRoute } from '../../src/views/semak';

const known = (): SrsState => ({ ease: 2.5, interval: 10, reps: 3, due: Date.now() + 5 * 86_400_000, lapses: 0 });
const chapterOf = (n: number) => content.chapters.find((c) => c.chapter === n)!;
/** The class prep of a chapter done; `words` all its words too; `talk` its dialogue passed. */
function learn(s: AppState, n: number, o: { words?: boolean; talk?: boolean } = {}): AppState {
  const ch = chapterOf(n);
  for (const id of ch.sedia_kelas.cards) s.srs[srsKey(id)] = known();
  for (const f of ch.sedia_kelas.frames) s.frames[f] = { tries: 1, correct: 1 };
  if (o.words) for (const c of ch.cards) s.srs[srsKey(c.id)] = known();
  const total = dialogueReplyIds(n).length;
  if (o.talk && total) (s.dialogues ??= {})[dialogueKey(n)] = { best: total, total, plays: 1, last: '2026-12-29' };
  return s;
}
/** A learner of the course on screen. */
async function learner(build: (s: AppState) => void, course: 'ms' | 'en' | 'ja' = 'ms'): Promise<void> {
  setCourse(course);
  const s = defaultState();
  if (course !== 'ms') s.profile.course = course;
  build(s);
  await replaceState(s);
}

beforeEach(async () => {
  (globalThis as { document?: unknown }).document ??= { documentElement: {} };
  setLang('en');
  forgetDone();
  await learner(() => {});
});

describe("what's next: the order in a chapter", () => {
  it('class prep goes on while class words are left, then leads to the dialogue', async () => {
    await learner((s) => void (s.srs[srsKey(chapterOf(1).sedia_kelas.cards[0])] = known()));
    noteDone('prep:1');
    expect(nextFor({ kind: 'prep', id: 'prep:1', chapter: 1 })!.step).toMatchObject({ kind: 'prep', route: 'sedia/1/mula' });
    await learner((s) => void learn(s, 1));
    expect(nextFor({ kind: 'prep', id: 'prep:1', chapter: 1 })!.step).toMatchObject({ kind: 'dialogue', route: 'sedia/1/bual' });
  });

  it('a dialogue that did not pass is offered once more, then something else', async () => {
    await learner((s) => void learn(s, 1));
    const at: Finished = { kind: 'dialogue', id: 'dialogue:1', chapter: 1 };
    noteDone(at.id!);
    expect(nextFor(at)!.step.kind).toBe('dialogue');
    noteDone(at.id!);
    expect(nextFor(at)!.step.kind).toBe('words');
  });

  it('words and drills take turns', async () => {
    await learner((s) => void learn(s, 4, { talk: true }));
    expect(nextFor({ kind: 'dialogue', id: 'dialogue:4', chapter: 4 })!.step.kind).toBe('words');
    const drill = nextFor({ kind: 'words', id: 'words:4', chapter: 4 })!.step;
    expect(drill.kind).toBe('idea');
    noteDone(drill.id);
    expect(nextFor(ofIdea(drill.concept!))!.step.kind).toBe('words');
  });

  it('an idea that was missed comes before everything else, but not straight after its own round', async () => {
    await learner((s) => {
      learn(s, 4);
      noteMiss(s, 'kala:ms:akan:x', 'kala');
    });
    expect(nextFor({ kind: 'prep', id: 'prep:4', chapter: 4 })!.step).toMatchObject({ kind: 'idea', concept: 'kala:ms:akan', level: 'weak' });
    noteDone(ideaId('kala:ms:akan'));
    expect(nextFor(ofIdea('kala:ms:akan'))!.step.id).not.toBe(ideaId('kala:ms:akan'));
  });

  it('after a game with no chapter, ideas that wait for another try come first, once', async () => {
    await learner((s) => {
      learn(s, 4);
      noteMiss(s, 'kala:ms:akan:x', 'kala');
    });
    expect(nextFor({ kind: 'laju' })!.step).toMatchObject({ kind: 'review', route: 'semak', left: 1 });
    noteDone('review');
    expect(nextFor({ kind: 'laju' })!.step.kind).not.toBe('review');
  });
});

describe("what's next: a chapter that is complete", () => {
  it('says so, and still offers what is left of it before leading out', async () => {
    await learner((s) => void learn(s, 1, { words: true, talk: true }));
    expect(checkpoints(1).every((c) => c.lit)).toBe(true);
    const up = nextFor({ kind: 'words', id: 'words:1', chapter: 1 })!;
    expect(up).toMatchObject({ complete: true, leaving: false });
    expect(['idea', 'story', 'stretch']).toContain(up.step.kind);
  });

  /** Everything of a chapter done: its words, dialogue, ideas, story and ⚡. */
  const finish = (s: AppState, n: number) => {
    learn(s, n, { words: true, talk: true });
    for (const i of chapterSteps(n, s).filter((x) => x.concept)) for (let k = 0; k < 6; k++) noteIdea(s, `${i.concept}:x${k}`, true);
    const story = storyOfChapter(n);
    if (story) (s.cerita ??= {})[storyKey(story)] = { best: 1, total: 1, plays: 1 };
    const x = stretchPack(n);
    if (!x) return;
    for (const c of x.cards) s.srs[srsKey(c.id)] = known();
    for (const f of x.frames) s.frames[f.id] = { tries: 1, correct: 1 };
    s.dialogues![dialogueKey(n, true)] = { best: 99, total: 99, plays: 1, last: '' };
  };

  it('with nothing left, leads to the next chapter, and after three to their revision', async () => {
    await learner((s) => finish(s, 1));
    // The ideas are counted for the learner on screen.
    expect(chapterSteps(1).filter((x) => x.open)).toEqual([]);
    expect(nextFor({ kind: 'story', id: 'story:c01', chapter: 1 })).toMatchObject({ complete: true, leaving: true, step: { kind: 'chapter', chapter: 2, route: 'sedia/2' } });
    const s = structuredClone(state);
    await replaceState(s);
    finish(state, 2);
    finish(state, 3);
    expect(nextFor({ kind: 'story', id: 'story:c03', chapter: 3 })!.step).toMatchObject({ kind: 'revise', route: 'kaji/1-3' });
    noteDone('revise:1-3');
    expect(nextFor({ kind: 'story', id: 'story:c03', chapter: 3 })!.step).toMatchObject({ kind: 'chapter', chapter: 4 });
    // Back in chapter 1, the way on is the first chapter that is not complete.
    expect(nextFor({ kind: 'story', id: 'story:c01', chapter: 1 })!.step).toMatchObject({ kind: 'chapter', chapter: 4 });
  });

  it('after the last chapter of a course: revision of everything', async () => {
    const last = content.chapters[content.chapters.length - 1].chapter;
    await learner((s) => finish(s, last));
    noteDone(`revise:${last - 2}-${last}`);
    for (const x of chapterSteps(last).filter((y) => y.open)) noteDone(x.id);
    expect(nextFor({ kind: 'story', chapter: last })!.step.kind).toBe('revise-all');
  });
});

describe("what's next: never round in a circle", () => {
  it.each([['ms', 4], ['ms', 9], ['ms', 19], ['en', 3], ['en', 20], ['ja', 5], ['ja', 40]] as const)('%s chapter %i: following the button always gets out of the chapter', async (course, n) => {
    await learner((s) => void learn(s, n), course);
    let at: Finished = { kind: 'prep', id: `prep:${n}`, chapter: n };
    const seen: string[] = [];
    for (let i = 0; i < 80; i++) {
      noteDone(at.id!);
      const up = nextFor(at)!;
      if (up.leaving) return expect(seen.length).toBeGreaterThan(3);
      const s = up.step;
      expect(s.chapter).toBe(n);
      // The same step comes twice at most, however badly it goes (words that bring new ones aside).
      expect(timesDone(s.id)).toBeLessThan(s.kind === 'words' ? 80 : 2);
      expect(s.concept ? conceptRoute(s.concept) : s.route, s.id).toBeTruthy();
      seen.push(s.id);
      // The learner meets the words of the run and gets them wrong.
      if (s.kind === 'words') for (const x of buildKata(n).steps) if (x.kind === 'intro') state.srs[srsKey(x.cardId)] = { ...known(), reps: 0, interval: 0 };
      at = { kind: s.kind, id: s.id, chapter: n };
    }
    throw new Error('never left: ' + seen.join(' '));
  });

  it('a learner of another course is not moved to Malay by a Malay trainer', async () => {
    await learner(() => {}, 'en');
    setCourse('ms');
    expect(nextFor(ofIdea('kala:ms:sudah'))).toBeNull();
  });

  it('a trainer never leads past the chapter the learner is on', async () => {
    await learner(() => {});
    expect(workingChapter(4)).toBe(1);
    expect(nextFor(ofIdea('nombor:nombor'))!.chapter).toBe(1);
  });

  it('what one learner did does not count for another', async () => {
    noteDone('read:1');
    await learner((s) => void (s.createdAt = '2020-01-01T00:00:00Z'));
    expect(timesDone('read:1')).toBe(0);
  });
});

describe("what's next: the words session and the texts", () => {
  it('brings words of the chapter beyond the class words, and patterns', async () => {
    await learner((s) => void learn(s, 4));
    const s = buildKata(4);
    const core = new Set(chapterOf(4).sedia_kelas.cards.map(srsKey));
    const intro = s.steps.flatMap((x) => (x.kind === 'intro' ? [x.cardId] : []));
    expect(s).toMatchObject({ kind: 'kata', chapter: 4 });
    expect(intro).toHaveLength(8);
    expect(intro.every((id) => !core.has(id))).toBe(true);
    expect(s.steps.filter((x) => x.kind === 'susun')).toHaveLength(2);
    expect(buildSedia(4).kind).toBe('sedia');
  });

  it('every string is there in the three languages', () => {
    const keys = Object.keys(en).filter((k) => k.startsWith('next.'));
    expect(keys.length).toBeGreaterThan(15);
    for (const l of [en, ja, ms] as Array<Record<string, string>>)
      for (const k of keys) {
        expect(l[k], k).toBeTruthy();
        expect([...l[k].matchAll(/\{\w+\}/g)].map((m) => m[0]).sort(), k).toEqual([...(en as Record<string, string>)[k].matchAll(/\{\w+\}/g)].map((m) => m[0]).sort());
      }
  });
});
