// Concept review (Sam, 22 Dec 2026): «if they make a mistake, they can review that wrong question and choose the correct
// answer, and then it also tests them on that concept using a different question or questions in the future».
//
// Every trainer question already carries its concept in its item ID: "kala:ms2:sudah:<sentence>" is the concept
// "kala:ms2:sudah" (Sudah & Selalu, Level 2, the sudah part), "nombor:jam:<reading>" is "nombor:jam". A miss does three
// things here:
//   1. the round shows the fix at once (each trainer view already does) and, a few questions later, asks a DIFFERENT question
//      of the same concept (followUp), never the same sentence again;
//   2. the concept is noted in state.review with the missed item IDs; once the learner gets REVIEW_NEEDED questions of that
//      concept right that are not the ones they missed, it is fixed and comes back for spaced checks (SPACING_DAYS: 2, 6
//      and 14 days later, one fresh question each); it leaves the list after the last check, and a miss starts it over;
//   3. later rounds of that concept steer away from the missed sentences (reviewRound), so a review never re-asks the
//      question to be memorised, only the idea behind it.
// Class runs (teacher mode) play on a copy of the learner, so nothing here reaches the learner from a class (AGENTS rule 9).
// Practice-only trainers (Lanjutan, A·B·C, Bacaan) use followUp alone and save nothing. Jangan Silap! takes part since 29 Dec 2026, so
// its ideas come back too and the revision page (kaji.ts) can say how they are going.
import { FRESH_KEEP, FRESH_TRIES, freshRound, recentRuns, replaceLatestRun } from './fresh';
import { logMistake } from './mistakes';
import { course, DEFAULT_COURSE, isCourse, type Course } from './course';
import { state, update } from './state';
import type { AppState, ConceptReview, MistakeEntry, MistakeGame } from './types';

/** Right answers on other questions of a missed concept before it counts as fixed. */
export const REVIEW_NEEDED = 2;
/**
 * Spaced review (Sam, 22 Dec 2026: «so what students missed comes back days later»): a fixed concept comes back after these
 * many days, one fresh question each time; a right answer moves it to the next gap, a miss starts it over. After the last
 * check it leaves the list. Right answers before a check is due do not count (the gap is the point).
 */
export const SPACING_DAYS = [2, 6, 14];
const DAY = 86_400_000;
/** Missed item IDs kept per concept (the newest), to steer later rounds away from them. */
export const REVIEW_KEEP = 8;
/** A missed question weighs more than a repeat of the last run (FRESH_KEEP) in reviewRound. */
export const MISSED_WEIGHT = FRESH_KEEP + 2;
/** Follow-up questions one round may add (one per missed question at most). */
export const FOLLOW_UP_MAX = 4;
/** How far after the miss the follow-up comes: «comes back later in the round». */
export const FOLLOW_UP_GAP = 3;

/** The games whose questions are concept trainers (their item IDs start with the game). */
export const CONCEPT_GAMES = ['kala', 'banding', 'sambung', 'sifat', 'nombor', 'latihan', 'silap'] as const;

/**
 * The concept of an item ID: the first three parts of a trainer ID ("kala:ms2:sudah"), the first two of a Nombor & Masa ID
 * ("nombor:jam"). A card, frame or line ID is its own concept (cards come back through the spaced review, frames through
 * their alternative sentences), so it is returned unchanged.
 */
export function conceptOf(itemId: string): string {
  const parts = itemId.split(':');
  if (parts[0] === 'nombor') return parts.slice(0, 2).join(':');
  if ((CONCEPT_GAMES as readonly string[]).includes(parts[0]) && parts.length >= 4) return parts.slice(0, 3).join(':');
  return itemId;
}

/** True for an item ID that belongs to a concept trainer (and so to concept review). */
export function isConceptItem(itemId: string): boolean {
  return conceptOf(itemId) !== itemId;
}

