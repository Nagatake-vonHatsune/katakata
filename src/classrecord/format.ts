// Class records (Sam, 29 Dec 2026: «track what was done covered and taught, mistakes etc for each session / class as my class report record»).
// This folder (src/classrecord) is the same in Kata-Kata and Hanashishou, byte for byte: the format, the report, the Excel and PDF files.
// It is pure (no storage, no app import). Each app keeps its own records: src/core/classlog.ts in Kata-Kata, src/classlog in Hanashishou.
// A record never holds the student's name: the name is looked up from the student's profile when a report is made.

export type Lang = 'en' | 'ja' | 'ms';
/** Text in the interface languages, or one string for all of them. */
export type L3 = string | { en: string; ja?: string; ms?: string };

export const ACTIVITY_KINDS = [
  'words', 'patterns', 'grammar', 'drill', 'dialogue', 'reading', 'story', 'talk', 'episode', 'roleplay', 'game', 'exam', 'check', 'review', 'practice', 'quick', 'other',
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export interface ActivityStart {
  kind: ActivityKind;
  /** A stable id: «c04/words», «kala:ms:sudah». */
  ref: string;
  title: L3;
  chapter?: number;
  /** The title of the chapter or pack. */
  topic?: L3;
}

export interface Answer {
  id: string;
  ok: boolean;
  /** The item in the language being learnt. */
  text: string;
  meaning?: L3;
  /** What was answered; null: «I don't know»; left out: not known. */
  answer?: string | null;
  /** The right answer, when it is not `text`. */
  right?: string;
}

export interface Covered {
  id: string;
  type: 'word' | 'pattern' | 'point' | 'text';
  text: string;
  meaning?: L3;
}

export interface Score {
  right: number;
  total: number;
  label?: L3;
}

export interface ClassMistake {
  id: string;
  text: string;
  meaning?: L3;
  answers: Array<string | null>;
  right: string;
  times: number;
  /** Answered right later in the same class. */
  fixed?: boolean;
}

export interface ClassActivity extends ActivityStart {
  at: string;
  seconds: number;
  asked: number;
  right: number;
  result?: Score;
  covered: Covered[];
  mistakes: ClassMistake[];
}

export interface ClassRecord {
  v: 1;
  id: string;
  app: 'katakata' | 'hanashishou';
  /** The language taught. */
  lang: Lang;
  /** The student's id, the same in both apps once linked; never the name. */
  sid: string;
  startedAt: string;
  endedAt?: string;
  minutes: number;
  activities: ClassActivity[];
  /** The teacher's note, and what to do next time. */
  note?: string;
  next?: string;
}

export interface LevelResult {
  at: string;
  lang: Lang;
  /** quick, standard, thorough … */
  pace?: string;
  /** «A2», «B1» … */
  level: string;
  right: number;
  total: number;
  areas?: Array<{ name: L3; level?: string; right: number; total: number }>;
}

/** A class nobody ended closes by itself at its last activity once this long has passed without one. */
export const STALE_MS = 90 * 60_000;
/** An activity opened and left within this time, with nothing asked, was a look and not a part of the class. */
export const GLANCE_SECONDS = 15;
const MAX_COVERED = 400;
const MAX_ANSWERS = 4;

export const newId = (p: string): string => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export function newRecord(o: { app: ClassRecord['app']; lang: Lang; sid: string }, now = Date.now()): ClassRecord {
  return { v: 1, id: newId('k'), app: o.app, lang: o.lang, sid: o.sid, startedAt: new Date(now).toISOString(), minutes: 0, activities: [] };
}

const last = (r: ClassRecord): ClassActivity | undefined => r.activities[r.activities.length - 1];
const secondsSince = (iso: string, now: number): number => Math.max(0, Math.round((now - Date.parse(iso)) / 1000));

/** Nothing asked, no score, and no word or pattern gone through (the title of a page does not count). */
export const onlyLooked = (a: ClassActivity): boolean => !a.asked && !a.result && !a.covered.some((c) => c.type === 'word' || c.type === 'pattern');

/** Close the activity in hand: its time is set, and a mere look (opened, nothing done, left at once) is dropped. */
export function closeActivity(r: ClassRecord, now = Date.now()): void {
  const a = last(r);
  if (!a || a.seconds) return;
  a.seconds = Math.max(1, secondsSince(a.at, now));
  if (onlyLooked(a) && a.seconds < GLANCE_SECONDS) r.activities.pop();
}

/** Start an activity. Going back to the one just left carries it on instead of adding a second row. */
export function startActivity(r: ClassRecord, a: ActivityStart, now = Date.now()): void {
  const open = last(r);
  if (open && !open.seconds && open.ref === a.ref) {
    // The same screen again, perhaps with a better name for it by now (its content has loaded).
    Object.assign(open, { title: a.title, ...(a.chapter !== undefined ? { chapter: a.chapter } : {}), ...(a.topic ? { topic: a.topic } : {}) });
    return;
  }
  closeActivity(r, now);
  r.activities.push({ kind: a.kind, ref: a.ref, title: a.title, ...(a.chapter !== undefined ? { chapter: a.chapter } : {}), ...(a.topic ? { topic: a.topic } : {}), at: new Date(now).toISOString(), seconds: 0, asked: 0, right: 0, covered: [], mistakes: [] });
}

/** The activity answers go to; answers that come with none open get one of their own. */
function current(r: ClassRecord, now: number): ClassActivity {
  const a = last(r);
  if (a && !a.seconds) return a;
  startActivity(r, { kind: 'practice', ref: 'practice', title: { en: 'Practice', ja: '練習', ms: 'Latihan' } }, now);
  return last(r)!;
}

export function addAnswer(r: ClassRecord, x: Answer, now = Date.now()): void {
  const a = current(r, now);
  a.asked++;
  if (x.ok) {
    a.right++;
    for (const y of r.activities) for (const m of y.mistakes) if (m.id === x.id) m.fixed = true;
    return;
  }
  // «null» is «I don't know»; left out, what was said is not known (a sentence built from tiles, a line said aloud).
  const answers = x.answer === undefined ? [] : [x.answer];
  const was = a.mistakes.find((m) => m.id === x.id);
  if (was) {
    was.times++;
    delete was.fixed;
    for (const y of answers) if (!was.answers.includes(y) && was.answers.length < MAX_ANSWERS) was.answers.push(y);
    return;
  }
  a.mistakes.push({ id: x.id, text: x.text, ...(x.meaning ? { meaning: x.meaning } : {}), answers, right: x.right ?? x.text, times: 1 });
}

export function addCovered(r: ClassRecord, c: Covered, now = Date.now()): void {
  const a = current(r, now);
  if (a.covered.length >= MAX_COVERED || a.covered.some((x) => x.id === c.id && x.type === c.type)) return;
  a.covered.push({ id: c.id, type: c.type, text: c.text, ...(c.meaning ? { meaning: c.meaning } : {}) });
}

export function setResult(r: ClassRecord, s: Score, now = Date.now()): void {
  current(r, now).result = { right: s.right, total: s.total, ...(s.label ? { label: s.label } : {}) };
}

/** End the class at `now` (or, for one nobody ended, at the time of its last activity). */
export function closeRecord(r: ClassRecord, now = Date.now()): void {
  closeActivity(r, now);
  r.endedAt = new Date(now).toISOString();
  r.minutes = Math.max(1, Math.round((now - Date.parse(r.startedAt)) / 60_000));
}

export const isEmptyRecord = (r: ClassRecord): boolean => !r.activities.length && !r.note && !r.next;

export interface ClassTotals {
  asked: number;
  right: number;
  words: Covered[];
  patterns: Covered[];
  points: Covered[];
  /** Merged across the class, most often missed first. */
  mistakes: ClassMistake[];
  chapters: number[];
}

/** Everything of one class (or of many) added up, with no word or mistake twice. */
export function totals(rs: ClassRecord[]): ClassTotals {
  const cov = new Map<string, Covered>();
  const mis = new Map<string, ClassMistake>();
  const chapters = new Set<number>();
  let asked = 0;
  let right = 0;
  for (const r of rs)
    for (const a of r.activities) {
      asked += a.asked;
      right += a.right;
      if (a.chapter !== undefined) chapters.add(a.chapter);
      for (const c of a.covered) if (!cov.has(`${c.type}:${c.id}`)) cov.set(`${c.type}:${c.id}`, c);
      for (const m of a.mistakes) {
        const was = mis.get(m.id);
        if (!was) mis.set(m.id, { ...m, answers: [...m.answers] });
        else {
          was.times += m.times;
          for (const x of m.answers) if (!was.answers.includes(x) && was.answers.length < MAX_ANSWERS) was.answers.push(x);
          if (m.fixed) was.fixed = true;
          else delete was.fixed;
        }
      }
    }
  const all = [...cov.values()];
  return {
    asked,
    right,
    words: all.filter((c) => c.type === 'word'),
    patterns: all.filter((c) => c.type === 'pattern'),
    points: all.filter((c) => c.type === 'point' || c.type === 'text'),
    mistakes: [...mis.values()].sort((a, b) => Number(!!a.fixed) - Number(!!b.fixed) || b.times - a.times),
    chapters: [...chapters].sort((a, b) => a - b),
  };
}

/** Records added to a list: one per id, the one ended later wins; newest first. */
export function mergeRecords(a: ClassRecord[], b: ClassRecord[]): ClassRecord[] {
  const m = new Map(a.map((r) => [r.id, r]));
  for (const r of b) {
    const was = m.get(r.id);
    if (!was || (r.endedAt ?? '') > (was.endedAt ?? '')) m.set(r.id, r);
  }
  return [...m.values()].sort((x, y) => y.startedAt.localeCompare(x.startedAt));
}

// ---------- records from outside (a file, or the other app's link): only the fields above, in bounds, or nothing ----------

const str = (x: unknown, n: number): string | undefined => (typeof x === 'string' ? x.slice(0, n) : undefined);
const num = (x: unknown, max = 100_000): number => (typeof x === 'number' && Number.isFinite(x) ? Math.min(max, Math.max(0, Math.round(x))) : 0);
const iso = (x: unknown): string | undefined => (typeof x === 'string' && x.length < 40 && !Number.isNaN(Date.parse(x)) ? new Date(x).toISOString() : undefined);
const list = (x: unknown, n: number): unknown[] => (Array.isArray(x) ? x.slice(0, n) : []);
const obj = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {});
export const isLang3 = (x: unknown): x is Lang => x === 'en' || x === 'ja' || x === 'ms';

