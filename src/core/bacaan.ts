// Bacaan: a short reading passage for each Kelas chapter (Sam, 12 Dec 2026). It confirms the chapter's words and shows its
// sentence patterns; the same text is a listening exercise (the device voice reads it, text hidden) and a speaking one (the
// learner reads it aloud, then hears the model). The passage is dynamic: its slots ({people}, {place.1} …) take new values on
// every visit, and the comprehension questions follow the values drawn, so a repeat visit is a new text with the same
// structures. Each chapter has a second text (cNNb.json, 23 Dec 2026) of another kind (a notice, a letter, messages, a
// review) whose fixed questions ask why, what next and which word. Pure: no DOM, no state. Content: content/bacaan/cNN.json
// (format content/schema/bacaan.schema.json).
//
// The format is meant to carry exam-style reading later (SKBMW and the like): a passage with no slots and `choice` questions
// with fixed options is a plain static text.

import { chapterOpen, course, type Course } from './course';

/** `ms` is the text in the language of the course (Malay in the Malay course, English in the English one); en, ja and `my` (Malay,
 *  another course's passages) are its meaning. An English line has an empty `en`. */
export interface BText {
  ms: string;
  en: string;
  ja: string;
  my?: string;
}

/** A question about the passage. `pick`: the answer is the value a slot drew, the options are other values of the same pool.
 *  `truefalse`: a statement about the passage, shown with the drawn value (true) or another value of the pool (false).
 *  `choice`: fixed options, `answer` the index of the right one (for static, exam-style texts). */
export interface BQuestion {
  kind: 'pick' | 'truefalse' | 'choice';
  /** pick, choice: the question. truefalse: the statement. Malay with {slot} references; en and ja are its meaning. An empty
   *  `ms` asks in the interface language only (early chapters have no question words yet: «siapa» is chapter 2). */
  q: BText;
  /** pick: the slot whose value answers; truefalse: the slot swapped for another value when the statement is false. */
  slot?: string;
  options?: BText[];
  answer?: number;
  /** A deeper question, and what it asks for; the older questions, which mostly ask for a detail, have none. */
  skill?: ReadingSkill;
}

/** What a deeper question asks for: the main idea, which one is not so, a word in its place, who or what a word points to,
 *  what comes first, what follows from the text, why something is so, or a detail the older questions leave out. */
export type ReadingSkill = 'main' | 'not' | 'word' | 'refer' | 'order' | 'infer' | 'reason' | 'detail';

export interface BPassage {
  chapter: number;
  /** 2 for a chapter's second text (cNNb.json); absent for the first. */
  part?: 2;
  /** Shown above the text. */
  title: BText;
  /** One line in the interface language that sets the scene (en, ja; ms is the Malay heading's own language). */
  setting: { en: string; ja: string; my?: string };
  /** The course it belongs to; absent for Malay. */
  lang?: Course;
  /** The frames (sentence patterns) of the chapter that the passage shows, by id (ms-cNN-fNN). */
  frames: string[];
  /** Pools of values. A reference {pool} or {pool.0} takes the first value drawn, {pool.1} the second: never the same value. */
  pools: Record<string, BText[]>;
  /** The text, one sentence or short group of sentences a line; `who` names the speaker of a line in a dialogue text (it may
   *  hold a reference: {people}). */
  lines: Array<BText & { who?: string }>;
  questions: BQuestion[];
  /** How many of `questions` a visit asks (default: all). With a bank longer than this, each visit asks a different set, in a
   *  different order, so a repeat visit cannot be answered from memory (Sam, 12 Dec 2026). */
  ask?: number;
  ja_review: 'pending' | 'done';
}

export type Rng = () => number;

/** The values drawn for one visit: per pool, the order its values take ({pool.0} = order[0]). */
export type Draw = Record<string, number[]>;

const REF = /\{(\w+)(?:\.(\d+))?\}/g;

/** Pool references used in a text, as «pool.i». */
export function refs(s: string): string[] {
  return [...s.matchAll(REF)].map((m) => `${m[1]}.${m[2] ?? 0}`);
}

/** A seeded generator (the same one the drills' tests use), so a visit can be replayed from its seed. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(xs: T[], rng: Rng): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function draw(p: BPassage, rng: Rng): Draw {
  const d: Draw = {};
  for (const [k, vals] of Object.entries(p.pools)) d[k] = shuffled(vals.map((_, i) => i), rng);
  return d;
}

function parseRef(r: string): [string, number] {
  const [pool, i] = r.split('.');
  return [pool, Number(i ?? 0)];
}

/** The value a reference takes in a draw. */
export function valueOf(p: BPassage, d: Draw, ref: string): BText {
  const [pool, i] = parseRef(ref);
  return p.pools[pool][d[pool][i]];
}

