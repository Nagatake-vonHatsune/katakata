// Sudah & Selalu (時制と頻度): a practice drill for Malay aspect words and frequency, Level 1 (chapter 4 words, A1).
// Pure generators like nombor.ts (no DOM), so every sentence the drill can show is unit-tested
// (tests/unit/kala.test.ts runs the stage checker at chapter 4 over all of them).
//
// Spec: the Kata-Kata × Hanashishou concept-ladder plan (3 Dec 2026), section B (B.1 to B.3, B.5), Malay only, with Sam's
// decisions of 3 Dec 2026: the name «Sudah & Selalu», open from day one (chapter 4 shown on the hub), rounds test only
// clear-cut frequencies («setiap hari», «tidak pernah», «X kali seminggu»; the frequency words «selalu», «biasanya»,
// «kadang-kadang», «jarang» appear in the explorer as an approximate label only, never as a graded answer), Level 1 only.
//
// Every Malay word comes from a closed list below, each with its ledger row (content/ledger/malay-ledger.csv), placed at
// chapter 4 or earlier. Standard forms first; the spoken «dah» (L-0193) and «tengah» (L-0190) are shown labelled and never
// required. Malay marks time with a word and never changes the verb; the English and Japanese meanings are drafts
// (Japanese ja_review: pending).

import { accepted, ONES, type Reading, type Rng } from './nombor';

export type { Reading, Rng } from './nombor';

/** Japanese in this drill is a draft until a native speaker has read it. */
export const KALA_JA_REVIEW = 'pending';
/** Level 1: chapter 4 words (A1). The stage checker runs at this chapter over every generated string. */
export const KALA_CHAPTER = 4;

export type KalaPart = 'sudah' | 'sedang' | 'akan' | 'pernah' | 'kali' | 'bila';
export const KALA_PARTS: KalaPart[] = ['sudah', 'sedang', 'akan', 'pernah', 'kali', 'bila'];

/** Part titles (Malay). «Kekerapan» has no ledger row, so the frequency part is «Berapa kali?» (L-0116, L-0133). */
export const KALA_PART_MS: Record<KalaPart, string> = {
  sudah: 'Sudah / Belum',
  sedang: 'Sedang / Masih',
  akan: 'Akan',
  pernah: 'Pernah / Baru',
  kali: 'Berapa kali?',
  bila: 'Bila?',
};
export const KALA_PART_ICON: Record<KalaPart, string> = { sudah: '✅', sedang: '▶️', akan: '🔜', pernah: '🌟', kali: '🗓️', bila: '❓' };

// ---------------------------------------------------------------- closed word lists (ledger rows at chapter ≤ 4)

export type SubjectId = 'saya' | 'dia' | 'kami' | 'mereka';
export interface Subject {
  id: SubjectId;
  ms: string;
  ledger: string;
  en: string;
  /** English subject inside a sentence («Yesterday I …», «Yesterday he/she …»). */
  enIn: string;
  ja: string;
  /** He/she takes -s, has, is. */
  third: boolean;
  plural: boolean;
}

export const SUBJECTS: Subject[] = [
  { id: 'saya', ms: 'Saya', ledger: 'L-0036', en: 'I', enIn: 'I', ja: '私は', third: false, plural: false },
  { id: 'dia', ms: 'Dia', ledger: 'L-0042', en: 'He/She', enIn: 'he/she', ja: '彼（彼女）は', third: true, plural: false },
  { id: 'kami', ms: 'Kami', ledger: 'L-0044', en: 'We', enIn: 'we', ja: '私たちは', third: false, plural: true },
  { id: 'mereka', ms: 'Mereka', ledger: 'L-0046', en: 'They', enIn: 'they', ja: '彼らは', third: false, plural: true },
];

/** The listener in a question («Sudah makan?» leaves it out; «Bila awak …?» uses it). */
export const AWAK = { ms: 'awak', ledger: 'L-0038' };

/** Where an activity fits: the parts, and within «Pernah / Baru» experience (exp) or just done (baru). */
export type Slot = 'sudah' | 'sedang' | 'akan' | 'exp' | 'baru' | 'kali' | 'bila';

export interface Activity {
  id: string;
  /** The verb phrase: root verbs only (no affixes at Level 1). */
  ms: string;
  /** Ledger rows of every word in the phrase. */
  ledger: string[];
  icon: string;
  en: { base: string; s: string; past: string; pp: string; ing: string };
  /** Japanese draft: polite present (〜ます), te-form (〜て), plain past (〜た). */
  ja: { masu: string; te: string; ta: string };
  slots: Slot[];
  /** Subjects that make a natural sentence (all when absent). */
  subjects?: SubjectId[];
}

