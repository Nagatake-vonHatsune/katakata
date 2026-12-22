// Fresh rounds (Sam, 12 Dec 2026: «more alternative questions so that the repeat drills don't become predictable»).
// A drill round is drawn at random already; this keeps the next run of the same drill from repeating the last ones. It draws
// candidate rounds and keeps the one that shares the fewest sentences with the last two runs of that drill (key), so a
// learner who plays a part twice in a row meets new sentences wherever the drill has them. Memory only, never saved: it lasts
// while the app is open, and class runs and the Guru area write nothing (AGENTS rule 9). Pure apart from that memory.

/** Candidate rounds drawn per run. 24 left a repeat in up to 1 run in 40 of some Jangan Silap! steps; 120 left none in 2,000. */
export const FRESH_TRIES = 120;
/** Runs remembered per drill. */
export const FRESH_KEEP = 2;

const memory = new Map<string, string[][]>();

/** The sentences (or other item IDs) a drill's last runs showed, newest first. */
export function recentRuns(key: string): string[][] {
  return memory.get(key) ?? [];
}

/** Forget every drill's recent runs (tests). */
export function forgetRecent(): void {
  memory.clear();
}

/** Note a run of a drill (its item IDs). */
export function noteRun(key: string, ids: string[]): void {
  memory.set(key, [ids, ...recentRuns(key)].slice(0, FRESH_KEEP));
}

/** Replace the newest noted run of a drill (a round changed after it was drawn: a concept-review follow-up). */
export function replaceLatestRun(key: string, ids: string[]): void {
  const runs = recentRuns(key);
  memory.set(key, [ids, ...runs.slice(1)].slice(0, FRESH_KEEP));
}

/**
 * A round of a drill that repeats as little as it can of the drill's last runs: `make` draws a round, `idOf` names an item
 * (its Malay sentence, usually). The first round with no repeat is taken; otherwise the one with the fewest, from `tries` (a repeat of the last run counts
 * double).
 */
export function freshRound<Q>(key: string, make: () => Q[], idOf: (q: Q) => string, tries = FRESH_TRIES, penalty?: (q: Q) => number): Q[] {
  // A repeat of the last run weighs more than one of the run before it. `penalty` adds weight of its own (concept review: a
  // question the learner missed weighs more than any repeat, so a review asks other questions on the same idea).
  const weight = new Map<string, number>();
  recentRuns(key).forEach((run, age) => run.forEach((id) => weight.set(id, Math.max(weight.get(id) ?? 0, FRESH_KEEP - age))));
  const repeats = (r: Q[]) => r.reduce((n, q) => n + (weight.get(idOf(q)) ?? 0) + (penalty?.(q) ?? 0), 0);
  let best = make();
  let score = repeats(best);
  for (let i = 1; i < tries && score > 0; i++) {
    const r = make();
    const s = repeats(r);
    if (s < score) [best, score] = [r, s];
  }
  noteRun(key, best.map(idOf));
  return best;
}

/**
 * A subset of a fixed list (indexes 0 … n-1), `count` long, that leaves out what the last runs used where it can, in a random
 * order. For banks of questions such as a passage's.
 */
export function freshPick(key: string, n: number, count: number, rng: () => number = Math.random): number[] {
  const recent = new Set(recentRuns(key).flat().map(Number));
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const picked = [...order.filter((i) => !recent.has(i)), ...order.filter((i) => recent.has(i))].slice(0, Math.min(count, n));
  const shown = order.filter((i) => picked.includes(i));
  noteRun(key, shown.map(String));
  return shown;
}
