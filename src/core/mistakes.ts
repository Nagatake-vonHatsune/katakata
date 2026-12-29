// The mistake log (Sam, 17 Nov 2026): every wrong answer in every game, for the progress report and the Teacher Desk.
// The log keeps the most recent MISTAKE_CAP entries; the count per item is kept for good. Class runs (teacher mode) play on a
// copy of the learner (beginClassRun), so nothing they do reaches this log.
import { contentFor } from './content';
import { courseOfId } from './course';
import { DAYS, FRACTIONS, formatMoney, formatNumber, MONTHS, RELATIVE, type Question, type Shown } from './nombor';
import { state, update } from './state';
import type { AppState, MistakeEntry, MistakeGame, MistakeLog } from './types';

export const MISTAKE_CAP = 300;

/** Add one wrong answer: the log keeps the newest MISTAKE_CAP entries, the item's count goes up by one. */
export function recordMistake(s: AppState, e: Omit<MistakeEntry, 'date'> & { date?: string }): void {
  const log: MistakeLog = (s.mistakes ??= { log: [], counts: {} });
  const entry: MistakeEntry = { ...e, date: e.date ?? new Date().toISOString() };
  if (!entry.decoys?.length) delete entry.decoys;
  log.log.push(entry);
  if (log.log.length > MISTAKE_CAP) log.log.splice(0, log.log.length - MISTAKE_CAP);
  log.counts[entry.id] = (log.counts[entry.id] ?? 0) + 1;
}

/** The class being recorded listens here (classlog.ts), so every answer in every game reaches it by one door. */
let listener: ((ok: boolean, e: Omit<MistakeEntry, 'date'>) => void) | null = null;
export const onAnswer = (fn: typeof listener): void => void (listener = fn);

/** An answer in a game: a wrong one goes to the learner's mistakes, and either goes to the class when one is being recorded. */
export function logAnswer(ok: boolean, e: Omit<MistakeEntry, 'date'>): void {
  listener?.(ok, e);
  if (!ok) logMistakeQuiet(e);
}
/** Record a wrong answer for the current learner (saved like any other progress). */
export const logMistake = (e: Omit<MistakeEntry, 'date'>): void => logAnswer(false, e);
/** The same, without telling the class (which has it already). */
export function logMistakeQuiet(e: Omit<MistakeEntry, 'date'>): void {
  update((s) => recordMistake(s, e));
}

/** Merge two logs (savefile merge): entries unioned and sorted by date (newest MISTAKE_CAP kept), counts the larger of each. */
export function mergeMistakes(a: MistakeLog | undefined, b: MistakeLog | undefined): MistakeLog {
  const key = (e: MistakeEntry) => `${e.date}|${e.id}|${e.game}|${e.answer ?? ''}`;
  const m = new Map<string, MistakeEntry>();
  for (const e of [...(a?.log ?? []), ...(b?.log ?? [])]) m.set(key(e), e);
  const log = [...m.values()].sort((x, y) => x.date.localeCompare(y.date)).slice(-MISTAKE_CAP);
  const counts = { ...(a?.counts ?? {}) };
  for (const [k, v] of Object.entries(b?.counts ?? {})) counts[k] = Math.max(counts[k] ?? 0, v);
  return { log, counts };
}

/** A Nombor & Masa option as text (for the log): the Malay, or the number, time, date … it shows. */
export function shownLabel(s: Shown): string {
  switch (s.kind) {
    case 'number': return formatNumber(s.n);
    case 'phone': return s.phone;
    case 'day': return DAYS[s.day];
    case 'relative': return RELATIVE[s.offset];
    case 'month': return MONTHS[s.month - 1];
    case 'date': return `${s.day}/${s.month}/${s.year}`;
    case 'fraction': return FRACTIONS.find((f) => f.id === s.id)?.sym ?? s.id;
    case 'decimal': return s.value;
    case 'percent': return `${s.value}%`;
    case 'money': return formatMoney(s.cents);
    case 'time': return `${s.h}:${String(s.m).padStart(2, '0')}`;
    case 'ms': return s.text;
  }
}

/** The item ID of a Nombor & Masa question: one per part and right answer. */
export function nomborItem(q: Question): string {
  return `nombor:${q.part}:${q.reading.text}`;
}

export interface MistakeItem {
  id: string;
  kind: 'card' | 'frame' | 'line' | 'nombor' | 'kala' | 'banding' | 'sambung' | 'sifat' | 'latihan' | 'silap';
  game: MistakeGame;
  /** The Malay of the item (the word, the sentence, the line, or the number's reading). */
  text: string;
  /** Its meaning in English and Japanese, where the content has one. */
  en?: string;
  ja?: string;
  right: string;
  /** What was answered, newest first, without repeats (null = «わからない»). */
  answers: Array<string | null>;
  decoys?: string[];
  /** Wrong answers over all time. */
  count: number;
  last: string;
  chapter?: number;
  note?: string;
  note_ja?: string;
}

/** The log grouped by item, most-missed first (then the most recent): "Mistakes to review". */
export function groupMistakes(s: AppState = state, limit = 40): MistakeItem[] {
  const by = new Map<string, MistakeItem>();
  for (const e of [...(s.mistakes?.log ?? [])].reverse()) {
    let it = by.get(e.id);
    if (!it) {
      it = { id: e.id, kind: 'card', game: e.game, text: e.right, right: e.right, answers: [], count: s.mistakes.counts[e.id] ?? 1, last: e.date };
      // Looked up in the item's own course, whichever course is on screen.
      const content = contentFor(courseOfId(e.id));
      const card = content.cards.get(e.id);
      const frame = content.frames.get(e.id);
      const line = content.lines.get(e.id);
      if (card) Object.assign(it, { kind: 'card', text: card.term, en: card.gloss_en, ja: card.gloss_ja, chapter: card.chapter, note: card.note ?? undefined, note_ja: card.note_ja ?? undefined });
      else if (frame) Object.assign(it, { kind: 'frame', text: frame.example, en: frame.meaning_en, ja: frame.meaning_ja ?? undefined, chapter: frame.chapter });
      else if (line) Object.assign(it, { kind: 'line', text: line.line.ms, en: line.line.en, ja: line.line.ja, chapter: line.chapter, note: line.line.note, note_ja: line.line.note_ja });
      else if (e.id.startsWith('nombor:')) Object.assign(it, { kind: 'nombor', text: e.right });
      else if (e.id.startsWith('kala:')) Object.assign(it, { kind: 'kala', text: e.right });
      else if (e.id.startsWith('banding:')) Object.assign(it, { kind: 'banding', text: e.right });
      else if (e.id.startsWith('sambung:')) Object.assign(it, { kind: 'sambung', text: e.right });
      else if (e.id.startsWith('sifat:')) Object.assign(it, { kind: 'sifat', text: e.right });
      else if (e.id.startsWith('latihan:')) Object.assign(it, { kind: 'latihan', text: e.right });
      else if (e.id.startsWith('silap:')) Object.assign(it, { kind: 'silap', text: e.right });
      by.set(e.id, it);
    }
    if (!it.answers.includes(e.answer) && it.answers.length < 3) it.answers.push(e.answer);
    if (e.decoys?.length) it.decoys = [...new Set([...(it.decoys ?? []), ...e.decoys])];
  }
  return [...by.values()].sort((a, b) => b.count - a.count || b.last.localeCompare(a.last)).slice(0, limit);
}
