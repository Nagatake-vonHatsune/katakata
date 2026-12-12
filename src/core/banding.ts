// Lebih & Paling (比較): a practice drill for Malay comparison, Level 1 (chapter 6 words, A1).
// Pure generators like kala.ts and nombor.ts (no DOM), so every sentence the drill can show is unit-tested
// (tests/unit/banding.test.ts runs the stage checker at chapter 6 over all of them).
//
// Spec: the Kata-Kata × Hanashishou concept-ladder plan (3 Dec 2026), phase F8 and the comparison ladder in section A.3
// (ms A1: g:c06-g02..g06, f:c06-f01..f07), built the way Sudah & Selalu was (F3 + F4). Chapter 6 teaches, per Guru
// content/guru/ms/c06.json and the Kelas frames ms-c06-f01..f07:
//   g02 / f01, f02  «A lebih ___ daripada B», «A kurang ___ daripada B» (the adjective never changes; «daripada» may drop)
//   g03 / f03       «A sama ___ dengan B», and the two whole words «setinggi», «semahal» (no other se- words yet)
//   g04 / f04       «___ paling ___», and the four whole words «termurah», «terbesar», «terbaik», «tercantik»
//   g05 / f06       «sangat ___», «___ sekali», «amat ___» (formal), «terlalu ___» (too: a problem)
//   g06 / f05, f07  «Yang mana lebih ___?», «Saya pilih ___.»
//
// The drill never checks a sentence against a list of right answers: every sentence is a claim about a picture (bars with
// numbers, or a gauge with a limit), and an option is right exactly when its claim is true of the picture. So «Kondo B
// lebih murah daripada kondo A» is never offered as wrong beside «Kondo A lebih mahal daripada kondo B»: both are true.
//
// Every Malay word comes from a closed list below, each with its ledger row (content/ledger/malay-ledger.csv), placed at
// chapter 6 or earlier (core rows only, not «ChN (extension)»). Malay marks comparison with a word in front and never
// changes the adjective; the English and Japanese meanings are drafts (Japanese ja_review: pending).

import { accepted, formatNumber, type Reading, type Rng } from './nombor';

export type { Reading, Rng } from './nombor';

/** Japanese in this drill is a draft until a native speaker has read it. */
export const BANDING_JA_REVIEW = 'pending';
/** Level 1: chapter 6 words (A1). The stage checker runs at this chapter over every generated string. */
export const BANDING_CHAPTER = 6;

export type BandingPart = 'lebih' | 'kurang' | 'sama' | 'paling' | 'sangat' | 'mana';
export const BANDING_PARTS: BandingPart[] = ['lebih', 'kurang', 'sama', 'paling', 'sangat', 'mana'];

/** Part titles (Malay). Every word is a chapter 6 (or earlier) ledger row. */
export const BANDING_PART_MS: Record<BandingPart, string> = {
  lebih: 'Lebih … daripada',
  kurang: 'Kurang … daripada',
  sama: 'Sama … dengan',
  paling: 'Paling',
  sangat: 'Sangat / Terlalu',
  mana: 'Yang mana?',
};
export const BANDING_PART_ICON: Record<BandingPart, string> = { lebih: '⬆️', kurang: '⬇️', sama: '🟰', paling: '🏆', sangat: '🌶️', mana: '👉' };

/** The Guru grammar points and Kelas frames each part drills (for the report, the Guru links and the tests). */
export const PART_SOURCES: Record<BandingPart, { points: string[]; frames: string[] }> = {
  lebih: { points: ['ms-c06-g02'], frames: ['ms-c06-f01'] },
  kurang: { points: ['ms-c06-g02'], frames: ['ms-c06-f02'] },
  sama: { points: ['ms-c06-g03'], frames: ['ms-c06-f03'] },
  paling: { points: ['ms-c06-g04'], frames: ['ms-c06-f04'] },
  sangat: { points: ['ms-c06-g05'], frames: ['ms-c06-f06'] },
  mana: { points: ['ms-c06-g06'], frames: ['ms-c06-f05', 'ms-c06-f07'] },
};

// ---------------------------------------------------------------- closed word lists (ledger rows at chapter ≤ 6)

export type SceneId = 'sewa' | 'saiz' | 'tinggi' | 'suhu' | 'nilai' | 'ramai' | 'jarak' | 'umur';
/** Level 1 scenes (chapter 6). The Level 2 scenes («jarak», «umur»; banding2.ts) live in SCENES too, but never in this list. */
export const SCENES_ORDER: SceneId[] = ['sewa', 'saiz', 'tinggi', 'suhu', 'nilai', 'ramai'];

export interface Item {
  id: string;
  /** The Malay as it stands inside a sentence («kondo A», «Encik Tanaka», «hari ini»). */
  ms: string;
  ledger: string[];
  /** The label under its bar: a letter, a name, or (for days) a day offset the screen names in the interface language. */
  label: string;
  day?: number;
  en: string;
  ja: string;
  /** English "is" for this item (days: was / is / will be). */
  enBe?: string;
  /** Japanese past predicate (semalam). */
  jaPast?: boolean;
}

export interface Adj {
  ms: string;
  ledger: string;
  /** +1: a bigger number means more of it (mahal); -1: a smaller number means more of it (murah). */
  pole: 1 | -1;
  en: { base: string; more: string; most: string; less?: string };
  /** Japanese predicate (polite), its negative, and the past forms for «semalam». */
  ja: { pred: string; not: string; past?: string; notPast?: string };
  /** «kurang ___» reads naturally with this adjective (positive-pole only). */
  kurang?: boolean;
  /** The chapter 6 whole word for «sama ___ dengan» (setinggi, semahal) and its ledger row; `dengan`: it keeps «dengan» (Level 2: «sebaya dengan»). */
  se?: { word: string; ledger: string; dengan?: boolean };
  /** The chapter 6 whole word for «paling ___» (termurah, terbesar, terbaik) and its ledger row. */
  ter?: { word: string; ledger: string };
  /**
   * Level 2: the word after «sama» when it is not the adjective itself («sama umur dengan», never «sama tua dengan»), with its
   * ledger row and meanings (English after "is": "the same age as"; short answer: "the same age"; Japanese predicate).
   */
  eq?: { ms: string; ledger: string; en: string; enShort: string; ja: string };
}

export interface Scene {
  id: SceneId;
  icon: string;
  items: Item[];
  adjs: Adj[];
  min: number;
  max: number;
  step: number;
  /** Whether «Saya pilih …» fits (places you choose: condos, rooms, cafés). */
  choose: boolean;
  /** How a value is written under its bar (numbers and symbols only, never Malay). */
  unit: 'rm' | 'm2' | 'cm' | 'c' | 'star' | 'people' | 'km' | 'age';
}

const letters = (noun: string, ledger: string, en: string, ja: string): Item[] =>
  ['A', 'B', 'C', 'D'].map((l) => ({ id: `${noun}-${l}`, ms: `${noun} ${l}`, ledger: [ledger], label: l, en: `${en} ${l}`, ja: `${ja}${l}` }));

const ADJ = {
  mahal: { ms: 'mahal', ledger: 'L-0121', pole: 1, kurang: true, en: { base: 'expensive', more: 'more expensive', most: 'the most expensive', less: 'less expensive than' }, ja: { pred: '高いです', not: '高くないです' }, se: { word: 'semahal', ledger: 'L-0270' } },
  murah: { ms: 'murah', ledger: 'L-0122', pole: -1, en: { base: 'cheap', more: 'cheaper', most: 'the cheapest' }, ja: { pred: '安いです', not: '安くないです' }, ter: { word: 'termurah', ledger: 'L-0275' } },
  besar: { ms: 'besar', ledger: 'L-0237', pole: 1, kurang: true, en: { base: 'big', more: 'bigger', most: 'the biggest', less: 'not as big as' }, ja: { pred: '大きいです', not: '大きくないです' }, ter: { word: 'terbesar', ledger: 'L-0276' } },
  kecil: { ms: 'kecil', ledger: 'L-0238', pole: -1, en: { base: 'small', more: 'smaller', most: 'the smallest' }, ja: { pred: '小さいです', not: '小さくないです' } },
  luas: { ms: 'luas', ledger: 'L-1053', pole: 1, kurang: true, en: { base: 'spacious', more: 'more spacious', most: 'the most spacious', less: 'less spacious than' }, ja: { pred: '広いです', not: '広くないです' } },
  tinggi: { ms: 'tinggi', ledger: 'L-0144', pole: 1, kurang: true, en: { base: 'tall', more: 'taller', most: 'the tallest', less: 'not as tall as' }, ja: { pred: '背が高いです', not: '背が高くないです' }, se: { word: 'setinggi', ledger: 'L-0269' } },
  panas: { ms: 'panas', ledger: 'L-0256', pole: 1, kurang: true, en: { base: 'hot', more: 'hotter', most: 'the hottest', less: 'not as hot as' }, ja: { pred: '暑いです', not: '暑くないです', past: '暑かったです', notPast: '暑くなかったです' } },
  sejuk: { ms: 'sejuk', ledger: 'L-0257', pole: -1, en: { base: 'cool', more: 'cooler', most: 'the coolest' }, ja: { pred: '涼しいです', not: '涼しくないです', past: '涼しかったです', notPast: '涼しくなかったです' } },
  baik: { ms: 'baik', ledger: 'L-0013', pole: 1, en: { base: 'good', more: 'better', most: 'the best' }, ja: { pred: '良いです', not: '良くないです' }, ter: { word: 'terbaik', ledger: 'L-0277' } },
  bagus: { ms: 'bagus', ledger: 'L-0283', pole: 1, en: { base: 'good', more: 'better', most: 'the best' }, ja: { pred: 'いいです', not: 'よくないです' } },
  ramai: { ms: 'ramai', ledger: 'L-0289', pole: 1, kurang: true, en: { base: 'crowded', more: 'more crowded', most: 'the most crowded', less: 'less crowded than' }, ja: { pred: '混んでいます', not: '混んでいません' } },
} satisfies Record<string, Adj>;
export type AdjId = keyof typeof ADJ;
/** Level 1 adjectives (chapter 6 or earlier; the Level 1 guard reads every one). */
export const ADJS: Record<string, Adj> = ADJ;

