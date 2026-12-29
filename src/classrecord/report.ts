// The class report and the progress report, as one plain description (headings, facts, tables) that the screen, the PDF (pdf.ts) and the
// Excel file (xlsx.ts) each draw in their own way, so all three always say the same. Brief: a page to read at a glance. Detailed: every word,
// answer and class.
import { totals, type ClassMistake, type ClassRecord, type Covered, type L3, type Lang, type LevelResult } from './format';
import { kindName, pick, tr, type StringKey } from './strings';

/** A cell: text, a number, or a day (kept as a date in Excel). */
export type Cell = string | number | { day: string };
export type Block =
  | { k: 'h'; text: string }
  | { k: 'p'; text: string; muted?: boolean }
  | { k: 'facts'; rows: Array<[string, Cell]> }
  /** `w`: the share of the width of each column. `sheet`: in the detailed Excel file this table has a sheet of its own. */
  | { k: 'table'; head: string[]; rows: Cell[][]; w: number[]; sheet?: string }
  /** An item can have lines of its own, after a line break. `start`: the number of the first. */
  | { k: 'list'; items: string[]; numbered?: boolean; start?: number }
  /** What follows starts a page of its own on paper. */
  | { k: 'page' };

export interface ReportDoc {
  title: string;
  name: string;
  sub: string;
  lang: Lang;
  blocks: Block[];
}

const LOCALE: Record<Lang, string> = { en: 'en-GB', ja: 'ja-JP', ms: 'ms-MY' };
export const fmtDay = (iso: string, lang: Lang): string => new Date(iso).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: lang === 'ja' ? 'long' : 'short', year: 'numeric' });
export const fmtTime = (iso: string): string => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
export const cellText = (c: Cell, lang: Lang): string => (typeof c === 'object' ? fmtDay(c.day, lang) : String(c));
const APP: Record<ClassRecord['app'], string> = { katakata: 'Kata-Kata', hanashishou: 'Hanashishou' };
const minutes = (sec: number): number => Math.max(1, Math.round(sec / 60));

const score = (right: number, total: number, lang: Lang): string => tr(lang, 'r.of', { a: right, b: total, p: Math.round((100 * right) / total) });
const langs = (rs: ClassRecord[], lang: Lang): string => [...new Set(rs.map((r) => r.lang))].map((l) => tr(lang, `l.${l}` as StringKey)).join(', ');

/** The score cell of an activity: its result as a whole when it has one (a test), else its answers, else nothing. */
function scoreCell(a: ClassRecord['activities'][number], lang: Lang): string {
  if (a.result) return `${a.result.label ? pick(a.result.label, lang) + ' · ' : ''}${a.result.right}/${a.result.total}`;
  return a.asked ? `${a.right}/${a.asked}` : '';
}

function mistakeTable(ms: ClassMistake[], lang: Lang, detail: boolean): Block {
  const said = (m: ClassMistake) => [...new Set(m.answers.map((x) => x ?? tr(lang, 'r.dont_know')))].join(' / ');
  const right = (m: ClassMistake) => (m.right === m.text ? m.text : `${m.text}: ${m.right}`);
  return detail
    ? {
        k: 'table',
        sheet: tr(lang, 'r.mistakes'),
        head: [tr(lang, 'r.correct'), tr(lang, 'r.meaning'), tr(lang, 'r.answered'), tr(lang, 'r.times'), tr(lang, 'r.fixed')],
        rows: ms.map((m) => [right(m), pick(m.meaning, lang), said(m), m.times, m.fixed ? tr(lang, 'r.yes') : '']),
        w: [0.32, 0.26, 0.22, 0.08, 0.12],
      }
    : { k: 'table', head: [tr(lang, 'r.correct'), tr(lang, 'r.meaning'), tr(lang, 'r.answered')], rows: ms.map((m) => [right(m), pick(m.meaning, lang), said(m)]), w: [0.4, 0.32, 0.28] };
}

function coveredTable(key: 'r.words' | 'r.patterns' | 'r.points', xs: Covered[], lang: Lang): Block[] {
  if (!xs.length) return [];
  return [
    { k: 'h', text: tr(lang, key) },
    { k: 'table', sheet: tr(lang, key), head: [tr(lang, 'r.item'), tr(lang, 'r.meaning')], rows: xs.map((c) => [c.text, pick(c.meaning, lang)]), w: [0.5, 0.5] },
  ];
}

const INLINE_WORDS = 16;
const BRIEF_MISTAKES = 6;

export interface ClassDocInput {
  record: ClassRecord;
  student: string;
  lang: Lang;
  detail: boolean;
}