/** A text with its references filled, in one language. `over` replaces one reference's value (a false statement). */
export function fill(p: BPassage, d: Draw, text: BText, lang: keyof BText, over?: { ref: string; value: BText }): string {
  const src = text[lang] ?? '';
  return src.replace(REF, (_m, pool: string, i: string | undefined, at: number) => {
    const ref = `${pool}.${i ?? 0}`;
    const v = (over && over.ref === ref ? over.value : valueOf(p, d, ref))[lang] ?? '';
    // A sentence that opens with a value («{dish} dimasak …», «Good evening. {n} tickets …») opens with a capital.
    return at === 0 || /[.?!]\s+$/.test(src.slice(0, at)) ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  });
}

export interface ShownLine {
  ms: string;
  en: string;
  ja: string;
  my?: string;
  who?: string;
}

export interface ShownQuestion {
  kind: BQuestion['kind'];
  /** What is asked about `q`, when `q` is a line of the text and not a question of its own (a story read again; a key of i18n/). */
  lead?: 'cerita.who_says' | 'cerita.what_next';
  /** The question or statement, filled. */
  q: ShownLine;
  /** The options (pick, choice) in the order shown; truefalse has none (true / false buttons). */
  options: ShownLine[];
  /** Index of the right option; for truefalse, 0 = true, 1 = false. */
  answer: number;
}

export interface ShownPassage {
  chapter: number;
  title: BText;
  setting: { en: string; ja: string; my?: string };
  lines: ShownLine[];
  questions: ShownQuestion[];
  /** The index in the passage's `questions` of each question shown, in the order shown. */
  asked: number[];
}

const shown = (t: BText): ShownLine => ({ ms: t.ms, en: t.en, ja: t.ja, ...(t.my !== undefined ? { my: t.my } : {}) });

/** How many options a pick question shows (the right one and up to three others from the pool). */
export const PICK_OPTIONS = 4;

/** How many questions a visit asks. */
export const askCount = (p: BPassage): number => Math.min(p.ask ?? p.questions.length, p.questions.length);

/** How many deeper questions (`skill`) a visit asks, when the passage has that many. */
export const DEEP_ASK = 2;

/** The questions a new visit asks: `askCount` of them, DEEP_ASK of them deeper ones, each kind drawn by `pick` (the views pass
 *  freshPick, which leaves out what the last visits asked), in a new order. */
export function visitQuestions(p: BPassage, pick: (kind: 'deep' | 'plain', n: number, count: number) => number[], rng: Rng = Math.random): number[] {
  const all = p.questions.map((_, i) => i);
  const deep = all.filter((i) => p.questions[i].skill);
  const plain = all.filter((i) => !p.questions[i].skill);
  const nDeep = Math.min(DEEP_ASK, deep.length);
  const nPlain = Math.min(askCount(p) - nDeep, plain.length);
  return shuffled([...pick('plain', plain.length, nPlain).map((i) => plain[i]), ...pick('deep', deep.length, nDeep).map((i) => deep[i])], rng);
}

/** One visit's passage: the text and questions with every reference filled from a draw. `asked` names the questions to ask, in
 *  order (indexes into `questions`); without it, `askCount` of them are drawn in a random order. */