/**
 * Level 2 adjectives (chapter 16; banding2.ts): dekat, jauh (Ch7), tua, muda (Ch15). Not in ADJS, so Level 1 never offers them.
 * «sama umur» (L-0131, Ch3) is how Malay says "the same age"; «sama tua» is not used. The whole words (Sam, 12 Dec 2026; chapter 16 rows):
 * terdekat, terjauh, tertua, termuda beside «paling …», and «sebaya dengan» beside «sama umur dengan».
 */
const UMUR = { ms: 'umur', ledger: 'L-0131', en: 'the same age as', enShort: 'the same age', ja: '同い年です' };
export const ADJS2: Record<string, Adj> = {
  dekat: { ms: 'dekat', ledger: 'L-0313', pole: -1, en: { base: 'near', more: 'nearer', most: 'the nearest' }, ja: { pred: '近いです', not: '近くないです' }, ter: { word: 'terdekat', ledger: 'L-2042' } },
  jauh: { ms: 'jauh', ledger: 'L-0314', pole: 1, en: { base: 'far', more: 'farther', most: 'the farthest' }, ja: { pred: '遠いです', not: '遠くないです' }, ter: { word: 'terjauh', ledger: 'L-2043' } },
  tua: { ms: 'tua', ledger: 'L-2035', pole: 1, en: { base: 'old', more: 'older', most: 'the oldest' }, ja: { pred: '年上です', not: '年上ではありません' }, eq: UMUR, ter: { word: 'tertua', ledger: 'L-2044' }, se: { word: 'sebaya', ledger: 'L-2046', dengan: true } },
  muda: { ms: 'muda', ledger: 'L-2036', pole: -1, en: { base: 'young', more: 'younger', most: 'the youngest' }, ja: { pred: '若いです', not: '若くないです' }, eq: UMUR, ter: { word: 'termuda', ledger: 'L-2045' } },
};

export const SCENES: Record<SceneId, Scene> = {
  // f01 to f04 and the chapter dialogue: four condos and their rent.
  sewa: { id: 'sewa', icon: '💰', items: letters('kondo', 'L-0294', 'condo', 'コンド'), adjs: [ADJ.mahal, ADJ.murah], min: 1200, max: 3000, step: 100, choose: true, unit: 'rm' },
  saiz: { id: 'saiz', icon: '📐', items: letters('bilik', 'L-1052', 'room', '部屋'), adjs: [ADJ.besar, ADJ.kecil, ADJ.luas], min: 9, max: 30, step: 1, choose: true, unit: 'm2' },
  // Guru g03: «Anak encik sudah setinggi encik?» Names are proper nouns (content/rules/malay-proper-nouns.json); titles Ch1.
  tinggi: {
    id: 'tinggi', icon: '📏', adjs: [ADJ.tinggi], min: 150, max: 186, step: 1, choose: false, unit: 'cm',
    items: [
      { id: 'tanaka', ms: 'Encik Tanaka', ledger: ['L-0031'], label: 'Tanaka', en: 'Mr Tanaka', ja: '田中さん' },
      { id: 'meiling', ms: 'Cik Mei Ling', ledger: ['L-0033'], label: 'Mei Ling', en: 'Ms Mei Ling', ja: 'メイリンさん' },
      { id: 'rahman', ms: 'Encik Rahman', ledger: ['L-0031'], label: 'Rahman', en: 'Mr Rahman', ja: 'ラーマンさん' },
      { id: 'aini', ms: 'Puan Aini', ledger: ['L-0032'], label: 'Aini', en: 'Mrs Aini', ja: 'アイニさん' },
    ],
  },
  // Guru g02: «Hari ini lebih panas daripada semalam?»
  suhu: {
    id: 'suhu', icon: '🌡️', adjs: [ADJ.panas, ADJ.sejuk], min: 24, max: 35, step: 1, choose: false, unit: 'c',
    items: [
      { id: 'semalam', ms: 'semalam', ledger: ['L-0170'], label: '-1', day: -1, en: 'yesterday', ja: '昨日', enBe: 'was', jaPast: true },
      { id: 'hari-ini', ms: 'hari ini', ledger: ['L-0169'], label: '0', day: 0, en: 'today', ja: '今日' },
      { id: 'esok', ms: 'esok', ledger: ['L-0025'], label: '1', day: 1, en: 'tomorrow', ja: '明日', enBe: 'will be' },
    ],
  },
  nilai: { id: 'nilai', icon: '⭐', items: letters('kafe', 'L-1026', 'café', 'カフェ'), adjs: [ADJ.baik, ADJ.bagus], min: 1, max: 5, step: 1, choose: true, unit: 'star' },
  // Guru g04: «Bila stesen paling ramai?»
  ramai: { id: 'ramai', icon: '👥', items: letters('stesen', 'L-0295', 'station', '駅'), adjs: [ADJ.ramai], min: 5, max: 60, step: 5, choose: false, unit: 'people' },
  // Level 2 (chapter 16; not in SCENES_ORDER). Distance from home to four places (Ch7: dekat, jauh, kilometre; the labels are icons).
  jarak: {
    id: 'jarak', icon: '📍', adjs: [ADJS2.dekat, ADJS2.jauh], min: 1, max: 15, step: 1, choose: false, unit: 'km',
    items: [
      { id: 'bank', ms: 'bank', ledger: ['L-0335'], label: '🏦', en: 'the bank', ja: '銀行' },
      { id: 'kedai', ms: 'kedai', ledger: ['L-0334'], label: '🏪', en: 'the shop', ja: '店' },
      { id: 'sekolah', ms: 'sekolah', ledger: ['L-0067'], label: '🏫', en: 'the school', ja: '学校' },
      { id: 'hospital', ms: 'hospital', ledger: ['L-0336'], label: '🏥', en: 'the hospital', ja: '病院' },
    ],
  },
  // Ages (Ch15: tua, muda; Ch3: umur). The same four people as «tinggi».
  umur: {
    id: 'umur', icon: '🎂', adjs: [ADJS2.tua, ADJS2.muda], min: 22, max: 64, step: 2, choose: false, unit: 'age',
    items: [
      { id: 'tanaka', ms: 'Encik Tanaka', ledger: ['L-0031'], label: 'Tanaka', en: 'Mr Tanaka', ja: '田中さん' },
      { id: 'meiling', ms: 'Cik Mei Ling', ledger: ['L-0033'], label: 'Mei Ling', en: 'Ms Mei Ling', ja: 'メイリンさん' },
      { id: 'rahman', ms: 'Encik Rahman', ledger: ['L-0031'], label: 'Rahman', en: 'Mr Rahman', ja: 'ラーマンさん' },
      { id: 'aini', ms: 'Puan Aini', ledger: ['L-0032'], label: 'Aini', en: 'Mrs Aini', ja: 'アイニさん' },
    ],
  },
};

/** The single things a degree word describes (Guru g05: «Mi goreng ini pedas?» «Terlalu pedas untuk saya.»). */
export type DegreeId = 'kopi' | 'teh' | 'mi' | 'kondo' | 'bilik' | 'kafe';
export interface DegreeItem {
  id: DegreeId;
  ms: string;
  ledger: string[];
  icon: string;
  adj: string;
  adjIcon: string;
  en: string;
  ja: string;
  /** English: very / too / not very + adjective; Japanese: とても〜 / 〜すぎます / あまり〜ない. */
  enAdj: string;
  ja3: { sangat: string; terlalu: string; kurang: string };
}
export const DEGREE_ITEMS: DegreeItem[] = [
  { id: 'kopi', ms: 'kopi ini', ledger: ['L-0261', 'L-0985'], icon: '☕', adj: 'manis', adjIcon: '🍬', en: 'This coffee', ja: 'このコーヒーは', enAdj: 'sweet', ja3: { sangat: 'とても甘いです', terlalu: '甘すぎます', kurang: 'あまり甘くないです' } },
  { id: 'teh', ms: 'teh ini', ledger: ['L-0261', 'L-0985'], icon: '🍵', adj: 'manis', adjIcon: '🍬', en: 'This tea', ja: 'このお茶は', enAdj: 'sweet', ja3: { sangat: 'とても甘いです', terlalu: '甘すぎます', kurang: 'あまり甘くないです' } },
  { id: 'mi', ms: 'mi ini', ledger: ['L-0263', 'L-0985'], icon: '🍜', adj: 'pedas', adjIcon: '🌶️', en: 'These noodles', ja: 'この麺は', enAdj: 'spicy', ja3: { sangat: 'とても辛いです', terlalu: '辛すぎます', kurang: 'あまり辛くないです' } },
  { id: 'kondo', ms: 'kondo ini', ledger: ['L-0294', 'L-0985'], icon: '🏢', adj: 'bising', adjIcon: '🔊', en: 'This condo', ja: 'このコンドは', enAdj: 'noisy', ja3: { sangat: 'とてもうるさいです', terlalu: 'うるさすぎます', kurang: 'あまりうるさくないです' } },
  { id: 'bilik', ms: 'bilik ini', ledger: ['L-1052', 'L-0985'], icon: '🛏️', adj: 'panas', adjIcon: '🌡️', en: 'This room', ja: 'この部屋は', enAdj: 'hot', ja3: { sangat: 'とても暑いです', terlalu: '暑すぎます', kurang: 'あまり暑くないです' } },
  { id: 'kafe', ms: 'kafe ini', ledger: ['L-1026', 'L-0985'], icon: '☕', adj: 'ramai', adjIcon: '👥', en: 'This café', ja: 'このカフェは', enAdj: 'crowded', ja3: { sangat: 'とても混んでいます', terlalu: '混みすぎています', kurang: 'あまり混んでいません' } },
];
/** Ledger rows of the degree adjectives (manis Ch5, pedas Ch5, bising Ch6; the others are in ADJS). */
export const DEGREE_ADJ_LEDGER: Record<string, string> = { manis: 'L-0218', pedas: 'L-0221', bising: 'L-0291', panas: 'L-0256', ramai: 'L-0289' };

