// A homework set from what a student got wrong in class (Sam, 29 Dec 2026: «And add homework sets»). The questions are made here from the class
// records alone, so the same set can be a worksheet on paper (homeworkDoc) or be opened by link on the student's own device
// (homeworkscreen.ts), which needs nothing of the teacher's. A set holds questions and their answers, never a name or the student's id.
import { isLang3, totals, type ClassMistake, type ClassRecord, type L3, type Lang } from './format';
import { packText, unpackText } from './link';
import { fmtDay, type Block, type ReportDoc } from './report';
import { pick, tr, type StringKey } from './strings';

export type HwQuestion =
  /** One of the options is right. */
  | { k: 'choose'; ask: string; options: string[]; right: number; whole?: string; hint?: string }
  /** The words of a sentence, out of order. */
  | { k: 'order'; ask?: string; tiles: string[]; right: string; hint?: string }
  /** Said or written from memory; the student looks at the answer and marks it. */
  | { k: 'recall'; how: 'write' | 'fix'; ask: string; right: string; hint?: string };

export interface HomeworkSet {
  kind: 'homework';
  v: 1;
  /** The language learnt, and the language of the instructions and meanings. */
  lang: Lang;
  ui: Lang;
  made: string;
  qs: HwQuestion[];
}

/** At most this many mistakes in a set: a set is some ten minutes, and its link stays short enough to send in a message. */
export const HOMEWORK_MAX = 12;

/** Hanashishou keeps the rule behind a question where Kata-Kata keeps its meaning: a rule helps after the answer, and cannot be the question. */
const isRule = (m: { id: string }): boolean => /^(focus|exam):/.test(m.id);
const tokens = (s: string): string[] => s.split(/\s+/).filter(Boolean);
const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The same set gives the same order each time, on paper and on screen. */
function rng(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
function shuffled<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function choose(ask: string, right: string, others: string[], rnd: () => number, more: { whole?: string; hint?: string } = {}): HwQuestion {
  const options = shuffled([right, ...others], rnd);
  return { k: 'choose', ask, options, right: options.indexOf(right), ...more };
}
/** Where a word or phrase stands in a sentence as itself, not inside another word. -1: it does not. */
function placeOf(part: string, whole: string): number {
  const letter = /[\p{L}\p{N}]/u;
  for (let i = whole.indexOf(part); i >= 0; i = whole.indexOf(part, i + 1)) {
    const cjk = /[\u3040-\u30ff\u4e00-\u9fff]/.test(part);
    if (cjk || (!letter.test(whole[i - 1] ?? ' ') && !letter.test(whole[i + part.length] ?? ' '))) return i;
  }
  return -1;
}

interface Pool {
  text: string;
  meaning?: L3;
}

/** The one or two questions a mistake gives: first to recognise it, then to produce it. */
function questionsOf(m: ClassMistake, ui: Lang, pool: Pool[]): [HwQuestion | null, HwQuestion | null] {
  const rnd = rng(m.id + m.text);
  const said = [...new Set(m.answers.filter((x): x is string => !!x && !same(x, m.right) && !same(x, m.text)))];
  const gloss = pick(m.meaning, ui);
  const hint = isRule(m) && gloss ? { hint: gloss } : {};
  const meaning = isRule(m) ? '' : gloss;
  const words = tokens(m.text);
  const order = (ask?: string): HwQuestion | null => {
    if (words.length < 3 || words.length > 12 || new Set(words).size < 3) return null;
    let tiles = shuffled(words, rnd);
    for (let i = 0; i < 5 && tiles.join(' ') === words.join(' '); i++) tiles = shuffled(words, rnd);
    return { k: 'order', ...(ask ? { ask } : {}), tiles, right: words.join(' '), ...hint };
  };
  const at = m.right !== m.text ? placeOf(m.right, m.text) : -1;
  if (at >= 0) {
    // A gap: the sentence without its answer (and its meaning, which decides between two answers that would both be good language). What was
    // said in class is the other option, and then the thing to put right.
    const says = meaning ? ` (${meaning})` : '';
    const gap = (x: string): string => m.text.slice(0, at) + x + m.text.slice(at + m.right.length);
    const first = said.length ? choose(gap('____') + says, m.right, said.slice(0, 3), rnd, { whole: m.text, ...hint }) : order(meaning);
    const second: HwQuestion = said.length ? { k: 'recall', how: 'fix', ask: gap(said[0]) + says, right: m.text, ...hint } : { k: 'recall', how: 'write', ask: gap('____') + says, right: m.text, ...hint };
    return [first, second];
  }
  // A question and its answer: «What does she want?» «The bill».
  if (m.right !== m.text) return [said.length ? choose(m.text, m.right, said.slice(0, 3), rnd, hint) : null, { k: 'recall', how: 'write', ask: m.text, right: m.right, ...hint }];
  if (meaning && words.length <= 2) {
    // A word: its meaning asks for it. The word it was mixed up with comes first among the others.
    const others = pool.filter((p) => !same(p.text, m.text) && tokens(p.text).length <= 2 && pick(p.meaning, ui) && !same(pick(p.meaning, ui), meaning));
    const mixed = others.filter((p) => said.some((s) => same(s, p.text) || (typeof p.meaning === 'object' ? Object.values(p.meaning) : [p.meaning]).some((g) => g && same(s, g))));
    const rest = shuffled(others.filter((p) => !mixed.includes(p)), rnd);
    const wrong = [...new Set([...mixed, ...rest].map((p) => p.text))].slice(0, 3);
    return [wrong.length >= 2 ? choose(meaning, m.text, wrong, rnd) : null, { k: 'recall', how: 'write', ask: meaning, right: m.text }];
  }
  const first = order(meaning) ?? (said.length ? choose(meaning || tr(ui, 'h.which'), m.text, said.slice(0, 3), rnd, hint) : null);
  const wrongLine = said.find((s) => tokens(s).length >= 2);
  const second: HwQuestion | null = meaning ? { k: 'recall', how: 'write', ask: meaning, right: m.text } : wrongLine ? { k: 'recall', how: 'fix', ask: wrongLine, right: m.text, ...hint } : null;
  return [first, second];
}

/** A set from the mistakes of some classes that were not put right in class. Null: there is nothing to practise. */
export function homeworkOf(records: ClassRecord[], ui: Lang, now = Date.now()): HomeworkSet | null {
  if (!records.length) return null;
  // One language to a set: the one taught last.
  const lang = [...records].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0].lang;
  const T = totals(records.filter((r) => r.lang === lang));
  const todo = T.mistakes.filter((m) => !m.fixed).slice(0, HOMEWORK_MAX);
  const pool: Pool[] = [...T.mistakes.filter((m) => m.right === m.text && !isRule(m)), ...T.words];
  const all = todo.map((m) => questionsOf(m, ui, pool));
  const qs = [...all.map((q) => q[0]), ...all.map((q) => q[1])].filter((q): q is HwQuestion => !!q);
  return qs.length ? { kind: 'homework', v: 1, lang, ui, made: new Date(now).toISOString(), qs } : null;
}
export const homeworkMistakes = (records: ClassRecord[]): number => Math.min(HOMEWORK_MAX, totals(records).mistakes.filter((m) => !m.fixed).length);

