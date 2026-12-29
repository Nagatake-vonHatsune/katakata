// Jangan Silap! (つまずき対策): Malay trouble-spot trainers (Sam, 12 Dec 2026: «Ok on all, and tidak Bukan ialah adalah»).
// Eight packs, each a few steps in the style of Warna & Saiz · A·B·C (a card with the pattern and notes, slip notes aimed at why a
// Japanese speaker slips, a five-item round that varies on repeat runs):
//   ganti    Ganti Nama: saya / aku, the "you" words (Encik, Puan, Cik, Pak cik, Cikgu, awak, kau, anda), kami / kita, dia / beliau / mereka
//   susunan  Susunan Kata: the owner after the thing (rumah saya), ini / itu after the noun (guru ini), the describing word after the
//            thing and before the owner (rumah besar saya)
//   tidak    Tidak & Bukan: tidak before verbs and describing words, bukan before nouns; short answers; bukan … tetapi …
//   yang     Yang & -nya: -nya for his, her, its; -nya pointing back (Harganya …); yang + a describing word (yang merah)
//   ada      Ada, Adalah & Ialah: ada = have; no word for "is" in everyday speech; ialah before a noun or name; adalah before a
//            description (formal)
// Three more (Sam, 12 Dec 2026: «Add all 3»):
//   bilangan Penjodoh Bilangan: orang / ekor / buah; biji, batang, helai, keping, pasang, kuntum; se- + a container (secawan kopi)
//   di       Di & di-: «di rumah» (two words); di atas, di dalam; di (at) or ke (to); «dimasak di rumah» (the prefix joined, the place
//            apart; linked with Lanjutan › Imbuhan › di-)
//   ganda    Kata Ganda: buku-buku (more than one, with the hyphen); no doubling after a number, banyak or semua
// Each step's items are made from small word lists, so a step has a pool of sentences (silapPool) and a round draws five of them.
// Words: core ledger rows only, each placed no later than its step's chapter (tests/unit/silap.test.ts runs the stage checker on
// every right sentence, and checks that the slips use only words placed by then). Practice only: no record, nothing written.
// Route #/silap/ms[/<pack>[/<step>]]. Japanese is a draft (`ja_review: pending`).
// The question engine below also runs another course's drills (src/core/latihan.ts), whose steps come from content files.

import { isJapanese, jaOrders, jaTiles, kanaOf, squash } from './ja';

export type Rng = () => number;
export const SILAP_JA_REVIEW = 'pending';

export type SilapPackId = 'salam' | 'ganti' | 'susunan' | 'tidak' | 'yang' | 'ada' | 'bilangan' | 'di' | 'ganda' | 'modal' | 'cakap';
export const SILAP_PACKS: SilapPackId[] = ['salam', 'ganti', 'susunan', 'tidak', 'yang', 'ada', 'bilangan', 'di', 'ganda', 'modal', 'cakap'];
/** The Malay name of each pack (shown in every interface language, like the other drills' names). */
export const SILAP_PACK_MS: Record<SilapPackId, string> = { salam: 'Salam & Sapaan', modal: 'Boleh, Perlu, Patut', cakap: 'Cakap & Tulis', ganti: 'Ganti Nama', susunan: 'Susunan Kata', tidak: 'Tidak & Bukan', yang: 'Yang & -nya', ada: 'Ada, Adalah & Ialah', bilangan: 'Penjodoh Bilangan', di: 'Di & di-', ganda: 'Kata Ganda' };
export const SILAP_PACK_ICON: Record<SilapPackId, string> = { salam: '👋', modal: '💊', cakap: '💬', ganti: '🙋', susunan: '🧩', tidak: '🚫', yang: '👉', ada: '🟰', bilangan: '🧮', di: '📍', ganda: '🔁' };

/** hear: read with the text hidden and spoken (a course drill's: thirteen or thirty). Three more kinds take turns with these on later
 *  runs (Sam, 29 Dec 2026: «one more pass at increasing the lesson questions content and variations»): say = a meaning, which of three right
 *  sentences says it; judge = one sentence, right or with a slip; dictate = hear a sentence and build it from the tiles. */
export type SilapDir = 'read' | 'gap' | 'build' | 'fix' | 'hear' | 'say' | 'judge' | 'dictate';
/** A wrong choice and the slip note that explains it (an i18n key under silap.slip., given {w}: the wrong word or sentence). */
export interface SilapWrong { w: string; note: string }
/** `my`: the meaning in Malay, where Malay is a support language (another course's drills). */
export interface Meaning { en: string; ja: string; my?: string }
export interface SilapItem {
  /** The right Malay sentence. */
  ms: string;
  /** Its meaning. */
  en: string;
  ja: string;
  my?: string;
  /** The situation, when the right choice depends on it (who you are talking to, everyday speech or formal writing). */
  ctx?: Meaning;
  /** A Malay line said first (the question a short answer replies to). */
  ask?: string;
  /** The gap question: ms = pre + answer + post (an empty answer: no word goes there). */
  gap: { pre: string; answer: string; post: string; wrong: SilapWrong[] };
  /** Whole wrong sentences for the fix question (two or more). */
  slips: SilapWrong[];
  /** Other right wordings (the build question takes them too). */
  alts?: string[];
  /** Meanings that a read question offers as wrong options before any other item's. */
  readWrong?: Meaning[];
}

export interface SilapStep {
  pack: string;
  id: string;
  /** The Malay headline. */
  ms: string;
  /** The chapter the step opens at (a learner before it sees it locked; a teacher's device sees all). */
  chapter: number;
  round: SilapDir[];
  /** The pattern shown on the card. */
  pattern: string;
  /** The card's example (the sentence of one of the step's items) and how many notes it has (i18n silap.<pack>.<id>.note.N). */
  example: string;
  notes: number;
  /** Words the build question may add as the decoy tile when the item's own wrong words are all in the sentence. */
  decoys: string[];
  /** Where to practise more (another drill's part), if anywhere, and the i18n key of the link's words (silap.more if none). */
  link?: string;
  linkLabel?: string;
  items: () => SilapItem[];
  /** Another course's drill: the language its sentences are in (absent: Malay). */
  lang?: string;
}

