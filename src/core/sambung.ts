// Sebab & Kalau (つなぎ言葉): a practice drill for Malay linking words, Level 1 (A1), chapters 4 to 7.
// Pure generators like banding.ts and kala.ts (no DOM), so every sentence the drill can show is unit-tested
// (tests/unit/sambung.test.ts runs the stage checker over all of them, each part at its own chapter).
//
// Spec: the Kata-Kata × Hanashishou concept-ladder plan (3 Dec 2026), phase F8 and the linking ladder in section A.3
// (ms A1: g:c04-g08, g:c05-g03, g:c05-g05, g:c07-g04, g:c07-g05), built the way Lebih & Paling and Sudah & Selalu were.
// What each chapter teaches, per Guru content/guru/ms/c04, c05, c07 and the Kelas frames:
//   c04 g08         «sebelum» and «selepas» before a verb or a noun: «Saya baca buku sebelum tidur», «Selepas kerja, saya main
//                   badminton», «Sebelum tidur, saya mandi», «Selepas mesyuarat, saya makan». No Kelas frame of its own.
//   c05 g05 / f06   «Kenapa / Mengapa / Apa sebab …? Sebab / Kerana …»: the reason follows the word (Japanese puts it first).
//   c05 g03 / f02   «Bagaimana rasa …? Sedap, tetapi pedas.»: «tetapi» joins two ideas that pull against each other;
//                   spoken «tapi» (the c05 card «tetapi / tapi»).
//   c07 g04 / f03   a route is short steps joined by «kemudian»: «Jalan terus, kemudian belok kanan di lampu isyarat»;
//                   g06: «Saya naik kereta api, kemudian jalan kaki».
//   c07 g05         «kalau» (if) starts a condition: «Kalau jauh, naik teksi»; dialogue s11 «Lebih kurang dua puluh minit,
//                   kalau tidak sesak».
// Each part is checked at the chapter its linker is taught (4, 5, 5, 7, 7), so «kemudian» never appears in the chapter 4
// part, and the chapter 7 parts may use everything before.
//
// The drill never checks a sentence against a list of right answers: every sentence is a claim about a picture (a strip of
// steps, a reason and what it led to, a 👍/👎 pair, a route, a condition fork), and an option is right exactly when its
// claim is true of the picture. So «Saya makan sebelum tidur» and «Saya tidur selepas makan» are never marked wrong against
// each other, and a sentence built from tiles is right when it says anything true of the picture.
//
// Every Malay word comes from a closed list below, each with its ledger row (content/ledger/malay-ledger.csv): core Kelas
// rows placed at the part's chapter or earlier (not «ChN (extension)», not Dunia-only). The English and Japanese meanings
// are drafts (Japanese ja_review: pending).

import { accepted, type Reading, type Rng } from './nombor';

export type { Reading, Rng } from './nombor';

/** Japanese in this drill is a draft until a native speaker has read it. */
export const SAMBUNG_JA_REVIEW = 'pending';
/** Level 1 ends at chapter 7 (A1): the last linker, «kalau», is taught there. */
export const SAMBUNG_CHAPTER = 7;

export type SambungPart = 'sebelum' | 'sebab' | 'tetapi' | 'kemudian' | 'kalau';
export const SAMBUNG_PARTS: SambungPart[] = ['sebelum', 'sebab', 'tetapi', 'kemudian', 'kalau'];

/** The chapter a part's linker is taught: the stage checker runs each part's strings at this chapter. */
export const PART_CHAPTER: Record<SambungPart, number> = { sebelum: 4, sebab: 5, tetapi: 5, kemudian: 7, kalau: 7 };

/** Part titles (Malay). Every word is a ledger row placed at the part's chapter or earlier. */
export const SAMBUNG_PART_MS: Record<SambungPart, string> = {
  sebelum: 'Sebelum / Selepas',
  sebab: 'Sebab / Kerana',
  tetapi: 'Tetapi',
  kemudian: 'Kemudian',
  kalau: 'Kalau',
};
export const SAMBUNG_PART_ICON: Record<SambungPart, string> = { sebelum: '⏮️', sebab: '💡', tetapi: '👍', kemudian: '➡️', kalau: '🔀' };
/** The group a part belongs to (time order, reason, contrast, condition). */
export const PART_GROUP: Record<SambungPart, 'order' | 'reason' | 'contrast' | 'condition'> = {
  sebelum: 'order', sebab: 'reason', tetapi: 'contrast', kemudian: 'order', kalau: 'condition',
};

/** The Guru grammar points and Kelas frames each part drills (for the report, the Guru links and the tests). */
export const PART_SOURCES: Record<SambungPart, { points: string[]; frames: string[] }> = {
  sebelum: { points: ['ms-c04-g08'], frames: [] },
  sebab: { points: ['ms-c05-g05'], frames: ['ms-c05-f06'] },
  tetapi: { points: ['ms-c05-g03'], frames: ['ms-c05-f02'] },
  kemudian: { points: ['ms-c07-g04'], frames: ['ms-c07-f03'] },
  kalau: { points: ['ms-c07-g05'], frames: ['ms-c07-f05'] },
};

// ---------------------------------------------------------------- closed word lists

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });

export type SubjId = 'saya' | 'dia' | 'kita';
export interface Subject {
  id: SubjId;
  ms: string;
  ledger: string;
  /** English subject, its "be" and whether the verb takes -s. */
  en: string;
  enBe: string;
  third: boolean;
  ja: string;
}
export const SUBJECTS: Record<SubjId, Subject> = {
  saya: { id: 'saya', ms: 'saya', ledger: 'L-0036', en: 'I', enBe: "I'm", third: false, ja: '私は' },
  dia: { id: 'dia', ms: 'dia', ledger: 'L-0042', en: 'he/she', enBe: 'he/she is', third: true, ja: '彼（彼女）は' },
  // Level 2 only (sambung2.ts): «Kita berjalan sambil bercakap.» (Kelas c14 scenario: «Kita boleh bercakap sambil berjalan.»).
  kita: { id: 'kita', ms: 'kita', ledger: 'L-0045', en: 'we', enBe: "we're", third: false, ja: '私たちは' },
};
export const SUBJ_ORDER: SubjId[] = ['saya', 'dia'];
/** The listener in a question («Bila awak mandi?», «Kenapa awak tidur?»). */
export const AWAK = { ms: 'awak', ledger: 'L-0038' };

/** An activity in a sequence: what follows the subject (clause) and what follows «sebelum» / «selepas» (after). */
export interface Act {
  id: string;
  clause: string;
  after: string;
  ledger: string[];
  icon: string;
  /** The chapter of its newest word (4: the chapter 4 part may use it; 7: only the chapter 7 part). */
  chapter: number;
  en: { base: string; s: string; /** after "before / after" (a noun phrase); verbs say the subject again: "before I sleep". */ after?: string; /** Level 2, after «sambil» (while …): "reading the newspaper". */ ing?: string };
  /** Japanese drafts: polite (〜ます), te-form (〜て), before 前に (dictionary form, or 〜の), before 後で (〜た, or 〜の); Level 2: 〜ながら. */
  ja: { masu: string; te: string; pre: string; post: string; nagara?: string };
}

const act = (id: string, clause: string, ledger: string[], icon: string, chapter: number, en: Act['en'], ja: Act['ja'], after = clause): Act => ({ id, clause, after, ledger, icon, chapter, en, ja });

export const ACTS: Act[] = [
  act('makan', 'makan', ['L-0197'], '🍽️', 4, { base: 'eat', s: 'eats', ing: 'eating' }, { masu: '食べます', te: '食べて', pre: '食べる', post: '食べた', nagara: '食べながら' }),
  act('mandi', 'mandi', ['L-0200'], '🚿', 4, { base: 'shower', s: 'showers' }, { masu: 'シャワーを浴びます', te: 'シャワーを浴びて', pre: 'シャワーを浴びる', post: 'シャワーを浴びた' }),
  act('tidur', 'tidur', ['L-0199'], '😴', 4, { base: 'go to bed', s: 'goes to bed' }, { masu: '寝ます', te: '寝て', pre: '寝る', post: '寝た' }),
  act('bangun', 'bangun', ['L-0550'], '⏰', 4, { base: 'get up', s: 'gets up' }, { masu: '起きます', te: '起きて', pre: '起きる', post: '起きた' }),
  act('kerja', 'pergi kerja', ['L-0201', 'L-0065'], '💼', 4, { base: 'go to work', s: 'goes to work' }, { masu: '仕事に行きます', te: '仕事に行って', pre: '仕事に行く', post: '仕事に行った' }),
  act('balik', 'balik rumah', ['L-0202', 'L-0070'], '🏠', 4, { base: 'go home', s: 'goes home' }, { masu: '家に帰ります', te: '家に帰って', pre: '家に帰る', post: '家に帰った' }),
  act('badminton', 'main badminton', ['L-0074', 'L-0968'], '🏸', 4, { base: 'play badminton', s: 'plays badminton' }, { masu: 'バドミントンをします', te: 'バドミントンをして', pre: 'バドミントンをする', post: 'バドミントンをした' }),
  act('belajar', 'belajar', ['L-0069'], '📚', 4, { base: 'study', s: 'studies' }, { masu: '勉強します', te: '勉強して', pre: '勉強する', post: '勉強した' }),
  act('mesyuarat', 'ada mesyuarat', ['L-0057', 'L-0208'], '👥', 4, { base: 'have a meeting', s: 'has a meeting', after: 'the meeting' }, { masu: '会議があります', te: '会議があって', pre: '会議の', post: '会議の' }, 'mesyuarat'),
  act('kelas', 'ada kelas', ['L-0057', 'L-0987'], '🧑‍🏫', 4, { base: 'have class', s: 'has class', after: 'class' }, { masu: '授業があります', te: '授業があって', pre: '授業の', post: '授業の' }, 'kelas'),
  // Chapter 7: getting about (g06: «Saya naik kereta api, kemudian jalan kaki.»).
  act('keretaapi', 'naik kereta api', ['L-0323', 'L-0340'], '🚆', 7, { base: 'take the train', s: 'takes the train' }, { masu: '電車に乗ります', te: '電車に乗って', pre: '電車に乗る', post: '電車に乗った' }),
  act('bas', 'naik bas', ['L-0323', 'L-0339'], '🚌', 7, { base: 'take the bus', s: 'takes the bus' }, { masu: 'バスに乗ります', te: 'バスに乗って', pre: 'バスに乗る', post: 'バスに乗った' }),
  act('teksi', 'naik teksi', ['L-0323', 'L-0339'], '🚕', 7, { base: 'take a taxi', s: 'takes a taxi' }, { masu: 'タクシーに乗ります', te: 'タクシーに乗って', pre: 'タクシーに乗る', post: 'タクシーに乗った' }),
  act('kaki', 'jalan kaki', ['L-0322'], '🚶', 7, { base: 'walk', s: 'walks' }, { masu: '歩きます', te: '歩いて', pre: '歩く', post: '歩いた' }),
  act('turun', 'turun di stesen', ['L-0324', 'L-0053', 'L-0295'], '🚉', 7, { base: 'get off at the station', s: 'gets off at the station' }, { masu: '駅で降ります', te: '駅で降りて', pre: '駅で降りる', post: '駅で降りた' }),
  // Level 2 only (sambung2.ts, chapter 14 «sambil», Guru ms-c14-g06, frame ms-c14-f05 «Dia makan sambil membaca surat khabar.»):
  // ber- verbs from chapter 10 and meN- verbs from chapter 11. Their chapter keeps them out of every Level 1 part.
  act('baca', 'membaca surat khabar', ['L-1124', 'L-0369'], '📰', 11, { base: 'read the newspaper', s: 'reads the newspaper', ing: 'reading the newspaper' }, { masu: '新聞を読みます', te: '新聞を読んで', pre: '新聞を読む', post: '新聞を読んだ', nagara: '新聞を読みながら' }),
  act('buku', 'membaca buku', ['L-1124', 'L-0487'], '📖', 11, { base: 'read a book', s: 'reads a book', ing: 'reading a book' }, { masu: '本を読みます', te: '本を読んで', pre: '本を読む', post: '本を読んだ', nagara: '本を読みながら' }),
  act('minumteh', 'minum teh', ['L-0198', 'L-0261'], '🍵', 11, { base: 'drink tea', s: 'drinks tea', ing: 'drinking tea' }, { masu: 'お茶を飲みます', te: 'お茶を飲んで', pre: 'お茶を飲む', post: 'お茶を飲んだ', nagara: 'お茶を飲みながら' }),
  act('masak', 'memasak', ['L-1126'], '🍳', 11, { base: 'cook', s: 'cooks', ing: 'cooking' }, { masu: '料理します', te: '料理して', pre: '料理する', post: '料理した', nagara: '料理しながら' }),
  act('muzik', 'mendengar muzik', ['L-1140', 'L-1019'], '🎧', 11, { base: 'listen to music', s: 'listens to music', ing: 'listening to music' }, { masu: '音楽を聞きます', te: '音楽を聞いて', pre: '音楽を聞く', post: '音楽を聞いた', nagara: '音楽を聞きながら' }),
  act('berjalan', 'berjalan', ['L-1090'], '🚶', 10, { base: 'walk', s: 'walks', ing: 'walking' }, { masu: '歩きます', te: '歩いて', pre: '歩く', post: '歩いた', nagara: '歩きながら' }),
  act('cakap', 'bercakap', ['L-1091'], '🗣️', 10, { base: 'talk', s: 'talks', ing: 'talking' }, { masu: '話します', te: '話して', pre: '話す', post: '話した', nagara: '話しながら' }),
];
export function actOf(id: string): Act {
  const a = ACTS.find((x) => x.id === id);
  if (!a) throw new Error(`no activity ${id}`);
  return a;
}

