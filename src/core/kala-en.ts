// Tenses & Frequency (時制と頻度), the English side of Sudah & Selalu: a practice drill for English tense, aspect and
// frequency for beginners (A1 to A2), the same timeline and week pictures and the same activities as the Malay drill.
// Pure generators like kala.ts (no DOM), so every English string the drill can show is unit-tested (tests/unit/kala-en.test.ts).
//
// Spec: the Kata-Kata × Hanashishou concept-ladder plan (3 Dec 2026), section B.2 (English parts: past simple; present simple
// against continuous; future with «going to»; present perfect with just, already, yet, ever and never; frequency adverbs and
// «once a week»; a mixed timeline) and F7 (the English variant). Sam's Malay decisions carry over: rounds grade clear-cut
// frequencies only (every day, never, once / twice / N times a week); «always», «usually», «sometimes» and «rarely» appear in
// the explorer as an approximate label, never as a graded answer.
//
// The verbs are the English of the Malay drill's Level 1 activities (kala.ts ACTIVITIES): no new vocabulary. The plan's F0 (the
// English Grammar Profile check of each rung's level) has not been done, so the A1 / A2 labels here are Hanashishou-band
// estimates, shown as «level not yet verified» (level_check: unverified_egp), like the English rungs of the concept pages.
// Full forms are the main line («I am cooking now.»); the contraction is a labelled spoken variant («I'm cooking now.»), as the
// Malay drill labels «dah» and «tengah». Negatives take the contraction as the main line («I didn't …», «I haven't … yet.»), the
// full form labelled formal. «will» is an «Also said» variant of «going to», never asked. The Japanese is a draft (ja_review: pending).

import { accepted, type Reading, type Rng } from './nombor';
import { activity, ACTIVITIES, shuffled, WHEN, type Activity, type KalaShown, type When } from './kala';

export type { Reading, Rng } from './nombor';

/** Japanese in this drill is a draft until a native speaker has read it. */
export const KALA_EN_JA_REVIEW = 'pending';
/** The plan's F0 (English Grammar Profile check) is not done: the levels below are estimates. */
export const KALA_EN_LEVEL_CHECK = 'unverified_egp';

export type EnPart = 'past' | 'now' | 'future' | 'perfect' | 'often' | 'when';
export const EN_PARTS: EnPart[] = ['past', 'now', 'future', 'perfect', 'often', 'when'];

/** Part titles (English; the Japanese gloss is in i18n kala.en.part.*). */
export const EN_PART_TITLE: Record<EnPart, string> = {
  past: 'Past simple',
  now: 'Every day / Now',
  future: 'Going to',
  perfect: 'Already / Yet / Ever',
  often: 'How often?',
  when: 'When?',
};
export const EN_PART_ICON: Record<EnPart, string> = { past: '⏮️', now: '▶️', future: '🔜', perfect: '✅', often: '🗓️', when: '❓' };
/** Estimated level of each part (not yet checked against the English Grammar Profile). */
export const EN_PART_LEVEL: Record<EnPart, 'A1' | 'A2'> = { past: 'A1', now: 'A1', future: 'A2', perfect: 'A2', often: 'A1', when: 'A2' };

// ---------------------------------------------------------------- subjects and activities

export type EnSubjectId = 'i' | 'she' | 'he' | 'we' | 'they';
export interface EnSubject {
  id: EnSubjectId;
  en: string;
  ja: string;
  /** She / he: -s, has, is, doesn't. */
  third: boolean;
  /** The Malay drill's subject (an activity's «subjects» list is in Malay ids). */
  ms: 'saya' | 'dia' | 'kami' | 'mereka';
}

export const EN_SUBJECTS: EnSubject[] = [
  { id: 'i', en: 'I', ja: '私は', third: false, ms: 'saya' },
  { id: 'she', en: 'She', ja: '彼女は', third: true, ms: 'dia' },
  { id: 'he', en: 'He', ja: '彼は', third: true, ms: 'dia' },
  { id: 'we', en: 'We', ja: '私たちは', third: false, ms: 'kami' },
  { id: 'they', en: 'They', ja: '彼らは', third: false, ms: 'mereka' },
];
export const enSubject = (id: EnSubjectId): EnSubject => EN_SUBJECTS.find((s) => s.id === id)!;