export function classDoc({ record: r, student, lang, detail }: ClassDocInput): ReportDoc {
  const T = totals([r]);
  const blocks: Block[] = [];
  const chapters = [...new Map(r.activities.filter((a) => a.chapter !== undefined).map((a) => [a.chapter!, a.topic])).entries()].sort((a, b) => a[0] - b[0]);
  const facts: Array<[string, Cell]> = [
    [tr(lang, 'r.date'), { day: r.startedAt }],
    [tr(lang, 'r.time'), `${fmtTime(r.startedAt)}${r.endedAt ? ` – ${fmtTime(r.endedAt)}` : ''} (${tr(lang, 'r.min', { n: r.minutes })})`],
    [tr(lang, 'r.language'), `${tr(lang, `l.${r.lang}` as StringKey)} · ${APP[r.app]}`],
  ];
  if (chapters.length) facts.push([tr(lang, 'r.chapters'), chapters.map(([n, topic]) => `${n}${topic ? `. ${pick(topic, lang)}` : ''}`).join('; ')]);
  if (T.asked) facts.push([tr(lang, 'r.answers'), score(T.right, T.asked, lang)]);
  blocks.push({ k: 'facts', rows: facts });
  if (r.note) blocks.push({ k: 'h', text: tr(lang, 'r.note') }, { k: 'p', text: r.note });
  if (r.next) blocks.push({ k: 'h', text: tr(lang, 'r.next') }, { k: 'p', text: r.next });
  if (r.activities.length)
    blocks.push(
      { k: 'h', text: tr(lang, 'r.done') },
      detail
        ? {
            k: 'table',
            sheet: tr(lang, 'r.done'),
            head: [tr(lang, 'r.time'), tr(lang, 'r.activity'), '', tr(lang, 'r.minutes'), tr(lang, 'r.right')],
            rows: r.activities.map((a) => [fmtTime(a.at), pick(a.title, lang), kindName(a.kind, lang), minutes(a.seconds), scoreCell(a, lang)]),
            w: [0.1, 0.46, 0.2, 0.1, 0.14],
          }
        : { k: 'table', head: [tr(lang, 'r.activity'), tr(lang, 'r.minutes'), tr(lang, 'r.right')], rows: sameTogether(r, lang), w: [0.66, 0.14, 0.2] },
    );
  if (T.words.length + T.patterns.length + T.points.length) {
    blocks.push({ k: 'h', text: tr(lang, 'r.taught') }, { k: 'p', text: tr(lang, 'r.taught_line', { w: T.words.length, p: T.patterns.length, g: T.points.length }) });
    if (detail) blocks.push(...coveredTable('r.words', T.words, lang), ...coveredTable('r.patterns', T.patterns, lang), ...coveredTable('r.points', T.points, lang));
    else if (T.words.length) {
      const more = T.words.length - INLINE_WORDS;
      blocks.push({ k: 'p', text: T.words.slice(0, INLINE_WORDS).map((c) => c.text).join(', ') + (more > 0 ? `, ${tr(lang, 'r.more', { n: more })}` : ''), muted: true });
    }
  }
  if (T.mistakes.length || T.asked) {
    blocks.push({ k: 'h', text: tr(lang, 'r.mistakes') });
    if (T.mistakes.length) {
      blocks.push(mistakeTable(detail ? T.mistakes : T.mistakes.slice(0, BRIEF_MISTAKES), lang, detail));
      if (!detail && T.mistakes.length > BRIEF_MISTAKES) blocks.push({ k: 'p', text: tr(lang, 'r.more', { n: T.mistakes.length - BRIEF_MISTAKES }), muted: true });
    } else blocks.push({ k: 'p', text: tr(lang, 'r.no_mistakes') });
  }
  return { title: tr(lang, 'r.class'), name: student, sub: `${fmtDay(r.startedAt, lang)} · ${tr(lang, detail ? 'r.detailed' : 'r.brief')}`, lang, blocks };
}

/** The brief list: the same activity done twice is one row, with its minutes and answers added up. */
function sameTogether(r: ClassRecord, lang: Lang): Cell[][] {
  const m = new Map<string, { title: string; sec: number; right: number; asked: number; result: string }>();
  for (const a of r.activities) {
    const was = m.get(a.ref) ?? { title: pick(a.title, lang), sec: 0, right: 0, asked: 0, result: '' };
    was.sec += a.seconds;
    was.right += a.right;
    was.asked += a.asked;
    if (a.result) was.result = scoreCell(a, lang);
    m.set(a.ref, was);
  }
  return [...m.values()].map((x) => [x.title, minutes(x.sec), x.result || (x.asked ? `${x.right}/${x.asked}` : '')]);
}