export const ACTIVITIES: Activity[] = [
  {
    id: 'makan', ms: 'makan', ledger: ['L-0197'], icon: '🍽️',
    en: { base: 'eat', s: 'eats', past: 'ate', pp: 'eaten', ing: 'eating' },
    ja: { masu: '食べます', te: '食べて', ta: '食べた' },
    slots: ['sudah', 'sedang', 'baru'],
  },
  {
    id: 'mandi', ms: 'mandi', ledger: ['L-0200'], icon: '🚿',
    en: { base: 'shower', s: 'showers', past: 'showered', pp: 'showered', ing: 'showering' },
    ja: { masu: 'シャワーを浴びます', te: 'シャワーを浴びて', ta: 'シャワーを浴びた' },
    slots: ['sudah', 'sedang', 'baru'],
  },
  {
    id: 'sampai', ms: 'sampai', ledger: ['L-0203'], icon: '📍',
    en: { base: 'arrive', s: 'arrives', past: 'arrived', pp: 'arrived', ing: 'arriving' },
    ja: { masu: '着きます', te: '着いて', ta: '着いた' },
    slots: ['sudah', 'baru', 'akan'],
  },
  {
    id: 'balik', ms: 'balik', ledger: ['L-0202'], icon: '🏠',
    en: { base: 'go home', s: 'goes home', past: 'went home', pp: 'gone home', ing: 'going home' },
    ja: { masu: '帰ります', te: '帰って', ta: '帰った' },
    slots: ['sudah', 'baru', 'akan'],
  },
  {
    id: 'datang', ms: 'datang', ledger: ['L-1006'], icon: '🚶',
    en: { base: 'come', s: 'comes', past: 'came', pp: 'come', ing: 'coming' },
    ja: { masu: '来ます', te: '来て', ta: '来た' },
    slots: ['sudah', 'akan'],
    subjects: ['dia', 'mereka'],
  },
  {
    id: 'masak', ms: 'masak', ledger: ['L-1023'], icon: '🍳',
    en: { base: 'cook', s: 'cooks', past: 'cooked', pp: 'cooked', ing: 'cooking' },
    ja: { masu: '料理します', te: '料理して', ta: '料理した' },
    slots: ['sedang', 'akan', 'kali', 'bila'],
  },
  {
    id: 'badminton', ms: 'main badminton', ledger: ['L-0074', 'L-0968'], icon: '🏸',
    en: { base: 'play badminton', s: 'plays badminton', past: 'played badminton', pp: 'played badminton', ing: 'playing badminton' },
    ja: { masu: 'バドミントンをします', te: 'バドミントンをして', ta: 'バドミントンをした' },
    slots: ['sedang', 'akan', 'exp', 'kali', 'bila'],
  },
  {
    id: 'golf', ms: 'main golf', ledger: ['L-0074', 'L-1025'], icon: '⛳',
    en: { base: 'play golf', s: 'plays golf', past: 'played golf', pp: 'played golf', ing: 'playing golf' },
    ja: { masu: 'ゴルフをします', te: 'ゴルフをして', ta: 'ゴルフをした' },
    slots: ['sedang', 'akan', 'exp', 'kali', 'bila'],
  },
  {
    id: 'belajar', ms: 'belajar bahasa Melayu', ledger: ['L-0069', 'L-1016', 'L-1017'], icon: '📚',
    en: { base: 'study Malay', s: 'studies Malay', past: 'studied Malay', pp: 'studied Malay', ing: 'studying Malay' },
    ja: { masu: 'マレー語を勉強します', te: 'マレー語を勉強して', ta: 'マレー語を勉強した' },
    slots: ['sedang', 'akan', 'exp', 'kali', 'bila'],
  },
  {
    id: 'jalan', ms: 'jalan-jalan', ledger: ['L-1028'], icon: '🚶‍♀️',
    en: { base: 'go out', s: 'goes out', past: 'went out', pp: 'gone out', ing: 'going out' },
    ja: { masu: '出かけます', te: '出かけて', ta: '出かけた' },
    slots: ['sedang', 'akan', 'kali', 'bila'],
  },
  {
    id: 'masakan', ms: 'makan masakan Melayu', ledger: ['L-0197', 'L-0093', 'L-1017'], icon: '🍛',
    en: { base: 'eat Malay food', s: 'eats Malay food', past: 'ate Malay food', pp: 'eaten Malay food', ing: 'eating Malay food' },
    ja: { masu: 'マレー料理を食べます', te: 'マレー料理を食べて', ta: 'マレー料理を食べた' },
    slots: ['sedang', 'akan', 'exp', 'kali'],
  },
  {
    id: 'awal', ms: 'bangun awal', ledger: ['L-0550', 'L-0206'], icon: '🌅',
    en: { base: 'get up early', s: 'gets up early', past: 'got up early', pp: 'got up early', ing: 'getting up early' },
    ja: { masu: '早起きします', te: '早起きして', ta: '早起きした' },
    slots: ['kali'],
  },
];

/** The time words: ledger rows. «minggu depan» is minggu (L-0167) + depan (L-0173); its own row L-1303 has no place (added in error). */
export type When = 'semalam' | 'hari ini' | 'sekarang' | 'esok' | 'lusa' | 'minggu depan';
export const WHEN: Record<When, { ledger: string[]; en: string; ja: string; day: number }> = {
  semalam: { ledger: ['L-0170'], en: 'yesterday', ja: '昨日', day: -1 },
  'hari ini': { ledger: ['L-0169'], en: 'today', ja: '今日', day: 0 },
  sekarang: { ledger: ['L-0161'], en: 'now', ja: '今', day: 0 },
  esok: { ledger: ['L-0025'], en: 'tomorrow', ja: '明日', day: 1 },
  lusa: { ledger: ['L-0172'], en: 'the day after tomorrow', ja: 'あさって', day: 2 },
  'minggu depan': { ledger: ['L-0167', 'L-0173'], en: 'next week', ja: '来週', day: 7 },
};
export const AKAN_WHEN: When[] = ['esok', 'lusa', 'minggu depan'];
export const BILA_WHEN: When[] = ['semalam', 'hari ini', 'sekarang', 'esok'];

/**
 * Every word of the drill with its ledger row (for the tests and the report). All are placed at chapter 4 or earlier,
 * except «seminggu»: its own row L-1275 is placed Ch10, but the shared rules read se- + a time noun at its base's chapter
 * (stage-rules.json, «se- + classifier»: "Time nouns (seminggu) follow their base's chapter (4)"; minggu L-0167), and Sam
 * named «dua kali seminggu» in the decisions of 3 Dec 2026.
 */
