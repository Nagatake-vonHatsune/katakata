// Ulang kaji: revision (Sam, 24 Dec 2026: after the chapters «they effectively have new game plus which is the drills and practices etc so
// that the app can still serve as a revision tool and the concept refining»). A learner picks a stretch of chapters they have finished
// (three chapters, a whole stage, or everything so far) and goes over it at three levels: see the word, say the word, hear the word. Each
// level has mixed practice (a session, session.ts) and a test (ujian.ts); 80 % passes the level and opens the next one. Everything is drawn
// from what the chapters already hold (cards, patterns, dialogues, readings, drills), so a new chapter needs nothing here, in any course.
// Pure apart from the default learner `state`; the one thing saved is `recordKaji` (state.kaji), and the ideas trail of review.ts.
import { BANDING_CHAPTER } from './banding';
import { bandingLevel2, BANDING_L2_CHAPTER } from './banding2';
import { build, passageFor, type ShownLine, type ShownQuestion } from './bacaan';
import { content, gloss, srsKey, support } from './content';
import { course, coursePrefix, type Course } from './course';
import { freshPick } from './fresh';
import { getLang, t } from './i18n';
import { kalaLevel2, KALA_CHAPTER, L2_PART_CHAPTER as KALA_L2, type KalaPart } from './kala';
import { conceptDrill } from './latihan';
import { checkpoints, dialogueReplyIds, stretchOpen, stretchPack } from './progress';
import { dueConcepts, ideaLevel, inCourse, missedItems, type IdeaLevel } from './review';
import { PART_CHAPTER as SAMBUNG_L1, type SambungPart } from './sambung';
import { sambungLevel2, SAMBUNG_L2_CHAPTER } from './sambung2';
import { distractors, replyOptions, stretchReplyIds, type Session, type Step } from './session';
import { L2_PART_CHAPTER as SIFAT_L2, SIFAT_CHAPTER, sifatLevel, sifatLevel2, type SifatPart } from './sifat';
import { conceptSilap } from './silap';
import { isDue, isKnown, weakness } from './srs';
import { state } from './state';
import { isTeacherMode } from './teacher';
import type { AppState, Card, KajiRecord } from './types';
import { buildUjian, courseSources, silapSources, ujianSources, type Rng, type UjianQuestion, type UjianSource } from './ujian';
import { shuffle } from './ui';

// ---------------------------------------------------------------- stretches of chapters

/** The stages of each course (the zero-to-N2 plan): elementary in two halves, then B1 and B2. */
export const STAGES: Record<Course, Array<[number, number]>> = {
  ms: [[1, 9], [10, 18], [19, 30], [31, 36]],
  en: [[1, 9], [10, 18], [19, 30], [31, 36]],
  ja: [[1, 9], [10, 18], [19, 36], [37, 54]],
};
/** Chapters in a short stretch. */
export const BLOCK = 3;

export interface Stretch {
  /** «1-3», «1-9» or «all»; also its address. */
  id: string;
  kind: 'block' | 'stage' | 'all';
  chapters: number[];
}

/** The stretches whose chapters are all in the course on screen, stage by stage: its blocks of three, then the stage as a whole. */
export function stageStretches(): Array<{ from: number; to: number; list: Stretch[] }> {
  const have = new Set(content.chapters.map((c) => c.chapter));
  const span = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const out: Array<{ from: number; to: number; list: Stretch[] }> = [];
  for (const [from, to] of STAGES[course]) {
    const list: Stretch[] = [];
    for (let a = from; a <= to; a += BLOCK) list.push({ id: `${a}-${a + BLOCK - 1}`, kind: 'block', chapters: span(a, a + BLOCK - 1) });
    list.push({ id: `${from}-${to}`, kind: 'stage', chapters: span(from, to) });
    const whole = list.filter((x) => x.chapters.every((n) => have.has(n)));
    if (whole.length) out.push({ from, to, list: whole });
  }
  return out;
}

/** A chapter is finished, for revision, when its class prep is done (the first 🔥, which stays lit). In teacher mode every chapter is. */
export function isFinished(chapter: number, s: AppState = state, teacherOn = isTeacherMode()): boolean {
  return teacherOn || !!checkpoints(chapter, s).find((c) => c.kind === 'ready')?.lit;
}
export const finishedChapters = (s: AppState = state): number[] => content.chapters.map((c) => c.chapter).filter((n) => isFinished(n, s));
export const unfinished = (x: Stretch, s: AppState = state): number[] => x.chapters.filter((n) => !isFinished(n, s));

