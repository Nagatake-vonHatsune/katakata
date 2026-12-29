// Cerita: short graded stories, one for each chapter (the product spec's «Cerita Tanaka», 5.4; Sam, 24 Dec 2026: «learners can start from 0
// and read the equivalent of N2»). A story uses only words its chapter or an earlier one teaches, so reading it is also a review of them,
// and the stories grow with the chapters. Read or listened to line by line, then a few questions. Unlike a Bacaan passage nothing in it
// changes between visits: it is a story to finish, not a drill. Pure: no DOM; `recordStory` is the one thing that is saved.
//
// To add a story: one file, content/cerita/<course>/cNN.json (cNNb.json for a chapter's second story), format
// content/schema/cerita.schema.json, checked by tools/cerita-check.mjs (part of `npm run content:check`). No code changes.
import type { ShownLine, ShownQuestion } from './bacaan';
import { chapterOpen, course, coursePrefix, type Course } from './course';
import { plain, squash } from './ja';
import type { AppState, Card } from './types';

/** A text in the course's language and its meaning in the two others (the course's own language is left out). An empty `text` (a question in
 *  the early Malay chapters, which have no question words yet) shows the meaning alone. */
export interface CText {
  text: string;
  meaning: { en?: string; ja?: string; ms?: string };
}

/** A scene of the story: a picture (emoji) and its lines; `who` is the speaker of a line. */
export interface CPart {
  emoji: string;
  lines: Array<CText & { who?: string }>;
}

export interface Story {
  schema: 'katakata.cerita/1';
  lang: Course;
  /** c07, or c07b for a chapter's second story. */
  id: string;
  chapter: number;
  emoji: string;
  title: CText;
  parts: CPart[];
  questions: Array<{ q: CText; options: CText[]; answer: number }>;
  ja_review: 'pending' | 'done';
  ms_review?: 'pending' | 'done';
}

const files = import.meta.glob<Story>('../../content/cerita/*/c*.json', { eager: true, import: 'default' });

/** Every story of every course, in reading order. */
export const STORIES: Story[] = Object.values(files).sort((a, b) => a.chapter - b.chapter || a.id.localeCompare(b.id));

/** A course's stories, of the chapters that are open (course.ts). */
export const storiesFor = (c: Course = course): Story[] => STORIES.filter((s) => s.lang === c && chapterOpen(s.chapter, c));
export const storyFor = (id: string, c: Course = course): Story | undefined => storiesFor(c).find((s) => s.id === id);
export const storyOfChapter = (chapter: number, c: Course = course): Story | undefined => storiesFor(c).find((s) => s.chapter === chapter);
/** The story after this one in its course. */
export function nextStory(s: Story): Story | undefined {
  const all = storiesFor(s.lang);
  return all[all.indexOf(s) + 1];
}

/** A text in the shape the reading screens draw (bacaan.ts: `ms` holds the language being learnt, `my` Malay as a meaning). */
export const shownText = (x: CText & { who?: string }): ShownLine => ({
  ms: x.text,
  en: x.meaning.en ?? '',
  ja: x.meaning.ja ?? '',
  ...(x.meaning.ms !== undefined ? { my: x.meaning.ms } : {}),
  ...(x.who ? { who: x.who } : {}),
});

/** The questions of a visit, in the story's order, each with its options shuffled. */
export function storyQuestions(s: Story, rng: () => number): ShownQuestion[] {
  return s.questions.map((q) => {
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return { kind: 'choice', q: shownText(q.q), options: order.map((i) => shownText(q.options[i])), answer: order.indexOf(q.answer) };
  });
}

const shuffled = <T>(list: readonly T[], rng: () => number): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** Speakers that are several people at once: «Semua orang» would hold the right answer too. */
const GROUP = /^(semua|everyone|people|both|みんな)/i;

/** Two more questions for a story read again, about its own lines, so that a second visit doesn't ask only what the first did: who says a line
 *  (a story with three speakers or more), and which line comes next. Another line is picked each time. Lines that stand in the story twice are
 *  left out, as they would have two answers. */