export function build(p: BPassage, rng: Rng, asked?: number[]): ShownPassage {
  const d = draw(p, rng);
  const ids = asked ?? shuffled(p.questions.map((_, i) => i), rng).slice(0, askCount(p));
  const line = (t: BText & { who?: string }, over?: { ref: string; value: BText }): ShownLine => ({
    ms: fill(p, d, t, 'ms', over),
    en: fill(p, d, t, 'en', over),
    ja: fill(p, d, t, 'ja', over),
    ...(t.my !== undefined ? { my: fill(p, d, t, 'my', over) } : {}),
    ...(t.who ? { who: t.who.replace(REF, (_m, pool: string, i?: string) => valueOf(p, d, `${pool}.${i ?? 0}`).ms) } : {}),
  });
  const questions = ids.map((qi): ShownQuestion => {
    const q = p.questions[qi];
    if (q.kind === 'choice') {
      const order = shuffled(q.options!.map((_, i) => i), rng);
      return { kind: 'choice', q: line(q.q), options: order.map((i) => shown(q.options![i])), answer: order.indexOf(q.answer!) };
    }
    const ref = q.slot!.includes('.') ? q.slot! : `${q.slot}.0`;
    const [pool, i] = parseRef(ref);
    const right = d[pool][i];
    if (q.kind === 'pick') {
      // Wrong options: other values of the pool, those the passage used first (they are in the text, so the learner must
      // read for the right one), then the rest.
      const used = new Set(usedIndexes(p, pool).map((j) => d[pool][j]));
      const others = d[pool].filter((v) => v !== right);
      const wrong = [...others.filter((v) => used.has(v)), ...shuffled(others.filter((v) => !used.has(v)), rng)].slice(0, PICK_OPTIONS - 1);
      const order = shuffled([right, ...wrong], rng);
      return { kind: 'pick', q: line(q.q), options: order.map((v) => shown(p.pools[pool][v])), answer: order.indexOf(right) };
    }
    // truefalse: half the time the slot takes a value the passage did not give it.
    const truth = rng() < 0.5;
    if (truth) return { kind: 'truefalse', q: line(q.q), options: [], answer: 0 };
    const usedHere = new Set(usedIndexes(p, pool).map((j) => d[pool][j]));
    const pool2 = d[pool].filter((v) => v !== right);
    const prefer = pool2.filter((v) => !usedHere.has(v));
    const other = (prefer.length ? prefer : pool2)[Math.floor(rng() * (prefer.length ? prefer.length : pool2.length))];
    return { kind: 'truefalse', q: line(q.q, { ref, value: p.pools[pool][other] }), options: [], answer: 1 };
  });
  return { chapter: p.chapter, title: p.title, setting: p.setting, lines: p.lines.map((l) => line(l)), questions, asked: ids };
}

/** The positions of a pool the passage's lines refer to ({place.0}, {place.1} → [0, 1]). */
export function usedIndexes(p: BPassage, pool: string): number[] {
  const s = new Set<number>();
  for (const l of p.lines) for (const r of [...refs(l.ms), ...refs(l.who ?? '')]) if (r.startsWith(pool + '.')) s.add(parseRef(r)[1]);
  return [...s].sort((a, b) => a - b);
}

/** Problems in a passage's shape (the unit test and the content check run it): unknown pools, positions past a pool's size,
 *  references that differ between the languages, questions with too few values to choose from. */
export function shapeProblems(p: BPassage): string[] {
  const out: string[] = [];
  const where = `${p.lang ? p.lang + ' ' : ''}c${String(p.chapter).padStart(2, '0')}${p.part === 2 ? 'b' : ''}`;
  const checkText = (t: BText, at: string) => {
    const base = t.ms ? 'ms' : 'en';
    const ms = refs(t[base]).sort().join(' ');
    for (const lang of ['en', 'ja', ...(p.lang ? (['my'] as const) : [])] as const)
      if (!(p.lang === lang && !t[lang]) && refs(t[lang] ?? '').sort().join(' ') !== ms) out.push(`${where} ${at}: ${lang} references differ from ${base}`);
    for (const r of refs(t[base])) {
      const [pool, i] = parseRef(r);
      if (!p.pools[pool]) out.push(`${where} ${at}: no pool «${pool}»`);
      else if (i >= p.pools[pool].length) out.push(`${where} ${at}: «${r}» but the pool has ${p.pools[pool].length} values`);
    }
  };
  p.lines.forEach((l, i) => checkText(l, `line ${i + 1}`));
  p.questions.forEach((q, i) => {
    const at = `question ${i + 1}`;
    checkText(q.q, at);
    if (q.kind === 'choice') {
      if (!q.options || q.options.length < 2 || q.answer === undefined || q.answer >= q.options.length) out.push(`${where} ${at}: a choice needs options and an answer`);
      return;
    }
    const ref = q.slot && (q.slot.includes('.') ? q.slot : `${q.slot}.0`);
    const pool = ref && parseRef(ref)[0];
    if (!pool || !p.pools[pool]) return void out.push(`${where} ${at}: no slot`);
    if (!p.lines.some((l) => [...refs(l.ms), ...refs(l.who ?? '')].includes(ref!))) out.push(`${where} ${at}: «${ref}» is not in the text`);
    if (q.kind === 'pick' && p.pools[pool].length < 3) out.push(`${where} ${at}: a pick needs a pool of 3 or more`);
    if (q.kind === 'truefalse' && p.pools[pool].length <= usedIndexes(p, pool).length) out.push(`${where} ${at}: the pool has no value the text leaves unused`);
    if (q.kind === 'truefalse' && !q.q.ms) out.push(`${where} ${at}: a statement needs its Malay`);
    if (q.kind === 'truefalse' && !refs(q.q.ms).includes(ref!)) out.push(`${where} ${at}: the statement does not use «${ref}»`);
  });
  for (const [k, vals] of Object.entries(p.pools)) {
    const seen = new Set<string>();
    for (const v of vals) {
      if (seen.has(v.ms)) out.push(`${where} pool ${k}: «${v.ms}» twice`);
      seen.add(v.ms);
    }
  }
  return out;
}

