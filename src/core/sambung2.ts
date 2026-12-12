// Sebab & Kalau Level 2 (A2, chapter 14): the linkers of Kelas chapter 14 «Reasons, conditions, purpose», on the same pictures as
// Level 1 and two new ones. Pure generators (no DOM) like sambung.ts; tests/unit/sambung2.test.ts runs the stage checker at
// chapter 14 over every string a Level 2 part can show (and checks that they fail at chapter 13).
//
// What each part adds, per Guru content/guru/ms/c14.json and the Kelas frames content/ms/kelas/c14.json:
//   sebelum  «sambil» (g06, f05 «Dia makan sambil membaca surat khabar.»): two things at the same time, against «sebelum»,
//            «selepas» and «kemudian» (one after the other). The scenario's «Kita boleh bercakap sambil berjalan.» gives «kita».
//   sebab    «jadi» (so; «oleh itu» in writing, g08) on the Level 1 reason pictures, reason first; «supaya» (g04, f03 «Saya bangun
//            awal supaya saya tidak lambat.»): what you do for a goal, against «kerana» (the reason before it).
//   tetapi   «walaupun» (g05, f04 «Walaupun hujan, saya mahu berjalan kaki.»): no «tetapi» in the second half; «namun» is the
//            written «tetapi» (g08).
//   kemudian «Mula-mula …, kemudian …, akhirnya …» (g07, f06); «seterusnya» is the written «kemudian» (g08).
//   kalau    «jika» (g02, g08: «kalau» everyday, «jika» in writing); «Kalau …, apa awak buat?» (g02's question and answer).
//   The two formal Kelas c14 cards of 12 Dec 2026 (Sam: «Let's do the teaching of the 18 words») join the readings as formal variants:
//   «sekiranya» (ms-c14-030, L-2051) beside «jika», and «Walau bagaimanapun, …» (ms-c14-032, L-2057) beside «namun».
// Words: Kelas core rows placed at chapter 14 or earlier only. «hujan» and «cuaca» (the frames' own words) are Dunia rows, so the
// drill keeps to reasons and conditions it already has (the report lists them as wanted).
//
// As at Level 1, every sentence is a claim about a picture and an option is right exactly when its claim is true of the picture
// (holds2). Two new pictures: 'both' (two things at once, «sambil») and 'purpose' (a thing done ⇒ 🎯 its goal, «supaya»), drawn
// apart from a reason (💡 ⇒ what it led to), so «Saya naik teksi supaya saya tidak lambat.» and «Saya naik teksi kerana saya
// lambat.» are told apart by the picture. English and Japanese meanings are drafts (Japanese ja_review: pending).

import { accepted, type Reading, type Rng } from './nombor';
import {
  actOf, allForms, CAUSE_PAIRS, CAUSE_PAIRS2, claimMeaning, evalPairs, formsOf, holds, ORDER_NO_FLIP, ORDER_TRIPLES, outcomeOf, propOf, questionStrings, reasonOf,
  ruleOf, RULES, RULES2, SAMBUNG_PARTS, shuffled, SUBJECTS, thingOf, THINGS, tilesOf, type Act, type Claim, type SambungPart, type SambungQuestion, type SambungShown,
  type SubjId,
} from './sambung';

/** The chapter of Level 2: every part opens at chapter 14, where Kelas teaches the linkers. */
export type SambungLevel2 = 14;
export const SAMBUNG_L2_CHAPTER: SambungLevel2 = 14;
/** The chapter each part's Level 2 opens at (read by tools/concepts-check.mjs for #/sambung/ms/<part>/2). */
export const L2_PART_CHAPTER: Record<SambungPart, number> = { sebelum: 14, sebab: 14, tetapi: 14, kemudian: 14, kalau: 14 };
export const L2_PARTS: SambungPart[] = SAMBUNG_PARTS.filter((p) => L2_PART_CHAPTER[p] !== undefined);
/** The Level 2 level of a learner at a chapter: null before chapter 14. */
export const sambungLevel2 = (chapter: number): SambungLevel2 | null => (chapter >= SAMBUNG_L2_CHAPTER ? SAMBUNG_L2_CHAPTER : null);
export const l2Open = (part: SambungPart, level: number): boolean => level >= L2_PART_CHAPTER[part];

