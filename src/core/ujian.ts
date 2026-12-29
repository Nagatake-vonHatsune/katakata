// Ujian: a timed test drawn across concepts (Sam, 22 Dec 2026: the apps as pre-test drill and revision for proficiency
// tests, SKBMW-style for Malay). Each question comes from a concept trainer (Sudah & Selalu, Lebih & Paling, Sebab & Kalau,
// Warna & Saiz, Nombor & Masa) at the learner's levels, in a text-only form a test would use: «choose the Malay sentence that
// says this» (the trainer's read questions, prompted by their meaning, or by the number, time or date for Nombor & Masa) and
// «choose the best reply» (reply questions). Concepts take turns, so a test covers as many ideas as it can, and the results
// are counted by concept. Pure: no screen, no state (src/views/ujian.ts records the answers through concept review).
import { BANDING_PARTS, bandingItem, round as bandingRound } from './banding';
import { L2_PARTS as BANDING_L2, bandingItem2, l2Open as bandingL2Open, round2 as bandingRound2, type BandingLevel2 } from './banding2';
import { conceptOf } from './review';
import { KALA_PARTS, kalaItem, l2Open as kalaL2Open, round as kalaRound, type KalaLevel2 } from './kala';
import { nomborItem, shownLabel } from './mistakes';
import { PARTS as NOMBOR_PARTS, round as nomborRound } from './nombor';
import { SAMBUNG_PARTS, round as sambungRound, sambungItem } from './sambung';
import { L2_PARTS as SAMBUNG_L2, l2Open as sambungL2Open, round2 as sambungRound2, sambungItem2 } from './sambung2';
import { SIFAT_PARTS, round as sifatRound, round2 as sifatRound2, sifatItem, l2Open as sifatL2Open, type SifatLevel, type SifatLevel2 } from './sifat';
import { drillItem, drillPacks, drillSteps } from './latihan';
import { fillGap, SILAP_STEPS, silapConcept, silapItem, silapPool, silapQuestion, type SilapItem, type SilapStep } from './silap';
import type { ShownLine } from './bacaan';
import type { Course } from './course';
import type { MistakeGame } from './types';

export type Rng = () => number;

/** The sizes on offer: questions and seconds. */
export const UJIAN_SIZES = {
  20: { questions: 20, seconds: 12 * 60 },
  40: { questions: 40, seconds: 25 * 60 },
} as const;
export type UjianSize = keyof typeof UJIAN_SIZES;
export const UJIAN_SIZE_LIST: UjianSize[] = [20, 40];

/** The learner's levels: Warna & Saiz Level 1 (5 or 6) and each trainer's Level 2 where it is open (null where not). */
export interface UjianLevels {
  sifat: SifatLevel;
  kala2: KalaLevel2 | null;
  banding2: BandingLevel2 | null;
  sambung2: number | null;
  sifat2: SifatLevel2 | null;
}

/** A question as a test asks it: text only, options in a fresh order. */
export interface UjianQuestion {
  /** The item ID the mistake log and concept review know it by. */
  item: string;
  concept: string;
  game: MistakeGame;
  /** meaning: «choose the Malay that says this»; reply: «choose the best reply»; gap: «choose the word that fits» (a course drill).
   *  Revision tests (kaji.ts) add gloss: a word, choose its meaning; word: a meaning, choose the word; baca: a question on a short text. */
  kind: 'meaning' | 'reply' | 'gap' | 'gloss' | 'word' | 'baca';
  /** meaning: the English and Japanese (or, for Nombor & Masa, the number or time as figures); reply: the Malay question. */
  prompt: { ms?: string; en?: string; ja?: string; my?: string; figure?: string; ctx?: { en: string; ja: string; my?: string }; ask?: string; gap?: [string, string]; text?: ShownLine[] };
  options: string[];
  /** The options are in the interface language (meanings), not in the language learnt. */
  own?: boolean;
  /** gap: each option in its sentence, for the mistake log and the review. */
  whole?: string[];
  answer: number;
  /** The right answer and its meaning, for the review. */
  right: string;
  meaning?: { en: string; ja: string };
}

interface TrainerQ {
  dir: string;
  shown: { kind: string; text?: string };
  options: Array<{ kind: string; text?: string }>;
  answer: number;
  reading: { text: string };
  meaning?: { en: string; ja: string };
  questionMeaning?: { en: string; ja: string };
}

/** One source per concept: a concept ID and a maker of trainer rounds, mapped to test questions. */
export interface UjianSource {
  concept: string;
  make: (rng: Rng) => UjianQuestion[];
}