/** Natural two-step days (first, then): the strips the sebelum part draws. Every pair is a chapter 4 routine. */
export const ORDER_PAIRS: Array<[string, string]> = [
  ['bangun', 'mandi'], ['mandi', 'makan'], ['bangun', 'makan'], ['makan', 'kerja'], ['mandi', 'kerja'], ['mesyuarat', 'makan'],
  ['makan', 'mesyuarat'], ['kelas', 'makan'], ['balik', 'mandi'], ['balik', 'makan'], ['badminton', 'mandi'], ['makan', 'tidur'],
  ['mandi', 'tidur'], ['belajar', 'tidur'], ['makan', 'belajar'],
];
/** Three-step days for the reply step («Bila awak mandi?» → «Sebelum tidur.»). */
export const ORDER_TRIPLES: Array<[string, string, string]> = [
  ['bangun', 'mandi', 'makan'], ['mandi', 'makan', 'kerja'], ['makan', 'mandi', 'tidur'], ['balik', 'makan', 'tidur'],
  ['badminton', 'mandi', 'makan'], ['makan', 'belajar', 'tidur'], ['mesyuarat', 'makan', 'balik'],
];
/** Pairs whose reversal is not a day anyone has («bangun, mandi» the other way is «mandi, then bangun»): never offered reversed. */
export const ORDER_NO_FLIP: Array<[string, string]> = [['bangun', 'mandi'], ['bangun', 'makan'], ['badminton', 'mandi'], ['turun', 'kaki']];
/** Chapter 7 strips with a subject (getting about), joined by «kemudian». */
export const KEMUDIAN_PAIRS: Array<[string, string]> = [
  ['keretaapi', 'kaki'], ['bas', 'kaki'], ['kaki', 'bas'], ['kaki', 'keretaapi'], ['turun', 'kaki'], ['turun', 'teksi'],
  ['makan', 'tidur'], ['mandi', 'kerja'], ['balik', 'makan'], ['badminton', 'mandi'],
];

/** A step of a route (chapter 7, g04): «Jalan terus», «belok kanan di lampu isyarat», «naik tangga ke tingkat dua». */
export interface Step {
  id: string;
  ms: string;
  ledger: string[];
  /** The arrow and the landmark the picture draws. */
  arrow: string;
  at?: string;
  en: string;
  ja: { te: string; end: string };
}
type Landmark = { ms: string; ledger: string[]; icon: string; en: string; ja: string };
export const LANDMARKS: Record<string, Landmark> = {
  lampu: { ms: 'lampu isyarat', ledger: ['L-0328'], icon: '🚦', en: 'the traffic lights', ja: '信号' },
  simpang: { ms: 'simpang', ledger: ['L-0327'], icon: '🔀', en: 'the junction', ja: '交差点' },
  bulatan: { ms: 'bulatan', ledger: ['L-0329'], icon: '⭕', en: 'the roundabout', ja: 'ロータリー' },
};
const turn = (dir: 'kiri' | 'kanan', lm?: string): Step => {
  const L = lm ? LANDMARKS[lm] : null;
  const side = dir === 'kiri' ? { en: 'left', ja: '左', arrow: '⬅️', id: 'L-0302' } : { en: 'right', ja: '右', arrow: '➡️', id: 'L-0303' };
  return {
    id: `${dir}${lm ? '-' + lm : ''}`,
    ms: `belok ${dir}${L ? ' di ' + L.ms : ''}`,
    ledger: ['L-0319', side.id, ...(L ? ['L-0053', ...L.ledger] : [])],
    arrow: side.arrow,
    at: L?.icon,
    en: `turn ${side.en}${L ? ' at ' + L.en : ''}`,
    ja: { te: `${L ? L.ja + 'を' : ''}${side.ja}に曲がって`, end: `${L ? L.ja + 'を' : ''}${side.ja}に曲がってください` },
  };
};
export const STEPS: Step[] = [
  { id: 'terus', ms: 'jalan terus', ledger: ['L-0321', 'L-1060'], arrow: '⬆️', en: 'go straight on', ja: { te: 'まっすぐ行って', end: 'まっすぐ行ってください' } },
  ...(['lampu', 'simpang', 'bulatan'] as const).flatMap((lm) => [turn('kiri', lm), turn('kanan', lm)]),
  { id: 'tangga', ms: 'naik tangga ke tingkat dua', ledger: ['L-0323', 'L-1061', 'L-0296', 'L-0331'], arrow: '🪜', at: '2', en: 'take the stairs up to level 2', ja: { te: '階段で2階に上がって', end: '階段で2階に上がってください' } },
  turn('kiri'),
  turn('kanan'),
];
export function stepOf(id: string): Step {
  const s = STEPS.find((x) => x.id === id);
  if (!s) throw new Error(`no step ${id}`);
  return s;
}
/** Routes the kemudian part draws (first step, then). */
export const ROUTES: Array<[string, string]> = [
  ...['lampu', 'simpang', 'bulatan'].flatMap((lm) => [['terus', `kiri-${lm}`], ['terus', `kanan-${lm}`], [`kiri-${lm}`, 'terus'], [`kanan-${lm}`, 'terus']] as Array<[string, string]>),
  ['tangga', 'kiri'], ['tangga', 'kanan'],
];
/** Places asked about in the route reply («Stesen di mana?», chapter 7 dialogue s01). */
export const PLACES: Array<{ id: string; ms: string; ledger: string[]; icon: string; en: string; ja: string }> = [
  { id: 'stesen', ms: 'stesen', ledger: ['L-0295'], icon: '🚉', en: 'the station', ja: '駅' },
  { id: 'bank', ms: 'bank', ledger: ['L-0335'], icon: '🏦', en: 'the bank', ja: '銀行' },
  { id: 'tandas', ms: 'tandas', ledger: ['L-0333'], icon: '🚻', en: 'the toilet', ja: 'トイレ' },
  { id: 'hospital', ms: 'hospital', ledger: ['L-0336'], icon: '🏥', en: 'the hospital', ja: '病院' },
];

/** Reasons (chapter 5 feelings) and what they led to: the cause pictures of the sebab part. */
export interface Reason { id: string; ms: string; ledger: string; icon: string; en: string; ja: string }
export const REASONS: Reason[] = [
  { id: 'penat', ms: 'penat', ledger: 'L-0249', icon: '😫', en: 'tired', ja: '疲れているので' },
  { id: 'lapar', ms: 'lapar', ledger: 'L-0250', icon: '🤤', en: 'hungry', ja: 'おなかがすいているので' },
  { id: 'dahaga', ms: 'dahaga', ledger: 'L-0252', icon: '🥵', en: 'thirsty', ja: 'のどがかわいているので' },
  { id: 'kenyang', ms: 'kenyang', ledger: 'L-0251', icon: '😌', en: 'full', ja: 'おなかがいっぱいなので' },
  { id: 'sakit', ms: 'sakit', ledger: 'L-0255', icon: '🤒', en: 'ill', ja: '具合が悪いので' },
  { id: 'sejuk', ms: 'sejuk', ledger: 'L-0257', icon: '🥶', en: 'cold', ja: '寒いので' },
];
export interface Outcome {
  id: string;
  ms: string;
  ledger: string[];
  icon: string;
  /** Drawn crossed out: what did not happen. */
  not?: boolean;
  en: { i: string; s3: string; q: string };
  ja: string;
  /** «Kenapa …?» in Japanese: どうして〜んですか. */
  jaQ: string;
}
export const OUTCOMES: Outcome[] = [
  { id: 'tidur', ms: 'tidur', ledger: ['L-0199'], icon: '😴', en: { i: "I'm going to bed", s3: 'he/she is going to bed', q: 'are you going to bed' }, ja: '寝ます', jaQ: '寝るんですか' },
  { id: 'makan', ms: 'makan', ledger: ['L-0197'], icon: '🍽️', en: { i: "I'm eating", s3: 'he/she is eating', q: 'are you eating' }, ja: '食べます', jaQ: '食べるんですか' },
  { id: 'air', ms: 'minum air', ledger: ['L-0198', 'L-0259'], icon: '🥤', en: { i: "I'm drinking water", s3: 'he/she is drinking water', q: 'are you drinking water' }, ja: '水を飲みます', jaQ: '水を飲むんですか' },
  { id: 'tidakmakan', ms: 'tidak makan', ledger: ['L-0030', 'L-0197'], icon: '🍽️', not: true, en: { i: "I'm not eating", s3: "he/she isn't eating", q: "aren't you eating" }, ja: '食べません', jaQ: '食べないんですか' },
  { id: 'tidakkerja', ms: 'tidak pergi kerja', ledger: ['L-0030', 'L-0201', 'L-0065'], icon: '💼', not: true, en: { i: "I'm not going to work", s3: "he/she isn't going to work", q: "aren't you going to work" }, ja: '仕事に行きません', jaQ: '仕事に行かないんですか' },
  { id: 'teh', ms: 'minum teh panas', ledger: ['L-0198', 'L-0261', 'L-0256'], icon: '☕', en: { i: "I'm drinking hot tea", s3: 'he/she is drinking hot tea', q: 'are you drinking hot tea' }, ja: '温かいお茶を飲みます', jaQ: '温かいお茶を飲むんですか' },
];
/** Which reason led to which outcome (Guru c05 g05: «Sebab saya belum lapar», «Kenapa awak marah? Sebab saya penat.»). */
export const CAUSE_PAIRS: Array<[string, string]> = [
  ['penat', 'tidur'], ['lapar', 'makan'], ['dahaga', 'air'], ['kenyang', 'tidakmakan'], ['sakit', 'tidakkerja'], ['sejuk', 'teh'],
];
/**
 * Other reasons that could lead to the same outcome but are not the one a picture shows (a judgement call, Sam to confirm):
 * the wrong answers to «Kenapa awak …?», where the question fixes the outcome. A reason never appears with an outcome it
 * cannot explain. The read and pick options use the other CAUSE_PAIRS only.
 */
export const CAUSE_ALSO: Record<string, string[]> = {
  tidur: ['sakit', 'kenyang'], makan: ['penat', 'sejuk'], air: ['sakit', 'penat'], tidakmakan: ['sakit', 'penat'], tidakkerja: ['penat', 'sejuk'], teh: ['sakit', 'penat', 'dahaga'],
};
/**
 * Level 2 only (sambung2.ts, chapter 14): «Saya lambat, jadi saya naik teksi.», «Saya berehat kerana saya penat.», the reasons
 * beside the «supaya» pictures (a reason first, or a goal after). Level 1 never draws them (CAUSE_PAIRS is unchanged).
 */