/** A form of a part: the tense or the count. */
export type EnForm =
  | 'past' | 'past-neg' | 'simple' | 'cont' | 'going'
  | 'already' | 'yet' | 'just' | 'ever' | 'never'
  | 'f-0' | 'f-1' | 'f-2' | 'f-3' | 'f-4' | 'f-5' | 'f-6' | 'f-7';

/** The forms of each part, in explorer order (the slider walks along them). */
export const EN_PART_FORMS: Record<EnPart, EnForm[]> = {
  past: ['past', 'past-neg'],
  now: ['simple', 'cont'],
  future: ['going'],
  perfect: ['already', 'just', 'yet', 'ever', 'never'],
  often: ['f-0', 'f-1', 'f-2', 'f-3', 'f-4', 'f-5', 'f-6', 'f-7'],
  when: ['past', 'cont', 'going', 'simple'],
};

/**
 * Which activities make a natural English sentence in each form (the Malay drill's slots do not carry over: Malay «sudah makan»
 * is everyday, English «I ate yesterday» is odd). Curated by hand; the unit test reads every line.
 */
const FORM_ACTS: Record<EnForm, string[]> = {
  past: ['mandi', 'sampai', 'balik', 'datang', 'masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'past-neg': ['mandi', 'masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  simple: ['mandi', 'masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  // «I am going out now» means about to leave (and 出かけています would say «is out»), so «go out» has no continuous line.
  cont: ['mandi', 'masak', 'badminton', 'golf', 'belajar', 'masakan'],
  going: ['sampai', 'balik', 'datang', 'masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan'],
  already: ['makan', 'mandi', 'sampai', 'masak'],
  just: ['makan', 'mandi', 'sampai', 'masak'],
  yet: ['makan', 'mandi', 'sampai', 'masak', 'badminton', 'golf', 'belajar', 'masakan'],
  ever: ['badminton', 'golf', 'belajar', 'masakan'],
  never: ['badminton', 'golf', 'belajar', 'masakan'],
  'f-0': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-1': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-2': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-3': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-4': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-5': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-6': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
  'f-7': ['masak', 'badminton', 'golf', 'belajar', 'jalan', 'masakan', 'awal'],
};
/** In «When?», the simple present is «every day» (f-7's line, asked as a tense, not a count). */
const WHEN_ACTS = ['masak', 'badminton', 'golf', 'belajar'];

/** The time words of «Going to» (the Malay drill's AKAN_WHEN: tomorrow, the day after tomorrow, next week). */
export const EN_GOING_WHEN: When[] = ['esok', 'lusa', 'minggu depan'];

export function enActivitiesFor(part: EnPart, form?: EnForm): Activity[] {
  const ids = part === 'when' ? WHEN_ACTS : [...new Set((form ? [form] : EN_PART_FORMS[part]).flatMap((f) => FORM_ACTS[f]))];
  return ACTIVITIES.filter((a) => ids.includes(a.id));
}
/** Does an activity take a form in a part? */
export const enTakes = (part: EnPart, form: EnForm, actId: string): boolean =>
  part === 'when' ? WHEN_ACTS.includes(actId) && EN_PART_FORMS.when.includes(form) : EN_PART_FORMS[part].includes(form) && FORM_ACTS[form].includes(actId);

/** Subjects that make a natural sentence with an activity (the Malay drill's list: «dia» is she and he). */
export function enSubjectsFor(a: Activity): EnSubject[] {
  return a.subjects ? EN_SUBJECTS.filter((s) => a.subjects!.includes(s.ms)) : EN_SUBJECTS;
}

// ---------------------------------------------------------------- sentences

export interface EnSentence {
  part: EnPart;
  form: EnForm;
  subject: EnSubjectId;
  act: string;
  when?: When;
  reading: Reading;
  /** Japanese meaning (draft). */
  ja: string;
  shown: KalaShown;
  /** A «form» question: the sentence with one word gapped, the word, and wrong single words (never whole wrong sentences). */
  gaps: Gap[];
}
export interface Gap {
  /** The sentence with «___» for the word. */
  text: string;
  answer: string;
  wrong: string[];
  /** What the gap tests: the verb form, the helper verb (am / is / are, have / has) or the time word. */
  kind: 'verb' | 'aux' | 'marker';
}

const COUNT_EN = ['never', 'once a week', 'twice a week', 'three times a week', 'four times a week', 'five times a week', 'six times a week', 'every day'];
export const countEn = (n: number): string => COUNT_EN[n];
export const countOfEn = (f: EnForm): number => Number(f.slice(2));

const be = (s: EnSubject) => (s.id === 'i' ? 'am' : s.third ? 'is' : 'are');
const have = (s: EnSubject) => (s.third ? 'has' : 'have');
const pres = (s: EnSubject, a: Activity) => (s.third ? a.en.s : a.en.base);
const low = (s: string) => (s === 'I' ? s : s[0].toLowerCase() + s.slice(1));
/** The spoken contraction of a subject and its helper («I am» → «I'm», «She has» → «She's»). */
const contract = (S: string, aux: string) => `${S}'${aux === 'am' ? 'm' : aux === 'are' ? 're' : aux === 'is' || aux === 'has' ? 's' : 've'}`;
const head = (phrase: string) => phrase.split(' ')[0];
const jaPast = (masu: string) => masu.replace(/ます$/, 'ました');
const jaNeg = (masu: string) => masu.replace(/ます$/, 'ません');
const jaNegPast = (masu: string) => masu.replace(/ます$/, 'ませんでした');
const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });
const uniq = (xs: string[], not: string) => [...new Set(xs)].filter((x) => x !== not);

