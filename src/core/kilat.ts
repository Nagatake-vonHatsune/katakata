// Kelas kilat: a quick class (Sam, 29 Dec 2026: «create a random class lesson set so I could press kata kata or Hanashishou and the class
// length and pace and you can put together a revision style set of mixed exercises and tasks»). The teacher says how long the class is, how
// fast it goes and how far the students are; this module puts together a class of timed parts: a warm-up, practice and speaking in turns,
// and a check at the end. Every step is something the app already has (class runs, readings, stories, drills, games) or a speaking card
// drawn from the chapters' own words, patterns, dialogues and stories, so a new chapter needs nothing here, in any course. What the last
// classes used is left out while there is anything else, and what the active learner finds hard comes up more often.
// Pure: no DOM and nothing saved (the class in hand and the last picks are kept by kilat-store.ts; the screen is src/views/kilat.ts).
import { hasConversation } from './cakap';
import { storiesFor } from './cerita';
import { passageFor } from './bacaan';
import { chapterBoard, type ClassActivity, type ClassSource } from './classroom';
import { content, srsKey } from './content';
import { course, isCourse, type Course } from './course';
import { websFor } from './jaring';
import { canHear } from './kaji';
import { shopFor } from './kedai';
import { drillPack, drillSteps } from './latihan';
import { DRILLS, type LessonStep } from './lesson';
import { dialogueReplyIds } from './progress';
import { dueConcepts, ideaLevel } from './review';
import { SILAP_STEPS } from './silap';
import { isDue, isKnown } from './srs';
import { state } from './state';
import type { AppState } from './types';

export type Rng = () => number;

export const KILAT_MINUTES = [15, 30, 45, 60, 90, 120] as const;
export type KilatPace = 'gentle' | 'steady' | 'brisk';
export const KILAT_PACES: KilatPace[] = ['gentle', 'steady', 'brisk'];
export type KilatFocus = 'balanced' | 'speaking' | 'grammar' | 'words' | 'input';
export const KILAT_FOCUS: KilatFocus[] = ['balanced', 'speaking', 'grammar', 'words', 'input'];
/** Which chapters the class goes over: the last three, the last nine, or all up to the one chosen. */
export type KilatSpan = 'last3' | 'last9' | 'all';
export const KILAT_SPANS: KilatSpan[] = ['last3', 'last9', 'all'];

export interface KilatOptions {
  minutes: number;
  pace: KilatPace;
  focus: KilatFocus;
  /** The last chapter the class has covered. */
  upto: number;
  span: KilatSpan;
}

export type PartKind = 'warmup' | 'recall' | 'listen' | 'read' | 'drill' | 'build' | 'speak' | 'act' | 'game' | 'break' | 'check';
/** The kinds a part in the middle of the class can be changed to. */
export const CORE_KINDS: PartKind[] = ['recall', 'listen', 'read', 'drill', 'build', 'speak', 'act', 'game'];
export const PART_ICON: Record<PartKind, string> = { warmup: '☀️', recall: '📇', listen: '🎧', read: '📖', drill: '🎯', build: '🧱', speak: '🗣️', act: '🎭', game: '🎲', break: '☕', check: '✅' };

/** The speaking cards. The app cannot correct free speech, so each one leaves the listening to the teacher. */
export type TalkId = 'hello' | 'own' | 'ask' | 'chain' | 'explain' | 'truths' | 'minute' | 'retell' | 'scene' | 'wrap';
export const TALK_IDS: TalkId[] = ['hello', 'own', 'ask', 'chain', 'explain', 'truths', 'minute', 'retell', 'scene', 'wrap'];
/** The first chapter a card makes sense at: before that a class has too few words for it. */
export const TALK_FROM: Record<TalkId, number> = { hello: 2, own: 2, ask: 1, chain: 4, explain: 6, truths: 5, minute: 9, retell: 3, scene: 1, wrap: 1 };
/** What one card shows: a pattern, words, a chapter's topic or conversation, or a story to tell again. */
export interface TalkCard {
  frame?: string;
  words?: string[];
  chapter?: number;
  story?: string;
}
export type KilatStep = LessonStep | { kind: 'talk'; task: TalkId; cards: TalkCard[] };

