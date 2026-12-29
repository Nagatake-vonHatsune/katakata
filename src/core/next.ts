// What to do next (Sam, 29 Dec 2026: «say the user me or student finishes chapter the end screen will prompt them to continue with another
// related exercise»). Every end screen asks `nextFor` for one step to go on with. It stays in the chapter that was just practised until
// nothing is left there, then says so and leads on. What went wrong comes first, then what lights the next 🔥, then the rest of the
// chapter (its drills, its text, its story, ⚡), one kind after another so that words and drills take turns.
//
// Never round in a circle: a step done since the app was opened is not offered again (`noteDone`, memory only: nothing is saved, so
// a class run leaves no trace), except class prep and the chapter's words, which bring other words each time.
// Pure apart from that memory and the default learner `state`. The screens' side (names, buttons) is src/views/next.ts.
// `chapterSteps` lists everything a chapter has, for any screen that wants related exercises (the class button).
import { passageFor } from './bacaan';
import { storyOfChapter, storyRecord } from './cerita';
import { content, srsKey } from './content';
import { course, savedCourse } from './course';
import { conceptChapter, ideaSources, isFinished, kajiRecord, stageStretches, type Stretch } from './kaji';
import { checkpoints, currentChapter, dialogueReplyIds, stretchOpen, stretchProgress } from './progress';
import { dueConcepts, ideaLevel, inCourse, type IdeaLevel } from './review';
import { stretchReplyIds } from './session';
import { isKnown } from './srs';
import { state } from './state';
import { isTeacherMode } from './teacher';
import type { AppState } from './types';

/** What a step is. `idea` is a drill of one idea (a trainer part, a drill step); `review` is «Practise again». */
export type NextKind = 'prep' | 'dialogue' | 'words' | 'idea' | 'read' | 'story' | 'stretch' | 'stretch-dialogue' | 'review' | 'revise' | 'revise-all' | 'chapter';

export interface NextStep {
  kind: NextKind;
  /** The step's name in the «done» memory: «dialogue:4», «idea:kala:ms:sudah». */
  id: string;
  /** Its screen, inside the course on screen. An idea has none: its trainer's address comes from its concept (views/semak.ts). */
  route: string;
  chapter: number;
  concept?: string;
  level?: IdeaLevel;
  /** A story's title, or the chapters of a revision. */
  name?: string;
  chapters?: number[];
  /** Words (or replies) still to go, where the step counts them. */
  left?: number;
}

/** What was just finished: its kind (any word; the ones above take turns), its id, and its chapter where it has one. */
export interface Finished {
  kind: string;
  id?: string;
  chapter?: number;
}

export interface NextUp {
  step: NextStep;
  chapter: number;
  /** Every 🔥 of the chapter is lit. */
  complete: boolean;
  /** Nothing of the chapter is left to offer now, so the step leads out of it. */
  leaving: boolean;
}

// ---------------------------------------------------------------- the memory

/** Runs of a step since the app was opened, by learner and course. */
const runs = new Map<string, number>();
const key = (id: string, s: AppState): string => `${s.createdAt}|${course}|${id}`;
export function noteDone(id: string, s: AppState = state): void {
  runs.set(key(id, s), (runs.get(key(id, s)) ?? 0) + 1);
}
export const timesDone = (id: string, s: AppState = state): number => runs.get(key(id, s)) ?? 0;
/** Forget what was done (tests). */
export const forgetDone = (): void => runs.clear();

export const ideaId = (concept: string): string => `idea:${concept}`;

// ---------------------------------------------------------------- a chapter's steps

/** Runs of a step that lights a 🔥 before something else is offered: a dialogue not passed, words that will not stay. */
const TRIES = 2;

/** Words of a chapter (class words, or all of them) that are not known: the ones not met yet, and all of them. */
function wordsLeft(ids: string[], s: AppState): { unseen: number; left: number } {
  const all = [...new Set(ids.map(srsKey))];
  return { unseen: all.filter((id) => !s.srs[id]).length, left: all.filter((id) => !isKnown(s.srs[id])).length };
}

/** The learner's chapter as the trainers count it: a drill of a later chapter is still closed. */
const reach = (s: AppState): number => (isTeacherMode() ? Infinity : currentChapter(s));