export const REASONS2: Reason[] = [{ id: 'lambat', ms: 'lambat', ledger: 'L-0207', icon: '⏰❗', en: 'late', ja: '遅れているので' }];
export const OUTCOMES2: Outcome[] = [
  { id: 'teksi', ms: 'naik teksi', ledger: ['L-0323', 'L-0339'], icon: '🚕', en: { i: "I'm taking a taxi", s3: 'he/she is taking a taxi', q: 'are you taking a taxi' }, ja: 'タクシーに乗ります', jaQ: 'タクシーに乗るんですか' },
  { id: 'berehat', ms: 'berehat', ledger: ['L-1093'], icon: '🛋️', en: { i: "I'm resting", s3: 'he/she is resting', q: 'are you resting' }, ja: '休みます', jaQ: '休むんですか' },
];
export const CAUSE_PAIRS2: Array<[string, string]> = [['lambat', 'teksi'], ['penat', 'berehat']];
export const reasonOf = (id: string): Reason => [...REASONS, ...REASONS2].find((r) => r.id === id)!;
export const outcomeOf = (id: string): Outcome => [...OUTCOMES, ...OUTCOMES2].find((o) => o.id === id)!;

/** Things to judge and the points shown about them (the 👍/👎 pairs of the tetapi part, chapter 5). */
export type Dim = 'rasa' | 'harga' | 'perisa';
export interface Prop {
  id: string;
  ms: string;
  ledger: string[];
  dim: Dim;
  /** 👍 (+1) or 👎 (-1); a prop with no polarity is never drawn (the negated flavours, used only as wrong options). */
  pol: 1 | -1 | 0;
  icon: string;
  en: string;
  ja: { kedo: string; desu: string };
}
export const PROPS: Prop[] = [
  { id: 'sedap', ms: 'sedap', ledger: ['L-0223'], dim: 'rasa', pol: 1, icon: '😋', en: 'tasty', ja: { kedo: 'おいしいけど', desu: 'おいしいです' } },
  { id: 'tidaksedap', ms: 'tidak sedap', ledger: ['L-0030', 'L-0223'], dim: 'rasa', pol: -1, icon: '🤢', en: 'not tasty', ja: { kedo: 'おいしくないけど', desu: 'おいしくないです' } },
  { id: 'murah', ms: 'murah', ledger: ['L-0122'], dim: 'harga', pol: 1, icon: '🏷️', en: 'cheap', ja: { kedo: '安いけど', desu: '安いです' } },
  { id: 'mahal', ms: 'mahal', ledger: ['L-0121'], dim: 'harga', pol: -1, icon: '🏷️', en: 'expensive', ja: { kedo: '高いけど', desu: '高いです' } },
  { id: 'pedas', ms: 'pedas', ledger: ['L-0221'], dim: 'perisa', pol: -1, icon: '🌶️', en: 'spicy', ja: { kedo: '辛いけど', desu: '辛いです' } },
  { id: 'manis', ms: 'manis', ledger: ['L-0218'], dim: 'perisa', pol: -1, icon: '🍬', en: 'sweet', ja: { kedo: '甘いけど', desu: '甘いです' } },
  { id: 'masin', ms: 'masin', ledger: ['L-0219'], dim: 'perisa', pol: -1, icon: '🧂', en: 'salty', ja: { kedo: 'しょっぱいけど', desu: 'しょっぱいです' } },
  { id: 'tidakpedas', ms: 'tidak pedas', ledger: ['L-0030', 'L-0221'], dim: 'perisa', pol: 0, icon: '', en: 'not spicy', ja: { kedo: '辛くないけど', desu: '辛くないです' } },
  { id: 'tidakmanis', ms: 'tidak manis', ledger: ['L-0030', 'L-0218'], dim: 'perisa', pol: 0, icon: '', en: 'not sweet', ja: { kedo: '甘くないけど', desu: '甘くないです' } },
  { id: 'tidakmasin', ms: 'tidak masin', ledger: ['L-0030', 'L-0219'], dim: 'perisa', pol: 0, icon: '', en: 'not salty', ja: { kedo: 'しょっぱくないけど', desu: 'しょっぱくないです' } },
];
export const propOf = (id: string): Prop => PROPS.find((p) => p.id === id)!;
/** The opposite literal: the value a wrong option says instead (sedap ↔ tidak sedap, murah ↔ mahal, pedas ↔ tidak pedas). */
export const FLIP: Record<string, string> = {
  sedap: 'tidaksedap', tidaksedap: 'sedap', murah: 'mahal', mahal: 'murah', pedas: 'tidakpedas', tidakpedas: 'pedas', manis: 'tidakmanis', tidakmanis: 'manis', masin: 'tidakmasin', tidakmasin: 'masin',
};
export interface Thing { id: string; ms: string; ledger: string[]; icon: string; flavours: string[]; price: { murah: number; mahal: number }; en: string; enBe: string; enTaste: string; ja: string }
export const THINGS: Thing[] = [
  { id: 'mi', ms: 'mi ini', ledger: ['L-0263', 'L-0985'], icon: '🍜', flavours: ['pedas', 'masin'], price: { murah: 5, mahal: 25 }, en: 'These noodles', enBe: 'are', enTaste: 'How do these noodles taste?', ja: 'この麺は' },
  { id: 'nasi', ms: 'nasi ini', ledger: ['L-0262', 'L-0985'], icon: '🍛', flavours: ['pedas', 'masin'], price: { murah: 4, mahal: 20 }, en: 'This rice', enBe: 'is', enTaste: 'How does this rice taste?', ja: 'このご飯は' },
  { id: 'kopi', ms: 'kopi ini', ledger: ['L-0261', 'L-0985'], icon: '☕', flavours: ['manis'], price: { murah: 2, mahal: 15 }, en: 'This coffee', enBe: 'is', enTaste: 'How does this coffee taste?', ja: 'このコーヒーは' },
  { id: 'teh', ms: 'teh ini', ledger: ['L-0261', 'L-0985'], icon: '🍵', flavours: ['manis'], price: { murah: 2, mahal: 12 }, en: 'This tea', enBe: 'is', enTaste: 'How does this tea taste?', ja: 'このお茶は' },
  { id: 'roti', ms: 'roti ini', ledger: ['L-0264', 'L-0985'], icon: '🍞', flavours: ['manis'], price: { murah: 2, mahal: 10 }, en: 'This bread', enBe: 'is', enTaste: 'How does this bread taste?', ja: 'このパンは' },
];
export const thingOf = (id: string): Thing => THINGS.find((t) => t.id === id)!;

/** The 👍/👎 pairs a thing can be drawn with: one good point and one bad point from different scales. */
export function evalPairs(thing: string): Array<[string, string]> {
  const T = thingOf(thing);
  const good = ['sedap', 'murah'];
  const bad = ['mahal', 'tidaksedap', ...T.flavours];
  const out: Array<[string, string]> = [];
  for (const g of good) for (const b of bad) if (propOf(g).dim !== propOf(b).dim) out.push([g, b]);
  return out;
}

/** Condition rules (chapter 7, g05): two conditions, each with its outcome. A picture is a fork with both branches. */
export interface Rule {
  id: string;
  icon: string;
  conds: Array<{ ms: string; ledger: string[]; icon: string; en: string; ja: string; /** «tidak jauh» says the same as «dekat». */ alt?: { ms: string; ledger: string[]; en: string; ja: string } }>;
  outs: Array<{ ms: string; ledger: string[]; icon: string; not?: boolean; en: string; ja: string }>;
  /** The outcome comes first with a comma (dialogue s11: «Lebih kurang dua puluh minit, kalau tidak sesak.»). */
  comma?: boolean;
  /**
   * Condition and outcome that do not go together in the picture (c, o) but still make sense in daily life, so a wrong option
   * may say them («Kalau dekat, naik teksi»). Absent: the rule's reverse is not a sentence anyone says («Kalau lapar, saya tidak
   * makan»), and the wrong options are the other rules' sentences instead.
   */
  alsoOk?: Array<[number, number]>;
}
export const RULES: Rule[] = [
  {
    id: 'jarak', icon: '📏', alsoOk: [[0, 1], [1, 0]], conds: [
      { ms: 'jauh', ledger: ['L-0314'], icon: '5 km', en: "it's far", ja: '遠かったら' },
      { ms: 'dekat', ledger: ['L-0313'], icon: '300 m', en: "it's near", ja: '近かったら', alt: { ms: 'tidak jauh', ledger: ['L-0030', 'L-0314'], en: "it's not far", ja: '遠くなかったら' } },
    ],
    outs: [
      { ms: 'naik teksi', ledger: ['L-0323', 'L-0339'], icon: '🚕', en: 'take a taxi', ja: 'タクシーに乗ってください' },
      { ms: 'jalan kaki', ledger: ['L-0322'], icon: '🚶', en: 'walk', ja: '歩いてください' },
    ],
  },
  {
    id: 'sesak', icon: '🚗', comma: true, alsoOk: [[0, 1], [1, 0]], conds: [
      { ms: 'sesak', ledger: ['L-0620'], icon: '🚗🚗🚗', en: "there's a traffic jam", ja: '渋滞していたら' },
      { ms: 'tidak sesak', ledger: ['L-0030', 'L-0620'], icon: '🛣️', en: "there's no traffic jam", ja: '渋滞していなかったら' },
    ],
    outs: [
      { ms: 'lebih kurang empat puluh minit', ledger: ['L-0317', 'L-0159'], icon: '⏱️ 40', en: 'it takes about forty minutes', ja: '40分ぐらいかかります' },
      { ms: 'lebih kurang dua puluh minit', ledger: ['L-0317', 'L-0112', 'L-0159'], icon: '⏱️ 20', en: 'it takes about twenty minutes', ja: '20分ぐらいかかります' },
    ],
  },
  {
    id: 'harga', icon: '🛍️', alsoOk: [[0, 1], [1, 0]], conds: [
      { ms: 'mahal', ledger: ['L-0121'], icon: 'RM 90', en: "it's expensive", ja: '高かったら' },
      { ms: 'murah', ledger: ['L-0122'], icon: 'RM 9', en: "it's cheap", ja: '安かったら' },
    ],
    outs: [
      { ms: 'saya tidak beli', ledger: ['L-0036', 'L-0030', 'L-0128'], icon: '🛍️', not: true, en: "I don't buy it", ja: '買いません' },
      { ms: 'saya beli', ledger: ['L-0036', 'L-0128'], icon: '🛍️', en: 'I buy it', ja: '買います' },
    ],
  },
  {
    id: 'lapar', icon: '🍽️', conds: [
      { ms: 'lapar', ledger: ['L-0250'], icon: '🤤', en: "I'm hungry", ja: 'おなかがすいたら' },
      { ms: 'kenyang', ledger: ['L-0251'], icon: '😌', en: "I'm full", ja: 'おなかがいっぱいなら' },
    ],
    outs: [
      { ms: 'saya makan', ledger: ['L-0036', 'L-0197'], icon: '🍽️', en: 'I eat', ja: '食べます' },
      { ms: 'saya tidak makan', ledger: ['L-0036', 'L-0030', 'L-0197'], icon: '🍽️', not: true, en: "I don't eat", ja: '食べません' },
    ],
  },
  {
    id: 'cuaca', icon: '🌡️', alsoOk: [[0, 1]], conds: [
      { ms: 'panas', ledger: ['L-0256'], icon: '☀️', en: "it's hot", ja: '暑かったら' },
      { ms: 'sejuk', ledger: ['L-0257'], icon: '❄️', en: "it's cold", ja: '寒かったら' },
    ],
    outs: [
      { ms: 'saya minum air sejuk', ledger: ['L-0036', 'L-0198', 'L-0259', 'L-0257'], icon: '🧊', en: 'I drink cold water', ja: '冷たい水を飲みます' },
      { ms: 'saya minum teh panas', ledger: ['L-0036', 'L-0198', 'L-0261', 'L-0256'], icon: '☕', en: 'I drink hot tea', ja: '温かいお茶を飲みます' },
    ],
  },
  {
    id: 'masa', icon: '⏰', conds: [
      { ms: 'lambat', ledger: ['L-0207'], icon: '⏰❗', en: "I'm late", ja: '遅れそうなら' },
      { ms: 'awal', ledger: ['L-0206'], icon: '⏰👌', en: "I'm early", ja: '早めなら' },
    ],
    outs: [
      { ms: 'saya naik teksi', ledger: ['L-0036', 'L-0323', 'L-0339'], icon: '🚕', en: 'I take a taxi', ja: 'タクシーに乗ります' },
      { ms: 'saya jalan kaki', ledger: ['L-0036', 'L-0322'], icon: '🚶', en: 'I walk', ja: '歩きます' },
    ],
  },
  // More rules so a repeat round is not the same sentences (Sam, 12 Dec 2026): every word placed by chapter 7.
  {
    id: 'sedap', icon: '🍽️', conds: [
      { ms: 'sedap', ledger: ['L-0223'], icon: '😋', en: "it's tasty", ja: 'おいしかったら' },
      { ms: 'masin', ledger: ['L-0219'], icon: '🧂', en: "it's salty", ja: 'しょっぱかったら' },
    ],
    outs: [
      { ms: 'saya makan lagi', ledger: ['L-0036', 'L-0197', 'L-0024'], icon: '🍽️', en: 'I eat more', ja: 'もっと食べます' },
      { ms: 'saya minum air', ledger: ['L-0036', 'L-0198', 'L-0259'], icon: '💧', en: 'I drink water', ja: '水を飲みます' },
    ],
  },
  {
    id: 'bising', icon: '🛏️', conds: [
      { ms: 'bising', ledger: ['L-0291'], icon: '🔊', en: "it's noisy", ja: 'うるさかったら' },
      { ms: 'sunyi', ledger: ['L-0290'], icon: '🤫', en: "it's quiet", ja: '静かだったら' },
    ],
    outs: [
      { ms: 'saya tidak tidur', ledger: ['L-0036', 'L-0030', 'L-0199'], icon: '🛏️', not: true, en: "I don't sleep", ja: '眠れません' },
      { ms: 'saya tidur', ledger: ['L-0036', 'L-0199'], icon: '🛏️', en: 'I sleep', ja: '眠ります' },
    ],
  },
  {
    id: 'pahit', icon: '☕', conds: [
      { ms: 'pahit', ledger: ['L-0222'], icon: '😣', en: "it's bitter", ja: '苦かったら' },
      { ms: 'manis', ledger: ['L-0218'], icon: '🍯', en: "it's sweet", ja: '甘かったら' },
    ],
    outs: [
      { ms: 'saya tidak minum', ledger: ['L-0036', 'L-0030', 'L-0198'], icon: '☕', not: true, en: "I don't drink it", ja: '飲みません' },
      { ms: 'saya minum', ledger: ['L-0036', 'L-0198'], icon: '☕', en: 'I drink it', ja: '飲みます' },
    ],
  },
];
/** Level 2 only (sambung2.ts, chapter 14, «kalau» and «jika»): rules with ber- verbs (chapter 10) and «sihat» (chapter 13). */
export const RULES2: Rule[] = [
  {
    id: 'penat', icon: '🔋', conds: [
      { ms: 'penat', ledger: ['L-0249'], icon: '😫', en: "I'm tired", ja: '疲れていたら' },
      { ms: 'tidak penat', ledger: ['L-0030', 'L-0249'], icon: '💪', en: "I'm not tired", ja: '疲れていなかったら' },
    ],
    outs: [
      { ms: 'saya berehat', ledger: ['L-0036', 'L-1093'], icon: '🛋️', en: 'I rest', ja: '休みます' },
      { ms: 'saya bersenam', ledger: ['L-0036', 'L-1094'], icon: '🏃', en: 'I exercise', ja: '運動します' },
    ],
  },
  {
    id: 'sakit', icon: '🩺', conds: [
      { ms: 'sakit', ledger: ['L-0255'], icon: '🤒', en: "I'm ill", ja: '具合が悪かったら' },
      { ms: 'sihat', ledger: ['L-1285'], icon: '🙂', en: "I'm well", ja: '元気なら' },
    ],
    outs: [
      { ms: 'saya tidak pergi kerja', ledger: ['L-0036', 'L-0030', 'L-0201', 'L-0065'], icon: '💼', not: true, en: "I don't go to work", ja: '仕事に行きません' },
      { ms: 'saya pergi kerja', ledger: ['L-0036', 'L-0201', 'L-0065'], icon: '💼', en: 'I go to work', ja: '仕事に行きます' },
    ],
  },
];
export const ruleOf = (id: string): Rule => [...RULES, ...RULES2].find((r) => r.id === id)!;