export interface ProgressInput {
  student: string;
  lang: Lang;
  detail: boolean;
  now: number;
  /** What the app knows of the student: words known, streak … */
  facts: Array<[string, Cell]>;
  /** The student's progress by chapter or part, in the app's own columns. */
  chapters?: { title?: string; head: string[]; rows: Cell[][]; w: number[] };
  levels: LevelResult[];
  /** The student's own mistake list, from classes and practice alike. */
  mistakes: ClassMistake[];
  next: string[];
  classes: ClassRecord[];
}

export function progressDoc(x: ProgressInput): ReportDoc {
  const { lang, detail } = x;
  const blocks: Block[] = [];
  const min = x.classes.reduce((n, r) => n + r.minutes, 0);
  const facts: Array<[string, Cell]> = [];
  if (x.classes.length) facts.push([tr(lang, 'r.classes'), tr(lang, 'r.classes_n', { n: x.classes.length, h: (min / 60).toFixed(1).replace(/\.0$/, '') })], [tr(lang, 'r.language'), langs(x.classes, lang)]);
  const T = totals(x.classes);
  if (T.asked) facts.push([tr(lang, 'r.answers'), score(T.right, T.asked, lang)]);
  blocks.push({ k: 'h', text: tr(lang, 'r.now') }, { k: 'facts', rows: [...facts, ...x.facts] });
  if (x.next.length) blocks.push({ k: 'h', text: tr(lang, 'r.next_steps') }, { k: 'list', items: x.next, numbered: true });
  if (x.levels.length) {
    const ls = [...x.levels].reverse();
    blocks.push(
      { k: 'h', text: tr(lang, 'r.level') },
      {
        k: 'table',
        sheet: tr(lang, 'r.level'),
        head: [tr(lang, 'r.date'), tr(lang, 'r.language'), tr(lang, 'r.level_one'), tr(lang, 'r.answers')],
        rows: (detail ? ls : ls.slice(0, 3)).map((l) => [{ day: l.at }, tr(lang, `l.${l.lang}` as StringKey), l.level, `${l.right}/${l.total}`]),
        w: [0.28, 0.28, 0.22, 0.22],
      },
    );
    const areas = ls[0].areas ?? [];
    if (areas.length) blocks.push({ k: 'table', head: [tr(lang, 'r.area'), tr(lang, 'r.level_one'), tr(lang, 'r.answers')], rows: areas.map((a) => [pick(a.name, lang), a.level ?? '', a.total ? `${a.right}/${a.total}` : '']), w: [0.5, 0.25, 0.25] });
  }
  if (x.chapters?.rows.length) {
    const { title = tr(lang, 'r.by_chapter'), ...table } = x.chapters;
    blocks.push({ k: 'h', text: title }, { k: 'table', sheet: title, ...table });
  }
  const ms = detail ? x.mistakes : x.mistakes.slice(0, BRIEF_MISTAKES);
  if (ms.length) blocks.push({ k: 'h', text: tr(lang, 'r.mistakes') }, mistakeTable(ms, lang, detail));
  blocks.push({ k: 'h', text: tr(lang, 'r.classes') });
  const cs = detail ? x.classes : x.classes.slice(0, 5);
  if (!cs.length) blocks.push({ k: 'p', text: tr(lang, 'r.no_classes'), muted: true });
  else
    blocks.push({
      k: 'table',
      sheet: tr(lang, 'r.classes'),
      head: [tr(lang, 'r.date'), tr(lang, 'r.minutes'), tr(lang, 'r.done'), tr(lang, 'r.right'), ...(detail ? [tr(lang, 'r.note')] : [])],
      rows: cs.map((r) => {
        const t1 = totals([r]);
        return [{ day: r.startedAt }, r.minutes, [...new Set(r.activities.map((a) => pick(a.title, lang)))].join('; '), t1.asked ? `${t1.right}/${t1.asked}` : '', ...(detail ? [[r.note, r.next].filter(Boolean).join(' / ')] : [])];
      }),
      w: detail ? [0.15, 0.09, 0.42, 0.1, 0.24] : [0.17, 0.11, 0.6, 0.12],
    });
  if (detail && x.classes.length) blocks.push(...coveredTable('r.words', T.words, lang), ...coveredTable('r.patterns', T.patterns, lang), ...coveredTable('r.points', T.points, lang));
  return { title: tr(lang, 'r.progress'), name: x.student, sub: `${fmtDay(new Date(x.now).toISOString(), lang)} · ${tr(lang, detail ? 'r.detailed' : 'r.brief')}`, lang, blocks };
}

/** «class-report_Name_2026-12-29.pdf». */
export function reportFilename(kind: 'class-report' | 'progress-report' | 'homework', safeStudent: string, iso: string, ext: string): string {
  const d = new Date(iso);
  return `${kind}_${safeStudent}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.${ext}`;
}
export type { L3 };