/** Everything a chapter has to practise, in the order to do it in; `open` is false for what is done, or done enough for now. */
export function chapterSteps(chapter: number, s: AppState = state): Array<NextStep & { open: boolean }> {
  const ch = content.chapters.find((c) => c.chapter === chapter);
  if (!ch) return [];
  const cps = checkpoints(chapter, s);
  const lit = (kind: string): boolean => cps.find((c) => c.kind === kind)?.lit ?? true;
  const complete = cps.length > 0 && cps.every((c) => c.lit);
  const once = (id: string): boolean => timesDone(id, s) === 0;
  const out: Array<NextStep & { open: boolean }> = [];
  const add = (step: Omit<NextStep, 'chapter'>, open: boolean): void => void out.push({ ...step, chapter, open });

  const ideas = chapter <= reach(s) ? ideaSources([chapter]).map(({ concept }) => ({ concept, level: ideaLevel(concept, s) })) : [];
  const idea = (i: { concept: string; level: IdeaLevel }, open: boolean): void => add({ kind: 'idea', id: ideaId(i.concept), route: '', concept: i.concept, level: i.level }, open && once(ideaId(i.concept)));
  // What went wrong.
  ideas.filter((i) => i.level === 'weak').forEach((i) => idea(i, true));
  // What lights the next 🔥.
  const prep = wordsLeft(ch.sedia_kelas.cards, s);
  add({ kind: 'prep', id: `prep:${chapter}`, route: `sedia/${chapter}/mula`, left: prep.left }, !lit('ready') && (prep.unseen > 0 || timesDone(`prep:${chapter}`, s) < TRIES));
  const replies = dialogueReplyIds(chapter).length;
  if (replies) add({ kind: 'dialogue', id: `dialogue:${chapter}`, route: `sedia/${chapter}/bual` }, !lit('dialogue') && timesDone(`dialogue:${chapter}`, s) < TRIES);
  const words = wordsLeft(ch.cards.map((c) => c.id), s);
  if (ch.cards.length) add({ kind: 'words', id: `words:${chapter}`, route: `sedia/${chapter}/kata`, left: words.left }, !lit('chapter') && (words.unseen > 0 || timesDone(`words:${chapter}`, s) < TRIES));
  // The rest of the chapter.
  ideas.filter((i) => i.level === 'new' || i.level === 'learning').forEach((i) => idea(i, true));
  // Reading a text is not recorded: it is offered until the chapter's story is read or the chapter is complete.
  const story = storyOfChapter(chapter);
  const storyLeft = !!story && !storyRecord(s, story);
  if (passageFor(chapter)) add({ kind: 'read', id: `read:${chapter}`, route: `bacaan/${chapter}` }, !complete && (storyLeft || !story) && once(`read:${chapter}`));
  if (story) add({ kind: 'story', id: `story:${story.id}`, route: `cerita/${story.id}`, name: story.title.text }, storyLeft && once(`story:${story.id}`));
  if (passageFor(chapter, course, 2)) add({ kind: 'read', id: `read:${chapter}:2`, route: `bacaan/${chapter}/2` }, !complete && once(`read:${chapter}:2`));
  // ⚡, once every 🔥 is lit.
  if (stretchOpen(chapter, s)) {
    const p = stretchProgress(chapter, s);
    const cards = p.known < p.total || p.framesBuilt < p.framesTotal;
    add({ kind: 'stretch', id: `stretch:${chapter}`, route: `sedia/${chapter}/x/mula` }, cards && timesDone(`stretch:${chapter}`, s) < TRIES);
    if (stretchReplyIds(chapter).length) add({ kind: 'stretch-dialogue', id: `stretch-dialogue:${chapter}`, route: `sedia/${chapter}/x/bual` }, !p.dialogue.passed && once(`stretch-dialogue:${chapter}`));
  }
  return out;
}

const done = (chapter: number, s: AppState): boolean => {
  const cps = checkpoints(chapter, s);
  return cps.length > 0 && cps.every((c) => c.lit);
};

/** Out of a chapter: the revision its block of three opened, then the next chapter that is not complete, then revision of everything. */
function onward(chapter: number, s: AppState): NextStep {
  const block: Stretch | undefined = stageStretches().flatMap((g) => g.list).find((x) => x.kind === 'block' && x.chapters.includes(chapter));
  if (block && done(chapter, s) && block.chapters.every((n) => isFinished(n, s, false)) && !kajiRecord(block, s) && !timesDone(`revise:${block.id}`, s))
    return { kind: 'revise', id: `revise:${block.id}`, route: `kaji/${block.id}`, chapter, chapters: block.chapters };
  const after = content.chapters.filter((c) => c.chapter > chapter);
  const to = after.find((c) => !done(c.chapter, s)) ?? null;
  if (to) return { kind: 'chapter', id: `chapter:${to.chapter}`, route: `sedia/${to.chapter}`, chapter: to.chapter };
  return { kind: 'revise-all', id: 'revise:all', route: 'kaji/all', chapter };
}

/** The chapter to go on in after something that belongs to `chapter` (or to none): never one the learner has not reached. */
export function workingChapter(chapter?: number, s: AppState = state): number {
  const now = currentChapter(s);
  return chapter && content.chapters.some((c) => c.chapter === chapter) ? Math.min(chapter, Math.max(now, 1)) : now;
}

/**
 * The step to go on with after `at`, or null where the screen belongs to another course than the learner's (a Malay trainer opened from
 * the English course): nothing there should move the learner to another course.
 */
export function nextFor(at: Finished, s: AppState = state): NextUp | null {
  if (!content.chapters.length || savedCourse(s) !== course) return null;
  // The chapter's own screens name their chapter, reached or not; a trainer or a game goes on where the learner is.
  const own = ['prep', 'dialogue', 'words', 'read', 'story', 'stretch', 'stretch-dialogue', 'susun', 'speak', 'revise'].includes(at.kind);
  const chapter = own && at.chapter ? at.chapter : workingChapter(at.chapter, s);
  const complete = done(chapter, s);
  // After something with no chapter of its own, ideas that wait for another try come before new work.
  if (!at.chapter && at.kind !== 'review' && !timesDone('review', s) && dueConcepts(s).some(inCourse))
    return { step: { kind: 'review', id: 'review', route: 'semak', chapter, left: dueConcepts(s).filter(inCourse).length }, chapter, complete, leaving: false };
  const open = chapterSteps(chapter, s).filter((x) => x.open);
  // What lights the 🔥 that was just missed comes first; otherwise another kind than the one just done, so that kinds take turns.
  const step =
    open.find((x) => x.kind === at.kind && (x.kind === 'prep' || x.kind === 'dialogue')) ??
    open.find((x) => x.kind !== at.kind) ??
    open[0];
  return step ? { step, chapter, complete, leaving: false } : { step: onward(chapter, s), chapter, complete, leaving: true };
}

/** What a finished round of an idea is, for `nextFor`. */
export const ofIdea = (concept: string): Finished => ({ kind: 'idea', id: ideaId(concept), chapter: conceptChapter(concept) ?? undefined });