/**
 * Every grammar word of the drill with its ledger row (for the tests and the report): the linkers, the question words and
 * the small words around them. Each is a core row at the chapter of the part that first uses it, or earlier.
 */
export const WORDS: Record<string, string[]> = {
  sebelum: ['L-1002'], selepas: ['L-1001'], sebab: ['L-0688'], kerana: ['L-1050'], tetapi: ['L-0215'], tapi: ['L-0215'], kemudian: ['L-0320'],
  kalau: ['L-0341'], bila: ['L-1007'], kenapa: ['L-1009'], mengapa: ['L-1049'], apa: ['L-0010'], bagaimana: ['L-0210'], rasa: ['L-0209'],
  'di mana': ['L-0053'], 'berapa lama': ['L-0316'], ke: ['L-0296'], atau: ['L-0214'], awak: ['L-0038'], saya: ['L-0036'], dia: ['L-0042'], ada: ['L-0057'],
  tidak: ['L-0030'], di: ['L-0053'], ini: ['L-0985'], pejabat: ['L-0064'],
};

// ---------------------------------------------------------------- pictures and claims

/** What a question or an option shows: a picture, or Malay text. */
export type SambungShown =
  /** Steps in order, ① then ② (then ③), done by one person. */
  | { kind: 'seq'; acts: string[] }
  /** A reason and what it led to (reason ⇒ outcome). */
  | { kind: 'cause'; reason: string; out: string }
  /** A thing with two points about it: one 👍, one 👎 (or what a wrong option says instead). */
  | { kind: 'eval'; thing: string; props: [string, string] }
  /** A route: steps in order, and (in a reply) the place it leads to. */
  | { kind: 'route'; steps: string[]; place?: string }
  /** A condition fork: map[c] is the outcome of condition c (the true picture maps 0→0 and 1→1). */
  | { kind: 'fork'; rule: string; map: [number, number] }
  /** Level 2: two things done at the same time by one person («sambil»). */
  | { kind: 'both'; acts: [string, string] }
  /** Level 2: something done, and the goal it is done for («supaya»; sambung2.ts PURPOSES). */
  | { kind: 'purpose'; id: string }
  | { kind: 'ms'; text: string };

/** What a sentence says, whatever its wording. */
export type Sem =
  | { rel: 'order'; subj: SubjId; a: string; b: string }
  | { rel: 'route'; a: string; b: string }
  | { rel: 'cause'; subj: SubjId; reason: string; out: string }
  | { rel: 'contrast'; thing: string; x: string; y: string }
  | { rel: 'cond'; rule: string; c: number; o: number; alt?: boolean };

/** A sentence: what it says, and which wording says it (forms differ per relation; see `formsOf`). */
export type Claim = Sem & { form?: string };

/** A step said matches a step drawn: the same step, or a bare «belok kiri» for a left turn at a landmark (it is just less precise). */
export const stepMatches = (said: string, drawn: string): boolean => said === drawn || ((said === 'kiri' || said === 'kanan') && drawn.startsWith(said + '-'));

/** Is a claim true of a picture? Only the picture's own kind of claim can be. */
export function holds(c: Sem, shown: SambungShown): boolean {
  switch (c.rel) {
    case 'order': {
      if (shown.kind !== 'seq') return false;
      const i = shown.acts.indexOf(c.a);
      const j = shown.acts.indexOf(c.b);
      return i >= 0 && j >= 0 && i < j;
    }
    case 'route': {
      if (shown.kind !== 'route') return false;
      const i = shown.steps.findIndex((s) => stepMatches(c.a, s));
      return i >= 0 && i + 1 < shown.steps.length && stepMatches(c.b, shown.steps[i + 1]);
    }
    case 'cause':
      return shown.kind === 'cause' && shown.reason === c.reason && shown.out === c.out;
    case 'contrast': {
      if (shown.kind !== 'eval' || shown.thing !== c.thing || c.x === c.y) return false;
      const x = propOf(c.x);
      const y = propOf(c.y);
      // Both points are on the picture, and they pull against each other (one 👍, one 👎).
      return shown.props.includes(c.x) && shown.props.includes(c.y) && x.pol !== 0 && y.pol !== 0 && x.pol !== y.pol;
    }
    case 'cond':
      return shown.kind === 'fork' && shown.rule === c.rule && shown.map[c.c] === c.o;
  }
}

// ---------------------------------------------------------------- wordings

export interface SSentence {
  part: SambungPart;
  claim: Claim;
  reading: Reading;
  en: string;
  ja: string;
}

/** A sentence's wordings: the one it shows (text), labelled others (variants), and others a build may say (silent). */
export interface Forms { reading: Reading; silent: string[] }

const subjMs = (s: SubjId, capital: boolean) => (capital ? cap(SUBJECTS[s].ms) : SUBJECTS[s].ms);

/** «Saya makan sebelum tidur.» / «Saya tidur selepas makan.» / «Sebelum tidur, saya makan.» / «Selepas makan, saya tidur.» */
function orderText(s: SubjId, a: Act, b: Act, form: string): string {
  const S = subjMs(s, true);
  const low = subjMs(s, false);
  switch (form) {
    case 'sebelum': return `${S} ${a.clause} sebelum ${b.after}.`;
    case 'selepas': return `${S} ${b.clause} selepas ${a.after}.`;
    case 'sebelum-front': return `Sebelum ${b.after}, ${low} ${a.clause}.`;
    case 'selepas-front': return `Selepas ${a.after}, ${low} ${b.clause}.`;
    case 'kemudian': return `${S} ${a.clause}, kemudian ${b.clause}.`;
    case 'kemudian-subj': return `${S} ${a.clause}, kemudian ${low} ${b.clause}.`;
    // Accepted in a build, never shown: the subject said again after the linker.
    case 'sebelum-subj': return `${S} ${a.clause} sebelum ${low} ${b.clause}.`;
    case 'selepas-subj': return `${S} ${b.clause} selepas ${low} ${a.clause}.`;
  }
  throw new Error(`no order form ${form}`);
}
export const ORDER_FORMS_C4 = ['sebelum', 'selepas', 'sebelum-front', 'selepas-front'];
export const ORDER_FORMS_C7 = ['kemudian', ...ORDER_FORMS_C4];

/** The wordings of a claim in a part (a part never shows a linker taught after its chapter). */
export function formsOf(c: Claim, part: SambungPart): Forms {
  switch (c.rel) {
    case 'order': {
      const a = actOf(c.a);
      const b = actOf(c.b);
      const seven = PART_CHAPTER[part] >= 7;
      const main = c.form ?? (seven ? 'kemudian' : 'sebelum');
      // The labelled other wording is the other linker: sebelum ↔ selepas (and kemudian ↔ sebelum at chapter 7).
      const other = main === 'kemudian' ? 'sebelum' : main.startsWith('sebelum') ? 'selepas' : 'sebelum';
      const shown = new Set([main, other]);
      const all = [...(seven ? ['kemudian', 'kemudian-subj'] : []), ...ORDER_FORMS_C4, 'sebelum-subj', 'selepas-subj'];
      return {
        reading: reading(orderText(c.subj, a, b, main), [{ text: orderText(c.subj, a, b, other), label: 'also' }]),
        silent: all.filter((f) => !shown.has(f)).map((f) => orderText(c.subj, a, b, f)),
      };
    }
    case 'route':
      return { reading: reading(`${cap(stepOf(c.a).ms)}, kemudian ${stepOf(c.b).ms}.`), silent: [] };
    case 'cause': {
      const r = reasonOf(c.reason);
      const o = outcomeOf(c.out);
      const S = subjMs(c.subj, true);
      const low = subjMs(c.subj, false);
      const say = (w: string, subj = true) => `${S} ${o.ms} ${w} ${subj ? low + ' ' : ''}${r.ms}.`;
      const main = c.form === 'kerana' ? 'kerana' : 'sebab';
      const other = main === 'kerana' ? 'sebab' : 'kerana';
      return { reading: reading(say(main), [{ text: say(other), label: 'also' }]), silent: [say(main, false), say(other, false)] };
    }
    case 'contrast': {
      const T = thingOf(c.thing);
      const x = propOf(c.x);
      const y = propOf(c.y);
      const full = (w: string) => `${cap(T.ms)} ${x.ms}, ${w} ${y.ms}.`;
      const short = (w: string) => `${cap(x.ms)}, ${w} ${y.ms}.`;
      // Standard «tetapi» first; the spoken «tapi» (the c05 card «tetapi / tapi») is shown labelled.
      if (c.form === 'short') return { reading: reading(short('tetapi'), [{ text: short('tapi'), label: 'spoken' }]), silent: [full('tetapi')] };
      return { reading: reading(full('tetapi'), [{ text: full('tapi'), label: 'spoken' }]), silent: [short('tetapi')] };
    }
    case 'cond': {
      const R = ruleOf(c.rule);
      const cond = c.alt && R.conds[c.c].alt ? R.conds[c.c].alt!.ms : R.conds[c.c].ms;
      const out = R.outs[c.o].ms;
      const front = `Kalau ${cond}, ${out}.`;
      const back = `${cap(out)}${R.comma ? ',' : ''} kalau ${cond}.`;
      return c.form === 'back' ? { reading: reading(back, [{ text: front, label: 'also' }]), silent: [] } : { reading: reading(front, [{ text: back, label: 'also' }]), silent: [] };
    }
  }
}
export const claimReading = (c: Claim, part: SambungPart): Reading => formsOf(c, part).reading;
/** Every accepted wording of a claim in a part (shown and silent). */
export const allForms = (c: Claim, part: SambungPart): string[] => {
  const f = formsOf(c, part);
  return [...accepted(f.reading), ...f.silent];
};