/** The other forms of the verb's first word, as wrong single words for a gap (never the right one, never a grammatical rival). */
function verbGap(text: string, answer: string, wrong: string[]): Gap {
  return { text: text.replace(new RegExp(`\\b${answer}\\b`), '___'), answer, wrong: uniq(wrong, answer), kind: 'verb' };
}
/** am / is / are: the helper of «-ing» and «going to» (have / has has no third wrong word that is surely wrong, so it is not gapped). */
function auxGap(text: string, aux: string): Gap {
  return { text: text.replace(new RegExp(`\\b${aux}\\b`), '___'), answer: aux, wrong: uniq(['am', 'is', 'are'], aux), kind: 'aux' };
}

/**
 * One English sentence: the main line, its labelled variants, the Japanese draft, the picture and its gaps. `when` is the time
 * word of «going to» (tomorrow, the day after tomorrow, next week).
 */
export function enSentence(part: EnPart, form: EnForm, subjectId: EnSubjectId, actId: string, when?: When): EnSentence {
  const s = enSubject(subjectId);
  const a = activity(actId);
  const S = s.en;
  const v = a.en;
  const base = { part, form, subject: subjectId, act: actId } as const;
  const H = { base: head(v.base), s: head(v.s), past: head(v.past), pp: head(v.pp), ing: head(v.ing) };
  switch (form) {
    case 'past': {
      const text = `${S} ${v.past} yesterday.`;
      return {
        ...base, when: 'semalam', reading: reading(text, [{ text: `Yesterday ${low(S)} ${v.past}.`, label: 'also' }]), ja: `${s.ja}昨日${jaPast(a.ja.masu)}。`,
        shown: { kind: 'line', mark: 'day', when: 'semalam', act: actId },
        gaps: [verbGap(text, H.past, [H.base, H.ing, H.pp, H.s])],
      };
    }
    case 'past-neg': {
      const text = `${S} didn't ${v.base} yesterday.`;
      return {
        ...base, when: 'semalam', reading: reading(text, [{ text: `${S} did not ${v.base} yesterday.`, label: 'formal' }]), ja: `${s.ja}昨日${jaNegPast(a.ja.masu)}。`,
        shown: { kind: 'line', mark: 'dayno', when: 'semalam', act: actId },
        gaps: [verbGap(text, H.base, [H.past, H.ing, H.s])],
      };
    }
    case 'simple': {
      const text = `${S} ${pres(s, a)} every day.`;
      // A wrong word may not make a grammatical rival: «She cooked every day» is fine English, so the past is never offered.
      const wrong = s.third ? [H.base, H.ing] : [H.s, H.ing];
      if (H.pp !== H.past) wrong.push(H.pp);
      return {
        ...base, reading: reading(text), ja: `${s.ja}毎日${a.ja.masu}。`, shown: { kind: 'week', count: 7, act: actId },
        gaps: [verbGap(text, s.third ? H.s : H.base, wrong)],
      };
    }
    case 'cont': {
      const text = `${S} ${be(s)} ${v.ing} now.`;
      // «I am cooked» is grammatical (passive), so only the base and -s forms are wrong words.
      return {
        ...base, when: 'sekarang', reading: reading(text, [{ text: `${contract(S, be(s))} ${v.ing} now.`, label: 'spoken' }]), ja: `${s.ja}今${a.ja.te}います。`,
        shown: { kind: 'line', mark: 'now', when: 'sekarang', act: actId },
        gaps: [verbGap(text, H.ing, [H.base, H.s]), auxGap(text, be(s))],
      };
    }
    case 'going': {
      const w = when ?? 'esok';
      const W = WHEN[w];
      const text = `${S} ${be(s)} going to ${v.base} ${W.en}.`;
      return {
        ...base, when: w,
        reading: reading(text, [{ text: `${contract(S, be(s))} going to ${v.base} ${W.en}.`, label: 'spoken' }, { text: `${S} will ${v.base} ${W.en}.`, label: 'also' }]),
        ja: `${s.ja}${W.ja}${a.ja.masu}。`, shown: { kind: 'line', mark: 'future', when: w, act: actId },
        gaps: [goingGap(text, H), auxGap(text, be(s))],
      };
    }
    case 'already': {
      const text = `${S} ${have(s)} already ${v.pp}.`;
      return {
        ...base, reading: reading(text, [{ text: `${contract(S, have(s))} already ${v.pp}.`, label: 'spoken' }, { text: `${S} ${have(s)} ${v.pp} already.`, label: 'also' }]),
        ja: `${s.ja}もう${jaPast(a.ja.masu)}。`, shown: { kind: 'line', mark: 'done', act: actId },
        gaps: [verbGap(text, H.pp, ppWrong(H)), { text: text.replace(' already ', ' ___ '), answer: 'already', wrong: ['yet', 'ago'], kind: 'marker' }],
      };
    }
    case 'just': {
      const text = `${S} ${have(s)} just ${v.pp}.`;
      return {
        ...base, reading: reading(text, [{ text: `${contract(S, have(s))} just ${v.pp}.`, label: 'spoken' }]),
        ja: `${s.ja}${a.ja.ta}ばかりです。`, shown: { kind: 'line', mark: 'just', act: actId },
        gaps: [verbGap(text, H.pp, ppWrong(H)), { text: text.replace(' just ', ' ___ '), answer: 'just', wrong: ['yet', 'ago'], kind: 'marker' }],
      };
    }
    case 'yet': {
      const neg = `${have(s)}n't`;
      const text = `${S} ${neg} ${v.pp} yet.`;
      return {
        ...base, reading: reading(text, [{ text: `${S} ${have(s)} not ${v.pp} yet.`, label: 'formal' }]),
        ja: `${s.ja}まだ${a.ja.te}いません。`, shown: { kind: 'line', mark: 'notyet', act: actId },
        gaps: [verbGap(text, H.pp, ppWrong(H)), { text: text.replace(/ yet\.$/, ' ___.'), answer: 'yet', wrong: ['already', 'ago'], kind: 'marker' }],
      };
    }
    case 'ever': {
      const text = `${S} ${have(s)} ${v.pp} before.`;
      return {
        ...base, reading: reading(text, [{ text: `${contract(S, have(s))} ${v.pp} before.`, label: 'spoken' }]),
        ja: `${s.ja}${a.ja.ta}ことがあります。`, shown: { kind: 'line', mark: 'ever', act: actId },
        gaps: [verbGap(text, H.pp, ppWrong(H)), { text: text.replace(/ before\.$/, ' ___.'), answer: 'before', wrong: ['ago', 'yet'], kind: 'marker' }],
      };
    }
    case 'never': {
      const text = `${S} ${have(s)} never ${v.pp}.`;
      return {
        ...base, reading: reading(text, [{ text: `${contract(S, have(s))} never ${v.pp}.`, label: 'spoken' }]),
        ja: `${s.ja}${a.ja.ta}ことがありません。`, shown: { kind: 'line', mark: 'never', act: actId },
        // «I have ever played golf» is a common learner slip: «ever» goes in questions, «never» in the statement.
        gaps: [verbGap(text, H.pp, ppWrong(H)), { text: text.replace(' never ', ' ___ '), answer: 'never', wrong: ['ever', 'yet'], kind: 'marker' }],
      };
    }
    default: {
      const n = countOfEn(form);
      const shown: KalaShown = { kind: 'week', count: n, act: actId };
      // The verb after «never» and before a count is the plain present: -s for she and he.
      const wrong = s.third ? [H.base, H.ing] : [H.s, H.ing];
      const answer = s.third ? H.s : H.base;
      if (n === 0) {
        const text = `${S} never ${pres(s, a)}.`;
        return { ...base, reading: reading(text), ja: `${s.ja}まったく${jaNeg(a.ja.masu)}。`, shown, gaps: [verbGap(text, answer, wrong)] };
      }
      const text = `${S} ${pres(s, a)} ${COUNT_EN[n]}.`;
      const also: Reading['variants'] = n === 2 ? [{ text: `${S} ${pres(s, a)} two times a week.`, label: 'also' }] : [];
      return { ...base, reading: reading(text, also), ja: `${s.ja}${n === 7 ? '毎日' : `週に${n}回`}${a.ja.masu}。`, shown, gaps: [verbGap(text, answer, wrong)] };
    }
  }
}

