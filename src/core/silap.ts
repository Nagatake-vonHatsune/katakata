// Jangan Silap! (つまずき対策): Malay trouble-spot trainers (Sam, 12 Dec 2026: «Ok on all, and tidak Bukan ialah adalah»).
// Five packs, each a few steps in the style of Warna & Saiz · A·B·C (a card with the pattern and notes, slip notes aimed at why a
// Japanese speaker slips, a five-item round that varies on repeat runs):
//   ganti    Ganti Nama: saya / aku, the "you" words (Encik, Puan, Cik, Pak cik, Cikgu, awak, kau, anda), kami / kita, dia / beliau / mereka
//   susunan  Susunan Kata: the owner after the thing (rumah saya), ini / itu after the noun (guru ini), the describing word after the
//            thing and before the owner (rumah besar saya)
//   tidak    Tidak & Bukan: tidak before verbs and describing words, bukan before nouns; short answers; bukan … tetapi …
//   yang     Yang & -nya: -nya for his, her, its; -nya pointing back (Harganya …); yang + a describing word (yang merah)
//   ada      Ada, Adalah & Ialah: ada = have; no word for "is" in everyday speech; ialah before a noun or name; adalah before a
//            description (formal)
// Each step's items are made from small word lists, so a step has a pool of sentences (silapPool) and a round draws five of them.
// Words: core ledger rows only, each placed no later than its step's chapter (tests/unit/silap.test.ts runs the stage checker on
// every right sentence, and checks that the slips use only words placed by then). Practice only: no record, nothing written.
// Route #/silap/ms[/<pack>[/<step>]]. Japanese is a draft (`ja_review: pending`).

export type Rng = () => number;
export const SILAP_JA_REVIEW = 'pending';

export type SilapPackId = 'ganti' | 'susunan' | 'tidak' | 'yang' | 'ada';
export const SILAP_PACKS: SilapPackId[] = ['ganti', 'susunan', 'tidak', 'yang', 'ada'];
/** The Malay name of each pack (shown in every interface language, like the other drills' names). */
export const SILAP_PACK_MS: Record<SilapPackId, string> = { ganti: 'Ganti Nama', susunan: 'Susunan Kata', tidak: 'Tidak & Bukan', yang: 'Yang & -nya', ada: 'Ada, Adalah & Ialah' };
export const SILAP_PACK_ICON: Record<SilapPackId, string> = { ganti: '🙋', susunan: '🧩', tidak: '🚫', yang: '👉', ada: '🟰' };

export type SilapDir = 'read' | 'gap' | 'build' | 'fix';
/** A wrong choice and the slip note that explains it (an i18n key under silap.slip., given {w}: the wrong word or sentence). */
export interface SilapWrong { w: string; note: string }
export interface Meaning { en: string; ja: string }
export interface SilapItem {
  /** The right Malay sentence. */
  ms: string;
  /** Its meaning. */
  en: string;
  ja: string;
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
  pack: SilapPackId;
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
  /** Where to practise more (another drill's part), if anywhere. */
  link?: string;
  items: () => SilapItem[];
}

// ---------------------------------------------------------------- helpers

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const low = (s: string) => (/^(Encik|Puan|Cik|Pak cik|Mak cik|Cikgu|Ali|Siti|Farah|Hafiz|Kenji|Yuki|Tanaka|Rahman|Lim|Kumar|Devi|KL|PJ|Osaka|Shah Alam)\b/.test(s) ? s : s ? s[0].toLowerCase() + s.slice(1) : s);
/** Join the parts of a sentence (an empty part leaves no double space). */
export const join = (...parts: string[]) => parts.join('').replace(/\s+/g, ' ').replace(/\s+([.,?!])/g, '$1').trim();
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

// ---------------------------------------------------------------- the steps

const READ: SilapDir[] = ['read', 'gap', 'build', 'gap', 'fix'];
const SAY: SilapDir[] = ['gap', 'build', 'fix', 'gap', 'fix'];
export const SILAP_STEPS: SilapStep[] = [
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
/** The card's example item. */
export const exampleItem = (step: SilapStep): SilapItem => silapPool(step).find((it) => it.ms === step.example)!;

// ---------------------------------------------------------------- questions

export interface SilapOption { ms?: string; meaning?: Meaning; note?: string; w?: string }
export interface SilapQuestion {
  step: SilapStep;
  dir: SilapDir;
  item: SilapItem;
  /** read: meanings; gap: words (w; '' = no word); fix: sentences. Wrong options carry their slip note. */
  options: SilapOption[];
  answer: number;
  /** build: the tiles (the sentence's words in a random order and one decoy) and every right wording, normalised. */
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
export const normal = (text: string) => text.replace(/[.?!,]/g, ' ').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
/** The words of a sentence as tiles (punctuation off; the first word lower-case unless it is a name or a title). */
export const tilesOf = (ms: string): string[] => {
  const ws = ms.replace(/[.?!,]/g, ' ').split(/\s+/).filter(Boolean);
  return ws.map((w, i) => (i === 0 ? low(w) : w));
};

/** One question of a step about an item (or a random item). */
export function silapQuestion(step: SilapStep, dir: SilapDir, rng: Rng = Math.random, item?: SilapItem): SilapQuestion {
  const pool = silapPool(step);
  const it = item ?? pick(rng, pool);
  if (dir === 'read') {
    const seen = new Set([it.en]);
    const wrong: Meaning[] = [];
    for (const m of [...shuffled(rng, it.readWrong ?? []), ...shuffled(rng, pool).map((o) => ({ en: o.en, ja: o.ja }))]) {
      if (wrong.length >= 2) break;
      if (seen.has(m.en)) continue;
      seen.add(m.en);
      wrong.push(m);
    }
    const options = shuffled(rng, [{ meaning: { en: it.en, ja: it.ja } }, ...wrong.map((m) => ({ meaning: m }))]);
    return { step, dir, item: it, options, answer: options.findIndex((o) => o.meaning!.en === it.en) };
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
  const candidates = [...it.gap.wrong.flatMap((w) => w.w.split(/\s+/)), ...step.decoys].map((w) => w.toLowerCase()).filter((w) => w && !have.has(w));
  const decoy = candidates.length ? pick(rng, candidates) : null;
  const accept = [...new Set([it.ms, ...(it.alts ?? [])].map(normal))];
  return { step, dir, item: it, options: [], answer: -1, tiles: shuffled(rng, decoy ? [...words, decoy] : words), accept };
}

/** A step's round: five items (the step's directions), no sentence twice. */
export function silapRound(step: SilapStep, rng: Rng = Math.random): SilapQuestion[] {
  const items = shuffled(rng, silapPool(step));
  const out: SilapQuestion[] = [];
  const used = new Set<string>();
  for (const dir of step.round) {
    const it = items.find((x) => !used.has(x.ms)) ?? pick(rng, items);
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
