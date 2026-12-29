// The class being taught, and the classes a student has had (Sam, 29 Dec 2026: «track what was done covered and taught, mistakes etc for each
// session / class as my class report record»). The teacher starts and ends a class; in between, every screen that teaches or asks something
// notes it here. With no class on, every call does nothing, so nothing is kept of ordinary practice beyond the learner's own progress.
//
// What a class does to the student's own progress: a wrong answer joins their mistakes and comes back in their review, as in practice; a right
// answer given in class view, with the teacher's help, never marks a word as known. Practice screens used in a class count as they always do.
// The records are kept per student on this device (IndexedDB «classes:<slot>») and leave it only in a file or link the teacher makes.
// Format: src/classrecord/format.ts, the same in Hanashishou (src/classlog/index.ts there has the same calls).
import {
  addAnswer, addCovered, closeActivity, closeRecord, isEmptyRecord, mergeRecords, newRecord, setResult, STALE_MS, startActivity, type ActivityStart, type Answer, type ClassRecord, type Covered, type Score,
} from '../classrecord/format';
import { contentFor, srsKey } from './content';
import { course, courseOfId } from './course';
import * as db from './db';
import { logMistakeQuiet, onAnswer } from './mistakes';
import { isConceptItem, noteIdea, noteMiss } from './review';
import { activeSlot, ME, sidOf } from './slots';
import { newSrs, Rating, review } from './srs';
import { inClassRun, update } from './state';
import type { MistakeEntry } from './types';

const OPEN = 'class:open';
const key = (slot: string): string => `classes:${slot}`;

interface OpenClass {
  slot: string;
  record: ClassRecord;
  /** When something last happened in it (ms). */
  lastAt: number;
}
let open: OpenClass | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();
/** Told when a class starts or ends (the bar at the top). */
export const onClass = (fn: () => void): void => void listeners.add(fn);
const tell = (): void => listeners.forEach((l) => l());

export const classOn = (): boolean => open !== null;
/** The class in hand is with a student (not on the device's own profile). */
export const studentClass = (): boolean => open !== null && open.slot !== ME;
export const classNow = (): { slot: string; startedAt: string; asked: number; right: number } | null =>
  open && { slot: open.slot, startedAt: open.record.startedAt, asked: open.record.activities.reduce((n, a) => n + a.asked, 0), right: open.record.activities.reduce((n, a) => n + a.right, 0) };

async function save(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = null;
  try {
    if (open) await db.set(OPEN, JSON.parse(JSON.stringify(open)));
    else await db.del(OPEN);
  } catch (e) {
    console.warn('The class could not be saved', e);
  }
}
function touch(now = Date.now()): void {
  if (!open) return;
  open.lastAt = now;
  if (!timer) timer = setTimeout(() => void save(), 400);
}

/** At the start of the app: a class cut off by a reload goes on; one nobody ended long ago is closed where it stopped. */
export async function loadClass(now = Date.now()): Promise<void> {
  try {
    open = (await db.get<OpenClass>(OPEN)) ?? null;
  } catch {
    open = null;
  }
  if (open && now - open.lastAt > STALE_MS) await classEnd(open.lastAt);
  tell();
}

/** Start recording a class for the student in use. */
export function classStart(now = Date.now()): void {
  if (open) return;
  const slot = activeSlot().id;
  const o: OpenClass = { slot, record: newRecord({ app: 'katakata', lang: course, sid: '' }, now), lastAt: now };
  open = o;
  void sidOf(slot).then((sid) => {
    o.record.sid = sid;
    void save();
  });
  touch(now);
  tell();
}

/** A class lesson or a quick class begins: with a student it is recorded; on the device's own profile it is not. */
export function classAutoStart(): void {
  if (!open && activeSlot().id !== ME) classStart();
}

/** End the class and keep its record. Null: nothing was done in it, so there is none. */
export async function classEnd(now = Date.now()): Promise<{ slot: string; record: ClassRecord } | null> {
  const o = open;
  if (!o) return null;
  open = null;
  closeRecord(o.record, now);
  if (!o.record.sid) o.record.sid = await sidOf(o.slot);
  const kept = !isEmptyRecord(o.record);
  if (kept) await addClasses(o.slot, [o.record]);
  await save();
  tell();
  return kept ? { slot: o.slot, record: o.record } : null;
}

export function classActivity(a: ActivityStart): void {
  if (!open) return;
  open.record.lang = course;
  startActivity(open.record, a);
  touch();
}
/** The screen in hand is a menu again: the activity ends there. */
export function classPause(): void {
  if (!open) return;
  closeActivity(open.record);
  touch();
}
export function classAnswer(a: Answer): void {
  if (!open) return;
  addAnswer(open.record, a);
  touch();
}
export function classCover(c: Covered): void {
  if (!open) return;
  addCovered(open.record, c);
  touch();
}
export function classResult(r: Score): void {
  if (!open) return;
  setResult(open.record, r);
  touch();
}