/** The stretch behind an address, if the learner can open it. */
export function stretchOf(id: string | undefined, s: AppState = state): Stretch | null {
  if (id === 'all') {
    const chapters = finishedChapters(s);
    return chapters.length ? { id: 'all', kind: 'all', chapters } : null;
  }
  const x = stageStretches().flatMap((g) => g.list).find((y) => y.id === id);
  return x && !unfinished(x, s).length ? x : null;
}
/** The finished block of three that a chapter is in. */
export function blockOf(chapter: number, s: AppState = state): Stretch | null {
  const x = stageStretches().flatMap((g) => g.list).find((y) => y.kind === 'block' && y.chapters.includes(chapter));
  return x && !unfinished(x, s).length ? x : null;
}

// ---------------------------------------------------------------- levels and tests taken

export type KajiLevel = 1 | 2 | 3;
export const KAJI_LEVELS: KajiLevel[] = [1, 2, 3];
/** Per cent right that passes a level. */
export const KAJI_PASS = 80;

const keyOf = (x: Stretch): string => coursePrefix() + x.id;
export const kajiRecord = (x: Stretch, s: AppState = state): KajiRecord | undefined => s.kaji?.[keyOf(x)];

/** How many levels are passed, counted from level 1 up. */
export function levelsPassed(x: Stretch, s: AppState = state): 0 | KajiLevel {
  const best = kajiRecord(x, s)?.best ?? {};
  let n: 0 | KajiLevel = 0;
  for (const l of KAJI_LEVELS) {
    if ((best[l] ?? 0) < KAJI_PASS) break;
    n = l;
  }
  return n;
}
/** The highest level open: the one after the last passed. «Everything so far» grows with every chapter, so it keeps no levels: all are open. */
export function levelOpen(x: Stretch, s: AppState = state, teacherOn = isTeacherMode()): KajiLevel {
  return x.kind === 'all' || teacherOn ? 3 : (Math.min(3, levelsPassed(x, s) + 1) as KajiLevel);
}

export interface KajiResult {
  pct: number;
  passed: boolean;
  /** The level this test opened, when it was passed for the first time and there is one. */
  opened: KajiLevel | null;
}
export const neededFor = (total: number): number => Math.ceil((total * KAJI_PASS) / 100);

/** Note a test in a learner (none for «everything so far»). */
export function recordKaji(s: AppState, x: Stretch, level: KajiLevel, right: number, total: number, now = new Date()): KajiResult {
  const passed = total > 0 && right >= neededFor(total);
  // A pass is never shown under 80 because of rounding, and a miss never at 80.
  const pct = total ? (passed ? Math.max(KAJI_PASS, Math.round((right / total) * 100)) : Math.min(KAJI_PASS - 1, Math.round((right / total) * 100))) : 0;
  if (x.kind === 'all') return { pct, passed, opened: null };
  const was = levelsPassed(x, s);
  const all = (s.kaji ??= {});
  const r = all[keyOf(x)];
  all[keyOf(x)] = { best: { ...(r?.best ?? {}), [level]: Math.max(r?.best[level] ?? 0, pct) }, plays: (r?.plays ?? 0) + 1, last: now.toISOString() };
  const is = levelsPassed(x, s);
  return { pct, passed, opened: is > was && is < 3 ? ((is + 1) as KajiLevel) : null };
}

// ---------------------------------------------------------------- words

/** One card per schedule of these chapters. */
function wordCards(chapters: number[]): Card[] {
  const seen = new Set<string>();
  return content.chapters
    .filter((c) => chapters.includes(c.chapter))
    .flatMap((c) => c.cards)
    .filter((c) => !seen.has(srsKey(c.id)) && !!seen.add(srsKey(c.id)));
}
/** The words to ask: those the learner has met (all of them on a teacher's device with no practice of its own). */
function askable(chapters: number[], s: AppState): Card[] {
  const all = wordCards(chapters);
  const met = all.filter((c) => s.srs[srsKey(c.id)]);
  return met.length || !isTeacherMode() ? met : all;
}