/**
 * Every grammar word of the drill with its ledger row (for the tests and the report). All are core rows placed at chapter 6
 * or earlier. «sekali» (L-0188) is placed «Ch4; Ch6»: chapter 6 adds its "very" sense after an adjective.
 */
export const WORDS: Record<string, string[]> = {
  lebih: ['L-0265'], kurang: ['L-0266'], daripada: ['L-0267'], sama: ['L-0268'], dengan: ['L-0077'], setinggi: ['L-0269'], semahal: ['L-0270'],
  paling: ['L-0274'], termurah: ['L-0275'], terbesar: ['L-0276'], terbaik: ['L-0277'], sangat: ['L-0271'], amat: ['L-0272'], terlalu: ['L-0273'],
  sekali: ['L-0188'], 'yang mana': ['L-0279'], yang: ['L-0212'], pilih: ['L-0280'], mahu: ['L-0213'], awak: ['L-0038'], saya: ['L-0036'],
  atau: ['L-0214'], ya: ['L-0029'], tidak: ['L-0030'], ini: ['L-0985'],
  manis: ['L-0218'], pedas: ['L-0221'], bising: ['L-0291'],
};

// ---------------------------------------------------------------- claims and sentences

export type Level = 'kurang' | 'sangat' | 'terlalu';
export const LEVELS: Level[] = ['kurang', 'sangat', 'terlalu'];

/**
 * A claim about a picture. more: x is more ADJ than y; less: x is less ADJ than y («kurang»); equal: «sama … dengan» (or the
 * se- whole word); most: «paling» (or the ter- whole word); degree: one thing on a gauge.
 */
export type Claim =
  | { rel: 'more' | 'less' | 'equal'; scene: SceneId; x: string; y: string; adj: string; whole?: boolean }
  | { rel: 'most'; scene: SceneId; x: string; adj: string; whole?: boolean }
  | { rel: 'degree'; item: DegreeId; level: Level };

/** What a question shows, or an option shows: bars, a gauge, or Malay text. */
export type BandingShown =
  | { kind: 'bars'; scene: SceneId; items: string[]; values: number[] }
  | { kind: 'gauge'; item: DegreeId; value: number }
  | { kind: 'ms'; text: string };

export interface BSentence {
  part: BandingPart;
  claim: Claim;
  reading: Reading;
  en: string;
  ja: string;
}

export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });

export const scene = (id: SceneId): Scene => SCENES[id];
export function item(sc: SceneId, id: string): Item {
  const it = SCENES[sc].items.find((x) => x.id === id);
  if (!it) throw new Error(`no item ${id} in ${sc}`);
  return it;
}
export function adj(id: string): Adj {
  const a = ADJS[id] ?? ADJS2[id];
  if (!a) throw new Error(`no adjective ${id}`);
  return a;
}
export const degreeItem = (id: DegreeId): DegreeItem => DEGREE_ITEMS.find((d) => d.id === id)!;

/** The part a claim belongs to. */
export function partOf(c: Claim): BandingPart {
  return c.rel === 'more' ? 'lebih' : c.rel === 'less' ? 'kurang' : c.rel === 'equal' ? 'sama' : c.rel === 'most' ? 'paling' : 'sangat';
}

const enBe = (i: Item) => i.enBe ?? 'is';
const enX = (i: Item) => cap(i.en);
/** "Yes, condo A is …" / "No, Mr Tanaka is …": the item keeps its own capital letter after the comma. */
const yesNo = (yes: boolean, m: { en: string; ja: string }, i: { en: string }) => ({
  en: `${yes ? 'Yes' : 'No'}, ${i.en[0] === i.en[0].toLowerCase() ? m.en[0].toLowerCase() + m.en.slice(1) : m.en}`,
  ja: `${yes ? 'はい' : 'いいえ'}、${m.ja}`,
});
/** An English yes/no question about an item: «Is condo A …?», «Was yesterday …?», «Will tomorrow be …?». */
export const enAsk = (i: Item, rest: string) => (enBe(i) === 'was' ? `Was ${i.en} ${rest}?` : enBe(i) === 'will be' ? `Will ${i.en} be ${rest}?` : `Is ${i.en} ${rest}?`);
const jaPred = (a: Adj, i: Item) => (i.jaPast && a.ja.past ? a.ja.past : a.ja.pred);
const jaNot = (a: Adj, i: Item) => (i.jaPast && a.ja.notPast ? a.ja.notPast : a.ja.not);

/** The Malay of a claim: the main text and any other accepted wording (whole words, sekali, amat). */
export function claimReading(c: Claim): Reading {
  if (c.rel === 'degree') {
    const d = degreeItem(c.item);
    const X = cap(d.ms);
    if (c.level === 'sangat') return reading(`${X} sangat ${d.adj}.`, [{ text: `${X} ${d.adj} sekali.`, label: 'also' }, { text: `${X} amat ${d.adj}.`, label: 'formal' }]);
    return reading(`${X} ${c.level} ${d.adj}.`);
  }
  const X = cap(item(c.scene, c.x).ms);
  const a = adj(c.adj);
  if (c.rel === 'more') return reading(`${X} lebih ${a.ms} daripada ${item(c.scene, c.y).ms}.`);
  if (c.rel === 'less') return reading(`${X} kurang ${a.ms} daripada ${item(c.scene, c.y).ms}.`);
  if (c.rel === 'equal') {
    const Y = item(c.scene, c.y).ms;
    const plain = `${X} sama ${a.eq?.ms ?? a.ms} dengan ${Y}.`;
    if (!a.se) return reading(plain);
    const whole = `${X} ${a.se.word}${a.se.dengan ? ' dengan' : ''} ${Y}.`;
    return c.whole ? reading(whole, [{ text: plain, label: 'also' }]) : reading(plain, [{ text: whole, label: 'also' }]);
  }
  const plain = `${X} paling ${a.ms}.`;
  if (!a.ter) return reading(plain);
  const whole = `${X} ${a.ter.word}.`;
  return c.whole ? reading(whole, [{ text: plain, label: 'also' }]) : reading(plain, [{ text: whole, label: 'also' }]);
}

/** English and Japanese meanings of a claim (drafts). */
export function claimMeaning(c: Claim): { en: string; ja: string } {
  if (c.rel === 'degree') {
    const d = degreeItem(c.item);
    const en = c.level === 'sangat' ? `very ${d.enAdj}` : c.level === 'terlalu' ? `too ${d.enAdj}` : `not very ${d.enAdj}`;
    const be = d.id === 'mi' ? 'are' : 'is';
    return { en: `${d.en} ${be} ${en}.`, ja: `${d.ja}${d.ja3[c.level]}。` };
  }
  const x = item(c.scene, c.x);
  const a = adj(c.adj);
  if (c.rel === 'most') return { en: `${enX(x)} ${enBe(x)} ${a.en.most}.`, ja: `${x.ja}が一番${jaPred(a, x)}。` };
  const y = item(c.scene, c.y);
  if (c.rel === 'more') return { en: `${enX(x)} ${enBe(x)} ${a.en.more} than ${y.en}.`, ja: `${x.ja}は${y.ja}より${jaPred(a, x)}。` };
  if (c.rel === 'less') return { en: `${enX(x)} ${enBe(x)} ${a.en.less ?? `not as ${a.en.base} as`} ${y.en}.`, ja: `${x.ja}は${y.ja}ほど${jaNot(a, x)}。` };
  if (a.eq) return { en: `${enX(x)} ${enBe(x)} ${a.eq.en} ${y.en}.`, ja: `${x.ja}は${y.ja}と${a.eq.ja}。` };
  return { en: `${enX(x)} ${enBe(x)} as ${a.en.base} as ${y.en}.`, ja: `${x.ja}は${y.ja}と同じくらい${jaPred(a, x)}。` };
}

export function claimSentence(c: Claim, part: BandingPart = partOf(c)): BSentence {
  const m = claimMeaning(c);
  return { part, claim: c, reading: claimReading(c), en: m.en, ja: m.ja };
}

/** Gauge zones (0 to 100): up to 40 «kurang», 41 to 75 «sangat» (still fine), above 75 «terlalu» (past the limit). */
export const GAUGE_LIMIT = 75;
export const levelOf = (v: number): Level => (v <= 40 ? 'kurang' : v <= GAUGE_LIMIT ? 'sangat' : 'terlalu');
/** A typical gauge value for a level (questions use these, so each picture is clearly in one zone). */
export const LEVEL_VALUES: Record<Level, number[]> = { kurang: [15, 20, 25, 30], sangat: [55, 60, 65], terlalu: [88, 92, 96] };