/** The course a concept belongs to: a course drill («latihan:en:c03a») its own, every trainer the Malay course. */
export function conceptCourse(concept: string): Course {
  const [game, c] = concept.split(':');
  return game === 'latihan' && isCourse(c) ? c : DEFAULT_COURSE;
}
/** Keeps the concepts of the course on screen, so «Practise again» in English lists English ideas only. */
export const inCourse = (r: { concept: string }): boolean => conceptCourse(r.concept) === course;

/** Note a miss on a concept in a state (pure apart from the state it is given). */
export function noteMiss(s: AppState, itemId: string, game: MistakeGame, date = new Date().toISOString()): void {
  if (!isConceptItem(itemId)) return;
  const c = conceptOf(itemId);
  const r: Record<string, ConceptReview> = (s.review ??= {});
  const was = r[c];
  // A miss starts the concept over, whatever spaced check it had reached.
  r[c] = {
    game,
    need: REVIEW_NEEDED,
    missed: [...(was?.missed ?? []).filter((x) => x !== itemId), itemId].slice(-REVIEW_KEEP),
    misses: (was?.misses ?? 0) + 1,
    last: date,
  };
}

/** True when a concept can be practised now: being fixed, or its spaced check has come round. */
export function isDue(r: ConceptReview, now = Date.now()): boolean {
  return !r.due || Date.parse(r.due) <= now;
}

/**
 * Note a right answer: it counts only when the question is not one the learner missed (a fresh question on the same idea) and
 * the concept is due. When the concept is fixed it is scheduled for its first spaced check; a passed check schedules the next;
 * after the last one the concept leaves the review list (returns true).
 */
export function noteRight(s: AppState, itemId: string, now = Date.now()): boolean {
  const c = conceptOf(itemId);
  const r = s.review?.[c];
  if (!r || r.missed.includes(itemId) || !isDue(r, now)) return false;
  r.need -= 1;
  if (r.need > 0) return false;
  const step = (r.step ?? 0) + 1;
  if (step > SPACING_DAYS.length) {
    delete s.review![c];
    if (!Object.keys(s.review!).length) delete s.review;
    return true;
  }
  r.step = step;
  r.need = 1;
  r.due = new Date(now + SPACING_DAYS[step - 1] * DAY).toISOString();
  r.at = new Date(now).toISOString();
  return false;
}

/**
 * Record one answer in a concept trainer: a wrong one goes to the mistake log (as before) and to concept review; a right one
 * counts towards clearing its concept.
 */
export function recordAnswer(ok: boolean, e: Omit<MistakeEntry, 'date'>): void {
  if (!ok) logMistake(e);
  if (!isConceptItem(e.id)) return;
  update((s) => {
    noteIdea(s, e.id, ok);
    if (!ok) noteMiss(s, e.id, e.game);
    else if (s.review?.[conceptOf(e.id)]) noteRight(s, e.id);
  });
}

// ---------------------------------------------------------------- how an idea is going

/** Answers kept per idea. */
export const IDEA_KEEP = 8;
/** An idea is strong when, of its last IDEA_LOOK answers, at least IDEA_RIGHT were right and no miss waits to be fixed. */
export const IDEA_LOOK = 5;
export const IDEA_RIGHT = 4;

/** Note one answer on a concept: a mark at the end of its trail, the oldest dropped. */
export function noteIdea(s: AppState, itemId: string, ok: boolean): void {
  if (!isConceptItem(itemId)) return;
  const c = conceptOf(itemId);
  const all = (s.ideas ??= {});
  all[c] = ((all[c] ?? '') + (ok ? '1' : '0')).slice(-IDEA_KEEP);
}

/** weak: missed, and not yet fixed; solid: strong; learning: begun; new: not tried yet. */
export type IdeaLevel = 'new' | 'weak' | 'learning' | 'solid';

