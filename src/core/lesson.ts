// Pelajaran: a ready-to-teach class lesson for every Kelas chapter (Sam, 22 Dec 2026: «run a full class just using the content
// built into this system»). The teacher opens the app on the TV, picks a chapter, and the app hands over a whole two-hour lesson
// in timed stages: warm-up, the chapter's reading and listening passage, new words, the grammar point, sentence patterns, a
// drill, the dialogue, a stretch and an exit check. A stage's steps are existing class runs (src/core/classroom.ts, which never
// touch learner data) or practice-only screens (Bacaan, Jangan Silap, Lanjutan, Guru), which write nothing either.
// Pure: no DOM, no state. The lesson screen is src/views/lesson.ts; the only thing it keeps is where the teacher is in the
// lesson, in the tab's session storage (a teacher's place, not learner data).
import { activities, type ClassActivity, type ClassSource } from './classroom';
import { content } from './content';
import { course } from './course';
import { hasCourseGuru } from './course-guru';
import { drillPack, drillSteps } from './latihan';
import type { KalaPart } from './kala';
import type { BandingPart2 } from './banding2';
import type { BandingPart } from './banding';
import type { SambungPart } from './sambung';
import type { SifatPart } from './sifat';
import type { PartId } from './nombor';

export type StageId = 'warmup' | 'bacaan' | 'words' | 'grammar' | 'frames' | 'drill' | 'dialogue' | 'stretch' | 'check';
export const STAGES: StageId[] = ['warmup', 'bacaan', 'words', 'grammar', 'frames', 'drill', 'dialogue', 'stretch', 'check'];

/** Planned minutes per stage: 120 in all, a Saturday block (Sam teaches about four hours on a Saturday, in blocks). */
export const STAGE_MINUTES: Record<StageId, number> = { warmup: 10, bacaan: 15, words: 15, grammar: 10, frames: 15, drill: 20, dialogue: 15, stretch: 10, check: 10 };

/** One thing to put on the screen: a class run (`limit` caps its slides so it fits the stage) or a practice-only screen. */
export type LessonStep =
  | { kind: 'class'; src: ClassSource; activity: ClassActivity; limit?: number }
  | { kind: 'route'; route: string; label: string };

export interface LessonStage {
  id: StageId;
  minutes: number;
  steps: LessonStep[];
}

export interface Lesson {
  chapter: number;
  stages: LessonStage[];
  minutes: number;
}

/** Slides a warm-up Laju! takes from the previous chapter. */
export const WARMUP_SLIDES = 12;
/** Slides a stretch stage takes from the ⚡ frames and from Cari Benda. */
export const STRETCH_FRAMES = 5;
export const STRETCH_CARI = 6;

const ch = (n: number): ClassSource => ({ kind: 'chapter', chapter: n });
const kala = (part: KalaPart, level?: 2): ClassSource => ({ kind: 'kala', lang: 'ms', part, ...(level ? { level } : {}) });
const banding = (part: BandingPart | BandingPart2, level?: 2): ClassSource => ({ kind: 'banding', lang: 'ms', part, ...(level ? { level } : {}) });
const sambung = (part: SambungPart, level?: 2): ClassSource => ({ kind: 'sambung', lang: 'ms', part, ...(level ? { level } : {}) });
const sifat = (part: SifatPart, level?: 2): ClassSource => ({ kind: 'sifat', lang: 'ms', part, ...(level ? { level } : {}) });
const nombor = (part: PartId): ClassSource => ({ kind: 'nombor', part });

/** A trainer part in class: its explorer, then its round of 8. */
function trainer(src: ClassSource, round: ClassActivity, explore = true): LessonStep[] {
  return [...(explore ? [{ kind: 'class' as const, src, activity: 'explore' as const }] : []), { kind: 'class' as const, src, activity: round }];
}
const silap = (pack: string, step: string): LessonStep => ({ kind: 'route', route: `silap/ms/${pack}/${step}`, label: 'silap' });
const imbuhan = (part: string): LessonStep => ({ kind: 'route', route: `lanjut/imbuhan/${part}`, label: 'imbuhan' });

