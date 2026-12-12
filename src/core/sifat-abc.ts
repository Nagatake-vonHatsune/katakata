// Warna & Saiz · A·B·C (比べ方): a step-by-step drill pack on comparing, in the style of Hanashishou's Focus packs (a short
// explanation, a few graded items, slip notes). It climbs one ladder with Warna & Saiz's own things, told apart by colour:
//   A  «Epal merah besar.»                          the plain adjective (chapter 5)
//   B  «Epal merah lebih besar daripada epal hijau.» lebih … daripada (chapter 6)
//   C  «Epal merah sama besar dengan epal hijau.»    sama … dengan, and the se- whole words setinggi, semahal (chapter 6)
//   D  «Epal kuning paling besar.»                   paling (chapter 6)
//   E  «Epal kuning terbesar.»                       the ter- whole words terbesar, termurah (chapter 6); chapter 16 adds
//                                                    terdekat, terjauh, tertua, termuda (shown on the card, drilled in Lebih & Paling)
// Words: core ledger rows only, each placed no later than its step's chapter (tests/unit/sifat-abc.test.ts runs the stage checker).
// Practice only: no record, nothing written. Route #/sifat/ms/abc[/<step>]. Japanese is a draft (`ja_review: pending`).
import type { Reading } from './nombor';

export type Rng = () => number;
export const ABC_JA_REVIEW = 'pending';

export type AbcStep = 'a' | 'b' | 'c' | 'd' | 'e';
export const ABC_STEPS: AbcStep[] = ['a', 'b', 'c', 'd', 'e'];
/** The chapter each step opens at (a learner before it sees the step locked; a teacher's device sees all). */
export const ABC_STEP_CHAPTER: Record<AbcStep, number> = { a: 5, b: 6, c: 6, d: 6, e: 6 };
/** The chapter that adds the distance and age ter- words to step E's card (Lebih & Paling Level 2). */
export const ABC_TER16 = 16;
/** The Malay headline of each step. */
export const ABC_STEP_MS: Record<AbcStep, string> = { a: 'besar', b: 'lebih besar', c: 'sama besar', d: 'paling besar', e: 'terbesar' };
/** Where each step's Lebih & Paling practice lives (step A goes back to Warna & Saiz's sizes). */
export const ABC_LINK: Record<AbcStep, string> = { a: '#/sifat/ms/saiz', b: '#/banding/ms/lebih', c: '#/banding/ms/sama', d: '#/banding/ms/paling', e: '#/banding/ms/paling' };
export const ABC_LINK16 = '#/banding/ms/ter/2';

// ---------------------------------------------------------------- words

export interface AbcAdj {
  ms: string;
  ledger: string;
  /** +1: a bigger value means more of it; -1: a smaller value means more of it. */
  pole: 1 | -1;
  en: { base: string; more: string; most: string };
  ja: string;
  /** The chapter 6 whole word for «sama … dengan» (no «dengan» after it). */
  se?: { word: string; ledger: string };
  /** The chapter 6 whole word for «paling …». */
  ter?: { word: string; ledger: string };
}
const ADJ: Record<string, AbcAdj> = {
  besar: { ms: 'besar', ledger: 'L-0237', pole: 1, en: { base: 'big', more: 'bigger', most: 'the biggest' }, ja: '大きいです', ter: { word: 'terbesar', ledger: 'L-0276' } },
  kecil: { ms: 'kecil', ledger: 'L-0238', pole: -1, en: { base: 'small', more: 'smaller', most: 'the smallest' }, ja: '小さいです' },
  tinggi: { ms: 'tinggi', ledger: 'L-0144', pole: 1, en: { base: 'tall', more: 'taller', most: 'the tallest' }, ja: '高いです', se: { word: 'setinggi', ledger: 'L-0269' } },
  rendah: { ms: 'rendah', ledger: 'L-0240', pole: -1, en: { base: 'low', more: 'lower', most: 'the lowest' }, ja: '低いです' },
  mahal: { ms: 'mahal', ledger: 'L-0121', pole: 1, en: { base: 'expensive', more: 'more expensive', most: 'the most expensive' }, ja: '高いです', se: { word: 'semahal', ledger: 'L-0270' } },
  murah: { ms: 'murah', ledger: 'L-0122', pole: -1, en: { base: 'cheap', more: 'cheaper', most: 'the cheapest' }, ja: '安いです', ter: { word: 'termurah', ledger: 'L-0275' } },
};
export const ABC_ADJS = ADJ;