export const WORDS: Record<string, string[]> = {
  sudah: ['L-0193'], dah: ['L-0193'], belum: ['L-0194'], sedang: ['L-0189'], tengah: ['L-0190'], masih: ['L-0191'],
  akan: ['L-0192'], pernah: ['L-0196'], 'tidak pernah': ['L-0187'], baru: ['L-0195'], setiap: ['L-0182'], hari: ['L-0166'],
  kali: ['L-0133'], sekali: ['L-0188'], seminggu: ['L-0167'], minggu: ['L-0167'], berapa: ['L-0116'], bila: ['L-1007'],
  selalu: ['L-0183'], biasanya: ['L-0184'], 'kadang-kadang': ['L-0185'], jarang: ['L-0186'], tidak: ['L-0030'], ya: ['L-0029'],
  dua: ['L-0101'], tiga: ['L-0102'], empat: ['L-0103'], lima: ['L-0104'], enam: ['L-0105'],
};

// ---------------------------------------------------------------- sentences

/** A timeline mark: where the action sits against now. */
export type Mark = 'done' | 'notyet' | 'now' | 'still' | 'future' | 'ever' | 'never' | 'just' | 'day';

/** What a question shows, or an option shows: a timeline, a week strip, or Malay text. */
export type KalaShown =
  | { kind: 'line'; mark: Mark; when?: When; act: string }
  | { kind: 'week'; count: number; act: string }
  | { kind: 'ms'; text: string };

/** A form of a part: the aspect word, the time word or the count. */
export type Form =
  | 'sudah' | 'belum' | 'sedang' | 'masih' | 'akan' | 'pernah' | 'belum-pernah' | 'baru'
  | 'kali-0' | 'kali-1' | 'kali-2' | 'kali-3' | 'kali-4' | 'kali-5' | 'kali-6' | 'kali-7'
  | 'semalam' | 'hari-ini' | 'sekarang' | 'esok';

export interface Sentence {
  part: KalaPart;
  form: Form;
  subject: SubjectId;
  act: string;
  when?: When;
  reading: Reading;
  en: string;
  ja: string;
  shown: KalaShown;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const low = (s: string) => s[0].toLowerCase() + s.slice(1);
const be = (s: Subject) => (s.id === 'saya' ? 'am' : s.third ? 'is' : 'are');
const have = (s: Subject) => (s.third ? 'has' : 'have');
const pres = (s: Subject, a: Activity) => (s.third ? a.en.s : a.en.base);
const jaPast = (masu: string) => masu.replace(/ます$/, 'ました');
const jaNeg = (masu: string) => masu.replace(/ます$/, 'ません');
const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });

export const subject = (id: SubjectId): Subject => SUBJECTS.find((s) => s.id === id)!;
export const activity = (id: string): Activity => {
  const a = ACTIVITIES.find((x) => x.id === id);
  if (!a) throw new Error(`no activity ${id}`);
  return a;
};

/** The forms each part teaches, in teaching (and timeline) order. */
export const PART_FORMS: Record<KalaPart, Form[]> = {
  sudah: ['sudah', 'belum'],
  sedang: ['masih', 'sedang'],
  akan: ['akan'],
  pernah: ['belum-pernah', 'pernah', 'baru'],
  kali: ['kali-0', 'kali-1', 'kali-2', 'kali-3', 'kali-4', 'kali-5', 'kali-6', 'kali-7'],
  bila: ['semalam', 'hari-ini', 'sekarang', 'esok'],
};

/** Activities that fit a part (or one form of it). */
export function activitiesFor(part: KalaPart, form?: Form): Activity[] {
  const slot: Slot[] =
    part === 'pernah' ? (form === 'baru' ? ['baru'] : form ? ['exp'] : ['exp', 'baru']) : [part as Slot];
  return ACTIVITIES.filter((a) => a.slots.some((s) => slot.includes(s)));
}

export function subjectsFor(a: Activity): Subject[] {
  return SUBJECTS.filter((s) => !a.subjects || a.subjects.includes(s.id));
}

const COUNT_EN = ['', 'once a week', 'twice a week', 'three times a week', 'four times a week', 'five times a week', 'six times a week'];

/** The week strip ticks for a count (0 = Sunday, Ahad): spread through the week. */
export const WEEK_TICKS: Record<number, number[]> = {
  0: [], 1: [3], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6],
};

export const countOf = (f: Form): number => Number(f.slice(5));

/**
 * The frequency phrase for an exact count per week (Sam, 3 Dec 2026): 7 «setiap hari», 0 «tidak pernah» (before the verb),
 * 1 «sekali seminggu» (also «seminggu sekali», the order of the chapter 4 card note), 2 to 6 «X kali seminggu».
 */
export function countPhrase(n: number): { text: string; also?: string } {
  if (n === 7) return { text: 'setiap hari' };
  if (n === 1) return { text: 'sekali seminggu', also: 'seminggu sekali' };
  if (n >= 2 && n <= 6) return { text: `${ONES[n]} kali seminggu` };
  throw new RangeError(`countPhrase: ${n}`);
}

