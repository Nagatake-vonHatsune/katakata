// Teacher pages of a course other than Malay (the English course, Sam, 22 Dec 2026: «English, chapters 1 to 9»): one page a chapter,
// content/<lang>/guru/cNN.json (format content/schema/course-guru.schema.json, words held to the chapter by tools/course-check.mjs).
// Lighter than the Malay Guru files ported from Cikgu Sensai: aims, grammar with question-and-answer lines and the slip to expect,
// pronunciation, a conversation with gaps, a role-play, writing, culture and a short test. The notes are in the three support
// languages. Each file is its own chunk, loaded when its page opens. Nothing here reads or writes learner data.
import { course, type Course } from './course';
import type { LText } from './latihan';

export interface CGNote { id: string; title: string; patterns: string[]; qa: Array<{ a: string; b: string }>; note: LText; watch: LText; drill?: string }
export interface CourseGuru {
  schema: 'katakata.guru-course/1';
  lang: Course;
  id: string;
  chapter: number;
  status: 'live' | 'draft';
  ja_review: 'pending' | 'done';
  ms_review: 'pending' | 'done';
  aims: LText[];
  grammar: CGNote[];
  sounds: Array<{ focus: string; lines: string[]; note: LText }>;
  /** [[…]] in a line is a gap on the learner's copy. */
  conversation: { setting: LText; lines: Array<{ who: string; text: string }>; change: LText };
  roleplay: { a: LText; b: LText; after: LText };
  writing: { task: LText; model: string };
  culture: LText;
  test: Array<{ prompt: string; answer: string; cue?: LText }>;
}

const files = import.meta.glob<CourseGuru>('../../content/*/guru/c*.json', { import: 'default' });
const pathOf = (n: number, c: Course) => `../../content/${c}/guru/c${String(n).padStart(2, '0')}.json`;

/** True when the course on screen has a teacher page for the chapter. */
export const hasCourseGuru = (n: number, c: Course = course): boolean => pathOf(n, c) in files;
export async function loadCourseGuru(n: number, c: Course = course): Promise<CourseGuru | undefined> {
  const g = await files[pathOf(n, c)]?.();
  return g?.status === 'live' ? g : undefined;
}

/** A conversation line in pieces: what is said, and what is a gap on the learner's copy. */
export function gapParts(text: string): Array<{ text: string; gap: boolean }> {
  return text.split(/\[\[|\]\]/).map((x, i) => ({ text: x, gap: i % 2 === 1 })).filter((x) => x.text);
}
export const plainLine = (text: string): string => text.replace(/\[\[|\]\]/g, '');
/** The gaps of a conversation in order, for the key. */
export const gapKey = (g: CourseGuru): string[] => g.conversation.lines.flatMap((l) => gapParts(l.text).filter((x) => x.gap).map((x) => x.text));
/** A test sentence with its answer in place. */
export const testFull = (x: { prompt: string; answer: string }): string => x.prompt.replace('___', x.answer);

export const CG_PRINTS = ['student', 'teacher'] as const;
export type CGPrint = (typeof CG_PRINTS)[number];