export interface WordStats {
  total: number;
  /** Still known six days after an answer, or longer. */
  strong: number;
  /** The words missed most, worst first. */
  hard: Card[];
}
export function wordStats(x: Stretch, s: AppState = state, limit = 5): WordStats {
  const cards = wordCards(x.chapters);
  const at = (c: Card) => s.srs[srsKey(c.id)];
  return {
    total: cards.length,
    strong: cards.filter((c) => at(c) && at(c).reps >= 2 && at(c).interval >= 6).length,
    hard: cards
      .filter((c) => at(c) && at(c).lapses > 0 && at(c).interval < 6)
      .sort((a, b) => weakness(at(b)) - weakness(at(a)))
      .slice(0, limit),
  };
}

// ---------------------------------------------------------------- ideas

/** The chapter that teaches an idea, or null for an ID this course does not have. */
export function conceptChapter(concept: string): number | null {
  const [game, lvl, part] = concept.split(':');
  const second = lvl === 'ms2';
  if (lvl === 'en' && game === 'kala') return null;
  switch (game) {
    case 'latihan':
      return conceptDrill(concept)?.pack.chapter ?? null;
    case 'silap':
      return conceptSilap(concept)?.chapter ?? null;
    case 'nombor':
      return ['hari', 'bulan', 'masa'].includes(lvl) ? 4 : 3;
    case 'kala':
      return second ? KALA_L2[part as KalaPart] ?? null : KALA_CHAPTER;
    case 'banding':
      return second ? BANDING_L2_CHAPTER : BANDING_CHAPTER;
    case 'sambung':
      return second ? SAMBUNG_L2_CHAPTER : SAMBUNG_L1[part as SambungPart] ?? null;
    case 'sifat':
      return second ? SIFAT_L2[part as SifatPart] ?? null : SIFAT_CHAPTER;
    default:
      return null;
  }
}

/** Every idea these chapters teach, as the sources of test questions, at the words of the last of the chapters. */
export function ideaSources(chapters: number[]): UjianSource[] {
  const has = (n: number | null) => n !== null && chapters.includes(n);
  const top = Math.max(0, ...chapters);
  const drills = courseSources(course, top).filter((x) => has(conceptChapter(x.concept)));
  if (course !== 'ms') return drills;
  const levels = { sifat: sifatLevel(top), kala2: kalaLevel2(top), banding2: bandingLevel2(top), sambung2: sambungLevel2(top), sifat2: sifatLevel2(top) };
  return [...silapSources(has), ...ujianSources(levels).filter((x) => has(conceptChapter(x.concept))), ...drills];
}

export interface Idea {
  concept: string;
  chapter: number;
  level: IdeaLevel;
}
const ORDER: IdeaLevel[] = ['weak', 'learning', 'new', 'solid'];
/** The ideas of a stretch and how each is going, those that need work first. */
export function ideasOf(x: Stretch, s: AppState = state): Idea[] {
  return ideaSources(x.chapters)
    .map(({ concept }) => ({ concept, chapter: conceptChapter(concept)!, level: ideaLevel(concept, s) }))
    .sort((a, b) => ORDER.indexOf(a.level) - ORDER.indexOf(b.level) || a.chapter - b.chapter);
}

// ---------------------------------------------------------------- mixed practice

/** Can the device read a word aloud (level 3 asks by ear)? */
export const canHear = (): boolean => typeof speechSynthesis !== 'undefined';

const WORDS = 8;
const SENTENCES = 3;
const REPLIES = 3;

/** The oldest first, in a new order where they are as old as each other. */
const oldest = (ids: string[], when: (id: string) => string | undefined): string[] => shuffle(ids).sort((a, b) => (when(a) ?? '').localeCompare(when(b) ?? ''));

/** The words of one run: due and weak ones first, then others from the whole stretch, so every run is another mix. */
export function pickWords(x: Stretch, n = WORDS, s: AppState = state, now = new Date()): string[] {
  const ids = askable(x.chapters, s).map((c) => srsKey(c.id));
  const at = (id: string) => s.srs[id];
  const need = shuffle(ids.filter((id) => at(id) && (isDue(at(id), now) || !isKnown(at(id))))).sort((a, b) => weakness(at(b)) - weakness(at(a)));
  const first = need.slice(0, Math.ceil(n * 0.75));
  return [...first, ...shuffle(ids.filter((id) => !first.includes(id)))].slice(0, n);
}