// ---------- Kata-Kata's own items ----------

/** An item (a card, a frame, a dialogue line, or a trainer's sentence) in words. */
export function itemText(id: string, right: string): { text: string; meaning?: { en: string; ja?: string; ms?: string } } {
  const c = contentFor(courseOfId(id));
  const card = c.cards.get(id);
  if (card) return { text: card.term, meaning: { en: card.gloss_en, ja: card.gloss_ja, ...(card.gloss_my ? { ms: card.gloss_my } : {}) } };
  const f = c.frames.get(id);
  if (f) return { text: right || f.example, ...(right && right !== f.example ? {} : { meaning: { en: f.meaning_en, ...(f.meaning_ja ? { ja: f.meaning_ja } : {}), ...(f.meaning_my ? { ms: f.meaning_my } : {}) } }) };
  const l = c.lines.get(id);
  if (l) return { text: l.line.ms, meaning: { en: l.line.en, ...(l.line.ja ? { ja: l.line.ja } : {}), ...(l.line.my ? { ms: l.line.my } : {}) } };
  return { text: right };
}

/** An answer as the mistake log writes it, noted in the class (called by the log itself for wrong ones). */
export function noteItem(ok: boolean, e: Omit<MistakeEntry, 'date'>): void {
  if (!open) return;
  const it = itemText(e.id, e.right);
  classAnswer({ id: e.id, ok, ...it, answer: e.answer, ...(e.right !== it.text && e.right !== it.meaning?.en && e.right !== it.meaning?.ja && e.right !== it.meaning?.ms ? { right: e.right } : {}) });
}

onAnswer(noteItem);

/** A word or pattern put in front of the student. */
export function coverItem(id: string): void {
  if (!open) return;
  const c = contentFor(courseOfId(id));
  if (c.cards.has(id)) classCover({ id, type: 'word', ...itemText(id, '') });
  else if (c.frames.has(id)) classCover({ id, type: 'pattern', ...itemText(id, '') });
}

/**
 * An answer on a screen that keeps nothing by itself (class view, a lesson's drill). It is noted in the class; a wrong one, in a class with a
 * student, also joins that student's own mistakes, and the word comes back in their review. While a class run plays on its copy of the learner
 * the student's part waits, and `flushClassMistakes` does it when the run ends.
 */
let waiting: Array<Omit<MistakeEntry, 'date'>> = [];
export function classOnlyAnswer(ok: boolean, e: Omit<MistakeEntry, 'date'>): void {
  if (!open) return;
  noteItem(ok, e);
  if (ok || !studentClass()) return;
  waiting.push(e);
  if (!inClassRun()) flushClassMistakes();
}
export function flushClassMistakes(): void {
  const list = waiting;
  waiting = [];
  for (const e of list) {
    logMistakeQuiet(e);
    const card = contentFor(courseOfId(e.id)).cards.has(e.id);
    if (!card && !isConceptItem(e.id)) continue;
    update((s) => {
      if (!card) {
        noteIdea(s, e.id, false);
        return noteMiss(s, e.id, e.game);
      }
      const k = srsKey(e.id);
      s.srs[k] = s.srs[k] ? review(s.srs[k], Rating.Again) : newSrs();
    });
  }
}

// ---------- the classes a student has had ----------

/** A student's classes, newest first. */
export async function classesOf(slot: string): Promise<ClassRecord[]> {
  try {
    return (await db.get<ClassRecord[]>(key(slot))) ?? [];
  } catch {
    return [];
  }
}
export async function addClasses(slot: string, records: ClassRecord[]): Promise<void> {
  await db.set(key(slot), mergeRecords(await classesOf(slot), records));
}
export async function saveClass(slot: string, record: ClassRecord): Promise<void> {
  await db.set(key(slot), (await classesOf(slot)).map((r) => (r.id === record.id ? record : r)));
}
export async function deleteClass(slot: string, id: string): Promise<void> {
  await db.set(key(slot), (await classesOf(slot)).filter((r) => r.id !== id));
}
export const dropClasses = (slot: string): Promise<void> => db.del(key(slot));

if (typeof window !== 'undefined') {
  const now = () => {
    if (timer) void save();
  };
  window.addEventListener('pagehide', now);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && now());
}
/** For tests. */
export function resetClass(): void {
  open = null;
  waiting = [];
  if (timer) clearTimeout(timer);
  timer = null;
}