/** What each part's Level 2 drills (Malay; the linkers themselves). */
export const SAMBUNG_PART_MS2: Record<SambungPart, string> = {
  sebelum: 'Sambil', sebab: 'Jadi / Supaya', tetapi: 'Walaupun', kemudian: 'Mula-mula … akhirnya', kalau: 'Kalau / Jika',
};
/** The Guru points and Kelas frames each Level 2 part drills. */
export const PART_SOURCES2: Record<SambungPart, { points: string[]; frames: string[] }> = {
  sebelum: { points: ['ms-c14-g06'], frames: ['ms-c14-f05'] },
  sebab: { points: ['ms-c14-g03', 'ms-c14-g04', 'ms-c14-g08'], frames: ['ms-c14-f02', 'ms-c14-f03'] },
  tetapi: { points: ['ms-c14-g05', 'ms-c14-g08'], frames: ['ms-c14-f04'] },
  kemudian: { points: ['ms-c14-g07', 'ms-c14-g08'], frames: ['ms-c14-f06'] },
  kalau: { points: ['ms-c14-g02', 'ms-c14-g08'], frames: ['ms-c14-f01'] },
};
/** The Level 2 grammar words and their ledger rows (all Kelas core, chapter 14 unless noted). */
export const WORDS2: Record<string, string[]> = {
  sambil: ['L-1205'], jadi: ['L-1217'], 'oleh itu': ['L-1207'], supaya: ['L-1201'], walaupun: ['L-1202'], namun: ['L-1206'],
  'mula-mula': ['L-1209'], kemudian: ['L-0320'], seterusnya: ['L-1210'], akhirnya: ['L-1208'], kalau: ['L-0341'], jika: ['L-1203'],
  sekiranya: ['L-2051'], 'walau bagaimanapun': ['L-2057'],
  kerana: ['L-1050'], sebab: ['L-0688'], kenapa: ['L-1009'], apa: ['L-0010'], buat: ['L-1076'], awak: ['L-0038'], kita: ['L-0045'],
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });
const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
const pick = <T,>(rng: Rng, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const key = (s: SambungShown) => JSON.stringify(s);

// ---------------------------------------------------------------- closed lists

/** Two things at the same time («sambil»): the main activity, the one alongside it, and who does them. */
export const WHILE_PAIRS: Array<{ a: string; b: string; subjs: SubjId[] }> = [
  { a: 'makan', b: 'baca', subjs: ['saya', 'dia'] },
  { a: 'minumteh', b: 'buku', subjs: ['saya', 'dia'] },
  { a: 'masak', b: 'muzik', subjs: ['saya', 'dia'] },
  { a: 'berjalan', b: 'cakap', subjs: ['kita'] },
  { a: 'makan', b: 'cakap', subjs: ['kita'] },
];

/** Something done for a goal («supaya»), with the reason picture it is told apart from where Level 1 or 2 has one. */
export interface Purpose {
  id: string;
  act: { ms: string; ledger: string[]; icon: string; en: { base: string; s: string; q: string }; ja: { masu: string; q: string } };
  goal: { ms: string; ledger: string[]; icon: string; not: boolean; en: { i: string; s3: string }; ja: string };
  /** The reason picture with the same thing done (reason ⇒ it): «Saya naik teksi kerana saya lambat.». */
  twin?: [string, string];
}
const LAMBAT = { ms: 'tidak lambat', ledger: ['L-0030', 'L-0207'], icon: '⏰❗', not: true, en: { i: "I'm not late", s3: "he/she isn't late" }, ja: '遅れないように' };
export const PURPOSES: Purpose[] = [
  { id: 'awal', act: { ms: 'bangun awal', ledger: ['L-0550', 'L-0206'], icon: '⏰', en: { base: 'get up early', s: 'gets up early', q: 'do you get up early' }, ja: { masu: '早く起きます', q: '早く起きるんですか' } }, goal: LAMBAT },
  { id: 'teksi', act: { ms: 'naik teksi', ledger: ['L-0323', 'L-0339'], icon: '🚕', en: { base: 'take a taxi', s: 'takes a taxi', q: 'are you taking a taxi' }, ja: { masu: 'タクシーに乗ります', q: 'タクシーに乗るんですか' } }, goal: LAMBAT, twin: ['lambat', 'teksi'] },
  { id: 'air', act: { ms: 'minum air', ledger: ['L-0198', 'L-0259'], icon: '🥤', en: { base: 'drink water', s: 'drinks water', q: 'are you drinking water' }, ja: { masu: '水を飲みます', q: '水を飲むんですか' } }, goal: { ms: 'tidak dahaga', ledger: ['L-0030', 'L-0252'], icon: '🥵', not: true, en: { i: "I'm not thirsty", s3: "he/she isn't thirsty" }, ja: 'のどがかわかないように' }, twin: ['dahaga', 'air'] },
  { id: 'berehat', act: { ms: 'berehat', ledger: ['L-1093'], icon: '🛋️', en: { base: 'rest', s: 'rests', q: 'are you resting' }, ja: { masu: '休みます', q: '休むんですか' } }, goal: { ms: 'tidak penat', ledger: ['L-0030', 'L-0249'], icon: '😫', not: true, en: { i: "I'm not tired", s3: "he/she isn't tired" }, ja: '疲れないように' }, twin: ['penat', 'berehat'] },
  { id: 'makan', act: { ms: 'makan', ledger: ['L-0197'], icon: '🍽️', en: { base: 'eat', s: 'eats', q: 'are you eating' }, ja: { masu: '食べます', q: '食べるんですか' } }, goal: { ms: 'tidak lapar', ledger: ['L-0030', 'L-0250'], icon: '🤤', not: true, en: { i: "I'm not hungry", s3: "he/she isn't hungry" }, ja: 'おなかがすかないように' }, twin: ['lapar', 'makan'] },
  { id: 'belajar', act: { ms: 'belajar', ledger: ['L-0069'], icon: '📚', en: { base: 'study', s: 'studies', q: 'do you study' }, ja: { masu: '勉強します', q: '勉強するんですか' } }, goal: { ms: 'boleh bercakap bahasa Melayu', ledger: ['L-0076', 'L-1091', 'L-1016', 'L-1017'], icon: '🗣️', not: false, en: { i: 'I can speak Malay', s3: 'he/she can speak Malay' }, ja: 'マレー語が話せるように' } },
];
export const purposeOf = (id: string): Purpose => PURPOSES.find((p) => p.id === id)!;
/** Every reason picture of Level 2: Level 1's and the two new ones (late ⇒ a taxi, tired ⇒ a rest). */
export const CAUSES2: Array<[string, string]> = [...CAUSE_PAIRS, ...CAUSE_PAIRS2];

/** Three-step days for «Mula-mula …, kemudian …, akhirnya …» (Level 1's reply days and two journeys). */
export const TRIPLES2: Array<[string, string, string]> = [...ORDER_TRIPLES, ['keretaapi', 'turun', 'kaki'], ['bas', 'turun', 'kaki'],
  // More days so a repeat round is not the same pictures (Sam, 12 Dec 2026): chapter 4 routines and chapter 7 journeys only.
  ['bangun', 'makan', 'kerja'], ['bangun', 'mandi', 'kerja'], ['kerja', 'balik', 'tidur'], ['kelas', 'makan', 'balik'],
  ['balik', 'mandi', 'tidur'], ['keretaapi', 'turun', 'teksi'], ['bas', 'turun', 'teksi']];
/** A three-step order is a day someone has: no pair in it the wrong way round (ORDER_NO_FLIP), every step once. */
export function tripleOk(t: string[]): boolean {
  if (new Set(t).size !== t.length) return false;
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (ORDER_NO_FLIP.some(([x, y]) => x === t[j] && y === t[i])) return false;
  // Getting about: you get off before you walk on, and you get on before you get off.
  const at = (id: string) => t.indexOf(id);
  if (at('turun') >= 0 && ['keretaapi', 'bas'].some((v) => at(v) > at('turun'))) return false;
  return true;
}
const perms3 = ([a, b, c]: [string, string, string]): Array<[string, string, string]> => [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]];

/** Rules of the kalau part: Level 1's and two new ones; the reply asks about the rules whose outcomes say «saya». */
export const RULES_L2 = [...RULES, ...RULES2];
export const REPLY_RULES2 = RULES_L2.filter((R) => R.outs.every((o) => o.ms.startsWith('saya '))).map((R) => R.id);

// ---------------------------------------------------------------- claims and pictures

export type Sem2 =
  | { rel: 'order'; subj: SubjId; a: string; b: string }
  | { rel: 'while'; subj: SubjId; a: string; b: string }
  | { rel: 'cause'; subj: SubjId; reason: string; out: string }
  | { rel: 'purpose'; subj: SubjId; id: string }
  | { rel: 'contrast'; thing: string; x: string; y: string }
  | { rel: 'seq3'; subj: SubjId; acts: [string, string, string] }
  | { rel: 'cond'; rule: string; c: number; o: number };
export type Claim2 = Sem2 & { form?: string };