/**
 * The drill stage of each chapter. Its trainers follow the drill links of the chapter's Guru file (content/guru/ms/cNN.json) and
 * the Jangan Silap steps that open at that chapter; chapters whose Guru file links no trainer take the Lanjutan Imbuhan part
 * that matches their affix (9 di-, 10 ber-, 11 meN-, 12 -kan and -i, 16 ter-). Chapters 1, 13 and 17, whose Guru files link no
 * trainer, take the Jangan Silap packs made for them (Salam & Sapaan, Boleh Perlu Patut, Cakap & Tulis). A chapter with no drill
 * falls back to its own ⚡ frames and Laju! in `lessonPlan`. tests/unit/lesson.test.ts checks every route and source here.
 */
export const DRILLS: Record<number, LessonStep[]> = {
  1: [silap('salam', 'a'), silap('salam', 'b'), silap('salam', 'c')],
  2: [silap('ganti', 'b'), silap('susunan', 'a')],
  3: [...trainer(nombor('nombor'), 'nombor'), ...trainer(nombor('wang'), 'nombor', false), silap('tidak', 'a')],
  4: [...trainer(kala('sudah'), 'kala'), ...trainer(kala('kali'), 'kala', false)],
  5: [...trainer(sifat('warna'), 'sifat'), ...trainer(sambung('sebab'), 'sambung', false)],
  6: [...trainer(banding('lebih'), 'banding'), ...trainer(banding('paling'), 'banding', false)],
  7: [...trainer(sambung('kalau'), 'sambung'), silap('di', 'c')],
  8: [silap('bilangan', 'a'), ...trainer(sifat('saiz', 2), 'sifat', false)],
  9: [...trainer(kala('sudah', 2), 'kala'), silap('di', 'd'), imbuhan('di')],
  10: [...trainer(kala('kali', 2), 'kala', false), imbuhan('ber')],
  11: [...trainer(kala('akan', 2), 'kala', false), imbuhan('meN')],
  12: [imbuhan('kan'), imbuhan('i')],
  13: [silap('modal', 'a'), silap('modal', 'b')],
  14: [...trainer(sambung('sebab', 2), 'sambung'), ...trainer(sambung('kalau', 2), 'sambung', false)],
  15: [...trainer(sifat('yang', 2), 'sifat'), ...trainer(sifat('susunan', 2), 'sifat', false)],
  16: [...trainer(banding('ter', 2), 'banding'), imbuhan('ter')],
  17: [silap('cakap', 'a'), silap('cakap', 'b')],
  18: [...trainer(kala('sudah', 2), 'kala', false), ...trainer(sambung('sebab', 2), 'sambung', false), ...trainer(banding('ter', 2), 'banding', false)],
};

/**
 * The grammar, drill and stretch stages of another course, or of a Malay chapter from 19 on (which has no trainer in code), from its drill pack of the chapter (src/core/latihan.ts): the grammar stage
 * opens the teacher page (src/core/course-guru.ts) and then the first step's card, the drill stage plays every step but the last, and the last step is the stretch.
 */
export function courseDrillSteps(n: number): { grammar: LessonStep[]; drill: LessonStep[]; stretch: LessonStep[] } {
  const pack = drillPack(n);
  const steps: LessonStep[] = pack ? drillSteps(pack).map((s) => ({ kind: 'route', route: `latihan/${pack.id}/${s.id}`, label: 'latihan' })) : [];
  return {
    grammar: [
      ...(hasCourseGuru(n) ? [{ kind: 'route' as const, route: `guru/${n}/grammar`, label: 'guru' }] : []),
      ...steps.slice(0, 1).map((s) => ({ ...s, label: 'card' }) as LessonStep),
    ],
    drill: steps.slice(0, -1),
    stretch: steps.slice(-1),
  };
}

/** How many slides a class step would have (0 = nothing to show). */
export function stepCount(step: LessonStep): number {
  if (step.kind === 'route') return 1;
  const n = activities(step.src).find((a) => a.id === step.activity)?.count ?? 0;
  return step.limit ? Math.min(step.limit, n) : n;
}