/** One sentence: subject + aspect or time word + the verb phrase. The verb never changes. */
export function sentence(form: Form, subjectId: SubjectId, actId: string, when?: When): Sentence {
  const s = subject(subjectId);
  const a = activity(actId);
  const S = s.ms;
  const vp = a.ms;
  const base = { subject: subjectId, act: actId } as const;
  switch (form) {
    case 'sudah':
      return { ...base, part: 'sudah', form, reading: reading(`${S} sudah ${vp}.`, [{ text: `${S} dah ${vp}.`, label: 'spoken' }]), en: `${s.en} ${have(s)} already ${a.en.pp}.`, ja: `${s.ja}もう${jaPast(a.ja.masu)}。`, shown: { kind: 'line', mark: 'done', act: actId } };
    case 'belum':
      return { ...base, part: 'sudah', form, reading: reading(`${S} belum ${vp}.`), en: `${s.en} ${have(s)}n't ${a.en.pp} yet.`, ja: `${s.ja}まだ${a.ja.te}いません。`, shown: { kind: 'line', mark: 'notyet', act: actId } };
    case 'sedang':
      return { ...base, part: 'sedang', form, reading: reading(`${S} sedang ${vp}.`, [{ text: `${S} tengah ${vp}.`, label: 'spoken' }]), en: `${s.en} ${be(s)} ${a.en.ing}.`, ja: `${s.ja}${a.ja.te}います。`, shown: { kind: 'line', mark: 'now', act: actId } };
    case 'masih':
      return { ...base, part: 'sedang', form, reading: reading(`${S} masih ${vp}.`), en: `${s.en} ${be(s)} still ${a.en.ing}.`, ja: `${s.ja}まだ${a.ja.te}います。`, shown: { kind: 'line', mark: 'still', act: actId } };
    case 'akan': {
      const w = when ?? 'esok';
      const W = WHEN[w];
      return { ...base, when: w, part: 'akan', form, reading: reading(`${S} akan ${vp} ${w}.`), en: `${s.en} will ${a.en.base} ${W.en}.`, ja: `${s.ja}${W.ja}${a.ja.masu}。`, shown: { kind: 'line', mark: 'future', when: w, act: actId } };
    }
    case 'pernah':
      return { ...base, part: 'pernah', form, reading: reading(`${S} pernah ${vp}.`), en: `${s.en} ${have(s)} ${a.en.pp} before.`, ja: `${s.ja}${a.ja.ta}ことがあります。`, shown: { kind: 'line', mark: 'ever', act: actId } };
    case 'belum-pernah':
      // «belum pernah» (not yet, so far) first; «tidak pernah» (never) is also right for the same picture.
      return { ...base, part: 'pernah', form, reading: reading(`${S} belum pernah ${vp}.`, [{ text: `${S} tidak pernah ${vp}.`, label: 'also' }]), en: `${s.en} ${have(s)} never ${a.en.pp}.`, ja: `${s.ja}${a.ja.ta}ことがありません。`, shown: { kind: 'line', mark: 'never', act: actId } };
    case 'baru':
      return { ...base, part: 'pernah', form, reading: reading(`${S} baru ${vp}.`), en: `${s.en} ${have(s)} just ${a.en.pp}.`, ja: `${s.ja}${a.ja.ta}ばかりです。`, shown: { kind: 'line', mark: 'just', act: actId } };
    case 'semalam':
      return { ...base, when: 'semalam', part: 'bila', form, reading: reading(`Semalam ${low(S)} ${vp}.`, [{ text: `${S} ${vp} semalam.`, label: 'also' }]), en: `Yesterday ${s.enIn} ${a.en.past}.`, ja: `${s.ja}昨日${jaPast(a.ja.masu)}。`, shown: { kind: 'line', mark: 'day', when: 'semalam', act: actId } };
    case 'hari-ini':
      return { ...base, when: 'hari ini', part: 'bila', form, reading: reading(`Hari ini ${low(S)} ${vp}.`, [{ text: `${S} ${vp} hari ini.`, label: 'also' }]), en: `${s.en} ${be(s)} ${a.en.ing} today.`, ja: `${s.ja}今日${a.ja.masu}。`, shown: { kind: 'line', mark: 'day', when: 'hari ini', act: actId } };
    case 'sekarang':
      return { ...base, when: 'sekarang', part: 'bila', form, reading: reading(`Sekarang ${low(S)} sedang ${vp}.`, [{ text: `${S} sedang ${vp} sekarang.`, label: 'also' }]), en: `${s.en} ${be(s)} ${a.en.ing} now.`, ja: `${s.ja}今${a.ja.te}います。`, shown: { kind: 'line', mark: 'now', when: 'sekarang', act: actId } };
    case 'esok':
      return { ...base, when: 'esok', part: 'bila', form, reading: reading(`Esok ${low(S)} akan ${vp}.`, [{ text: `Esok ${low(S)} ${vp}.`, label: 'also' }]), en: `Tomorrow ${s.enIn} will ${a.en.base}.`, ja: `${s.ja}明日${a.ja.masu}。`, shown: { kind: 'line', mark: 'day', when: 'esok', act: actId } };
    default: {
      const n = countOf(form);
      const shown: KalaShown = { kind: 'week', count: n, act: actId };
      if (n === 0) return { ...base, part: 'kali', form, reading: reading(`${S} tidak pernah ${vp}.`), en: `${s.en} never ${pres(s, a)}.`, ja: `${s.ja}まったく${jaNeg(a.ja.masu)}。`, shown };
      const p = countPhrase(n);
      const en = n === 7 ? 'every day' : COUNT_EN[n];
      const ja = n === 7 ? '毎日' : `週に${n}回`;
      return { ...base, part: 'kali', form, reading: reading(`${S} ${vp} ${p.text}.`, p.also ? [{ text: `${S} ${vp} ${p.also}.`, label: 'also' }] : []), en: `${s.en} ${pres(s, a)} ${en}.`, ja: `${s.ja}${ja}${a.ja.masu}。`, shown };
    }
  }
}