/** A thing in three colours and what is compared about it: size (drawn to scale), height (houses) or price (tags). */
export interface AbcSet {
  id: string;
  noun: { ms: string; ledger: string; en: string; ja: string };
  colours: Array<{ id: string; ms: string; ledger: string; en: string; ja: string }>;
  adjs: [string, string];
  draw: 'scale' | 'building' | 'tags';
  /** The values a picture can give a thing (scale steps, metres, ringgit). */
  values: number[];
  unit?: string;
}
const C = {
  merah: { id: 'merah', ms: 'merah', ledger: 'L-0226', en: 'red', ja: '赤い' },
  kuning: { id: 'kuning', ms: 'kuning', ledger: 'L-0228', en: 'yellow', ja: '黄色い' },
  hijau: { id: 'hijau', ms: 'hijau', ledger: 'L-0229', en: 'green', ja: '緑の' },
  biru: { id: 'biru', ms: 'biru', ledger: 'L-0230', en: 'blue', ja: '青い' },
  hitam: { id: 'hitam', ms: 'hitam', ledger: 'L-0234', en: 'black', ja: '黒い' },
  putih: { id: 'putih', ms: 'putih', ledger: 'L-0235', en: 'white', ja: '白い' },
  ungu: { id: 'ungu', ms: 'ungu', ledger: 'L-0231', en: 'purple', ja: '紫の' },
  coklat: { id: 'coklat', ms: 'coklat', ledger: 'L-0233', en: 'brown', ja: '茶色の' },
  kelabu: { id: 'kelabu', ms: 'kelabu', ledger: 'L-0236', en: 'grey', ja: '灰色の' },
};
export const ABC_SETS: AbcSet[] = [
  { id: 'epal', noun: { ms: 'epal', ledger: 'L-1003', en: 'apple', ja: 'りんご' }, colours: [C.merah, C.hijau, C.kuning], adjs: ['besar', 'kecil'], draw: 'scale', values: [1, 2, 3] },
  { id: 'rumah', noun: { ms: 'rumah', ledger: 'L-0070', en: 'house', ja: '家' }, colours: [C.merah, C.biru, C.kuning], adjs: ['tinggi', 'rendah'], draw: 'building', values: [4, 8, 12], unit: 'm' },
  { id: 'jam', noun: { ms: 'jam', ledger: 'L-0158', en: 'clock', ja: '時計' }, colours: [C.hitam, C.putih, C.biru], adjs: ['mahal', 'murah'], draw: 'tags', values: [20, 50, 90], unit: 'RM' },
  // More sets so a repeat round is not the same sentences (Sam, 12 Dec 2026): every noun is a chapter 3 row, every colour chapter 5.
  { id: 'pisang', noun: { ms: 'pisang', ledger: 'L-1004', en: 'banana', ja: 'バナナ' }, colours: [C.kuning, C.hijau, C.coklat], adjs: ['besar', 'kecil'], draw: 'scale', values: [1, 2, 3] },
  { id: 'mangga', noun: { ms: 'mangga', ledger: 'L-1005', en: 'mango', ja: 'マンゴー' }, colours: [C.hijau, C.kuning, C.merah], adjs: ['mahal', 'murah'], draw: 'tags', values: [4, 6, 9], unit: 'RM' },
  { id: 'kad', noun: { ms: 'kad', ledger: 'L-0124', en: 'card', ja: 'カード' }, colours: [C.ungu, C.kelabu, C.biru], adjs: ['mahal', 'murah'], draw: 'tags', values: [5, 10, 15], unit: 'RM' },
];
export const abcSet = (id: string): AbcSet => {
  const s = ABC_SETS.find((x) => x.id === id);
  if (!s) throw new Error(`no set ${id}`);
  return s;
};
/** Every structure word the pack says, with its ledger row. */
export const ABC_WORDS: Record<string, string> = { lebih: 'L-0265', daripada: 'L-0267', sama: 'L-0268', dengan: 'L-0077', paling: 'L-0274', dari: 'L-0054' };
/** The chapter 16 whole words step E's card names (drilled in Lebih & Paling «ter», Level 2). */
export const ABC_TER16_WORDS: Array<{ ms: string; ledger: string; en: string; ja: string }> = [
  { ms: 'terdekat', ledger: 'L-2042', en: 'the nearest', ja: '一番近い' },
  { ms: 'terjauh', ledger: 'L-2043', en: 'the farthest', ja: '一番遠い' },
  { ms: 'tertua', ledger: 'L-2044', en: 'the oldest', ja: '一番年上の' },
  { ms: 'termuda', ledger: 'L-2045', en: 'the youngest', ja: '一番若い' },
];