function wordStep(id: string, level: KajiLevel, k: number, s: AppState, now: Date, hear: boolean): Step {
  const card = content.cards.get(id)!;
  const x = s.srs[id];
  const keep = x && !isDue(x, now) && isKnown(x) ? { keep: true } : {};
  // A word learnt only to be recognised is never asked the other way round.
  if (level === 1 || card.recognise_only) return { kind: 'mc', cardId: id, dir: level === 3 && hear ? 'hear' : 'ms2x', ...keep };
  if (level === 3 && hear && k % 3 !== 2) return { kind: 'mc', cardId: id, dir: 'hear', ...keep };
  return k % 2 ? { kind: 'recall', cardId: id, ...keep } : { kind: 'mc', cardId: id, dir: 'x2ms', ...keep };
}

/** Mixed practice: words at the level, sentences to build and replies to choose, taken in turns. */
export function buildKaji(x: Stretch, level: KajiLevel, s: AppState = state, now = new Date(), hear = canHear()): Session {
  const words = pickWords(x, WORDS, s, now).map((id, k) => wordStep(id, level, k, s, now, hear));
  const frames = oldest([...content.frames.values()].filter((f) => !f.stretch && x.chapters.includes(f.chapter)).map((f) => f.id), (id) => s.frames[id]?.last);
  const lines = oldest(x.chapters.flatMap(dialogueReplyIds), (id) => s.lines?.[id]?.last);
  // At level 3 the ⚡ stages the learner has opened join in: a harder pattern and a harder reply.
  const bolt = level === 3 ? x.chapters.filter((n) => stretchPack(n) && stretchOpen(n, s)) : [];
  const boltFrames = oldest(bolt.flatMap((n) => stretchPack(n)!.frames.map((f) => f.id)), (id) => s.frames[id]?.last).slice(0, 1);
  const boltLines = oldest(bolt.flatMap(stretchReplyIds), (id) => s.lines?.[id]?.last).slice(0, 1);
  const rest: Step[] = [];
  const f = [...frames.slice(0, SENTENCES - boltFrames.length), ...boltFrames].map((frameId): Step => ({ kind: 'susun', frameId }));
  const r = [...lines.slice(0, REPLIES - boltLines.length), ...boltLines].map((lineId): Step => ({ kind: 'reply', lineId }));
  while (f.length || r.length) rest.push(...f.splice(0, 1), ...r.splice(0, 1));
  const steps: Step[] = [];
  const w = [...words];
  // Two words to start, then one of the others after every word or two until both lists are done.
  steps.push(...w.splice(0, 2));
  while (w.length || rest.length) steps.push(...rest.splice(0, 1), ...w.splice(0, Math.max(1, Math.round(w.length / Math.max(1, rest.length + 1)))));
  return { kind: 'kaji', steps, back: `kaji/${x.id}` };
}

// ---------------------------------------------------------------- the test

export interface KajiTest {
  questions: UjianQuestion[];
  seconds: number;
}
/** Questions in a test, and seconds for a question at each level. A question on a text has a minute more. */
export const TEST_SIZE: Record<Stretch['kind'], number> = { block: 15, stage: 30, all: 20 };
export const TEST_PACE: Record<KajiLevel, number> = { 1: 45, 2: 35, 3: 25 };
const READING_EXTRA = 60;
const READING: Record<Stretch['kind'], number> = { block: 2, stage: 4, all: 2 };

const source = (kind: string, chapter: number): string => `${kind}:${course}:${chapter}`;
/** «Words · chapter 3»: the part of the test a question that is no idea belongs to, or null for an idea. */
export function sourceLabel(concept: string): string | null {
  const [kind, , n] = concept.split(':');
  return kind === 'kata' || kind === 'bual' || kind === 'baca' ? t('kaji.src.' + kind, { n }) : null;
}
/** Where to practise it. */
export const sourceRoute = (concept: string): string | null => {
  const [kind, , n] = concept.split(':');
  return kind === 'baca' ? `bacaan/${n}` : kind === 'kata' || kind === 'bual' ? `sedia/${n}` : null;
};