function l3(x: unknown, n = 300): L3 | undefined {
  if (typeof x === 'string') return x ? x.slice(0, n) : undefined;
  const o = obj(x);
  const en = str(o.en, n);
  if (en === undefined) return undefined;
  const ja = str(o.ja, n);
  const ms = str(o.ms, n);
  return { en, ...(ja ? { ja } : {}), ...(ms ? { ms } : {}) };
}

const drop = <T extends object>(o: T): T => {
  for (const k of Object.keys(o) as Array<keyof T>) if (o[k] === undefined) delete o[k];
  return o;
};

export function cleanRecord(x: unknown): ClassRecord | null {
  const r = obj(x);
  const id = str(r.id, 60);
  const sid = str(r.sid, 60);
  const startedAt = iso(r.startedAt);
  if (r.v !== 1 || !id || !sid || !startedAt || !isLang3(r.lang) || (r.app !== 'katakata' && r.app !== 'hanashishou')) return null;
  const activities = list(r.activities, 300).flatMap((y): ClassActivity[] => {
    const a = obj(y);
    const ref = str(a.ref, 120);
    const title = l3(a.title);
    const at = iso(a.at);
    if (!ref || !title || !at) return [];
    const result = obj(a.result);
    return [
      drop({
        kind: ACTIVITY_KINDS.includes(a.kind as ActivityKind) ? (a.kind as ActivityKind) : 'other',
        ref,
        title,
        chapter: typeof a.chapter === 'number' ? num(a.chapter, 999) : undefined,
        topic: l3(a.topic),
        at,
        seconds: num(a.seconds),
        asked: num(a.asked),
        right: Math.min(num(a.right), num(a.asked)),
        result: typeof result.total === 'number' ? drop({ right: num(result.right), total: num(result.total), label: l3(result.label) }) : undefined,
        covered: list(a.covered, MAX_COVERED).flatMap((z): Covered[] => {
          const c = obj(z);
          const cid = str(c.id, 160);
          const text = str(c.text, 600);
          const type = c.type === 'word' || c.type === 'pattern' || c.type === 'point' ? c.type : 'text';
          return cid && text ? [drop({ id: cid, type, text, meaning: l3(c.meaning, 600) })] : [];
        }),
        mistakes: list(a.mistakes, 300).flatMap((z): ClassMistake[] => {
          const m = obj(z);
          const mid = str(m.id, 300);
          const text = str(m.text, 600);
          if (!mid || !text) return [];
          return [
            drop({
              id: mid,
              text,
              meaning: l3(m.meaning, 600),
              answers: list(m.answers, MAX_ANSWERS).map((v) => str(v, 600) ?? null),
              right: str(m.right, 600) ?? text,
              times: Math.max(1, num(m.times, 999)),
              fixed: m.fixed === true ? true : undefined,
            }),
          ];
        }),
      }) as ClassActivity,
    ];
  });
  return drop<ClassRecord>({ v: 1, id, app: r.app, lang: r.lang, sid, startedAt, endedAt: iso(r.endedAt), minutes: num(r.minutes, 1440), activities, note: str(r.note, 4000) || undefined, next: str(r.next, 4000) || undefined });
}

export const cleanRecords = (x: unknown): ClassRecord[] => list(x, 2000).flatMap((r) => cleanRecord(r) ?? []);
