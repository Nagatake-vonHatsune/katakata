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

export type SubjectId = 'saya' | 'dia' | 'kami' | 'mereka' | ThingId;
/** Level 2 (chapter 9): the thing a «di-» sentence is about comes first, as its subject («Kek sudah dibeli.»). */
export type ThingId = 'kek' | 'surat' | 'pinggan' | 'nasi' | 'kedai' | 'emel' | 'borang' | 'fail' | 'teh' | 'pintu' | 'pasar';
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

/** Where an activity fits: the parts, and within «Pernah / Baru» experience (exp) or just done (baru); Level 2 adds «Setiap pagi … pukul …» (harian). */
export type Slot = 'sudah' | 'sedang' | 'akan' | 'exp' | 'baru' | 'kali' | 'bila' | 'harian';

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
  /** Level 2: the chapter that teaches the verb (9 «di-», 10 ber-, 11 meN-), or 7 for a line whose only later word is «ke» (S2b); Level 1 activities have none (chapter 4). */
  ch?: KalaChapter;
  /** Level 2: the only forms the activity takes within its slots (all when absent). */
  forms?: Form[];
  /** Level 2: an English or Japanese line for a form where the generic one would be wrong («Saya sudah berkahwin» = I am married). */
  over?: Partial<Record<Form, { en: (s: Subject, when?: string) => string; ja: (s: Subject, when?: string) => string }>>;
  /** Level 2: verbs that share a reply («Awak sedang menulis apa?»): menulis, membaca. */
  group?: 'menulis' | 'membaca';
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
    slots: ['sudah', 'sedang', 'akan', 'kali', 'bila'],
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
/** Level 2 adds «pagi tadi» (this morning, earlier today; «tadi» L-0379, chapter 9). */
export type When2 = When | 'pagi tadi';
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
 * Every word of the drill with its ledger row (for the tests and the report). All are placed at chapter 4 or earlier.
 * «seminggu» is the whole word L-1275, placed from Ch4 (Sam, 10 Dec 2026, Journal 341; until then its row said Ch10 and the drill leaned on
 * se- + «minggu»). The shared rules teach no se- + time-noun pattern (stage-rules.json, affix_senses), so the row is what makes it legal.
 */
export const WORDS: Record<string, string[]> = {
  sudah: ['L-0193'], dah: ['L-0193'], belum: ['L-0194'], sedang: ['L-0189'], tengah: ['L-0190'], masih: ['L-0191'],
  akan: ['L-0192'], pernah: ['L-0196'], 'tidak pernah': ['L-0187'], baru: ['L-0195'], setiap: ['L-0182'], hari: ['L-0166'],
  kali: ['L-0133'], sekali: ['L-0188'], seminggu: ['L-1275'], minggu: ['L-0167'], berapa: ['L-0116'], bila: ['L-1007'],
  selalu: ['L-0183'], biasanya: ['L-0184'], 'kadang-kadang': ['L-0185'], jarang: ['L-0186'], tidak: ['L-0030'], ya: ['L-0029'],
  dua: ['L-0101'], tiga: ['L-0102'], empat: ['L-0103'], lima: ['L-0104'], enam: ['L-0105'],
};

// ---------------------------------------------------------------- sentences

/** A timeline mark: where the action sits against now. */
/** 'dayno' (English side, «I didn't … yesterday»): a day with the action crossed out. */
export type Mark = 'done' | 'notyet' | 'now' | 'still' | 'future' | 'ever' | 'never' | 'just' | 'day' | 'dayno';

/** What a question shows, or an option shows: a timeline, a week strip, or Malay text. */
export type KalaShown =
  | { kind: 'line'; mark: Mark; when?: When2; act: string }
  | { kind: 'week'; count: number; act: string }
  | { kind: 'daily'; dp: DayPart; hour: number; act: string }
  | { kind: 'ms'; text: string };

/** Level 2, «Setiap pagi saya … pukul tujuh.» (Guru ms-c10-g03, frame ms-c10-f01): a part of the day and an hour. */
export type DayPart = 'pagi' | 'petang' | 'malam';
export interface Daily { dp: DayPart; hour: number }

/** A form of a part: the aspect word, the time word or the count. */
export type Form =
  | 'sudah' | 'belum' | 'sedang' | 'masih' | 'akan' | 'pernah' | 'belum-pernah' | 'baru'
  | 'kali-0' | 'kali-1' | 'kali-2' | 'kali-3' | 'kali-4' | 'kali-5' | 'kali-6' | 'kali-7'
  | 'semalam' | 'hari-ini' | 'sekarang' | 'esok'
  // Level 2: «Pagi tadi saya …» (chapter 9) and «Setiap pagi saya … pukul …» (chapter 10).
  | 'tadi' | 'harian';