function shuffle<T>(list: T[], rng: Rng): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A trainer question in its test form, or null when it needs a picture, tiles or a chart to answer. */
export function toUjian(q: TrainerQ, item: string, game: MistakeGame, rng: Rng, figure?: string): UjianQuestion | null {
  if (!q.options?.length || !q.options.every((o) => o.kind === 'ms' && o.text)) return null;
  const texts = q.options.map((o) => o.text!);
  if (new Set(texts).size !== texts.length) return null;
  let kind: UjianQuestion['kind'];
  let prompt: UjianQuestion['prompt'];
  if (q.dir === 'reply' && q.shown.kind === 'ms' && q.shown.text) {
    kind = 'reply';
    prompt = { ms: q.shown.text, ...(q.questionMeaning ?? {}) };
  } else if (q.dir === 'read' && (q.meaning || figure)) {
    kind = 'meaning';
    prompt = figure ? { figure } : { en: q.meaning!.en, ja: q.meaning!.ja };
  } else return null;
  const order = shuffle(texts.map((_, i) => i), rng);
  return {
    item,
    concept: conceptOf(item),
    game,
    kind,
    prompt,
    options: order.map((i) => texts[i]),
    answer: order.indexOf(q.answer),
    right: texts[q.answer],
    meaning: q.meaning,
  };
}

const keep = (list: Array<UjianQuestion | null>): UjianQuestion[] => list.filter((x): x is UjianQuestion => !!x);

/** Every concept a learner at these levels can be tested on. */
export function ujianSources(lv: UjianLevels): UjianSource[] {
  const out: UjianSource[] = [];
  for (const p of KALA_PARTS) out.push({ concept: `kala:ms:${p}`, make: (r) => keep(kalaRound(p, r, 8).map((q) => toUjian(q, kalaItem(q), 'kala', r))) });
  if (lv.kala2) for (const p of KALA_PARTS.filter((x) => kalaL2Open(x, lv.kala2!))) out.push({ concept: `kala:ms2:${p}`, make: (r) => keep(kalaRound(p, r, 8, lv.kala2!).map((q) => toUjian(q, kalaItem(q), 'kala', r))) });
  for (const p of BANDING_PARTS) out.push({ concept: `banding:ms:${p}`, make: (r) => keep(bandingRound(p, r).map((q) => toUjian(q, bandingItem(q), 'banding', r))) });
  if (lv.banding2) for (const p of BANDING_L2.filter((x) => bandingL2Open(x, lv.banding2))) out.push({ concept: `banding:ms2:${p}`, make: (r) => keep(bandingRound2(p, r).map((q) => toUjian(q, bandingItem2(q), 'banding', r))) });
  for (const p of SAMBUNG_PARTS) out.push({ concept: `sambung:ms:${p}`, make: (r) => keep(sambungRound(p, r).map((q) => toUjian(q, sambungItem(q), 'sambung', r))) });
  if (lv.sambung2) for (const p of SAMBUNG_L2.filter((x) => sambungL2Open(x, lv.sambung2!))) out.push({ concept: `sambung:ms2:${p}`, make: (r) => keep(sambungRound2(p, r).map((q) => toUjian(q, sambungItem2(q), 'sambung', r))) });
  for (const p of SIFAT_PARTS) out.push({ concept: `sifat:ms:${p}`, make: (r) => keep(sifatRound(p, r, 8, lv.sifat).map((q) => toUjian(q, sifatItem(q), 'sifat', r))) });
  if (lv.sifat2) for (const p of SIFAT_PARTS.filter((x) => sifatL2Open(x, lv.sifat2!))) out.push({ concept: `sifat:ms2:${p}`, make: (r) => keep(sifatRound2(p, r, 8, lv.sifat2!).map((q) => toUjian(q, sifatItem(q), 'sifat', r))) });
  for (const p of NOMBOR_PARTS) out.push({ concept: `nombor:${p}`, make: (r) => keep(nomborRound(p, r, 'n999').map((q) => toUjian(q as unknown as TrainerQ, nomborItem(q), 'nombor', r, shownLabel(q.shown)))) });
  return out;
}