// ---------------------------------------------------------------- helpers

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const low = (s: string) => (/^(Encik|Puan|Cik|Pak cik|Mak cik|Cikgu|Ali|Siti|Farah|Hafiz|Kenji|Yuki|Tanaka|Rahman|Lim|Kumar|Devi|KL|PJ|Osaka|Shah Alam|I|Mr|Mrs|Ms|Mei Ling|Nora|Aini|Japan|Malaysia|English|Japanese|Malaysian|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/.test(s) ? s : s ? s[0].toLowerCase() + s.slice(1) : s);
/** Join the parts of a sentence (an empty part leaves no double space). */
export const join = (...parts: string[]) => parts.join('').replace(/\s+/g, ' ').replace(/\s+([.,?!。、？！])/g, '$1').trim();
/** A gap: the sentence before the gap, the right word, the sentence after it. */
function gapItem(pre: string, answer: string, post: string, wrong: SilapWrong[], rest: Omit<SilapItem, 'ms' | 'gap'>): SilapItem {
  return { ms: join(pre, answer, post), gap: { pre, answer, post, wrong }, ...rest };
}
/** The sentence with the gap filled by `w`, capitalised when the gap starts the sentence. */
export const fillGap = (it: SilapItem, w: string): string => join(it.gap.pre, it.gap.pre ? w : cap(w), it.gap.post);

// ---------------------------------------------------------------- Ganti Nama

interface Pred { ms: string; en: string; ja: string }
/** Things you say about yourself (Ganti Nama A and B). */
const ME: Pred[] = [
  { ms: 'orang Jepun', en: "I'm Japanese.", ja: '私は日本人です。' },
  { ms: 'suka golf', en: 'I like golf.', ja: '私はゴルフが好きです。' },
  { ms: 'suka badminton', en: 'I like badminton.', ja: '私はバドミントンが好きです。' },
  { ms: 'suka muzik', en: 'I like music.', ja: '私は音楽が好きです。' },
  { ms: 'belajar bahasa Melayu', en: "I'm learning Malay.", ja: '私はマレー語を勉強しています。' },
  { ms: 'tinggal di KL', en: 'I live in KL.', ja: '私はKLに住んでいます。' },
  { ms: 'sibuk', en: "I'm busy.", ja: '私は忙しいです。' },
  { ms: 'pelajar', en: "I'm a student.", ja: '私は学生です。' },
];
/** Who you are talking to, the "you" word that fits, and the "you" words that don't (with why). */
interface Listener { id: string; ctx: Meaning; i: string; you: string; youJa: string; wrongYou: SilapWrong[]; alts?: (p: string) => string[] }
const LISTENERS: Listener[] = [
  { id: 'boss', ctx: { en: 'To your manager, Mr Rahman', ja: '上司のラーマンさんに' }, i: 'Saya', you: 'Encik', youJa: 'ラーマンさんは？', wrongYou: [{ w: 'Awak', note: 'awak_up' }, { w: 'Kau', note: 'kau_rude' }, { w: 'Anda', note: 'anda_written' }] },
  { id: 'customer', ctx: { en: 'To a customer, Mrs Lim (married)', ja: 'お客様のリムさん（既婚の女性）に' }, i: 'Saya', you: 'Puan', youJa: 'リムさんは？', wrongYou: [{ w: 'Cik', note: 'cik_married' }, { w: 'Awak', note: 'awak_up' }, { w: 'Anda', note: 'anda_written' }] },
  { id: 'reception', ctx: { en: 'To the young receptionist, Miss Siti', ja: '受付の若いシティさんに' }, i: 'Saya', you: 'Cik', youJa: 'シティさんは？', wrongYou: [{ w: 'Puan', note: 'puan_young' }, { w: 'Kau', note: 'kau_rude' }, { w: 'Anda', note: 'anda_written' }] },
  { id: 'pakcik', ctx: { en: 'To an older man at a food stall', ja: '屋台の年配の男性に' }, i: 'Saya', you: 'Pak cik', youJa: 'おじさんは？', wrongYou: [{ w: 'Awak', note: 'awak_up' }, { w: 'Kau', note: 'kau_rude' }, { w: 'Anda', note: 'anda_written' }] },
  { id: 'makcik', ctx: { en: 'To an older woman at the market', ja: '市場の年配の女性に' }, i: 'Saya', you: 'Mak cik', youJa: 'おばさんは？', wrongYou: [{ w: 'Awak', note: 'awak_up' }, { w: 'Kamu', note: 'kamu_down' }, { w: 'Anda', note: 'anda_written' }] },
  { id: 'teacher', ctx: { en: 'To your Malay teacher, Puan Devi', ja: 'マレー語の先生、デヴィさんに' }, i: 'Saya', you: 'Cikgu', youJa: '先生は？', wrongYou: [{ w: 'Kamu', note: 'kamu_down' }, { w: 'Awak', note: 'awak_up' }, { w: 'Kau', note: 'kau_rude' }] },
  { id: 'colleague', ctx: { en: 'To Farah, a colleague your age', ja: '同年代の同僚、ファラさんに' }, i: 'Saya', you: 'Awak', youJa: 'ファラさんは？', wrongYou: [{ w: 'Anda', note: 'anda_written' }, { w: 'Beliau', note: 'beliau_you' }] },
  { id: 'friend', ctx: { en: 'To Hafiz, your close friend since school', ja: '学生時代からの親友、ハフィズに' }, i: 'Aku', you: 'Kau', youJa: '君は？', wrongYou: [{ w: 'Encik', note: 'encik_friend' }, { w: 'Beliau', note: 'beliau_you' }], alts: (p) => [`Aku ${p}. Awak pula?`, `Saya ${p}. Awak pula?`] },
];

function gantiA(): SilapItem[] {
  // The friend is left out: «saya» is right with a friend too, so a gap on "I" would have two right answers.
  return LISTENERS.filter((l) => l.id !== 'friend').flatMap((l) =>
    ME.map((p) => {
      const post = ` ${p.ms}. ${l.you} pula?`;
      const wrongI = l.wrongYou[0];
      return gapItem('', 'Saya', post, [{ w: 'Aku', note: 'aku_up' }, { w: wrongI.w, note: 'you_not_i' }], {
        en: `${p.en} And you?`,
        ja: `${p.ja}${l.youJa}`,
        ctx: l.ctx,
        slips: [{ w: `Aku${post}`, note: 'aku_up' }, { w: `Saya ${p.ms}. ${wrongI.w} pula?`, note: wrongI.note }],
      });
    }),
  );
}

function gantiB(): SilapItem[] {
  return LISTENERS.flatMap((l) =>
    ME.map((p) =>
      gapItem(`${l.i} ${p.ms}. `, l.you, ' pula?', l.wrongYou, {
        en: `${p.en} And you?`,
        ja: `${p.ja}${l.youJa}`,
        ctx: l.ctx,
        slips: l.wrongYou.slice(0, 2).map((w) => ({ w: `${l.i} ${p.ms}. ${w.w} pula?`, note: w.note })),
        alts: l.alts?.(p.ms),
      }),
    ),
  );
}

interface GroupPred { ms: string; en: string; enThey: string; ja: string }
const WE: GroupPred[] = [
  { ms: 'orang Jepun', en: 'are Japanese', enThey: 'are Japanese', ja: '日本人です' },
  { ms: 'belajar bahasa Melayu', en: 'are learning Malay', enThey: 'are learning Malay', ja: 'マレー語を勉強しています' },
  { ms: 'suka badminton', en: 'like badminton', enThey: 'like badminton', ja: 'バドミントンが好きです' },
  { ms: 'tinggal di KL', en: 'live in KL', enThey: 'live in KL', ja: 'KLに住んでいます' },
  { ms: 'sibuk', en: 'are busy', enThey: 'are busy', ja: '忙しいです' },
  { ms: 'pelajar', en: 'are students', enThey: 'are students', ja: '学生です' },
  { ms: 'suka muzik', en: 'like music', enThey: 'like music', ja: '音楽が好きです' },
  { ms: 'rakan sekerja', en: 'are colleagues', enThey: 'are colleagues', ja: '同僚です' },
];
const WE_CTX: Array<{ ctx: Meaning; incl: boolean }> = [
  { ctx: { en: 'You and your wife, talking to a neighbour', ja: '妻と二人のことを、近所の人に' }, incl: false },
  { ctx: { en: 'You and Kenji, talking to a client', ja: 'ケンジさんと自分のことを、取引先の人に' }, incl: false },
  { ctx: { en: 'Your team, talking to a visitor', ja: '自分のチームのことを、来客に' }, incl: false },
  { ctx: { en: 'To Farah, about the two of you', ja: 'ファラさんに、二人のことを' }, incl: true },
  { ctx: { en: 'To your classmates, about the whole class', ja: 'クラスメートに、クラス全員のことを' }, incl: true },
];
const weEn = (incl: boolean) => (incl ? 'We (you too)' : 'We (not you)');
const weJa = (incl: boolean) => (incl ? '私たち（相手も含む）は' : '私たち（相手は含まない）は');

function gantiC(): SilapItem[] {
  const items = WE_CTX.flatMap(({ ctx, incl }) =>
    WE.map((p) => {
      const right = incl ? 'Kita' : 'Kami';
      const other = incl ? 'Kami' : 'Kita';
      const note = incl ? 'kami_excl' : 'kita_incl';
      return gapItem('', right, ` ${p.ms}.`, [{ w: other, note }, { w: 'Mereka', note: 'mereka_they' }], {
        en: `${weEn(incl)} ${p.en}.`,
        ja: `${weJa(incl)}${p.ja}。`,
        ctx,
        slips: [{ w: `${other} ${p.ms}.`, note }, { w: `Mereka ${p.ms}.`, note: 'mereka_they' }],
        readWrong: [{ en: `${weEn(!incl)} ${p.en}.`, ja: `${weJa(!incl)}${p.ja}。` }, { en: `They ${p.enThey}.`, ja: `彼らは${p.ja}。` }],
      });
    }),
  );
  // «Jom»: an invitation always takes the listener in.
  const JOM: Pred[] = [
    { ms: 'main badminton', en: "Let's play badminton!", ja: 'バドミントンをしよう！' },
    { ms: 'main golf', en: "Let's play golf!", ja: 'ゴルフをしよう！' },
    { ms: 'belajar bahasa Melayu', en: "Let's study Malay!", ja: 'マレー語を勉強しよう！' },
    { ms: 'masak', en: "Let's cook!", ja: '料理をしよう！' },
  ];
  for (const j of JOM)
    items.push(
      gapItem('Jom, ', 'kita', ` ${j.ms}!`, [{ w: 'kami', note: 'jom_kita' }, { w: 'mereka', note: 'mereka_they' }], {
        en: j.en,
        ja: j.ja,
        ctx: { en: 'Inviting a friend', ja: '友達を誘う' },
        slips: [{ w: `Jom, kami ${j.ms}!`, note: 'jom_kita' }, { w: `Jom, mereka ${j.ms}!`, note: 'mereka_they' }],
      }),
    );
  return items;
}

interface Person { ms: 'Dia' | 'Beliau' | 'Mereka'; ctx: Meaning }
const PEOPLE: Person[] = [
  { ms: 'Dia', ctx: { en: 'About your friend Ali', ja: '友達のアリについて' } },
  { ms: 'Dia', ctx: { en: 'About your colleague Farah', ja: '同僚のファラさんについて' } },
  { ms: 'Beliau', ctx: { en: "About your company's founder, now 80", ja: '会社の創業者（80歳）について' } },
  { ms: 'Beliau', ctx: { en: 'About the minister visiting your office', ja: '事務所を訪問する大臣について' } },
  { ms: 'Mereka', ctx: { en: 'About Ali and Siti', ja: 'アリとシティについて' } },
  { ms: 'Mereka', ctx: { en: 'About your colleagues Kenji and Yuki', ja: '同僚のケンジさんとユキさんについて' } },
];
const THEY: Array<{ ms: string; one: string; many: string; ja: string }> = [
  { ms: 'tinggal di KL', one: 'lives in KL', many: 'live in KL', ja: 'KLに住んでいます' },
  { ms: 'suka golf', one: 'likes golf', many: 'like golf', ja: 'ゴルフが好きです' },
  { ms: 'sibuk', one: 'is busy', many: 'are busy', ja: '忙しいです' },
  { ms: 'belajar bahasa Inggeris', one: 'is learning English', many: 'are learning English', ja: '英語を勉強しています' },
  { ms: 'belajar bahasa Melayu', one: 'is learning Malay', many: 'are learning Malay', ja: 'マレー語を勉強しています' },
  { ms: 'suka muzik', one: 'likes music', many: 'like music', ja: '音楽が好きです' },
  { ms: 'suka badminton', one: 'likes badminton', many: 'like badminton', ja: 'バドミントンが好きです' },
];
const whoEn = (p: Person['ms'], t: (typeof THEY)[number]) => (p === 'Mereka' ? `They ${t.many}.` : p === 'Beliau' ? `He/She (respected) ${t.one}.` : `He/She ${t.one}.`);
const whoJa = (p: Person['ms'], t: (typeof THEY)[number]) => (p === 'Mereka' ? `彼らは${t.ja}。` : p === 'Beliau' ? `あの方は${t.ja}。` : `彼/彼女は${t.ja}。`);

function gantiD(): SilapItem[] {
  return PEOPLE.flatMap((p) =>
    THEY.map((t) => {
      const wrong: SilapWrong[] =
        p.ms === 'Dia' ? [{ w: 'Mereka', note: 'mereka_one' }, { w: 'Beliau', note: 'beliau_friend' }]
        : p.ms === 'Beliau' ? [{ w: 'Dia', note: 'beliau_resp' }, { w: 'Mereka', note: 'mereka_one' }]
        : [{ w: 'Dia', note: 'dia_one' }, { w: 'Beliau', note: 'dia_one' }];
      const others = (['Dia', 'Beliau', 'Mereka'] as const).filter((x) => x !== p.ms);
      return gapItem('', p.ms, ` ${t.ms}.`, wrong, {
        en: whoEn(p.ms, t),
        ja: whoJa(p.ms, t),
        ctx: p.ctx,
        slips: wrong.map((w) => ({ w: `${w.w} ${t.ms}.`, note: w.note })),
        readWrong: others.map((o) => ({ en: whoEn(o, t), ja: whoJa(o, t) })),
      });
    }),
  );
}

// ---------------------------------------------------------------- Susunan Kata

interface Noun { ms: string; en: string; ja: string }
const OWNED: Noun[] = [
  { ms: 'nama', en: 'name', ja: '名前' },
  { ms: 'rumah', en: 'house', ja: '家' },
  { ms: 'kawan', en: 'friend', ja: '友達' },
  { ms: 'guru', en: 'teacher', ja: '先生' },
  { ms: 'pengurus', en: 'manager', ja: 'マネージャー' },
  { ms: 'syarikat', en: 'company', ja: '会社' },
  { ms: 'pejabat', en: 'office', ja: '事務所' },
  { ms: 'keluarga', en: 'family', ja: '家族' },
  { ms: 'komputer', en: 'computer', ja: 'パソコン' },
  { ms: 'kelas', en: 'class', ja: 'クラス' },
];
const OWNERS: Array<{ ms: string; en: string; ja: string }> = [
  { ms: 'saya', en: 'my', ja: '私の' },
  { ms: 'awak', en: 'your', ja: 'あなたの' },
  { ms: 'kami', en: 'our', ja: '私たちの' },
  { ms: 'mereka', en: 'their', ja: '彼らの' },
  { ms: 'Ali', en: "Ali's", ja: 'アリの' },
  { ms: 'Encik Rahman', en: "Mr Rahman's", ja: 'ラーマンさんの' },
];

function susunanA(): SilapItem[] {
  return OWNED.flatMap((n) =>
    OWNERS.map((o) =>
      gapItem('Ini ', `${n.ms} ${o.ms}`, '.', [{ w: `${o.ms} ${n.ms}`, note: 'owner_first' }, { w: `${n.ms} dari ${o.ms}`, note: 'dari_owner' }], {
        en: `This is ${o.en} ${n.en}.`,
        ja: `これは${o.ja}${n.ja}です。`,
        slips: [{ w: `Ini ${o.ms} ${n.ms}.`, note: 'owner_first' }, { w: `Ini ${n.ms} dari ${o.ms}.`, note: 'dari_owner' }],
      }),
    ),
  );
}

const STAFF: Noun[] = [
  { ms: 'guru', en: 'teacher', ja: '先生' },
  { ms: 'pelajar', en: 'student', ja: '学生' },
  { ms: 'kawan', en: 'friend', ja: '友達' },
  { ms: 'pengurus', en: 'manager', ja: 'マネージャー' },
  { ms: 'pemandu', en: 'driver', ja: '運転手' },
  { ms: 'pekerja', en: 'worker', ja: '社員' },
  { ms: 'jurutera', en: 'engineer', ja: 'エンジニア' },
];
const ABOUT: Array<{ ms: string; en: string; ja: string }> = [
  { ms: 'orang Jepun', en: 'is Japanese', ja: '日本人です' },
  { ms: 'orang Malaysia', en: 'is Malaysian', ja: 'マレーシア人です' },
  { ms: 'sibuk', en: 'is busy', ja: '忙しいです' },
  { ms: 'suka golf', en: 'likes golf', ja: 'ゴルフが好きです' },
  { ms: 'tinggal di KL', en: 'lives in KL', ja: 'KLに住んでいます' },
];
const DEM = { ini: { en: 'This', ja: 'この' }, itu: { en: 'That', ja: 'その' } } as const;

function susunanB(): SilapItem[] {
  return STAFF.flatMap((n) =>
    (['ini', 'itu'] as const).flatMap((d) =>
      ABOUT.map((a) => {
        const other = d === 'ini' ? 'itu' : 'ini';
        return gapItem('', `${cap(n.ms)} ${d}`, ` ${a.ms}.`, [{ w: `${cap(d)} ${n.ms}`, note: 'ini_first' }, { w: `${cap(n.ms)} ${other}`, note: d === 'ini' ? 'itu_that' : 'ini_this' }], {
          en: `${DEM[d].en} ${n.en} ${a.en}.`,
          ja: `${DEM[d].ja}${n.ja}は${a.ja}。`,
          slips: [{ w: `${cap(d)} ${n.ms} ${a.ms}.`, note: 'ini_first' }, { w: `${cap(n.ms)} ${other} ${a.ms}.`, note: d === 'ini' ? 'itu_that' : 'ini_this' }],
          readWrong: [{ en: `${DEM[other].en} ${n.en} ${a.en}.`, ja: `${DEM[other].ja}${n.ja}は${a.ja}。` }],
        });
      }),
    ),
  );
}

interface Pair { n: string; a: string; en: [string, string]; ja: [string, string]; price?: boolean }
/** Noun + describing word (chapter 5 words; payung chapter 4, buku and baru chapter 4). en: [noun, adjective]. */
const PAIRS: Pair[] = [
  { n: 'rumah', a: 'besar', en: ['house', 'big'], ja: ['家', '大きい'], price: true },
  { n: 'pejabat', a: 'kecil', en: ['office', 'small'], ja: ['事務所', '小さい'] },
  { n: 'buku', a: 'baru', en: ['book', 'new'], ja: ['本', '新しい'], price: true },
  { n: 'komputer', a: 'baru', en: ['computer', 'new'], ja: ['パソコン', '新しい'], price: true },
  { n: 'payung', a: 'hitam', en: ['umbrella', 'black'], ja: ['傘', '黒い'], price: true },
  { n: 'epal', a: 'merah', en: ['apple', 'red'], ja: ['りんご', '赤い'], price: true },
  { n: 'kopi', a: 'panas', en: ['coffee', 'hot'], ja: ['コーヒー', '熱い'], price: true },
  { n: 'air', a: 'sejuk', en: ['water', 'cold'], ja: ['水', '冷たい'], price: true },
  { n: 'mi', a: 'pedas', en: ['noodles', 'spicy'], ja: ['麺', '辛い'], price: true },
  { n: 'kawan', a: 'baik', en: ['friend', 'good'], ja: ['友達', 'いい'] },
];
const aAn = (w: string) => (/^[aeiou]/.test(w) ? 'an' : 'a');

function susunanC(): SilapItem[] {
  const out: SilapItem[] = [];
  for (const p of PAIRS) {
    const [ne, ae] = p.en;
    const [nj, aj] = p.ja;
    const myIs = { en: `My ${ne} is ${ae}.`, ja: `私の${nj}は${aj}です。` };
    // «Ini rumah besar saya.» This is my big house.
    out.push(
      gapItem('Ini ', `${p.n} ${p.a} saya`, '.', [{ w: `${p.n} saya ${p.a}`, note: 'owner_mid' }, { w: `${p.a} ${p.n} saya`, note: 'adj_first' }], {
        en: `This is my ${ae} ${ne}.`,
        ja: `これは私の${aj}${nj}です。`,
        slips: [{ w: `Ini ${p.n} saya ${p.a}.`, note: 'owner_mid' }, { w: `Ini ${p.a} ${p.n} saya.`, note: 'adj_first' }],
        readWrong: [myIs],
      }),
    );
    if (p.price) {
      // «Rumah besar itu mahal.» That big house is expensive.
      out.push(
        gapItem('', `${cap(p.n)} ${p.a} itu`, ' mahal.', [{ w: `${cap(p.a)} ${p.n} itu`, note: 'adj_first' }, { w: `${cap(p.n)} itu ${p.a}`, note: 'itu_last' }], {
          en: `That ${ae} ${ne} is expensive.`,
          ja: `その${aj}${nj}は高いです。`,
          slips: [{ w: `${cap(p.a)} ${p.n} itu mahal.`, note: 'adj_first' }, { w: `Itu ${p.n} ${p.a} mahal.`, note: 'ini_first' }],
          readWrong: [{ en: `That ${ne} is ${ae} and expensive.`, ja: `その${nj}は${aj.replace(/い$/, '')}くて高いです。` }],
        }),
      );
      // «Saya suka kopi panas ini.» I like this hot coffee.
      out.push(
        gapItem('Saya suka ', `${p.n} ${p.a} ini`, '.', [{ w: `${p.a} ${p.n} ini`, note: 'adj_first' }, { w: `${p.n} ini ${p.a}`, note: 'itu_last' }], {
          en: `I like this ${ae} ${ne}.`,
          ja: `私はこの${aj}${nj}が好きです。`,
          slips: [{ w: `Saya suka ${p.a} ${p.n} ini.`, note: 'adj_first' }, { w: `Saya ${p.a} suka ${p.n} ini.`, note: 'adj_first' }],
          readWrong: [{ en: `This ${ne} is ${ae}.`, ja: `この${nj}は${aj}です。` }, { en: `I like ${['noodles', 'water', 'coffee'].includes(ne) ? '' : aAn(ae) + ' '}${ae} ${ne}.`, ja: `私は${aj}${nj}が好きです。` }],
        }),
      );
    }
  }
  return out;
}

// ---------------------------------------------------------------- Tidak & Bukan

interface Subj { ms: string; en: string; be: string; does: string; ja: string; many: boolean }
const SUBJ: Subj[] = [
  { ms: 'Saya', en: 'I', be: 'am', does: "don't", ja: '私は', many: false },
  { ms: 'Dia', en: 'He/She', be: 'is', does: "doesn't", ja: '彼/彼女は', many: false },
  { ms: 'Kami', en: 'We', be: 'are', does: "don't", ja: '私たちは', many: true },
  { ms: 'Mereka', en: 'They', be: 'are', does: "don't", ja: '彼らは', many: true },
  { ms: 'Ali', en: 'Ali', be: 'is', does: "doesn't", ja: 'アリは', many: false },
  { ms: 'Siti', en: 'Siti', be: 'is', does: "doesn't", ja: 'シティは', many: false },
];
const NOUNS: Array<{ ms: string; one: string; many: string; ja: string }> = [
  { ms: 'guru', one: 'a teacher', many: 'teachers', ja: '先生' },
  { ms: 'pelajar', one: 'a student', many: 'students', ja: '学生' },
  { ms: 'pengurus', one: 'a manager', many: 'managers', ja: 'マネージャー' },
  { ms: 'orang Jepun', one: 'Japanese', many: 'Japanese', ja: '日本人' },
  { ms: 'orang Malaysia', one: 'Malaysian', many: 'Malaysian', ja: 'マレーシア人' },
];
const VERBS: Array<{ ms: string; adj?: string; verb?: string; ja: string; jaYes: string }> = [
  { ms: 'sibuk', adj: 'busy', ja: '忙しくありません', jaYes: '忙しいです' },
  { ms: 'suka golf', verb: 'like golf', ja: 'ゴルフが好きではありません', jaYes: 'ゴルフが好きです' },
  { ms: 'tinggal di KL', verb: 'live in KL', ja: 'KLに住んでいません', jaYes: 'KLに住んでいます' },
  { ms: 'belajar bahasa Inggeris', verb: 'study English', ja: '英語を勉強していません', jaYes: '英語を勉強しています' },
];
const FRUIT: Noun[] = [
  { ms: 'epal', en: 'apple', ja: 'りんご' },
  { ms: 'pisang', en: 'banana', ja: 'バナナ' },
  { ms: 'mangga', en: 'mango', ja: 'マンゴー' },
];
const thirdS = (v: string) => v.replace(/^(\w+)/, (m) => (m === 'study' ? 'studies' : m + 's'));

function tidakA(): SilapItem[] {
  const out: SilapItem[] = [];
  for (const s of SUBJ) {
    for (const n of NOUNS) {
      const what = s.many ? n.many : n.one;
      out.push(
        gapItem(`${s.ms} `, 'bukan', ` ${n.ms}.`, [{ w: 'tidak', note: 'tidak_noun' }], {
          en: `${s.en} ${s.be} not ${what}.`,
          ja: `${s.ja}${n.ja}ではありません。`,
          slips: [{ w: `${s.ms} tidak ${n.ms}.`, note: 'tidak_noun' }, { w: `${s.ms} ${n.ms} bukan.`, note: 'neg_end' }],
          readWrong: [{ en: `${s.en} ${s.be} ${what}.`, ja: `${s.ja}${n.ja}です。` }],
        }),
      );
    }
    for (const v of VERBS) {
      const en = v.adj ? `${s.en} ${s.be} not ${v.adj}.` : `${s.en} ${s.does} ${v.verb}.`;
      const enYes = v.adj ? `${s.en} ${s.be} ${v.adj}.` : `${s.en} ${s.does === "doesn't" ? thirdS(v.verb!) : v.verb}.`;
      out.push(
        gapItem(`${s.ms} `, 'tidak', ` ${v.ms}.`, [{ w: 'bukan', note: 'bukan_verb' }], {
          en,
          ja: `${s.ja}${v.ja}。`,
          slips: [{ w: `${s.ms} bukan ${v.ms}.`, note: 'bukan_verb' }, { w: `${s.ms} ${v.ms} tidak.`, note: 'neg_end' }],
          readWrong: [{ en: enYes, ja: `${s.ja}${v.jaYes}。` }],
        }),
      );
    }
  }
  for (const f of FRUIT)
    for (const d of ['ini', 'itu'] as const) {
      out.push(
        gapItem(`${cap(d)} `, 'bukan', ` ${f.ms}.`, [{ w: 'tidak', note: 'tidak_noun' }], {
          en: `${DEM[d].en} is not ${aAn(f.en)} ${f.en}.`,
          ja: `${d === 'ini' ? 'これ' : 'それ'}は${f.ja}ではありません。`,
          slips: [{ w: `${cap(d)} tidak ${f.ms}.`, note: 'tidak_noun' }, { w: `${cap(d)} ${f.ms} bukan.`, note: 'neg_end' }],
          readWrong: [{ en: `${DEM[d].en} is ${aAn(f.en)} ${f.en}.`, ja: `${d === 'ini' ? 'これ' : 'それ'}は${f.ja}です。` }],
        }),
      );
      for (const [adj, en, ja, jaYes] of [['mahal', 'expensive', '高くありません', '高いです'], ['murah', 'cheap', '安くありません', '安いです']] as const)
        out.push(
          gapItem(`${cap(f.ms)} ${d} `, 'tidak', ` ${adj}.`, [{ w: 'bukan', note: 'bukan_verb' }], {
            en: `${DEM[d].en} ${f.en} is not ${en}.`,
            ja: `${DEM[d].ja}${f.ja}は${ja}。`,
            slips: [{ w: `${cap(f.ms)} ${d} bukan ${adj}.`, note: 'bukan_verb' }, { w: `${cap(f.ms)} ${d} ${adj} tidak.`, note: 'neg_end' }],
            readWrong: [{ en: `${DEM[d].en} ${f.en} is ${en}.`, ja: `${DEM[d].ja}${f.ja}は${jaYes}。` }],
          }),
        );
    }
  return out;
}

function tidakB(): SilapItem[] {
  const base: Array<{ q: string; neg: 'Bukan' | 'Tidak'; rest: string; en: string; ja: string; slip2: SilapWrong }> = [];
  const JOBS: Array<[string, string, string]> = [['guru', 'a teacher', '先生'], ['pelajar', 'a student', '学生'], ['pengurus', 'a manager', 'マネージャー'], ['jurutera', 'an engineer', 'エンジニア'], ['pemandu', 'a driver', '運転手'], ['pekerja', 'a worker', '社員']];
  JOBS.forEach(([q], k) => {
    const [y, yen, yja] = JOBS[(k + 1) % JOBS.length];
    base.push({ q: `awak ${q}`, neg: 'Bukan', rest: `, saya ${y}.`, en: `No, I'm ${yen}.`, ja: `いいえ、${yja}です。`, slip2: { w: `Tidak, saya tidak ${q}.`, note: 'tidak_noun' } });
  });
  for (const [a, b, ja] of [['orang Jepun', 'orang Malaysia', 'マレーシア人'], ['orang Malaysia', 'orang Jepun', '日本人']] as const)
    base.push({ q: `awak ${a}`, neg: 'Bukan', rest: `, saya ${b}.`, en: `No, I'm ${b === 'orang Jepun' ? 'Japanese' : 'Malaysian'}.`, ja: `いいえ、${ja}です。`, slip2: { w: `Tidak, saya tidak ${a}.`, note: 'tidak_noun' } });
  FRUIT.forEach((f, k) => {
    for (const d of ['ini', 'itu'] as const) {
      const g = FRUIT[(k + 1) % FRUIT.length];
      base.push({ q: `${d} ${f.ms}`, neg: 'Bukan', rest: `, ${d} ${g.ms}.`, en: `No, ${d === 'ini' ? 'this' : 'that'} is ${aAn(g.en)} ${g.en}.`, ja: `いいえ、${d === 'ini' ? 'これ' : 'それ'}は${g.ja}です。`, slip2: { w: `Tidak, ${d} tidak ${f.ms}.`, note: 'tidak_noun' } });
    }
  });
  base.push({ q: 'awak sibuk', neg: 'Tidak', rest: ', saya tidak sibuk.', en: "No, I'm not busy.", ja: 'いいえ、忙しくありません。', slip2: { w: 'Tidak, saya bukan sibuk.', note: 'bukan_verb' } });
  base.push({ q: 'awak suka muzik', neg: 'Tidak', rest: ', saya tidak suka muzik.', en: "No, I don't like music.", ja: 'いいえ、音楽は好きではありません。', slip2: { w: 'Tidak, saya bukan suka muzik.', note: 'bukan_verb' } });
  base.push({ q: 'awak suka golf', neg: 'Tidak', rest: ', saya suka badminton.', en: 'No, I like badminton.', ja: 'いいえ、バドミントンが好きです。', slip2: { w: 'Saya suka golf tidak.', note: 'neg_end' } });
  base.push({ q: 'awak tinggal di KL', neg: 'Tidak', rest: ', saya tinggal di PJ.', en: 'No, I live in PJ.', ja: 'いいえ、PJに住んでいます。', slip2: { w: 'Saya tinggal di KL tidak.', note: 'neg_end' } });
  base.push({ q: 'awak belajar bahasa Inggeris', neg: 'Tidak', rest: ', saya belajar bahasa Melayu.', en: "No, I'm learning Malay.", ja: 'いいえ、マレー語を勉強しています。', slip2: { w: 'Saya belajar bahasa Inggeris tidak.', note: 'neg_end' } });
  for (const f of FRUIT)
    for (const [adj, other, en, ja] of [['mahal', 'murah', "No, it's cheap.", 'いいえ、安いです。'], ['murah', 'mahal', "No, it's expensive.", 'いいえ、高いです。']] as const)
      base.push({ q: `${f.ms} ini ${adj}`, neg: 'Tidak', rest: `, ${other}.`, en, ja, slip2: { w: `${cap(other)}, tidak.`, note: 'neg_end' } });
  // Each question two ways: plain («Awak sibuk?») and with «Adakah» (formal).
  return base.flatMap((b) =>
    [`${cap(b.q)}?`, `Adakah ${b.q}?`].map((ask) => {
      const other = b.neg === 'Bukan' ? 'Tidak' : 'Bukan';
      const note = b.neg === 'Bukan' ? 'ans_bukan' : 'ans_tidak';
      return gapItem('', b.neg, b.rest, [{ w: other, note }], { ask, en: b.en, ja: b.ja, slips: [{ w: join(other, b.rest), note }, b.slip2] });
    }),
  );
}

function tidakC(): SilapItem[] {
  const out: SilapItem[] = [];
  const DRINK: Noun[] = [{ ms: 'teh', en: 'tea', ja: 'お茶' }, { ms: 'kopi', en: 'coffee', ja: 'コーヒー' }, { ms: 'air', en: 'water', ja: '水' }];
  const FOOD: Noun[] = [{ ms: 'nasi', en: 'rice', ja: 'ご飯' }, { ms: 'mi', en: 'noodles', ja: '麺' }, { ms: 'roti', en: 'bread', ja: 'パン' }];
  for (const set of [DRINK, FOOD])
    for (const x of set)
      for (const y of set) {
        if (x === y) continue;
        out.push(
          gapItem('Ini ', 'bukan', ` ${x.ms}, tetapi ${y.ms}.`, [{ w: 'tidak', note: 'tidak_noun' }], {
            en: `This isn't ${x.en}, it's ${y.en}.`,
            ja: `これは${x.ja}ではなく、${y.ja}です。`,
            slips: [{ w: `Ini tidak ${x.ms}, tetapi ${y.ms}.`, note: 'tidak_noun' }, { w: `Ini ${x.ms} bukan, tetapi ${y.ms}.`, note: 'neg_end' }],
          }),
        );
      }
  const JOBS: Array<[string, string, string]> = [['guru', 'a teacher', '先生'], ['pelajar', 'a student', '学生'], ['pengurus', 'a manager', 'マネージャー'], ['jurutera', 'an engineer', 'エンジニア'], ['pemandu', 'a driver', '運転手'], ['pekerja', 'a worker', '社員']];
  JOBS.forEach(([x, xen, xja], k) => {
    const [y, yen, yja] = JOBS[(k + 1) % JOBS.length];
    out.push(
      gapItem('Saya ', 'bukan', ` ${x}, tetapi ${y}.`, [{ w: 'tidak', note: 'tidak_noun' }], {
        en: `I'm not ${xen}, I'm ${yen}.`,
        ja: `私は${xja}ではなく、${yja}です。`,
        slips: [{ w: `Saya tidak ${x}, tetapi ${y}.`, note: 'tidak_noun' }, { w: `Saya ${x} bukan, tetapi ${y}.`, note: 'neg_end' }],
      }),
    );
  });
  // A describing word: «tidak … tetapi …».
  const THINGS: Noun[] = [{ ms: 'Kopi ini', en: 'This coffee', ja: 'このコーヒー' }, { ms: 'Teh ini', en: 'This tea', ja: 'このお茶' }, { ms: 'Mi ini', en: 'These noodles', ja: 'この麺' }, { ms: 'Roti ini', en: 'This bread', ja: 'このパン' }];
  const QUAL: Array<[string, string, string]> = [['manis', 'sweet', '甘くない'], ['mahal', 'expensive', '高くない'], ['panas', 'hot', '熱くない']];
  for (const th of THINGS)
    for (const [q, qen, qja] of QUAL) {
      const be = th.en.startsWith('These') ? "aren't" : "isn't";
      const it = th.en.startsWith('These') ? "they're" : "it's";
      out.push(
        gapItem(`${th.ms} `, 'tidak', ` ${q}, tetapi sedap.`, [{ w: 'bukan', note: 'bukan_verb' }], {
          en: `${th.en} ${be} ${qen}, but ${it} delicious.`,
          ja: `${th.ja}は${qja}けれど、おいしいです。`,
          slips: [{ w: `${th.ms} bukan ${q}, tetapi sedap.`, note: 'bukan_verb' }, { w: `${th.ms} ${q} tidak, tetapi sedap.`, note: 'neg_end' }],
        }),
      );
    }
  return out;
}

// ---------------------------------------------------------------- Yang & -nya

function yangA(): SilapItem[] {
  const out: SilapItem[] = [];
  const FACTS: Array<[Noun, string, string, string]> = [
    ...(['Ali', 'Siti', 'Kenji', 'Yuki', 'Farah'] as const).map((n) => [OWNED[0], n, n, n] as [Noun, string, string, string]),
    [OWNED[1], 'di KL', 'is in KL', 'KLにあります'],
    [OWNED[1], 'di PJ', 'is in PJ', 'PJにあります'],
    [OWNED[1], 'di Osaka', 'is in Osaka', '大阪にあります'],
    [OWNED[6], 'di KL', 'is in KL', 'KLにあります'],
    [OWNED[5], 'di Shah Alam', 'is in Shah Alam', 'シャー・アラムにあります'],
    [OWNED[2], 'orang Jepun', 'is Japanese', '日本人です'],
    [OWNED[2], 'orang Malaysia', 'is Malaysian', 'マレーシア人です'],
    [OWNED[3], 'Puan Devi', 'is Puan Devi', 'デヴィ先生です'],
    [OWNED[3], 'Encik Kumar', 'is Encik Kumar', 'クマール先生です'],
    [OWNED[4], 'Encik Rahman', 'is Mr Rahman', 'ラーマンさんです'],
    [OWNED[7], 'di Osaka', 'is in Osaka', '大阪にいます'],
  ];
  for (const [n, c, en, ja] of FACTS) {
    const isName = n.ms === 'nama';
    out.push(
      gapItem('', `${cap(n.ms)}nya`, ` ${c}.`, [{ w: `Dia ${n.ms}`, note: 'owner_first' }, { w: `${cap(n.ms)} mereka`, note: 'mereka_one' }], {
        en: isName ? `His/Her name is ${c}.` : `His/Her ${n.en} ${en}.`,
        ja: isName ? `彼/彼女の名前は${ja}です。` : `彼/彼女の${n.ja}は${ja}。`,
        ctx: { en: 'About one person', ja: 'ある一人について' },
        slips: [{ w: `Dia ${n.ms} ${c}.`, note: 'owner_first' }, { w: `${cap(n.ms)} mereka ${c}.`, note: 'mereka_one' }],
        alts: [`${cap(n.ms)} dia ${c}.`],
      }),
    );
  }
  for (const n of [OWNED[1], OWNED[2], OWNED[3], OWNED[5], OWNED[6], OWNED[7], OWNED[8], OWNED[9]])
    out.push(
      gapItem('Ini ', `${n.ms}nya`, '.', [{ w: `dia ${n.ms}`, note: 'owner_first' }, { w: `${n.ms} mereka`, note: 'mereka_one' }], {
        en: `This is his/her ${n.en}.`,
        ja: `これは彼/彼女の${n.ja}です。`,
        ctx: { en: 'About one person', ja: 'ある一人について' },
        slips: [{ w: `Ini dia ${n.ms}.`, note: 'owner_first' }, { w: `Ini ${n.ms} mereka.`, note: 'mereka_one' }],
        alts: [`Ini ${n.ms} dia.`],
      }),
    );
  return out;
}

function yangB(): SilapItem[] {
  const out: SilapItem[] = [];
  const PRICE: Array<[string, string]> = [['dua', 'two'], ['lima', 'five'], ['sepuluh', 'ten']];
  const NUM_JA: Record<string, string> = { dua: '2', lima: '5', sepuluh: '10', tiga: '3', tujuh: '7' };
  for (const thing of ['mangga', 'epal', 'pisang', 'kad'])
    for (const [n, en] of PRICE)
      out.push(
        gapItem('', 'Harganya', ` ${n} ringgit.`, [{ w: 'Harga dia', note: 'dia_thing' }, { w: 'Dia harga', note: 'owner_first' }], {
          ask: `Berapa harga ${thing} ini?`,
          en: `It's ${en} ringgit.`,
          ja: `${NUM_JA[n]}リンギットです。`,
          slips: [{ w: `Harga dia ${n} ringgit.`, note: 'dia_thing' }, { w: `Dia harga ${n} ringgit.`, note: 'owner_first' }],
        }),
      );
  for (const who of ['anak awak', 'Ali'])
    for (const [n, en] of [['tiga', 'three'], ['lima', 'five'], ['tujuh', 'seven']] as const)
      out.push(
        gapItem('', 'Umurnya', ` ${n} tahun.`, [{ w: 'Dia umur', note: 'owner_first' }, { w: 'Umur mereka', note: 'mereka_one' }], {
          ask: `Berapa umur ${who}?`,
          en: `He/She is ${en}.`,
          ja: `${NUM_JA[n]}歳です。`,
          slips: [{ w: `Dia umur ${n} tahun.`, note: 'owner_first' }, { w: `Umur mereka ${n} tahun.`, note: 'mereka_one' }],
          alts: [`Umur dia ${n} tahun.`],
        }),
      );
  for (const [who, name, ja] of [['kawan awak', 'Kenji', 'ケンジです'], ['kawan awak', 'Yuki', 'ユキです'], ['kawan awak', 'Farah', 'ファラです'], ['guru awak', 'Puan Devi', 'デヴィ先生です'], ['guru awak', 'Encik Kumar', 'クマール先生です']] as const)
    out.push(
      gapItem('', 'Namanya', ` ${name}.`, [{ w: 'Dia nama', note: 'owner_first' }, { w: 'Nama mereka', note: 'mereka_one' }], {
        ask: `Siapa nama ${who}?`,
        en: `His/Her name is ${name}.`,
        ja: `名前は${ja}。`,
        slips: [{ w: `Dia nama ${name}.`, note: 'owner_first' }, { w: `Nama mereka ${name}.`, note: 'mereka_one' }],
        alts: [`Nama dia ${name}.`],
      }),
    );
  return out;
}

function yangC(): SilapItem[] {
  const out: SilapItem[] = [];
  // [word, English, Japanese, the colour as a noun (Japanese) for "I want red" (colours only)]
  const CHOICE: Array<{ n: Noun; adjs: Array<[string, string, string, string?]> }> = [
    { n: { ms: 'epal', en: 'apple', ja: 'りんご' }, adjs: [['merah', 'red', '赤い', '赤'], ['hijau', 'green', '緑の', '緑'], ['kuning', 'yellow', '黄色い', '黄色']] },
    { n: { ms: 'kopi', en: 'coffee', ja: 'コーヒー' }, adjs: [['panas', 'hot', '熱い'], ['sejuk', 'cold', '冷たい']] },
    { n: { ms: 'teh', en: 'tea', ja: 'お茶' }, adjs: [['panas', 'hot', '熱い'], ['sejuk', 'cold', '冷たい']] },
    { n: { ms: 'payung', en: 'umbrella', ja: '傘' }, adjs: [['hitam', 'black', '黒い', '黒'], ['biru', 'blue', '青い', '青'], ['merah', 'red', '赤い', '赤']] },
    { n: { ms: 'buku', en: 'book', ja: '本' }, adjs: [['besar', 'big', '大きい'], ['kecil', 'small', '小さい'], ['baru', 'new', '新しい']] },
  ];
  let k = 0;
  for (const { n, adjs } of CHOICE)
    for (const [a, en, ja, colour] of adjs) {
      const ctx = { en: `Choosing ${n.en === 'coffee' || n.en === 'tea' ? n.en : `${aAn(n.en)} ${n.en}`}`, ja: `${n.ja}を選ぶ` };
      out.push(
        gapItem('Saya mahu ', `yang ${a}`, '.', [{ w: `${a} yang`, note: 'yang_after' }, { w: a, note: 'yang_drop' }], {
          en: `I want the ${en} one.`,
          ja: `${ja.endsWith('の') ? ja : ja + 'の'}がほしいです。`,
          ctx,
          slips: [{ w: `Saya mahu ${a} yang.`, note: 'yang_after' }, { w: `Saya mahu ${a}.`, note: 'yang_drop' }],
          readWrong: colour ? [{ en: `I want red.`.replace('red', en), ja: `${colour}（色）がほしいです。` }] : undefined,
        }),
      );
      const price = k++ % 2 ? 'mahal' : 'murah';
      const pen = price === 'mahal' ? 'expensive' : 'cheap';
      const pja = price === 'mahal' ? '高いです' : '安いです';
      out.push(
        gapItem(`${cap(n.ms)} `, `yang ${a}`, ` itu ${price}.`, [{ w: `${a} yang`, note: 'yang_after' }], {
          en: `The ${en} ${n.en} is ${pen}.`,
          ja: `その${ja}${n.ja}は${pja}。`,
          ctx,
          slips: [{ w: `${cap(n.ms)} ${a} yang itu ${price}.`, note: 'yang_after' }, { w: `Yang ${a} ${n.ms} itu ${price}.`, note: 'yang_noun' }],
          alts: [`${cap(n.ms)} ${a} itu ${price}.`],
        }),
      );
    }
  return out;
}

// ---------------------------------------------------------------- Ada, Adalah & Ialah

function adaA(): SilapItem[] {
  const out: SilapItem[] = [];
  const WHO: Array<{ ms: string; en: string; has: string; ja: string; am?: string }> = [
    { ms: 'Saya', en: 'I', has: 'have', ja: '私は', am: 'am' },
    { ms: 'Kami', en: 'We', has: 'have', ja: '私たちは', am: 'are' },
    { ms: 'Dia', en: 'He/She', has: 'has', ja: '彼/彼女は', am: 'is' },
    { ms: 'Mereka', en: 'They', has: 'have', ja: '彼らは', am: 'are' },
    { ms: 'Ali', en: 'Ali', has: 'has', ja: 'アリは', am: 'is' },
  ];
  const WHAT: Array<{ ms: string; en: string; ja: string; person?: [string, string] }> = [
    { ms: 'soalan', en: 'a question', ja: '質問があります' },
    { ms: 'kelas', en: 'a class', ja: '授業があります' },
    { ms: 'kawan di KL', en: 'a friend in KL', ja: 'KLに友達がいます' },
    { ms: 'rumah di PJ', en: 'a house in PJ', ja: 'PJに家があります' },
    { ms: 'keluarga di Osaka', en: 'family in Osaka', ja: '大阪に家族がいます' },
    { ms: 'komputer', en: 'a computer', ja: 'パソコンを持っています' },
    { ms: 'guru', en: 'a teacher', ja: '先生がいます', person: ['a teacher', '先生です'] },
    { ms: 'pemandu', en: 'a driver', ja: '運転手がいます', person: ['a driver', '運転手です'] },
  ];
  for (const s of WHO)
    for (const o of WHAT) {
      const many = s.am === 'are' && s.ms !== 'Saya';
      const personEn = o.person ? (many ? `${o.person[0].replace(/^an? /, '')}s` : o.person[0]) : '';
      out.push(
        gapItem(`${s.ms} `, 'ada', ` ${o.ms}.`, [{ w: '', note: 'drop_ada' }, { w: 'dengan', note: 'dengan_have' }], {
          en: `${s.en} ${s.has} ${o.en}.`,
          ja: `${s.ja}${o.ja}。`,
          slips: [{ w: `${s.ms} ${o.ms}.`, note: 'drop_ada' }, { w: `${s.ms} dengan ${o.ms}.`, note: 'dengan_have' }],
          readWrong: o.person ? [{ en: `${s.en} ${s.am} ${personEn}.`, ja: `${s.ja}${o.person[1]}。` }] : undefined,
        }),
      );
    }
  return out;
}

const EVERYDAY: Meaning = { en: 'Everyday speech', ja: '日常会話で' };
function adaB(): SilapItem[] {
  const out: SilapItem[] = [];
  const STATES: Array<{ ms: string; en: string; ja: string; noun?: [string, string] }> = [
    { ms: 'lapar', en: 'hungry', ja: 'お腹がすいています' },
    { ms: 'penat', en: 'tired', ja: '疲れています' },
    { ms: 'gembira', en: 'happy', ja: 'うれしいです' },
    { ms: 'sibuk', en: 'busy', ja: '忙しいです' },
    { ms: 'sakit', en: 'sick', ja: '具合が悪いです' },
    { ms: 'dahaga', en: 'thirsty', ja: 'のどが渇いています' },
    { ms: 'guru', en: 'a teacher', ja: '先生です', noun: ['teachers', '先生がいます'] },
    { ms: 'pelajar', en: 'a student', ja: '学生です', noun: ['students', '学生がいます'] },
    { ms: 'orang Jepun', en: 'Japanese', ja: '日本人です', noun: ['Japanese', ''] },
  ];
  for (const s of SUBJ)
    for (const p of STATES) {
      const what = p.noun && s.many ? p.noun[0] : p.en;
      const has = s.does === "doesn't" ? 'has' : 'have';
      const hasWhat = p.noun ? (p.noun[0] === 'Japanese' ? 'a Japanese friend' : `${p.en}`) : '';
      out.push(
        gapItem(`${s.ms} `, '', ` ${p.ms}.`, [{ w: 'ada', note: 'ada_have' }, { w: 'adalah', note: 'adalah_everyday' }], {
          en: `${s.en} ${s.be} ${what}.`,
          ja: `${s.ja}${p.ja}。`,
          ctx: EVERYDAY,
          slips: [{ w: `${s.ms} ada ${p.ms}.`, note: 'ada_have' }, { w: `${s.ms} adalah ${p.ms}.`, note: 'adalah_everyday' }],
          readWrong: p.noun && p.noun[1] ? [{ en: `${s.en} ${has} ${hasWhat}.`, ja: `${s.ja}${p.noun[1]}。` }] : undefined,
        }),
      );
    }
  return out;
}

const FORMAL_SPEECH: Meaning = { en: 'Formal: a speech, a letter or a meeting', ja: '改まった場面（スピーチ・手紙・会議）' };
const FORMAL_WRITING: Meaning = { en: 'Formal writing: a notice or a report', ja: '書き言葉（お知らせ・報告書）' };
function adaC(): SilapItem[] {
  const out: SilapItem[] = [];
  const ROLE: Array<[string, string, string]> = [['Pengurus kami', 'Our manager', '私たちのマネージャー'], ['Guru kelas ini', "This class's teacher", 'このクラスの先生'], ['Bos saya', 'My boss', '私の上司'], ['Pemandu syarikat ini', "This company's driver", 'この会社の運転手']];
  const NAMES: Array<[string, string, string]> = [['Encik Rahman', 'Mr Rahman', 'ラーマンさん'], ['Puan Lim', 'Mrs Lim', 'リムさん'], ['Cik Siti', 'Miss Siti', 'シティさん'], ['Encik Kumar', 'Mr Kumar', 'クマールさん'], ['Puan Devi', 'Mrs Devi', 'デヴィさん']];
  for (const [x, xen, xja] of ROLE)
    for (const [y, yen, yja] of NAMES)
      out.push(
        gapItem(`${x} `, 'ialah', ` ${y}.`, [{ w: 'adalah', note: 'adalah_noun' }, { w: 'ada', note: 'ada_have' }], {
          en: `${xen} is ${yen}.`,
          ja: `${xja}は${yja}です。`,
          ctx: FORMAL_SPEECH,
          slips: [{ w: `${x} adalah ${y}.`, note: 'adalah_noun' }, { w: `${x} ada ${y}.`, note: 'ada_have' }],
          alts: [`${x} ${y}.`],
        }),
      );
  for (const [k, kja] of [['Kenji', 'ケンジ'], ['Yuki', 'ユキ'], ['Tanaka', '田中']] as const)
    out.push(
      gapItem('Nama saya ', 'ialah', ` ${k}.`, [{ w: 'adalah', note: 'adalah_noun' }, { w: 'ada', note: 'ada_have' }], {
        en: `My name is ${k}.`,
        ja: `私の名前は${kja}です。`,
        ctx: FORMAL_SPEECH,
        slips: [{ w: `Nama saya adalah ${k}.`, note: 'adalah_noun' }, { w: `Nama saya ada ${k}.`, note: 'ada_have' }],
        alts: [`Nama saya ${k}.`],
      }),
    );
  return out;
}

function adaD(): SilapItem[] {
  const out: SilapItem[] = [];
  const RIGHT: Array<[string, string, string]> = [['Jawapan itu', 'That answer', 'その答え'], ['Jawapan awak', 'Your answer', 'あなたの答え'], ['Harga ini', 'This price', 'この値段'], ['Alamat ini', 'This address', 'この住所'], ['Nombor telefon ini', 'This phone number', 'この電話番号']];
  for (const [x, xen, xja] of RIGHT)
    out.push(
      gapItem(`${x} `, 'adalah', ' betul.', [{ w: 'ialah', note: 'ialah_desc' }, { w: 'ada', note: 'ada_have' }], {
        en: `${xen} is correct.`,
        ja: `${xja}は正しいです。`,
        ctx: FORMAL_WRITING,
        slips: [{ w: `${x} ialah betul.`, note: 'ialah_desc' }, { w: `${x} ada betul.`, note: 'ada_have' }],
        alts: [`${x} betul.`],
      }),
    );
  const THING: Array<[string, string, string]> = [['Kopi ini', 'This coffee', 'このコーヒー'], ['Fail ini', 'This file', 'このファイル'], ['Surat ini', 'This letter', 'この手紙'], ['Borang ini', 'This form', 'この用紙'], ['Soalan ini', 'This question', 'この質問']];
  const FOR: Array<[string, string, string]> = [['awak', 'you', 'あなた'], ['Encik Rahman', 'Mr Rahman', 'ラーマンさん'], ['pelajar', 'students', '学生'], ['kelas ini', 'this class', 'このクラス']];
  for (const [x, xen, xja] of THING)
    for (const [y, yen, yja] of FOR)
      out.push(
        gapItem(`${x} `, 'adalah', ` untuk ${y}.`, [{ w: 'ialah', note: 'ialah_desc' }, { w: 'ada', note: 'ada_have' }], {
          en: `${xen} is for ${yen}.`,
          ja: `${xja}は${yja}のためのものです。`,
          ctx: FORMAL_WRITING,
          slips: [{ w: `${x} ialah untuk ${y}.`, note: 'ialah_desc' }, { w: `${x} ada untuk ${y}.`, note: 'ada_have' }],
          alts: [`${x} untuk ${y}.`],
        }),
      );
  return out;
}

// ---------------------------------------------------------------- Penjodoh Bilangan (Sam, 12 Dec 2026: «Add all 3»)

/** Numbers for counting (se- is joined to the counter for one: seekor, sebuah). */
const NUMS: Array<[string, string, string]> = [['dua', 'two', '2'], ['tiga', 'three', '3'], ['empat', 'four', '4'], ['lima', 'five', '5'], ['sepuluh', 'ten', '10']];
/** A noun with its counter, its English (one, many) and Japanese (the noun, its counter). */
interface Counted { ms: string; ctr: string; en: [string, string]; ja: [string, string] }
/** The counters a gap offers as wrong, for each right counter (always a clearly different kind of thing). */
const CTR_WRONG: Record<string, string[]> = {
  orang: ['ekor', 'buah'], ekor: ['orang', 'buah'], buah: ['orang', 'ekor'],
  biji: ['helai', 'batang', 'ekor'], batang: ['biji', 'helai', 'ekor'], helai: ['biji', 'batang', 'ekor'], keping: ['biji', 'batang', 'ekor'],
  pasang: ['biji', 'helai', 'ekor'], kuntum: ['biji', 'helai', 'ekor'],
};
const se = (ctr: string) => 'se' + ctr;
/** The number and its Japanese counter (3人, 2匹). */
const numJa = (c: Counted, n: string) => `${n}${c.ja[1]}`;
/** Japanese いる for people and animals, ある for things. */
const LIVING = new Set(['orang', 'ekor']);
const iru = (c: Counted) => (LIVING.has(c.ctr) ? 'います' : 'あります');
/** "I have …" in Japanese: 私には子どもが2人います, 私は本を2冊持っています. */
const haveJa = (c: Counted, n: string) => (LIVING.has(c.ctr) ? `私には${c.ja[0]}が${numJa(c, n)}います。` : `私は${c.ja[0]}を${numJa(c, n)}持っています。`);
/** "two cats" / "a cat" in English. */
const nounEn = (c: Counted, n: string) => (n === 'one' ? `${/^[aeiou]/.test(c.en[0]) ? 'an' : 'a'} ${c.en[0]}` : `${n} ${c.en[1]}`);
/** Who has (Saya ada …) and where there are (Ada … di …), for Penjodoh Bilangan A and Kata Ganda B. */
const HAVE: Counted[] = [
  { ms: 'anak', ctr: 'orang', en: ['child', 'children'], ja: ['子ども', '人'] },
  { ms: 'kawan', ctr: 'orang', en: ['friend', 'friends'], ja: ['友達', '人'] },
  { ms: 'kucing', ctr: 'ekor', en: ['cat', 'cats'], ja: ['猫', '匹'] },
  { ms: 'ayam', ctr: 'ekor', en: ['chicken', 'chickens'], ja: ['鶏', '羽'] },
  { ms: 'ikan', ctr: 'ekor', en: ['fish', 'fish'], ja: ['魚', '匹'] },
  { ms: 'kereta', ctr: 'buah', en: ['car', 'cars'], ja: ['車', '台'] },
  { ms: 'rumah', ctr: 'buah', en: ['house', 'houses'], ja: ['家', '軒'] },
  { ms: 'buku', ctr: 'buah', en: ['book', 'books'], ja: ['本', '冊'] },
  { ms: 'beg', ctr: 'buah', en: ['bag', 'bags'], ja: ['かばん', '個'] },
];
interface Where { c: Counted; place: string; en: string; ja: string }
const THERE: Where[] = [
  { c: { ms: 'pelajar', ctr: 'orang', en: ['student', 'students'], ja: ['学生', '人'] }, place: 'kelas ini', en: 'in this class', ja: 'このクラスに' },
  { c: { ms: 'guru', ctr: 'orang', en: ['teacher', 'teachers'], ja: ['先生', '人'] }, place: 'sekolah itu', en: 'at that school', ja: 'その学校に' },
  { c: { ms: 'pekerja', ctr: 'orang', en: ['worker', 'workers'], ja: ['社員', '人'] }, place: 'pejabat kami', en: 'in our office', ja: '私たちの事務所に' },
  { c: { ms: 'pelancong', ctr: 'orang', en: ['tourist', 'tourists'], ja: ['観光客', '人'] }, place: 'kedai itu', en: 'in that shop', ja: 'その店に' },
  { c: { ms: 'kucing', ctr: 'ekor', en: ['cat', 'cats'], ja: ['猫', '匹'] }, place: 'luar', en: 'outside', ja: '外に' },
  { c: { ms: 'kereta', ctr: 'buah', en: ['car', 'cars'], ja: ['車', '台'] }, place: 'luar', en: 'outside', ja: '外に' },
  { c: { ms: 'kedai', ctr: 'buah', en: ['shop', 'shops'], ja: ['店', '軒'] }, place: 'jalan ini', en: 'on this street', ja: 'この通りに' },
  { c: { ms: 'bilik', ctr: 'buah', en: ['room', 'rooms'], ja: ['部屋', '室'] }, place: 'tingkat ini', en: 'on this floor', ja: 'この階に' },
];

/** Penjodoh Bilangan A and B: number + counter + thing, with the right counter in the gap. */
function counted(list: Array<{ c: Counted; frame: (np: string) => string; en: (n: string) => string; ja: (n: string) => string }>): SilapItem[] {
  const out: SilapItem[] = [];
  list.forEach(({ c, frame, en, ja }, k) => {
    const wrong = CTR_WRONG[c.ctr];
    // One with se- (seekor kucing), then numbers (dua ekor kucing), a different number for each noun so the pool stays varied.
    const one = frame(`${se(c.ctr)} ${c.ms}`);
    const [pre1, post1] = one.split(`${se(c.ctr)}`);
    out.push(
      gapItem(pre1, se(c.ctr), post1, wrong.slice(0, 2).map((w) => ({ w: se(w), note: `ctr_${c.ctr}` })), {
        en: en('one'),
        ja: ja('1'),
        slips: [
          { w: frame(`satu ${c.ctr} ${c.ms}`), note: 'satu_se' },
          { w: frame(`${se(wrong[0])} ${c.ms}`), note: `ctr_${c.ctr}` },
          { w: frame(`${c.ms} ${se(c.ctr)}`), note: 'ctr_after' },
        ],
        readWrong: [{ en: en(NUMS[k % NUMS.length][1]), ja: ja(NUMS[k % NUMS.length][2]) }],
      }),
    );
    for (const j of [0, 2]) {
      const [n, nen, nja] = NUMS[(k + j) % NUMS.length];
      const s = frame(`${n} ${c.ctr} ${c.ms}`);
      const at = s.indexOf(` ${c.ctr} ${c.ms}`) + 1;
      out.push(
        gapItem(s.slice(0, at), c.ctr, s.slice(at + c.ctr.length), wrong.slice(0, 2).map((w) => ({ w, note: `ctr_${c.ctr}` })), {
          en: en(nen),
          ja: ja(nja),
          slips: [
            { w: frame(`${n} ${wrong[0]} ${c.ms}`), note: `ctr_${c.ctr}` },
            { w: frame(`${c.ms} ${n} ${c.ctr}`), note: 'ctr_after' },
            { w: frame(`${n} ${wrong[1]} ${c.ms}`), note: `ctr_${c.ctr}` },
          ],
          readWrong: [{ en: en('one'), ja: ja('1') }],
        }),
      );
    }
  });
  return out;
}

function bilanganA(): SilapItem[] {
  return counted([
    ...HAVE.map((c) => ({ c, frame: (np: string) => `Saya ada ${np}.`, en: (n: string) => `I have ${nounEn(c, n)}.`, ja: (n: string) => haveJa(c, n) })),
    ...THERE.map((x) => ({
      c: x.c,
      frame: (np: string) => `Ada ${np} di ${x.place}.`,
      en: (n: string) => `There ${n === 'one' ? 'is' : 'are'} ${nounEn(x.c, n)} ${x.en}.`,
      ja: (n: string) => `${x.ja}${x.c.ja[0]}が${numJa(x.c, n)}${iru(x.c)}。`,
    })),
  ]);
}

const SMALL: Counted[] = [
  { ms: 'telur', ctr: 'biji', en: ['egg', 'eggs'], ja: ['卵', '個'] },
  { ms: 'epal', ctr: 'biji', en: ['apple', 'apples'], ja: ['りんご', '個'] },
  { ms: 'mangga', ctr: 'biji', en: ['mango', 'mangoes'], ja: ['マンゴー', '個'] },
  { ms: 'oren', ctr: 'biji', en: ['orange', 'oranges'], ja: ['オレンジ', '個'] },
  { ms: 'pen', ctr: 'batang', en: ['pen', 'pens'], ja: ['ペン', '本'] },
  { ms: 'pokok', ctr: 'batang', en: ['tree', 'trees'], ja: ['木', '本'] },
  { ms: 'baju', ctr: 'helai', en: ['shirt', 'shirts'], ja: ['シャツ', '枚'] },
  { ms: 'tisu', ctr: 'helai', en: ['tissue', 'tissues'], ja: ['ティッシュ', '枚'] },
  { ms: 'gambar', ctr: 'keping', en: ['photo', 'photos'], ja: ['写真', '枚'] },
  { ms: 'roti', ctr: 'keping', en: ['slice of bread', 'slices of bread'], ja: ['パン', '枚'] },
  { ms: 'tiket', ctr: 'keping', en: ['ticket', 'tickets'], ja: ['チケット', '枚'] },
  { ms: 'kasut', ctr: 'pasang', en: ['pair of shoes', 'pairs of shoes'], ja: ['靴', '足'] },
  { ms: 'bunga', ctr: 'kuntum', en: ['flower', 'flowers'], ja: ['花', '輪'] },
];
function bilanganB(): SilapItem[] {
  return counted(
    SMALL.map((c, k) =>
      k % 2
        ? { c, frame: (np: string) => `Saya ada ${np}.`, en: (n: string) => `I have ${nounEn(c, n)}.`, ja: (n: string) => haveJa(c, n) }
        : { c, frame: (np: string) => `Saya mahu ${np}.`, en: (n: string) => `I want ${nounEn(c, n)}.`, ja: (n: string) => `${c.ja[0]}を${numJa(c, n)}ください。` },
    ),
  );
}

/** A container (secawan, sebotol …) with the things it holds. */
const CONTAINERS: Array<{ c: string; en: string; ja: string; one: string; things: Array<[string, string, string]> }> = [
  { c: 'cawan', en: 'cup', ja: 'カップ', one: '1杯', things: [['kopi', 'coffee', 'コーヒー'], ['teh', 'tea', 'お茶']] },
  { c: 'botol', en: 'bottle', ja: 'ボトル', one: '1本', things: [['air', 'water', '水']] },
  { c: 'pinggan', en: 'plate', ja: '皿', one: '1皿', things: [['nasi', 'rice', 'ご飯'], ['mi goreng', 'fried noodles', '焼きそば']] },
  { c: 'mangkuk', en: 'bowl', ja: 'お椀', one: '1杯', things: [['sup', 'soup', 'スープ'], ['mi', 'noodles', '麺']] },
  { c: 'bungkus', en: 'packet', ja: '包み', one: '1包み', things: [['nasi lemak', 'nasi lemak', 'ナシレマ'], ['roti', 'bread', 'パン']] },
  { c: 'kotak', en: 'box', ja: '箱', one: '1箱', things: [['tisu', 'tissues', 'ティッシュ']] },
  { c: 'tin', en: 'tin', ja: '缶', one: '1缶', things: [['sup', 'soup', 'スープ']] },
];
/** Frames for Penjodoh Bilangan C: the Malay start, the English start, and the Japanese (the thing, then how much: コーヒーを1杯). */
const C_FRAMES: Array<{ ms: string; en: string; ja: (t: string, n: string) => string; drink?: boolean; eat?: boolean }> = [
  { ms: 'Saya mahu', en: 'I want', ja: (t, n) => `${t}を${n}ください。` },
  { ms: 'Kami mahu', en: 'We want', ja: (t, n) => `${t}を${n}お願いします。` },
  { ms: 'Dia minum', en: 'He or she drinks', ja: (t, n) => `彼/彼女は${t}を${n}飲みます。`, drink: true },
  { ms: 'Saya makan', en: 'I eat', ja: (t, n) => `私は${t}を${n}食べます。`, eat: true },
  { ms: 'Tolong bagi', en: 'Please give me', ja: (t, n) => `${t}を${n}ください。` },
];
const DRINKS = new Set(['kopi', 'teh', 'air']);
const EATS = new Set(['nasi', 'mi goreng', 'sup', 'mi', 'nasi lemak', 'roti']);
function bilanganC(): SilapItem[] {
  const out: SilapItem[] = [];
  for (const k of CONTAINERS)
    for (const [t, ten, tja] of k.things)
      for (const f of C_FRAMES) {
        if ((f.drink && !DRINKS.has(t)) || (f.eat && (!EATS.has(t) || k.c === 'tin'))) continue;
        if (f.ms === 'Tolong bagi' && k.c !== 'cawan' && k.c !== 'botol' && k.c !== 'bungkus') continue;
        out.push(
          gapItem(`${f.ms} `, se(k.c), ` ${t}.`, [{ w: `satu ${k.c}`, note: 'satu_se' }, { w: k.c, note: 'cup_itself' }], {
            en: `${f.en} a ${k.en} of ${ten}.`,
            ja: f.ja(tja, k.one),
            slips: [
              { w: `${f.ms} satu ${k.c} ${t}.`, note: 'satu_se' },
              { w: `${f.ms} ${k.c} ${t}.`, note: 'cup_itself' },
              { w: `${f.ms} ${t} ${se(k.c)}.`, note: 'ctr_after' },
            ],
            // The container itself (a coffee cup), which is what «cawan kopi» without a number means.
            readWrong: [{ en: `${f.en} a ${ten} ${k.en}.`, ja: f.ja(`${tja}の${k.ja}`, '') }],
          }),
        );
      }
  return out;
}

// ---------------------------------------------------------------- Di (word or prefix)

/** Spelling slips (di or ke joined to the next word, a doubled word without its hyphen): the slip spelling, lower-case, and the
 * right spelling it stands for. The slip spelling is no word of the ledger, so the guard checks the right spelling's words instead. */
export const SPELLING_SLIPS = new Map<string, string>();
/** The slip spelling of a right spelling: spaces and hyphens taken out (di rumah → dirumah, buku-buku → bukubuku). */
function joined(right: string): string {
  const w = right.replace(/[\s-]/g, '');
  SPELLING_SLIPS.set(w.toLowerCase(), right.toLowerCase());
  return w;
}

interface Place { ms: string; en: string; ja: string }
const P = (ms: string, en: string, ja: string): Place => ({ ms, en, ja });
const DI_A: Array<{ s: string; v: string; en: string; ja: (p: string) => string; places: Place[] }> = [
  { s: 'Saya', v: 'tinggal', en: 'I live', ja: (p) => `私は${p}に住んでいます。`, places: [P('rumah', 'at home', '家'), P('kampung', 'in a village', '村'), P('rumah ini', 'in this house', 'この家')] },
  { s: 'Dia', v: 'kerja', en: 'He or she works', ja: (p) => `彼/彼女は${p}で働いています。`, places: [P('pejabat', 'in an office', '事務所'), P('sekolah', 'at a school', '学校'), P('kafe', 'at a café', 'カフェ'), P('syarikat itu', 'at that company', 'その会社'), P('universiti', 'at a university', '大学')] },
  { s: 'Kami', v: 'belajar', en: 'We study', ja: (p) => `私たちは${p}で勉強しています。`, places: [P('sekolah', 'at school', '学校'), P('universiti', 'at university', '大学'), P('kelas ini', 'in this class', 'このクラス'), P('rumah', 'at home', '家'), P('kafe', 'at a café', 'カフェ')] },
  { s: 'Encik Rahman', v: 'ada', en: 'Mr Rahman is', ja: (p) => `ラーマンさんは${p}にいます。`, places: [P('pejabat', 'at the office', '事務所'), P('rumah', 'at home', '家'), P('kelas', 'in class', 'クラス'), P('sekolah', 'at school', '学校'), P('universiti', 'at the university', '大学')] },
  { s: 'Mereka', v: 'tinggal', en: 'They live', ja: (p) => `彼らは${p}に住んでいます。`, places: [P('kampung', 'in a village', '村'), P('rumah itu', 'in that house', 'その家'), P('rumah', 'at home', '家')] },
];
function diA(): SilapItem[] {
  return DI_A.flatMap((x) =>
    x.places.map((p, i) => {
      const other = x.places[(i + 1) % x.places.length];
      return gapItem(`${x.s} ${x.v} `, `di ${p.ms}`, '.', [{ w: joined(`di ${p.ms.split(' ')[0]}`) + p.ms.slice(p.ms.split(' ')[0].length), note: 'di_join' }, { w: p.ms, note: 'di_drop' }], {
        en: `${x.en} ${p.en}.`,
        ja: x.ja(p.ja),
        slips: [
          { w: `${x.s} ${x.v} ${joined(`di ${p.ms.split(' ')[0]}`)}${p.ms.slice(p.ms.split(' ')[0].length)}.`, note: 'di_join' },
          { w: `${x.s} ${x.v} ${p.ms}.`, note: 'di_drop' },
        ],
        readWrong: [{ en: `${x.en} ${other.en}.`, ja: x.ja(other.ja) }],
      });
    }),
  );
}

const POS: Array<[string, string, string]> = [['atas', 'on', 'の上'], ['bawah', 'under', 'の下'], ['dalam', 'in', 'の中'], ['sebelah', 'next to', 'の隣'], ['depan', 'in front of', 'の前'], ['belakang', 'behind', 'の後ろ']];
const DI_B: Array<{ s: string; en: string; ja: string; at: Array<[number, string, string, string]> }> = [
  { s: 'Telefon saya', en: 'My phone is', ja: '私の電話は', at: [[0, 'meja', 'the table', '机'], [2, 'laci', 'the drawer', '引き出し'], [1, 'meja', 'the table', '机'], [3, 'pintu', 'the door', 'ドア']] },
  { s: 'Buku saya', en: 'My book is', ja: '私の本は', at: [[0, 'meja', 'the table', '机'], [2, 'laci', 'the drawer', '引き出し'], [1, 'meja', 'the table', '机']] },
  { s: 'Fail itu', en: 'That file is', ja: 'そのファイルは', at: [[2, 'laci', 'the drawer', '引き出し'], [0, 'meja', 'the table', '机'], [1, 'meja', 'the table', '机']] },
  { s: 'Tandas', en: 'The toilet is', ja: 'トイレは', at: [[3, 'lif', 'the lift', 'エレベーター'], [5, 'kafe', 'the café', 'カフェ'], [3, 'bank', 'the bank', '銀行']] },
  { s: 'Kafe itu', en: 'That café is', ja: 'そのカフェは', at: [[4, 'bank', 'the bank', '銀行'], [3, 'kedai itu', 'that shop', 'その店'], [0, 'bank', 'the bank', '銀行']] },
  { s: 'Bank', en: 'The bank is', ja: '銀行は', at: [[4, 'stesen', 'the station', '駅'], [3, 'kafe', 'the café', 'カフェ'], [5, 'pejabat saya', 'my office', '私の事務所']] },
  { s: 'Payung saya', en: 'My umbrella is', ja: '私の傘は', at: [[5, 'pintu', 'the door', 'ドア'], [1, 'meja', 'the table', '机']] },
];
function diB(): SilapItem[] {
  return DI_B.flatMap((x) =>
    x.at.map(([pi, n, nen, nja]) => {
      const [pos, pen, pja] = POS[pi];
      const post = ` ${n}.`;
      // The read question's wrong meaning: another place word ("in" only for the drawer).
      let other = (pi + 1) % POS.length;
      if (POS[other][0] === 'dalam' && n !== 'laci') other = (other + 1) % POS.length;
      return gapItem(`${x.s} `, `di ${pos}`, post, [{ w: joined(`di ${pos}`), note: 'di_join' }, { w: `ke ${pos}`, note: 'ke_move' }], {
        en: `${x.en} ${pen} ${nen}.`,
        ja: `${x.ja}${nja}${pja}にあります。`,
        slips: [
          { w: `${x.s} ${joined(`di ${pos}`)}${post}`, note: 'di_join' },
          { w: `${x.s} ke ${pos}${post}`, note: 'ke_move' },
        ],
        readWrong: [{ en: `${x.en} ${POS[other][1]} ${nen}.`, ja: `${x.ja}${nja}${POS[other][2]}にあります。` }],
      });
    }),
  );
}

const GO: Array<[string, string, string]> = [['pergi', 'go', '行きます'], ['datang', 'come', '来ます'], ['balik', 'go back', '帰ります']];
const STAY: Array<[string, string, string]> = [['tunggu', 'wait', 'で待ちます'], ['makan', 'eat', 'で食べます'], ['kerja', 'work', 'で働きます']];
const DI_C_PLACES: Place[] = [P('pejabat', 'the office', '事務所'), P('sekolah', 'school', '学校'), P('bank', 'the bank', '銀行'), P('kafe', 'the café', 'カフェ'), P('stesen', 'the station', '駅'), P('rumah', 'home', '家')];
const DI_C_WHO: Array<[string, string, string]> = [['Saya', 'I', '私は'], ['Kami', 'We', '私たちは'], ['Mereka', 'They', '彼らは']];
/** Going (ke) or being and doing (di) at a place; home takes «balik ke rumah» only. */
function diC(): SilapItem[] {
  const out: SilapItem[] = [];
  DI_C_PLACES.forEach((p, i) => {
    const home = p.ms === 'rumah';
    GO.forEach(([g, gen, gja], j) => {
      if (home !== (g === 'balik')) return;
      const [s, sen, sja] = DI_C_WHO[(i + j) % 3];
      out.push(
        gapItem(`${s} ${g} `, `ke ${p.ms}`, '.', [{ w: `di ${p.ms}`, note: 'di_place' }, { w: joined(`ke ${p.ms}`), note: 'ke_join' }], {
          en: home ? `${sen} go back home.` : `${sen} ${gen} to ${p.en}.`,
          ja: `${sja}${p.ja}に${gja}。`,
          slips: [{ w: `${s} ${g} di ${p.ms}.`, note: 'di_place' }, { w: `${s} ${g} ${joined(`ke ${p.ms}`)}.`, note: 'ke_join' }],
        }),
      );
    });
    STAY.forEach(([v, ven, vja], j) => {
      if ((v === 'kerja' && (p.ms === 'stesen' || home)) || (v === 'makan' && (p.ms === 'bank' || p.ms === 'stesen'))) return;
      const [s, sen, sja] = DI_C_WHO[(i + j + 1) % 3];
      out.push(
        gapItem(`${s} ${v} `, `di ${p.ms}`, '.', [{ w: `ke ${p.ms}`, note: 'ke_move' }, { w: joined(`di ${p.ms}`), note: 'di_join' }], {
          en: `${sen} ${ven} at ${p.en}.`,
          ja: `${sja}${p.ja}${vja}。`,
          slips: [{ w: `${s} ${v} ke ${p.ms}.`, note: 'ke_move' }, { w: `${s} ${v} ${joined(`di ${p.ms}`)}.`, note: 'di_join' }],
        }),
      );
    });
  });
  return out;
}

/** The di- verb and its root, and the place (Di D: «Kek itu dimasak di rumah.»). */
const DI_D: Array<{ thing: string; en: string; ja: string; verb: string; root: string; ven: string; vja: string; place: Place }> = [
  { thing: 'Kek itu', en: 'That cake', ja: 'そのケーキは', verb: 'dimasak', root: 'masak', ven: 'was made', vja: '作られました', place: P('rumah', 'at home', '家で') },
  { thing: 'Kek itu', en: 'That cake', ja: 'そのケーキは', verb: 'dibeli', root: 'beli', ven: 'was bought', vja: '買われました', place: P('kedai itu', 'at that shop', 'その店で') },
  { thing: 'Buku itu', en: 'That book', ja: 'その本は', verb: 'dibeli', root: 'beli', ven: 'was bought', vja: '買われました', place: P('KL', 'in KL', 'KLで') },
  { thing: 'Buku itu', en: 'That book', ja: 'その本は', verb: 'dibaca', root: 'baca', ven: 'is read', vja: '読まれています', place: P('kelas', 'in class', 'クラスで') },
  { thing: 'Buku itu', en: 'That book', ja: 'その本は', verb: 'dijual', root: 'jual', ven: 'is sold', vja: '売られています', place: P('kedai itu', 'at that shop', 'その店で') },
  { thing: 'Surat itu', en: 'That letter', ja: 'その手紙は', verb: 'ditulis', root: 'tulis', ven: 'was written', vja: '書かれました', place: P('pejabat', 'at the office', '事務所で') },
  { thing: 'Surat itu', en: 'That letter', ja: 'その手紙は', verb: 'dibaca', root: 'baca', ven: 'was read', vja: '読まれました', place: P('rumah', 'at home', '家で') },
  { thing: 'Borang itu', en: 'That form', ja: 'その用紙は', verb: 'diisi', root: 'isi', ven: 'is filled in', vja: '記入されます', place: P('bank', 'at the bank', '銀行で') },
  { thing: 'Borang itu', en: 'That form', ja: 'その用紙は', verb: 'diisi', root: 'isi', ven: 'is filled in', vja: '記入されます', place: P('pejabat', 'at the office', '事務所で') },
  { thing: 'Roti itu', en: 'That bread', ja: 'そのパンは', verb: 'dijual', root: 'jual', ven: 'is sold', vja: '売られています', place: P('kafe', 'at the café', 'カフェで') },
  { thing: 'Roti itu', en: 'That bread', ja: 'そのパンは', verb: 'dimakan', root: 'makan', ven: 'was eaten', vja: '食べられました', place: P('sekolah', 'at school', '学校で') },
  { thing: 'Kopi itu', en: 'That coffee', ja: 'そのコーヒーは', verb: 'dibuat', root: 'buat', ven: 'was made', vja: '作られました', place: P('kafe', 'at the café', 'カフェで') },
  { thing: 'Kopi itu', en: 'That coffee', ja: 'そのコーヒーは', verb: 'diminum', root: 'minum', ven: 'was drunk', vja: '飲まれました', place: P('pejabat', 'at the office', '事務所で') },
  { thing: 'Teh itu', en: 'That tea', ja: 'そのお茶は', verb: 'dibuat', root: 'buat', ven: 'was made', vja: '作られました', place: P('rumah', 'at home', '家で') },
  { thing: 'Nasi lemak itu', en: 'That nasi lemak', ja: 'そのナシレマは', verb: 'dijual', root: 'jual', ven: 'is sold', vja: '売られています', place: P('kedai itu', 'at that shop', 'その店で') },
  { thing: 'Nasi lemak itu', en: 'That nasi lemak', ja: 'そのナシレマは', verb: 'dimasak', root: 'masak', ven: 'was cooked', vja: '作られました', place: P('rumah', 'at home', '家で') },
  { thing: 'Mi itu', en: 'Those noodles', ja: 'その麺は', verb: 'dimasak', root: 'masak', ven: 'were cooked', vja: '作られました', place: P('kafe', 'at the café', 'カフェで') },
  { thing: 'Baju itu', en: 'That shirt', ja: 'そのシャツは', verb: 'dibeli', root: 'beli', ven: 'was bought', vja: '買われました', place: P('KL', 'in KL', 'KLで') },
  { thing: 'Baju itu', en: 'That shirt', ja: 'そのシャツは', verb: 'dicuci', root: 'cuci', ven: 'was washed', vja: '洗われました', place: P('rumah', 'at home', '家で') },
  { thing: 'Tiket itu', en: 'That ticket', ja: 'そのチケットは', verb: 'dibeli', root: 'beli', ven: 'was bought', vja: '買われました', place: P('stesen', 'at the station', '駅で') },
  { thing: 'Gambar itu', en: 'That photo', ja: 'その写真は', verb: 'diambil', root: 'ambil', ven: 'was taken', vja: '撮られました', place: P('KL', 'in KL', 'KLで') },
  { thing: 'Emel itu', en: 'That email', ja: 'そのメールは', verb: 'ditulis', root: 'tulis', ven: 'was written', vja: '書かれました', place: P('rumah', 'at home', '家で') },
];
function diD(): SilapItem[] {
  return DI_D.map((x, i) => {
    const pw = x.place.ms.split(' ');
    const placeJoined = joined(`di ${pw[0]}`) + (pw.length > 1 ? ` ${pw.slice(1).join(' ')}` : '');
    const verbSpaced = `di ${x.root}`;
    const slips: SilapWrong[] = [
      { w: `${x.thing} ${verbSpaced} di ${x.place.ms}.`, note: 'di_verb_space' },
      { w: `${x.thing} ${x.verb} ${placeJoined}.`, note: 'di_join' },
      { w: `${x.thing} ${verbSpaced} ${placeJoined}.`, note: 'di_swap' },
    ];
    const rest = { en: `${x.en} ${x.ven} ${x.place.en}.`, ja: `${x.ja}${x.place.ja}${x.vja}。`, slips };
    // Every other sentence puts the gap on the verb (dimasak / di masak), the rest on the place (di rumah / dirumah).
    return i % 2 === 0
      ? gapItem(`${x.thing} `, x.verb, ` di ${x.place.ms}.`, [{ w: verbSpaced, note: 'di_verb_space' }, { w: x.root, note: 'di_root' }], rest)
      : gapItem(`${x.thing} ${x.verb} `, `di ${x.place.ms}`, '.', [{ w: placeJoined, note: 'di_join' }, { w: x.place.ms, note: 'di_drop' }], rest);
  });
}

// ---------------------------------------------------------------- Kata Ganda (doubled words)

/** Doubled nouns (more than one, no number), what is said about them, and their meanings. */
const GANDA: Array<[string, string, string]> = [
  ['buku', 'books', '本'], ['kawan', 'friends', '友達'], ['pelajar', 'students', '学生'], ['rumah', 'houses', '家'], ['kucing', 'cats', '猫'],
  ['gambar', 'photos', '写真'], ['bunga', 'flowers', '花'], ['guru', 'teachers', '先生'], ['kedai', 'shops', '店'], ['kereta', 'cars', '車'], ['soalan', 'questions', '質問'],
];
const GANDA_SAY: Array<{ ms: string; en: string; ja: string; fits: string[] }> = [
  { ms: 'itu baru', en: 'are new', ja: '新しいです', fits: ['buku', 'rumah', 'kedai', 'kereta', 'gambar'] },
  { ms: 'itu cantik', en: 'are beautiful', ja: 'きれいです', fits: ['rumah', 'kucing', 'gambar', 'bunga', 'kereta'] },
  { ms: 'saya baik', en: 'are kind', ja: '親切です', fits: ['kawan', 'guru'] },
  { ms: 'itu susah', en: 'are difficult', ja: '難しいです', fits: ['soalan', 'buku'] },
  { ms: 'itu sibuk', en: 'are busy', ja: '忙しいです', fits: ['pelajar', 'guru', 'kedai'] },
];
/** People get 〜たち in Japanese (先生たち); things get それらの. */
const HUMAN = new Set(['pelajar', 'guru', 'kawan']);
function gandaA(): SilapItem[] {
  const out: SilapItem[] = [];
  for (const [n, nen, nja] of GANDA)
    for (const say of GANDA_SAY) {
      if (!say.fits.includes(n)) continue;
      const xx = `${n}-${n}`;
      const own = say.ms.startsWith('saya');
      const enThe = own ? `My ${nen}` : `The ${nen}`;
      const sing = nen.replace(/ies$/, 'y').replace(/s$/, '');
      out.push(
        gapItem('', cap(xx), ` ${say.ms}.`, [{ w: cap(joined(xx)), note: 'ganda_hyphen' }, { w: cap(`${n}2`), note: 'ganda_two' }], {
          en: `${enThe} ${say.en}.`,
          ja: `${own ? `私の${nja}` : HUMAN.has(n) ? `${nja}たち` : `それらの${nja}`}は${say.ja}。`,
          slips: [{ w: `${cap(joined(xx))} ${say.ms}.`, note: 'ganda_hyphen' }, { w: `${cap(n)}2 ${say.ms}.`, note: 'ganda_two' }],
          readWrong: [{ en: `${own ? 'My' : 'The'} ${sing} ${say.en.replace(/^are/, 'is')}.`, ja: `${own ? '私の' : 'その'}${nja}は${say.ja}。` }],
        }),
      );
    }
  const WHERE: Array<[string, string, string, string]> = [
    ['Pelajar-pelajar ada di kelas.', 'The students are in class.', '学生たちはクラスにいます。', 'pelajar'],
    ['Kawan-kawan saya tinggal di KL.', 'My friends live in KL.', '私の友達はKLに住んでいます。', 'kawan'],
    ['Guru-guru ada di sekolah.', 'The teachers are at school.', '先生たちは学校にいます。', 'guru'],
    ['Kucing-kucing ada di luar.', 'The cats are outside.', '猫たちは外にいます。', 'kucing'],
    ['Kereta-kereta ada di luar.', 'The cars are outside.', '車は何台も外にあります。', 'kereta'],
  ];
  for (const [ms, en, ja, n] of WHERE) {
    const xx = cap(`${n}-${n}`);
    const post = ms.slice(xx.length);
    out.push(
      gapItem('', xx, post, [{ w: cap(joined(xx)), note: 'ganda_hyphen' }, { w: cap(`${n}2`), note: 'ganda_two' }], {
        en,
        ja,
        slips: [{ w: `${cap(joined(xx))}${post}`, note: 'ganda_hyphen' }, { w: `${cap(n)}2${post}`, note: 'ganda_two' }],
      }),
    );
  }
  return out;
}

function gandaB(): SilapItem[] {
  const out: SilapItem[] = [];
  const list: Array<{ c: Counted; frame: (np: string) => string; en: (n: string) => string; ja: (n: string) => string }> = [
    ...HAVE.map((c) => ({ c, frame: (np: string) => `Saya ada ${np}.`, en: (n: string) => `I have ${nounEn(c, n)}.`, ja: (n: string) => haveJa(c, n) })),
    ...THERE.map((x) => ({ c: x.c, frame: (np: string) => `Ada ${np} di ${x.place}.`, en: (n: string) => `There are ${nounEn(x.c, n)} ${x.en}.`, ja: (n: string) => `${x.ja}${x.c.ja[0]}が${numJa(x.c, n)}${iru(x.c)}。` })),
  ];
  list.forEach(({ c, frame, en, ja }, k) => {
    for (const j of [0, 3]) {
      const [n, nen, nja] = NUMS[(k + j) % NUMS.length];
      const s = frame(`${n} ${c.ctr} ${c.ms}`);
      const at = s.lastIndexOf(c.ms);
      const xx = `${c.ms}-${c.ms}`;
      out.push(
        gapItem(s.slice(0, at), c.ms, s.slice(at + c.ms.length), [{ w: xx, note: 'ganda_number' }], {
          en: en(nen),
          ja: ja(nja),
          slips: [{ w: frame(`${n} ${c.ctr} ${xx}`), note: 'ganda_number' }, { w: frame(`${n} ${xx}`), note: 'ganda_number' }],
          alts: c.ctr === 'buah' ? [frame(`${n} ${c.ms}`)] : undefined,
        }),
      );
    }
  });
  return out;
}

function gandaC(): SilapItem[] {
  const out: SilapItem[] = [];
  const BANYAK: Array<[string, string, string, string, string, string]> = [
    ['kereta', 'cars', '車', 'luar', 'outside', '外に'], ['kedai', 'shops', '店', 'jalan ini', 'on this street', 'この通りに'], ['pelajar', 'students', '学生', 'kelas ini', 'in this class', 'このクラスに'],
    ['pelancong', 'tourists', '観光客', 'KL', 'in KL', 'KLに'], ['kucing', 'cats', '猫', 'kampung itu', 'in that village', 'その村に'], ['rumah', 'houses', '家', 'kampung itu', 'in that village', 'その村に'],
    ['buku', 'books', '本', 'bilik saya', 'in my room', '私の部屋に'], ['pokok', 'trees', '木', 'luar', 'outside', '外に'],
  ];
  for (const [n, nen, nja, place, pen, pja] of BANYAK)
    out.push(
      gapItem('Ada banyak ', n, ` di ${place}.`, [{ w: `${n}-${n}`, note: 'ganda_banyak' }], {
        en: `There are a lot of ${nen} ${pen}.`,
        ja: `${pja}${nja}がたくさんあります。`.replace(/(学生|観光客|猫)がたくさんあります/, '$1がたくさんいます'),
        slips: [{ w: `Ada banyak ${n}-${n} di ${place}.`, note: 'ganda_banyak' }, { w: `Ada banyak-banyak ${n} di ${place}.`, note: 'banyak_banyak' }],
      }),
    );
  const SEMUA: Array<[string, string, string, string, string, string]> = [
    ['pelajar', 'students', '学生', 'kelas ini', 'in this class', 'このクラスの'], ['guru', 'teachers', '先生', 'sekolah itu', 'at that school', 'その学校の'], ['pekerja', 'workers', '社員', 'pejabat kami', 'in our office', '私たちの事務所の'],
    ['kawan', 'friends', '友達', '', '', ''], ['kedai', 'shops', '店', 'jalan ini', 'on this street', 'この通りの'], ['bilik', 'rooms', '部屋', 'tingkat ini', 'on this floor', 'この階の'],
  ];
  const SAY: Record<string, [string, string, string]> = { pelajar: ['sibuk', 'are busy', '忙しいです'], guru: ['baik', 'are kind', '親切です'], pekerja: ['sibuk', 'are busy', '忙しいです'], kawan: ['baik', 'are kind', '親切です'], kedai: ['baru', 'are new', '新しいです'], bilik: ['besar', 'are big', '大きいです'] };
  for (const [n, nen, nja, place, pen, pja] of SEMUA) {
    const [adj, aen, aja] = SAY[n];
    const tail = n === 'kawan' ? ` saya ${adj}.` : ` di ${place} ${adj}.`;
    const en = n === 'kawan' ? `All my friends ${aen}.` : `All the ${nen} ${pen} ${aen}.`;
    const ja = n === 'kawan' ? `私の友達はみんな${aja}。` : `${pja}${nja}はみんな${aja}。`;
    out.push(
      gapItem('Semua ', n, tail, [{ w: `${n}-${n}`, note: 'ganda_semua' }], {
        en,
        ja,
        slips: [{ w: `Semua ${n}-${n}${tail}`, note: 'ganda_semua' }, { w: `Semua daripada ${n}${tail}`, note: 'semua_daripada' }],
      }),
    );
  }
  const THOSE: Array<[string, string, string, string, string, string]> = [
    ['buku', 'books', '本', 'cantik', 'beautiful', 'きれい'], ['buku', 'books', '本', 'baru', 'new', '新しい'], ['buku', 'books', '本', 'susah', 'difficult', '難しい'],
    ['gambar', 'photos', '写真', 'cantik', 'beautiful', 'きれい'], ['gambar', 'photos', '写真', 'baru', 'new', '新しい'], ['soalan', 'questions', '質問', 'susah', 'difficult', '難しい'],
    ['bunga', 'flowers', '花', 'cantik', 'beautiful', 'きれい'],
  ];
  for (const [n, nen, nja, adj, aen, aja] of THOSE)
    out.push(
      gapItem('Semua ', n, ` itu ${adj}.`, [{ w: `${n}-${n}`, note: 'ganda_semua' }], {
        en: `All those ${nen} are ${aen}.`,
        ja: `その${nja}はみんな${aja}です。`,
        slips: [{ w: `Semua ${n}-${n} itu ${adj}.`, note: 'ganda_semua' }, { w: `Semua daripada ${n} itu ${adj}.`, note: 'semua_daripada' }],
      }),
    );
  return out;
}

// ---------------------------------------------------------------- Salam & Sapaan (chapter 1)

/** People greeted in chapters 1 to 3: the title and name said, and how English and Japanese say them. */
const GREETED: Array<[string, string, string]> = [['Encik Rahman', 'Mr Rahman', 'ラーマンさん'], ['Puan Lim', 'Mrs Lim', 'リムさん'], ['Cik Siti', 'Miss Siti', 'シティさん'], ['Encik Kumar', 'Mr Kumar', 'クマールさん'], ['Puan Devi', 'Mrs Devi', 'デヴィさん'], ['Cik Farah', 'Miss Farah', 'ファラさん'], ['Encik Ali', 'Mr Ali', 'アリさん'], ['Cik Aini', 'Miss Aini', 'アイニさん']];
/** Times of day: the greeting word, the clock times it fits (shown as the situation), and the greeting in English and Japanese. */
const TIMES: Array<{ w: string; at: Array<[string, string]>; en: string; ja: string; wrong: SilapWrong[] }> = [
  { w: 'pagi', at: [['8 in the morning', '朝8時'], ['10 in the morning', '午前10時']], en: 'Good morning', ja: 'おはようございます', wrong: [{ w: 'petang', note: 'petang_time' }, { w: 'malam', note: 'malam_time' }] },
  { w: 'tengah hari', at: [['12.30, around lunch', '12時半ごろ（昼）'], ['1 in the afternoon', '午後1時']], en: 'Good afternoon (around midday)', ja: 'こんにちは（昼）', wrong: [{ w: 'pagi', note: 'pagi_time' }, { w: 'malam', note: 'malam_time' }] },
  { w: 'petang', at: [['4 in the afternoon', '午後4時'], ['6 in the evening', '夕方6時']], en: 'Good afternoon (later in the day)', ja: 'こんにちは（夕方）', wrong: [{ w: 'pagi', note: 'pagi_time' }, { w: 'malam', note: 'malam_time' }] },
  { w: 'malam', at: [['8 at night', '夜8時'], ['10 at night', '夜10時']], en: 'Good evening', ja: 'こんばんは', wrong: [{ w: 'petang', note: 'petang_time' }, { w: 'pagi', note: 'pagi_time' }] },
];
function salamA(): SilapItem[] {
  const out: SilapItem[] = [];
  for (const t of TIMES)
    for (const [i, [at, atJa]] of t.at.entries())
      for (const [who, whoEn, whoJa] of GREETED.filter((_, k) => k % 2 === i)) {
        const post = `, ${who}.`;
        out.push(
          gapItem('Selamat ', t.w, post, t.wrong, {
            en: `${t.en}, ${whoEn}.`,
            ja: `${whoJa}、${t.ja}。`,
            ctx: { en: `At ${at}`, ja: `${atJa}に` },
            slips: t.wrong.map((x) => ({ w: `Selamat ${x.w}${post}`, note: x.note })),
            readWrong: TIMES.filter((o) => o.en !== t.en).map((o) => ({ en: `${o.en}, ${whoEn}.`, ja: `${whoJa}、${o.ja}。` })),
          }),
        );
      }
  return out;
}

/** Who is leaving, who is arriving: the greeting that fits. */
const PARTINGS: Array<{ w: string; ctx: (en: string, ja: string) => Meaning; en: string; ja: string; wrong: SilapWrong[] }> = [
  { w: 'jalan', ctx: (en, ja) => ({ en: `${en} is leaving; you stay`, ja: `${ja}が帰り、あなたは残る` }), en: 'Goodbye (to the one leaving)', ja: 'さようなら（帰る人に）', wrong: [{ w: 'tinggal', note: 'tinggal_stayer' }, { w: 'datang', note: 'datang_arrive' }] },
  { w: 'tinggal', ctx: (en, ja) => ({ en: `You are leaving; ${en} stays`, ja: `あなたが帰り、${ja}は残る` }), en: 'Goodbye (to the one staying)', ja: 'さようなら（残る人に）', wrong: [{ w: 'jalan', note: 'jalan_leaver' }, { w: 'datang', note: 'datang_arrive' }] },
  { w: 'datang', ctx: (en, ja) => ({ en: `${en} arrives at your office`, ja: `${ja}が事務所に来た` }), en: 'Welcome', ja: 'ようこそ', wrong: [{ w: 'jalan', note: 'jalan_leaver' }, { w: 'tinggal', note: 'tinggal_stayer' }] },
];
function salamB(): SilapItem[] {
  return PARTINGS.flatMap((p) =>
    GREETED.map(([who, whoEn, whoJa]) => {
      const post = `, ${who}.`;
      return gapItem('Selamat ', p.w, post, p.wrong, {
        en: `${p.en}, ${whoEn}.`,
        ja: `${whoJa}、${p.ja}。`,
        ctx: p.ctx(whoEn, whoJa),
        slips: p.wrong.map((x) => ({ w: `Selamat ${x.w}${post}`, note: x.note })),
        readWrong: PARTINGS.filter((o) => o !== p).map((o) => ({ en: `${o.en}, ${whoEn}.`, ja: `${whoJa}、${o.ja}。` })),
      });
    }),
  );
}

/** Set replies: what someone says, the reply that fits, and the replies people mix up. */
function salamC(): SilapItem[] {
  const out: SilapItem[] = [];
  for (const [who, whoEn, whoJa] of GREETED) {
    out.push(
      gapItem('', 'Khabar baik', `, ${who}.`, [{ w: 'Sama-sama', note: 'samasama_thanks' }, { w: 'Selamat datang', note: 'datang_arrive' }], {
        ask: 'Apa khabar?',
        en: `I'm fine, ${whoEn}.`,
        ja: `元気です、${whoJa}。`,
        ctx: { en: `${whoEn} asks how you are`, ja: `${whoJa}に様子をきかれて` },
        slips: [{ w: `Sama-sama, ${who}.`, note: 'samasama_thanks' }, { w: `Terima kasih, ${who}.`, note: 'thanks_khabar' }],
      }),
      gapItem('', 'Sama-sama', `, ${who}.`, [{ w: 'Khabar baik', note: 'khabar_reply' }, { w: 'Maaf', note: 'maaf_sorry' }], {
        ask: 'Terima kasih!',
        en: `You're welcome, ${whoEn}.`,
        ja: `どういたしまして、${whoJa}。`,
        ctx: { en: `${whoEn} thanks you`, ja: `${whoJa}にお礼を言われて` },
        slips: [{ w: `Khabar baik, ${who}.`, note: 'khabar_reply' }, { w: `Maaf, ${who}.`, note: 'maaf_sorry' }],
      }),
      gapItem('', 'Jumpa lagi', `, ${who}!`, [{ w: 'Selamat datang', note: 'datang_arrive' }, { w: 'Sama-sama', note: 'samasama_thanks' }], {
        ask: 'Jumpa lagi!',
        en: `See you, ${whoEn}!`,
        ja: `またね、${whoJa}！`,
        ctx: { en: `${whoEn} says goodbye for today`, ja: `${whoJa}が「また」と帰るところ` },
        slips: [{ w: `Selamat datang, ${who}!`, note: 'datang_arrive' }, { w: `Sama-sama, ${who}!`, note: 'samasama_thanks' }],
      }),
    );
  }
  return out;
}

// ---------------------------------------------------------------- Boleh, Perlu, Patut (chapter 13)

const ASK_PERMISSION: Meaning = { en: 'Asking permission', ja: '許可をたずねる' };
const SAY_NEED: Meaning = { en: 'Saying what you need', ja: '必要なことを言う' };
const DOCTOR_ADVICE: Meaning = { en: "The doctor's advice", ja: '医者の助言' };
const A_RULE: Meaning = { en: 'A rule everyone must follow', ja: '必ず守る決まり' };
function modalA(): SilapItem[] {
  const out: SilapItem[] = [];
  const MAY: Array<[string, string, string]> = [['minum kopi', 'drink coffee', 'コーヒーを飲んでも'], ['makan nasi', 'eat rice', 'ご飯を食べても'], ['balik sekarang', 'go home now', '今帰っても'], ['duduk di sini', 'sit here', 'ここに座っても'], ['pergi ke farmasi', 'go to the pharmacy', '薬局に行っても'], ['tutup pintu', 'close the door', 'ドアを閉めても']];
  for (const [v, ven, vja] of MAY)
    out.push(
      gapItem('', 'Boleh', ` saya ${v}?`, [{ w: 'Perlu', note: 'perlu_need' }, { w: 'Patut', note: 'patut_advice' }], {
        en: `May I ${ven}?`,
        ja: `${vja}いいですか。`,
        ctx: ASK_PERMISSION,
        slips: [{ w: `Perlu saya ${v}?`, note: 'perlu_need' }, { w: `Patut saya ${v}?`, note: 'patut_advice' }],
      }),
    );
  const NEED: Array<[string, string, string]> = [['jumpa doktor', 'see a doctor', '医者に診てもらう'], ['ubat untuk demam', 'medicine for a fever', '熱の薬が'], ['cuti sakit', 'sick leave', '病欠が'], ['pergi ke farmasi', 'go to the pharmacy', '薬局に行く'], ['berehat', 'rest', '休む'], ['minum banyak air', 'drink a lot of water', '水をたくさん飲む']];
  for (const [v, ven, vja] of NEED)
    out.push(
      gapItem('Saya ', 'perlu', ` ${v}.`, [{ w: 'patut', note: 'patut_advice' }, { w: 'boleh', note: 'boleh_can' }], {
        en: `I need ${v === 'ubat untuk demam' || v === 'cuti sakit' ? '' : 'to '}${ven}.`,
        ja: vja.endsWith('が') ? `${vja}必要です。` : `${vja}必要があります。`,
        ctx: SAY_NEED,
        slips: [{ w: `Saya patut ${v}.`, note: 'patut_advice' }, { w: `Saya boleh ${v}.`, note: 'boleh_can' }],
      }),
    );
  const ADVICE: Array<[string, string, string, string, string]> = [
    ['Encik', 'You (Mr …)', 'berehat di rumah', 'should rest at home', '家で休んだほうがいいです'],
    ['Puan', 'You (Mrs …)', 'minum banyak air', 'should drink a lot of water', '水をたくさん飲んだほうがいいです'],
    ['Awak', 'You', 'tidur awal', 'should go to bed early', '早く寝たほうがいいです'],
    ['Encik', 'You (Mr …)', 'minum air kosong', 'should drink plain water', '水を飲んだほうがいいです'],
    ['Puan', 'You (Mrs …)', 'jumpa doktor', 'should see a doctor', '医者に診てもらったほうがいいです'],
  ];
  for (const [s, sen, v, ven, vja] of ADVICE)
    out.push(
      gapItem(`${s} `, 'patut', ` ${v}.`, [{ w: 'mesti', note: 'mesti_rule' }, { w: 'boleh', note: 'boleh_permit' }], {
        en: `${sen} ${ven}.`,
        ja: `${vja}。`,
        ctx: DOCTOR_ADVICE,
        slips: [{ w: `${s} mesti ${v}.`, note: 'mesti_rule' }, { w: `${s} boleh ${v}.`, note: 'boleh_permit' }],
      }),
    );
  const RULES: Array<[string, string, string, string, string]> = [
    ['Pelajar', 'Students', 'datang pukul sembilan', 'must come at nine', '9時に来なければなりません'],
    ['Encik', 'You (Mr …)', 'makan ubat ini tiga kali sehari', 'must take this medicine three times a day', 'この薬を1日3回飲まなければなりません'],
    ['Semua pelajar', 'All students', 'datang', 'must come', '全員来なければなりません'],
    ['Pekerja', 'Workers', 'mendaftar di kaunter', 'must register at the counter', 'カウンターで登録しなければなりません'],
  ];
  for (const [s, sen, v, ven, vja] of RULES)
    out.push(
      gapItem(`${s} `, 'mesti', ` ${v}.`, [{ w: 'boleh', note: 'boleh_permit' }, { w: 'patut', note: 'patut_soft' }], {
        en: `${sen} ${ven}.`,
        ja: `${vja}。`,
        ctx: A_RULE,
        slips: [{ w: `${s} boleh ${v}.`, note: 'boleh_permit' }, { w: `${s} patut ${v}.`, note: 'patut_soft' }],
        alts: [`${s} perlu ${v}.`],
      }),
    );
  return out;
}

const NO_NEED: Meaning = { en: "It isn't necessary", ja: 'しなくてもいい' };
const NOT_ALLOWED: Meaning = { en: "The doctor says it's not allowed", ja: '医者が禁止している' };
const TELLING_NOT: Meaning = { en: 'Telling someone not to', ja: '「〜しないで」と伝える' };
function modalB(): SilapItem[] {
  const out: SilapItem[] = [];
  const WHO: Array<[string, string]> = [['Encik', 'You (Mr …)'], ['Puan', 'You (Mrs …)'], ['Awak', 'You']];
  const NOT_NEEDED: Array<[string, string, string]> = [
    ['datang lagi', "don't need to come again", 'もう来なくてもいいです'],
    ['makan ubat ini lagi', "don't need to take this medicine any more", 'もうこの薬を飲まなくてもいいです'],
    ['bayar', "don't need to pay", '払わなくてもいいです'],
    ['datang esok', "don't need to come tomorrow", '明日は来なくてもいいです'],
  ];
  for (const [s, sen] of WHO)
    for (const [v, ven, vja] of NOT_NEEDED)
      out.push(
        gapItem(`${s} `, 'tidak perlu', ` ${v}.`, [{ w: 'jangan', note: 'jangan_order' }, { w: 'tidak boleh', note: 'tidakboleh_forbid' }], {
          en: `${sen} ${ven}.`,
          ja: `${vja}。`,
          ctx: NO_NEED,
          slips: [{ w: `${s} jangan ${v}.`, note: 'jangan_order' }, { w: `${s} tidak boleh ${v}.`, note: 'tidakboleh_forbid' }],
        }),
      );
  const FORBIDDEN: Array<[string, string, string]> = [
    ['minum kopi', "can't drink coffee", 'コーヒーを飲んではいけません'],
    ['makan pedas', "can't eat spicy food", '辛いものを食べてはいけません'],
  ];
  for (const [s, sen] of WHO)
    for (const [v, ven, vja] of FORBIDDEN)
      out.push(
        gapItem(`${s} `, 'tidak boleh', ` ${v}.`, [{ w: 'tidak perlu', note: 'tidakperlu_need' }, { w: 'bukan', note: 'bukan_verb' }], {
          en: `${sen} ${ven}.`,
          ja: `${vja}。`,
          ctx: NOT_ALLOWED,
          slips: [{ w: `${s} tidak perlu ${v}.`, note: 'tidakperlu_need' }, { w: `${s} bukan ${v}.`, note: 'bukan_verb' }],
        }),
      );
  const DONT: Array<[string, string, string]> = [['makan ubat ini', "Don't take this medicine.", 'この薬を飲まないでください。'], ['minum kopi malam ini', "Don't drink coffee tonight.", '今夜はコーヒーを飲まないでください。'], ['tidur lambat', "Don't go to bed late.", '遅く寝ないでください。'], ['lupa ubat awak', "Don't forget your medicine.", '薬を忘れないでください。']];
  for (const [v, en, ja] of DONT)
    out.push(
      gapItem('', 'Jangan', ` ${v}.`, [{ w: 'Tidak', note: 'tidak_order' }, { w: 'Bukan', note: 'bukan_verb' }], {
        en,
        ja,
        ctx: TELLING_NOT,
        slips: [{ w: `Tidak ${v}.`, note: 'tidak_order' }, { w: `${cap(v)} jangan.`, note: 'neg_end' }],
      }),
    );
  return out;
}

// ---------------------------------------------------------------- Cakap & Tulis (chapter 17)

const IN_WRITING: Meaning = { en: 'An email to your manager', ja: '上司へのメール' };
function cakapA(): SilapItem[] {
  const out: SilapItem[] = [];
  // [standard sentence parts: pre, standard word, post], the spoken form, another wrong word and its note, meaning
  const LINES: Array<{ pre: string; w: string; spoken: string; post: string; other?: SilapWrong; en: string; ja: string }> = [];
  const WE: Array<[string, string, string]> = [['Saya', 'I', '私は'], ['Kami', 'We', '私たちは']];
  for (const [s, sen, sja] of WE) {
    const am = sen === 'I' ? "I'm" : "We're";
    for (const [p, pen, pja] of [['boleh datang esok', `${sen} can't come tomorrow.`, '明日は来られません'], ['lapang hari Sabtu', `${am} not free on Saturday.`, '土曜日は空いていません'], ['sihat hari ini', `${am} not well today.`, '今日は体調がよくありません']])
      LINES.push({ pre: `${s} `, w: 'tidak', spoken: 'tak', post: ` ${p}.`, other: { w: 'bukan', note: 'bukan_verb' }, en: pen, ja: `${sja}${pja}。` });
    for (const [pl, plen, plja] of [['pejabat', 'the office', '事務所'], ['stesen', 'the station', '駅'], ['bank', 'the bank', '銀行']])
      LINES.push({ pre: `${s} tunggu `, w: 'di', spoken: 'kat', post: ` ${pl}.`, other: { w: 'ke', note: 'ke_move' }, en: `${sen} will wait at ${plen}.`, ja: `${sja}${plja}で待っています。` });
    LINES.push({ pre: `${s} `, w: 'sudah', spoken: 'dah', post: ' hantar fail itu.', other: { w: 'belum', note: 'belum_yet' }, en: `${sen} have already sent that file.`, ja: `${sja}そのファイルをもう送りました。` });
  }
  for (const [x, xen, xja] of [['Fail', 'file', 'ファイル'], ['Kopi', 'coffee', 'コーヒー'], ['Surat', 'letter', '手紙']])
    for (const [y, yen, yja] of [['Encik Rahman', 'Mr Rahman', 'ラーマンさん'], ['Puan Lim', 'Mrs Lim', 'リムさん']])
      LINES.push({ pre: `${x} `, w: 'ini', spoken: 'ni', post: ` untuk ${y}.`, other: { w: 'itu', note: 'itu_that' }, en: `This ${xen} is for ${yen}.`, ja: `この${xja}は${yja}宛てです。` });
  for (const [x, post, en, ja] of [['Mesyuarat', ' pukul tiga.', 'That meeting is at three.', 'その会議は3時です。'], ['Mesyuarat', ' pukul sepuluh.', 'That meeting is at ten.', 'その会議は10時です。'], ['Kedai', ' tutup hari ini.', 'That shop is closed today.', 'その店は今日閉まっています。'], ['Kafe', ' tutup hari ini.', 'That café is closed today.', 'そのカフェは今日閉まっています。']])
    LINES.push({ pre: `${x} `, w: 'itu', spoken: 'tu', post, other: { w: 'ini', note: 'ini_this' }, en, ja });
  for (const [d, den, dja] of [['esok', 'tomorrow', '明日'], ['hari Jumaat', 'on Friday', '金曜日に']])
    LINES.push({ pre: 'Saya ', w: 'mahu', spoken: 'nak', post: ` cuti ${d}.`, en: `I would like to take leave ${den}.`, ja: `${dja}休みを取りたいです。` });
  for (const l of LINES) {
    const wrong: SilapWrong[] = [{ w: l.spoken, note: 'spoken_written' }, ...(l.other ? [l.other] : [])];
    out.push(
      gapItem(l.pre, l.w, l.post, wrong, {
        en: l.en,
        ja: l.ja,
        ctx: IN_WRITING,
        slips: [{ w: join(l.pre, l.spoken, l.post), note: 'spoken_written' }, l.other ? { w: join(l.pre, l.other.w, l.post), note: l.other.note } : { w: join(l.pre.replace('Saya ', 'Aku '), l.spoken, l.post), note: 'aku_up' }],
      }),
    );
  }
  return out;
}

function cakapB(): SilapItem[] {
  const out: SilapItem[] = [];
  const INVITES: Array<[string, string, string]> = [
    ['Sudikah Encik datang makan malam di rumah saya?', 'Mr Rahman invites you to dinner', 'ラーマンさんから夕食に誘われて'],
    ['Sudikah Puan minum kopi dengan kami?', 'Mrs Lim invites you for coffee', 'リムさんからコーヒーに誘われて'],
    ['Jom makan tengah hari!', 'A colleague asks you to lunch', '同僚からランチに誘われて'],
  ];
  const REASONS: Array<[string, string, string]> = [
    ['saya tidak lapang', "I'm not free", '都合が悪くて'],
    ['saya sibuk hari Sabtu', "I'm busy on Saturday", '土曜日は忙しくて'],
    ['saya ada mesyuarat', 'I have a meeting', '会議があって'],
    ['saya ada kelas', 'I have a class', '授業があって'],
    ['saya kurang sihat', "I'm not feeling well", '体調がよくなくて'],
    ['saya perlu balik awal', 'I need to go home early', '早く帰らなければならなくて'],
    ['saya ada temu janji', 'I have an appointment', '予約があって'],
  ];
  for (const [ask, ctxEn, ctxJa] of INVITES)
    for (const [r, ren, rja] of REASONS) {
      const post = ` ${r}. Lain kali, ya?`;
      out.push(
        gapItem('', 'Sayangnya', post, [{ w: 'Setuju', note: 'setuju_yes' }, { w: 'Tidak', note: 'tidak_blunt' }], {
          ask,
          en: `What a pity, ${ren}. Another time?`,
          ja: `残念ですが、${rja}。また今度に。`,
          ctx: { en: `${ctxEn}; you can't go`, ja: `${ctxJa}、行けない` },
          slips: [{ w: `Tidak${post}`, note: 'tidak_blunt' }, { w: `Saya tak nak.`, note: 'taknak_blunt' }],
          alts: [`Malangnya${post}`],
        }),
      );
    }
  return out;
}

// ---------------------------------------------------------------- the steps

const READ: SilapDir[] = ['read', 'gap', 'build', 'gap', 'fix'];
const SAY: SilapDir[] = ['gap', 'build', 'fix', 'gap', 'fix'];
export const SILAP_STEPS: SilapStep[] = [
  { pack: 'salam', id: 'a', ms: 'Selamat pagi', chapter: 1, round: SAY, pattern: 'Selamat + pagi · tengah hari · petang · malam', example: 'Selamat pagi, Encik Rahman.', notes: 2, decoys: ['petang'], items: salamA },
  { pack: 'salam', id: 'b', ms: 'Selamat jalan / tinggal', chapter: 1, round: READ, pattern: 'Selamat jalan (to the one leaving) · Selamat tinggal (to the one staying) · Selamat datang', example: 'Selamat jalan, Encik Rahman.', notes: 2, decoys: ['datang'], items: salamB },
  { pack: 'salam', id: 'c', ms: 'Khabar baik. / Sama-sama.', chapter: 1, round: SAY, pattern: 'Apa khabar? → Khabar baik. · Terima kasih! → Sama-sama.', example: 'Khabar baik, Encik Rahman.', notes: 2, decoys: ['maaf'], items: salamC },
  { pack: 'ganti', id: 'a', ms: 'saya / aku', chapter: 2, round: SAY, pattern: 'saya (everyone) · aku (close friends, family)', example: 'Saya orang Jepun. Encik pula?', notes: 3, decoys: ['aku'], items: gantiA },
  { pack: 'ganti', id: 'b', ms: 'Encik, Puan, Cik, awak, anda', chapter: 2, round: SAY, pattern: 'Encik · Puan · Cik · Pak cik · Mak cik · Cikgu · awak · kau · anda', example: 'Saya sibuk. Puan pula?', notes: 3, decoys: ['anda', 'kau'], items: gantiB },
  { pack: 'ganti', id: 'c', ms: 'kami / kita', chapter: 2, round: READ, pattern: 'kami = we (not you) · kita = we (you too)', example: 'Kita belajar bahasa Melayu.', notes: 2, decoys: ['kami', 'kita'], items: gantiC },
  { pack: 'ganti', id: 'd', ms: 'dia / beliau / mereka', chapter: 2, round: READ, pattern: 'dia = he, she · beliau = he, she (respectful) · mereka = they', example: 'Beliau tinggal di KL.', notes: 2, decoys: ['dia', 'mereka'], items: gantiD },
  { pack: 'susunan', id: 'a', ms: 'nama saya', chapter: 2, round: READ, pattern: '[benda] + [pemilik]', example: 'Ini rumah saya.', notes: 2, decoys: ['dari'], items: susunanA },
  { pack: 'susunan', id: 'b', ms: 'guru ini', chapter: 2, round: READ, pattern: '[benda] + ini / itu', example: 'Guru ini orang Jepun.', notes: 2, decoys: ['ini', 'itu'], items: susunanB },
  { pack: 'susunan', id: 'c', ms: 'rumah besar saya', chapter: 5, round: READ, pattern: '[benda] + [sifat] + [pemilik] / ini / itu', example: 'Ini rumah besar saya.', notes: 2, decoys: ['yang', 'ini'], link: '#/sifat/ms/susunan', items: susunanC },
  { pack: 'tidak', id: 'a', ms: 'tidak / bukan', chapter: 3, round: READ, pattern: 'tidak + [kerja, sifat] · bukan + [benda, orang]', example: 'Saya bukan guru.', notes: 2, decoys: ['tidak', 'bukan'], items: tidakA },
  { pack: 'tidak', id: 'b', ms: 'Bukan. / Tidak.', chapter: 3, round: READ, pattern: 'Awak guru? → Bukan, … · Awak sibuk? → Tidak, …', example: 'Bukan, saya pelajar.', notes: 2, decoys: ['tidak', 'bukan'], items: tidakB },
  { pack: 'tidak', id: 'c', ms: 'bukan …, tetapi …', chapter: 5, round: READ, pattern: 'bukan [benda], tetapi [benda] · tidak [sifat], tetapi …', example: 'Ini bukan teh, tetapi kopi.', notes: 2, decoys: ['tidak', 'bukan'], link: '#/sifat/ms/tidak', items: tidakC },
  { pack: 'yang', id: 'a', ms: 'namanya', chapter: 2, round: READ, pattern: '[benda] + -nya', example: 'Namanya Ali.', notes: 2, decoys: ['dia', 'mereka'], items: yangA },
  { pack: 'yang', id: 'b', ms: 'Harganya …', chapter: 3, round: READ, pattern: 'Berapa harga …? → Harganya …', example: 'Harganya lima ringgit.', notes: 2, decoys: ['dia'], items: yangB },
  { pack: 'yang', id: 'c', ms: 'yang merah', chapter: 5, round: READ, pattern: 'yang + [sifat]', example: 'Saya mahu yang merah.', notes: 2, decoys: ['yang', 'itu'], link: '#/sifat/ms/yang', items: yangC },
  { pack: 'ada', id: 'a', ms: 'ada', chapter: 2, round: READ, pattern: '[orang] + ada + [benda]', example: 'Saya ada soalan.', notes: 2, decoys: ['dengan'], items: adaA },
  { pack: 'ada', id: 'b', ms: 'Saya lapar.', chapter: 5, round: READ, pattern: '[orang] + [sifat, benda] (no "is")', example: 'Saya lapar.', notes: 2, decoys: ['ada', 'adalah'], items: adaB },
  { pack: 'ada', id: 'c', ms: 'ialah', chapter: 5, round: READ, pattern: '[benda] + ialah + [benda, nama]', example: 'Pengurus kami ialah Encik Rahman.', notes: 2, decoys: ['adalah', 'ada'], items: adaC },
  { pack: 'ada', id: 'd', ms: 'adalah', chapter: 5, round: READ, pattern: '[benda] + adalah + [sifat] / untuk …', example: 'Jawapan itu adalah betul.', notes: 2, decoys: ['ialah', 'ada'], items: adaD },
  { pack: 'bilangan', id: 'a', ms: 'seorang, seekor, sebuah', chapter: 8, round: READ, pattern: '[nombor] + orang · ekor · buah + [benda]', example: 'Saya ada seekor kucing.', notes: 3, decoys: ['satu'], items: bilanganA },
  { pack: 'bilangan', id: 'b', ms: 'biji, batang, helai, keping', chapter: 8, round: READ, pattern: '[nombor] + biji · batang · helai · keping · pasang · kuntum + [benda]', example: 'Saya mahu sebiji telur.', notes: 2, decoys: ['satu', 'buah'], items: bilanganB },
  { pack: 'bilangan', id: 'c', ms: 'secawan kopi', chapter: 8, round: SAY, pattern: 'se- + cawan · botol · pinggan · mangkuk · bungkus · kotak · tin + [benda]', example: 'Saya mahu secawan kopi.', notes: 2, decoys: ['satu'], items: bilanganC },
  { pack: 'di', id: 'a', ms: 'di rumah', chapter: 2, round: SAY, pattern: 'di + [tempat] (two words)', example: 'Saya tinggal di rumah.', notes: 2, decoys: ['dari'], items: diA },
  { pack: 'di', id: 'b', ms: 'di atas, di dalam', chapter: 7, round: READ, pattern: 'di + atas · bawah · dalam · sebelah · depan · belakang + [benda]', example: 'Telefon saya di atas meja.', notes: 2, decoys: ['ke'], items: diB },
  { pack: 'di', id: 'c', ms: 'di / ke', chapter: 7, round: SAY, pattern: 'ke + [tempat] (going) · di + [tempat] (being, doing)', example: 'Saya pergi ke pejabat.', notes: 2, decoys: ['di', 'ke'], items: diC },
  { pack: 'di', id: 'd', ms: 'dibeli di KL', chapter: 9, round: READ, pattern: 'di[kerja] (one word) + di [tempat] (two words)', example: 'Kek itu dimasak di rumah.', notes: 3, decoys: ['di'], link: '#/lanjut/imbuhan/di', linkLabel: 'silap.more_imb', items: diD },
  { pack: 'ganda', id: 'a', ms: 'buku-buku', chapter: 8, round: READ, pattern: '[benda]-[benda] = more than one', example: 'Buku-buku itu baru.', notes: 3, decoys: [], items: gandaA },
  { pack: 'ganda', id: 'b', ms: 'dua buah buku', chapter: 8, round: SAY, pattern: '[nombor] + [penjodoh] + [benda] (no doubling)', example: 'Saya ada dua buah buku.', notes: 2, decoys: [], items: gandaB },
  { pack: 'ganda', id: 'c', ms: 'banyak kereta, semua pelajar', chapter: 8, round: READ, pattern: 'banyak · semua + [benda] (no doubling)', example: 'Ada banyak kereta di luar.', notes: 2, decoys: [], items: gandaC },
  { pack: 'modal', id: 'a', ms: 'boleh, perlu, patut, mesti', chapter: 13, round: READ, pattern: 'boleh (may, can) · perlu (need) · patut (should) · mesti (must) + [kerja]', example: 'Encik patut berehat di rumah.', notes: 3, decoys: ['mesti', 'boleh'], items: modalA },
  { pack: 'modal', id: 'b', ms: 'tidak perlu / tidak boleh / jangan', chapter: 13, round: SAY, pattern: "tidak perlu (don't need to) · tidak boleh (not allowed) · Jangan … (don't …!)", example: 'Encik tidak perlu datang lagi.', notes: 2, decoys: ['jangan'], items: modalB },
  { pack: 'cakap', id: 'a', ms: 'tidak, di, ini, itu, sudah, mahu', chapter: 17, round: SAY, pattern: 'tak → tidak · kat → di · ni → ini · tu → itu · dah → sudah · nak → mahu (in writing)', example: 'Saya tidak boleh datang esok.', notes: 2, decoys: ['tak', 'kat'], items: cakapA },
  { pack: 'cakap', id: 'b', ms: 'Sayangnya … Lain kali, ya?', chapter: 17, round: READ, pattern: 'Sayangnya + [sebab]. Lain kali, ya?', example: 'Sayangnya saya tidak lapang. Lain kali, ya?', notes: 2, decoys: ['tak'], items: cakapB },
];

export const packSteps = (pack: SilapPackId): SilapStep[] => SILAP_STEPS.filter((s) => s.pack === pack);
export function silapStep(pack: string, id: string): SilapStep | undefined {
  return SILAP_STEPS.find((s) => s.pack === pack && s.id === id);
}
/** The chapter a pack's first step opens at. */
export const packChapter = (pack: SilapPackId): number => Math.min(...packSteps(pack).map((s) => s.chapter));

const poolCache = new Map<string, SilapItem[]>();
/** Every item of a step (its pool), each its own sentence (with its question, when it has one). */
export function silapPool(step: SilapStep): SilapItem[] {
  const k = `${step.pack}/${step.id}`;
  if (!poolCache.has(k)) poolCache.set(k, step.items());
  return poolCache.get(k)!;
}
/** An item's ID: its question (if any) and its sentence. */
export const itemId = (it: SilapItem): string => (it.ask ? `${it.ask} ${it.ms}` : it.ms);
/** The mistake log's name for an item, «silap:ms:ganti-a:<sentence>»; its first three parts are the concept (review.ts). */
export const silapConcept = (step: SilapStep): string => `silap:ms:${step.pack}-${step.id}`;
export const silapItem = (step: SilapStep, it: SilapItem): string => `${silapConcept(step)}:${itemId(it)}`;
/** The step behind a concept («silap:ms:ganti-a»), or undefined for any other. */
export function conceptSilap(concept: string): SilapStep | undefined {
  const m = /^silap:ms:(\w+)-(\w+)/.exec(concept);
  return m ? silapStep(m[1], m[2]) : undefined;
}
/** The card's example item. */
export const exampleItem = (step: SilapStep): SilapItem => silapPool(step).find((it) => it.ms === step.example)!;

// ---------------------------------------------------------------- questions

export interface SilapOption { ms?: string; meaning?: Meaning; note?: string; w?: string; /** judge: the answer «right» or «has a slip». */ ok?: boolean }
export interface SilapQuestion {
  step: SilapStep;
  dir: SilapDir;
  item: SilapItem;
  /** read, hear: meanings; gap: words (w; '' = no word); fix, say: sentences; judge: right or not. Wrong options carry their slip note. */
  options: SilapOption[];
  answer: number;
  /** build, dictate: the tiles (the sentence's words in a random order and one decoy) and every right wording, normalised. */
  tiles?: string[];
  accept?: string[];
  /** judge: the sentence on show, with its slip note when it has one. */
  shown?: SilapOption;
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
export const normal = (text: string) => (isJapanese(text) ? squash(text) : text.replace(/[.?!,]/g, ' ').toLowerCase().split(/\s+/).filter(Boolean).join(' '));
/** The words of a sentence as tiles (punctuation off; the first word lower-case unless it is a name or a title). */
export const tilesOf = (ms: string): string[] => {
  if (isJapanese(ms)) return jaTiles(ms.replace(/[。、？！]/g, ' '));
  const ws = ms.replace(/[.?!,]/g, ' ').split(/\s+/).filter(Boolean);
  return ws.map((w, i) => (i === 0 ? low(w) : w));
};

/** English words that sound the same: neither is ever a tile too many for the other when a sentence is heard, not read. */
const SOUND_SAME = [['their', 'there', "they're"], ["it's", 'its'], ['to', 'too', 'two'], ['for', 'four'], ['hear', 'here'], ['by', 'buy', 'bye'], ['right', 'write'], ['know', 'no'], ['new', 'knew'], ['son', 'sun'], ['one', 'won'],
  ['see', 'sea'], ['week', 'weak'], ['meet', 'meat'], ['wear', 'where'], ['whose', "who's"], ['your', "you're"], ['ate', 'eight'], ['red', 'read'], ['whether', 'weather'], ['would', 'wood'], ['i', 'eye'], ['our', 'hour'], ['past', 'passed']];
/** How a tile sounds: Japanese by its kana (the particles は, へ and を as わ, え and お), English by its group above. */
const soundOf = (w: string): string => {
  if (isJapanese(w)) return kanaOf(w).replace(/[。、？！]/g, '').replace(/^は$/, 'わ').replace(/^へ$/, 'え').replace(/^を$/, 'お');
  const x = w.toLowerCase();
  return SOUND_SAME.find((g) => g.includes(x))?.[0] ?? x;
};
/** The longest sentence, in tiles, that is asked by ear alone. */
export const DICTATE_MAX = 9;
export const canDictate = (it: SilapItem): boolean => tilesOf(it.ms).length >= 3 && tilesOf(it.ms).length <= DICTATE_MAX;

/** One question of a step about an item (or a random item). */
export function silapQuestion(step: SilapStep, dir: SilapDir, rng: Rng = Math.random, item?: SilapItem): SilapQuestion {
  const pool = silapPool(step);
  const it = item ?? pick(rng, pool);
  if (dir === 'read' || dir === 'hear') {
    const mean = (o: SilapItem): Meaning => ({ en: o.en, ja: o.ja, ...(o.my ? { my: o.my } : {}) });
    const seen = new Set([it.en]);
    const wrong: Meaning[] = [];
    for (const m of [...shuffled(rng, it.readWrong ?? []), ...shuffled(rng, pool).map(mean)]) {
      if (wrong.length >= 2) break;
      if (seen.has(m.en)) continue;
      seen.add(m.en);
      wrong.push(m);
    }
    const options = shuffled(rng, [{ meaning: mean(it) }, ...wrong.map((m) => ({ meaning: m }))]);
    return { step, dir, item: it, options, answer: options.findIndex((o) => o.meaning!.en === it.en) };
  }
  if (dir === 'say') {
    // Other right sentences of the step with another meaning: the learner reads for the meaning, not for a slip.
    const seen = new Set([it.en]);
    const texts = new Set([it.ms, ...(it.alts ?? [])]);
    const wrong: SilapOption[] = [];
    for (const o of shuffled(rng, pool)) {
      if (wrong.length >= 2) break;
      if (seen.has(o.en) || texts.has(o.ms)) continue;
      seen.add(o.en);
      texts.add(o.ms);
      wrong.push({ ms: o.ms });
    }
    const options = shuffled<SilapOption>(rng, [{ ms: it.ms }, ...wrong]);
    return { step, dir, item: it, options, answer: options.findIndex((o) => o.ms === it.ms) };
  }
  if (dir === 'judge') {
    const slip = rng() < 0.5 ? undefined : pick(rng, it.slips);
    return { step, dir, item: it, shown: slip ? { ms: slip.w, w: slip.w, note: slip.note } : { ms: it.ms }, options: [{ ok: true }, { ok: false }], answer: slip ? 1 : 0 };
  }
  if (dir === 'dictate') {
    // The tiles of the sentence and one from another sentence of the step that sounds like none of them. What was said is the one right order.
    const words = tilesOf(it.ms);
    const have = new Set(words.map(soundOf));
    const others = shuffled(rng, pool).flatMap((o) => tilesOf(o.ms)).filter((w) => !have.has(soundOf(w)));
    return { step, dir, item: it, options: [], answer: -1, tiles: shuffled(rng, others.length ? [...words, others[0]] : words), accept: [normal(it.ms)] };
  }
  if (dir === 'gap') {
    const options: SilapOption[] = shuffled<SilapOption>(rng, [{ w: it.gap.answer }, ...shuffled(rng, it.gap.wrong).slice(0, 2)]);
    return { step, dir, item: it, options, answer: options.findIndex((o) => o.w === it.gap.answer && !o.note) };
  }
  if (dir === 'fix') {
    const options: SilapOption[] = shuffled<SilapOption>(rng, [{ ms: it.ms }, ...shuffled(rng, it.slips).slice(0, 2).map((s) => ({ ms: s.w, note: s.note, w: s.w }))]);
    return { step, dir, item: it, options, answer: options.findIndex((o) => o.ms === it.ms && !o.note) };
  }
  // build: the sentence's words and one decoy (a wrong word of the gap if it is not already in the sentence, or one of the step's).
  const words = tilesOf(it.ms);
  const have = new Set(words.map((w) => w.toLowerCase()));
  const candidates = [...it.gap.wrong.flatMap((w) => w.w.split(/[\s‿]+/)), ...step.decoys].map((w) => (step.lang ? low(w) : w.toLowerCase())).filter((w) => w && !have.has(w.toLowerCase()));
  const decoy = candidates.length ? pick(rng, candidates) : null;
  // Japanese phrases change places freely before the verb: every such order is right.
  const accept = [...new Set([it.ms, ...(it.alts ?? [])].flatMap((x) => (step.lang === 'ja' ? jaOrders(x) : [x])).map(normal))];
  return { step, dir, item: it, options: [], answer: -1, tiles: shuffled(rng, decoy ? [...words, decoy] : words), accept };
}

/** Rounds of five that take turns with a step's own one, so a second or third run asks in other ways. */
const TURNS: SilapDir[][] = [
  ['say', 'gap', 'dictate', 'judge', 'fix'],
  ['judge', 'gap', 'build', 'hear', 'fix'],
  ['gap', 'judge', 'dictate', 'gap', 'fix'],
  ['judge', 'gap', 'build', 'fix', 'judge'],
  ['say', 'judge', 'hear', 'gap', 'fix'],
  ['judge', 'gap', 'hear', 'fix', 'say'],
  ['gap', 'judge', 'fix', 'gap', 'judge'],
];
/** The rounds a step can have: its own, then the others whose kinds suit its sentences. Kinds that go by the meaning (read, hear, say) only where the
 *  step asks for meanings itself (its meanings are then all different), tiles only where it builds sentences (they are short enough). */
export function roundsOf(step: SilapStep): SilapDir[][] {
  if (step.round.length !== 5) return [step.round];
  const meaning = step.round.some((d) => d === 'read' || d === 'hear');
  const tiles = step.round.includes('build');
  return [step.round, ...TURNS.filter((r) => r.every((d) => (d === 'say' || d === 'hear' ? meaning : d === 'build' || d === 'dictate' ? tiles : true)))];
}

/** A step's round: five items, no sentence twice. `vary` false: the step's own kinds of question in their order (the printed booklet). */
export function silapRound(step: SilapStep, rng: Rng = Math.random, vary = true): SilapQuestion[] {
  const items = shuffled(rng, silapPool(step));
  const out: SilapQuestion[] = [];
  const used = new Set<string>();
  for (const want of vary ? pick(rng, roundsOf(step)) : step.round) {
    const short = want === 'dictate' ? items.find((x) => !used.has(x.ms) && canDictate(x)) : undefined;
    const dir = want === 'dictate' && !short ? 'build' : want;
    const it = short ?? items.find((x) => !used.has(x.ms)) ?? pick(rng, items);
    used.add(it.ms);
    out.push(silapQuestion(step, dir, rng, it));
  }
  return out;
}

export const buildMatches = (q: SilapQuestion, built: string[]): boolean => !!q.accept?.includes(normal(built.join(' ')));

/** Every right Malay string a step can show or speak (sentences, alternatives, questions) and every slip it can show. */
export function silapStrings(step: SilapStep): { right: string[]; slips: string[] } {
  const right = new Set<string>();
  const slips = new Set<string>();
  for (const it of silapPool(step)) {
    right.add(it.ms);
    it.alts?.forEach((a) => right.add(a));
    if (it.ask) right.add(it.ask);
    it.slips.forEach((s) => slips.add(s.w));
    it.gap.wrong.forEach((w) => slips.add(fillGap(it, w.w)));
  }
  return { right: [...right], slips: [...slips] };
}