/** Is a Level 2 claim true of a picture? Level 1 relations go by Level 1's `holds`. */
export function holds2(c: Claim2, shown: SambungShown): boolean {
  switch (c.rel) {
    case 'while': return shown.kind === 'both' && shown.acts.includes(c.a) && shown.acts.includes(c.b) && c.a !== c.b;
    case 'purpose': return shown.kind === 'purpose' && shown.id === c.id;
    case 'seq3': return shown.kind === 'seq' && shown.acts.length === 3 && shown.acts.every((x, i) => x === c.acts[i]);
    case 'order': return shown.kind === 'seq' && shown.acts.length === 2 && holds(c as Claim, shown);
    default: return holds(c as Claim, shown);
  }
}

/** The picture a true claim describes. */
export function pictureFor2(c: Claim2): SambungShown {
  switch (c.rel) {
    case 'order': return { kind: 'seq', acts: [c.a, c.b] };
    case 'while': return { kind: 'both', acts: [c.a, c.b] };
    case 'cause': return { kind: 'cause', reason: c.reason, out: c.out };
    case 'purpose': return { kind: 'purpose', id: c.id };
    case 'contrast': return { kind: 'eval', thing: c.thing, props: [c.x, c.y] };
    case 'seq3': return { kind: 'seq', acts: [...c.acts] };
    case 'cond': return { kind: 'fork', rule: c.rule, map: [0, 1] };
  }
}

// ---------------------------------------------------------------- wordings

export interface SSentence2 { part: SambungPart; claim: Claim2; reading: Reading; en: string; ja: string; ch: number }
interface Forms2 { reading: Reading; silent: string[] }

const subj = (s: SubjId, capital: boolean) => (capital ? cap(SUBJECTS[s].ms) : SUBJECTS[s].ms);
/** The order forms Level 2 shows beside «sambil» (Level 1's wordings, at chapter 7). */
export const ORDER_FORMS2 = ['selepas-front', 'kemudian', 'sebelum'];

function causeJadi(s: SubjId, reason: string, out: string, w: 'jadi' | 'oleh'): string {
  const r = reasonOf(reason).ms;
  const o = outcomeOf(out).ms;
  return w === 'jadi' ? `${subj(s, true)} ${r}, jadi ${subj(s, false)} ${o}.` : `${subj(s, true)} ${r}. Oleh itu, ${subj(s, false)} ${o}.`;
}

/** The wordings of a Level 2 claim: the one shown (with labelled others) and others a build may say. */
export function formsOf2(c: Claim2): Forms2 {
  switch (c.rel) {
    case 'order':
      return formsOf(c as Claim, 'kemudian');
    case 'while': {
      const a = actOf(c.a);
      const b = actOf(c.b);
      return { reading: reading(`${subj(c.subj, true)} ${a.clause} sambil ${b.clause}.`), silent: [`${subj(c.subj, true)} ${b.clause} sambil ${a.clause}.`] };
    }
    case 'cause': {
      const l1 = formsOf({ rel: 'cause', subj: c.subj, reason: c.reason, out: c.out, form: c.form === 'kerana' ? 'kerana' : 'sebab' }, 'sebab');
      const jadi = causeJadi(c.subj, c.reason, c.out, 'jadi');
      const oleh = causeJadi(c.subj, c.reason, c.out, 'oleh');
      if (c.form === 'kerana') return { reading: l1.reading, silent: [...l1.silent, jadi, oleh] };
      return { reading: reading(jadi, [{ text: oleh, label: 'formal' }]), silent: [...accepted(l1.reading), ...l1.silent] };
    }
    case 'purpose': {
      const P = purposeOf(c.id);
      const full = `${subj(c.subj, true)} ${P.act.ms} supaya ${subj(c.subj, false)} ${P.goal.ms}.`;
      return { reading: reading(full), silent: [`${subj(c.subj, true)} ${P.act.ms} supaya ${P.goal.ms}.`] };
    }
    case 'contrast': {
      const T = thingOf(c.thing);
      const x = propOf(c.x).ms;
      const y = propOf(c.y).ms;
      const front = `Walaupun ${x}, ${T.ms} ${y}.`;
      const back = `${cap(T.ms)} ${y} walaupun ${x}.`;
      const namun = `${cap(T.ms)} ${x}, namun ${y}.`;
      const walau = `${cap(T.ms)} ${x}. Walau bagaimanapun, ${T.ms} ${y}.`;
      // A build may also say it with «tetapi» (Level 1), either way round: it is just as true of the picture.
      const l1 = [...allForms({ rel: 'contrast', thing: c.thing, x: c.x, y: c.y }, 'tetapi'), ...allForms({ rel: 'contrast', thing: c.thing, x: c.y, y: c.x }, 'tetapi')].filter((t) => !/\btapi\b/.test(t));
      const shown = c.form === 'walaupun-back' ? reading(back, [{ text: front, label: 'also' }, { text: namun, label: 'formal' }, { text: walau, label: 'formal' }]) : reading(front, [{ text: back, label: 'also' }, { text: namun, label: 'formal' }, { text: walau, label: 'formal' }]);
      return { reading: shown, silent: l1 };
    }
    case 'seq3': {
      const [a, b, x] = c.acts.map(actOf);
      const s = subj(c.subj, false);
      const say = (then: string, again: boolean) => `Mula-mula ${s} ${a.clause}, ${then} ${again ? s + ' ' : ''}${b.clause}, akhirnya ${again ? s + ' ' : ''}${x.clause}.`;
      return { reading: reading(say('kemudian', true), [{ text: say('seterusnya', true), label: 'formal' }]), silent: [say('kemudian', false), say('seterusnya', false)] };
    }
    case 'cond': {
      const R = ruleOf(c.rule);
      const cond = R.conds[c.c].ms;
      const out = R.outs[c.o].ms;
      const front = (w: string) => `${cap(w)} ${cond}, ${out}.`;
      const back = (w: string) => `${cap(out)}${R.comma ? ',' : ''} ${w} ${cond}.`;
      const formal = [front('sekiranya'), back('sekiranya')];
      if (c.form === 'jika') return { reading: reading(front('jika'), [{ text: front('kalau'), label: 'everyday' }, { text: front('sekiranya'), label: 'formal' }]), silent: [back('kalau'), back('jika'), back('sekiranya')] };
      if (c.form === 'back') return { reading: reading(back('kalau'), [{ text: front('kalau'), label: 'also' }, { text: back('jika'), label: 'formal' }]), silent: [front('jika'), ...formal] };
      return { reading: reading(front('kalau'), [{ text: front('jika'), label: 'formal' }, { text: back('kalau'), label: 'also' }]), silent: [back('jika'), ...formal] };
    }
  }
}
export const claimReading2 = (c: Claim2): Reading => formsOf2(c).reading;
export const allForms2 = (c: Claim2): string[] => {
  const f = formsOf2(c);
  return [...accepted(f.reading), ...f.silent];
};