/** Is a claim true of a picture? */
export function holds(c: Claim, shown: BandingShown): boolean {
  if (c.rel === 'degree') return shown.kind === 'gauge' && shown.item === c.item && levelOf(shown.value) === c.level;
  if (shown.kind !== 'bars' || shown.scene !== c.scene) return false;
  const v = (id: string) => {
    const i = shown.items.indexOf(id);
    return i < 0 ? null : shown.values[i];
  };
  const p = adj(c.adj).pole;
  const vx = v(c.x);
  if (vx === null) return false;
  if (c.rel === 'most') return shown.items.length >= 3 && shown.items.every((id, i) => id === c.x || p * (vx - shown.values[i]) > 0);
  const vy = v(c.y);
  if (vy === null) return false;
  if (c.rel === 'more') return p * (vx - vy) > 0;
  if (c.rel === 'less') return p * (vx - vy) < 0;
  return vx === vy;
}

// ---------------------------------------------------------------- every claim

/** Adjectives a part uses in a scene. */
export function adjsFor(part: BandingPart, sc: SceneId): Adj[] {
  const all = SCENES[sc].adjs;
  if (part === 'kurang') return all.filter((a) => a.kurang);
  // «sama … dengan» with the positive word only («sama besar», «sama mahal»; the se- whole words are positive too).
  if (part === 'sama') return all.filter((a) => a.pole === 1).slice(0, 1);
  return all;
}

/** Scenes a part uses (kurang needs a «kurang» adjective; nilai has none). */
export function scenesFor(part: BandingPart): SceneId[] {
  if (part === 'sangat') return [];
  return SCENES_ORDER.filter((s) => adjsFor(part, s).length > 0);
}

/** Every claim of a part (every item pair or item, adjective and wording). */
export function partClaims(part: BandingPart): Claim[] {
  const out: Claim[] = [];
  if (part === 'sangat') {
    for (const d of DEGREE_ITEMS) for (const level of LEVELS) out.push({ rel: 'degree', item: d.id, level });
    return out;
  }
  // mana: its replies («Yang mana …?») are exchanges; its sentences are the comparisons it asks about.
  const rels: Array<Claim['rel']> = part === 'lebih' ? ['more'] : part === 'kurang' ? ['less'] : part === 'sama' ? ['equal'] : part === 'paling' ? ['most'] : ['more', 'most'];
  for (const sc of scenesFor(part === 'mana' ? 'lebih' : part)) {
    const items = SCENES[sc].items;
    for (const rel of rels)
      for (const a of adjsFor(part === 'mana' ? 'lebih' : part, sc))
        for (const x of items) {
          if (rel === 'most') {
            out.push({ rel, scene: sc, x: x.id, adj: a.ms });
            if (a.ter) out.push({ rel, scene: sc, x: x.id, adj: a.ms, whole: true });
            continue;
          }
          for (const y of items) {
            if (x.id === y.id) continue;
            if (rel === 'equal') {
              out.push({ rel, scene: sc, x: x.id, y: y.id, adj: a.ms });
              if (a.se) out.push({ rel, scene: sc, x: x.id, y: y.id, adj: a.ms, whole: true });
            } else out.push({ rel: rel as 'more' | 'less', scene: sc, x: x.id, y: y.id, adj: a.ms });
          }
        }
  }
  return out;
}

export function partSentences(part: BandingPart): BSentence[] {
  return partClaims(part).map((c) => claimSentence(c, part));
}

export function allSentences(): BSentence[] {
  return BANDING_PARTS.flatMap(partSentences);
}

/** Every claim any distractor can use in a scene (all relations, all adjectives): the guard reads all of them. */
export function sceneClaims(sc: SceneId): Claim[] {
  const out: Claim[] = [];
  const items = SCENES[sc].items;
  for (const a of SCENES[sc].adjs)
    for (const x of items) {
      out.push({ rel: 'most', scene: sc, x: x.id, adj: a.ms });
      if (a.ter) out.push({ rel: 'most', scene: sc, x: x.id, adj: a.ms, whole: true });
      for (const y of items) {
        if (x.id === y.id) continue;
        out.push({ rel: 'more', scene: sc, x: x.id, y: y.id, adj: a.ms });
        if (a.kurang) out.push({ rel: 'less', scene: sc, x: x.id, y: y.id, adj: a.ms });
        if (a.pole === 1 && a === SCENES[sc].adjs.find((b) => b.pole === 1)) {
          out.push({ rel: 'equal', scene: sc, x: x.id, y: y.id, adj: a.ms });
          if (a.se) out.push({ rel: 'equal', scene: sc, x: x.id, y: y.id, adj: a.ms, whole: true });
        }
      }
    }
  return out;
}

// ---------------------------------------------------------------- pictures

export function shuffled<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

/** Distinct random values of a scene, n of them, spread so bars differ clearly (at least 2 steps apart). */
export function distinctValues(rng: Rng, sc: Scene, n: number): number[] {
  const steps = Math.floor((sc.max - sc.min) / sc.step);
  const gap = sc.unit === 'star' ? 1 : 2;
  for (let tries = 0; tries < 200; tries++) {
    const vs = [...Array(n)].map(() => sc.min + Math.floor(rng() * (steps + 1)) * sc.step);
    const sorted = [...vs].sort((a, b) => a - b);
    if (sorted.every((v, i) => i === 0 || v - sorted[i - 1] >= gap * sc.step)) return vs;
  }
  // Fallback: evenly spread.
  return [...Array(n)].map((_, i) => sc.min + Math.round(((i + 1) * steps) / (n + 1)) * sc.step);
}

/** Items of a picture in scene order. */
export const inOrder = (sc: SceneId, ids: string[]) => SCENES[sc].items.map((i) => i.id).filter((id) => ids.includes(id));

/** A picture for which a comparison claim is true (random values; the items it names, plus others for «paling»). */
export function pictureFor(c: Claim, rng: Rng, size?: number): BandingShown {
  if (c.rel === 'degree') return { kind: 'gauge', item: c.item, value: pick(rng, LEVEL_VALUES[c.level]) };
  const sc = SCENES[c.scene];
  const need = c.rel === 'most' ? [c.x] : [c.x, c.y];
  const n = c.rel === 'most' ? Math.min(sc.items.length, size ?? (sc.items.length >= 4 && rng() < 0.4 ? 4 : 3)) : 2;
  const others = shuffled(rng, sc.items.map((i) => i.id).filter((id) => !need.includes(id))).slice(0, n - need.length);
  const items = inOrder(c.scene, [...need, ...others]);
  for (let tries = 0; tries < 100; tries++) {
    let values = distinctValues(rng, sc, items.length);
    if (c.rel === 'equal') {
      const v = values[0];
      values = items.map(() => v);
    }
    const shown: BandingShown = { kind: 'bars', scene: c.scene, items, values };
    if (holds(c, shown)) return shown;
    // Reorder the same values until the claim holds (a random permutation keeps the spread).
    for (let k = 0; k < 24; k++) {
      const p: BandingShown = { kind: 'bars', scene: c.scene, items, values: shuffled(rng, values) };
      if (holds(c, p)) return p;
    }
  }
  throw new Error(`no picture for ${JSON.stringify(c)}`);
}

/** Wrong pictures for a claim: the same items, values moved so the claim is false. */
export function wrongPictures(c: Claim, right: BandingShown, rng: Rng): BandingShown[] {
  if (right.kind === 'gauge') {
    const d = (c as Extract<Claim, { rel: 'degree' }>);
    return LEVELS.filter((l) => l !== d.level).map((l) => ({ kind: 'gauge', item: d.item, value: pick(rng, LEVEL_VALUES[l]) }) as BandingShown);
  }
  if (right.kind !== 'bars') return [];
  const out: BandingShown[] = [];
  const add = (values: number[]) => {
    const s: BandingShown = { kind: 'bars', scene: right.scene, items: right.items, values };
    if (!holds(c, s) && !out.some((o) => key(o) === key(s)) && key(s) !== key(right)) out.push(s);
  };
  const vs = right.values;
  if (vs.length === 2) {
    if (vs[0] === vs[1]) {
      const sc = SCENES[right.scene];
      const lo = Math.max(sc.min, vs[0] - 3 * sc.step);
      const hi = Math.min(sc.max, vs[0] + 3 * sc.step);
      const other = vs[0] - lo >= 2 * sc.step ? lo : hi;
      add([vs[0], other]);
      add([other, vs[0]]);
    } else {
      add([vs[1], vs[0]]);
      add([vs[0], vs[0]]);
    }
  } else {
    // Rotations: another item takes the top (or bottom).
    for (let r = 1; r < vs.length; r++) add(vs.map((_, i) => vs[(i + r) % vs.length]));
    for (let k = 0; k < 3; k++) add(shuffled(rng, vs));
  }
  return out;
}

export const key = (s: BandingShown) => JSON.stringify(s);

/** Every true claim of a picture (the explorer's "the same picture, said another way" list). */
export function trueClaims(shown: BandingShown): Claim[] {
  if (shown.kind === 'gauge') return [{ rel: 'degree', item: shown.item, level: levelOf(shown.value) }];
  if (shown.kind !== 'bars') return [];
  return sceneClaims(shown.scene).filter((c) => c.rel !== 'degree' && inPicture(c, shown) && holds(c, shown));
}
function inPicture(c: Claim, s: Extract<BandingShown, { kind: 'bars' }>): boolean {
  if (c.rel === 'degree') return false;
  if (c.rel === 'most') return s.items.includes(c.x);
  return s.items.includes(c.x) && s.items.includes(c.y);
}

// ---------------------------------------------------------------- the explorer

/** Where the bars start in the explorer: two for lebih / kurang / sama, three or four for paling and «Yang mana?». */
export function explorerItems(part: BandingPart, sc: SceneId): string[] {
  const ids = SCENES[sc].items.map((i) => i.id);
  // The temperature scene compares yesterday with today first (Guru g02: «Hari ini lebih panas daripada semalam?»).
  return part === 'paling' || part === 'mana' ? ids : ids.slice(0, 2);
}