// ---------------------------------------------------------------- pictures and claims

/** A row of two or three of a thing, each in a colour (by index into the set's colours) with a value. */
export interface AbcShown { kind: 'row'; set: string; items: number[]; values: number[] }
/** What a sentence says. `whole`: said with the se- or ter- whole word. */
export type AbcClaim =
  | { rel: 'plain'; set: string; x: number; adj: string }
  | { rel: 'more' | 'equal'; set: string; x: number; y: number; adj: string; whole?: boolean }
  | { rel: 'most'; set: string; x: number; adj: string; whole?: boolean };

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const thingMs = (S: AbcSet, k: number) => `${S.noun.ms} ${S.colours[k].ms}`;
const thingEn = (S: AbcSet, k: number) => `the ${S.colours[k].en} ${S.noun.en}`;
const thingJa = (S: AbcSet, k: number) => `${S.colours[k].ja}${S.noun.ja}`;

export function abcReading(c: AbcClaim): Reading {
  const S = abcSet(c.set);
  const a = ADJ[c.adj];
  const X = cap(thingMs(S, c.x));
  if (c.rel === 'plain') return { text: `${X} ${a.ms}.`, variants: [] };
  if (c.rel === 'more') return { text: `${X} lebih ${a.ms} daripada ${thingMs(S, c.y)}.`, variants: [] };
  if (c.rel === 'equal') {
    const plain = `${X} sama ${a.ms} dengan ${thingMs(S, c.y)}.`;
    if (!a.se) return { text: plain, variants: [] };
    const whole = `${X} ${a.se.word} ${thingMs(S, c.y)}.`;
    return c.whole ? { text: whole, variants: [{ text: plain, label: 'also' }] } : { text: plain, variants: [{ text: whole, label: 'also' }] };
  }
  const plain = `${X} paling ${a.ms}.`;
  if (!a.ter) return { text: plain, variants: [] };
  const whole = `${X} ${a.ter.word}.`;
  return c.whole ? { text: whole, variants: [{ text: plain, label: 'also' }] } : { text: plain, variants: [{ text: whole, label: 'also' }] };
}

export function abcMeaning(c: AbcClaim): { en: string; ja: string } {
  const S = abcSet(c.set);
  const a = ADJ[c.adj];
  const X = cap(thingEn(S, c.x));
  const xj = thingJa(S, c.x);
  if (c.rel === 'plain') return { en: `${X} is ${a.en.base}.`, ja: `${xj}は${a.ja}。` };
  if (c.rel === 'most') return { en: `${X} is ${a.en.most}.`, ja: `${xj}が一番${a.ja}。` };
  if (c.rel === 'more') return { en: `${X} is ${a.en.more} than ${thingEn(S, c.y)}.`, ja: `${xj}は${thingJa(S, c.y)}より${a.ja}。` };
  return { en: `${X} is as ${a.en.base} as ${thingEn(S, c.y)}.`, ja: `${xj}は${thingJa(S, c.y)}と同じくらい${a.ja}。` };
}

/** Is the claim true of the picture? */
export function abcHolds(c: AbcClaim, s: AbcShown): boolean {
  if (c.set !== s.set) return false;
  const a = ADJ[c.adj];
  const v = (k: number) => {
    const i = s.items.indexOf(k);
    return i < 0 ? null : s.values[i] * a.pole;
  };
  const vx = v(c.x);
  if (vx === null) return false;
  if (c.rel === 'plain') return s.items.length === 2 && s.items.every((k) => k === c.x || v(k)! < vx);
  if (c.rel === 'most') return s.items.length >= 3 && s.items.every((k) => k === c.x || v(k)! < vx);
  const vy = v(c.y);
  if (vy === null || c.x === c.y) return false;
  return c.rel === 'more' ? vx > vy : vx === vy;
}