const live = (steps: LessonStep[]) => steps.filter((s) => stepCount(s) > 0);
const cls = (n: number, activity: ClassActivity, limit?: number): LessonStep => ({ kind: 'class', src: ch(n), activity, ...(limit ? { limit } : {}) });

/** The lesson for chapter `n`, or null for a chapter Kata-Kata does not have. */
export function lessonPlan(n: number): Lesson | null {
  if (!content.chapters.some((c) => c.chapter === n)) return null;
  const own = courseDrillSteps(n);
  // Malay chapters 1 to 18: the Guru files and the trainers. From 19 on: the drill pack and the page of the course format.
  const trainers = course === 'ms' && !own.drill.length;
  const steps: Record<StageId, LessonStep[]> = {
    // Warm-up: a quick Laju! on the chapter before; chapter 1 starts with its own picture board, or its words.
    warmup: n > 1 ? live([cls(n - 1, 'laju', WARMUP_SLIDES)]) : live([cls(1, 'cari', STRETCH_CARI)]).slice(0, 1),
    bacaan: [{ kind: 'route', route: `bacaan/${n}`, label: 'bacaan' }],
    words: live([cls(n, 'words')]),
    // The Guru grammar section (the review chapter has none: its Guru page leads to the Stage 2 review).
    // Another course: its own teacher page, then the card of the chapter's first drill.
    grammar: trainers ? [{ kind: 'route', route: n === 18 ? `guru/${n}` : `guru/${n}/grammar`, label: 'guru' }] : own.grammar,
    frames: live([cls(n, 'frames')]),
    drill: live(trainers ? DRILLS[n] ?? [] : own.drill),
    dialogue: live([cls(n, 'dialogue')]),
    stretch: live([cls(n, 'xframes', STRETCH_FRAMES), cls(n, 'cari', STRETCH_CARI), ...own.stretch]),
    check: live([cls(n, 'check')]),
  };
  if (!steps.warmup.length) steps.warmup = live([cls(n, 'words', 8)]);
  // A chapter with no trainer of its own (1, 13, 17) drills its ⚡ frames in full, then races its words.
  if (!steps.drill.length) steps.drill = live([cls(n, 'xframes'), cls(n, 'laju', WARMUP_SLIDES)]);
  if (!steps.stretch.length) steps.stretch = live([cls(n, 'xdialogue')]);
  const stages = STAGES.filter((id) => steps[id].length).map((id) => ({ id, minutes: STAGE_MINUTES[id], steps: steps[id] }));
  return { chapter: n, stages, minutes: stages.reduce((s, x) => s + x.minutes, 0) };
}

/** Where the teacher is in a lesson (kept by the screen for the tab's session). */
export interface LessonPlace {
  chapter: number;
  stage: number;
  /** Stage indexes marked done. */
  done: number[];
  /** When the current stage was opened (ms since epoch), for the stage clock. */
  since: number;
}

export function placeFor(chapter: number, now: number): LessonPlace {
  return { chapter, stage: 0, done: [], since: now };
}

/** Move to stage `i` (clamped); leaving a stage marks it done. */
export function goStage(p: LessonPlace, i: number, total: number, now: number): LessonPlace {
  const stage = Math.max(0, Math.min(total - 1, i));
  if (stage === p.stage) return p;
  const done = p.done.includes(p.stage) ? p.done : [...p.done, p.stage].sort((a, b) => a - b);
  return { ...p, stage, done, since: now };
}

/** Parse a stored place; anything malformed is null (a fresh lesson). */
export function parsePlace(raw: string | null): LessonPlace | null {
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<LessonPlace>;
    if (typeof p.chapter !== 'number' || typeof p.stage !== 'number' || !Array.isArray(p.done) || typeof p.since !== 'number') return null;
    if (!p.done.every((x) => typeof x === 'number')) return null;
    return { chapter: p.chapter, stage: p.stage, done: p.done, since: p.since };
  } catch {
    return null;
  }
}
