// Tahap 3 (Stage 3, B1): the step up after Lanjutan, for learners who have finished the chapters (Sam, 22 Dec 2026: «please go
// ahead and develop everything», the Malay Stage 3 offered in the teaching-apps channel). Six units (Bab), each built on one
// part of life in Malaysia where formal Malay matters: the office, formal emails and letters, the news, the clinic, the
// community, and giving an opinion (the reading and writing of the SKBMW-style exams).
//
// A unit has three parts:
//   - Kata baharu: ten words the chapters don't teach, each a ledger row of its own (place «Tahap 3 · Bab N»), with an example
//     sentence; an eight-question round (meaning, pick the word, fill the sentence).
//   - Bacaan & dengar: a longer passage in the Bacaan format (src/core/bacaan.ts): read it, or hear it with the text hidden,
//     then answer five questions drawn from a bank of nine or ten; the details change on every visit.
//   - Laras bahasa (register): everyday spoken Malay set against the formal Malay of a letter, a report or the news. A round
//     asks for the formal version of a spoken sentence, or for the spoken word in it.
//
// Content: content/tahap3/bNN.json. Pure: no DOM, no state. Practice only (nothing is written). Japanese is a draft until a
// native speaker has checked it (ja_review: pending). Guard: tests/unit/tahap3.test.ts (every card a live ledger row with its
// Meaning, every word of every Malay string accounted for by the ledger: tools/tahap3-words.mjs).
import type { BPassage } from './bacaan';

export interface Two { en: string; ja: string }
export interface Three { ms: string; en: string; ja: string }

export interface TWord {
  /** The word or phrase (a live ledger row's Malay). */
  ms: string;
  /** The ledger row's Meaning (EN, JA), as the card rule: the whole Meaning, a «; » part or a sense gloss. */
  meaning: Two;
  /** An example sentence that uses the word as written. */
  example: Three;
  note?: Two;
}

export interface TLaras {
  /** A spoken sentence. */
  casual: string;
  /** The spoken words in it (at least one). */
  casual_words: string[];
  /** The same sentence in formal Malay. */
  formal: string;
  /** Two wrong «formal» versions, each keeping something spoken. */
  near: [string, string];
  en: string;
  ja: string;
}

export interface TUnit {
  unit: number;
  id: string;
  emoji: string;
  title: Three;
  focus: Two;
  words: TWord[];
  passage: BPassage;
  laras: TLaras[];
  ja_review: 'pending' | 'done';
}

const files = import.meta.glob<TUnit>('../../content/tahap3/b*.json', { eager: true, import: 'default' });

/** Every unit, in order. */
export const UNITS: TUnit[] = Object.values(files).sort((a, b) => a.unit - b.unit);

export function unitOf(n: number): TUnit | undefined {
  return UNITS.find((u) => u.unit === n);
}

export type Rnd = () => number;

function shuffled<T>(xs: T[], rnd: Rnd): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Kata baharu ----

export const BLANK = '_____';
export type WordDir = 'meaning' | 'pick' | 'use';
export const WORD_DIRS: WordDir[] = ['meaning', 'pick', 'use'];

/** Where the word sits in its example (case-insensitive), or -1. */
export function wordAt(w: TWord): number {
  return w.example.ms.toLowerCase().indexOf(w.ms.toLowerCase());
}

/** The example with the word blanked out. */
export function blankOf(w: TWord): string {
  const at = wordAt(w);
  return w.example.ms.slice(0, at) + BLANK + w.example.ms.slice(at + w.ms.length);
}

export interface WordQuestion {
  unit: number;
  dir: WordDir;
  word: TWord;
  /** meaning: the words' Malay (shown as their meanings); pick, use: the Malay. Each is a word of the unit. */
  options: string[];
  answer: number;
}

export const OPTIONS = 4;

export function wordQuestion(u: TUnit, w: TWord, dir: WordDir, rnd: Rnd = Math.random): WordQuestion {
  const others = shuffled(u.words.filter((x) => x.ms !== w.ms), rnd).slice(0, OPTIONS - 1);
  const options = shuffled([w, ...others], rnd).map((x) => x.ms);
  return { unit: u.unit, dir, word: w, options, answer: options.indexOf(w.ms) };
}

/** Eight questions on a unit's words: every word once where it can, a mix of the three kinds. */
export function wordRound(u: TUnit, rnd: Rnd = Math.random, n = 8): WordQuestion[] {
  const words = shuffled(u.words, rnd).slice(0, n);
  const dirs = shuffled(Array.from({ length: words.length }, (_, i) => WORD_DIRS[i % WORD_DIRS.length]), rnd);
  return words.map((w, i) => wordQuestion(u, w, dirs[i], rnd));
}

/** A word's meaning in the interface language (Malay interface: English). */
export const meaningIn = (u: TUnit, ms: string, lang: string): string => {
  const w = u.words.find((x) => x.ms === ms)!;
  return lang === 'ja' ? w.meaning.ja : w.meaning.en;
};

// ---- Laras bahasa ----

export type LarasDir = 'formal' | 'spot';

export interface LarasQuestion {
  unit: number;
  dir: LarasDir;
  item: TLaras;
  /** formal: the formal sentence and the two near ones; spot: one spoken word and three other words of the sentence. */
  options: string[];
  answer: number;
}

/** The words of a sentence, as the learner sees them (punctuation off, case kept). */
export const wordsOf = (s: string): string[] => s.replace(/[.,!?«»"()]/g, ' ').split(/\s+/).filter(Boolean);

/** The words of the spoken sentence that are not spoken forms (the wrong options of a «spot» question). */
export function plainWords(item: TLaras): string[] {
  const spoken = new Set(item.casual_words.map((w) => w.toLowerCase()));
  return [...new Set(wordsOf(item.casual).filter((w) => !spoken.has(w.toLowerCase())))];
}

export function larasQuestion(u: TUnit, item: TLaras, dir: LarasDir, rnd: Rnd = Math.random): LarasQuestion {
  if (dir === 'spot' && plainWords(item).length >= OPTIONS - 1) {
    const right = item.casual_words[Math.floor(rnd() * item.casual_words.length)];
    const shown = wordsOf(item.casual).find((w) => w.toLowerCase() === right.toLowerCase()) ?? right;
    const options = shuffled([shown, ...shuffled(plainWords(item), rnd).slice(0, OPTIONS - 1)], rnd);
    return { unit: u.unit, dir: 'spot', item, options, answer: options.indexOf(shown) };
  }
  const options = shuffled([item.formal, ...item.near], rnd);
  return { unit: u.unit, dir: 'formal', item, options, answer: options.indexOf(item.formal) };
}

/** One question per item, in a new order; about half ask for the formal version, the rest for the spoken word. */
export function larasRound(u: TUnit, rnd: Rnd = Math.random): LarasQuestion[] {
  const items = shuffled(u.laras, rnd);
  const dirs = shuffled(items.map((_, i): LarasDir => (i % 2 ? 'spot' : 'formal')), rnd);
  return items.map((it, i) => larasQuestion(u, it, dirs[i], rnd));
}

// ---- for the tests ----

/** Every Malay string a unit shows outside its passage (cards, examples, register sentences). */
export function unitStrings(u: TUnit): string[] {
  return [...u.words.flatMap((w) => [w.ms, w.example.ms]), ...u.laras.flatMap((l) => [l.casual, l.formal, ...l.near])];
}