/** The claims a step teaches about a set's things (each wording once). */
function stepTargets(step: AbcStep, S: AbcSet, items: number[]): AbcClaim[] {
  const out: AbcClaim[] = [];
  for (const x of items)
    for (const adj of S.adjs) {
      const a = ADJ[adj];
      if (step === 'a') out.push({ rel: 'plain', set: S.id, x, adj });
      if (step === 'd') out.push({ rel: 'most', set: S.id, x, adj });
      if (step === 'e' && a.ter) out.push({ rel: 'most', set: S.id, x, adj, whole: true });
      for (const y of items) {
        if (y === x) continue;
        if (step === 'b') out.push({ rel: 'more', set: S.id, x, y, adj });
        // «sama …» with the positive adjective only («sama besar», «sama tinggi», «sama mahal»).
        if (step === 'c' && a.pole === 1) {
          out.push({ rel: 'equal', set: S.id, x, y, adj });
          if (a.se) out.push({ rel: 'equal', set: S.id, x, y, adj, whole: true });
        }
      }
    }
  return out;
}

/** The claims a step can offer as options about a picture: its own, plus the step before it (so a learner must tell them apart). */
export function stepPool(step: AbcStep, S: AbcSet, items: number[]): AbcClaim[] {
  const prev: Partial<Record<AbcStep, AbcStep>> = { c: 'b', d: 'b', e: 'd' };
  return [...stepTargets(step, S, items), ...(prev[step] ? stepTargets(prev[step]!, S, items) : [])];
}

/** How many things a step's pictures show. */
const rowSize = (step: AbcStep, rng: Rng): number => (step === 'a' || step === 'b' ? 2 : step === 'c' ? (rng() < 0.5 ? 2 : 3) : 3);

/** The sets a step can use (step E: only the sets with a ter- whole word; step C: all three, se- words on houses and clocks). */
export const stepSets = (step: AbcStep): AbcSet[] => (step === 'e' ? ABC_SETS.filter((S) => S.adjs.some((a) => ADJ[a].ter)) : ABC_SETS);

// ---------------------------------------------------------------- slips

/** A common slip: a wrong version of a sentence and the note that explains it. */
export interface AbcSlip { text: string; note: string }
/** The slips of a step, made from a target claim (the note keys are in i18n: abc.slip.<id>). */
export function slipsOf(c: AbcClaim): AbcSlip[] {
  const S = abcSet(c.set);
  const a = ADJ[c.adj];
  const X = cap(thingMs(S, c.x));
  const n = S.noun.ms;
  const col = S.colours[c.x].ms;
  if (c.rel === 'plain') return [{ text: `${cap(col)} ${n} ${a.ms}.`, note: 'order' }, { text: `${cap(a.ms)} ${n} ${col}.`, note: 'order' }];
  if (c.rel === 'more') {
    const Y = thingMs(S, c.y);
    return [{ text: `${X} ${a.ms} daripada ${Y}.`, note: 'nolebih' }, { text: `${X} lebih ${a.ms} dari ${Y}.`, note: 'dari' }, { text: `${X} ${a.ms} lebih daripada ${Y}.`, note: 'lebihorder' }];
  }
  if (c.rel === 'equal') {
    const Y = thingMs(S, c.y);
    if (c.whole && a.se) return [{ text: `${X} ${a.se.word} dengan ${Y}.`, note: 'sedengan' }, { text: `${X} sama ${a.se.word} dengan ${Y}.`, note: 'samase' }];
    return [{ text: `${X} sama ${a.ms} daripada ${Y}.`, note: 'samadaripada' }, { text: `${X} ${a.ms} sama dengan ${Y}.`, note: 'samaorder' }];
  }
  const Y = thingMs(S, (c.x + 1) % 3);
  if (c.whole && a.ter) return [{ text: `${X} paling ${a.ter.word}.`, note: 'palingter' }, { text: `${X} ${a.ter.word} daripada ${Y}.`, note: 'terdaripada' }];
  return [{ text: `${X} ${a.ms} paling.`, note: 'palingorder' }, { text: `${X} paling ${a.ms} daripada ${Y}.`, note: 'palingdaripada' }];
}

// ---------------------------------------------------------------- questions