export interface KilatPart {
  kind: PartKind;
  minutes: number;
  steps: KilatStep[];
  /** What was chosen, for not choosing it again: «bacaan:4», «talk:own». */
  keys: string[];
}
export interface KilatPlan {
  v: 1;
  course: Course;
  options: KilatOptions;
  chapters: number[];
  parts: KilatPart[];
  /** Everything this plan has shown so far, swapped parts included. */
  used: string[];
}

/** What the last classes used, newest first. */
export type KilatHistory = Array<{ keys: string[]; items: string[] }>;
/** Classes remembered. */
export const HISTORY_KEEP = 6;
/** The last classes whose choices are left out while there is anything else. */
export const HISTORY_SKIP = 2;

// ---------------------------------------------------------------- the shape of a class

/** Minutes a part in the middle lasts, about: a gentle class stays longer on fewer things. */
const BLOCK: Record<KilatPace, number> = { gentle: 13, steady: 9, brisk: 6 };
const MOST_PARTS = 12;
export const BREAK_FROM = 90;
export const BREAK_MINUTES = 5;

/** The parts of the middle, in the order they join as the class gets longer. Speaking is always one of the first two. */
export const MIX: Record<KilatFocus, PartKind[]> = {
  balanced: ['speak', 'drill', 'recall', 'read', 'act', 'build', 'speak', 'listen', 'game', 'drill', 'speak', 'recall'],
  speaking: ['speak', 'act', 'recall', 'speak', 'drill', 'listen', 'speak', 'game', 'build', 'act', 'speak', 'read'],
  grammar: ['drill', 'speak', 'build', 'drill', 'act', 'read', 'drill', 'speak', 'recall', 'build', 'game', 'listen'],
  words: ['recall', 'speak', 'game', 'read', 'recall', 'speak', 'build', 'listen', 'game', 'act', 'recall', 'drill'],
  input: ['read', 'speak', 'listen', 'recall', 'read', 'act', 'drill', 'listen', 'speak', 'build', 'read', 'game'],
};
const USES: PartKind[] = ['speak', 'act', 'game'];
const PRACTICE: PartKind[] = ['recall', 'listen', 'read', 'drill', 'build'];
const WEIGHT: Record<PartKind, number> = { warmup: 1, recall: 0.8, listen: 1, read: 1.2, drill: 1, build: 0.9, speak: 1.3, act: 1.2, game: 0.8, break: 1, check: 1 };

/** Practice first, then its use: the practice parts are shared out in front of the speaking parts and games, so the middle ends on one. */
export function inOrder(kinds: PartKind[]): PartKind[] {
  // From the end backwards: speaking, then acting or a game, then speaking again.
  const talk = kinds.filter((k) => k === 'speak');
  const other = [...kinds.filter((k) => k === 'act'), ...kinds.filter((k) => k === 'game')];
  const uses: PartKind[] = [];
  while (talk.length || other.length) uses.unshift(...other.splice(0, 1), ...talk.splice(0, 1));
  const practice = kinds.filter((k) => PRACTICE.includes(k)).sort((a, b) => PRACTICE.indexOf(a) - PRACTICE.indexOf(b));
  if (!uses.length) return practice;
  const out: PartKind[] = [];
  /** The next practice part: in the usual order, never the kind just done, and a kind with many parts to place in good time. */
  const nextOne = (): PartKind => {
    const left = practice.filter((k) => k !== out.at(-1));
    const many = left.find((k) => practice.filter((x) => x === k).length > practice.length / 2);
    const k = many ?? left[0] ?? practice[0];
    practice.splice(practice.indexOf(k), 1);
    return k;
  };
  uses.forEach((u, g) => {
    for (let n = Math.ceil(practice.length / (uses.length - g)); n > 0; n--) out.push(nextOne());
    out.push(u);
  });
  return out;
}

/** Share `total` whole minutes out by weight, none under `least`. */
export function shareMinutes(total: number, weights: number[], least = 3): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const out = weights.map((w) => Math.max(least, Math.floor((total * w) / sum)));
  let rest = total - out.reduce((a, b) => a + b, 0);
  for (let i = 0; rest !== 0 && i < 500; i++) {
    const k = i % out.length;
    if (rest > 0) (out[k]++, rest--);
    else if (out[k] > least) (out[k]--, rest++);
  }
  return out;
}