/** Starting values: different for most parts, the same for «sama» (so the first sentence is the part's own). */
export function explorerStart(part: BandingPart, sc: SceneId): number[] {
  const S = SCENES[sc];
  const n = explorerItems(part, sc).length;
  const steps = Math.floor((S.max - S.min) / S.step);
  const at = (f: number) => S.min + Math.round(f * steps) * S.step;
  if (part === 'sama') return [...Array(n)].map(() => at(0.5));
  const spread = [0.75, 0.35, 0.55, 0.15];
  return [...Array(n)].map((_, i) => at(spread[i]));
}

export interface ExplorerSays {
  /** The part's sentence for the picture, or the nearest true one (with a note); null when no item stands alone at the top. */
  main: BSentence | null;
  /** «Yang mana …?»: the question the main sentence answers. */
  ask?: { ms: string; en: string; ja: string };
  /** An i18n key: why the sentence is not the part's own (the bars are equal, or differ, or two share the top). */
  note?: string;
  /** Other true sentences about the same picture (said another way), at most four. */
  also: BSentence[];
}

/**
 * What the explorer says about a picture the learner has set: the part's own claim when it holds, the nearest true claim
 * when it cannot (equal bars for «lebih», different bars for «sama»), and other true wordings. Pure, so the guard reads it.
 */
export function explorerSays(part: BandingPart, shown: BandingShown, adjMs?: string): ExplorerSays {
  if (shown.kind === 'gauge') {
    const level = levelOf(shown.value);
    return { main: claimSentence({ rel: 'degree', item: shown.item, level }, 'sangat'), note: level === 'terlalu' ? 'banding.note.terlalu' : undefined, also: [] };
  }
  if (shown.kind !== 'bars') return { main: null, also: [] };
  const sc = shown.scene;
  const a = adj(adjMs ?? adjsFor(part, sc)[0].ms);
  const v = (id: string) => shown.values[shown.items.indexOf(id)];
  const eqAdj = adjsFor('sama', sc)[0];
  const said = (c: Claim) => claimSentence(c, part);
  const others = (main: Claim | null, rels: Array<Claim['rel']>) => {
    const seen = new Set<string>(main ? [claimReading(main).text] : []);
    const out: BSentence[] = [];
    for (const c of trueClaims(shown)) {
      if (!rels.includes(c.rel) || c.rel === 'degree' || c.whole) continue;
      const r = claimReading(c);
      if (seen.has(r.text)) continue;
      // One of each pair of equal-claims («A sama … dengan B» and «B sama … dengan A» say the same).
      if (c.rel === 'equal' && seen.has(claimReading({ ...c, x: c.y, y: c.x }).text)) continue;
      seen.add(r.text);
      out.push(said(c));
      if (out.length === 4) break;
    }
    return out;
  };
  if (part === 'paling' || part === 'mana') {
    const best = shown.items.filter((id) => shown.items.every((o) => o === id || a.pole * (v(id) - v(o)) > 0));
    const ask = part === 'mana' ? { ms: `Yang mana paling ${a.ms}?`, en: `Which one is ${a.en.most}?`, ja: `どれが一番${a.ja.pred.replace(/です$|います$/, (x) => (x === 'です' ? 'ですか。' : 'いますか。'))}` } : undefined;
    if (best.length !== 1) return { main: null, ask, note: 'banding.note.tie', also: [] };
    const c: Claim = { rel: 'most', scene: sc, x: best[0], adj: a.ms };
    const m = claimMeaning(c);
    const main: BSentence =
      part === 'mana'
        ? { part, claim: c, reading: reading(`${cap(item(sc, best[0]).ms)}.`, [{ text: claimReading(c).text, label: 'also' }, ...(a.ter ? [{ text: `${cap(item(sc, best[0]).ms)} ${a.ter.word}.`, label: 'also' as const }] : [])]), en: m.en, ja: m.ja }
        : said(c);
    return { main, ask, also: others(c, ['most']) };
  }
  const [x, y] = shown.items;
  if (v(x) === v(y)) {
    const c: Claim = { rel: 'equal', scene: sc, x, y, adj: eqAdj.ms };
    return { main: said(c), note: part === 'sama' ? undefined : 'banding.note.equal', also: [] };
  }
  const [hi, lo] = a.pole * (v(x) - v(y)) > 0 ? [x, y] : [y, x];
  if (part === 'sama') {
    const c: Claim = { rel: 'more', scene: sc, x: eqAdj.pole * (v(x) - v(y)) > 0 ? x : y, y: eqAdj.pole * (v(x) - v(y)) > 0 ? y : x, adj: eqAdj.ms };
    return { main: said(c), note: 'banding.note.differ', also: [] };
  }
  const c: Claim = part === 'kurang' ? { rel: 'less', scene: sc, x: lo, y: hi, adj: a.ms } : { rel: 'more', scene: sc, x: hi, y: lo, adj: a.ms };
  return { main: said(c), also: others(c, ['more', 'less']) };
}

/** Every string the explorer can say (each part, scene, adjective, and every order of the bars), for the guard. */
export function explorerStrings(): string[] {
  const out = new Set<string>();
  const addS = (e: ExplorerSays) => {
    if (e.ask) out.add(e.ask.ms);
    for (const s of [...(e.main ? [e.main] : []), ...e.also]) for (const r of accepted(s.reading)) out.add(r);
  };
  for (const part of BANDING_PARTS) {
    if (part === 'sangat') {
      for (const d of DEGREE_ITEMS) for (let val = 0; val <= 100; val += 5) addS(explorerSays(part, { kind: 'gauge', item: d.id, value: val }));
      continue;
    }
    for (const sc of scenesFor(part === 'mana' ? 'paling' : part)) {
      const ids = explorerItems(part, sc);
      const base = [...Array(ids.length)].map((_, i) => i);
      // Every ranking of the bars, ties included (values 0..n-1 in every arrangement).
      const ranks: number[][] = [];
      const rec = (acc: number[]) => (acc.length === ids.length ? ranks.push(acc) : base.forEach((k) => rec([...acc, k])));
      rec([]);
      for (const a of adjsFor(part, sc))
        for (const r of ranks) addS(explorerSays(part, { kind: 'bars', scene: sc, items: ids, values: r.map((k) => SCENES[sc].min + k * SCENES[sc].step) }, a.ms));
    }
  }
  return [...out];
}

// ---------------------------------------------------------------- reply exchanges

/** A short exchange: a question in Malay, a picture, and the right short answer among three or four. */
export interface Exchange {
  part: BandingPart;
  question: { ms: string; en: string; ja: string };
  cue: BandingShown;
  answer: Reading;
  answerMeaning: { en: string; ja: string };
  options: string[];
}

/** «Kondo A lebih mahal daripada kondo B?» → «Ya, kondo A lebih mahal.» / «Tidak, kondo B lebih mahal.» / «Tidak, sama mahal.» */
export function lebihExchange(sc: SceneId, x: string, y: string, a: string, truth: 'x' | 'y' | 'eq', rng: Rng): Exchange {
  const X = item(sc, x);
  const Y = item(sc, y);
  const A = adj(a);
  const q = claimMeaning({ rel: 'more', scene: sc, x, y, adj: a });
  const cue = truth === 'eq'
    ? pictureFor({ rel: 'equal', scene: sc, x, y, adj: SCENES[sc].adjs.find((b) => b.pole === 1)!.ms }, rng)
    : pictureFor({ rel: 'more', scene: sc, x: truth === 'x' ? x : y, y: truth === 'x' ? y : x, adj: a }, rng);
  const ya = `Ya, ${X.ms} lebih ${A.ms}.`;
  const tidakY = `Tidak, ${Y.ms} lebih ${A.ms}.`;
  const sama = `Tidak, sama ${A.eq?.ms ?? A.ms}.`;
  const ans = truth === 'x' ? ya : truth === 'y' ? tidakY : sama;
  const m = truth === 'x' ? claimMeaning({ rel: 'more', scene: sc, x, y, adj: a }) : claimMeaning({ rel: 'more', scene: sc, x: y, y: x, adj: a });
  return {
    part: 'lebih',
    question: { ms: `${cap(X.ms)} lebih ${A.ms} daripada ${Y.ms}?`, en: enAsk(X, `${A.en.more} than ${Y.en}`), ja: q.ja.replace(/。$/, 'か。') },
    cue,
    answer: reading(ans),
    answerMeaning: truth === 'eq' ? (A.eq ? { en: `No, they are ${A.eq.enShort}.`, ja: `いいえ、${A.eq.ja}。` } : { en: `No, they are just as ${A.en.base}.`, ja: `いいえ、同じくらい${A.ja.pred}。` }) : yesNo(truth === 'x', m, truth === 'x' ? X : Y),
    options: [ya, tidakY, sama],
  };
}