export type AbcDir = 'read' | 'pick' | 'build' | 'fix';
export interface AbcQuestion {
  step: AbcStep;
  dir: AbcDir;
  claim: AbcClaim;
  reading: Reading;
  meaning: { en: string; ja: string };
  /** The picture the question shows (read, build, fix), or the right picture (pick). */
  shown: AbcShown;
  /** read and fix: Malay sentences; pick: pictures. */
  options: Array<string | AbcShown>;
  answer: number;
  /** fix: the wrong options, each with its slip note (an i18n key under abc.slip.). */
  slips?: AbcSlip[];
  /** build: the tiles (shuffled, one decoy) and every true wording they make. */
  tiles?: string[];
  accept?: string[];
}

export function shuffled<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
export const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
const key = (s: AbcShown) => JSON.stringify(s);

/** A random picture for a step: two or three things in a random order; step C makes two of them equal. */
function randomShown(step: AbcStep, S: AbcSet, rng: Rng, n = rowSize(step, rng)): AbcShown {
  const items = shuffled(rng, [0, 1, 2]).slice(0, n);
  let values = shuffled(rng, S.values).slice(0, n);
  if (step === 'c') {
    const v = pick(rng, S.values);
    values = n === 2 ? [v, v] : shuffled(rng, [v, v, pick(rng, S.values.filter((x) => x !== v))]);
  }
  return { kind: 'row', set: S.id, items, values };
}

/** Every picture of a set with `n` things (for wrong options): each colour order and each value pattern. */
function allShown(S: AbcSet, items: number[]): AbcShown[] {
  const out: AbcShown[] = [];
  const rec = (vals: number[]) => {
    if (vals.length === items.length) return void out.push({ kind: 'row', set: S.id, items, values: vals });
    for (const v of S.values) rec([...vals, v]);
  };
  rec([]);
  return out;
}

/** One question of a step. */
export function abcQuestion(step: AbcStep, dir: AbcDir, rng: Rng = Math.random): AbcQuestion {
  for (let tries = 0; tries < 200; tries++) {
    const S = pick(rng, stepSets(step));
    const shown = randomShown(step, S, rng);
    const targets = stepTargets(step, S, shown.items).filter((c) => abcHolds(c, shown));
    if (!targets.length) continue;
    const claim = pick(rng, targets);
    const reading = abcReading(claim);
    const base = { step, dir, claim, reading, meaning: abcMeaning(claim), shown };
    if (dir === 'read') {
      const wrong = [...new Set(stepPool(step, S, shown.items).filter((c) => !abcHolds(c, shown)).map((c) => abcReading(c).text))];
      if (wrong.length < 2) continue;
      const options = shuffled(rng, [reading.text, ...shuffled(rng, wrong).slice(0, 2)]);
      return { ...base, options, answer: options.indexOf(reading.text) };
    }
    if (dir === 'pick') {
      const wrong = shuffled(rng, allShown(S, shown.items).filter((p) => !abcHolds(claim, p) && key(p) !== key(shown)));
      if (wrong.length < 2) continue;
      const options = shuffled(rng, [shown, wrong[0], wrong.find((p) => key(p) !== key(wrong[0]))!]);
      return { ...base, options, answer: options.indexOf(shown) };
    }
    if (dir === 'fix') {
      const slips = shuffled(rng, slipsOf(claim)).slice(0, 2);
      const opts = shuffled(rng, [{ text: reading.text, note: '' }, ...slips]);
      return { ...base, options: opts.map((o) => o.text), answer: opts.findIndex((o) => o.text === reading.text), slips };
    }
    // build: the sentence's words and one decoy; every true wording made of the same words is right.
    const words = normal(reading.text).split(' ');
    const decoys: Record<AbcStep, string[]> = { a: ['lebih'], b: ['dengan', 'paling'], c: ['daripada', 'lebih'], d: ['lebih', 'daripada'], e: ['paling', 'lebih'] };
    const decoy = pick(rng, decoys[step].filter((d) => !words.includes(d)));
    const sorted = [...words].sort().join(' ');
    const accept = [...new Set(stepPool(step, S, shown.items).filter((c) => abcHolds(c, shown)).flatMap((c) => { const r = abcReading(c); return [r.text, ...r.variants.map((v) => v.text)]; }).map(normal))].filter((t) => [...t.split(' ')].sort().join(' ') === sorted);
    const tiles = shuffled(rng, [...words, decoy]);
    return { ...base, options: [], answer: -1, tiles, accept };
  }
  throw new Error(`no ${dir} question for step ${step}`);
}