/** The kinds and minutes of a class; the minutes add up to its length. */
export function shapeOf(o: Pick<KilatOptions, 'minutes' | 'pace' | 'focus'>): Array<{ kind: PartKind; minutes: number }> {
  const edge = Math.min(10, Math.max(3, Math.round(o.minutes * 0.1)));
  const rest = o.minutes >= BREAK_FROM ? BREAK_MINUTES : 0;
  const middle = o.minutes - 2 * edge - rest;
  const n = Math.min(MOST_PARTS, Math.max(2, Math.round(middle / BLOCK[o.pace])));
  const kinds = inOrder(MIX[o.focus].slice(0, n));
  const minutes = shareMinutes(middle, kinds.map((k) => WEIGHT[k]));
  const core = kinds.map((kind, i) => ({ kind, minutes: minutes[i] }));
  if (rest) {
    // The break comes after a speaking part, as near the middle as there is one.
    let at = 0;
    let best = Infinity;
    let sum = 0;
    core.forEach((p, i) => {
      sum += p.minutes;
      const off = Math.abs(sum - middle / 2) + (USES.includes(p.kind) ? 0 : middle);
      if (i < core.length - 1 && off < best) (best = off), (at = i + 1);
    });
    core.splice(at, 0, { kind: 'break', minutes: rest });
  }
  return [{ kind: 'warmup', minutes: edge }, ...core, { kind: 'check', minutes: edge }];
}

/** The chapters a class goes over. */
export function chaptersOf(o: Pick<KilatOptions, 'upto' | 'span'>): number[] {
  const all = content.chapters.map((c) => c.chapter).filter((n) => n <= o.upto);
  return o.span === 'last3' ? all.slice(-3) : o.span === 'last9' ? all.slice(-9) : all;
}

// ---------------------------------------------------------------- choosing

interface Ctx {
  plan: Pick<KilatPlan, 'chapters' | 'used' | 'options'>;
  history: KilatHistory;
  s: AppState;
  rng: Rng;
  now: Date;
}
/** One thing that can be put on the screen. */
interface Cand {
  key: string;
  weight: number;
  step: () => KilatStep | null;
}

/** Take up to `n`, by weight; what this plan or the last classes used only when nothing else is left (the longest ago first). */
function take<T>(list: T[], n: number, keyOf: (x: T) => string, weightOf: (x: T) => number, c: Ctx, seen: 'keys' | 'items'): T[] {
  const age = new Map<string, number>();
  c.history.forEach((h, i) => h[seen].forEach((k) => age.has(k) || age.set(k, i)));
  const used = new Set(c.plan.used);
  const tier = (x: T): number => {
    const k = keyOf(x);
    if (used.has(k)) return 100;
    const a = age.get(k);
    return a === undefined || a >= HISTORY_SKIP ? 0 : HISTORY_SKIP - a;
  };
  return list
    .map((x) => ({ x, t: tier(x), r: Math.pow(c.rng(), 1 / Math.max(0.01, weightOf(x))) }))
    .sort((a, b) => a.t - b.t || b.r - a.r)
    .slice(0, n)
    .map((y) => y.x);
}

/** Later chapters come up more often than early ones. */
const chapterWeight = (n: number, chapters: number[]): number => 1 + (1.5 * chapters.indexOf(n)) / Math.max(1, chapters.length - 1);

/** Words, those the learner misses or has waiting for review first among equals. */
function pickWords(n: number, c: Ctx): string[] {
  const seen = new Set<string>();
  const cards = content.chapters
    .filter((x) => c.plan.chapters.includes(x.chapter))
    .flatMap((x) => x.cards)
    .filter((x) => !x.recognise_only && !seen.has(srsKey(x.id)) && !!seen.add(srsKey(x.id)));
  const missed = c.s.mistakes?.counts ?? {};
  const weight = (id: string, chapter: number): number => {
    const x = c.s.srs[srsKey(id)];
    return chapterWeight(chapter, c.plan.chapters) * (x && x.lapses > 0 && !isKnown(x) ? 4 : x && isDue(x, c.now) ? 2 : 1) * (missed[id] ? 2 : 1);
  };
  return take(cards, n, (x) => x.id, (x) => weight(x.id, x.chapter), c, 'items').map((x) => x.id);
}
/** 'ask': patterns that ask something. 'tell': patterns to say something about oneself with, which the greetings of chapter 1 are not. */
const framesIn = (chapters: number[], use?: 'ask' | 'tell') =>
  [...content.frames.values()].filter((f) => !f.stretch && chapters.includes(f.chapter) && (!use || (use === 'ask' ? /[?？]/.test(f.example) : f.chapter > 1 && !/[?？]/.test(f.example))));