/** «Kondo B kurang mahal daripada kondo A?» → «Ya, kondo B kurang mahal.» / «Tidak, kondo B lebih mahal.» / «Tidak, sama mahal.» */
export function kurangExchange(sc: SceneId, x: string, y: string, a: string, truth: 'less' | 'more' | 'eq', rng: Rng): Exchange {
  const X = item(sc, x);
  const Y = item(sc, y);
  const A = adj(a);
  const cue = truth === 'eq' ? pictureFor({ rel: 'equal', scene: sc, x, y, adj: a }, rng) : pictureFor({ rel: truth === 'less' ? 'less' : 'more', scene: sc, x, y, adj: a }, rng);
  const ya = `Ya, ${X.ms} kurang ${A.ms}.`;
  const lebih = `Tidak, ${X.ms} lebih ${A.ms}.`;
  const sama = `Tidak, sama ${A.ms}.`;
  const q = claimMeaning({ rel: 'less', scene: sc, x, y, adj: a });
  const m = truth === 'less' ? yesNo(true, q, X) : truth === 'more' ? yesNo(false, claimMeaning({ rel: 'more', scene: sc, x, y, adj: a }), X) : { en: `No, they are just as ${A.en.base}.`, ja: `いいえ、同じくらい${A.ja.pred}。` };
  return {
    part: 'kurang',
    question: { ms: `${cap(X.ms)} kurang ${A.ms} daripada ${Y.ms}?`, en: enAsk(X, `${A.en.less ?? `not as ${A.en.base} as`} ${Y.en}`), ja: q.ja.replace(/。$/, 'か。') },
    cue,
    answer: reading(truth === 'less' ? ya : truth === 'more' ? lebih : sama),
    answerMeaning: m,
    options: [ya, lebih, sama],
  };
}

/** «Kondo D semahal kondo A?» / «Bilik A sama besar dengan bilik B?» → «Ya, sama mahal.» / «Tidak, kondo D lebih mahal.» / … */
export function samaExchange(sc: SceneId, x: string, y: string, whole: boolean, truth: 'eq' | 'x' | 'y', rng: Rng): Exchange {
  const X = item(sc, x);
  const Y = item(sc, y);
  const A = adjsFor('sama', sc)[0];
  const c: Claim = { rel: 'equal', scene: sc, x, y, adj: A.ms, whole: whole && !!A.se };
  const cue = truth === 'eq' ? pictureFor(c, rng) : pictureFor({ rel: 'more', scene: sc, x: truth === 'x' ? x : y, y: truth === 'x' ? y : x, adj: A.ms }, rng);
  const ya = `Ya, sama ${A.eq?.ms ?? A.ms}.`;
  const tx = `Tidak, ${X.ms} lebih ${A.ms}.`;
  const ty = `Tidak, ${Y.ms} lebih ${A.ms}.`;
  const q = claimMeaning(c);
  const m = truth === 'eq' ? (A.eq ? { en: `Yes, ${A.eq.enShort}.`, ja: `はい、${A.eq.ja}。` } : { en: `Yes, just as ${A.en.base}.`, ja: `はい、同じくらい${A.ja.pred}。` }) : yesNo(false, claimMeaning({ rel: 'more', scene: sc, x: truth === 'x' ? x : y, y: truth === 'x' ? y : x, adj: A.ms }), truth === 'x' ? X : Y);
  return {
    part: 'sama',
    question: { ms: claimReading(c).text.replace(/\.$/, '?'), en: enAsk(X, A.eq ? `${A.eq.en} ${Y.en}` : `as ${A.en.base} as ${Y.en}`), ja: q.ja.replace(/。$/, 'か。') },
    cue,
    answer: reading(truth === 'eq' ? ya : truth === 'x' ? tx : ty),
    answerMeaning: m,
    options: [ya, tx, ty],
  };
}

/** «Kondo C paling murah?» → «Ya, kondo C paling murah.» / «Tidak, kondo A paling murah.» / … (the ter- word is also right). */
export function palingExchange(sc: SceneId, x: string, a: string, top: string, rng: Rng): Exchange {
  const A = adj(a);
  const cue = pictureFor({ rel: 'most', scene: sc, x: top, adj: a }, rng, 3);
  if (cue.kind !== 'bars') throw new Error('bars');
  // The question names an item in the picture: x if it is in it, else the first other item.
  const asked = cue.items.includes(x) ? x : cue.items.find((id) => id !== top)!;
  const X = item(sc, asked);
  const say = (id: string, yes: boolean) => `${yes ? 'Ya' : 'Tidak'}, ${item(sc, id).ms} paling ${A.ms}.`;
  const right = asked === top ? say(top, true) : say(top, false);
  const others = cue.items.filter((id) => id !== asked && id !== top).map((id) => say(id, false));
  const opts = asked === top ? [say(top, true), ...cue.items.filter((id) => id !== top).map((id) => say(id, false))] : [say(asked, true), right, ...others];
  const variants: Reading['variants'] = A.ter ? [{ text: right.replace(` paling ${A.ms}.`, ` ${A.ter.word}.`), label: 'also' }] : [];
  const m = claimMeaning({ rel: 'most', scene: sc, x: top, adj: a });
  const q = claimMeaning({ rel: 'most', scene: sc, x: asked, adj: a });
  return {
    part: 'paling',
    question: { ms: `${cap(X.ms)} paling ${A.ms}?`, en: enAsk(X, A.en.most), ja: q.ja.replace(/。$/, 'か。') },
    cue,
    answer: reading(right, variants),
    answerMeaning: yesNo(asked === top, m, item(sc, top)),
    options: opts.slice(0, 4),
  };
}

/** «Kopi ini manis?» → «Ya, sangat manis.» / «Ya, terlalu manis.» / «Tidak, kurang manis.» (Guru g05 pattern 5). */
export function sangatExchange(id: DegreeId, level: Level, rng: Rng): Exchange {
  const d = degreeItem(id);
  const say: Record<Level, string> = { sangat: `Ya, sangat ${d.adj}.`, terlalu: `Ya, terlalu ${d.adj}.`, kurang: `Tidak, kurang ${d.adj}.` };
  const m = claimMeaning({ rel: 'degree', item: id, level });
  return {
    part: 'sangat',
    question: { ms: `${cap(d.ms)} ${d.adj}?`, en: `${d.id === 'mi' ? 'Are' : 'Is'} ${d.en.toLowerCase()} ${d.enAdj}?`, ja: `${d.ja}${d.ja3.sangat.replace(/^とても/, '').replace(/(です|ます)$/, '$1か')}。` },
    cue: { kind: 'gauge', item: id, value: pick(rng, LEVEL_VALUES[level]) },
    answer: reading(say[level], level === 'sangat' ? [{ text: `Ya, ${d.adj} sekali.`, label: 'also' }] : []),
    answerMeaning: yesNo(level !== 'kurang', m, { en: d.en.toLowerCase() }),
    options: LEVELS.map((l) => say[l]),
  };
}

export type ManaKind = 'lebih' | 'atau' | 'paling' | 'pilih';
/**
 * «Yang mana lebih mahal?» (two in the picture), «Kondo A atau kondo B, yang mana lebih mahal?», «Yang mana paling murah?»
 * → «Kondo B.» (also «Kondo B lebih mahal.»); «Awak mahu yang paling besar. Awak pilih yang mana?» → «Saya pilih bilik C.»
 */
export function manaExchange(kind: ManaKind, sc: SceneId, a: string, rng: Rng): Exchange {
  const A = adj(a);
  const S = SCENES[sc];
  if (kind === 'lebih' || kind === 'atau') {
    const pair = shuffled(rng, S.items.map((i) => i.id)).slice(0, 2);
    const [x, y] = pair;
    const extra = kind === 'atau' ? shuffled(rng, S.items.map((i) => i.id).filter((id) => !pair.includes(id)))[0] : null;
    let cue = pictureFor({ rel: 'more', scene: sc, x, y, adj: a }, rng);
    if (extra && cue.kind === 'bars') {
      // A third bar the question does not ask about (it may be higher: the question is only about the two named).
      const items = inOrder(sc, [x, y, extra]);
      const vals = distinctValues(rng, S, 3);
      const vx = cue.values[cue.items.indexOf(x)];
      const vy = cue.values[cue.items.indexOf(y)];
      const third = vals.find((v) => v !== vx && v !== vy) ?? vals[0];
      cue = { kind: 'bars', scene: sc, items, values: items.map((id) => (id === x ? vx : id === y ? vy : third)) };
    }
    const names = cue.kind === 'bars' ? cue.items : [x, y];
    const [P, Q] = inOrder(sc, [x, y]).map((id) => item(sc, id));
    const qms = kind === 'atau' ? `${cap(P.ms)} atau ${Q.ms}, yang mana lebih ${A.ms}?` : `Yang mana lebih ${A.ms}?`;
    const m = claimMeaning({ rel: 'more', scene: sc, x, y, adj: a });
    return {
      part: 'mana',
      question: { ms: qms, en: kind === 'atau' ? `Which is ${A.en.more}, ${P.en} or ${Q.en}?` : `Which one is ${A.en.more}?`, ja: kind === 'atau' ? `${P.ja}と${Q.ja}と、どちらのほうが${A.ja.pred.replace(/です$|います$/, (s) => (s === 'です' ? 'ですか。' : 'いますか。'))}` : `どちらのほうが${A.ja.pred.replace(/です$|います$/, (s) => (s === 'です' ? 'ですか。' : 'いますか。'))}` },
      cue,
      answer: reading(`${cap(item(sc, x).ms)}.`, [{ text: claimReading({ rel: 'more', scene: sc, x, y, adj: a }).text.replace(/ daripada .*\.$/, '.'), label: 'also' }]),
      answerMeaning: { en: m.en, ja: m.ja },
      // Two in the picture: «Sama ___.» is the third (wrong here: the bars differ).
      options: [...names.map((id) => `${cap(item(sc, id).ms)}.`), ...(names.length < 3 ? [`Sama ${A.eq?.ms ?? A.ms}.`] : [])],
    };
  }
  const top = pick(rng, S.items).id;
  const cue = pictureFor({ rel: 'most', scene: sc, x: top, adj: a }, rng);
  const names = cue.kind === 'bars' ? cue.items : [top];
  const m = claimMeaning({ rel: 'most', scene: sc, x: top, adj: a });
  if (kind === 'pilih') {
    return {
      part: 'mana',
      question: { ms: `Awak mahu yang paling ${A.ms}. Awak pilih yang mana?`, en: `You want the ${A.en.most.replace(/^the /, '')} one. Which do you choose?`, ja: `一番${A.ja.pred.replace(/です$/, '')}のがいいですね。どれを選びますか。` },
      cue,
      answer: reading(`Saya pilih ${item(sc, top).ms}.`),
      answerMeaning: { en: `I choose ${item(sc, top).en}.`, ja: `${item(sc, top).ja}を選びます。` },
      options: names.map((id) => `Saya pilih ${item(sc, id).ms}.`),
    };
  }
  const whole = A.ter ? [{ text: `${cap(item(sc, top).ms)} ${A.ter.word}.`, label: 'also' as const }] : [];
  return {
    part: 'mana',
    question: { ms: `Yang mana paling ${A.ms}?`, en: `Which one is ${A.en.most}?`, ja: `どれが一番${A.ja.pred.replace(/です$|います$/, (s) => (s === 'です' ? 'ですか。' : 'いますか。'))}` },
    cue,
    answer: reading(`${cap(item(sc, top).ms)}.`, [{ text: `${cap(item(sc, top).ms)} paling ${A.ms}.`, label: 'also' }, ...whole]),
    answerMeaning: { en: m.en, ja: m.ja },
    options: names.map((id) => `${cap(item(sc, id).ms)}.`),
  };
}