/** Every Malay string a passage can show or speak: each line and question with each value of every pool in turn, and every
 *  option. The stage checker runs over these at the passage's chapter (tests/unit/bacaan.test.ts). */
export function allMalay(p: BPassage): string[] {
  const out = new Set<string>();
  const texts: BText[] = [...p.lines, ...p.questions.map((q) => q.q)];
  for (const q of p.questions) for (const o of q.options ?? []) out.add(o.ms);
  const base: Draw = {};
  for (const [k, vals] of Object.entries(p.pools)) base[k] = vals.map((_, i) => i);
  for (const t of texts) {
    if (!t.ms) continue;
    out.add(fill(p, base, t, 'ms'));
    for (const r of refs(t.ms)) {
      const [pool] = parseRef(r);
      for (const v of p.pools[pool]) out.add(fill(p, base, t, 'ms', { ref: r, value: v }));
    }
  }
  return [...out];
}

const files = import.meta.glob<BPassage>('../../content/bacaan/c*.json', { eager: true, import: 'default' });

const inOrder = Object.values(files).sort((a, b) => a.chapter - b.chapter);
/** Every chapter's first Malay passage, by chapter. */
export const PASSAGES: BPassage[] = inOrder.filter((p) => p.part !== 2);
/** Every chapter's second Malay passage, by chapter. */
export const SECOND_PASSAGES: BPassage[] = inOrder.filter((p) => p.part === 2);

// ---------------------------------------------------------------- other courses (katakata.bacaan/2, content/<lang>/bacaan/cNN.json, second texts cNNb.json)

interface CourseText {
  text: string;
  meaning: { en?: string; ja?: string; ms: string };
}
export interface CoursePassage {
  schema: 'katakata.bacaan/2';
  lang: Course;
  chapter: number;
  part?: 2;
  title: CourseText;
  setting: { en: string; ja: string; ms: string };
  patterns: string[];
  pools: Record<string, CourseText[]>;
  lines: Array<CourseText & { who?: string }>;
  questions: Array<{ kind: BQuestion['kind']; q: CourseText; slot?: string; options?: CourseText[]; answer?: number; skill?: ReadingSkill }>;
  ask?: number;
  ja_review: 'pending' | 'done';
}

/** A passage of another course in the shape above. A line has no meaning in its own language; a pool value with none is its own (it fills the questions asked in that language). */
export function readPassage(f: CoursePassage): BPassage {
  const one = (x: CourseText, own = false): BText => ({ ms: x.text, en: x.meaning.en ?? (own ? x.text : ''), ja: x.meaning.ja ?? (own ? x.text : ''), my: x.meaning.ms });
  return {
    chapter: f.chapter,
    ...(f.part ? { part: f.part } : {}),
    lang: f.lang,
    title: one(f.title),
    setting: { en: f.setting.en, ja: f.setting.ja, my: f.setting.ms },
    frames: f.patterns,
    pools: Object.fromEntries(Object.entries(f.pools).map(([k, v]) => [k, v.map((x) => one(x, true))])),
    lines: f.lines.map((l) => ({ ...one(l), ...(l.who ? { who: l.who } : {}) })),
    questions: f.questions.map((q): BQuestion => ({ kind: q.kind, q: one(q.q), ...(q.slot ? { slot: q.slot } : {}), ...(q.options ? { options: q.options.map((o) => one(o)), answer: q.answer } : {}), ...(q.skill ? { skill: q.skill } : {}) })),
    ...(f.ask ? { ask: f.ask } : {}),
    ja_review: f.ja_review,
  };
}

const courseFiles = import.meta.glob<CoursePassage>('../../content/*/bacaan/c*.json', { eager: true, import: 'default' });
/** Every passage of the other courses. */
export const COURSE_PASSAGES: BPassage[] = Object.values(courseFiles).map(readPassage).sort((a, b) => a.chapter - b.chapter);

/** The passage of an open chapter of the course on screen: the first, or its second text. */
export function passageFor(chapter: number, c: Course = course, part: 1 | 2 = 1): BPassage | undefined {
  if (!chapterOpen(chapter, c)) return undefined;
  const from = c === 'ms' ? (part === 2 ? SECOND_PASSAGES : PASSAGES) : COURSE_PASSAGES.filter((p) => p.lang === c && (p.part ?? 1) === part);
  return from.find((p) => p.chapter === chapter);
}