const pickFrames = (n: number, c: Ctx, use?: 'ask' | 'tell'): string[] => take(framesIn(c.plan.chapters, use), n, (f) => f.id, (f) => chapterWeight(f.chapter, c.plan.chapters), c, 'items').map((f) => f.id);
const pickLines = (n: number, c: Ctx): string[] =>
  take(c.plan.chapters.flatMap((ch) => dialogueReplyIds(ch).map((id) => ({ id, ch }))), n, (x) => x.id, (x) => chapterWeight(x.ch, c.plan.chapters), c, 'items').map((x) => x.id);

/** Seconds for one word, one sentence to build and one speaking card at each pace. */
export const WORD_SECONDS: Record<KilatPace, number> = { gentle: 40, steady: 25, brisk: 15 };
export const FRAME_SECONDS: Record<KilatPace, number> = { gentle: 75, steady: 50, brisk: 35 };
export const TALK_SECONDS: Record<KilatPace, number> = { gentle: 240, steady: 150, brisk: 100 };
/** Minutes for one drill round, and for one reading or story. */
const ROUND: Record<KilatPace, number> = { gentle: 7, steady: 5, brisk: 4 };
const TEXT: Record<KilatPace, number> = { gentle: 14, steady: 10, brisk: 8 };
const fit = (minutes: number, seconds: number, least: number, most: number): number => Math.min(most, Math.max(least, Math.round((minutes * 60) / seconds)));
const times = (minutes: number, each: number): number => Math.max(1, Math.round(minutes / each));

const mix = (src: Omit<Extract<ClassSource, { kind: 'mix' }>, 'kind'>, activity: ClassActivity): KilatStep => ({ kind: 'class', src: { kind: 'mix', ...src }, activity });
const route = (r: string, label: string): KilatStep => ({ kind: 'route', route: r, label });

function wordStep(activity: 'laju' | 'hear' | 'say', minutes: number, c: Ctx): KilatStep | null {
  const words = pickWords(fit(minutes, WORD_SECONDS[c.plan.options.pace], 4, 24), c);
  return words.length > 2 ? mix({ words }, activity) : null;
}

/** The cards of a speaking task. */
function talkCards(task: TalkId, n: number, c: Ctx): TalkCard[] {
  const { chapters } = c.plan;
  const sets = (size: number): TalkCard[] => {
    const words = pickWords(n * size, c);
    const out: TalkCard[] = [];
    while (words.length >= size) out.push({ words: words.splice(0, size) });
    return out;
  };
  switch (task) {
    case 'hello':
    case 'wrap':
      return [{}];
    case 'own':
    case 'truths':
      return pickFrames(n, c, 'tell').map((frame) => ({ frame }));
    case 'ask':
      return pickFrames(n, c, 'ask').map((frame) => ({ frame }));
    case 'chain':
      return sets(5);
    case 'explain':
      return sets(1);
    case 'minute':
      return take(chapters, n, (ch) => `topic:${ch}`, (ch) => chapterWeight(ch, chapters), c, 'items').map((chapter) => ({ chapter }));
    case 'retell':
      return take(storiesFor().filter((x) => chapters.includes(x.chapter)), 1, (x) => `story:${x.id}`, (x) => chapterWeight(x.chapter, chapters), c, 'items').map((x) => ({ story: x.id }));
    case 'scene':
      return take(content.chapters.filter((x) => chapters.includes(x.chapter) && hasConversation(x)), 1, (x) => `scene:${x.chapter}`, (x) => chapterWeight(x.chapter, chapters), c, 'items').map((x) => ({ chapter: x.chapter }));
  }
}
function talkStep(task: TalkId, minutes: number, c: Ctx): KilatStep | null {
  const cards = talkCards(task, fit(minutes, TALK_SECONDS[c.plan.options.pace] * (task === 'explain' ? 0.5 : 1), 1, 8), c);
  return cards.length ? { kind: 'talk', task, cards } : null;
}