/**
 * The frequency word that roughly fits a count per week: an approximate label for the explorer only, never a graded
 * answer. Sam, 4 Dec 2026 (replacing the 3 Dec draft, which put one day a week at «jarang»): 7 and 6 days «selalu», 5 and 4
 * «biasanya», 3 to 1 «kadang-kadang», 0 none («tidak pernah» is exact). «jarang» means about once a month or once in two
 * months, so no count of days in a week ever maps to it. The strip only picks which rung of the ladder lights up; the
 * ladder is not computed from the strip and no "X/7 = Y%" figure is shown.
 */
export const APPROX: Record<number, string | null> = { 0: null, 1: 'kadang-kadang', 2: 'kadang-kadang', 3: 'kadang-kadang', 4: 'biasanya', 5: 'biasanya', 6: 'selalu', 7: 'selalu' };

/** One rung of the percentage ladder (Sam, 4 Dec 2026): all labels approximate, never graded. */
export interface Rung {
  /** The Malay frequency word (a chapter 4 ledger row, L-0183 to L-0187). */
  word: string;
  /** The approximate share of the time, as printed. */
  pct: string;
  /** The Japanese anchor (a draft: ja_review pending). */
  ja: string;
  /** English gloss of the word. */
  en: string;
  /** The adverb in the explorer's English and Japanese approximate sentences. */
  enAdv: string;
  jaAdv: string;
  /** An explanation in English and Japanese only (no Malay sentence). */
  explain?: { en: string; ja: string };
}

/** The ladder, top to bottom. «jarang» is about once a month or rarer, so it sits below anything a week strip can show. */
export const LADDER: Rung[] = [
  { word: 'selalu', pct: '~90–100%', ja: 'いつも', en: 'always', enAdv: 'always', jaAdv: 'いつも' },
  { word: 'biasanya', pct: '~70–80%', ja: 'たいてい・ふだん', en: 'usually', enAdv: 'usually', jaAdv: 'たいてい' },
  { word: 'kadang-kadang', pct: '~30–50%', ja: 'ときどき', en: 'sometimes', enAdv: 'sometimes', jaAdv: 'ときどき' },
  {
    word: 'jarang', pct: '~10% or less', ja: 'めったに〜ない', en: 'rarely', enAdv: 'rarely', jaAdv: 'めったに',
    explain: { en: 'about once a month or less', ja: '月に1回以下' },
  },
  { word: 'tidak pernah', pct: '0%', ja: '全然〜ない', en: 'never', enAdv: 'never', jaAdv: '全然' },
];

/** The ladder rung a count of days lights up: the approximate word, or «tidak pernah» for none (exact, not approximate). */
export const rungOf = (n: number): string | null => APPROX[n] ?? (n === 0 ? 'tidak pernah' : null);

/** The approximate sentence for the explorer: the frequency word goes before the verb («Saya kadang-kadang main golf.»). */
export function approxSentence(n: number, subjectId: SubjectId, actId: string): { word: string; text: string; en: string; ja: string } | null {
  const word = APPROX[n];
  if (!word) return null;
  const rung = LADDER.find((r) => r.word === word)!;
  const s = subject(subjectId);
  const a = activity(actId);
  return {
    word,
    text: `${s.ms} ${word} ${a.ms}.`,
    en: `${s.en} ${rung.enAdv} ${pres(s, a)}.`,
    ja: `${s.ja}${rung.jaAdv}${a.ja.masu}。`,
  };
}

// ---------------------------------------------------------------- reply exchanges

/** A short exchange: a question in Malay, a picture, and the right short answer among three or four. */
export interface Exchange {
  part: KalaPart;
  act: string;
  question: { ms: string; en: string; ja: string };
  cue: KalaShown;
  answer: Reading;
  answerMeaning: { en: string; ja: string };
  options: string[];
  /** An i18n key for a note under the answer (belum against tidak). */
  note?: string;
}

const REPLY_TRAP = 'Tidak.';

/** «Sudah makan?» → «Sudah.» / «Belum.» (✗ «Tidak.»: belum is "not yet"; chapter 13 teaches belum against tidak). */
export function sudahExchange(actId: string, done: boolean): Exchange {
  const a = activity(actId);
  return {
    part: 'sudah',
    act: actId,
    question: { ms: `Sudah ${a.ms}?`, en: `Have you ${a.en.pp} yet?`, ja: `もう${jaPast(a.ja.masu)}か。` },
    cue: { kind: 'line', mark: done ? 'done' : 'notyet', act: actId },
    answer: done ? reading('Sudah.', [{ text: 'Dah.', label: 'spoken' }]) : reading('Belum.'),
    answerMeaning: done ? { en: `Yes (I've already ${a.en.pp}).`, ja: `はい（もう${jaPast(a.ja.masu)}）。` } : { en: 'Not yet.', ja: 'まだです。' },
    options: ['Sudah.', 'Belum.', REPLY_TRAP],
    note: done ? undefined : 'kala.note.belum',
  };
}

/** «Bila awak akan balik?» → «Esok.» / «Lusa.» / «Minggu depan.» / «Hari ini.» (all things one can say about a plan; a past word never answers «akan»). */
export function akanExchange(actId: string, when: When): Exchange {
  const a = activity(actId);
  return {
    part: 'akan',
    act: actId,
    question: { ms: `Bila ${AWAK.ms} akan ${a.ms}?`, en: `When will you ${a.en.base}?`, ja: `いつ${a.ja.masu}か。` },
    cue: { kind: 'line', mark: 'future', when, act: actId },
    answer: reading(`${cap(when)}.`),
    answerMeaning: { en: `${cap(WHEN[when].en)}.`, ja: `${WHEN[when].ja}です。` },
    options: [...AKAN_WHEN.map((w) => `${cap(w)}.`), 'Hari ini.'],
  };
}