/** «She is going to ___ tomorrow.»: the plain verb after «to» («going to cooking», «going to cooked» are wrong). */
function goingGap(text: string, H: Record<'base' | 's' | 'past' | 'pp' | 'ing', string>): Gap {
  return { text: text.replace(new RegExp(`going to ${H.base}\\b`), 'going to ___'), answer: H.base, wrong: uniq([H.ing, H.past, H.s], H.base), kind: 'verb' };
}
/** After «have» the past participle: the base, the -ing form and (where it differs, «have ate») the past are wrong. */
function ppWrong(H: Record<'base' | 's' | 'past' | 'pp' | 'ing', string>): string[] {
  return uniq([H.past !== H.pp ? H.past : H.base, H.base, H.ing], H.pp);
}

/** Every sentence of a part, in form order. */
export function enPartSentences(part: EnPart): EnSentence[] {
  const out: EnSentence[] = [];
  for (const f of EN_PART_FORMS[part])
    for (const a of enActivitiesFor(part, part === 'when' ? undefined : f))
      for (const s of enSubjectsFor(a)) {
        if (f === 'going') for (const w of part === 'when' ? (['esok'] as When[]) : EN_GOING_WHEN) out.push(enSentence(part, f, s.id, a.id, w));
        else out.push(enSentence(part, f, s.id, a.id));
      }
  return out;
}
export const allEnSentences = (): EnSentence[] => EN_PARTS.flatMap(enPartSentences);