export function againQuestions(s: Story, rng: () => number): ShownQuestion[] {
  const all = s.parts.flatMap((p) => p.lines);
  const once = (l: CText): boolean => all.filter((x) => x.text === l.text || JSON.stringify(x.meaning) === JSON.stringify(l.meaning)).length === 1;
  const out: ShownQuestion[] = [];
  const ask = (lead: 'cerita.who_says' | 'cerita.what_next', q: CText, right: ShownLine, wrong: ShownLine[]): void => {
    const options = shuffled([right, ...wrong], rng);
    out.push({ kind: 'choice', lead, q: shownText(q), options, answer: options.indexOf(right) });
  };
  const name = (who: string): ShownLine => ({ ms: who, en: '', ja: '' });
  const names = [...new Set(all.flatMap((l) => l.who ?? []))];
  const people = names.filter((n) => !GROUP.test(n) && !names.some((o) => o !== n && n.toLowerCase().includes(o.toLowerCase())));
  const said = shuffled(all.filter((l) => l.who && people.includes(l.who) && once(l) && !people.some((p) => squash(l.text).includes(squash(p)))), rng)[0];
  if (said && people.length >= 3) ask('cerita.who_says', said, name(said.who!), shuffled(people.filter((p) => p !== said.who), rng).slice(0, 2).map(name));
  const pairs = s.parts.flatMap((p) => p.lines.slice(1).map((l, i) => [p.lines[i], l] as const)).filter(([a, b]) => a !== said && once(a) && once(b));
  const next = shuffled(pairs, rng)[0];
  if (next) {
    const line = (l: CText): ShownLine => shownText({ text: l.text, meaning: l.meaning });
    ask('cerita.what_next', next[0], line(next[1]), shuffled(all.filter((l) => l !== next[0] && l !== next[1] && once(l)), rng).slice(0, 2).map(line));
  }
  return out;
}

const escape = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The cards of the story's own chapter whose word stands in the story, in the order of the chapter: the words it helps to know first.
 *  A word counts in the form its card has; «baru / baharu» counts in either. */
export function storyWords(s: Story, cards: Iterable<Card>): Card[] {
  const lines = [s.title, ...s.parts.flatMap((p) => p.lines)].map((l) => l.text);
  const text = s.lang === 'ja' ? lines.map(squash).join('\n') : lines.join('\n').toLowerCase();
  const seen = new Set<string>();
  const out: Card[] = [];
  for (const c of cards) {
    if (c.chapter !== s.chapter) continue;
    const forms = c.term.replace(/\([^)]*\)/g, '').split(/\s+\/\s+/).map((f) => (s.lang === 'ja' ? squash(f) : plain(f).toLowerCase().replace(/[.!?…]+$/, '').trim())).filter((f) => f.length > 1);
    if (!forms.some((f) => (s.lang === 'ja' ? text.includes(f) : new RegExp(`(?<![\\p{L}\\p{N}-])${escape(f)}(?![\\p{L}\\p{N}-])`, 'u').test(text)))) continue;
    const key = forms.join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

export type StoryRecord = { best: number; total: number; plays: number; last?: string };

/** The key of a story in the saved record: «c04» in the Malay course, «en:c04» in the English one. */
export const storyKey = (s: Story): string => coursePrefix(s.lang) + s.id;

export const storyRecord = (st: AppState, s: Story): StoryRecord | undefined => st.cerita?.[storyKey(s)];

/** A story read to the end, with this many questions right. The record is created with the first one, so an older saved learner is unchanged. */
export function recordStory(st: AppState, s: Story, right: number, now = new Date()): void {
  const all = (st.cerita ??= {});
  const was = all[storyKey(s)];
  all[storyKey(s)] = { best: Math.max(was?.best ?? 0, right), total: s.questions.length, plays: (was?.plays ?? 0) + 1, last: now.toISOString() };
}