const v = (s: SubjId, a: { base: string; s: string }) => (SUBJECTS[s].third ? a.s : a.base);

/** English and Japanese meanings of a Level 2 claim (drafts). */
export function claimMeaning2(c: Claim2): { en: string; ja: string } {
  const S = (s: SubjId) => SUBJECTS[s];
  switch (c.rel) {
    case 'order':
    case 'cond':
      return claimMeaning(c as Claim);
    case 'while': {
      const a = actOf(c.a);
      const b = actOf(c.b);
      return { en: `${cap(S(c.subj).en)} ${v(c.subj, a.en)} while ${b.en.ing}.`, ja: `${S(c.subj).ja}${b.ja.nagara}${a.ja.masu}。` };
    }
    case 'cause': {
      if (c.form === 'kerana') return claimMeaning(c as Claim);
      const r = reasonOf(c.reason);
      const o = outcomeOf(c.out);
      return { en: `${cap(S(c.subj).enBe)} ${r.en}, so ${c.subj === 'saya' ? o.en.i : o.en.s3}.`, ja: `${S(c.subj).ja}${r.ja.replace(/ので$/, 'から')}、${o.ja}。` };
    }
    case 'purpose': {
      const P = purposeOf(c.id);
      return { en: `${cap(S(c.subj).en)} ${v(c.subj, P.act.en)} so that ${c.subj === 'saya' ? P.goal.en.i : P.goal.en.s3}.`, ja: `${S(c.subj).ja}${P.goal.ja}、${P.act.ja.masu}。` };
    }
    case 'contrast': {
      const T = thingOf(c.thing);
      const x = propOf(c.x);
      const y = propOf(c.y);
      const it = T.enBe === 'are' ? "they're" : "it's";
      const ja = `${T.ja}${x.ja.kedo}、${y.ja.desu}。`;
      return c.form === 'walaupun-back'
        ? { en: `${T.en} ${T.enBe} ${y.en}, although ${it} ${x.en}.`, ja }
        : { en: `Although ${T.en[0].toLowerCase() + T.en.slice(1)} ${T.enBe} ${x.en}, ${it} ${y.en}.`, ja };
    }
    case 'seq3': {
      const [a, b, x] = c.acts.map(actOf);
      const s = S(c.subj);
      return { en: `First ${s.en} ${v(c.subj, a.en)}, then ${s.en} ${v(c.subj, b.en)}, and finally ${s.en} ${v(c.subj, x.en)}.`, ja: `${s.ja}まず${a.ja.te}、それから${b.ja.te}、最後に${x.ja.masu}。` };
    }
  }
}

/** The chapter a Level 2 sentence belongs to: 14 when it says a chapter 14 linker; the «sebelum», «selepas» and «kemudian» lines
 * beside «sambil» belong to the chapter of their newest verb (10 or 11). */
export function sentenceChapter2(c: Claim2): number {
  if (c.rel === 'order') return Math.max(actOf(c.a).chapter, actOf(c.b).chapter);
  // «kerana» lines (Level 1's wording, beside «jadi» and «supaya»): chapter 5, or the chapter of «naik teksi» (7) and «berehat» (10).
  if (c.rel === 'cause' && c.form === 'kerana') return c.out === 'berehat' ? 10 : c.out === 'teksi' ? 7 : 5;
  return SAMBUNG_L2_CHAPTER;
}

export function claimSentence2(c: Claim2, part: SambungPart): SSentence2 {
  const m = claimMeaning2(c);
  return { part, claim: c, reading: claimReading2(c), en: m.en, ja: m.ja, ch: sentenceChapter2(c) };
}

// ---------------------------------------------------------------- every claim of a part

/** Every claim a Level 2 part's questions can be about, in each wording it shows. */
export function partClaims2(part: SambungPart): Claim2[] {
  const out: Claim2[] = [];
  switch (part) {
    case 'sebelum':
      for (const { a, b, subjs } of WHILE_PAIRS)
        for (const s of subjs) {
          out.push({ rel: 'while', subj: s, a, b });
          for (const form of ORDER_FORMS2) out.push({ rel: 'order', subj: s, a, b, form }, { rel: 'order', subj: s, a: b, b: a, form });
        }
      break;
    case 'sebab':
      for (const s of ['saya', 'dia'] as SubjId[]) {
        for (const [reason, o] of CAUSES2) for (const form of ['jadi', 'kerana']) out.push({ rel: 'cause', subj: s, reason, out: o, form });
        for (const P of PURPOSES) out.push({ rel: 'purpose', subj: s, id: P.id });
      }
      break;
    case 'tetapi':
      for (const T of THINGS) for (const [g, b] of evalPairs(T.id)) for (const form of ['walaupun', 'walaupun-back']) out.push({ rel: 'contrast', thing: T.id, x: b, y: g, form }, { rel: 'contrast', thing: T.id, x: g, y: b, form });
      break;
    case 'kemudian':
      for (const s of ['saya', 'dia'] as SubjId[]) for (const t of TRIPLES2) out.push({ rel: 'seq3', subj: s, acts: t });
      break;
    case 'kalau':
      for (const R of RULES_L2) for (const c of [0, 1]) for (const form of ['front', 'jika', 'back']) out.push({ rel: 'cond', rule: R.id, c, o: c, form });
      break;
  }
  return out;
}
export const partSentences2 = (part: SambungPart): SSentence2[] => partClaims2(part).map((c) => claimSentence2(c, part));
export const allSentences2 = (): SSentence2[] => L2_PARTS.flatMap(partSentences2);

/** The claims that could be said about a picture in a part (true or false): the curated pool, for wrong options and builds. */
export function claimPool2(part: SambungPart, shown: SambungShown): Claim2[] {
  const out = partClaims2(part);
  // A kalau picture: its branches swapped too, where both crossings still make sense (Level 1's `alsoOk`).
  if (part === 'kalau' && shown.kind === 'fork') {
    const R = ruleOf(shown.rule);
    for (const [c, o] of R.alsoOk ?? []) for (const form of ['front', 'jika', 'back']) out.push({ rel: 'cond', rule: R.id, c, o, form });
  }
  // A kemudian picture: the same three steps in any order that is still a day.
  if (part === 'kemudian' && shown.kind === 'seq' && shown.acts.length === 3)
    for (const s of ['saya', 'dia'] as SubjId[]) for (const t of perms3(shown.acts as [string, string, string])) if (tripleOk(t)) out.push({ rel: 'seq3', subj: s, acts: t });
  return out;
}