export interface Sentence {
  part: KalaPart;
  form: Form;
  subject: SubjectId;
  act: string;
  when?: When2;
  /** Level 2, «harian»: the part of the day and the hour. */
  at?: Daily;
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

export const subject = (id: SubjectId): Subject => SUBJECTS.find((s) => s.id === id) ?? THINGS.find((s) => s.id === id)!;
export const activity = (id: string): Activity => {
  const a = ACTIVITIES.find((x) => x.id === id) ?? ACTIVITIES2.find((x) => x.id === id);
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

/** Activities that fit a part (or one form of it); with a Level 2 level, the Level 2 activities taught by then. */
export function activitiesFor(part: KalaPart, form?: Form, level?: KalaLevel2): Activity[] {
  if (level) {
    const slot: Slot[] =
      part === 'pernah' ? (form === 'baru' ? ['baru'] : form ? ['exp'] : ['exp', 'baru'])
        : part === 'kali' ? (form === 'harian' ? ['harian'] : form ? ['kali'] : ['kali', 'harian'])
          : [part as Slot];
    return acts2(level, part).filter((a) => a.slots.some((s) => slot.includes(s)) && (!form || !a.forms || a.forms.includes(form)));
  }
  const slot: Slot[] =
    part === 'pernah' ? (form === 'baru' ? ['baru'] : form ? ['exp'] : ['exp', 'baru']) : [part as Slot];
  return ACTIVITIES.filter((a) => a.slots.some((s) => slot.includes(s)));
}

export function subjectsFor(a: Activity): Subject[] {
  // A Level 2 «di-» activity names its thing; every other activity takes the people.
  if (a.subjects?.some((id) => THINGS.some((x) => x.id === id))) return THINGS.filter((s) => a.subjects!.includes(s.id));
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
export function sentence(form: Form, subjectId: SubjectId, actId: string, when?: When2, at?: Daily): Sentence {
  const out = sentence1(form, subjectId, actId, when, at);
  // Level 2: a line whose generic English or Japanese would mislead («Saya sudah berkahwin» is "I am married").
  const o = activity(actId).over?.[form];
  if (o) {
    const s = subject(subjectId);
    const w = out.when && out.when !== 'pagi tadi' ? WHEN[out.when as When] : undefined;
    return { ...out, en: o.en(s, w?.en), ja: o.ja(s, w?.ja) };
  }
  return out;
}

function sentence1(form: Form, subjectId: SubjectId, actId: string, when?: When2, at?: Daily): Sentence {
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
      const w = (when ?? 'esok') as When;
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
    case 'tadi':
      // Level 2 (chapter 9, Guru ms-c09-g05): «pagi tadi» is earlier today, this morning; like «semalam», at the front or the end.
      return { ...base, when: 'pagi tadi', part: 'bila', form, reading: reading(`Pagi tadi ${low(S)} ${vp}.`, [{ text: `${S} ${vp} pagi tadi.`, label: 'also' }]), en: `${s.en} ${a.en.past} this morning.`, ja: `${s.ja}今朝${jaPast(a.ja.masu)}。`, shown: { kind: 'line', mark: 'day', when: 'pagi tadi', act: actId } };
    case 'harian': {
      // Level 2 (chapter 10, Guru ms-c10-g03, frame ms-c10-f01): «Setiap pagi saya bersarapan pukul tujuh.»
      const d = at ?? DAILY[actId][0];
      const D = DAY_PART[d.dp];
      return { ...base, at: d, part: 'kali', form, reading: reading(`Setiap ${d.dp} ${low(S)} ${vp} pukul ${hourMs(d.hour)}.`), en: `Every ${D.en} ${s.enIn} ${pres(s, a)} at ${d.hour}.`, ja: `${s.ja}毎${D.ja}${d.hour}時に${a.ja.masu}。`, shown: { kind: 'daily', dp: d.dp, hour: d.hour, act: actId } };
    }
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

/**
 * «kerap» (L-1498, often; the formal partner of «selalu»; core Kelas Ch4 since 10 Dec 2026, Sam, Journal 343 to 345) joins the rough
 * frequency words: it is shown beside the ladder and never graded. It has no rung and no percentage (Sam's scale of 4 Dec is
 * unchanged: «kerap» sits between «biasanya» and «kadang-kadang» in meaning, which is a call for Sam), so no count of days maps to it
 * (`APPROX`, `rungOf` and `LADDER` never name it), and no round asks for it or offers it. Only the lines of the S2b proposals
 * (docs/review/s2b-ledger-proposals.csv) exist: one at chapter 4 and two at chapter 10.
 */
export const KERAP = { word: 'kerap', ledger: ['L-1498'], en: 'often', ja: 'よく' } as const;
export interface KerapLine { subject: SubjectId; act: string; ch: 4 | 10 }
export const KERAP_LINES: KerapLine[] = [
  { subject: 'saya', act: 'golf', ch: 4 },
  { subject: 'saya', act: 'bersenam', ch: 10 },
  { subject: 'dia', act: 'berenang', ch: 10 },
];
export interface KerapSentence { word: 'kerap'; text: string; en: string; ja: string; ch: 4 | 10; subject: SubjectId; act: string }
const kerapOf = (l: KerapLine): KerapSentence => {
  const s = subject(l.subject);
  const a = activity(l.act);
  return { word: 'kerap', text: `${s.ms} kerap ${a.ms}.`, en: `${s.en} often ${pres(s, a)}.`, ja: `${s.ja}よく${a.ja.masu}。`, ch: l.ch, subject: l.subject, act: l.act };
};
/** The «kerap» lines a level shows: Level 1 (no level) the chapter 4 line, a Level 2 level the lines up to that chapter. */
export const kerapLines = (level?: KalaLevel2): KerapSentence[] => KERAP_LINES.filter((l) => l.ch <= (level ?? 4)).map(kerapOf);
/** The «kerap» line for the explorer's chosen person and activity, if it is one of the curated lines open at the level. */
export const kerapSentence = (subjectId: SubjectId, actId: string, level?: KalaLevel2): KerapSentence | null =>
  kerapLines(level).find((k) => k.subject === subjectId && k.act === actId) ?? null;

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
  /** Level 2: the chapter the exchange belongs to (9, 10 or 11). */
  ch?: number;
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
  sudah: ['makan', 'mandi', 'sampai', 'balik', 'masak'],
  akan: ['balik', 'sampai', 'masak', 'badminton', 'golf', 'belajar', 'jalan'],
  kali: ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  bila: ['masak', 'badminton', 'golf', 'belajar', 'jalan'],
};

/** Every exchange the drill can ask (for the tests and the review file); with a Level 2 level, that level's exchanges. */
export function allExchanges(level?: KalaLevel2): Exchange[] {
  if (level) return allExchanges2(level);
  const out: Exchange[] = [];
  for (const id of REPLY_ACTS.sudah) for (const done of [true, false]) out.push(sudahExchange(id, done));
  for (const id of REPLY_ACTS.akan) for (const w of AKAN_WHEN) out.push(akanExchange(id, w));
  for (const id of REPLY_ACTS.kali) for (let n = 0; n <= 7; n++) out.push(kaliExchange(id, n));
  for (const id of REPLY_ACTS.bila) for (const w of ['semalam', 'hari ini', 'esok', 'lusa'] as When[]) out.push(bilaExchange(id, w));
  return out;
}

// ---------------------------------------------------------------- every sentence

/** Every sentence a part can make (subjects × activities × forms × time words); with a Level 2 level, that level's. */
export function partSentences(part: KalaPart, level?: KalaLevel2): Sentence[] {
  if (level) return partSentences2(part, level);
  const out: Sentence[] = [];
  for (const form of PART_FORMS[part])
    for (const a of activitiesFor(part, part === 'pernah' ? form : undefined))
      for (const s of subjectsFor(a)) {
        if (form === 'akan') for (const w of AKAN_WHEN) out.push(sentence(form, s.id, a.id, w));
        else out.push(sentence(form, s.id, a.id));
      }
  return out;
}

export function allSentences(level?: KalaLevel2): Sentence[] {
  return KALA_PARTS.flatMap((p) => partSentences(p, level));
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
  /** Level 2: the level the question was made at, and the chapter its answer belongs to («Bab 9», «Bab 10», «Bab 11»). */
  level?: KalaLevel2;
  ch?: number;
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
  [
    'sudah|baru', 'sedang|sekarang', 'akan|esok', 'hari-ini|sekarang', 'masih|sedang', 'hari-ini|sedang', 'hari-ini|masih', 'masih|sekarang', 'pernah|semalam',
    // Level 2: «Pagi tadi saya bersenam» is also «Saya sudah bersenam», «Saya baru bersenam», «Saya pernah …» and «hari ini».
    'sudah|tadi', 'baru|tadi', 'pernah|tadi', 'hari-ini|tadi',
  ].map((p) => p.split('|').sort().join('|')),
);
const confusable = (a: Form, b: Form) => CONFUSABLE.has([a, b].sort().join('|'));

/** The rival forms tried first for a form (the part's own contrast), before every other form. */
function rivals(part: KalaPart, form: Form, level?: KalaLevel2): Form[] {
  if (level && part !== 'kali') return [...PART_FORMS2[part], ...ALL_FORMS2];
  if (part === 'kali') {
    const n = countOf(form);
    const all = [7, 0, 1, 2, 3, 4, 5, 6].filter((k) => k !== n);
    const near = [n - 1, n + 1].filter((k) => all.includes(k));
    return [...new Set([...near, ...all])].map((k) => `kali-${k}` as Form);
  }
  return [...PART_FORMS[part], ...ALL_FORMS];
}

let listedKeys: Set<string> | null = null;
const listedKeys2 = new Map<KalaLevel2, Set<string>>();
const sentenceKey = (form: Form, subjectId: string, act: string, when?: When2, at?: Daily) =>
  form === 'harian' ? `${form}|${subjectId}|${act}|${at?.dp}-${at?.hour}` : `${form}|${subjectId}|${act}|${form === 'akan' ? when : ''}`;
/** True when the sentence is one the drill lists (partSentences), so the guard has checked it; with a level, at that Level 2 level. */
export function listed(form: Form, subjectId: SubjectId, act: string, when?: When2, level?: KalaLevel2, at?: Daily): boolean {
  if (level) {
    if (!listedKeys2.has(level)) listedKeys2.set(level, new Set(allSentences(level).map((s) => sentenceKey(s.form, s.subject, s.act, s.when, s.at))));
    return listedKeys2.get(level)!.has(sentenceKey(form, subjectId, act, when, at));
  }
  listedKeys ??= new Set(allSentences().map((s) => sentenceKey(s.form, s.subject, s.act, s.when)));
  return listedKeys.has(sentenceKey(form, subjectId, act, when));
}

/** Wrong sentences for a question: well-formed, listed, and wrong for the picture. */
function wrongFor(s: Sentence, rng: Rng, level?: KalaLevel2): Sentence[] {
  const out: Sentence[] = [];
  const add = (f: Form, when?: When) => {
    if (f !== 'akan' && f === s.form) return;
    if (f === 'akan' && s.form === 'akan' && when === s.when) return;
    if (confusable(f, s.form)) return;
    // Two wrong options that mean the same picture would give the answer away (both must be wrong).
    if (out.some((o) => o.form !== f && confusable(o.form, f))) return;
    if (!listed(f, s.subject, s.act, when, level)) return;
    out.push(sentence(f, s.subject, s.act, when));
  };
  if (level && s.form === 'harian') {
    // «Setiap pagi … pukul …»: the same person and activity at another time that activity really has (curated in DAILY).
    for (const d of shuffled(rng, DAILY[s.act])) if (!(d.dp === s.at!.dp && d.hour === s.at!.hour)) out.push(sentence('harian', s.subject, s.act, undefined, d));
    return out;
  }
  if (s.form === 'akan') for (const w of shuffled(rng, AKAN_WHEN)) add('akan', w);
  for (const f of rivals(s.part, s.form, level)) add(f, f === 'akan' ? pick(rng, AKAN_WHEN) : undefined);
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

function buildQ(s: Sentence, rng: Rng, level?: KalaLevel2): KalaQuestion {
  const w = words(s.reading.text);
  const decoys = new Set<string>();
  const table = level ? DECOYS2 : DECOYS;
  for (const x of w) for (const d of table[x.toLowerCase()] ?? []) if (!w.map((y) => y.toLowerCase()).includes(d)) decoys.add(d);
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
export function question(part: KalaPart, dir: KalaQuestion['dir'], rng: Rng = Math.random, level?: KalaLevel2): KalaQuestion {
  if (level) return question2(part, dir, rng, level);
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

/** A read, pick or build question about one sentence; with a level, a Level 2 question (its wrong options listed at that level). */
export function sentenceQuestion(s: Sentence, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random, level?: KalaLevel2): KalaQuestion {
  if (level) {
    const q = dir === 'build' ? buildQ(s, rng, level) : dir === 'pick' ? pickQ(s, rng, wrongFor(s, rng, level)) : readQ(s, rng, wrongFor(s, rng, level));
    return { ...q, level, ch: sentenceChapter(s) };
  }
  if (dir === 'build') return buildQ(s, rng);
  const wrong = wrongFor(s, rng);
  return dir === 'pick' ? pickQ(s, rng, wrong) : readQ(s, rng, wrong);
}

/** One round of a part: 8 questions, mostly "read", some "pick", one "build" and (where the part has one) one "reply". With a level, a Level 2 round. */
export function round(part: KalaPart, rng: Rng = Math.random, size = 8, level?: KalaLevel2): KalaQuestion[] {
  const dirs: KalaQuestion['dir'][] = ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'];
  const out: KalaQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 8; i++) {
    const q = level ? question2(part, dirs[out.length % dirs.length], rng, level, newestSlot(part, level, out.length)) : question(part, dirs[out.length % dirs.length], rng);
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

/** The mistake-log item ID of a question: one per part and right answer; Level 2 questions are kept apart (kala:ms2:…). */
export function kalaItem(q: KalaQuestion): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `kala:${q.level ? 'ms2' : 'ms'}:${q.part}:${ask}${q.reading.text}`;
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

// ================================================================ Level 2 (chapters 9 to 11, A2)
//
// The concept-ladder plan, B.1: «Malay Level 2 adds ber-/meN- verbs and is labelled A2, ch 10 to 11», and the Bila? row «+ tadi at
// Level 2, ch9». What chapters 9 to 11 add to each part, from the Guru points and frames (content/guru/ms/c09 to c11.json,
// content/ms/kelas/c09 to c11.json):
//   sudah   ch9  «sudah / belum» + a «di-» verb, the thing first (ms-c09-g04, frame f03: «Kek sudah dibeli.», «Surat belum dihantar.»)
//           ch10 life events with ber- verbs (ms-c10-g07, frame f06: «Saya sudah berkahwin.», «Dia belum bertolak.»)
//           ch11 the markers with a meN- verb and its thing (ms-c11-g05: «Saya sudah menghantar surat.»)
//   sedang  ch10 «sedang / masih» + a ber- verb (ms-c10-g07 «masih bersekolah»; «Saya sedang bersiap.»)
//           ch11 «sedang» + a meN- verb, and «Awak sedang ___ apa?» (ms-c11-g05, frame f05)
//   akan    ch10 ber- verbs («Kami akan bertolak esok.»), ch11 meN- verbs (ms-c11-g05: «Saya akan menghantar surat esok.»);
//           the «di-» line «Kedai akan dibuka esok.» (ms-c09-g04 note: «Pintu akan ditutup») is a chapter 9 line used here
//   pernah  ch10 «baru» + a ber- verb (ms-c10-g07, «baru berpindah»), «pernah» with ber- and meN- verbs (no new word)
//   kali    ch10 «Setiap pagi saya bersarapan pukul tujuh.» (ms-c10-g03, frame f01) and counts with ber- verbs («Saya bersenam
//           tiga kali seminggu.», 10A pattern 3); ch11 meN- verbs; «seminggu» is the whole word L-1275, placed from Ch4
//   bila    ch9 «pagi tadi» (ms-c09-g05; «tadi» L-0379, card note «pagi tadi = this morning»); ch10 and ch11 verbs
// Left out (taught later): «belum» against «tidak» (ms-c13-g02, chapter 13: only the feedback note «see chapter 13» on «Belum.»),
// «semasa» and «sejak» (ms-c14-g06, chapter 14), «kerap» (a «Ch4 (extension)» row, not core), «sehari» as a frequency (Ch11 row,
// but chapter 11 uses it for prices only: «seratus ringgit sehari»).
// Every Malay word is a Kelas core ledger row placed at chapter ≤ 11; tests/unit/kala2.test.ts runs the stage checker at each
// item's own chapter (9, 10 or 11) and at chapter 11 over every Level 2 string.

/** A Level 2 level: the learner's chapter, 9 to 11 (11 on a teacher's device and in class). */
export type KalaLevel2 = 9 | 10 | 11;
/** The chapter a Level 2 line is checked at: 9 to 11, or 7 (S2b, 10 Dec 2026: «Kami sudah pergi ke pantai.», «Saya pernah ke Malaysia.»; Level 1 stops at 4, so they sit in Level 2 under their own chapter). */
export type KalaChapter = 7 | KalaLevel2;
/** The chapter every Level 2 string is checked at (the top of Level 2). */
export const KALA_L2_CHAPTER = 11;
/** The chapter each part's Level 2 opens at (Bab 9: «di-» and «tadi»; Bab 10: ber- verbs). */
export const L2_PART_CHAPTER: Partial<Record<KalaPart, KalaLevel2>> = { sudah: 9, sedang: 10, akan: 10, pernah: 10, kali: 10, bila: 9 };
export const L2_PARTS: KalaPart[] = KALA_PARTS.filter((p) => L2_PART_CHAPTER[p] !== undefined);
/** The Level 2 level of a learner at a chapter: null before chapter 9, then 9, 10, 11. */
export function kalaLevel2(chapter: number): KalaLevel2 | null {
  if (!(chapter >= 9)) return null;
  return chapter >= 11 ? 11 : (chapter as KalaLevel2);
}
/** Is a part's Level 2 open at a level? */
export const l2Open = (part: KalaPart, level: KalaLevel2): boolean => {
  const ch = L2_PART_CHAPTER[part];
  return ch !== undefined && level >= ch;
};

/** Things that come first in a «di-» sentence (Kelas rows: kek Ch9, surat Ch8, pinggan Ch8, nasi Ch5, kedai Ch7, emel and fail Ch2, borang Ch3, teh tarik Ch5, pintu Ch7, pasar Ch3; «itu» Ch2). */
export const THINGS: Subject[] = [
  { id: 'kek', ms: 'Kek', ledger: 'L-0403', en: 'The cake', enIn: 'the cake', ja: 'ケーキは', third: true, plural: false },
  { id: 'surat', ms: 'Surat', ledger: 'L-0426', en: 'The letter', enIn: 'the letter', ja: '手紙は', third: true, plural: false },
  { id: 'pinggan', ms: 'Pinggan', ledger: 'L-0355', en: 'The plates', enIn: 'the plates', ja: 'お皿は', third: false, plural: true },
  { id: 'nasi', ms: 'Nasi', ledger: 'L-0262', en: 'The rice', enIn: 'the rice', ja: 'ご飯は', third: true, plural: false },
  { id: 'kedai', ms: 'Kedai', ledger: 'L-0334', en: 'The shop', enIn: 'the shop', ja: 'お店は', third: true, plural: false },
  // S2b (10 Dec 2026, Journal 343 to 345): core Kelas rows for words the Dunia scenes had (emel, fail Ch2, borang Ch3, teh tarik Ch5, pintu Ch7, pasar Ch3).
  { id: 'emel', ms: 'Emel itu', ledger: 'L-0526', en: 'The email', enIn: 'the email', ja: 'メールは', third: true, plural: false },
  { id: 'borang', ms: 'Borang itu', ledger: 'L-0419', en: 'The form', enIn: 'the form', ja: '用紙は', third: true, plural: false },
  { id: 'fail', ms: 'Fail itu', ledger: 'L-0525', en: 'The file', enIn: 'the file', ja: 'ファイルは', third: true, plural: false },
  { id: 'teh', ms: 'Teh tarik', ledger: 'L-0934', en: 'The teh tarik', enIn: 'the teh tarik', ja: 'テ・タリッは', third: true, plural: false },
  { id: 'pintu', ms: 'Pintu', ledger: 'L-0565', en: 'The door', enIn: 'the door', ja: 'ドアは', third: true, plural: false },
  { id: 'pasar', ms: 'Pasar', ledger: 'L-0512', en: 'The market', enIn: 'the market', ja: '市場は', third: true, plural: false },
];

const en5 = (base: string, s: string, past: string, pp: string, ing: string) => ({ base, s, past, pp, ing });
const ja3 = (masu: string, te: string, ta: string) => ({ masu, te, ta });
const passive = (v: string) => en5(`be ${v}`, `is ${v}`, `was ${v}`, `been ${v}`, `being ${v}`);
const SV = (s: Subject) => `${s.en} ${s.id === 'saya' ? 'am' : s.third ? 'is' : 'are'}`;

/**
 * Level 2 activities: «di-» verbs (chapter 9), ber- verbs (chapter 10), meN- verbs with their thing (chapter 11). The verb is
 * a whole word with its own ledger row and never changes; «sudah», «sedang», «akan» … go in front of it, as at Level 1.
 * Slots and forms keep every sentence natural («Dia masih bersekolah», never «Dia sedang bersekolah»).
 */
export const ACTIVITIES2: Activity[] = [
  // ---- chapter 9: «di-» verbs, the thing first (Guru ms-c09-g04, frame f03)
  { id: 'kek-dibeli', ms: 'dibeli', ledger: ['L-0381'], icon: '🎂🛒', ch: 9, subjects: ['kek'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('bought'), ja: ja3('買われます', '買われて', '買われた') },
  { id: 'surat-dihantar', ms: 'dihantar', ledger: ['L-0390'], icon: '✉️📤', ch: 9, subjects: ['surat', 'emel', 'borang', 'fail'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('sent'), ja: ja3('送られます', '送られて', '送られた') },
  { id: 'pinggan-dicuci', ms: 'dicuci', ledger: ['L-0394'], icon: '🍽️🧽', ch: 9, subjects: ['pinggan'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('washed'), ja: ja3('洗われます', '洗われて', '洗われた') },
  { id: 'nasi-dimasak', ms: 'dimasak', ledger: ['L-0393'], icon: '🍚🔥', ch: 9, subjects: ['nasi'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('cooked'), ja: ja3('炊かれます', '炊かれて', '炊かれた') },
  {
    id: 'kedai-dibuka', ms: 'dibuka', ledger: ['L-0387'], icon: '🏪', ch: 9, subjects: ['kedai', 'pintu', 'pasar'], slots: ['sudah', 'sedang', 'akan'], forms: ['sudah', 'belum', 'masih', 'akan'], en: passive('opened'), ja: ja3('開きます', '開いて', '開いた'),
    // A shop (door, market) that «sudah dibuka» is open now: say so («Pintu masih dibuka», still open, Guru c09 pattern 3). Pintu and pasar join the shop (S2b, 10 Dec 2026).
    over: {
      sudah: { en: (s) => `${s.en} is already open.`, ja: (s) => `${s.ja}もう開いています。` },
      belum: { en: (s) => `${s.en} isn't open yet.`, ja: (s) => `${s.ja}まだ開いていません。` },
      masih: { en: (s) => `${s.en} is still open.`, ja: (s) => `${s.ja}まだ開いています。` },
      akan: { en: (s, w) => `${s.en} will open ${w}.`, ja: (s, w) => `${s.ja}${w}開きます。` },
    },
  },
  // S2b (10 Dec 2026): emel, borang and fail join «dihantar», pintu and pasar join «dibuka» (the activities above); teh tarik and pintu get their own verbs here (Guru ms-c09-g04).
  // More «di-» lines so a repeat round is not the same sentences (Sam, 12 Dec 2026): chapter 9 verbs and chapter 2 to 9 things only.
  { id: 'kek-dimakan', ms: 'dimakan', ledger: ['L-0383'], icon: '🎂🍴', ch: 9, subjects: ['kek', 'nasi'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('eaten'), ja: ja3('食べられます', '食べられて', '食べられた') },
  { id: 'kek-dibuat', ms: 'dibuat', ledger: ['L-0380'], icon: '🎂🥣', ch: 9, subjects: ['kek'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('made'), ja: ja3('作られます', '作られて', '作られた') },
  { id: 'surat-dibaca', ms: 'dibaca', ledger: ['L-0385'], icon: '✉️👀', ch: 9, subjects: ['surat', 'emel'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('read'), ja: ja3('読まれます', '読まれて', '読まれた') },
  { id: 'surat-ditulis', ms: 'ditulis', ledger: ['L-0386'], icon: '✉️✍️', ch: 9, subjects: ['surat', 'emel'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('written'), ja: ja3('書かれます', '書かれて', '書かれた') },
  { id: 'teh-diminum', ms: 'diminum', ledger: ['L-0384'], icon: '🧋', ch: 9, subjects: ['teh'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('drunk'), ja: ja3('飲まれます', '飲まれて', '飲まれた') },
  { id: 'pintu-ditutup', ms: 'ditutup', ledger: ['L-0388'], icon: '🚪', ch: 9, subjects: ['pintu'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: passive('closed'), ja: ja3('閉められます', '閉められて', '閉められた') },
  { id: 'minum-teh-tarik', ms: 'minum teh tarik', ledger: ['L-0198', 'L-0934'], icon: '🧋', ch: 9, subjects: ['saya'], slots: ['sudah', 'bila'], en: en5('drink teh tarik', 'drinks teh tarik', 'drank teh tarik', 'drunk teh tarik', 'drinking teh tarik'), ja: ja3('テ・タリッを飲みます', 'テ・タリッを飲んで', 'テ・タリッを飲んだ') },
  // ---- chapter 10: ber- verbs (Guru ms-c10-g02 to g07)
  { id: 'bersarapan', ms: 'bersarapan', ledger: ['L-1101'], icon: '🥣', ch: 10, slots: ['sudah', 'sedang', 'baru', 'harian'], forms: ['sudah', 'belum', 'sedang', 'baru', 'harian'], en: en5('have breakfast', 'has breakfast', 'had breakfast', 'had breakfast', 'having breakfast'), ja: ja3('朝ごはんを食べます', '朝ごはんを食べて', '朝ごはんを食べた') },
  { id: 'bertolak', ms: 'bertolak', ledger: ['L-1106'], icon: '🧳', ch: 10, slots: ['sudah', 'akan', 'baru', 'harian'], en: en5('set off', 'sets off', 'set off', 'set off', 'setting off'), ja: ja3('出発します', '出発して', '出発した') },
  {
    id: 'berkahwin', ms: 'berkahwin', ledger: ['L-1108'], icon: '💍', ch: 10, slots: ['sudah', 'akan', 'baru'], en: en5('get married', 'gets married', 'got married', 'got married', 'getting married'), ja: ja3('結婚します', '結婚して', '結婚した'),
    over: {
      sudah: { en: (s) => `${SV(s)} married.`, ja: (s) => `${s.ja}結婚しています。` },
      belum: { en: (s) => `${SV(s)} not married yet.`, ja: (s) => `${s.ja}まだ結婚していません。` },
    },
  },
  { id: 'berpindah', ms: 'berpindah', ledger: ['L-1114'], icon: '📦', ch: 10, slots: ['sudah', 'akan', 'baru'], en: en5('move house', 'moves house', 'moved house', 'moved house', 'moving house'), ja: ja3('引っ越します', '引っ越して', '引っ越した') },
  {
    id: 'bersekolah', ms: 'bersekolah', ledger: ['L-1112'], icon: '🎒', ch: 10, subjects: ['dia', 'mereka'], slots: ['sudah', 'sedang'], forms: ['sudah', 'belum', 'masih'], en: en5('go to school', 'goes to school', 'went to school', 'gone to school', 'going to school'), ja: ja3('学校に通います', '学校に通って', '学校に通った'),
    over: {
      sudah: { en: (s) => `${s.en} already ${s.third ? 'goes' : 'go'} to school.`, ja: (s) => `${s.ja}もう学校に通っています。` },
      belum: { en: (s) => `${s.en} ${s.third ? "doesn't" : "don't"} go to school yet.`, ja: (s) => `${s.ja}まだ学校に通っていません。` },
    },
  },
  { id: 'bersiap', ms: 'bersiap', ledger: ['L-0807'], icon: '👔', ch: 10, slots: ['sudah', 'sedang'], en: en5('get ready', 'gets ready', 'got ready', 'got ready', 'getting ready'), ja: ja3('支度します', '支度して', '支度した') },
  { id: 'bersenam', ms: 'bersenam', ledger: ['L-1094'], icon: '🤸', ch: 10, slots: ['sudah', 'sedang', 'akan', 'kali', 'harian', 'bila'], en: en5('exercise', 'exercises', 'exercised', 'exercised', 'exercising'), ja: ja3('運動します', '運動して', '運動した') },
  { id: 'berenang', ms: 'berenang', ledger: ['L-1095'], icon: '🏊', ch: 10, slots: ['sedang', 'akan', 'kali', 'harian', 'bila'], en: en5('swim', 'swims', 'swam', 'swum', 'swimming'), ja: ja3('泳ぎます', '泳いで', '泳いだ') },
  // S2b (10 Dec 2026): laut and pantai (Ch4) with «di»: «Kami sudah berenang di laut.»
  { id: 'berenang-laut', ms: 'berenang di laut', ledger: ['L-1095', 'L-0053', 'L-0444'], icon: '🌊', ch: 10, subjects: ['kami'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: en5('swim in the sea', 'swims in the sea', 'swam in the sea', 'swum in the sea', 'swimming in the sea'), ja: ja3('海で泳ぎます', '海で泳いで', '海で泳いだ') },
  { id: 'berenang-pantai', ms: 'berenang di pantai', ledger: ['L-1095', 'L-0053', 'L-0443'], icon: '🏖️', ch: 10, subjects: ['kami'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: en5('swim at the beach', 'swims at the beach', 'swam at the beach', 'swum at the beach', 'swimming at the beach'), ja: ja3('海辺で泳ぎます', '海辺で泳いで', '海辺で泳いだ') },
  { id: 'berbasikal', ms: 'berbasikal', ledger: ['L-1097'], icon: '🚲', ch: 10, slots: ['sedang', 'akan', 'kali', 'bila'], en: en5('cycle', 'cycles', 'cycled', 'cycled', 'cycling'), ja: ja3('自転車に乗ります', '自転車に乗って', '自転車に乗った') },
  { id: 'berlari', ms: 'berlari', ledger: ['L-1096'], icon: '🏃', ch: 10, slots: ['sedang', 'kali', 'bila'], en: en5('run', 'runs', 'ran', 'run', 'running'), ja: ja3('走ります', '走って', '走った') },
  { id: 'bermain-golf', ms: 'bermain golf', ledger: ['L-1092', 'L-1025'], icon: '⛳', ch: 10, slots: ['sedang', 'akan', 'exp', 'kali', 'bila'], en: en5('play golf', 'plays golf', 'played golf', 'played golf', 'playing golf'), ja: ja3('ゴルフをします', 'ゴルフをして', 'ゴルフをした') },
  { id: 'bermain-badminton', ms: 'bermain badminton', ledger: ['L-1092', 'L-0968'], icon: '🏸', ch: 10, slots: ['sedang', 'akan', 'exp', 'kali', 'bila'], en: en5('play badminton', 'plays badminton', 'played badminton', 'played badminton', 'playing badminton'), ja: ja3('バドミントンをします', 'バドミントンをして', 'バドミントンをした') },
  { id: 'berehat', ms: 'berehat', ledger: ['L-1093'], icon: '😌', ch: 10, slots: ['sudah', 'sedang'], en: en5('rest', 'rests', 'rested', 'rested', 'resting'), ja: ja3('休みます', '休んで', '休んだ') },
  { id: 'berbual', ms: 'berbual', ledger: ['L-1099'], icon: '💬', ch: 10, subjects: ['kami', 'mereka'], slots: ['sedang', 'bila'], en: en5('chat', 'chats', 'chatted', 'chatted', 'chatting'), ja: ja3('おしゃべりします', 'おしゃべりして', 'おしゃべりした') },
  { id: 'bekerja', ms: 'bekerja', ledger: ['L-1089'], icon: '💼', ch: 10, slots: ['sedang', 'akan', 'bila'], en: en5('work', 'works', 'worked', 'worked', 'working'), ja: ja3('働きます', '働いて', '働いた') },
  { id: 'bekerja-jepun', ms: 'bekerja di Jepun', ledger: ['L-1089', 'L-0053', 'L-0060'], icon: '🗾', ch: 10, slots: ['sedang', 'akan', 'exp'], en: en5('work in Japan', 'works in Japan', 'worked in Japan', 'worked in Japan', 'working in Japan'), ja: ja3('日本で働きます', '日本で働いて', '日本で働いた') },
  { id: 'bercuti', ms: 'bercuti', ledger: ['L-1115'], icon: '🏖️', ch: 10, slots: ['sedang', 'akan', 'bila'], forms: ['sedang', 'akan', 'semalam', 'esok'], en: en5('go on holiday', 'goes on holiday', 'went on holiday', 'gone on holiday', 'going on holiday'), ja: ja3('休暇を取ります', '休暇を取って', '休暇を取った'),
    over: {
      sedang: { en: (s) => `${SV(s)} on holiday.`, ja: (s) => `${s.ja}休暇中です。` },
      semalam: { en: (s) => `Yesterday ${s.enIn} ${s.id === 'saya' ? 'was' : s.third ? 'was' : 'were'} on holiday.`, ja: (s) => `${s.ja}昨日休暇でした。` },
    } },
  { id: 'berbelanja', ms: 'berbelanja', ledger: ['L-1117'], icon: '🛍️', ch: 10, slots: ['sedang', 'akan', 'kali', 'bila'], en: en5('go shopping', 'goes shopping', 'went shopping', 'gone shopping', 'going shopping'), ja: ja3('買い物します', '買い物して', '買い物した') },
  // ---- chapter 11: meN- verbs with their thing (Guru ms-c11-g02, g05)
  { id: 'menulis-surat', ms: 'menulis surat', ledger: ['L-1125', 'L-0426'], icon: '✍️✉️', ch: 11, group: 'menulis', slots: ['sudah', 'sedang', 'akan'], en: en5('write a letter', 'writes a letter', 'wrote a letter', 'written a letter', 'writing a letter'), ja: ja3('手紙を書きます', '手紙を書いて', '手紙を書いた') },
  { id: 'menulis-mesej', ms: 'menulis mesej', ledger: ['L-1125', 'L-1154'], icon: '✍️💬', ch: 11, group: 'menulis', slots: ['sudah', 'sedang', 'baru'], en: en5('write a message', 'writes a message', 'wrote a message', 'written a message', 'writing a message'), ja: ja3('メッセージを書きます', 'メッセージを書いて', 'メッセージを書いた') },
  { id: 'menulis-jawapan', ms: 'menulis jawapan', ledger: ['L-1125', 'L-0097'], icon: '✍️📝', ch: 11, group: 'menulis', slots: ['sudah', 'sedang'], en: en5('write the answer', 'writes the answer', 'wrote the answer', 'written the answer', 'writing the answer'), ja: ja3('答えを書きます', '答えを書いて', '答えを書いた') },
  { id: 'membaca-buku', ms: 'membaca buku', ledger: ['L-1124', 'L-0487'], icon: '👀📕', ch: 11, group: 'membaca', slots: ['sedang', 'kali', 'harian', 'bila'], en: en5('read a book', 'reads a book', 'read a book', 'read a book', 'reading a book'), ja: ja3('本を読みます', '本を読んで', '本を読んだ') },
  { id: 'membaca-sk', ms: 'membaca surat khabar', ledger: ['L-1124', 'L-0369'], icon: '👀📰', ch: 11, group: 'membaca', slots: ['sudah', 'sedang', 'harian'], en: en5('read the newspaper', 'reads the newspaper', 'read the newspaper', 'read the newspaper', 'reading the newspaper'), ja: ja3('新聞を読みます', '新聞を読んで', '新聞を読んだ') },
  { id: 'membaca-surat', ms: 'membaca surat', ledger: ['L-1124', 'L-0426'], icon: '👀✉️', ch: 11, group: 'membaca', slots: ['sudah', 'sedang'], en: en5('read the letter', 'reads the letter', 'read the letter', 'read the letter', 'reading the letter'), ja: ja3('手紙を読みます', '手紙を読んで', '手紙を読んだ') },
  { id: 'membaca-mesej', ms: 'membaca mesej', ledger: ['L-1124', 'L-1154'], icon: '👀💬', ch: 11, group: 'membaca', slots: ['sudah', 'sedang', 'baru'], en: en5('read the message', 'reads the message', 'read the message', 'read the message', 'reading the message'), ja: ja3('メッセージを読みます', 'メッセージを読んで', 'メッセージを読んだ') },
  { id: 'menghantar-surat', ms: 'menghantar surat', ledger: ['L-1136', 'L-0426'], icon: '📤✉️', ch: 11, slots: ['sudah', 'akan', 'baru'], en: en5('send the letter', 'sends the letter', 'sent the letter', 'sent the letter', 'sending the letter'), ja: ja3('手紙を送ります', '手紙を送って', '手紙を送った') },
  { id: 'menyemak-draf', ms: 'menyemak draf', ledger: ['L-0819', 'L-0680'], icon: '🔍📄', ch: 11, slots: ['sudah', 'sedang', 'akan'], en: en5('check the draft', 'checks the draft', 'checked the draft', 'checked the draft', 'checking the draft'), ja: ja3('下書きを確認します', '下書きを確認して', '下書きを確認した') },
  { id: 'memasak-sup', ms: 'memasak sup', ledger: ['L-1126', 'L-0372'], icon: '🍳🍲', ch: 11, slots: ['sedang', 'akan', 'bila'], en: en5('cook soup', 'cooks soup', 'cooked soup', 'cooked soup', 'cooking soup'), ja: ja3('スープを作ります', 'スープを作って', 'スープを作った') },
  { id: 'memasak', ms: 'memasak', ledger: ['L-1126'], icon: '🍳', ch: 11, slots: ['kali', 'harian'], en: en5('cook', 'cooks', 'cooked', 'cooked', 'cooking'), ja: ja3('料理します', '料理して', '料理した') },
  { id: 'mendengar-lagu', ms: 'mendengar lagu', ledger: ['L-1140', 'L-1022'], icon: '🎧🎵', ch: 11, slots: ['sedang', 'kali', 'bila'], en: en5('listen to songs', 'listens to songs', 'listened to songs', 'listened to songs', 'listening to songs'), ja: ja3('歌を聞きます', '歌を聞いて', '歌を聞いた') },
  { id: 'mencuci-pinggan', ms: 'mencuci pinggan', ledger: ['L-1134', 'L-0355'], icon: '🧽🍽️', ch: 11, slots: ['sudah', 'sedang'], en: en5('wash the plates', 'washes the plates', 'washed the plates', 'washed the plates', 'washing the plates'), ja: ja3('お皿を洗います', 'お皿を洗って', 'お皿を洗った') },
  { id: 'membeli-kek', ms: 'membeli kek', ledger: ['L-1123', 'L-0403'], icon: '🛒🎂', ch: 11, slots: ['sudah', 'akan'], en: en5('buy a cake', 'buys a cake', 'bought a cake', 'bought a cake', 'buying a cake'), ja: ja3('ケーキを買います', 'ケーキを買って', 'ケーキを買った') },
  // S2b (10 Dec 2026): emel, fail, bil (Ch11), buah and pasar (Ch3) as the thing of a meN- verb.
  { id: 'membaca-emel', ms: 'membaca emel itu', ledger: ['L-1124', 'L-0526', 'L-0986'], icon: '👀📧', ch: 11, subjects: ['saya'], slots: ['sudah', 'bila'], en: en5('read the email', 'reads the email', 'read the email', 'read the email', 'reading the email'), ja: ja3('メールを読みます', 'メールを読んで', 'メールを読んだ') },
  { id: 'menghantar-fail', ms: 'menghantar fail itu', ledger: ['L-1136', 'L-0525', 'L-0986'], icon: '📤🗂️', ch: 11, subjects: ['saya'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: en5('send the file', 'sends the file', 'sent the file', 'sent the file', 'sending the file'), ja: ja3('ファイルを送ります', 'ファイルを送って', 'ファイルを送った') },
  { id: 'membayar-bil', ms: 'membayar bil', ledger: ['L-1132', 'L-0602'], icon: '💳🧾', ch: 11, subjects: ['saya'], slots: ['sudah', 'bila'], en: en5('pay the bill', 'pays the bill', 'paid the bill', 'paid the bill', 'paying the bill'), ja: ja3('請求書を払います', '請求書を払って', '請求書を払った') },
  { id: 'membeli-buah', ms: 'membeli buah di pasar', ledger: ['L-1123', 'L-0514', 'L-0053', 'L-0512'], icon: '🛒🍎', ch: 11, subjects: ['saya'], slots: ['sudah', 'sedang'], forms: ['sudah', 'belum', 'sedang'], en: en5('buy fruit at the market', 'buys fruit at the market', 'bought fruit at the market', 'bought fruit at the market', 'buying fruit at the market'), ja: ja3('市場で果物を買います', '市場で果物を買って', '市場で果物を買った') },
  { id: 'mendaki-bukit', ms: 'mendaki bukit', ledger: ['L-0865', 'L-1280'], icon: '🥾⛰️', ch: 11, slots: ['akan', 'exp', 'kali', 'bila'], en: en5('climb a hill', 'climbs a hill', 'climbed a hill', 'climbed a hill', 'climbing a hill'), ja: ja3('丘に登ります', '丘に登って', '丘に登った') },
  // ---- chapter 7 (S2b, 10 Dec 2026, Sam; docs/review/s2b-ledger-proposals.csv): «ke» is the only word above Level 1's chapter 4. Listed last so no part's first activity changes.
  { id: 'pergi-pantai', ms: 'pergi ke pantai', ledger: ['L-0201', 'L-0296', 'L-0443'], icon: '🏖️', ch: 7, subjects: ['kami'], slots: ['sudah', 'akan'], forms: ['sudah', 'belum', 'akan'], en: en5('go to the beach', 'goes to the beach', 'went to the beach', 'gone to the beach', 'going to the beach'), ja: ja3('海辺に行きます', '海辺に行って', '海辺に行った') },
  { id: 'ke-malaysia', ms: 'ke Malaysia', ledger: ['L-0296', 'L-2041'], icon: '🇲🇾', ch: 7, slots: ['exp', 'baru'], forms: ['pernah', 'belum-pernah', 'baru'], en: en5('go to Malaysia', 'goes to Malaysia', 'went to Malaysia', 'been to Malaysia', 'going to Malaysia'), ja: ja3('マレーシアに行きます', 'マレーシアに行って', 'マレーシアに行った') },
];

/** The Level 1 activities «pagi tadi» comes with at chapter 9 (the Bila? part, before the ber- verbs of chapter 10). */
export const TADI_ACTS = ['masak', 'badminton', 'golf', 'belajar', 'jalan'];

/** Level 2 activities taught by a level (with the Level 1 «Bila?» activities for «pagi tadi»). */
function acts2(level: KalaLevel2, part: KalaPart): Activity[] {
  return [...(part === 'bila' ? ACTIVITIES.filter((a) => TADI_ACTS.includes(a.id)) : []), ...ACTIVITIES2.filter((a) => (a.ch ?? 4) <= level)];
}

/** The parts of the day in «Setiap pagi …» (pagi, petang, malam: Ch1 rows), with the English and Japanese of the sentence. */
export const DAY_PART: Record<DayPart, { ledger: string; en: string; ja: string; at: { en: string; ja: string } }> = {
  pagi: { ledger: 'L-0162', en: 'morning', ja: '朝', at: { en: 'in the morning', ja: '朝' } },
  petang: { ledger: 'L-0164', en: 'evening', ja: '夕', at: { en: 'in the evening', ja: '夕方' } },
  malam: { ledger: 'L-0165', en: 'night', ja: '晩', at: { en: 'at night', ja: '夜' } },
};

/**
 * The times an activity really happens «setiap pagi / petang / malam» (curated: breakfast in the morning, a swim in the
 * evening, a book at night). A wrong option is the same activity at another of its own times, never breakfast at night.
 * Hours follow Nombor & Masa's day parts (petang 1 to 6.59 pm, malam from 7 pm).
 */
export const DAILY: Record<string, Daily[]> = {
  bersarapan: [{ dp: 'pagi', hour: 6 }, { dp: 'pagi', hour: 7 }, { dp: 'pagi', hour: 8 }],
  bertolak: [{ dp: 'pagi', hour: 6 }, { dp: 'pagi', hour: 7 }, { dp: 'pagi', hour: 8 }],
  bersenam: [{ dp: 'pagi', hour: 6 }, { dp: 'pagi', hour: 7 }, { dp: 'petang', hour: 5 }, { dp: 'petang', hour: 6 }],
  berenang: [{ dp: 'petang', hour: 4 }, { dp: 'petang', hour: 5 }, { dp: 'petang', hour: 6 }],
  'membaca-sk': [{ dp: 'pagi', hour: 7 }, { dp: 'pagi', hour: 8 }, { dp: 'malam', hour: 8 }, { dp: 'malam', hour: 9 }],
  memasak: [{ dp: 'petang', hour: 5 }, { dp: 'petang', hour: 6 }, { dp: 'malam', hour: 7 }],
  'membaca-buku': [{ dp: 'malam', hour: 9 }, { dp: 'malam', hour: 10 }, { dp: 'malam', hour: 11 }],
};

const HOURS_MS = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas'];
/** «pukul tujuh»: the hour in words (Ch3 numbers). */
export const hourMs = (n: number): string => HOURS_MS[n];

/** Level 2's own words beside the Level 1 lists, with their ledger rows (for the tests and the report). */
export const WORDS2: Record<string, string[]> = {
  tadi: ['L-0379'], pagi: ['L-0162'], petang: ['L-0164'], malam: ['L-0165'], pukul: ['L-0157'], seminggu: ['L-1275'], apa: ['L-0010'],
  sepuluh: ['L-0109'], sebelas: ['L-0110'], itu: ['L-0986'],
};

/** The forms each part teaches at Level 2: «Bila?» trades «hari ini» for «pagi tadi»; «Berapa kali?» adds «Setiap pagi … pukul …». */
export const PART_FORMS2: Record<KalaPart, Form[]> = {
  sudah: ['sudah', 'belum'],
  sedang: ['masih', 'sedang'],
  akan: ['akan'],
  pernah: ['belum-pernah', 'pernah', 'baru'],
  kali: ['kali-0', 'kali-1', 'kali-2', 'kali-3', 'kali-4', 'kali-5', 'kali-6', 'kali-7', 'harian'],
  bila: ['semalam', 'tadi', 'sekarang', 'esok'],
};
const ALL_FORMS2: Form[] = ['sudah', 'belum', 'sedang', 'masih', 'akan', 'pernah', 'belum-pernah', 'baru', 'semalam', 'tadi', 'sekarang', 'esok'];

/** The chapter a Level 2 sentence belongs to: its verb's chapter, «pagi tadi» 9, «Setiap pagi … pukul …» 10 (Level 1 verbs count 4). */
export function sentenceChapter(s: { act: string; form: Form }): number {
  const f = s.form === 'tadi' ? 9 : s.form === 'harian' ? 10 : 4;
  return Math.max(activity(s.act).ch ?? 4, f);
}

const sentences2 = new Map<string, Sentence[]>();
/** Every Level 2 sentence of a part at a level (chapter ≤ level; Level 1 lines of the «Bila?» activities serve as wrong options only). */
function partSentences2(part: KalaPart, level: KalaLevel2): Sentence[] {
  const k = `${part}|${level}`;
  const hit = sentences2.get(k);
  if (hit) return hit;
  const out: Sentence[] = [];
  for (const form of PART_FORMS2[part])
    for (const a of activitiesFor(part, form, level))
      for (const s of subjectsFor(a)) {
        if (form === 'akan') for (const w of AKAN_WHEN) out.push(sentence(form, s.id, a.id, w));
        else if (form === 'harian') for (const d of DAILY[a.id]) out.push(sentence(form, s.id, a.id, undefined, d));
        else out.push(sentence(form, s.id, a.id));
      }
  const kept = out.filter((s) => sentenceChapter(s) <= level);
  sentences2.set(k, kept);
  return kept;
}

/** A Level 2 sentence is new at Level 2 (chapter 7 or later: 7 for the S2b «ke» lines, otherwise 9): only these are asked; Level 1 lines may be wrong options. */
export const isLevel2 = (s: Sentence): boolean => sentenceChapter(s) >= 7;

/** Decoy tiles at Level 2: Level 1's, and «pagi tadi» ↔ «semalam», «pagi» ↔ «petang» ↔ «malam». */
const DECOYS2: Record<string, string[]> = { ...DECOYS, tadi: ['semalam'], pagi: ['petang'], petang: ['malam'], malam: ['pagi'] };
export const DECOY_WORDS2 = [...new Set([...Object.values(DECOYS2).flat(), ...FILLER_DECOYS])];

// ---------------------------------------------------------------- Level 2 exchanges

const REPLY2 = {
  sudah: ['bersarapan', 'berkahwin', 'bertolak', 'menulis-mesej', 'menghantar-surat', 'menyemak-draf'],
  sudahThings: ['kek-dibeli', 'surat-dihantar', 'pinggan-dicuci', 'nasi-dimasak'],
  akan: ['bertolak', 'berpindah', 'bercuti', 'bersenam', 'menghantar-surat', 'menyemak-draf', 'mendaki-bukit'],
  kali: ['bersenam', 'berenang', 'berbasikal', 'berlari', 'berbelanja', 'memasak', 'membaca-buku', 'mendaki-bukit'],
  bila: ['bersenam', 'berenang', 'berbasikal', 'berbelanja', 'memasak-sup', 'mendengar-lagu', 'mendaki-bukit'],
};
export const REPLY_PARTS2: KalaPart[] = ['sudah', 'sedang', 'akan', 'kali', 'bila'];
const exCh = (actId: string, f = 4) => Math.max(activity(actId).ch ?? 4, f);

/** «Awak sudah bersarapan?» / «Surat sudah dihantar?» → «Sudah.» / «Belum.» (✗ «Tidak.»: chapter 13 teaches belum against tidak). */
export function sudahExchange2(actId: string, done: boolean): Exchange {
  const a = activity(actId);
  const who = subjectsFor(a)[0];
  const thing = THINGS.includes(who);
  const s = thing ? who : subject('saya');
  const said = sentence(done ? 'sudah' : 'belum', s.id, actId);
  return {
    part: 'sudah',
    act: actId,
    question: thing
      ? { ms: `${who.ms} sudah ${a.ms}?`, en: `${who.third ? 'Has' : 'Have'} ${who.enIn} ${a.en.pp} yet?`, ja: `${who.ja}もう${jaPast(a.ja.masu)}か。` }
      : { ms: `${cap(AWAK.ms)} sudah ${a.ms}?`, en: actId === 'berkahwin' ? 'Are you married?' : `Have you ${a.en.pp} yet?`, ja: `もう${jaPast(a.ja.masu)}か。` },
    cue: { kind: 'line', mark: done ? 'done' : 'notyet', act: actId },
    answer: done ? reading('Sudah.', [{ text: 'Dah.', label: 'spoken' }]) : reading('Belum.'),
    answerMeaning: done ? { en: `Yes. (${said.en})`, ja: `はい。（${said.ja}）` } : { en: `Not yet. (${said.en})`, ja: `まだです。（${said.ja}）` },
    options: ['Sudah.', 'Belum.', REPLY_TRAP],
    note: done ? undefined : 'kala.note.belum',
    ch: exCh(actId),
  };
}

const GROUP_ASK: Record<'menulis' | 'membaca', { en: string; ja: string }> = {
  menulis: { en: 'What are you writing?', ja: '何を書いていますか。' },
  membaca: { en: 'What are you reading?', ja: '何を読んでいますか。' },
};

/** «Awak sedang menulis apa?» → «Saya sedang menulis surat.» (Guru ms-c11-g05, frame f05): the thing in the picture. */
export function sedangExchange2(actId: string): Exchange {
  const a = activity(actId);
  const verb = a.ms.split(' ')[0];
  const said = sentence('sedang', 'saya', actId);
  const others = ACTIVITIES2.filter((x) => x.group === a.group && x.id !== actId).map((x) => sentence('sedang', 'saya', x.id).reading.text);
  return {
    part: 'sedang',
    act: actId,
    question: { ms: `${cap(AWAK.ms)} sedang ${verb} apa?`, en: GROUP_ASK[a.group!].en, ja: GROUP_ASK[a.group!].ja },
    cue: { kind: 'line', mark: 'now', act: actId },
    answer: said.reading,
    answerMeaning: { en: said.en, ja: said.ja },
    options: [said.reading.text, ...others.slice(0, 3)],
    ch: exCh(actId),
  };
}

/** «Pukul berapa awak bersarapan?» → «Pukul tujuh pagi.» (frame ms-c10-f02): the time on the clock; the others are that activity's own times. */
export function harianExchange(actId: string, d: Daily): Exchange {
  const a = activity(actId);
  const say = (x: Daily) => `Pukul ${hourMs(x.hour)} ${x.dp}.`;
  return {
    part: 'kali',
    act: actId,
    question: { ms: `Pukul berapa ${AWAK.ms} ${a.ms}?`, en: `What time do you ${a.en.base}?`, ja: `何時に${a.ja.masu}か。` },
    cue: { kind: 'daily', dp: d.dp, hour: d.hour, act: actId },
    answer: reading(say(d)),
    answerMeaning: { en: `At ${d.hour} ${DAY_PART[d.dp].at.en}.`, ja: `${DAY_PART[d.dp].at.ja}${d.hour}時です。` },
    options: [say(d), ...DAILY[actId].filter((x) => x !== d).map(say)].slice(0, 4),
    ch: exCh(actId, 10),
  };
}

/** «Bila awak bersenam?» → «Pagi tadi.» / «Semalam.» / «Esok.» / «Lusa.» («Hari ini.» is never offered beside «Pagi tadi.»). */
export function bilaExchange2(actId: string, when: When2): Exchange {
  const a = activity(actId);
  const days: When2[] = ['pagi tadi', 'semalam', 'esok', 'lusa'];
  const mean = when === 'pagi tadi' ? { en: 'This morning.', ja: '今朝です。' } : { en: `${cap(WHEN[when as When].en)}.`, ja: `${WHEN[when as When].ja}です。` };
  return {
    part: 'bila',
    act: actId,
    question: { ms: `Bila ${AWAK.ms} ${a.ms}?`, en: `When do you ${a.en.base}?`, ja: `いつ${a.ja.masu}か。` },
    cue: { kind: 'line', mark: 'day', when, act: actId },
    answer: reading(`${cap(when)}.`),
    answerMeaning: mean,
    options: days.map((w) => `${cap(w)}.`),
    ch: exCh(actId, when === 'pagi tadi' ? 9 : 4),
  };
}

const exchanges2 = new Map<KalaLevel2, Exchange[]>();
/** Every Level 2 exchange at a level (chapter ≤ level, and new at Level 2: chapter 9 or later). */
function allExchanges2(level: KalaLevel2): Exchange[] {
  const hit = exchanges2.get(level);
  if (hit) return hit;
  const out: Exchange[] = [];
  for (const id of [...REPLY2.sudahThings, ...REPLY2.sudah]) for (const done of [true, false]) out.push(sudahExchange2(id, done));
  for (const a of ACTIVITIES2.filter((x) => x.group)) out.push(sedangExchange2(a.id));
  for (const id of REPLY2.akan) for (const w of AKAN_WHEN) out.push({ ...akanExchange(id, w), ch: exCh(id) });
  for (const id of REPLY2.kali) for (let n = 0; n <= 7; n++) out.push({ ...kaliExchange(id, n), ch: exCh(id) });
  for (const id of Object.keys(DAILY)) for (const d of DAILY[id]) out.push(harianExchange(id, d));
  for (const id of TADI_ACTS) out.push(bilaExchange2(id, 'pagi tadi'));
  for (const id of REPLY2.bila) for (const w of ['pagi tadi', 'semalam', 'esok', 'lusa'] as When2[]) out.push(bilaExchange2(id, w));
  const kept = out.filter((e) => e.ch! >= 9 && e.ch! <= level);
  exchanges2.set(level, kept);
  return kept;
}

// ---------------------------------------------------------------- Level 2 questions and rounds

/**
 * Which slots of a Level 2 round ask the newest chapter's items: once a part has two chapters open (sudah and bila at 10 or 11,
 * the others at 11), slots 1, 3, 4 and 6 are items of the learner's own chapter; the rest come from any open chapter.
 */
export function newestSlot(part: KalaPart, level: KalaLevel2, index: number): boolean {
  return level > (L2_PART_CHAPTER[part] ?? 99) && [0, 2, 3, 5].includes(index);
}

/** One Level 2 question of a part: only new items (chapter 9 or later) are asked; `newest` keeps to the level's own chapter. */
function question2(part: KalaPart, dir: KalaQuestion['dir'], rng: Rng, level: KalaLevel2, newest = false): KalaQuestion {
  const fit = <T,>(xs: T[], ch: (x: T) => number): T[] => {
    const all = xs.filter((x) => ch(x) >= 7);
    const top = newest ? all.filter((x) => ch(x) === level) : all;
    return top.length ? top : all;
  };
  if (dir === 'reply') {
    const ex = fit(allExchanges2(level).filter((e) => e.part === part), (e) => e.ch!);
    if (REPLY_PARTS2.includes(part) && ex.length) {
      const e = pick(rng, ex);
      return { ...replyQ(e, rng), level, ch: e.ch };
    }
    dir = 'pick';
  }
  const s = pick(rng, fit(partSentences2(part, level), sentenceChapter));
  return sentenceQuestion(s, dir, rng, level);
}

/** Every Malay string a Level 2 question can show (the decoy tiles are words of DECOY_WORDS2). */
export const questionStrings2 = questionStrings;

/**
 * Malay episodes that use a part's Level 2 words, added to the Level 1 list on a Level 2 summary. Checked in Hanashishou's own
 * story files (content/packs/<pack>/targets/ms/story/<episode>.ink) at the pinned commit 0c6cef2. Hanashishou's band 1 and 2
 * Malay uses root verbs (its AUTHORING rules), so the ber- and meN- lines are band 3 or 4 player lines or lines the learner
 * hears; «pagi tadi» is in band 1 and 2 player lines:
 *   sudah   daily-life/card_blocked «Sekatan sudah dibuka.» (heard; band 4 «saya sudah menyemak PIN»); home-condo/lift_chat «Sudah dihantar» (heard)
 *   akan    office/annual_leave «Sepupu saya akan berkahwin di Melbourne.» (band 3)
 *   pernah  office/standup_update «Saya baru menghantar angka itu …» (band 4)
 *   kali    daily-life/grab_ride_chat «Setiap malam dia hantar gambar ramen.» (heard)
 *   bila    daily-life/lost_wallet «Dompet saya hilang dalam tren pagi tadi.» (band 1); home-condo/wifi_down «Ia mati pagi tadi.» (band 2);
 *           daily-life/phone_plan «Data saya tak jalan pagi tadi …» (band 2)
 *   sedang  none: no Malay line has «sedang» or «masih» with a ber- or meN- verb.
 */
export const HS_EPISODES2: Record<KalaPart, Array<{ pack: string; episode: string; chapter: number }>> = {
  sudah: [{ pack: 'daily-life', episode: 'card_blocked', chapter: 16 }, { pack: 'home-condo', episode: 'lift_chat', chapter: 17 }],
  sedang: [],
  akan: [{ pack: 'office', episode: 'annual_leave', chapter: 16 }],
  pernah: [{ pack: 'office', episode: 'standup_update', chapter: 15 }],
  kali: [{ pack: 'daily-life', episode: 'grab_ride_chat', chapter: 17 }],
  bila: [{ pack: 'daily-life', episode: 'phone_plan', chapter: 14 }, { pack: 'daily-life', episode: 'lost_wallet', chapter: 16 }, { pack: 'home-condo', episode: 'wifi_down', chapter: 17 }],
};

/** The episodes on a Level 2 summary: Level 1's, then Level 2's own (no repeats). */
export function hsEpisodes2(part: KalaPart): Array<{ pack: string; episode: string; chapter: number }> {
  const seen = new Set(HS_EPISODES[part].map((e) => `${e.pack}/${e.episode}`));
  return [...HS_EPISODES[part], ...HS_EPISODES2[part].filter((e) => !seen.has(`${e.pack}/${e.episode}`))];
}

/** A Level 2 episode link: as Level 1's, with back to the part's Level 2 screen (#/kala/ms/<part>/2). */
export const hsEpisodeUrl2 = (base: string, pack: string, episode: string, part: KalaPart): string =>
  hsPlayUrl(base, pack, episode, HS_CONCEPT[part], `#/kala/ms/${part}/2`);