/** The idea of a drill step («kala:ms2:sudah»), to bring the learner's weak ones up. */
export function conceptOfStep(step: LessonStep): string | null {
  if (step.kind === 'class') {
    const x = step.src;
    if (x.kind === 'nombor') return `nombor:${x.part}`;
    return 'part' in x ? `${x.kind}:${x.level === 2 ? 'ms2' : 'ms'}:${x.part}` : null;
  }
  const [head, a, b, d] = step.route.split('/');
  if (head === 'latihan') return `latihan:${course}:${a}${b}`;
  if (head === 'silap') return `silap:${a}:${b}-${d}`;
  return null;
}
const stepKey = (step: LessonStep): string => (step.kind === 'route' ? step.route : `${JSON.stringify(step.src)}:${step.activity}`);

/** Every drill round of a chapter: its trainers' rounds (no explorers: this is revision) and Jangan Silap steps, or its drill pack. */
export function drillsOf(n: number): LessonStep[] {
  const pack = drillPack(n);
  if (pack) return drillSteps(pack).map((x) => ({ kind: 'route', route: `latihan/${pack.id}/${x.id}`, label: 'latihan' }));
  if (course !== 'ms') return [];
  const own = (DRILLS[n] ?? []).filter((x) => x.kind === 'route' || x.activity !== 'explore');
  const silap: LessonStep[] = SILAP_STEPS.filter((x) => x.chapter === n).map((x) => ({ kind: 'route', route: `silap/ms/${x.pack}/${x.id}`, label: 'silap' }));
  const have = new Set(own.map(stepKey));
  return [...own, ...silap.filter((x) => !have.has(stepKey(x)))];
}

/** What a kind of part can be made of. `minutes` is what one of them has to fill. */
function candidates(kind: PartKind, minutes: number, c: Ctx): Cand[] {
  const { chapters, options } = c.plan;
  const top = chapters[chapters.length - 1];
  const w = (n: number) => chapterWeight(n, chapters);
  const talk = (task: TalkId, weight = 1): Cand[] => (top >= TALK_FROM[task] ? [{ key: `talk:${task}`, weight, step: () => talkStep(task, minutes, c) }] : []);
  const words = (activity: 'laju' | 'hear' | 'say', weight = 1): Cand[] => (activity === 'hear' && !canHear() ? [] : [{ key: `words:${activity}`, weight, step: () => wordStep(activity, minutes, c) }]);
  const stories = (weight: number): Cand[] =>
    storiesFor().filter((x) => chapters.includes(x.chapter)).map((x) => ({ key: `story:${x.id}`, weight: weight * w(x.chapter), step: () => route(`cerita/${x.id}`, 'cerita') }));
  switch (kind) {
    case 'warmup':
      return [...words('laju'), ...words('hear'), ...talk('hello', 0.7)];
    case 'recall':
      return [...words('say', 1.5), ...words('laju')];
    case 'listen':
      return [...words('hear', canHear() ? 6 : 0), ...(canHear() ? stories(1) : [])];
    case 'read':
      return [
        ...chapters.flatMap((n) => ([1, 2] as const).flatMap((k): Cand[] => (passageFor(n, course, k) ? [{ key: `bacaan:${n}:${k}`, weight: w(n), step: () => route(`bacaan/${n}${k === 2 ? '/2' : ''}`, 'bacaan') }] : []))),
        ...stories(0.8),
      ];
    case 'drill': {
      const due = new Set(dueConcepts(c.s, c.now.getTime()).map((x) => x.concept));
      // A round that two chapters share (the review chapter's) counts once, at the later one.
      const rounds = new Map(chapters.flatMap((n) => drillsOf(n).map((step) => [stepKey(step), { n, step }] as const)));
      return [...rounds.values()].map(({ n, step }) => {
        const idea = conceptOfStep(step);
        const level = idea ? ideaLevel(idea, c.s) : 'new';
        return { key: stepKey(step), weight: w(n) * (idea && (due.has(idea) || level === 'weak') ? 4 : level === 'learning' ? 2 : level === 'solid' ? 0.5 : 1), step: () => step };
      });
    }
    case 'build':
      return [
        {
          key: 'frames',
          weight: 1,
          step: () => {
            const frames = pickFrames(fit(minutes, FRAME_SECONDS[options.pace], 3, 14), c);
            return frames.length > 1 ? mix({ frames }, 'frames') : null;
          },
        },
      ];
    case 'speak':
      return [...talk('own', 1.2), ...talk('ask', 1.2), ...talk('chain'), ...talk('explain'), ...talk('truths'), ...talk('minute', 1.3), ...talk('retell', 0.8)];
    case 'act':
      return content.chapters
        .filter((x) => chapters.includes(x.chapter) && hasConversation(x))
        .map((x) => ({ key: `scene:${x.chapter}`, weight: w(x.chapter), step: () => ({ kind: 'class' as const, src: { kind: 'chapter' as const, chapter: x.chapter }, activity: 'dialogue' as const }) }));
    case 'game': {
      const webs = new Set(websFor().map((x) => x.chapter));
      const shop = shopFor();
      return [
        ...chapters.flatMap((n): Cand[] => (chapterBoard(n) ? [{ key: `cari:${n}`, weight: 2 * w(n), step: () => ({ kind: 'class', src: { kind: 'chapter', chapter: n }, activity: 'cari' }) }] : [])),
        ...chapters.flatMap((n): Cand[] => (webs.has(n) ? [{ key: `jaring:${n}`, weight: w(n), step: () => route(`jaring/main/${n}`, 'jaring') }] : [])),
        ...(shop && shop.chapter <= top ? [{ key: 'kedai', weight: 3, step: () => route('kedai', 'kedai') }] : []),
      ];
    }
    default:
      return [];
  }
}