export const REPLY_PARTS: BandingPart[] = ['lebih', 'kurang', 'sama', 'paling', 'sangat', 'mana'];

/**
 * Every Malay string an exchange can produce (questions, answers, options), for the guard and the review file. Pictures are
 * random, so this lists the words, not one picture: every item, adjective and truth of every exchange kind.
 */
export function allExchanges(): Exchange[] {
  const rng = fixedRng();
  const out: Exchange[] = [];
  for (const sc of scenesFor('lebih'))
    for (const a of SCENES[sc].adjs)
      for (const x of SCENES[sc].items)
        for (const y of SCENES[sc].items) {
          if (x.id === y.id) continue;
          for (const t of ['x', 'y', 'eq'] as const) out.push(lebihExchange(sc, x.id, y.id, a.ms, t, rng));
        }
  for (const sc of scenesFor('kurang'))
    for (const a of adjsFor('kurang', sc))
      for (const x of SCENES[sc].items)
        for (const y of SCENES[sc].items) {
          if (x.id === y.id) continue;
          for (const t of ['less', 'more', 'eq'] as const) out.push(kurangExchange(sc, x.id, y.id, a.ms, t, rng));
        }
  for (const sc of scenesFor('sama'))
    for (const x of SCENES[sc].items)
      for (const y of SCENES[sc].items) {
        if (x.id === y.id) continue;
        for (const whole of adjsFor('sama', sc)[0].se ? [false, true] : [false]) for (const t of ['eq', 'x', 'y'] as const) out.push(samaExchange(sc, x.id, y.id, whole, t, rng));
      }
  for (const sc of scenesFor('paling'))
    for (const a of SCENES[sc].adjs)
      for (const x of SCENES[sc].items) for (const top of SCENES[sc].items) for (let k = 0; k < 4; k++) out.push(palingExchange(sc, x.id, a.ms, top.id, rng));
  for (const d of DEGREE_ITEMS) for (const l of LEVELS) out.push(sangatExchange(d.id, l, rng));
  for (const sc of SCENES_ORDER)
    for (const a of SCENES[sc].adjs)
      for (const kind of ['lebih', 'atau', 'paling', 'pilih'] as ManaKind[]) {
        if (kind === 'pilih' && !SCENES[sc].choose) continue;
        for (let k = 0; k < 24; k++) out.push(manaExchange(kind, sc, a.ms, rng));
      }
  return out;
}

/** Every Malay string a «Yang mana?» exchange can show, listed without randomness (for the guard). */
export function manaStrings(): string[] {
  const out = new Set<string>();
  for (const sc of SCENES_ORDER) {
    const S = SCENES[sc];
    for (const a of S.adjs) {
      out.add(`Yang mana lebih ${a.ms}?`);
      out.add(`Sama ${a.ms}.`);
      out.add(`Yang mana paling ${a.ms}?`);
      if (S.choose) out.add(`Awak mahu yang paling ${a.ms}. Awak pilih yang mana?`);
      for (const P of S.items)
        for (const Q of S.items) {
          if (S.items.indexOf(P) >= S.items.indexOf(Q)) continue;
          out.add(`${cap(P.ms)} atau ${Q.ms}, yang mana lebih ${a.ms}?`);
        }
      for (const X of S.items) {
        out.add(`${cap(X.ms)}.`);
        out.add(`${cap(X.ms)} lebih ${a.ms}.`);
        out.add(`${cap(X.ms)} paling ${a.ms}.`);
        if (a.ter) out.add(`${cap(X.ms)} ${a.ter.word}.`);
        if (S.choose) out.add(`Saya pilih ${X.ms}.`);
      }
    }
  }
  return [...out];
}

// ---------------------------------------------------------------- questions

export interface BandingQuestion {
  part: BandingPart;
  /** read: see the picture, pick the Malay. pick: read the Malay, pick the picture. build: build it from tiles. reply: answer the question. */
  dir: 'read' | 'pick' | 'build' | 'reply';
  shown: BandingShown;
  /** reply (and a «Yang mana?» build): the picture that holds the answer. */
  cue?: BandingShown;
  options: BandingShown[];
  answer: number;
  reading: Reading;
  meaning: { en: string; ja: string };
  questionMeaning?: { en: string; ja: string };
  /** build: the tiles, shuffled (the sentence's tiles plus two decoys); the tiles in order are `tilesAnswer`. */
  blocks?: string[];
  tilesAnswer?: string[];
  note?: string;
}

/** The tiles of a sentence: words, but a name («kondo A», «Cik Mei Ling», «hari ini», «yang mana») is one tile. */
export function tilesOf(text: string, more: string[] = []): string[] {
  const names = [...new Set([...Object.values(SCENES).flatMap((s) => s.items.map((i) => i.ms)), ...DEGREE_ITEMS.map((d) => d.ms), 'yang mana', ...more])].sort((a, b) => b.length - a.length);
  const body = text.replace(/[.?!,]/g, '');
  const out: string[] = [];
  let rest = body;
  while (rest.length) {
    rest = rest.trimStart();
    if (!rest) break;
    const n = names.find((x) => rest.toLowerCase().startsWith(x.toLowerCase()) && (rest.length === x.length || rest[x.length] === ' '));
    if (n) {
      out.push(rest.slice(0, n.length));
      rest = rest.slice(n.length);
      continue;
    }
    const w = rest.split(' ')[0];
    out.push(w);
    rest = rest.slice(w.length);
  }
  return out;
}

/** Decoy tiles for a word in a build question: the word the part contrasts it with. */
const DECOYS: Record<string, string[]> = {
  lebih: ['kurang', 'paling'], kurang: ['lebih'], daripada: ['dengan'], dengan: ['daripada'], sama: ['lebih'], paling: ['lebih'],
  sangat: ['terlalu'], terlalu: ['sangat'], semahal: ['termurah'], setinggi: ['sama'], termurah: ['semahal'], terbesar: ['paling'], terbaik: ['paling'],
  pilih: ['mahu'],
};
const FILLER_DECOYS = ['lebih', 'kurang', 'paling', 'sangat'];
/** Every decoy tile the drill can show (for the guard). */
export const DECOY_WORDS = [...new Set([...Object.values(DECOYS).flat(), ...FILLER_DECOYS])];

export const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');

/** Level 2 passes its own tile names (multi-word things) and decoys, so Level 1's lists and its guard stay as they are. */
export interface TileLists { names?: string[]; decoys?: Record<string, string[]>; filler?: string[] }
export function buildQ(s: BSentence, shown: BandingShown, rng: Rng, extra?: Partial<BandingQuestion>, lists: TileLists = {}): BandingQuestion {
  const w = tilesOf(s.reading.text, lists.names);
  const lower = w.map((x) => x.toLowerCase());
  const decoys = new Set<string>();
  for (const x of lower) for (const d of lists.decoys?.[x] ?? DECOYS[x] ?? []) if (!lower.includes(d)) decoys.add(d);
  for (const d of shuffled(rng, lists.filler ?? FILLER_DECOYS)) if (decoys.size < 2 && !lower.includes(d)) decoys.add(d);
  return {
    part: s.part, dir: 'build', shown, options: [], answer: -1, reading: s.reading, meaning: { en: s.en, ja: s.ja },
    blocks: shuffled(rng, [...w, ...[...decoys].slice(0, 2)]), tilesAnswer: w, ...extra,
  };
}

/** Does a built answer match? Any accepted form counts (case and full stop ignored). */
export function buildMatches(q: BandingQuestion, built: string[]): boolean {
  const b = normal(built.join(' '));
  return accepted(q.reading).some((r) => normal(r) === b);
}

export function choose(rng: Rng, right: BandingShown, wrong: BandingShown[], max = 3): { options: BandingShown[]; answer: number } {
  const seen = new Set([key(right)]);
  const picked: BandingShown[] = [];
  for (const w of wrong) {
    if (picked.length === max) break;
    if (seen.has(key(w))) continue;
    seen.add(key(w));
    picked.push(w);
  }
  if (picked.length < 2) throw new Error(`not enough distractors for ${key(right)}`);
  const options = shuffled(rng, [right, ...picked]);
  return { options, answer: options.findIndex((o) => key(o) === key(right)) };
}