/** English and Japanese meanings of a claim (drafts). */
export function claimMeaning(c: Claim): { en: string; ja: string } {
  switch (c.rel) {
    case 'order': {
      const a = actOf(c.a);
      const b = actOf(c.b);
      const S = SUBJECTS[c.subj];
      const v = (x: Act) => (S.third ? x.en.s : x.en.base);
      const after = (x: Act) => x.en.after ?? `${S.en} ${v(x)}`;
      const Sub = cap(S.en);
      const ja = c.form === 'selepas' || c.form === 'selepas-front' ? `${S.ja}${a.ja.post}後で${b.ja.masu}。` : c.form === 'kemudian' ? `${S.ja}${a.ja.te}、それから${b.ja.masu}。` : `${S.ja}${b.ja.pre}前に${a.ja.masu}。`;
      switch (c.form) {
        case 'selepas': return { en: `${Sub} ${v(b)} after ${after(a)}.`, ja };
        case 'sebelum-front': return { en: `Before ${after(b)}, ${S.en} ${v(a)}.`, ja };
        case 'selepas-front': return { en: `After ${after(a)}, ${S.en} ${v(b)}.`, ja };
        case 'kemudian': return { en: `${Sub} ${v(a)}, then ${v(b)}.`, ja };
        default: return { en: `${Sub} ${v(a)} before ${after(b)}.`, ja };
      }
    }
    case 'route': {
      const a = stepOf(c.a);
      const b = stepOf(c.b);
      return { en: `${cap(a.en)}, then ${b.en}.`, ja: `${a.ja.te}、それから${b.ja.end}。` };
    }
    case 'cause': {
      const r = reasonOf(c.reason);
      const o = outcomeOf(c.out);
      const S = SUBJECTS[c.subj];
      return { en: `${cap(S.id === 'saya' ? o.en.i : o.en.s3)} because ${S.enBe} ${r.en}.`, ja: `${S.ja}${r.ja}、${o.ja}。` };
    }
    case 'contrast': {
      const T = thingOf(c.thing);
      const x = propOf(c.x);
      const y = propOf(c.y);
      if (c.form === 'short') return { en: `${cap(x.en)}, but ${y.en}.`, ja: `${x.ja.kedo}、${y.ja.desu}。` };
      return { en: `${T.en} ${T.enBe} ${x.en}, but ${y.en}.`, ja: `${T.ja}${x.ja.kedo}、${y.ja.desu}。` };
    }
    case 'cond': {
      const R = ruleOf(c.rule);
      const k = R.conds[c.c];
      const cond = c.alt && k.alt ? k.alt : k;
      const o = R.outs[c.o];
      return { en: `If ${cond.en}, ${o.en}.`, ja: `${cond.ja}、${o.ja}。` };
    }
  }
}

export function claimSentence(c: Claim, part: SambungPart): SSentence {
  const m = claimMeaning(c);
  return { part, claim: c, reading: claimReading(c, part), en: m.en, ja: m.ja };
}

// ---------------------------------------------------------------- every claim of a part

/** The order pairs a part draws: chapter 4 days in the sebelum part; at chapter 7 the getting-about strips as well. */
export const orderPairsOf = (part: SambungPart): Array<[string, string]> => (part === 'kemudian' ? KEMUDIAN_PAIRS : ORDER_PAIRS);
/**
 * Every two-step day a wrong option may say: the part's curated pairs, and each of them the other way round when that still
 * reads as a day («makan, tidur» → «tidur, makan»), never any other two activities. This is what «sebelum ↔ selepas» and a
 * reversed clause order say (the meaning flips) and what another curated pair says.
 */
export function plausibleOrders(part: SambungPart): Array<[string, string]> {
  const base = orderPairsOf(part);
  const out = [...base];
  for (const [a, b] of base) {
    if (ORDER_NO_FLIP.some(([x, y]) => x === a && y === b)) continue;
    if (!out.some(([x, y]) => x === b && y === a)) out.push([b, a]);
  }
  return out;
}
export const orderPlausible = (a: string, b: string, part: SambungPart = 'sebelum'): boolean => plausibleOrders(part).some(([x, y]) => x === a && y === b);
/** Routes a wrong option may say: the curated routes, and each the other way round (a turn, then straight on). */
export const plausibleRoutes = (): Array<[string, string]> => [...ROUTES, ...ROUTES.filter(([a, b]) => !ROUTES.some(([x, y]) => x === b && y === a)).map(([a, b]) => [b, a] as [string, string])];

/** Every claim a part's questions can be about (its true sentences, each in each wording it shows). */
export function partClaims(part: SambungPart): Claim[] {
  const out: Claim[] = [];
  switch (part) {
    case 'sebelum':
      for (const subj of SUBJ_ORDER) for (const [a, b] of ORDER_PAIRS) for (const form of ORDER_FORMS_C4) out.push({ rel: 'order', subj, a, b, form });
      break;
    case 'kemudian':
      for (const [a, b] of ROUTES) out.push({ rel: 'route', a, b });
      for (const subj of SUBJ_ORDER) for (const [a, b] of KEMUDIAN_PAIRS) out.push({ rel: 'order', subj, a, b, form: 'kemudian' });
      break;
    case 'sebab':
      for (const subj of SUBJ_ORDER) for (const [reason, o] of CAUSE_PAIRS) for (const form of ['sebab', 'kerana']) out.push({ rel: 'cause', subj, reason, out: o, form });
      break;
    case 'tetapi':
      for (const T of THINGS) for (const [g, b] of evalPairs(T.id)) {
        out.push({ rel: 'contrast', thing: T.id, x: g, y: b });
        out.push({ rel: 'contrast', thing: T.id, x: b, y: g });
      }
      break;
    case 'kalau':
      for (const R of RULES) for (const c of [0, 1]) for (const form of ['front', 'back']) out.push({ rel: 'cond', rule: R.id, c, o: c, form });
      break;
  }
  return out;
}

export function partSentences(part: SambungPart): SSentence[] {
  return partClaims(part).map((c) => claimSentence(c, part));
}
export function allSentences(): SSentence[] {
  return SAMBUNG_PARTS.flatMap(partSentences);
}

/**
 * Every claim that could be said about a picture in a part (true or false): the pool the wrong options come from, and the
 * set a built sentence is checked against. Small closed sets, so they are listed in full.
 */
export function claimPool(part: SambungPart, shown: SambungShown): Claim[] {
  const out: Claim[] = [];
  switch (shown.kind) {
    case 'seq': {
      // What the picture says (each step before each later one) and the curated days: never any other two activities.
      const pairs = new Map<string, [string, string]>();
      for (const [a, b] of plausibleOrders(part)) pairs.set(`${a}|${b}`, [a, b]);
      shown.acts.forEach((a, i) => shown.acts.slice(i + 1).forEach((b) => pairs.set(`${a}|${b}`, [a, b])));
      const forms = PART_CHAPTER[part] >= 7 ? ['kemudian', ...ORDER_FORMS_C4] : ORDER_FORMS_C4;
      for (const subj of SUBJ_ORDER) for (const [a, b] of pairs.values()) for (const form of forms) out.push({ rel: 'order', subj, a, b, form });
      break;
    }
    case 'route': {
      const pairs = new Map<string, [string, string]>();
      for (const [a, b] of plausibleRoutes()) pairs.set(`${a}|${b}`, [a, b]);
      // What the picture says, also with a bare «belok kanan» for a turn at a landmark (true, only less precise).
      const bare = (id: string) => id.replace(/^(kiri|kanan)-.*$/, '$1');
      shown.steps.slice(0, -1).forEach((a, i) => {
        const b = shown.steps[i + 1];
        for (const x of new Set([a, bare(a)])) for (const y of new Set([b, bare(b)])) pairs.set(`${x}|${y}`, [x, y]);
      });
      for (const [a, b] of pairs.values()) out.push({ rel: 'route', a, b });
      break;
    }
    case 'cause':
      for (const subj of SUBJ_ORDER) for (const [reason, o] of CAUSE_PAIRS) for (const form of ['sebab', 'kerana']) out.push({ rel: 'cause', subj, reason, out: o, form });
      break;
    case 'eval': {
      // The thing's curated points (one 👍, one 👎, from different scales), either way round, and what the picture itself says.
      const T = thingOf(shown.thing);
      const pairs = new Map<string, [string, string]>();
      for (const [g, b] of evalPairs(T.id)) { pairs.set(`${g}|${b}`, [g, b]); pairs.set(`${b}|${g}`, [b, g]); }
      pairs.set(`${shown.props[0]}|${shown.props[1]}`, shown.props);
      for (const [x, y] of pairs.values()) out.push({ rel: 'contrast', thing: T.id, x, y });
      break;
    }
    case 'fork': {
      // This rule: each condition with its own outcome, and the swaps that still make sense («Kalau dekat, naik teksi»).
      const R = ruleOf(shown.rule);
      for (const c of [0, 1]) for (const o of [0, 1]) {
        if (c !== o && !R.alsoOk?.some(([cc, oo]) => cc === c && oo === o)) continue;
        for (const form of ['front', 'back']) out.push({ rel: 'cond', rule: shown.rule, c, o, form });
        if (R.conds[c].alt) for (const form of ['front', 'back']) out.push({ rel: 'cond', rule: shown.rule, c, o, form, alt: true });
      }
      // Other rules: each of their own sentences (true of another picture, plausible, false of this one).
      for (const O of RULES) if (O.id !== shown.rule) for (const c of [0, 1]) for (const form of ['front', 'back']) out.push({ rel: 'cond', rule: O.id, c, o: c, form });
      break;
    }
  }
  return out;
}

/** Every wording that says something true of the picture (in the part's own words): what a build may say. */
export function trueForms(part: SambungPart, shown: SambungShown, subj?: SubjId): Set<string> {
  const out = new Set<string>();
  for (const c of claimPool(part, shown)) {
    if ('subj' in c && subj && c.subj !== subj) continue;
    if (holds(c, shown)) for (const f of allForms(c, part)) out.add(normal(f));
    if (c.rel === 'contrast' && holds(c, shown)) for (const f of allForms({ ...c, form: 'short' }, part)) out.add(normal(f));
  }
  return out;
}

const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');

// ---------------------------------------------------------------- pictures