// ---------------------------------------------------------------- the approximate frequency words (explorer only)

/**
 * The English frequency adverb that roughly fits a count per week, mirroring Sam's Malay scale (4 Dec 2026): 7 and 6 always,
 * 5 and 4 usually, 3 to 1 sometimes, 0 none (never is exact). «rarely» is about once a month or less, so no count of days in a
 * week maps to it. Approximate, never graded; adverbs go before the main verb.
 */
export const EN_APPROX: Record<number, string | null> = { 0: null, 1: 'sometimes', 2: 'sometimes', 3: 'sometimes', 4: 'usually', 5: 'usually', 6: 'always', 7: 'always' };
export interface EnRung { word: string; pct: string; ja: string; explain?: string }
export const EN_LADDER: EnRung[] = [
  { word: 'always', pct: '~100%', ja: 'いつも' },
  { word: 'usually', pct: '~80%', ja: 'たいてい' },
  { word: 'sometimes', pct: '~40%', ja: 'ときどき' },
  { word: 'rarely', pct: '~10%', ja: 'めったに〜ない', explain: 'about once a month or less / 月に1回くらい以下' },
  { word: 'never', pct: '0%', ja: '一度も〜ない' },
];
export const enRungOf = (n: number): string | null => EN_APPROX[n] ?? (n === 0 ? 'never' : null);
export function enApproxSentence(n: number, subjectId: EnSubjectId, actId: string): { word: string; text: string; ja: string } | null {
  const word = EN_APPROX[n];
  if (!word) return null;
  const s = enSubject(subjectId);
  const a = activity(actId);
  const ja = { always: 'いつも', usually: 'たいてい', sometimes: 'ときどき' }[word]!;
  return { word, text: `${s.en} ${word} ${pres(s, a)}.`, ja: `${s.ja}${ja}${a.ja.masu}。` };
}