/** The best round of a trainer part, as a share, from the records kept before there were trails (so older progress counts), or null. */
function bestRound(concept: string, s: AppState): number | null {
  const [game, lvl, part] = concept.split(':');
  const rounds = s as unknown as Record<string, Record<string, Record<string, { best: number; total: number }>> | undefined>;
  const r = game === 'nombor' ? s.nombor?.[lvl] : rounds[game + (lvl === 'ms2' ? '2' : '')]?.[lvl === 'ms2' ? 'ms' : lvl]?.[part];
  return r && typeof r.best === 'number' && r.total ? r.best / r.total : null;
}

export function ideaLevel(concept: string, s: AppState = state): IdeaLevel {
  const r = s.review?.[concept];
  if (r && !r.step) return 'weak';
  const trail = s.ideas?.[concept] ?? '';
  const last = trail.slice(-IDEA_LOOK);
  if (last.length === IDEA_LOOK) return [...last].filter((x) => x === '1').length >= IDEA_RIGHT ? 'solid' : 'learning';
  const best = bestRound(concept, s);
  if (best !== null && best >= IDEA_RIGHT / IDEA_LOOK && !trail.includes('0')) return 'solid';
  return trail || best !== null || r ? 'learning' : 'new';
}

/** Merge the trails of two copies of a learner: the longer one of each idea (they can't be put in order). None on either side: none after. */
export function mergeIdeas(a?: Record<string, string>, b?: Record<string, string>): Record<string, string> | undefined {
  if (!a || !b) return a ?? b;
  const out = { ...a };
  for (const [c, trail] of Object.entries(b)) if (trail.length > (out[c] ?? '').length) out[c] = trail;
  return out;
}

/** The concepts to practise now (being fixed, or a spaced check due), most recent miss first. */
export function dueConcepts(s: AppState = state, now = Date.now()): Array<ConceptReview & { concept: string }> {
  return Object.entries(s.review ?? {})
    .filter(([, r]) => isDue(r, now))
    .map(([concept, r]) => ({ concept, ...r }))
    .sort((a, b) => b.last.localeCompare(a.last));
}

/** The concepts whose next spaced check is still ahead, soonest first. */
export function upcomingConcepts(s: AppState = state, now = Date.now()): Array<ConceptReview & { concept: string; due: string }> {
  return Object.entries(s.review ?? {})
    .filter(([, r]) => !isDue(r, now))
    .map(([concept, r]) => ({ concept, ...r, due: r.due! }))
    .sort((a, b) => a.due.localeCompare(b.due));
}

/** Whole days until an ISO time (at least 1 for anything still ahead). */
export function daysUntil(iso: string, now = Date.now()): number {
  return Math.max(1, Math.ceil((Date.parse(iso) - now) / DAY));
}

/** Concepts waiting for review whose ID starts with a prefix ("kala:ms:", "banding:ms2:" …). */
export function dueUnder(prefix: string, s: AppState = state): string[] {
  return Object.keys(s.review ?? {}).filter((c) => c.startsWith(prefix));
}

/** Every missed item ID still under review. */
export function missedItems(s: AppState = state): Set<string> {
  return new Set(Object.values(s.review ?? {}).flatMap((r) => r.missed));
}

/**
 * A round of a concept trainer: freshRound, steering away from the sentences the learner missed (each weighs more than a
 * repeat of the last run, so a candidate round without them is preferred). `itemOf` names a question as the mistake log does.
 */
export function reviewRound<Q>(key: string, make: () => Q[], idOf: (q: Q) => string, itemOf: (q: Q) => string): Q[] {
  const missed = missedItems();
  if (!missed.size) return freshRound(key, make, idOf);
  return freshRound(key, make, idOf, FRESH_TRIES * 2, (q) => (missed.has(itemOf(q)) ? MISSED_WEIGHT : 0));
}

const followUps = new WeakSet<object>();

/** True for a question that followUp added (it is not followed up again, and the view may label it). */
export function isFollowUp(q: unknown): boolean {
  return typeof q === 'object' && q !== null && followUps.has(q);
}