/** Every wording true of a picture in a part (normalised): what a build is checked against. */
export function trueForms2(part: SambungPart, shown: SambungShown, s?: SubjId): Set<string> {
  const out = new Set<string>();
  for (const c of claimPool2(part, shown)) {
    if ('subj' in c && s && c.subj !== s) continue;
    if (holds2(c, shown)) for (const f of allForms2(c)) out.add(normal(f));
  }
  return out;
}

// ---------------------------------------------------------------- wrong options

/** Is a picture one a part's Level 2 may offer (curated: nothing else is drawn)? */
export function curatedPicture2(part: SambungPart, s: SambungShown): boolean {
  switch (s.kind) {
    case 'both': return WHILE_PAIRS.some(({ a, b }) => (s.acts[0] === a && s.acts[1] === b) || (s.acts[0] === b && s.acts[1] === a));
    case 'seq':
      if (s.acts.length === 3) return part === 'kemudian' && tripleOk(s.acts);
      return part === 'sebelum' && WHILE_PAIRS.some(({ a, b }) => (s.acts[0] === a && s.acts[1] === b) || (s.acts[0] === b && s.acts[1] === a));
    case 'purpose': return PURPOSES.some((P) => P.id === s.id);
    case 'cause': return CAUSES2.some(([r, o]) => r === s.reason && o === s.out);
    case 'eval': return evalPairs(s.thing).some(([g, b]) => s.props.includes(g) && s.props.includes(b));
    case 'fork': {
      const R = ruleOf(s.rule);
      if (!R || !RULES_L2.includes(R)) return false;
      return (s.map[0] === 0 && s.map[1] === 1) || (s.map[0] === 1 && s.map[1] === 0 && [[0, 1], [1, 0]].every(([c, o]) => (R.alsoOk ?? []).some(([cc, oo]) => cc === c && oo === o)));
    }
    default: return false;
  }
}

/** Wrong pictures for a claim, best first: the picture it is most easily confused with, then others of the part. Always curated. */
function wrongPictures2(c: Claim2, part: SambungPart, rng: Rng): SambungShown[] {
  const out: SambungShown[] = [];
  const add = (s: SambungShown) => {
    if (curatedPicture2(part, s) && !holds2(c, s) && !out.some((o) => key(o) === key(s))) out.push(s);
  };
  switch (c.rel) {
    case 'while':
    case 'order': {
      // Same two things: one after the other (both ways) or at the same time; then another pair.
      add({ kind: 'both', acts: [c.a, c.b] });
      add({ kind: 'seq', acts: [c.a, c.b] });
      add({ kind: 'seq', acts: [c.b, c.a] });
      for (const P of shuffled(rng, WHILE_PAIRS)) add(c.rel === 'while' ? { kind: 'both', acts: [P.a, P.b] } : { kind: 'seq', acts: [P.a, P.b] });
      break;
    }
    case 'cause':
    case 'purpose': {
      // A reason against a goal with the same thing done (late ⇒ taxi, taxi ⇒ 🎯 not late), then the same goal or reason.
      if (c.rel === 'cause') {
        const twin = PURPOSES.find((P) => P.twin && P.twin[0] === c.reason && P.twin[1] === c.out);
        if (twin) add({ kind: 'purpose', id: twin.id });
        for (const [r, o] of shuffled(rng, CAUSES2)) if (r === c.reason || o === c.out) add({ kind: 'cause', reason: r, out: o });
        for (const [r, o] of shuffled(rng, CAUSES2)) add({ kind: 'cause', reason: r, out: o });
      } else {
        const P = purposeOf(c.id);
        if (P.twin) add({ kind: 'cause', reason: P.twin[0], out: P.twin[1] });
        for (const Q of shuffled(rng, PURPOSES)) if (Q.goal.ms === P.goal.ms) add({ kind: 'purpose', id: Q.id });
        for (const Q of shuffled(rng, PURPOSES)) add({ kind: 'purpose', id: Q.id });
      }
      break;
    }
    case 'contrast': {
      const own = new Set([c.x, c.y]);
      const others = evalPairs(c.thing).filter(([g, b]) => !(own.has(g) && own.has(b)));
      const shares = ([g, b]: [string, string]) => own.has(g) || own.has(b);
      for (const [g, b] of [...shuffled(rng, others.filter(shares)), ...shuffled(rng, others.filter((p) => !shares(p)))]) add({ kind: 'eval', thing: c.thing, props: [g, b] });
      break;
    }
    case 'seq3': {
      for (const t of shuffled(rng, perms3(c.acts))) if (tripleOk(t)) add({ kind: 'seq', acts: t });
      const shares = (t: string[]) => t.some((x) => c.acts.includes(x));
      for (const t of [...shuffled(rng, TRIPLES2.filter(shares)), ...shuffled(rng, TRIPLES2)]) add({ kind: 'seq', acts: [...t] });
      break;
    }
    case 'cond': {
      add({ kind: 'fork', rule: c.rule, map: [1, 0] });
      for (const R of shuffled(rng, RULES_L2)) add({ kind: 'fork', rule: R.id, map: [0, 1] });
      break;
    }
  }
  return out;
}

/** The wrong sentences tried first for a claim, best first: false of the picture, one wording per meaning, same person. */
function rivalClaims2(c: Claim2, part: SambungPart, shown: SambungShown, rng: Rng): Claim2[] {
  const sameWho = (d: Claim2) => !('subj' in c) || !('subj' in d) || d.subj === c.subj;
  const pool = claimPool2(part, shown).filter((d) => !holds2(d, shown) && sameWho(d));
  const meaning = (d: Claim2) => JSON.stringify({ ...d, form: undefined });
  let groups: Claim2[][];
  switch (c.rel) {
    case 'while':
    case 'order': {
      const same = (d: Claim2) => (d.rel === 'while' || d.rel === 'order') && [d.a, d.b].every((x) => x === c.a || x === c.b);
      // The same two things said the other way (order ⇄ sambil), then another pair.
      const p = pool.filter((d) => (d.rel === 'order' ? d.form === (c.rel === 'order' ? c.form : 'kemudian') : true));
      groups = [p.filter(same), p.filter((d) => !same(d) && d.rel === c.rel), p.filter((d) => !same(d))];
      break;
    }
    case 'cause':
    case 'purpose': {
      const act = c.rel === 'cause' ? outcomeOf(c.out).ms : purposeOf(c.id).act.ms;
      const actOfClaim = (d: Claim2) => (d.rel === 'cause' ? outcomeOf(d.out).ms : d.rel === 'purpose' ? purposeOf(d.id).act.ms : '');
      const p = pool.filter((d) => d.rel === 'purpose' || (d.rel === 'cause' && d.form === (c.rel === 'cause' ? c.form : 'kerana')));
      groups = [p.filter((d) => actOfClaim(d) === act), p.filter((d) => d.rel === c.rel), p];
      break;
    }
    case 'contrast': {
      const p = pool.filter((d) => d.rel === 'contrast' && d.form === c.form && propOf(d.x).pol === propOf(c.x).pol && d.thing === c.thing);
      const shares = (d: Claim2) => d.rel === 'contrast' && [d.x, d.y].some((x) => x === c.x || x === c.y);
      groups = [p.filter(shares), p];
      break;
    }
    case 'seq3': {
      const p = pool.filter((d) => d.rel === 'seq3');
      const same = (d: Claim2) => d.rel === 'seq3' && d.acts.every((x) => c.acts.includes(x));
      groups = [p.filter(same), p];
      break;
    }
    case 'cond': {
      const p = pool.filter((d) => d.rel === 'cond' && d.form === c.form);
      const sameRule = (d: Claim2) => d.rel === 'cond' && d.rule === c.rule;
      groups = [p.filter(sameRule), p];
      break;
    }
  }
  const seen = new Set<string>();
  const out: Claim2[] = [];
  for (const g of groups) for (const d of shuffled(rng, g)) if (!seen.has(meaning(d))) { seen.add(meaning(d)); out.push(d); }
  return out;
}