/** A step's round: five graded items, from reading to fixing a slip. */
export const ABC_ROUND: AbcDir[] = ['read', 'pick', 'build', 'read', 'fix'];
export function abcRound(step: AbcStep, rng: Rng = Math.random): AbcQuestion[] {
  const out: AbcQuestion[] = [];
  for (const dir of ABC_ROUND) {
    let q = abcQuestion(step, dir, rng);
    // No two items in a round about the same sentence.
    for (let k = 0; k < 20 && out.some((o) => o.reading.text === q.reading.text); k++) q = abcQuestion(step, dir, rng);
    out.push(q);
  }
  return out;
}

export const buildMatches = (q: AbcQuestion, built: string[]): boolean => !!q.accept?.includes(normal(built.join(' ')));

// ---------------------------------------------------------------- the explanation card

/** A step's card: the pattern, an example drawn as a picture, and its notes (i18n keys abc.<step>.note.N, abc.slip.<id>). */
export interface AbcCard { pattern: string; example: AbcClaim; shown: AbcShown; notes: number; slips: AbcSlip[] }
export const ABC_CARDS: Record<AbcStep, AbcCard> = {
  a: { pattern: '[benda] [warna] + [sifat]', example: { rel: 'plain', set: 'epal', x: 0, adj: 'besar' }, shown: { kind: 'row', set: 'epal', items: [0, 1], values: [3, 1] }, notes: 2, slips: [] },
  b: { pattern: '[X] + lebih + [sifat] + daripada + [Y]', example: { rel: 'more', set: 'epal', x: 0, y: 1, adj: 'besar' }, shown: { kind: 'row', set: 'epal', items: [0, 1], values: [3, 1] }, notes: 2, slips: [] },
  c: { pattern: '[X] + sama + [sifat] + dengan + [Y]', example: { rel: 'equal', set: 'rumah', x: 0, y: 1, adj: 'tinggi' }, shown: { kind: 'row', set: 'rumah', items: [0, 1], values: [8, 8] }, notes: 2, slips: [] },
  d: { pattern: '[X] + paling + [sifat]', example: { rel: 'most', set: 'epal', x: 2, adj: 'besar' }, shown: { kind: 'row', set: 'epal', items: [0, 1, 2], values: [2, 1, 3] }, notes: 2, slips: [] },
  e: { pattern: '[X] + ter[sifat]', example: { rel: 'most', set: 'jam', x: 1, adj: 'murah', whole: true }, shown: { kind: 'row', set: 'jam', items: [0, 1, 2], values: [90, 20, 50] }, notes: 2, slips: [] },
};
for (const s of ABC_STEPS) ABC_CARDS[s].slips = slipsOf(ABC_CARDS[s].example);
/** Step C's card also shows the se- whole word (setinggi). */
export const ABC_CARD_EXTRA: Partial<Record<AbcStep, AbcClaim>> = {
  c: { rel: 'equal', set: 'rumah', x: 0, y: 1, adj: 'tinggi', whole: true },
  e: { rel: 'most', set: 'epal', x: 2, adj: 'besar', whole: true },
};

/** Every correct Malay string a step can show or speak (for the guard), and every slip it can show. */
export function abcStrings(step: AbcStep): { right: string[]; slips: string[] } {
  const right = new Set<string>();
  const slips = new Set<string>();
  for (const S of stepSets(step)) {
    const rows = [[0, 1], [0, 2], [1, 2], [0, 1, 2]];
    for (const items of rows)
      for (const c of stepPool(step, S, items)) {
        const r = abcReading(c);
        right.add(r.text);
        r.variants.forEach((v) => right.add(v.text));
      }
    for (const items of rows) for (const c of stepTargets(step, S, items)) slipsOf(c).forEach((s) => slips.add(s.text));
  }
  for (const c of [ABC_CARDS[step].example, ...(ABC_CARD_EXTRA[step] ? [ABC_CARD_EXTRA[step]!] : [])]) {
    const r = abcReading(c);
    right.add(r.text);
    r.variants.forEach((v) => right.add(v.text));
    slipsOf(c).forEach((s) => slips.add(s.text));
  }
  return { right: [...right], slips: [...slips] };
}