/** «Berapa kali seminggu awak main golf?» → the count on the week strip. */
export function kaliExchange(actId: string, n: number): Exchange {
  const a = activity(actId);
  const say = (k: number) => (k === 0 ? 'Tidak pernah.' : `${cap(countPhrase(k).text)}.`);
  const others = [7, 0, 1, 2, 3, 4, 5, 6].filter((k) => k !== n);
  const near = [n - 1, n + 1].filter((k) => others.includes(k));
  const picks = [...new Set([...near, ...(n === 7 || n === 0 ? [] : [7]), ...others])].slice(0, 3);
  const also = n === 1 ? [{ text: `${cap(countPhrase(1).also!)}.`, label: 'also' as const }] : [];
  return {
    part: 'kali',
    act: actId,
    question: { ms: `Berapa kali seminggu ${AWAK.ms} ${a.ms}?`, en: `How many times a week do you ${a.en.base}?`, ja: `週に何回${a.ja.masu}か。` },
    cue: { kind: 'week', count: n, act: actId },
    answer: reading(say(n), also),
    answerMeaning: n === 0 ? { en: 'Never.', ja: 'まったくしません。' } : n === 7 ? { en: 'Every day.', ja: '毎日です。' } : { en: `${cap(COUNT_EN[n])}.`, ja: `週に${n}回です。` },
    options: [say(n), ...picks.map(say)],
  };
}

/** «Bila awak main golf?» → «Semalam.» / «Hari ini.» / «Esok.» / «Lusa.» from the marked day. */
export function bilaExchange(actId: string, when: When): Exchange {
  const a = activity(actId);
  const days: When[] = ['semalam', 'hari ini', 'esok', 'lusa'];
  return {
    part: 'bila',
    act: actId,
    question: { ms: `Bila ${AWAK.ms} ${a.ms}?`, en: `When do you ${a.en.base}?`, ja: `いつ${a.ja.masu}か。` },
    cue: { kind: 'line', mark: 'day', when, act: actId },
    answer: reading(`${cap(when)}.`),
    answerMeaning: { en: `${cap(WHEN[when].en)}.`, ja: `${WHEN[when].ja}です。` },
    options: days.map((w) => `${cap(w)}.`),
  };
}

export const REPLY_PARTS: KalaPart[] = ['sudah', 'akan', 'kali', 'bila'];
const REPLY_ACTS: Record<string, string[]> = {
  sudah: ['makan', 'mandi', 'sampai', 'balik'],
  akan: ['balik', 'sampai', 'masak', 'badminton', 'golf', 'belajar', 'jalan'],
  kali: ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  bila: ['masak', 'badminton', 'golf', 'belajar', 'jalan'],
};

/** Every exchange the drill can ask (for the tests and the review file). */
export function allExchanges(): Exchange[] {
  const out: Exchange[] = [];
  for (const id of REPLY_ACTS.sudah) for (const done of [true, false]) out.push(sudahExchange(id, done));
  for (const id of REPLY_ACTS.akan) for (const w of AKAN_WHEN) out.push(akanExchange(id, w));
  for (const id of REPLY_ACTS.kali) for (let n = 0; n <= 7; n++) out.push(kaliExchange(id, n));
  for (const id of REPLY_ACTS.bila) for (const w of ['semalam', 'hari ini', 'esok', 'lusa'] as When[]) out.push(bilaExchange(id, w));
  return out;
}

// ---------------------------------------------------------------- every sentence

/** Every sentence a part can make (subjects × activities × forms × time words). */
export function partSentences(part: KalaPart): Sentence[] {
  const out: Sentence[] = [];
  for (const form of PART_FORMS[part])
    for (const a of activitiesFor(part, part === 'pernah' ? form : undefined))
      for (const s of subjectsFor(a)) {
        if (form === 'akan') for (const w of AKAN_WHEN) out.push(sentence(form, s.id, a.id, w));
        else out.push(sentence(form, s.id, a.id));
      }
  return out;
}

export function allSentences(): Sentence[] {
  return KALA_PARTS.flatMap(partSentences);
}

// ---------------------------------------------------------------- questions

export interface KalaQuestion {
  part: KalaPart;
  /** read: see the picture, pick the Malay. pick: read the Malay, pick the picture. build: build it from tiles. reply: answer the question. */
  dir: 'read' | 'pick' | 'build' | 'reply';
  shown: KalaShown;
  /** reply: the picture that says what happened. */
  cue?: KalaShown;
  options: KalaShown[];
  answer: number;
  reading: Reading;
  meaning: { en: string; ja: string };
  /** reply: the question's meaning. */
  questionMeaning?: { en: string; ja: string };
  /** build: the tiles, shuffled (the sentence's words plus two decoys); the words in order are `tilesAnswer`. */
  blocks?: string[];
  tilesAnswer?: string[];
  note?: string;
  act: string;
}