// ---------------------------------------------------------------- reply exchanges

export interface Exchange2 {
  part: SambungPart;
  question: { ms: string; en: string; ja: string };
  cue: SambungShown;
  answer: Reading;
  answerMeaning: { en: string; ja: string };
  options: string[];
  ch: number;
}

/** «Apa awak buat sambil makan?» → «Saya membaca surat khabar.» (the picture shows both). */
export function sambilExchange(a: string, b: string): Exchange2 {
  const A = actOf(a);
  const B = actOf(b);
  const right = `Saya ${B.clause}.`;
  const others = WHILE_PAIRS.filter((p) => p.subjs.includes('saya')).flatMap((p) => [p.a, p.b]).filter((x) => x !== a && x !== b);
  const wrong = [...new Set(others.map((x) => `Saya ${actOf(x).clause}.`))].slice(0, 2);
  return {
    part: 'sebelum', ch: 14,
    question: { ms: `Apa awak buat sambil ${A.clause}?`, en: `What do you do while ${A.en.ing}?`, ja: `${A.ja.nagara}何をしますか。` },
    cue: { kind: 'both', acts: [a, b] },
    answer: reading(right, [{ text: `Saya ${B.clause} sambil ${A.clause}.`, label: 'also' }]),
    answerMeaning: { en: `I ${B.en.base}.`, ja: `${B.ja.masu}。` },
    options: [right, ...wrong],
  };
}
/** The «sambil» exchanges: each «saya» pair, asked about either activity. */
export const SAMBIL_ASKS: Array<[string, string]> = WHILE_PAIRS.filter((p) => p.subjs.includes('saya')).flatMap((p) => [[p.a, p.b], [p.b, p.a]] as Array<[string, string]>);

/** «Kenapa awak naik teksi?» → «Supaya saya tidak lambat.» (a goal 🎯) or «Sebab saya lambat.» (a reason 💡). */
export function kenapaExchange(id: string, why: 'purpose' | 'cause'): Exchange2 {
  const P = purposeOf(id);
  const supaya = (Q: Purpose) => `Supaya saya ${Q.goal.ms}.`;
  const sebab = (r: string, w = 'Sebab') => `${w} saya ${reasonOf(r).ms}.`;
  const twinR = P.twin?.[0];
  const right = why === 'cause' && twinR ? sebab(twinR) : supaya(P);
  // Wrong answers: the same thing said as the other kind (a goal for a reason, a reason for a goal), then other goals.
  const wrong = [...new Set([...(why === 'cause' ? [supaya(P)] : twinR ? [sebab(twinR)] : []), ...PURPOSES.filter((Q) => Q.goal.ms !== P.goal.ms).map(supaya)])].filter((t) => t !== right);
  const opts = [right, ...wrong.slice(0, 2)];
  return {
    part: 'sebab', ch: 14,
    question: { ms: `Kenapa awak ${P.act.ms}?`, en: `Why ${P.act.en.q}?`, ja: `どうして${P.act.ja.q}。` },
    cue: why === 'cause' && twinR ? { kind: 'cause', reason: twinR, out: P.twin![1] } : { kind: 'purpose', id },
    answer: why === 'cause' && twinR ? reading(right, [{ text: sebab(twinR, 'Kerana'), label: 'also' }]) : reading(right),
    answerMeaning: why === 'cause' && twinR ? { en: `Because I'm ${reasonOf(twinR).en}.`, ja: `${reasonOf(twinR).ja.replace(/ので$/, 'からです')}。` } : { en: `So that ${P.goal.en.i}.`, ja: `${P.goal.ja.replace(/ように$/, 'ようにです')}。` },
    options: opts,
  };
}