export function shuffled<T>(rng: Rng, arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const key = (s: SambungShown) => JSON.stringify(s);

/** The picture a true claim describes. */
export function pictureFor(c: Claim): SambungShown {
  switch (c.rel) {
    case 'order': return { kind: 'seq', acts: [c.a, c.b] };
    case 'route': return { kind: 'route', steps: [c.a, c.b] };
    case 'cause': return { kind: 'cause', reason: c.reason, out: c.out };
    case 'contrast': return { kind: 'eval', thing: c.thing, props: [c.x, c.y] };
    case 'cond': return { kind: 'fork', rule: c.rule, map: [0, 1] };
  }
}

/** Does a picture show one of the part's curated sequences, routes, causes, point pairs or rules (nothing else is ever offered)? */
export function curatedPicture(part: SambungPart, s: SambungShown): boolean {
  switch (s.kind) {
    case 'seq': return s.acts.length === 2 && orderPlausible(s.acts[0], s.acts[1], part);
    case 'route': return s.steps.length === 2 && plausibleRoutes().some(([a, b]) => a === s.steps[0] && b === s.steps[1]);
    case 'cause': return CAUSE_PAIRS.some(([r, o]) => r === s.reason && o === s.out);
    case 'eval': return evalPairs(s.thing).some(([g, b]) => (g === s.props[0] && b === s.props[1]) || (g === s.props[1] && b === s.props[0]));
    case 'fork': return s.map[0] === 0 && s.map[1] === 1 || (s.map[0] === 1 && s.map[1] === 0 && !!ruleOf(s.rule).alsoOk && [[0, 1], [1, 0]].every(([c, o]) => ruleOf(s.rule).alsoOk!.some(([cc, oo]) => cc === c && oo === o)));
    // Level 2 pictures (sambung2.ts) are never offered at Level 1.
    case 'both': case 'purpose': case 'ms': return false;
  }
}

/**
 * Wrong pictures for a claim: the right sequence the other way round when that is still a day, then another curated pair
 * (one that shares a step first), another curated cause, the thing's other point pairs, another rule's fork. Always curated.
 */
function wrongPictures(c: Claim, part: SambungPart, rng: Rng): SambungShown[] {
  const out: SambungShown[] = [];
  const add = (s: SambungShown) => {
    if (curatedPicture(part, s) && !holds(c, s) && !out.some((o) => key(o) === key(s))) out.push(s);
  };
  switch (c.rel) {
    case 'order': {
      add({ kind: 'seq', acts: [c.b, c.a] });
      const rest = plausibleOrders(part).filter(([x, y]) => !(x === c.a && y === c.b) && !(x === c.b && y === c.a));
      const shares = ([x, y]: [string, string]) => x === c.a || y === c.b || x === c.b || y === c.a;
      for (const [x, y] of [...shuffled(rng, rest.filter(shares)), ...shuffled(rng, rest.filter((p) => !shares(p)))]) add({ kind: 'seq', acts: [x, y] });
      break;
    }
    case 'route': {
      add({ kind: 'route', steps: [c.b, c.a] });
      const mirror = (id: string) => id.replace(/^kiri/, 'KANAN').replace(/^kanan/, 'kiri').replace(/^KANAN/, 'kanan');
      add({ kind: 'route', steps: [mirror(c.a), mirror(c.b)] });
      const lm = (id: string) => { const m = id.match(/-(\w+)$/); return m ? id.replace(m[1], pick(rng, Object.keys(LANDMARKS).filter((x) => x !== m[1]))) : id; };
      add({ kind: 'route', steps: [lm(c.a), lm(c.b)] });
      for (const [x, y] of shuffled(rng, plausibleRoutes())) add({ kind: 'route', steps: [x, y] });
      break;
    }
    case 'cause':
      for (const [r, o] of shuffled(rng, CAUSE_PAIRS)) add({ kind: 'cause', reason: r, out: o });
      break;
    case 'contrast': {
      // Another curated pair of the same thing, the same way round (👍 first or 👎 first), one that shares a point first.
      const goodFirst = propOf(c.x).pol === 1;
      const own = new Set([c.x, c.y]);
      const others = evalPairs(c.thing).filter(([g, b]) => !(own.has(g) && own.has(b)));
      const shares = ([g, b]: [string, string]) => own.has(g) || own.has(b);
      for (const [g, b] of [...shuffled(rng, others.filter(shares)), ...shuffled(rng, others.filter((p) => !shares(p)))]) add({ kind: 'eval', thing: c.thing, props: goodFirst ? [g, b] : [b, g] });
      // The same two points about another thing that has that pair.
      for (const T of shuffled(rng, THINGS)) if (T.id !== c.thing) add({ kind: 'eval', thing: T.id, props: [c.x, c.y] });
      break;
    }
    case 'cond': {
      // The fork swapped when that is still sensible, then another rule's fork.
      add({ kind: 'fork', rule: c.rule, map: [1, 0] });
      for (const R of shuffled(rng, RULES)) if (R.id !== c.rule) add({ kind: 'fork', rule: R.id, map: [0, 1] });
      break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- the explorer

export interface ExplorerSays {
  /** The part's sentence for the picture. */
  main: SSentence;
  /** A question the sentence answers (sebab: «Kenapa …? Sebab …»; tetapi: «Bagaimana rasa …?»). */
  ask?: { ms: string; answer: string; en: string; ja: string };
  /** An i18n key: a note on the picture. */
  note?: string;
  /** Other true wordings of the same picture. */
  also: SSentence[];
}

/** The explorer's settings: which picture the learner has put together. */
export type ExplorerPick =
  | { kind: 'seq'; subj: SubjId; a: string; b: string }
  | { kind: 'route'; a: string; b: string }
  | { kind: 'cause'; subj: SubjId; pair: number }
  | { kind: 'eval'; thing: string; good: string; bad: string; goodFirst: boolean }
  | { kind: 'fork'; rule: string; c: number };

export function explorerPicture(p: ExplorerPick): SambungShown {
  switch (p.kind) {
    case 'seq': return { kind: 'seq', acts: [p.a, p.b] };
    case 'route': return { kind: 'route', steps: [p.a, p.b] };
    case 'cause': return { kind: 'cause', reason: CAUSE_PAIRS[p.pair][0], out: CAUSE_PAIRS[p.pair][1] };
    case 'eval': return { kind: 'eval', thing: p.thing, props: p.goodFirst ? [p.good, p.bad] : [p.bad, p.good] };
    case 'fork': return { kind: 'fork', rule: p.rule, map: [0, 1] };
  }
}

/** What the explorer says about the picture the learner has set. Pure, so the guard reads every string it can say. */
export function explorerSays(part: SambungPart, p: ExplorerPick): ExplorerSays {
  const said = (c: Claim) => claimSentence(c, part);
  switch (p.kind) {
    case 'seq': {
      const base = { rel: 'order' as const, subj: p.subj, a: p.a, b: p.b };
      const forms = PART_CHAPTER[part] >= 7 ? ['kemudian', ...ORDER_FORMS_C4] : ORDER_FORMS_C4;
      return { main: said({ ...base, form: forms[0] }), also: forms.slice(1).map((form) => said({ ...base, form })) };
    }
    case 'route':
      return { main: said({ rel: 'route', a: p.a, b: p.b }), note: 'sambung.note.route', also: [] };
    case 'cause': {
      const [reason, o] = CAUSE_PAIRS[p.pair];
      const c: Claim = { rel: 'cause', subj: p.subj, reason, out: o, form: 'sebab' };
      const q = causeQuestion(p.subj, o, 'kenapa');
      return { main: said(c), ask: { ms: q.ms, answer: causeAnswer(p.subj, reason, 'sebab'), en: q.en, ja: q.ja }, also: [said({ ...c, form: 'kerana' })] };
    }
    case 'eval': {
      const [x, y] = p.goodFirst ? [p.good, p.bad] : [p.bad, p.good];
      const c: Claim = { rel: 'contrast', thing: p.thing, x, y };
      const taste = [x, y].every((id) => propOf(id).dim !== 'harga');
      const T = thingOf(p.thing);
      return {
        main: said(c),
        ask: taste ? { ms: `Bagaimana rasa ${T.ms}?`, answer: claimReading({ ...c, form: 'short' }, part).text, en: T.enTaste, ja: `${T.ja.replace(/は$/, '')}の味はどうですか。` } : undefined,
        note: 'sambung.note.stress',
        also: [said({ rel: 'contrast', thing: p.thing, x: y, y: x })],
      };
    }
    case 'fork': {
      const R = ruleOf(p.rule);
      const c: Claim = { rel: 'cond', rule: p.rule, c: p.c, o: p.c, form: 'front' };
      const also = [said({ ...c, form: 'back' })];
      if (R.conds[p.c].alt) also.push(said({ ...c, alt: true }));
      return { main: said(c), also };
    }
  }
}

/** The explorer's starting picture per part. */
export function explorerStart(part: SambungPart): ExplorerPick {
  switch (part) {
    case 'sebelum': return { kind: 'seq', subj: 'saya', a: 'makan', b: 'tidur' };
    case 'kemudian': return { kind: 'route', a: 'terus', b: 'kanan-lampu' };
    case 'sebab': return { kind: 'cause', subj: 'saya', pair: 0 };
    case 'tetapi': return { kind: 'eval', thing: 'mi', good: 'sedap', bad: 'pedas', goodFirst: true };
    case 'kalau': return { kind: 'fork', rule: 'jarak', c: 0 };
  }
}

/** The activities the explorer offers in a part (chapter 4 days; chapter 7 adds getting about). */
export const explorerActs = (part: SambungPart): Act[] => ACTS.filter((a) => a.chapter <= PART_CHAPTER[part]);

/** Every pick the explorer allows in a part. */
export function explorerPicks(part: SambungPart): ExplorerPick[] {
  const out: ExplorerPick[] = [];
  switch (part) {
    case 'sebelum':
    case 'kemudian': {
      if (part === 'kemudian') for (const a of STEPS) for (const b of STEPS) if (a.id !== b.id) out.push({ kind: 'route', a: a.id, b: b.id });
      const acts = explorerActs(part);
      for (const subj of SUBJ_ORDER) for (const a of acts) for (const b of acts) if (a.id !== b.id) out.push({ kind: 'seq', subj, a: a.id, b: b.id });
      break;
    }
    case 'sebab':
      for (const subj of SUBJ_ORDER) CAUSE_PAIRS.forEach((_, pair) => out.push({ kind: 'cause', subj, pair }));
      break;
    case 'tetapi':
      for (const T of THINGS) for (const [good, bad] of evalPairs(T.id)) for (const goodFirst of [true, false]) out.push({ kind: 'eval', thing: T.id, good, bad, goodFirst });
      break;
    case 'kalau':
      for (const R of RULES) for (const c of [0, 1]) out.push({ kind: 'fork', rule: R.id, c });
      break;
  }
  return out;
}

/** Every string the explorer can say in a part (for the guard). */
export function explorerStrings(part: SambungPart): string[] {
  const out = new Set<string>();
  for (const p of explorerPicks(part)) {
    const e = explorerSays(part, p);
    if (e.ask) out.add(e.ask.ms).add(e.ask.answer);
    for (const s of [e.main, ...e.also]) for (const r of accepted(s.reading)) out.add(r);
  }
  return [...out];
}

// ---------------------------------------------------------------- reply exchanges

/** A short exchange: a question in Malay, a picture, and the right short answer among three. */
export interface Exchange {
  part: SambungPart;
  question: { ms: string; en: string; ja: string };
  cue: SambungShown;
  answer: Reading;
  answerMeaning: { en: string; ja: string };
  options: string[];
}

/** «Bila awak mandi?» with three steps → «Sebelum tidur.» or «Selepas makan.» (only one of them is offered). */
export function bilaExchange(triple: [string, string, string], usePrev: boolean): Exchange {
  const [x, y, z] = triple.map(actOf);
  const right = usePrev ? `Selepas ${x.after}.` : `Sebelum ${z.after}.`;
  // Wrong answers are days that make sense: the other side's linker swapped («Sebelum bangun.» is not a day, so it is never
  // offered), then the activities that curated days put right before or after the one asked about.
  const flipX = orderPlausible(y.id, x.id) ? `Sebelum ${x.after}.` : null;
  const flipZ = orderPlausible(z.id, y.id) ? `Selepas ${z.after}.` : null;
  const near: string[] = [];
  for (const [u, v] of plausibleOrders('sebelum')) {
    if (v === y.id && !triple.includes(u)) near.push(`Selepas ${actOf(u).after}.`);
    if (u === y.id && !triple.includes(v)) near.push(`Sebelum ${actOf(v).after}.`);
  }
  const wrong = [...new Set([...(usePrev ? [flipX, flipZ] : [flipZ, flipX]), ...near])].filter((t): t is string => !!t && t !== right).slice(0, 2);
  const afterEn = (a: Act) => a.en.after ?? `I ${a.en.base}`;
  return {
    part: 'sebelum',
    question: { ms: `Bila awak ${y.clause}?`, en: `When do you ${y.en.base}?`, ja: `いつ${y.ja.masu.replace(/ます$/, 'ますか')}。` },
    cue: { kind: 'seq', acts: triple },
    answer: reading(right),
    answerMeaning: usePrev ? { en: `After ${afterEn(x)}.`, ja: `${x.ja.post}後です。` } : { en: `Before ${afterEn(z)}.`, ja: `${z.ja.pre}前です。` },
    options: [right, ...wrong],
  };
}

export type WhyWord = 'kenapa' | 'mengapa' | 'apa sebab';
const WHY_MS: Record<WhyWord, string> = { kenapa: 'Kenapa', mengapa: 'Mengapa', 'apa sebab': 'Apa sebab' };
function causeQuestion(subj: SubjId, out: string, why: WhyWord): { ms: string; en: string; ja: string } {
  const o = outcomeOf(out);
  const who = subj === 'saya' ? 'awak' : 'dia';
  const enQ = subj === 'saya' ? o.en.q : o.en.s3.replace(/^he\/she is(n't)? (.*)$/, (_, n, rest) => `is${n ?? ''} he/she ${rest}`).replace(/^is(n't) he\/she/, "isn't he/she");
  return { ms: `${WHY_MS[why]} ${who} ${o.ms}?`, en: `Why ${enQ}?`, ja: `どうして${subj === 'saya' ? '' : '彼（彼女）は'}${o.jaQ}。` };
}
const causeAnswer = (subj: SubjId, reason: string, w: 'sebab' | 'kerana') => `${cap(w)} ${SUBJECTS[subj].ms} ${reasonOf(reason).ms}.`;

/** «Kenapa awak tidur?» → «Sebab saya penat.» (f06); the other options give a reason the picture does not show. */
export function sebabExchange(subj: SubjId, pair: number, why: WhyWord, rng: Rng): Exchange {
  const [reason, o] = CAUSE_PAIRS[pair];
  const q = causeQuestion(subj, o, why);
  const others = shuffled(rng, CAUSE_ALSO[o].filter((r) => r !== reason)).slice(0, 2).map((r) => reasonOf(r));
  const S = SUBJECTS[subj];
  return {
    part: 'sebab',
    question: q,
    cue: { kind: 'cause', reason, out: o },
    answer: reading(causeAnswer(subj, reason, 'sebab'), [{ text: causeAnswer(subj, reason, 'kerana'), label: 'also' }]),
    answerMeaning: { en: `Because ${S.enBe} ${reasonOf(reason).en}.`, ja: `${reasonOf(reason).ja.replace(/ので$/, 'からです')}。` },
    options: [causeAnswer(subj, reason, 'sebab'), ...others.map((r) => causeAnswer(subj, r.id, 'sebab'))],
  };
}

/** «Bagaimana rasa mi ini?» → «Sedap, tetapi pedas.» (f02); wrong options flip one point. */
export function tetapiExchange(thing: string, flavour: string, goodFirst: boolean): Exchange {
  const T = thingOf(thing);
  const [x, y] = goodFirst ? ['sedap', flavour] : [flavour, 'sedap'];
  const c: Claim = { rel: 'contrast', thing, x, y, form: 'short' };
  const r = claimReading(c, 'tetapi');
  const shortOf = (a: string, b: string) => `${cap(propOf(a).ms)}, tetapi ${propOf(b).ms}.`;
  // Wrong answers are the thing's other curated pairs, the same way round: another point beside «sedap», and «tidak sedap»
  // beside «murah». Never a flipped point («Tidak sedap, tetapi pedas» says two bad things).
  const say = ([g, b]: [string, string]) => (goodFirst ? shortOf(g, b) : shortOf(b, g));
  const others = evalPairs(thing).filter(([g, b]) => !(g === 'sedap' && b === flavour));
  const withSedap = others.find(([g, b]) => g === 'sedap' && T.flavours.includes(b)) ?? others.find(([g]) => g === 'sedap')!;
  const noSedap = others.find(([g, b]) => g === 'murah' && b === 'tidaksedap')!;
  const m = claimMeaning(c);
  return {
    part: 'tetapi',
    question: { ms: `Bagaimana rasa ${T.ms}?`, en: T.enTaste, ja: `${T.ja.replace(/は$/, '')}の味はどうですか。` },
    cue: { kind: 'eval', thing, props: [x, y] },
    answer: r,
    answerMeaning: m,
    options: [r.text, say(withSedap), say(noSedap)],
  };
}

/** «Stesen di mana?» (c07 s01) → «Jalan terus, kemudian belok kanan di lampu isyarat.» (f03). */
export function routeExchange(route: [string, string], place: string): Exchange {
  const P = PLACES.find((p) => p.id === place)!;
  const c: Claim = { rel: 'route', a: route[0], b: route[1] };
  const r = claimReading(c, 'kemudian');
  const mirror = (id: string) => (id.startsWith('kiri') ? id.replace('kiri', 'kanan') : id.startsWith('kanan') ? id.replace('kanan', 'kiri') : id);
  const say = (a: string, b: string) => claimReading({ rel: 'route', a, b }, 'kemudian').text;
  const m = claimMeaning(c);
  return {
    part: 'kemudian',
    question: { ms: `${cap(P.ms)} di mana?`, en: `Where is ${P.en}?`, ja: `${P.ja}はどこですか。` },
    cue: { kind: 'route', steps: route, place },
    answer: r,
    answerMeaning: m,
    options: [r.text, say(route[1], route[0]), say(mirror(route[0]), mirror(route[1]))],
  };
}

/** «Berapa lama ke pejabat?» (f05, s10) → «Lebih kurang dua puluh minit, kalau tidak sesak.» (s11). */
export function lamaExchange(c: number, place: 'pejabat' | 'stesen'): Exchange {
  const R = ruleOf('sesak');
  const say = (cc: number, o: number) => claimReading({ rel: 'cond', rule: 'sesak', c: cc, o, form: 'back' }, 'kalau').text;
  const m = claimMeaning({ rel: 'cond', rule: 'sesak', c, o: c });
  const P = place === 'pejabat' ? { en: 'the office', ja: '事務所' } : { en: 'the station', ja: '駅' };
  return {
    part: 'kalau',
    question: { ms: `Berapa lama ke ${place}?`, en: `How long does it take to get to ${P.en}?`, ja: `${P.ja}までどのくらいかかりますか。` },
    cue: { kind: 'fork', rule: R.id, map: [0, 1] },
    answer: claimReading({ rel: 'cond', rule: 'sesak', c, o: c, form: 'back' }, 'kalau'),
    answerMeaning: m,
    options: [say(c, c), say(c, 1 - c), say(1 - c, c)],
  };
}

/** «Saya naik teksi atau jalan kaki?» → «Kalau jauh, naik teksi.» (g05). */
export function jarakExchange(c: number): Exchange {
  const say = (cc: number, o: number) => claimReading({ rel: 'cond', rule: 'jarak', c: cc, o, form: 'front' }, 'kalau').text;
  return {
    part: 'kalau',
    question: { ms: 'Saya naik teksi atau jalan kaki?', en: 'Should I take a taxi or walk?', ja: 'タクシーに乗ったほうがいいですか、歩いたほうがいいですか。' },
    cue: { kind: 'fork', rule: 'jarak', map: [0, 1] },
    answer: claimReading({ rel: 'cond', rule: 'jarak', c, o: c, form: 'front' }, 'kalau'),
    answerMeaning: claimMeaning({ rel: 'cond', rule: 'jarak', c, o: c }),
    options: [say(c, c), say(c, 1 - c), say(1 - c, c)],
  };
}

/** Every exchange the drill can ask (for the guard and the review file). */
export function allExchanges(): Exchange[] {
  const rng = fixedRng();
  const out: Exchange[] = [];
  for (const t of ORDER_TRIPLES) for (const prev of [false, true]) out.push(bilaExchange(t, prev));
  for (const subj of SUBJ_ORDER) CAUSE_PAIRS.forEach((_, pair) => (['kenapa', 'mengapa', 'apa sebab'] as WhyWord[]).forEach((why) => { for (let k = 0; k < 6; k++) out.push(sebabExchange(subj, pair, why, rng)); }));
  for (const T of THINGS) for (const f of T.flavours) for (const g of [true, false]) out.push(tetapiExchange(T.id, f, g));
  for (const route of ROUTES) for (const P of PLACES) out.push(routeExchange(route, P.id));
  for (const c of [0, 1]) for (const p of ['pejabat', 'stesen'] as const) out.push(lamaExchange(c, p));
  for (const c of [0, 1]) out.push(jarakExchange(c));
  return out;
}

export function randomExchange(part: SambungPart, rng: Rng): Exchange {
  switch (part) {
    case 'sebelum': return bilaExchange(pick(rng, ORDER_TRIPLES), rng() < 0.5);
    case 'sebab': return sebabExchange(pick(rng, SUBJ_ORDER), Math.floor(rng() * CAUSE_PAIRS.length), pick(rng, ['kenapa', 'kenapa', 'mengapa', 'apa sebab'] as WhyWord[]), rng);
    case 'tetapi': {
      const T = pick(rng, THINGS);
      return tetapiExchange(T.id, pick(rng, T.flavours), rng() < 0.5);
    }
    case 'kemudian': return routeExchange(pick(rng, ROUTES), pick(rng, PLACES).id);
    case 'kalau': return rng() < 0.5 ? lamaExchange(rng() < 0.5 ? 0 : 1, pick(rng, ['pejabat', 'stesen'] as const)) : jarakExchange(rng() < 0.5 ? 0 : 1);
  }
}

// ---------------------------------------------------------------- questions

export interface SambungQuestion {
  part: SambungPart;
  /** read: see the picture, pick the Malay. pick: read the Malay, pick the picture. build: build it from tiles. reply: answer the question. */
  dir: 'read' | 'pick' | 'build' | 'reply';
  shown: SambungShown;
  /** reply: the picture that holds the answer. */
  cue?: SambungShown;
  options: SambungShown[];
  answer: number;
  reading: Reading;
  meaning: { en: string; ja: string };
  questionMeaning?: { en: string; ja: string };
  /** build: the tiles, shuffled (the sentence's tiles plus two decoys); the tiles in order are `tilesAnswer`. */
  blocks?: string[];
  tilesAnswer?: string[];
  /** build: every wording true of the picture (normalised): a build is right when it says any of them. */
  accept?: string[];
  /** Level 2 (sambung2.ts): the level the question was made at (14) and the chapter its answer belongs to («Bab 14»). */
  level?: 14;
  ch?: number;
}

/** Phrases that stay one tile in a build («pergi kerja», «lampu isyarat», «mi ini», «lebih kurang» …). */
export const TILE_CHUNKS: string[] = [
  ...new Set([
    ...ACTS.flatMap((a) => [a.clause, a.after]),
    'jalan terus', 'belok kiri', 'belok kanan', 'lampu isyarat', 'naik tangga', 'tingkat dua',
    ...THINGS.map((t) => t.ms), 'tidak sedap', 'tidak pedas', 'tidak manis', 'tidak masin',
    ...OUTCOMES.map((o) => o.ms),
    // Level 2 (sambung2.ts): none of these is in a Level 1 sentence, so Level 1 tiles do not change.
    ...OUTCOMES2.map((o) => o.ms), 'bangun awal', 'tidak lambat', 'tidak dahaga', 'tidak penat', 'tidak lapar', 'bahasa melayu', 'oleh itu', 'pergi kerja',
    'lebih kurang', 'dua puluh minit', 'empat puluh minit', 'tidak sesak', 'naik teksi', 'jalan kaki', 'air sejuk', 'teh panas', 'tidak beli', 'tidak makan', 'tidak jauh',
  ].filter((x) => x.includes(' '))),
].sort((a, b) => b.length - a.length);

/** The tiles of a sentence: words, but a chunk («pergi kerja», «belok kanan») is one tile. */
export function tilesOf(text: string): string[] {
  const body = text.replace(/[.?!,]/g, '');
  const out: string[] = [];
  let rest = body;
  while (rest.length) {
    rest = rest.trimStart();
    if (!rest) break;
    const n = TILE_CHUNKS.find((x) => rest.toLowerCase().startsWith(x) && (rest.length === x.length || rest[x.length] === ' '));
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

/** Decoy tiles for a build: the other linker or a swapped word (left or right, near or far, the opposite point). */
function decoysFor(part: SambungPart, tiles: string[], rng: Rng): string[] {
  const lower = tiles.map((x) => x.toLowerCase());
  const cand: string[] = [];
  const swap: Record<string, string[]> = {
    sebelum: ['selepas'], selepas: ['sebelum'], sebab: ['tetapi'], kerana: ['tetapi'], tetapi: ['sebab'],
    'belok kiri': ['belok kanan'], 'belok kanan': ['belok kiri'], 'lampu isyarat': ['simpang'], simpang: ['bulatan'], bulatan: ['lampu isyarat'],
    jauh: ['dekat'], dekat: ['jauh'], sesak: ['tidak sesak'], 'tidak sesak': ['sesak'], 'dua puluh minit': ['empat puluh minit'], 'empat puluh minit': ['dua puluh minit'],
    mahal: ['murah'], murah: ['mahal'], sedap: ['tidak sedap'], lapar: ['kenyang'], kenyang: ['lapar'], panas: ['sejuk'], lambat: ['awal'], awal: ['lambat'],
    'naik teksi': ['jalan kaki'], 'jalan kaki': ['naik teksi'],
    masin: ['sedap'], bising: ['sunyi'], sunyi: ['bising'], pahit: ['manis'], manis: ['pahit'],
  };
  for (const x of lower) for (const d of swap[x] ?? []) if (!lower.includes(d)) cand.push(d);
  // The order parts: the other linker; the sebab part: another reason.
  if (part === 'kemudian' && lower.includes('kemudian') && !lower.some((x) => x.startsWith('belok') || x === 'jalan terus' || x === 'naik tangga')) cand.unshift('selepas');
  if (part === 'sebab') cand.push(pick(rng, REASONS.map((r) => r.ms).filter((r) => !lower.includes(r))));
  if (part === 'tetapi') cand.push(...['murah', 'mahal'].filter((x) => !lower.includes(x)));
  const out: string[] = [];
  for (const d of cand) if (out.length < 2 && !out.includes(d)) out.push(d);
  for (const d of shuffled(rng, PART_FILLERS[part])) if (out.length < 2 && !out.includes(d) && !lower.includes(d)) out.push(d);
  return out;
}
/** Fillers when a sentence has fewer than two swappable words. */
const PART_FILLERS: Record<SambungPart, string[]> = {
  sebelum: ['sebelum', 'selepas', 'tidak'], sebab: ['tetapi', 'tidak'], tetapi: ['sebab', 'tidak'], kemudian: ['belok kiri', 'belok kanan', 'simpang'], kalau: ['tidak', 'sebab'],
};

function buildQ(part: SambungPart, s: SSentence, shown: SambungShown, rng: Rng, extra?: Partial<SambungQuestion>): SambungQuestion {
  const w = tilesOf(s.reading.text);
  const subj = 'subj' in s.claim ? s.claim.subj : undefined;
  return {
    part, dir: 'build', shown, options: [], answer: -1, reading: s.reading, meaning: { en: s.en, ja: s.ja },
    blocks: shuffled(rng, [...w, ...decoysFor(part, w, rng)]), tilesAnswer: w,
    accept: [...new Set([...trueForms(part, extra?.cue ?? shown, subj), ...accepted(s.reading).map(normal)])], ...extra,
  };
}

/** Does a built answer match? Any wording true of the picture counts (case, commas and the full stop ignored). */
export function buildMatches(q: SambungQuestion, built: string[]): boolean {
  const b = normal(built.join(' '));
  return (q.accept ?? accepted(q.reading).map(normal)).includes(b);
}

function choose(rng: Rng, right: SambungShown, wrong: SambungShown[], max = 3): { options: SambungShown[]; answer: number } {
  const seen = new Set([key(right)]);
  const picked: SambungShown[] = [];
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

/**
 * The wrong sentences tried first for a claim, best first. The pool holds only curated pairs (see `claimPool`), so every one
 * is a sentence that makes sense and is false of the picture: the right pair with the linker swapped or the order reversed,
 * then another curated pair that shares a word with it, then any other curated pair. One wording per meaning.
 */
function rivalClaims(c: Claim, part: SambungPart, shown: SambungShown, rng: Rng): Claim[] {
  const pool = claimPool(part, shown).filter((d) => !holds(d, shown));
  const layout = (f?: string) => (f === 'kemudian' ? 'kemudian' : f?.endsWith('-front') ? 'front' : 'back');
  const meaning = (d: Claim): string => {
    switch (d.rel) {
      case 'order': return `${d.subj}|${d.a}|${d.b}`;
      case 'route': return `${d.a}|${d.b}`;
      case 'cause': return `${d.subj}|${d.reason}|${d.out}`;
      case 'contrast': return `${d.x}|${d.y}`;
      case 'cond': return `${d.rule}|${d.c}|${d.o}`;
    }
  };
  let groups: Claim[][];
  switch (c.rel) {
    case 'order': {
      const p = pool.filter((d) => d.rel === 'order' && d.subj === c.subj && layout(d.form) === layout(c.form));
      const flip = (d: Claim) => d.rel === 'order' && d.a === c.b && d.b === c.a;
      const shares = (d: Claim) => d.rel === 'order' && [d.a, d.b].some((x) => x === c.a || x === c.b);
      groups = [p.filter(flip), p.filter((d) => !flip(d) && shares(d)), p.filter((d) => !flip(d) && !shares(d))];
      break;
    }
    case 'route': {
      const p = pool.filter((d) => d.rel === 'route');
      const flip = (d: Claim) => d.rel === 'route' && d.a === c.b && d.b === c.a;
      const near = (d: Claim) => d.rel === 'route' && (d.a === c.a || d.b === c.b) && stepOf(d.a).ms.split(' ')[0] === stepOf(c.a).ms.split(' ')[0];
      groups = [p.filter(flip), p.filter((d) => !flip(d) && near(d)), p.filter((d) => !flip(d) && !near(d))];
      break;
    }
    case 'cause': {
      const p = pool.filter((d) => d.rel === 'cause' && d.subj === c.subj && d.form === c.form);
      groups = [p];
      break;
    }
    case 'contrast': {
      const goodFirst = propOf(c.x).pol === 1;
      const p = pool.filter((d) => d.rel === 'contrast' && (propOf(d.x).pol === 1) === goodFirst);
      const shares = (d: Claim) => d.rel === 'contrast' && [d.x, d.y].some((x) => x === c.x || x === c.y);
      groups = [p.filter(shares), p.filter((d) => !shares(d))];
      break;
    }
    case 'cond': {
      const p = pool.filter((d) => d.rel === 'cond' && d.form === c.form && !d.alt);
      const sameRule = (d: Claim) => d.rel === 'cond' && d.rule === c.rule;
      groups = [p.filter(sameRule), p.filter((d) => !sameRule(d))];
      break;
    }
  }
  const seen = new Set<string>();
  const out: Claim[] = [];
  for (const g of groups) for (const d of shuffled(rng, g)) if (!seen.has(meaning(d))) { seen.add(meaning(d)); out.push(d); }
  return out;
}

function readQ(part: SambungPart, s: SSentence, shown: SambungShown, rng: Rng): SambungQuestion {
  const subj = 'subj' in s.claim ? s.claim.subj : undefined;
  const ok = trueForms(part, shown, subj);
  const texts: string[] = [];
  for (const d of rivalClaims(s.claim, part, shown, rng)) {
    const r = claimReading(d, part);
    if (accepted(r).some((x) => ok.has(normal(x))) || texts.includes(r.text) || r.text === s.reading.text) continue;
    texts.push(r.text);
    if (texts.length === 3) break;
  }
  const { options, answer } = choose(rng, { kind: 'ms', text: s.reading.text }, texts.map((text) => ({ kind: 'ms', text })));
  return { part, dir: 'read', shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja } };
}

function pickQ(part: SambungPart, s: SSentence, shown: SambungShown, rng: Rng): SambungQuestion {
  const { options, answer } = choose(rng, shown, wrongPictures(s.claim, part, rng));
  return { part, dir: 'pick', shown: { kind: 'ms', text: s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja } };
}

function replyQ(e: Exchange, rng: Rng): SambungQuestion {
  const opts = shuffled(rng, e.options.map((text) => ({ kind: 'ms', text }) as SambungShown));
  return {
    part: e.part, dir: 'reply', shown: { kind: 'ms', text: e.question.ms }, cue: e.cue, options: opts,
    answer: opts.findIndex((o) => o.kind === 'ms' && o.text === e.answer.text), reading: e.answer, meaning: e.answerMeaning,
    questionMeaning: { en: e.question.en, ja: e.question.ja },
  };
}

/** One question of a part, in a given direction. */
export function question(part: SambungPart, dir: SambungQuestion['dir'], rng: Rng = Math.random): SambungQuestion {
  if (dir === 'reply') return replyQ(randomExchange(part, rng), rng);
  return sentenceQuestion(claimSentence(pick(rng, partClaims(part)), part), dir, rng);
}

/** A read, pick or build question about one sentence (its own picture). */
export function sentenceQuestion(s: SSentence, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random): SambungQuestion {
  const shown = pictureFor(s.claim);
  if (dir === 'build') return buildQ(s.part, s, shown, rng);
  return dir === 'pick' ? pickQ(s.part, s, shown, rng) : readQ(s.part, s, shown, rng);
}

/** The directions of a round of 8 (every part has a reply step: each chapter's dialogue or frame asks and answers it). */
const ROUND_DIRS: SambungQuestion['dir'][] = ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'];

/** One round of a part: 8 questions. */
export function round(part: SambungPart, rng: Rng = Math.random, size = 8): SambungQuestion[] {
  const out: SambungQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 10; i++) {
    const q = question(part, ROUND_DIRS[out.length % ROUND_DIRS.length], rng);
    const k = `${q.dir}|${q.reading.text}|${q.shown.kind === 'ms' ? q.shown.text : ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

/** Every Malay string a question can show or speak. */
export function questionStrings(q: SambungQuestion): string[] {
  const out = [...accepted(q.reading)];
  if (q.shown.kind === 'ms') out.push(q.shown.text);
  for (const o of q.options) if (o.kind === 'ms') out.push(o.text);
  if (q.blocks) out.push(q.blocks.join(' '));
  return out;
}

/** The mistake-log item ID of a question: one per part and right answer. */
export function sambungItem(q: SambungQuestion): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `sambung:ms:${q.part}:${ask}${q.reading.text}`;
}

/** Every decoy tile a part can show (for the guard, at the part's chapter). */
export function decoyWords(part: SambungPart): string[] {
  const rng = fixedRng();
  const out = new Set<string>(PART_FILLERS[part]);
  for (const s of partSentences(part)) for (let k = 0; k < 3; k++) for (const d of decoysFor(part, tilesOf(s.reading.text), rng)) out.add(d);
  return [...out];
}

/** A fixed generator for the enumerations: the words do not depend on it. */
function fixedRng(): Rng {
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
 * Malay episodes that use a part's linker in a line the learner says at band 1 or 2, checked in Hanashishou's own
 * story files (content/packs/<pack>/targets/ms/story/<episode>.ink) at the pinned commit 0c6cef2 (the one
 * content/concepts/hanashishou-index.json records; the index lists the episodes and their course chapter, not their lines):
 *   sebelum  office/annual_leave «Saya beri nota saya sebelum pergi.»; health/pharmacy_advice «… selepas makan, betul?»
 *   sebab    social/trio_movie_night «Jom tengok muzikal malam ini, sebab giliran Mira.»; home-condo/blocked_car «… sebab saya.»
 *   tetapi   office/feedback_junior «Datanya sangat bagus. Tapi teks banyak sangat.»; daily-life/phone_plan «Terima kasih, tapi …»
 *            (both say the spoken «tapi»)
 *   kemudian daily-life/ask_directions «Terus, kemudian kiri di bank?»
 *   kalau    health/physio_session «Okey ke kalau sakit masa buat?»; social/jinx_board_game «Okey, kalau saya dapat enam, …»
 * Every one is placed at course chapter 14 to 16 (upper A2), after this drill. The link is a plain #/play link (as in Sudah &
 * Selalu): Kata-Kata does not send Hanashishou's link parameters yet (target, from=katakata, back), so the episode opens in
 * whatever language Hanashishou is set to.
 */
export const HS_EPISODES: Record<SambungPart, Array<{ pack: string; episode: string; chapter: number }>> = {
  sebelum: [{ pack: 'office', episode: 'annual_leave', chapter: 16 }, { pack: 'health', episode: 'pharmacy_advice', chapter: 16 }],
  sebab: [{ pack: 'social', episode: 'trio_movie_night', chapter: 14 }, { pack: 'home-condo', episode: 'blocked_car', chapter: 16 }],
  tetapi: [{ pack: 'office', episode: 'feedback_junior', chapter: 14 }, { pack: 'daily-life', episode: 'phone_plan', chapter: 14 }],
  kemudian: [{ pack: 'daily-life', episode: 'ask_directions', chapter: 14 }],
  kalau: [{ pack: 'health', episode: 'physio_session', chapter: 14 }, { pack: 'social', episode: 'jinx_board_game', chapter: 14 }],
};