// ---------------------------------------------------------------- questions

/** What an option shows: a picture (timeline, week strip) or English text. */
export type EnShown = Exclude<KalaShown, { kind: 'ms' }> | { kind: 'en'; text: string };

export interface EnQuestion {
  part: EnPart;
  /** read: see the picture, pick the sentence. pick: read the sentence, pick the picture. build: tiles. form: fill the gap with one word. */
  dir: 'read' | 'pick' | 'build' | 'form';
  shown: EnShown;
  /** form: the gapped sentence, shown under the picture. */
  gapText?: string;
  options: EnShown[];
  answer: number;
  reading: Reading;
  ja: string;
  blocks?: string[];
  tilesAnswer?: string[];
  act: string;
  form: EnForm;
}

const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const key = (s: EnShown | KalaShown) => JSON.stringify(s);
const words = (text: string) => text.replace(/[.?!,]/g, '').split(' ');
const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' ');

function choose(rng: Rng, right: EnShown, wrong: EnShown[], max = 3): { options: EnShown[]; answer: number } {
  const seen = new Set([key(right)]);
  const picked: EnShown[] = [];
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

/** The forms a sentence's wrong options come from: the part's own forms, then the neighbours that a learner mixes up with them. */
const RIVALS: Record<EnPart, Array<[EnPart, EnForm]>> = {
  past: [['past', 'past-neg'], ['now', 'cont'], ['future', 'going'], ['now', 'simple'], ['past', 'past'], ['perfect', 'just'], ['perfect', 'already']],
  now: [['now', 'simple'], ['now', 'cont'], ['past', 'past'], ['future', 'going'], ['often', 'f-0']],
  future: [['future', 'going'], ['past', 'past'], ['now', 'cont']],
  perfect: [['perfect', 'already'], ['perfect', 'just'], ['perfect', 'yet'], ['perfect', 'ever'], ['perfect', 'never'], ['past', 'past']],
  often: [],
  when: [['when', 'past'], ['when', 'cont'], ['when', 'going'], ['when', 'simple']],
};

/** Wrong sentences for a question: listed, same person and activity, a different picture. */
function wrongFor(s: EnSentence, rng: Rng): EnSentence[] {
  const out: EnSentence[] = [];
  const add = (part: EnPart, f: EnForm, when?: When) => {
    if (!enTakes(part, f, s.act)) return;
    const w = enSentence(part, f, s.subject, s.act, f === 'going' ? when ?? 'esok' : undefined);
    if (key(w.shown) === key(s.shown)) return;
    if (out.some((o) => key(o.shown) === key(w.shown))) return;
    out.push(w);
  };
  if (s.part === 'often') {
    const n = countOfEn(s.form);
    const all = [7, 0, 1, 2, 3, 4, 5, 6].filter((k) => k !== n);
    const near = [n - 1, n + 1].filter((k) => all.includes(k));
    for (const k of [...new Set([...near, ...shuffled(rng, all)])]) add('often', `f-${k}` as EnForm);
    return out;
  }
  if (s.form === 'going' && s.part === 'future') for (const w of shuffled(rng, EN_GOING_WHEN)) add('future', 'going', w);
  // «When?» keeps one line per time: going to … tomorrow.
  for (const [p, f] of shuffled(rng, RIVALS[s.part])) add(p, f, s.part === 'when' ? 'esok' : pick(rng, EN_GOING_WHEN));
  // A verb with few forms (go home: past and going to only) still gets two wrong pictures: going to at the other times.
  if (out.length < 2 && s.part !== 'when') for (const w of shuffled(rng, EN_GOING_WHEN)) add('future', 'going', w);
  return out;
}

/** Decoy tiles: a wrong form of a word in the sentence (never «will», which would build a right «Also said» line). */
function decoysFor(s: EnSentence): string[] {
  const a = activity(s.act);
  const H = { base: head(a.en.base), s: head(a.en.s), past: head(a.en.past), pp: head(a.en.pp), ing: head(a.en.ing) };
  const w = words(s.reading.text).map((x) => x.toLowerCase());
  const table: Record<string, string[]> = {
    am: ['is', 'are'], is: ['are', 'am'], are: ['is', 'am'], have: ['has'], has: ['have'], "haven't": ["hasn't"], "hasn't": ["haven't"],
    already: ['yet'], yet: ['already'], just: ['yet'], never: ['ever'], before: ['ago'], "didn't": ["don't"], yesterday: ['tomorrow'], now: ['yesterday'],
    once: ['one'], twice: ['two'],
  };
  const out: string[] = [];
  const verb = (() => {
    switch (s.form) {
      case 'past': return [H.base, H.ing];
      case 'past-neg': return [H.past];
      case 'cont': return [H.base];
      case 'going': return [H.ing];
      case 'simple': return [s.subject === 'she' || s.subject === 'he' ? H.base : H.s];
      default: return s.part === 'perfect' ? [H.past !== H.pp ? H.past : H.base] : [enSubject(s.subject).third ? H.base : H.s];
    }
  })();
  for (const d of verb) if (!w.includes(d.toLowerCase())) out.push(d);
  for (const x of w) for (const d of table[x] ?? []) if (!w.includes(d) && !out.includes(d)) out.push(d);
  return out.slice(0, 2);
}

function buildQ(s: EnSentence, rng: Rng): EnQuestion {
  const w = words(s.reading.text);
  return { part: s.part, form: s.form, dir: 'build', shown: s.shown as EnShown, options: [], answer: -1, reading: s.reading, ja: s.ja, blocks: shuffled(rng, [...w, ...decoysFor(s)]), tilesAnswer: w, act: s.act };
}

/** Does a built answer match? Any accepted form counts (case and full stop ignored). */
export function enBuildMatches(q: EnQuestion, built: string[]): boolean {
  const b = normal(built.join(' '));
  return accepted(q.reading).some((r) => normal(r) === b);
}

function readQ(s: EnSentence, rng: Rng, wrong: EnSentence[]): EnQuestion {
  const bad = new Set(accepted(s.reading).map(normal));
  const { options, answer } = choose(rng, { kind: 'en', text: s.reading.text }, wrong.filter((w) => !bad.has(normal(w.reading.text))).map((w) => ({ kind: 'en', text: w.reading.text })));
  return { part: s.part, form: s.form, dir: 'read', shown: s.shown as EnShown, options, answer, reading: s.reading, ja: s.ja, act: s.act };
}
function pickQ(s: EnSentence, rng: Rng, wrong: EnSentence[]): EnQuestion {
  const { options, answer } = choose(rng, s.shown as EnShown, wrong.map((w) => w.shown as EnShown));
  return { part: s.part, form: s.form, dir: 'pick', shown: { kind: 'en', text: s.reading.text }, options, answer, reading: s.reading, ja: s.ja, act: s.act };
}
function formQ(s: EnSentence, rng: Rng): EnQuestion {
  const g = pick(rng, s.gaps);
  const opts = shuffled(rng, [g.answer, ...shuffled(rng, g.wrong).slice(0, 3)]);
  return {
    part: s.part, form: s.form, dir: 'form', shown: s.shown as EnShown, gapText: g.text, options: opts.map((text) => ({ kind: 'en', text })),
    answer: opts.indexOf(g.answer), reading: s.reading, ja: s.ja, act: s.act,
  };
}

export function enRandomSentence(part: EnPart, rng: Rng): EnSentence {
  return pick(rng, enPartSentences(part));
}

export function enSentenceQuestion(s: EnSentence, dir: EnQuestion['dir'], rng: Rng = Math.random): EnQuestion {
  if (dir === 'build') return buildQ(s, rng);
  if (dir === 'form') return formQ(s, rng);
  const wrong = wrongFor(s, rng);
  return dir === 'pick' ? pickQ(s, rng, wrong) : readQ(s, rng, wrong);
}

/** One round of a part: 8 questions, read and pick, two «form» (one word) and one build. */
export function enRound(part: EnPart, rng: Rng = Math.random, size = 8): EnQuestion[] {
  const dirs: EnQuestion['dir'][] = ['read', 'form', 'pick', 'read', 'build', 'form', 'pick', 'read'];
  const out: EnQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 10; i++) {
    const q = enSentenceQuestion(enRandomSentence(part, rng), dirs[out.length % dirs.length], rng);
    const k = `${q.dir}|${q.reading.text}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

/** Every English string a question can show or speak. */
export function enQuestionStrings(q: EnQuestion): string[] {
  const out = [...accepted(q.reading)];
  if (q.shown.kind === 'en') out.push(q.shown.text);
  if (q.gapText) out.push(q.gapText);
  for (const o of q.options) if (o.kind === 'en') out.push(o.text);
  if (q.blocks) out.push(q.blocks.join(' '));
  return out;
}

/** The mistake-log item ID of a question: one per part and right answer (kala:en:…), apart from the Malay drill's. */
export function enKalaItem(q: EnQuestion): string {
  return `kala:en:${q.part}:${q.reading.text}`;
}

// ---------------------------------------------------------------- Hanashishou (English Focus)

/**
 * Hanashishou's English work on the same ground, checked in Hanashishou at 7f07493 (content/focus/tenses.json,
 * content/focus/lessons/tenses-lesson.json, content/focus/talk.json): the tenses Focus pack's band 2 topics «pp_ps» (present
 * perfect against past simple) and «plans» (future plans), the Tenses lesson, and the «intro-company» talk (present simple for
 * routines). Hanashishou has no band 1 item and no frequency item yet, so «How often?» has none.
 */
export type EnHsLink = { kind: 'focus'; pack: string; topic: string; band: number } | { kind: 'lesson'; id: string } | { kind: 'talk'; id: string };
export const EN_HS: Record<EnPart, EnHsLink[]> = {
  past: [{ kind: 'focus', pack: 'tenses', topic: 'pp_ps', band: 2 }, { kind: 'lesson', id: 'tenses-lesson' }],
  now: [{ kind: 'lesson', id: 'tenses-lesson' }, { kind: 'talk', id: 'intro-company' }],
  future: [{ kind: 'focus', pack: 'tenses', topic: 'plans', band: 2 }, { kind: 'lesson', id: 'tenses-lesson' }],
  perfect: [{ kind: 'focus', pack: 'tenses', topic: 'pp_ps', band: 2 }, { kind: 'lesson', id: 'tenses-lesson' }],
  often: [],
  when: [{ kind: 'lesson', id: 'tenses-lesson' }, { kind: 'focus', pack: 'tenses', topic: 'plans', band: 2 }],
};
/** The concept each part belongs to in content/concepts/concepts.json. */
export const EN_HS_CONCEPT: Record<EnPart, string> = { past: 'tense-aspect', now: 'tense-aspect', future: 'tense-aspect', perfect: 'tense-aspect', often: 'frequency', when: 'time-dates' };

/**
 * A Hanashishou link from an English part: the Focus round (mode = band, topic), the lesson (target=en, which Hanashishou
 * confirms first) or the talk, with from / concept / back for its «← Kata-Kata» chip (back is #/kala/en/<part>, which
 * Hanashishou's allowlist accepts). Pure; `base` ends with a slash.
 */
export function enHsUrl(base: string, l: EnHsLink, part: EnPart): string {
  const q = new URLSearchParams();
  let path: string;
  if (l.kind === 'focus') {
    path = `/focus/${encodeURIComponent(l.pack)}`;
    q.set('mode', String(l.band));
    q.set('topic', l.topic);
  } else if (l.kind === 'lesson') {
    path = `/focus/lesson/${encodeURIComponent(l.id)}`;
    q.set('target', 'en');
  } else path = `/focus/talk/${encodeURIComponent(l.id)}`;
  q.set('from', 'katakata');
  q.set('concept', EN_HS_CONCEPT[part]);
  q.set('back', `#/kala/en/${part}`);
  return `${base}#${path}?${q.toString()}`;
}