/** «Kalau penat, apa awak buat?» → «Kalau penat, saya berehat.» (Guru ms-c14-g02's «Kalau …, apa kita buat?»). */
export function kalauExchange(rule: string, c: number): Exchange2 {
  const R = ruleOf(rule);
  const k = R.conds[c];
  const say = (o: string, w = 'Kalau') => `${w} ${k.ms}, ${o}.`;
  const right = say(R.outs[c].ms);
  const others = RULES_L2.filter((x) => x.id !== rule && REPLY_RULES2.includes(x.id)).flatMap((x) => x.outs.map((o) => o.ms)).filter((o) => !R.outs.some((m) => m.ms === o));
  const third = others[(rule.length + c) % others.length];
  const youEn = k.en.replace(/^I'm /, "you're ");
  return {
    part: 'kalau', ch: 14,
    question: { ms: `Kalau ${k.ms}, apa awak buat?`, en: `What do you do if ${youEn}?`, ja: `${k.ja}、どうしますか。` },
    cue: { kind: 'fork', rule, map: [0, 1] },
    answer: reading(right, [{ text: say(R.outs[c].ms, 'Jika'), label: 'formal' }]),
    answerMeaning: claimMeaning({ rel: 'cond', rule, c, o: c }),
    options: [right, say(R.outs[1 - c].ms), say(third)],
  };
}

/** Every Level 2 exchange (for the tests and the review file). */
export function allExchanges2(): Exchange2[] {
  return [
    ...SAMBIL_ASKS.map(([a, b]) => sambilExchange(a, b)),
    ...PURPOSES.flatMap((P) => [kenapaExchange(P.id, 'purpose'), ...(P.twin ? [kenapaExchange(P.id, 'cause')] : [])]),
    ...REPLY_RULES2.flatMap((r) => [0, 1].map((c) => kalauExchange(r, c))),
  ];
}
/** The parts whose Level 2 round has a reply step. */
export const REPLY_PARTS2: SambungPart[] = ['sebelum', 'sebab', 'kalau'];
const randomExchange2 = (part: SambungPart, rng: Rng): Exchange2 => pick(rng, allExchanges2().filter((e) => e.part === part));

// ---------------------------------------------------------------- questions

/** Decoy tiles: the linker a learner might reach for instead (above all «tetapi» after «walaupun»), or a swapped word. */
const SWAP2: Record<string, string[]> = {
  sambil: ['kemudian'], kemudian: ['sambil'], selepas: ['sambil'], sebelum: ['sambil'], jadi: ['kerana'], kerana: ['jadi'], supaya: ['kerana'],
  walaupun: ['tetapi'], 'mula-mula': ['selepas'], akhirnya: ['sebelum'], kalau: ['supaya'], jika: ['supaya'],
  lambat: ['awal'], 'tidak lambat': ['lambat'], penat: ['tidak penat'], 'tidak penat': ['penat'], sakit: ['sihat'], sihat: ['sakit'],
  sedap: ['masin'], masin: ['sedap'], bising: ['sunyi'], sunyi: ['bising'], pahit: ['manis'], manis: ['pahit'],
};
const FILLERS2: Record<SambungPart, string[]> = { sebelum: ['kemudian', 'selepas'], sebab: ['kerana', 'tetapi'], tetapi: ['tetapi', 'sebab'], kemudian: ['selepas', 'sebelum'], kalau: ['supaya', 'tidak'] };
function decoys2(part: SambungPart, tiles: string[], rng: Rng): string[] {
  const lower = tiles.map((x) => x.toLowerCase());
  const out: string[] = [];
  for (const x of lower) for (const d of SWAP2[x] ?? []) if (out.length < 2 && !lower.includes(d) && !out.includes(d)) out.push(d);
  for (const d of shuffled(rng, FILLERS2[part])) if (out.length < 2 && !lower.includes(d) && !out.includes(d)) out.push(d);
  return out;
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

const L2 = { level: 14 as const, ch: 14 };
const subjOf = (c: Claim2): SubjId | undefined => ('subj' in c ? c.subj : undefined);

function readQ2(s: SSentence2, shown: SambungShown, rng: Rng): SambungQuestion {
  const ok = trueForms2(s.part, shown, subjOf(s.claim));
  const texts: string[] = [];
  for (const d of rivalClaims2(s.claim, s.part, shown, rng)) {
    const r = claimReading2(d);
    if (accepted(r).some((x) => ok.has(normal(x))) || texts.includes(r.text) || r.text === s.reading.text) continue;
    texts.push(r.text);
    if (texts.length === 3) break;
  }
  const { options, answer } = choose(rng, { kind: 'ms', text: s.reading.text }, texts.map((text) => ({ kind: 'ms', text })));
  return { part: s.part, dir: 'read', shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, ...L2 };
}
function pickQ2(s: SSentence2, shown: SambungShown, rng: Rng): SambungQuestion {
  const { options, answer } = choose(rng, shown, wrongPictures2(s.claim, s.part, rng));
  return { part: s.part, dir: 'pick', shown: { kind: 'ms', text: s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, ...L2 };
}
function buildQ2(s: SSentence2, shown: SambungShown, rng: Rng): SambungQuestion {
  const w = tilesOf(s.reading.text);
  return {
    part: s.part, dir: 'build', shown, options: [], answer: -1, reading: s.reading, meaning: { en: s.en, ja: s.ja },
    blocks: shuffled(rng, [...w, ...decoys2(s.part, w, rng)]), tilesAnswer: w,
    accept: [...new Set([...trueForms2(s.part, shown, subjOf(s.claim)), ...accepted(s.reading).map(normal)])], ...L2,
  };
}
function replyQ2(e: Exchange2, rng: Rng): SambungQuestion {
  const opts = shuffled(rng, e.options.map((text) => ({ kind: 'ms', text }) as SambungShown));
  return {
    part: e.part, dir: 'reply', shown: { kind: 'ms', text: e.question.ms }, cue: e.cue, options: opts,
    answer: opts.findIndex((o) => o.kind === 'ms' && o.text === e.answer.text), reading: e.answer, meaning: e.answerMeaning,
    questionMeaning: { en: e.question.en, ja: e.question.ja }, ...L2,
  };
}

/** A read, pick or build question about one Level 2 sentence (its own picture). */
export function sentenceQuestion2(s: SSentence2, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random): SambungQuestion {
  const shown = pictureFor2(s.claim);
  if (dir === 'build') return buildQ2(s, shown, rng);
  return dir === 'pick' ? pickQ2(s, shown, rng) : readQ2(s, shown, rng);
}
export function question2(part: SambungPart, dir: SambungQuestion['dir'], rng: Rng = Math.random): SambungQuestion {
  if (dir === 'reply') return replyQ2(randomExchange2(part, rng), rng);
  return sentenceQuestion2(claimSentence2(pick(rng, partClaims2(part)), part), dir, rng);
}

const DIRS_REPLY: SambungQuestion['dir'][] = ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'];
const DIRS_NO_REPLY: SambungQuestion['dir'][] = ['read', 'read', 'pick', 'build', 'read', 'pick', 'build', 'pick'];
/** One Level 2 round of a part: 8 questions (the tetapi and kemudian parts have no reply step at Level 2). */
export function round2(part: SambungPart, rng: Rng = Math.random, size = 8): SambungQuestion[] {
  const dirs = REPLY_PARTS2.includes(part) ? DIRS_REPLY : DIRS_NO_REPLY;
  const out: SambungQuestion[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 10; i++) {
    const q = question2(part, dirs[out.length % dirs.length], rng);
    const k = `${q.dir}|${q.reading.text}|${q.shown.kind === 'ms' ? q.shown.text : ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}
export const questionStrings2 = (q: SambungQuestion): string[] => questionStrings(q);

/** The mistake-log item ID of a Level 2 question: kept apart from Level 1 (sambung:ms2:…). */
export function sambungItem2(q: SambungQuestion): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `sambung:ms2:${q.part}:${ask}${q.reading.text}`;
}

/** Every decoy tile a Level 2 part can show (for the guard). */
export function decoyWords2(part: SambungPart): string[] {
  const out = new Set<string>(FILLERS2[part]);
  for (const s of partSentences2(part)) for (const d of decoys2(part, tilesOf(s.reading.text), () => 0.5)) out.add(d);
  for (const x of Object.values(SWAP2).flat()) out.add(x);
  return [...out];
}

// ---------------------------------------------------------------- the explorer

/** One picture of the explorer: a chip, the picture and its sentence, and the other true sentences of it. */
export interface ExplorerItem2 { id: string; icon: string; ms: string; claim: Claim2 }
export interface ExplorerSays2 { main: SSentence2; also: SSentence2[]; ask?: Exchange2; note?: string }

/** The pictures a Level 2 part's explorer offers (the first person of each). */
export function explorerItems2(part: SambungPart): ExplorerItem2[] {
  const icons = (ids: string[], sep: string) => ids.map((id) => actOf(id).icon).join(sep);
  switch (part) {
    case 'sebelum':
      return WHILE_PAIRS.flatMap(({ a, b, subjs }) => [
        { id: `while-${a}-${b}`, icon: icons([a, b], '+'), ms: `${actOf(a).clause} sambil ${actOf(b).clause}`, claim: { rel: 'while', subj: subjs[0], a, b } as Claim2 },
        { id: `order-${a}-${b}`, icon: icons([a, b], '→'), ms: `${actOf(a).clause}, kemudian ${actOf(b).clause}`, claim: { rel: 'order', subj: subjs[0], a, b, form: 'selepas-front' } as Claim2 },
      ]);
    case 'sebab':
      return [
        ...CAUSES2.map(([r, o]) => ({ id: `cause-${r}-${o}`, icon: `💡${reasonOf(r).icon}`, ms: `${reasonOf(r).ms}, jadi ${outcomeOf(o).ms}`, claim: { rel: 'cause', subj: 'saya', reason: r, out: o, form: 'jadi' } as Claim2 })),
        ...PURPOSES.map((P) => ({ id: `purpose-${P.id}`, icon: `${P.act.icon}🎯`, ms: `${P.act.ms} supaya ${P.goal.ms}`, claim: { rel: 'purpose', subj: 'saya', id: P.id } as Claim2 })),
      ];
    case 'tetapi':
      return THINGS.flatMap((T) => evalPairs(T.id).map(([g, b]) => ({ id: `${T.id}-${b}-${g}`, icon: T.icon, ms: `walaupun ${propOf(b).ms}, ${propOf(g).ms}`, claim: { rel: 'contrast', thing: T.id, x: b, y: g, form: 'walaupun' } as Claim2 })));
    case 'kemudian':
      return TRIPLES2.map((t) => ({ id: t.join('-'), icon: icons(t, '→'), ms: t.map((x) => actOf(x).clause).join(', '), claim: { rel: 'seq3', subj: 'saya', acts: t } as Claim2 }));
    case 'kalau':
      return RULES_L2.flatMap((R) => [0, 1].map((c) => ({ id: `${R.id}-${c}`, icon: R.conds[c].icon, ms: R.conds[c].ms, claim: { rel: 'cond', rule: R.id, c, o: c, form: 'jika' } as Claim2 })));
  }
}

/** What the explorer says for an item: the sentence, a question it answers, and the other true sentences of the same picture. */
export function explorerSays2(part: SambungPart, id: string): ExplorerSays2 {
  const item = explorerItems2(part).find((x) => x.id === id) ?? explorerItems2(part)[0];
  const main = claimSentence2(item.claim, part);
  const shown = pictureFor2(item.claim);
  const inMain = new Set(accepted(main.reading).map(normal));
  const also: SSentence2[] = [];
  for (const c of partClaims2(part)) {
    if ('subj' in c && c.subj !== subjOf(item.claim)) continue;
    if (!holds2(c, shown)) continue;
    const s = claimSentence2(c, part);
    if (accepted(s.reading).some((x) => inMain.has(normal(x))) || also.some((a) => a.reading.text === s.reading.text)) continue;
    also.push(s);
  }
  let ask: Exchange2 | undefined;
  const c = item.claim;
  if (c.rel === 'while' && SAMBIL_ASKS.some(([a, b]) => a === c.a && b === c.b)) ask = sambilExchange(c.a, c.b);
  if (c.rel === 'purpose') ask = kenapaExchange(c.id, 'purpose');
  if (c.rel === 'cause') {
    const P = PURPOSES.find((x) => x.twin && x.twin[0] === c.reason && x.twin[1] === c.out);
    if (P) ask = kenapaExchange(P.id, 'cause');
  }
  if (c.rel === 'cond' && REPLY_RULES2.includes(c.rule)) ask = kalauExchange(c.rule, c.c);
  const note = c.rel === 'while' ? 'sambung2.note.sambil' : c.rel === 'order' ? 'sambung2.note.order' : c.rel === 'purpose' ? 'sambung2.note.supaya' : c.rel === 'cause' ? 'sambung2.note.jadi' : c.rel === 'contrast' ? 'sambung2.note.walaupun' : c.rel === 'seq3' ? 'sambung2.note.seq3' : 'sambung2.note.jika';
  return { main, also, ask, note };
}

/** Every Malay string the Level 2 explorer can show (for the guard). */
export function explorerStrings2(part: SambungPart): string[] {
  const out = new Set<string>();
  for (const it of explorerItems2(part)) {
    out.add(it.ms);
    const e = explorerSays2(part, it.id);
    for (const s of [e.main, ...e.also]) for (const x of accepted(s.reading)) out.add(x);
    if (e.ask) for (const x of [e.ask.question.ms, ...accepted(e.ask.answer)]) out.add(x);
  }
  return [...out];
}

/** The things, reasons, goals and conditions the Level 2 explorer's chips and pictures name (for the guard). */
export function chipStrings2(): string[] {
  const acts = new Set<string>(WHILE_PAIRS.flatMap((p) => [p.a, p.b]).concat(TRIPLES2.flat()));
  return [
    ...[...acts].map((id) => actOf(id).clause),
    ...CAUSES2.flatMap(([r, o]) => [reasonOf(r).ms, outcomeOf(o).ms]),
    ...PURPOSES.flatMap((P) => [P.act.ms, P.goal.ms]),
    ...RULES_L2.flatMap((R) => [...R.conds.map((c) => c.ms), ...R.outs.map((o) => o.ms)]),
    ...Object.values(SAMBUNG_PART_MS2),
  ];
}

/** Level 2 acts are Act records of sambung.ts (their chapter keeps them out of Level 1). */
export const ACTS_L2: Act[] = [...new Set(WHILE_PAIRS.flatMap((p) => [p.a, p.b]))].map(actOf);

// ---------------------------------------------------------------- Hanashishou

/**
 * Level 2 has no episodes of its own yet: the Level 1 links (HS_EPISODES in sambung.ts, chapters 14 to 16) already sit at or
 * after this level, so the summary shows those.
 */
export const HS_EPISODES2_NOTE = 'level1';