/** How many things a part of this kind holds. */
function howMany(kind: PartKind, minutes: number, pace: KilatPace): number {
  if (kind === 'drill') return times(minutes, ROUND[pace]);
  if (kind === 'read') return times(minutes, TEXT[pace]);
  if (kind === 'game') return times(minutes, ROUND[pace] + 1);
  if (kind === 'warmup') return minutes >= 6 ? 2 : 1;
  // A long speaking part has two tasks: one task for a quarter of an hour goes stale.
  if (kind === 'speak') return minutes >= 10 ? 2 : 1;
  return 1;
}

/** The words, patterns and lines a step puts on screen, for the history and the check at the end. */
export function itemsOf(step: KilatStep): string[] {
  if (step.kind === 'talk') return step.cards.flatMap((x) => [...(x.frame ? [x.frame] : []), ...(x.words ?? []), ...(x.chapter ? [`${step.task === 'scene' ? 'scene' : 'topic'}:${x.chapter}`] : []), ...(x.story ? [`story:${x.story}`] : [])]);
  if (step.kind === 'class' && step.src.kind === 'mix') return [...(step.src.words ?? []), ...(step.src.frames ?? []), ...(step.src.lines ?? [])];
  return [];
}

function makePart(kind: PartKind, minutes: number, c: Ctx): KilatPart | null {
  if (kind === 'break') return { kind, minutes, steps: [], keys: [] };
  if (kind === 'check') return checkPart(minutes, c);
  const n = howMany(kind, minutes, c.plan.options.pace);
  const list = take(candidates(kind, minutes / n, c), Infinity, (x) => x.key, (x) => x.weight, c, 'keys');
  const steps: KilatStep[] = [];
  const keys: string[] = [];
  for (const x of list) {
    if (keys.length >= n) break;
    const step = x.step();
    if (!step) continue;
    steps.push(step);
    keys.push(x.key);
    c.plan.used.push(x.key, ...itemsOf(step));
  }
  if (!steps.length) return null;
  // The class has gone through the conversation: now it plays it, with something changed.
  const scene = steps[0];
  if (kind === 'act' && minutes >= 7 && scene.kind === 'class' && scene.src.kind === 'chapter') steps.push({ kind: 'talk', task: 'scene', cards: [{ chapter: scene.src.chapter }] });
  return { kind, minutes, steps, keys };
}