export function shuffled<T>(rng: Rng, arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

const key = (s: KalaShown) => JSON.stringify(s);
function choose(rng: Rng, right: KalaShown, wrong: KalaShown[], max = 3): { options: KalaShown[]; answer: number } {
  const seen = new Set([key(right)]);
  const picked: KalaShown[] = [];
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

/** Every form, in the order rivals are tried after the part's own. */
const ALL_FORMS: Form[] = ['sudah', 'belum', 'sedang', 'masih', 'akan', 'pernah', 'belum-pernah', 'baru', 'semalam', 'hari-ini', 'sekarang', 'esok'];

/**
 * Pairs never offered against each other: both sentences could describe the same picture («Saya baru makan» is also
 * «sudah»; «Sekarang saya sedang …» is «sedang»; «Esok saya akan …» is «akan … esok»; «masih» is also going on now;
 * «Semalam saya main golf» also means «pernah»).
 */
const CONFUSABLE = new Set(
  ['sudah|baru', 'sedang|sekarang', 'akan|esok', 'hari-ini|sekarang', 'masih|sedang', 'hari-ini|sedang', 'hari-ini|masih', 'masih|sekarang', 'pernah|semalam'].map((p) => p.split('|').sort().join('|')),
);
const confusable = (a: Form, b: Form) => CONFUSABLE.has([a, b].sort().join('|'));

/** The rival forms tried first for a form (the part's own contrast), before every other form. */
function rivals(part: KalaPart, form: Form): Form[] {
  if (part === 'kali') {
    const n = countOf(form);
    const all = [7, 0, 1, 2, 3, 4, 5, 6].filter((k) => k !== n);
    const near = [n - 1, n + 1].filter((k) => all.includes(k));
    return [...new Set([...near, ...all])].map((k) => `kali-${k}` as Form);
  }
  return [...PART_FORMS[part], ...ALL_FORMS];
}

let listedKeys: Set<string> | null = null;
const sentenceKey = (form: Form, subjectId: string, act: string, when?: When) => `${form}|${subjectId}|${act}|${form === 'akan' ? when : ''}`;
/** True when the sentence is one the drill lists (partSentences), so the guard has checked it. */
export function listed(form: Form, subjectId: SubjectId, act: string, when?: When): boolean {
  listedKeys ??= new Set(allSentences().map((s) => sentenceKey(s.form, s.subject, s.act, s.when)));
  return listedKeys.has(sentenceKey(form, subjectId, act, when));
}

/** Wrong sentences for a question: well-formed, listed, and wrong for the picture. */
function wrongFor(s: Sentence, rng: Rng): Sentence[] {
  const out: Sentence[] = [];
  const add = (f: Form, when?: When) => {
    if (f !== 'akan' && f === s.form) return;
    if (f === 'akan' && s.form === 'akan' && when === s.when) return;
    if (confusable(f, s.form)) return;
    // Two wrong options that mean the same picture would give the answer away (both must be wrong).
    if (out.some((o) => o.form !== f && confusable(o.form, f))) return;
    if (!listed(f, s.subject, s.act, when)) return;
    out.push(sentence(f, s.subject, s.act, when));
  };
  if (s.form === 'akan') for (const w of shuffled(rng, AKAN_WHEN)) add('akan', w);
  for (const f of rivals(s.part, s.form)) add(f, f === 'akan' ? pick(rng, AKAN_WHEN) : undefined);
  return out;
}

/** Decoy tiles for a word in a build question. */
const DECOYS: Record<string, string[]> = {
  sudah: ['belum'], belum: ['sudah'], sedang: ['akan'], masih: ['belum'], akan: ['sudah'], pernah: ['baru'], baru: ['akan'],
  setiap: ['kali'], kali: ['setiap'], semalam: ['esok'], esok: ['semalam'], lusa: ['semalam'], sekali: ['setiap'], seminggu: ['hari'],
};

/** Decoys used when a sentence's own words give fewer than two. */
const FILLER_DECOYS = ['sudah', 'belum', 'sedang', 'akan'];
/** Every decoy tile the drill can show (for the guard). */
export const DECOY_WORDS = [...new Set([...Object.values(DECOYS).flat(), ...FILLER_DECOYS])];

const words = (text: string) => text.replace(/[.?!,]/g, '').split(' ');
const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' ');

function buildQ(s: Sentence, rng: Rng): KalaQuestion {
  const w = words(s.reading.text);
  const decoys = new Set<string>();
  for (const x of w) for (const d of DECOYS[x.toLowerCase()] ?? []) if (!w.map((y) => y.toLowerCase()).includes(d)) decoys.add(d);
  for (const d of shuffled(rng, FILLER_DECOYS)) if (decoys.size < 2 && !w.map((y) => y.toLowerCase()).includes(d)) decoys.add(d);
  return {
    part: s.part, dir: 'build', shown: s.shown, options: [], answer: -1, reading: s.reading, meaning: { en: s.en, ja: s.ja },
    blocks: shuffled(rng, [...w, ...[...decoys].slice(0, 2)]), tilesAnswer: w, act: s.act,
  };
}

/** Does a built answer match? Any accepted form counts (case and full stop ignored). */
export function buildMatches(q: KalaQuestion, built: string[]): boolean {
  const b = normal(built.join(' '));
  return accepted(q.reading).some((r) => normal(r) === b);
}

function readQ(s: Sentence, rng: Rng, wrong: Sentence[]): KalaQuestion {
  const bad = new Set(accepted(s.reading).map(normal));
  const { options, answer } = choose(rng, { kind: 'ms', text: s.reading.text }, wrong.filter((w) => !bad.has(normal(w.reading.text))).map((w) => ({ kind: 'ms', text: w.reading.text })));
  return { part: s.part, dir: 'read', shown: s.shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, act: s.act };
}

function pickQ(s: Sentence, rng: Rng, wrong: Sentence[]): KalaQuestion {
  const { options, answer } = choose(rng, s.shown, wrong.map((w) => w.shown));
  return { part: s.part, dir: 'pick', shown: { kind: 'ms', text: s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, act: s.act };
}

function replyQ(e: Exchange, rng: Rng): KalaQuestion {
  const opts = shuffled(rng, e.options.map((text) => ({ kind: 'ms', text }) as KalaShown));
  return {
    part: e.part, dir: 'reply', shown: { kind: 'ms', text: e.question.ms }, cue: e.cue, options: opts,
    answer: opts.findIndex((o) => o.kind === 'ms' && o.text === e.answer.text), reading: e.answer, meaning: e.answerMeaning,
    questionMeaning: { en: e.question.en, ja: e.question.ja }, note: e.note, act: e.act,
  };
}

/** A random sentence of a part (a random form, activity, subject and time word). */
export function randomSentence(part: KalaPart, rng: Rng, form?: Form): Sentence {
  const f = form ?? pick(rng, PART_FORMS[part]);
  const a = pick(rng, activitiesFor(part, part === 'pernah' ? f : undefined));
  const s = pick(rng, subjectsFor(a));
  return sentence(f, s.id, a.id, f === 'akan' ? pick(rng, AKAN_WHEN) : undefined);
}

/** One question of a part, in a given direction. */
export function question(part: KalaPart, dir: KalaQuestion['dir'], rng: Rng = Math.random): KalaQuestion {
  if (dir === 'reply') {
    if (!REPLY_PARTS.includes(part)) dir = 'pick';
    else {
      const id = pick(rng, REPLY_ACTS[part]);
      switch (part) {
        case 'sudah': return replyQ(sudahExchange(id, rng() < 0.5), rng);
        case 'akan': return replyQ(akanExchange(id, pick(rng, AKAN_WHEN)), rng);
        case 'kali': return replyQ(kaliExchange(id, pick(rng, [0, 1, 2, 3, 4, 5, 6, 7])), rng);
        default: return replyQ(bilaExchange(id, pick(rng, ['semalam', 'hari ini', 'esok', 'lusa'] as When[])), rng);
      }
    }
  }
  return sentenceQuestion(randomSentence(part, rng), dir, rng);
}

/** A read, pick or build question about one sentence. */
export function sentenceQuestion(s: Sentence, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random): KalaQuestion {
  if (dir === 'build') return buildQ(s, rng);
  const wrong = wrongFor(s, rng);
  return dir === 'pick' ? pickQ(s, rng, wrong) : readQ(s, rng, wrong);
}

/** One round of a part: 8 questions, mostly "read", some "pick", one "build" and (where the part has one) one "reply". */
export function round(part: KalaPart, rng: Rng = Math.random, size = 8): KalaQuestion[] {
  const dirs: KalaQuestion['dir'][] = ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'];
  const out: KalaQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 8; i++) {
    const q = question(part, dirs[out.length % dirs.length], rng);
    const k = `${q.dir === 'reply' ? 'r' : ''}${q.reading.text}|${q.questionMeaning?.en ?? ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

/** Every Malay string a question can show or speak. */
export function questionStrings(q: KalaQuestion): string[] {
  const out = [...accepted(q.reading)];
  if (q.shown.kind === 'ms') out.push(q.shown.text);
  for (const o of q.options) if (o.kind === 'ms') out.push(o.text);
  if (q.blocks) out.push(q.blocks.join(' '));
  return out;
}

/** The mistake-log item ID of a question: one per part and right answer. */
export function kalaItem(q: KalaQuestion): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `kala:ms:${q.part}:${ask}${q.reading.text}`;
}

// ---------------------------------------------------------------- Hanashishou (B.5): Malay episode links only

/**
 * Episodes that practise a part, checked in Hanashishou at the pinned commit 0c6cef2 (content/concepts/hanashishou-index.json):
 * office/standup_update (ch15) and social/azula_interview (ch14) close on framework present_past_future ("what is done,
 * what is going on, what is next"; "what you do now, what you did before, what you want next"); social/jinx_late_parts
 * (ch17) on present_past_future too (what happened, the new date). No Hanashishou episode teaches frequency, so «Berapa
 * kali?» has none. Focus is English only, so no Focus links. Hanashishou's #/play accepts target=ms (it asks before
 * switching) and from / concept / back (a «← Kata-Kata» chip), SPEC 8.2.
 */
export const HS_EPISODES: Record<KalaPart, Array<{ pack: string; episode: string; chapter: number }>> = {
  sudah: [{ pack: 'office', episode: 'standup_update', chapter: 15 }, { pack: 'social', episode: 'jinx_late_parts', chapter: 17 }],
  sedang: [{ pack: 'office', episode: 'standup_update', chapter: 15 }, { pack: 'social', episode: 'azula_interview', chapter: 14 }],
  akan: [{ pack: 'office', episode: 'standup_update', chapter: 15 }, { pack: 'social', episode: 'jinx_late_parts', chapter: 17 }],
  pernah: [{ pack: 'social', episode: 'azula_interview', chapter: 14 }],
  kali: [],
  bila: [{ pack: 'office', episode: 'standup_update', chapter: 15 }, { pack: 'social', episode: 'azula_interview', chapter: 14 }],
};

/** The concept whose ladder lists the part's route in content/concepts/concepts.json (the unit test checks it). */
export const HS_CONCEPT: Record<KalaPart, string> = {
  sudah: 'tense-aspect',
  sedang: 'tense-aspect',
  akan: 'tense-aspect',
  pernah: 'tense-aspect',
  kali: 'frequency',
  bila: 'time-dates',
};

/** Hanashishou episode link: target=ms, and from / concept / back for the «← Kata-Kata» chip. Pure. */
export const hsEpisodeUrl = (base: string, pack: string, episode: string, part: KalaPart): string =>
  hsPlayUrl(base, pack, episode, HS_CONCEPT[part], `#/kala/ms/${part}`);

/** Any Kata-Kata drill's link to a Malay Hanashishou episode: target=ms, and from / concept / back for the chip. Pure. */
export const hsPlayUrl = (base: string, pack: string, episode: string, concept: string, back: string): string => {
  const q = new URLSearchParams({ target: 'ms', from: 'katakata', concept, back });
  return `${base}#/play/${encodeURIComponent(pack)}/${encodeURIComponent(episode)}?${q.toString()}`;
};