/** A course drill's item in test form: a gap to fill, or the right sentence among its slips; both with the meaning. */
export function drillUjian(step: SilapStep, it: SilapItem, rng: Rng, game: 'latihan' | 'silap' = 'latihan'): UjianQuestion | null {
  // A gap takes up to three of its wrong words («no word» cannot stand as an option on its own, so it is left out).
  const wrong = [...new Set(it.gap.wrong.map((w) => w.w))].filter((w) => w && w !== it.gap.answer);
  const gap = !!it.gap.answer && wrong.length > 0 && rng() < 0.5;
  const words = gap ? shuffle([it.gap.answer, ...shuffle(wrong, rng).slice(0, 3)], rng) : [];
  const q = gap ? null : silapQuestion(step, 'fix', rng, it);
  const up = (w: string) => (it.gap.pre ? w : w[0].toUpperCase() + w.slice(1));
  const options = q ? q.options.map((o) => o.ms!) : words.map(up);
  if (options.length < 2 || new Set(options).size !== options.length) return null;
  const item = game === 'silap' ? silapItem(step, it) : drillItem(step, it);
  return {
    item,
    concept: conceptOf(item),
    game,
    kind: gap ? 'gap' : 'meaning',
    prompt: { en: it.en, ja: it.ja, my: it.my, ctx: it.ctx, ask: it.ask, ...(gap ? { gap: [it.gap.pre, it.gap.post] as [string, string] } : {}) },
    options,
    ...(gap ? { whole: words.map((w) => fillGap(it, w)) } : {}),
    answer: q ? q.answer : words.indexOf(it.gap.answer),
    right: it.ms,
    meaning: { en: it.en, ja: it.ja },
  };
}

/** The sources of Jangan Silap! (the Malay trouble spots): one per step taught in these chapters. */
export function silapSources(has: (chapter: number) => boolean): UjianSource[] {
  return SILAP_STEPS.filter((step) => has(step.chapter)).map((step) => ({
    concept: silapConcept(step),
    make: (r: Rng) => keep(shuffle(silapPool(step), r).map((it) => drillUjian(step, it, r, 'silap'))),
  }));
}

/** The sources of another course: one per drill step of the chapters opened so far. */
export function courseSources(c: Course, chapter: number): UjianSource[] {
  return drillPacks(c)
    .filter((p) => p.chapter <= chapter)
    .flatMap(drillSteps)
    .map((step) => ({ concept: conceptOf(drillItem(step, silapPool(step)[0])), make: (r: Rng) => keep(shuffle(silapPool(step), r).map((it) => drillUjian(step, it, r))) }));
}

/**
 * A test of `size` questions: concepts take turns (one question each per pass), concepts waiting in concept review (`due`)
 * first, the rest in a random order; never the same item twice; items the learner missed (`missed`) and items of the last
 * test (`recent`) only when a concept has nothing else. A concept that gives no test-form question is skipped.
 */
export function buildUjian(sources: UjianSource[], size: number, rng: Rng, o: { due?: Set<string>; missed?: Set<string>; recent?: Set<string> } = {}): UjianQuestion[] {
  const order = [...shuffle(sources.filter((s) => o.due?.has(s.concept)), rng), ...shuffle(sources.filter((s) => !o.due?.has(s.concept)), rng)];
  const pools = new Map<string, UjianQuestion[]>();
  const poolOf = (s: UjianSource): UjianQuestion[] => {
    let p = pools.get(s.concept);
    if (!p) {
      const seen = new Map<string, UjianQuestion>();
      for (let k = 0; k < 6 && seen.size < 24; k++) for (const q of s.make(rng)) if (!seen.has(q.item)) seen.set(q.item, q);
      const all = shuffle([...seen.values()], rng);
      const avoid = (q: UjianQuestion) => (o.missed?.has(q.item) ? 2 : 0) + (o.recent?.has(q.item) ? 1 : 0);
      p = all.sort((a, b) => avoid(a) - avoid(b));
      pools.set(s.concept, p);
    }
    return p;
  };
  const out: UjianQuestion[] = [];
  const used = new Set<string>();
  for (let pass = 0; out.length < size && pass < 12; pass++) {
    let added = false;
    for (const s of order) {
      if (out.length >= size) break;
      const q = poolOf(s).find((x) => !used.has(x.item));
      if (!q) continue;
      used.add(q.item);
      out.push(q);
      added = true;
    }
    if (!added) break;
  }
  // Within a pass the order is by concept; mix the whole test so neighbours rarely share a trainer.
  return shuffle(out, rng);
}

/** Results by concept: right and asked, weakest first (then by name). Unanswered (null) counts as not right. */
export function byConcept(qs: UjianQuestion[], answers: Array<number | null>): Array<{ concept: string; right: number; total: number }> {
  const m = new Map<string, { concept: string; right: number; total: number }>();
  qs.forEach((q, i) => {
    const r = m.get(q.concept) ?? { concept: q.concept, right: 0, total: 0 };
    r.total++;
    if (answers[i] === q.answer) r.right++;
    m.set(q.concept, r);
  });
  return [...m.values()].sort((a, b) => a.right / a.total - b.right / b.total || a.concept.localeCompare(b.concept));
}

/** Right answers in a test. */
export const ujianScore = (qs: UjianQuestion[], answers: Array<number | null>): number => qs.filter((q, i) => answers[i] === q.answer).length;