// ---------- the worksheet ----------

const LETTERS = 'abcdef';
const RULE = '_'.repeat(58);
const answerOf = (q: HwQuestion): string => (q.k === 'choose' ? `(${LETTERS[q.right]}) ${q.whole ?? q.options[q.right]}` : q.right);

export function homeworkDoc(set: HomeworkSet, student: string): ReportDoc {
  const { ui } = set;
  const first = set.qs.filter((q) => q.k !== 'recall');
  const second = set.qs.filter((q) => q.k === 'recall');
  const lang = tr(ui, `l.${set.lang}` as StringKey);
  const blocks: Block[] = [];
  if (first.length)
    blocks.push(
      { k: 'h', text: tr(ui, 'h.part1') },
      { k: 'list', numbered: true, items: first.map((q) => (q.k === 'choose' ? `${q.ask}\n${q.options.map((o, i) => `(${LETTERS[i]}) ${o}`).join('    ')}` : `${q.ask ? `${q.ask}\n` : ''}[ ${q.k === 'order' ? q.tiles.join(' / ') : ''} ]\n${RULE}`)) },
    );
  if (second.length)
    blocks.push(
      { k: 'h', text: tr(ui, 'h.part2', { lang }) },
      { k: 'list', numbered: true, start: first.length + 1, items: second.map((q) => (q.k === 'recall' ? `${tr(ui, q.how === 'fix' ? 'h.fix' : 'h.write')}: ${q.ask}\n${RULE}` : '')) },
    );
  blocks.push(
    { k: 'page' },
    { k: 'h', text: tr(ui, 'h.key') },
    { k: 'list', numbered: true, items: [...first, ...second].map((q) => `${answerOf(q)}${q.hint ? `\n${q.hint}` : ''}`) },
  );
  return { title: tr(ui, 'h.title'), name: student, sub: `${fmtDay(set.made, ui)} · ${lang}`, lang: ui, blocks };
}

// ---------- the link ----------

export const packHomework = (set: HomeworkSet): Promise<string> => packText(JSON.stringify(set));

/** A set from outside: only the fields above, in bounds, or nothing. */
export function readHomework(text: string): HomeworkSet | null {
  try {
    const x = JSON.parse(text) as HomeworkSet;
    if (!x || x.kind !== 'homework' || x.v !== 1 || !isLang3(x.lang) || !isLang3(x.ui) || !Array.isArray(x.qs)) return null;
    const s = (v: unknown): string => (typeof v === 'string' ? v.slice(0, 600) : '');
    const strs = (v: unknown, n: number): string[] => (Array.isArray(v) ? v.slice(0, n).map(s).filter(Boolean) : []);
    const qs = x.qs.slice(0, 2 * HOMEWORK_MAX).flatMap((q): HwQuestion[] => {
      const hint = s(q?.hint) ? { hint: s(q.hint) } : {};
      if (q?.k === 'choose') {
        const options = strs(q.options, 6);
        return s(q.ask) && options.length > 1 && Number.isInteger(q.right) && options[q.right] ? [{ k: 'choose', ask: s(q.ask), options, right: q.right, ...(s(q.whole) ? { whole: s(q.whole) } : {}), ...hint }] : [];
      }
      if (q?.k === 'order') {
        const tiles = strs(q.tiles, 14);
        return tiles.length > 1 && [...tiles].sort().join(' ') === tokens(s(q.right)).sort().join(' ') ? [{ k: 'order', ...(s(q.ask) ? { ask: s(q.ask) } : {}), tiles, right: s(q.right), ...hint }] : [];
      }
      if (q?.k === 'recall') return s(q.ask) && s(q.right) ? [{ k: 'recall', how: q.how === 'fix' ? 'fix' : 'write', ask: s(q.ask), right: s(q.right), ...hint }] : [];
      return [];
    });
    const made = Number.isNaN(Date.parse(s(x.made))) ? new Date().toISOString() : new Date(s(x.made)).toISOString();
    return qs.length ? { kind: 'homework', v: 1, lang: x.lang, ui: x.ui, made, qs } : null;
  } catch {
    return null;
  }
}
export const unpackHomework = async (packed: string): Promise<HomeworkSet | null> => readHomework((await unpackText(packed)) ?? '');
