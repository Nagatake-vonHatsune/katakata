// Lesson booklets (Sam, 22 Dec 2026: «create a way to print out the lesson ala Cikgu Sensai so the digital class can also be made
// into printed materials»). Each class lesson (src/core/lesson.ts) on A4, part by part, in the Cikgu Sensai worksheet style: the
// nine timed parts as numbered sections, every class run turned into paper items (words to learn, Laju! and trainer questions with
// lettered options, Susun Ayat tiles with a writing line, the dialogue with its reply steps, Cari Benda pictures to label), the
// reading passage with its questions, and a teacher key at the end.
//
// Three printouts: the lesson plan (the table the print button gave before), the student booklet (no answers; name, class and date
// lines) and the teacher booklet (the plan, the same booklet with the answers marked, and the key). A booklet is drawn from a seed
// (the chapter and a version letter, A, B or C), so a student copy and the teacher key of the same version always match, and
// version B is a fresh paper for a second class. Pure: no DOM, no state; the screen is src/views/booklet.ts. Nothing here touches
// learner data (rule 9): the class runs' slides are built from the content only.
import { seeded, build as buildPassage, passageFor, type ShownPassage } from './bacaan';
import { buildSlides, type Slide } from './classroom';
import { imbRound, type ImbPart, type ImbQuestion } from './imbuhan';
import { drillPack, drillStep } from './latihan';
import type { Lesson, LessonStep, StageId } from './lesson';
import { silapRound, silapStep, type SilapQuestion, type SilapStep } from './silap';

export const BOOKLET_KINDS = ['plan', 'student', 'teacher'] as const;
export type BookletKind = (typeof BOOKLET_KINDS)[number];
export const BOOKLET_VERSIONS = ['A', 'B', 'C'] as const;
export type BookletVersion = (typeof BOOKLET_VERSIONS)[number];

/** `#/pelajaran/N/print/<kind>[-a|-b|-c]`; no kind is the plan (the old route), no version is A. Anything else is null. */
export function parseBookletArg(arg: string | undefined): { kind: BookletKind; version: BookletVersion } | null {
  if (!arg) return { kind: 'plan', version: 'A' };
  const m = /^(plan|student|teacher)(?:-([abc]))?$/.exec(arg.toLowerCase());
  if (!m) return null;
  return { kind: m[1] as BookletKind, version: (m[2]?.toUpperCase() ?? 'A') as BookletVersion };
}

export const bookletRoute = (chapter: number, kind: BookletKind, version: BookletVersion): string =>
  `pelajaran/${chapter}/print/${kind}${kind === 'plan' || version === 'A' ? '' : '-' + version.toLowerCase()}`;

/** The seed of a chapter's booklet version: the same paper every time it is printed. */
export const bookletSeed = (chapter: number, version: BookletVersion): number => 7919 * chapter + 104729 * (BOOKLET_VERSIONS.indexOf(version) + 1);

/**
 * Run `f` with Math.random replaced by a seeded generator. The class runs' builders draw with Math.random (a teacher's run is a new
 * order each time); a printout must not, or the student copy and the key would differ. Synchronous only, and always restored.
 */
export function withSeed<T>(seed: number, f: () => T): T {
  const keep = Math.random;
  const rng = seeded(seed);
  Math.random = rng;
  try {
    return f();
  } finally {
    Math.random = keep;
  }
}

/** Slides that only work on a screen (the hands-on explorers: drag, spin, move a marker) are left off paper. */
const SCREEN_ONLY = new Set<Slide['kind']>(['explore', 'kexplore', 'bexplore', 'sexplore', 'fexplore']);
export const onPaper = (s: Slide): boolean => !SCREEN_ONLY.has(s.kind);

/** Cari Benda on paper: this many pictures to label. */
export const PAPER_CARI = 6;

/** One block of a booklet section: a class run's slides, the reading passage, the Guru grammar notes (the screen loads the chapter
 *  file), a Jangan Silap step's round or an Imbuhan part's round. */
export type BookletBlock =
  | { kind: 'slides'; step: Extract<LessonStep, { kind: 'class' }>; slides: Slide[] }
  | { kind: 'bacaan'; passage: ShownPassage }
  | { kind: 'guru'; chapter: number }
  | { kind: 'silap'; step: SilapStep; questions: SilapQuestion[] }
  /** A course drill's card (pattern, notes, usual slips): the grammar stage of a course with no teacher pages. */
  | { kind: 'card'; step: SilapStep }
  | { kind: 'imbuhan'; part: ImbPart; questions: ImbQuestion[] };

export interface BookletSection {
  id: StageId;
  minutes: number;
  blocks: BookletBlock[];
}

export interface Booklet {
  chapter: number;
  version: BookletVersion;
  sections: BookletSection[];
}

function blocksFor(step: LessonStep, chapter: number, version: BookletVersion, rng: () => number): BookletBlock[] {
  if (step.kind === 'class') {
    let slides = buildSlides(step.src, step.activity).filter(onPaper);
    if (step.activity === 'cari' || step.activity === 'xcari') slides = slides.slice(0, PAPER_CARI);
    if (step.limit) slides = slides.slice(0, step.limit);
    return slides.length ? [{ kind: 'slides', step, slides }] : [];
  }
  const [route, a, b, c] = step.route.split('/');
  if (route === 'bacaan') {
    // Version B prints the chapter's second text, so two groups in a class (or two weeks) read different ones.
    const p = (version === 'B' ? passageFor(Number(a), undefined, 2) : undefined) ?? passageFor(Number(a));
    return p ? [{ kind: 'bacaan', passage: buildPassage(p, rng) }] : [];
  }
  if (route === 'guru') return [{ kind: 'guru', chapter }];
  if (route === 'silap') {
    const st = silapStep(b, c);
    return st ? [{ kind: 'silap', step: st, questions: silapRound(st, rng, false) }] : [];
  }
  if (route === 'latihan') {
    const pack = drillPack(a);
    const st = pack && drillStep(pack, b);
    if (!st) return [];
    return step.label === 'card' ? [{ kind: 'card', step: st }] : [{ kind: 'silap', step: st, questions: silapRound(st, rng, false) }];
  }
  if (route === 'lanjut' && a === 'imbuhan') return [{ kind: 'imbuhan', part: b as ImbPart, questions: imbRound(b as ImbPart, rng) }];
  return [];
}

/** The booklet of a lesson: every stage with what it puts on paper (a stage with nothing printable is left out). */
export function bookletFor(lesson: Lesson, version: BookletVersion): Booklet {
  const seed = bookletSeed(lesson.chapter, version);
  const rng = seeded(seed + 1);
  const sections = withSeed(seed, () =>
    lesson.stages.map((s) => ({ id: s.id, minutes: s.minutes, blocks: s.steps.flatMap((st) => blocksFor(st, lesson.chapter, version, rng)) })),
  );
  return { chapter: lesson.chapter, version, sections: sections.filter((s) => s.blocks.length > 0) };
}

/** Option letters on paper. */
export const letter = (i: number): string => 'ABCDEFGH'[i] ?? String(i + 1);
