// The quick class in hand and what the last ones used (src/core/kilat.ts plans, src/views/kilat.ts draws). The class in hand, and where the
// teacher is in it, live in the tab's session storage, like a class lesson's place. The last picks and the last settings live in local
// storage, one entry for each learner slot and course: IDs of cards, patterns and texts only, so the next class is another one. None of it
// is learner data, and none of it goes into a memory card.
import { course } from './course';
import { HISTORY_KEEP, KILAT_FOCUS, KILAT_PACES, KILAT_SPANS, parsePlan, type KilatHistory, type KilatOptions, type KilatPlan } from './kilat';
import { activeSlot } from './slots';

const NOW = 'katakata.kilat';
const LAST = 'katakata.kilat.last';

export interface KilatNow {
  plan: KilatPlan;
  /** Index of the part in hand; -1 while the teacher looks the plan over. */
  part: number;
  done: number[];
  /** When the part in hand was opened, and when the class was started (ms since epoch). */
  since: number;
  started: number;
  /** Speaking cards the teacher marked: «2:0:3» (part, step, card) → well done or once more. */
  marks: Record<string, boolean>;
  /** Teacher mode was off before this class: it goes off again when the class ends. */
  wasOff?: true;
}

export const freshKilat = (plan: KilatPlan): KilatNow => ({ plan, part: -1, done: [], since: 0, started: 0, marks: {} });

/** A stored class; anything malformed is null. */
export function parseKilat(raw: string | null): KilatNow | null {
  if (!raw) return null;
  try {
    const x = JSON.parse(raw) as Partial<KilatNow>;
    const plan = parsePlan(x.plan);
    if (!plan || typeof x.part !== 'number' || x.part < -1 || x.part >= plan.parts.length || typeof x.since !== 'number' || typeof x.started !== 'number') return null;
    if (!Array.isArray(x.done) || !x.done.every((n) => typeof n === 'number') || !x.marks || typeof x.marks !== 'object') return null;
    return { plan, part: x.part, done: x.done, since: x.since, started: x.started, marks: x.marks, ...(x.wasOff ? { wasOff: true as const } : {}) };
  } catch {
    return null;
  }
}

/** The class in hand in the course on screen, if there is one. */
export function loadKilat(): KilatNow | null {
  try {
    const x = parseKilat(sessionStorage.getItem(NOW));
    return x && x.plan.course === course ? x : null;
  } catch {
    return null;
  }
}
/** After this long a class nobody closed is over: practice on this device counts for the learner again. */
const OVER_AFTER = 6 * 3_600_000;
/** Any class under way, whichever course is on screen (a Malay trainer opened from it changes the content for a moment). */
export function kilatUnderWay(): KilatNow | null {
  try {
    const x = parseKilat(sessionStorage.getItem(NOW));
    return x && x.part >= 0 && Date.now() - x.started < OVER_AFTER ? x : null;
  } catch {
    return null;
  }
}
export function saveKilat(x: KilatNow | null): void {
  try {
    if (x) sessionStorage.setItem(NOW, JSON.stringify(x));
    else sessionStorage.removeItem(NOW);
  } catch {
    // Storage off: the class still runs, it just forgets its place on reload.
  }
}

/** Move to part `i`: the one being left is done and the clock starts again. */
export function goPart(x: KilatNow, i: number, now: number): KilatNow {
  const part = Math.max(0, Math.min(x.plan.parts.length - 1, i));
  if (part === x.part) return x;
  const done = x.part < 0 || x.done.includes(x.part) ? x.done : [...x.done, x.part].sort((a, b) => a - b);
  return { ...x, part, done, since: now, started: x.started || now };
}

interface Last {
  options?: Partial<KilatOptions>;
  history?: KilatHistory;
}
const lastKey = (): string => `${activeSlot().id}:${course}`;
function readAll(): Record<string, Last> {
  try {
    const x = JSON.parse(localStorage.getItem(LAST) ?? '{}') as unknown;
    return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, Last>) : {};
  } catch {
    return {};
  }
}
function writeLast(change: (x: Last) => Last): void {
  try {
    const all = readAll();
    all[lastKey()] = change(all[lastKey()] ?? {});
    localStorage.setItem(LAST, JSON.stringify(all));
  } catch {
    // Storage off or full: the next class may repeat something.
  }
}

/** What the last classes used, newest first. */
export function kilatHistory(): KilatHistory {
  const h = readAll()[lastKey()]?.history;
  const list = (x: unknown): x is string[] => Array.isArray(x) && x.every((y) => typeof y === 'string');
  return Array.isArray(h) ? h.filter((x) => !!x && list(x.keys) && list(x.items)).slice(0, HISTORY_KEEP) : [];
}
export const saveHistory = (history: KilatHistory): void => writeLast((x) => ({ ...x, history }));

/** The settings of the last class, where they still make sense. */
export function lastOptions(): Partial<KilatOptions> {
  const o = readAll()[lastKey()]?.options ?? {};
  return {
    ...(typeof o.minutes === 'number' ? { minutes: o.minutes } : {}),
    ...(o.pace && KILAT_PACES.includes(o.pace) ? { pace: o.pace } : {}),
    ...(o.focus && KILAT_FOCUS.includes(o.focus) ? { focus: o.focus } : {}),
    ...(o.span && KILAT_SPANS.includes(o.span) ? { span: o.span } : {}),
    ...(typeof o.upto === 'number' ? { upto: o.upto } : {}),
  };
}
export const saveOptions = (options: KilatOptions): void => writeLast((x) => ({ ...x, options }));