/** The wrong claims tried first for a claim (its own part's contrast), then every other claim on the picture. */
export function rivalClaims(c: Claim, shown: BandingShown, rng: Rng): Claim[] {
  if (c.rel === 'degree') return LEVELS.filter((l) => l !== c.level).map((level) => ({ rel: 'degree', item: c.item, level }));
  if (shown.kind !== 'bars') return [];
  // «paling» needs three or more: never offered on a picture of two.
  const pool = sceneClaims(c.scene).filter((d) => d.rel !== 'degree' && inPicture(d, shown) && (d.rel !== 'most' || shown.items.length >= 3));
  const same = (d: Claim) => d.rel === c.rel;
  const sameAdj = (d: Claim) => d.rel !== 'degree' && d.adj === c.adj;
  // Own relation and adjective first (the swapped order), then the own relation with another adjective, then the rest.
  const ranked = [...shuffled(rng, pool.filter((d) => same(d) && sameAdj(d))), ...shuffled(rng, pool.filter((d) => same(d) && !sameAdj(d))), ...shuffled(rng, pool.filter((d) => !same(d)))];
  return ranked;
}

export function readQ(s: BSentence, shown: BandingShown, rng: Rng): BandingQuestion {
  const ok = new Set(trueClaims(shown).map((c) => accepted(claimReading(c)).map(normal)).flat());
  for (const a of accepted(s.reading)) ok.add(normal(a));
  const texts: string[] = [];
  // One wrong option per claim: «A semahal B» and «B sama mahal dengan A» say the same thing.
  const claimKey = (d: Claim) => (d.rel === 'equal' ? `eq|${[d.x, d.y].sort().join('|')}` : d.rel === 'degree' ? `deg|${d.level}` : `${d.rel}|${d.x}|${d.rel === 'most' ? '' : d.y}|${d.adj}`);
  const used = new Set<string>([claimKey(s.claim)]);
  for (const d of rivalClaims(s.claim, shown, rng)) {
    if (holds(d, shown)) continue;
    const r = claimReading(d);
    if (accepted(r).some((x) => ok.has(normal(x)))) continue;
    if (texts.includes(r.text) || used.has(claimKey(d))) continue;
    used.add(claimKey(d));
    texts.push(r.text);
    if (texts.length === 3) break;
  }
  const { options, answer } = choose(rng, { kind: 'ms', text: s.reading.text }, texts.map((text) => ({ kind: 'ms', text })));
  return { part: s.part, dir: 'read', shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja } };
}

export function pickQ(s: BSentence, shown: BandingShown, rng: Rng): BandingQuestion {
  const { options, answer } = choose(rng, shown, wrongPictures(s.claim, shown, rng));
  return { part: s.part, dir: 'pick', shown: { kind: 'ms', text: s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja } };
}

export function replyQ(e: Exchange, rng: Rng): BandingQuestion {
  const opts = shuffled(rng, e.options.map((text) => ({ kind: 'ms', text }) as BandingShown));
  return {
    part: e.part, dir: 'reply', shown: { kind: 'ms', text: e.question.ms }, cue: e.cue, options: opts,
    answer: opts.findIndex((o) => o.kind === 'ms' && o.text === e.answer.text), reading: e.answer, meaning: e.answerMeaning,
    questionMeaning: { en: e.question.en, ja: e.question.ja },
  };
}

/** A random claim of a part. */
export function randomClaim(part: BandingPart, rng: Rng): Claim {
  return pick(rng, partClaims(part === 'mana' ? 'paling' : part));
}

/** A random exchange of a part. */
export function randomExchange(part: BandingPart, rng: Rng): Exchange {
  switch (part) {
    case 'lebih': {
      const sc = pick(rng, scenesFor('lebih'));
      const [x, y] = shuffled(rng, SCENES[sc].items.map((i) => i.id));
      return lebihExchange(sc, x, y, pick(rng, SCENES[sc].adjs).ms, pick(rng, ['x', 'y', 'eq'] as const), rng);
    }
    case 'kurang': {
      const sc = pick(rng, scenesFor('kurang'));
      const [x, y] = shuffled(rng, SCENES[sc].items.map((i) => i.id));
      return kurangExchange(sc, x, y, pick(rng, adjsFor('kurang', sc)).ms, pick(rng, ['less', 'more', 'eq'] as const), rng);
    }
    case 'sama': {
      const sc = pick(rng, scenesFor('sama'));
      const [x, y] = shuffled(rng, SCENES[sc].items.map((i) => i.id));
      return samaExchange(sc, x, y, rng() < 0.5, pick(rng, ['eq', 'eq', 'x', 'y'] as const), rng);
    }
    case 'paling': {
      const sc = pick(rng, scenesFor('paling'));
      const a = pick(rng, SCENES[sc].adjs);
      return palingExchange(sc, pick(rng, SCENES[sc].items).id, a.ms, pick(rng, SCENES[sc].items).id, rng);
    }
    case 'sangat':
      return sangatExchange(pick(rng, DEGREE_ITEMS).id, pick(rng, LEVELS), rng);
    default: {
      const kind = pick(rng, ['lebih', 'atau', 'paling', 'pilih'] as ManaKind[]);
      const scenes = kind === 'pilih' ? SCENES_ORDER.filter((s) => SCENES[s].choose) : SCENES_ORDER;
      const sc = pick(rng, scenes);
      return manaExchange(kind, sc, pick(rng, SCENES[sc].adjs).ms, rng);
    }
  }
}

/** One question of a part, in a given direction. */
export function question(part: BandingPart, dir: BandingQuestion['dir'], rng: Rng = Math.random): BandingQuestion {
  if (dir === 'reply') return replyQ(randomExchange(part, rng), rng);
  if (part === 'mana' && dir === 'build') {
    // Build the answer to «Yang mana …?» as a whole sentence: the question and the picture are shown.
    const e = randomExchange('mana', rng);
    const text = e.answer.variants.find((v) => v.label === 'also')?.text ?? e.answer.text;
    const s: BSentence = { part, claim: { rel: 'degree', item: 'kopi', level: 'sangat' }, reading: { text, variants: [] }, en: e.answerMeaning.en, ja: e.answerMeaning.ja };
    if (e.answer.text !== text) s.reading = { text, variants: [] };
    return buildQ(s, { kind: 'ms', text: e.question.ms }, rng, { cue: e.cue, questionMeaning: { en: e.question.en, ja: e.question.ja } });
  }
  const c = randomClaim(part, rng);
  const s = claimSentence(c, part);
  return sentenceQuestion(s, dir, rng);
}

/** A read, pick or build question about one sentence (a fresh picture where the claim is true). */
export function sentenceQuestion(s: BSentence, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random): BandingQuestion {
  const shown = pictureFor(s.claim, rng);
  if (dir === 'build') return buildQ(s, shown, rng);
  return dir === 'pick' ? pickQ(s, shown, rng) : readQ(s, shown, rng);
}

/** The directions of a round of 8, per part (every part has a reply step: chapter 6's dialogues ask and answer each one). */
const ROUND_DIRS: Record<BandingPart, BandingQuestion['dir'][]> = {
  lebih: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  kurang: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  sama: ['read', 'pick', 'read', 'reply', 'read', 'build', 'pick', 'reply'],
  paling: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  sangat: ['read', 'pick', 'read', 'reply', 'pick', 'build', 'read', 'reply'],
  mana: ['reply', 'reply', 'reply', 'build', 'reply', 'reply', 'reply', 'build'],
};

/** One round of a part: 8 questions. */
export function round(part: BandingPart, rng: Rng = Math.random, size = 8): BandingQuestion[] {
  const dirs = ROUND_DIRS[part];
  const out: BandingQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 8; i++) {
    const q = question(part, dirs[out.length % dirs.length], rng);
    const k = `${q.dir}|${q.reading.text}|${q.shown.kind === 'ms' ? q.shown.text : ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

/** Every Malay string a question can show or speak. */
export function questionStrings(q: BandingQuestion): string[] {
  const out = [...accepted(q.reading)];
  if (q.shown.kind === 'ms') out.push(q.shown.text);
  for (const o of q.options) if (o.kind === 'ms') out.push(o.text);
  if (q.blocks) out.push(q.blocks.join(' '));
  return out;
}

/** The mistake-log item ID of a question: one per part and right answer. */
export function bandingItem(q: BandingQuestion): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `banding:ms:${q.part}:${ask}${q.reading.text}`;
}

/** A value as written under its bar: numbers and symbols only. */
export function formatValue(unit: Scene['unit'], v: number): string {
  switch (unit) {
    case 'rm': return `RM${formatNumber(v)}`;
    case 'm2': return `${v} m²`;
    case 'cm': return `${v} cm`;
    case 'c': return `${v}°C`;
    // A digit, not a row of stars: ★★★★★ and ★★★★☆ are too close to tell apart at option size.
    case 'star': return `★ ${v}/5`;
    case 'people': return `👤 ${v}`;
    case 'km': return `${v} km`;
    case 'age': return `🎂 ${v}`;
  }
}

/** A fixed generator for the enumerations (allExchanges): the words do not depend on it, only the pictures. */
export function fixedRng(): Rng {
  let a = 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- Hanashishou

/**
 * No Hanashishou episode is known to practise comparison: the concept-ladder plan (A.3) marks Malay B1 comparison as GAP,
 * and the pinned index (content/concepts/hanashishou-index.json, 0c6cef2) lists episodes without their lines, so none can be
 * checked here. The summary says so instead of guessing.
 */
export const HS_EPISODES: Record<BandingPart, Array<{ pack: string; episode: string; chapter: number }>> = {
  lebih: [], kurang: [], sama: [], paling: [], sangat: [], mana: [],
};