function wordQuestions(x: Stretch, n: number, level: KajiLevel, s: AppState): UjianQuestion[] {
  const lang = getLang();
  const out: UjianQuestion[] = [];
  const pool = askable(x.chapters, s);
  // Every chapter gets a word before one gets a second.
  const by = shuffle(x.chapters).map((c) => shuffle(pool.filter((card) => card.chapter === c)));
  const order: Card[] = [];
  for (let k = 0; by.some((l) => k < l.length); k++) order.push(...by.flatMap((l) => l.slice(k, k + 1)));
  for (const card of order) {
    if (out.length >= n) break;
    const toWord = level > 1 && !card.recognise_only;
    const show = (c: Card) => (toWord ? c.term : gloss(c, lang));
    const cards = [card];
    for (const d of distractors(card, 6, s)) if (cards.length < 4 && !cards.some((c) => show(c) === show(d))) cards.push(d);
    if (cards.length < 3 || out.some((q) => q.item === card.id)) continue;
    const options = shuffle(cards);
    out.push({
      item: card.id,
      concept: source('kata', card.chapter),
      game: 'kad-mc',
      kind: toWord ? 'word' : 'gloss',
      prompt: toWord ? { en: card.gloss_en, ja: card.gloss_ja, my: card.gloss_my ?? undefined } : { ms: card.term },
      options: options.map(show),
      ...(toWord ? {} : { own: true }),
      answer: options.indexOf(card),
      right: show(card),
    });
  }
  return out;
}

function replyQuestions(x: Stretch, n: number): UjianQuestion[] {
  const ids = shuffle(x.chapters.flatMap((c) => dialogueReplyIds(c).map((id) => ({ id, c }))));
  const out: UjianQuestion[] = [];
  const used = new Set<number>();
  for (const { id, c } of [...ids, ...ids]) {
    if (out.length >= n) break;
    // One from each chapter first.
    if ((used.has(c) && used.size < Math.min(n, x.chapters.length)) || out.some((q) => q.item === id)) continue;
    const { prompt, answer, options } = replyOptions(id);
    const texts = options.map((o) => o.ms);
    if (!prompt || options.length < 2 || new Set(texts).size !== texts.length) continue;
    used.add(c);
    out.push({ item: id, concept: source('bual', c), game: 'reply', kind: 'reply', prompt: { ms: prompt.ms }, options: texts, answer: options.findIndex((o) => o.correct), right: answer.ms, meaning: { en: answer.en, ja: answer.ja ?? answer.en } });
  }
  return out;
}

/** Questions on one short text from these chapters, another text than last time. */
function readingQuestions(x: Stretch, n: number, rng: Rng): UjianQuestion[] {
  const all = x.chapters.flatMap((c) => [passageFor(c), passageFor(c, course, 2)]).filter((p) => !!p);
  if (!all.length) return [];
  const p = build(all[freshPick(`kaji:baca:${keyOf(x)}`, all.length, 1, rng)[0]]!, rng);
  const lang = getLang();
  const say = (l: ShownLine): string => l.ms || support(l, lang);
  const options = (q: ShownQuestion): string[] => (q.kind === 'truefalse' ? [t('bacaan.true'), t('bacaan.false')] : q.options.map(say));
  return p.questions
    .filter((q) => new Set(options(q)).size === options(q).length && options(q).length > 1)
    .slice(0, n)
    .map((q, k) => ({
      item: `baca:${course}:${p.chapter}:${k}`,
      concept: source('baca', p.chapter),
      game: 'reply' as const, // not logged: a text's questions belong to its visit
      kind: 'baca' as const,
      prompt: { text: p.lines, ask: say(q.q), ...(q.q.ms && support(q.q, lang) !== q.q.ms ? { en: q.q.en, ja: q.q.ja, my: q.q.my } : {}) },
      options: options(q),
      ...(q.kind === 'truefalse' || q.options.some((o) => !o.ms) ? { own: true } : {}),
      answer: q.answer,
      right: options(q)[q.answer],
    }));
}

/** A test of a stretch at a level: words, the ideas of its chapters, replies, and a short text at the end. */
export function buildKajiTest(x: Stretch, level: KajiLevel, s: AppState = state, rng: Rng = Math.random, recent: Set<string> = new Set()): KajiTest {
  const size = TEST_SIZE[x.kind];
  const reading = readingQuestions(x, READING[x.kind], rng);
  const replies = replyQuestions(x, Math.max(1, Math.round(size * 0.13)));
  const words = Math.round(size * (level === 3 ? 0.27 : 0.4));
  const ideas = buildUjian(ideaSources(x.chapters), size - reading.length - replies.length - words, rng, {
    due: new Set(dueConcepts(s).filter(inCourse).map((c) => c.concept)),
    missed: missedItems(s),
    recent,
  });
  const main = [...ideas, ...replies, ...wordQuestions(x, size - reading.length - replies.length - ideas.length, level, s)];
  const seconds = main.length * TEST_PACE[level] + reading.length * (TEST_PACE[level] + READING_EXTRA);
  return { questions: [...shuffle(main), ...reading], seconds: Math.ceil(seconds / 60) * 60 };
}
