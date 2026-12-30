// The course: the language being learnt (Sam, 22 Dec 2026: «English, chapters 1 to 9» beside the Malay course). Everything a learner
// sees of a course (chapters, words, dialogues, readings) comes from that course's own content (content.ts), and its progress is kept
// apart by ID: every card, pattern and line ID starts with its language («en-c01-001»), dialogue scores are keyed «en:c01», and a
// stamp of another course than Malay carries `course`. A learner with no course saved is on Malay, as before.
//
// To add a language: a folder content/<lang>/, a line in COURSES, its rules in content/rules/<lang>.json and its drills.
import { isTeacherMode } from './teacher';
import type { AppState } from './types';

export type Course = 'ms' | 'en' | 'ja';

export interface CourseInfo {
  id: Course;
  /** The language's own name. */
  label: string;
  flag: string;
  /** Open to every learner. Every course is, a new one from its first chapter (Sam, 29 Dec 2026: «no need teacher mode lock let it be
   *  open keep this as a standing rule»); a closed one would show in teacher mode only. */
  open: boolean;
  /** The last chapter open to every learner; the chapters after it would show in teacher mode only. No course sets it: every chapter is
   *  open to students as soon as it is merged, checked by a native reader or not (Sam, 29 Dec 2026, the same standing rule). */
  openTo?: number;
  /** Katakana hints and Malay sound tips under a word. English has none: katakana teaches a wrong sound there. */
  kana: boolean;
  /** Romaji under a new word, for learners who are still learning kana (the Japanese course). */
  romaji?: boolean;
}

export const COURSES: CourseInfo[] = [
  { id: 'ms', label: 'Bahasa Melayu', flag: '🇲🇾', open: true, kana: true },
  { id: 'en', label: 'English', flag: '🇬🇧', open: true, kana: false },
  { id: 'ja', label: '日本語', flag: '🇯🇵', open: true, kana: false, romaji: true },
];

export const DEFAULT_COURSE: Course = 'ms';

/** The course on screen. Set by content.ts `setCourse`, which swaps the content with it. */
export let course: Course = DEFAULT_COURSE;
export function setCourseId(c: Course): void {
  course = c;
}

export function isCourse(x: unknown): x is Course {
  return COURSES.some((c) => c.id === x);
}

export const courseInfo = (c: Course = course): CourseInfo => COURSES.find((x) => x.id === c)!;

export function courseAvailable(c: Course, teacherOn = isTeacherMode()): boolean {
  return courseInfo(c).open || teacherOn;
}

/** Can a chapter be opened: every chapter of an open course up to its `openTo`, and in teacher mode every chapter. */
export function chapterOpen(chapter: number, c: Course = course, teacherOn = isTeacherMode()): boolean {
  return teacherOn || chapter <= (courseInfo(c).openTo ?? Infinity);
}

/** The chapter a screen's address belongs to (`sedia/19`, `bacaan/19/2`, `latihan/c19/a`, `cerita/c19`), or null. */
export function routeChapter(route: string): number | null {
  const m = /^(?:sedia|bacaan|latihan|cerita|guru|pelajaran)\/c?(\d+)/.exec(route);
  return m ? Number(m[1]) : null;
}

/** The course a learner is on: the saved one while it is available, otherwise Malay. */
export function savedCourse(s: AppState, teacherOn = isTeacherMode()): Course {
  const c = s.profile.course;
  return isCourse(c) && courseAvailable(c, teacherOn) ? c : DEFAULT_COURSE;
}

/** The course an ID (card, pattern, dialogue line) belongs to: its language prefix; anything else is Malay. */
export function courseOfId(id: string): Course {
  const p = id.slice(0, id.indexOf('-'));
  return isCourse(p) ? p : DEFAULT_COURSE;
}

/** The course part of a saved key: nothing for Malay (keys saved before there were courses), «en:» for English. */
export const coursePrefix = (c: Course = course): string => (c === DEFAULT_COURSE ? '' : `${c}:`);

/** The course of a stamp: absent means Malay. */
export const stampCourse = (s: { course?: string }): Course => (isCourse(s.course) ? s.course : DEFAULT_COURSE);

/** Screens that belong to a course: «#/en/sedia/1» is the English chapter 1, «#/sedia/1» the Malay one. */
const COURSE_ROUTES = new Set(['', 'sedia', 'ulang', 'main', 'jaring', 'kedai', 'cakap', 'laju', 'bacaan', 'cerita', 'rekod', 'pelajaran', 'kilat', 'latihan', 'ujian', 'kaji', 'guru', 'cuba']);
/** Screens shared by every course: they keep the course they were opened from. */
const SHARED_ROUTES = new Set(['settings', 'students', 'class-in', 'tanya', 'semak', 'konsep']);

/** The address of a screen asked for from course `c`: a course screen of English gets «en/» in front. */
export function routeIn(c: Course, route: string): string {
  if (c === DEFAULT_COURSE || isCourse(route.split('/')[0])) return route;
  const head = route.split('/')[0];
  if (route === '') return c;
  return COURSE_ROUTES.has(head) ? `${c}/${route}` : route;
}

/**
 * Which course a route opens, and the route inside it. «en/sedia/1» → English, «sedia/1»; «sedia/1» → Malay; Home («») and the
 * shared screens (settings, students …) → the saved course; every other screen is a Malay trainer, shown with the Malay content
 * and without changing the saved course (`keep`).
 */
export function readRoute(route: string, saved: Course): { course: Course; route: string; keep: boolean } {
  const [head, ...rest] = route.split('/');
  if (isCourse(head)) return { course: head, route: rest.join('/'), keep: false };
  if (route === '' || SHARED_ROUTES.has(head)) return { course: saved, route, keep: true };
  return { course: DEFAULT_COURSE, route, keep: !COURSE_ROUTES.has(head) };
}