/** How a trainer names its questions for followUp. */
export interface FollowUpOptions<Q> {
  /** The question's identity for «a different question»: its sentence, or its idiom / word for the Lanjutan trainers. */
  idOf: (q: Q) => string;
  /** The kind of question (pick, build, reply …, with its chapter where a round mixes chapters): the follow-up is the same kind, and takes the place of one. */
  kindOf?: (q: Q) => string;
  /** The drill's fresh-rounds key: the follow-up also avoids the drill's last runs, and is noted in the current run. */
  key?: string;
  /** How the fresh-rounds memory names a question, when not by idOf. */
  runIdOf?: (q: Q) => string;
}

/**
 * After a miss at `index`: a different question of the same concept a few places later in the round (in place). The new
 * question comes from `make` (a fresh round of the same part and level), is the same kind of question (when `kindOf` is given), and
 * is neither the missed one nor any other in the round (nor, with `key`, one of the drill's last runs). It takes the place of
 * a later question of the same kind (FOLLOW_UP_GAP places on, or the nearest after), so a round keeps its length and its mix
 * of kinds. Returns it, or null when the miss was the last question, was itself a follow-up, the round already has
 * FOLLOW_UP_MAX follow-ups, or no other question can be found.
 */
export function followUp<Q extends object>(qs: Q[], index: number, make: () => Q[], o: FollowUpOptions<Q>): Q | null {
  const missed = qs[index];
  if (!missed || index >= qs.length - 1 || followUps.has(missed) || qs.filter((q) => followUps.has(q)).length >= FOLLOW_UP_MAX) return null;
  const runId = o.runIdOf ?? o.idOf;
  const used = new Set(qs.map(o.idOf));
  const recent = new Set(o.key ? recentRuns(o.key).flat() : []);
  const pool: Q[] = [];
  for (let tries = 0; tries < 12 && pool.length < 16; tries++) {
    for (const q of make()) if (!used.has(o.idOf(q)) && !pool.some((p) => o.idOf(p) === o.idOf(q))) pool.push(q);
  }
  if (!pool.length) return null;
  const kind = o.kindOf?.(missed);
  const sameKind = kind === undefined ? pool : pool.filter((q) => o.kindOf!(q) === kind);
  const fresh = (list: Q[]) => list.filter((q) => !recent.has(runId(q)));
  // With kinds, only a question of the same kind will do (a round's mix of kinds and chapters stays as it was drawn).
  const choice = [fresh(sameKind), sameKind].find((l) => l.length);
  if (!choice) return null;
  const pick = choice[Math.floor(Math.random() * choice.length)];
  // The place: a later question of the follow-up's kind, FOLLOW_UP_GAP on or the nearest after (or before) that.
  const target = Math.min(index + 1 + FOLLOW_UP_GAP, qs.length - 1);
  const later = qs.map((_, k) => k).filter((k) => k > index && !followUps.has(qs[k]));
  if (!later.length) return null;
  const pickKind = o.kindOf?.(pick);
  const slots = pickKind === undefined ? later : later.filter((k) => o.kindOf!(qs[k]) === pickKind);
  if (!slots.length) return null;
  const slot = slots.slice().sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || b - a)[0];
  followUps.add(pick);
  qs[slot] = pick;
  if (o.key) replaceLatestRun(o.key, qs.map(runId));
  return pick;
}

/** Merge two review lists (savefile merge): the later note of each concept wins. */
export function mergeReview(a?: Record<string, ConceptReview>, b?: Record<string, ConceptReview>): Record<string, ConceptReview> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, ConceptReview> = { ...(a ?? {}) };
  const when = (r: ConceptReview) => (r.at && r.at > r.last ? r.at : r.last);
  for (const [c, r] of Object.entries(b ?? {})) if (!out[c] || when(r) > when(out[c])) out[c] = r;
  return Object.keys(out).length ? out : undefined;
}