/** The check at the end: the words and patterns of this very class first, then a word from everybody. */
function checkPart(minutes: number, c: Ctx): KilatPart {
  const n = fit(minutes * 0.65, WORD_SECONDS[c.plan.options.pace] * 1.3, 4, 14);
  const today = new Set(c.plan.used);
  const fill = (from: string[], size: number, more: (k: number) => string[]): string[] => {
    const out = take(from, size, (x) => x, () => 1, { ...c, plan: { ...c.plan, used: [] }, history: [] }, 'items');
    return [...out, ...more(size - out.length).filter((x) => !out.includes(x))].slice(0, size);
  };
  const words = fill([...content.cards.values()].filter((x) => today.has(x.id) && !x.recognise_only).map((x) => x.id), Math.max(2, Math.round(n * 0.5)), (k) => pickWords(k, c));
  const frames = fill([...content.frames.keys()].filter((id) => today.has(id)), Math.max(1, Math.round(n * 0.25)), (k) => pickFrames(k, c));
  const lines = pickLines(Math.max(1, Math.round(n * 0.25)), c);
  const steps: KilatStep[] = [mix({ words, frames, lines }, 'check'), { kind: 'talk', task: 'wrap', cards: [{}] }];
  c.plan.used.push(...words, ...frames, ...lines);
  return { kind: 'check', minutes, steps, keys: [] };
}

/** What stands in for a kind these chapters have nothing for. */
const INSTEAD: PartKind[] = ['speak', 'recall', 'build'];

/** A new class, or null when the chapters hold nothing to teach. */
export function planKilat(options: KilatOptions, history: KilatHistory = [], s: AppState = state, rng: Rng = Math.random, now = new Date()): KilatPlan | null {
  const chapters = chaptersOf(options);
  if (!chapters.length) return null;
  const plan: KilatPlan = { v: 1, course, options, chapters, parts: [], used: [] };
  const c: Ctx = { plan, history, s, rng, now };
  for (const { kind, minutes } of shapeOf(options)) {
    const part = [kind, ...INSTEAD].reduce<KilatPart | null>((p, k) => p ?? makePart(k, minutes, c), null);
    if (part) plan.parts.push(part);
  }
  return plan.parts.length ? plan : null;
}

/** The plan with part `i` made again from other things, or as another kind of part. The minutes stay. Null when there is nothing else. */
export function swapPart(plan: KilatPlan, i: number, kind: PartKind = plan.parts[i].kind, history: KilatHistory = [], s: AppState = state, rng: Rng = Math.random, now = new Date()): KilatPlan | null {
  const old = plan.parts[i];
  const used = [...plan.used];
  const made = makePart(kind, old.minutes, { plan: { ...plan, used }, history, s, rng, now });
  if (!made || JSON.stringify(made.steps) === JSON.stringify(old.steps)) return null;
  return { ...plan, used, parts: plan.parts.map((p, k) => (k === i ? made : p)) };
}

/** What to remember of a class: its choices and its items, as it stands (a part swapped away was not taught). */
export const remember = (plan: KilatPlan, history: KilatHistory): KilatHistory =>
  [{ keys: plan.parts.flatMap((p) => p.keys), items: [...new Set(plan.parts.flatMap((p) => p.steps.flatMap(itemsOf)))] }, ...history].slice(0, HISTORY_KEEP);

/** The minutes left for the parts after the one in hand. */
export const minutesAfter = (plan: KilatPlan, i: number): number => plan.parts.slice(i + 1).reduce((a, p) => a + p.minutes, 0);

// ---------------------------------------------------------------- reading a stored class back

const isPart = (p: unknown): p is KilatPart => {
  const x = p as Partial<KilatPart> | null;
  return !!x && typeof x.kind === 'string' && x.kind in PART_ICON && typeof x.minutes === 'number' && Array.isArray(x.keys) && Array.isArray(x.steps) && x.steps.every((y) => !!y && ['class', 'route', 'talk'].includes(y.kind));
};
/** A plan from storage; anything malformed is null (no class in progress). */
export function parsePlan(x: unknown): KilatPlan | null {
  const p = x as Partial<KilatPlan> | null;
  if (!p || p.v !== 1 || !isCourse(p.course) || !p.options || !Array.isArray(p.chapters) || !Array.isArray(p.used) || !Array.isArray(p.parts) || !p.parts.length) return null;
  return p.parts.every(isPart) ? (p as KilatPlan) : null;
}
