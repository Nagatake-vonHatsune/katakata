// Warna & Saiz (形容詞, working name): a practice drill for Malay adjectives, Level 1 (chapter 5 words, A1).
// Pure generators like banding.ts and sambung.ts (no DOM), so every sentence the drill can show is unit-tested
// (tests/unit/sifat.test.ts runs the stage checker at chapter 5 over all of them).
//
// What the chapters teach, per Guru content/guru/ms/c02, c03, c05 and the Kelas frames:
//   c02 g06        «ini» (this, near) and «itu» (that, further); both also stand alone as pronouns («Ini kawan saya»).
//   c03 g07 / f06  «Berapa panjang / lebar / tinggi / berat …?» answered with a number and a unit («Tiga puluh sentimeter»,
//                  «Dua kilo»); «panjang», «lebar», «tinggi», «berat» are chapter 3 words. 3b pattern 4: «Ini epal? Bukan. Ini mangga.»
//   c05 g02 / f01  the adjective follows the noun, with no word for "is": «Kopi ini pahit.»; «tidak» before an adjective
//                  («tidak manis»), «bukan» before a noun («Ini bukan teh.»).
//   c05 g03 / f02  taste and colour words; «Bagaimana rasa …?»; «Warna apa?», «Apa warna payung encik? Biru.»
//   c05 g04 / f03  «yang» (the one that is) and «atau»: «Awak mahu mangga yang besar atau yang kecil? Yang besar.»
//   c05 g05 / f04  feelings with «rasa»: «Saya rasa penat.»; Guru c05 g03 core words: «Hari ini panas.», «Air ini sejuk.»
//   c06 g06        «yang mana» (which one): «Yang mana lebih selesa?» «Kondo D.»; ledger L-0279, placed at chapter 6.
//   c05 g06 / f05  ordering: «ais sedikit», «kuah banyak» (the amount after the noun).
// Chapter 5 never puts two adjectives on one noun (colour + size), so the drill does not either.
//
// Seven parts: warna, saiz, susunan, tidak, yang, rasa (taste: «Bagaimana rasa …?», hot and cold drinks) and perasaan (feelings:
// «Saya rasa penat.», «Dia rasa gembira.», the day «Hari ini panas.»). Every part is guarded at chapter 5. «yang» has a chapter 6
// extension (SIFAT_EXT_CHAPTER, ledger L-0279 «yang mana» is placed at chapter 6): from chapter 6 the part adds «Yang mana
// merah?» → «Yang merah.» on pictures of two or three things and the reply «Awak mahu yang mana?» → «Yang kecil.». Everything
// takes a `level` (5 or 6, default 5): level 5 produces exactly the chapter 5 drill, level 6 adds the extension, so the guard
// can check the chapter 5 strings at chapter 5 and the extension at chapter 6.
//
// The drill never checks a sentence against a list of right answers: every sentence is a claim about a picture (an object in
// its colour, two of a thing side by side with one pointed at, a thermometer, a food with its taste cue, a face, a choice
// with one ticked), and an option is right exactly when its claim is true of the picture. So «Rumah ini besar» and «Rumah
// itu kecil» are both right for one pair, and a sentence built from tiles is right when it says anything true of the picture.
// Wrong options are curated: each is a sentence that makes sense in daily life and is false of the picture (no «teh biru»).
//
// Every Malay word comes from a closed list below, each with its ledger row (content/ledger/malay-ledger.csv): Kelas core
// rows placed at chapter 5 or earlier (not «ChN (extension)», not Dunia-only). English and Japanese are drafts
// (Japanese ja_review: pending).

import { accepted, numberToWords, type Reading, type Rng } from './nombor';

export type { Reading, Rng } from './nombor';

/** Japanese in this drill is a draft until a native speaker has read it. */
export const SIFAT_JA_REVIEW = 'pending';
/** Level 1 is chapter 5: every word is placed at chapter 5 or earlier. */
export const SIFAT_CHAPTER = 5;

/** The chapter the extension is placed at (ledger L-0279 «yang mana», Ch6). */
export const SIFAT_EXT_CHAPTER = 6;
/** A drill level: 5 is Level 1 as it was merged; 6 adds the chapter 6 extension of the «yang» part. */
export type SifatLevel = 5 | 6;
/** The level a learner who has reached `chapter` gets (teacher mode always asks for 6). */
export const sifatLevel = (chapter: number): SifatLevel => (chapter >= SIFAT_EXT_CHAPTER ? 6 : 5);

export type SifatPart = 'warna' | 'saiz' | 'susunan' | 'tidak' | 'yang' | 'rasa' | 'perasaan';
export const SIFAT_PARTS: SifatPart[] = ['warna', 'saiz', 'susunan', 'tidak', 'yang', 'rasa', 'perasaan'];
/** The chapter each part is guarded at (every word a Kelas row placed at this chapter or earlier). */
export const PART_CHAPTER: Record<SifatPart, number> = { warna: 5, saiz: 5, susunan: 5, tidak: 5, yang: 5, rasa: 5, perasaan: 5 };
/** Parts that add items from a later chapter, and that chapter. */
export const PART_EXT: Partial<Record<SifatPart, number>> = { yang: SIFAT_EXT_CHAPTER };

/** Part titles (Malay): every word is a chapter 5 row or earlier («saiz», «susunan» and «perasaan» have no usable row). */
export const SIFAT_PART_MS: Record<SifatPart, string> = {
  warna: 'Warna',
  saiz: 'Besar / Kecil',
  susunan: 'Rumah merah',
  tidak: 'Tidak / Bukan',
  yang: 'Yang / Atau',
  rasa: 'Rasa',
  perasaan: 'Saya rasa',
};
export const SIFAT_PART_ICON: Record<SifatPart, string> = { warna: '🎨', saiz: '📏', susunan: '🧩', tidak: '🚫', yang: '👉', rasa: '😋', perasaan: '🙂' };

/** The Guru grammar points and Kelas frames each part drills (for the report, the Guru links and the tests). */
export const PART_SOURCES: Record<SifatPart, { points: string[]; frames: string[] }> = {
  warna: { points: ['ms-c05-g03'], frames: ['ms-c05-f01'] },
  saiz: { points: ['ms-c05-g02', 'ms-c03-g07', 'ms-c02-g06'], frames: ['ms-c05-f01', 'ms-c03-f06'] },
  susunan: { points: ['ms-c05-g02'], frames: ['ms-c05-f01'] },
  tidak: { points: ['ms-c05-g02'], frames: ['ms-c05-f01'] },
  yang: { points: ['ms-c05-g04'], frames: ['ms-c05-f03'] },
  rasa: { points: ['ms-c05-g03'], frames: ['ms-c05-f02'] },
  perasaan: { points: ['ms-c05-g05', 'ms-c05-g03'], frames: ['ms-c05-f04'] },
};
/** The extra Guru point of a part's chapter 6 extension (checked by the tests). */
export const PART_SOURCES_EXT: Partial<Record<SifatPart, { points: string[] }>> = { yang: { points: ['ms-c06-g06'] } };

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });

// ---------------------------------------------------------------- closed word lists

/** A thing the drill draws and names. */
export interface Noun {
  id: string;
  ms: string;
  ledger: string[];
  /** English: "house" with its article, or a mass or plural noun ("rice", "noodles"). */
  en: string;
  article: 'a' | 'an' | '';
  plural?: boolean;
  ja: string;
}
const noun = (id: string, ms: string, ledger: string, en: string, article: Noun['article'], ja: string, plural = false): Noun => ({ id, ms, ledger: [ledger], en, article, ja, plural });
export const NOUNS: Noun[] = [
  noun('rumah', 'rumah', 'L-0070', 'house', 'a', '家'),
  noun('kad', 'kad', 'L-0124', 'card', 'a', 'カード'),
  noun('jam', 'jam', 'L-0158', 'clock', 'a', '時計'),
  noun('epal', 'epal', 'L-1003', 'apple', 'an', 'りんご'),
  noun('pisang', 'pisang', 'L-1004', 'banana', 'a', 'バナナ'),
  noun('mangga', 'mangga', 'L-1005', 'mango', 'a', 'マンゴー'),
  noun('nasi', 'nasi', 'L-0262', 'rice', '', 'ご飯'),
  noun('mi', 'mi', 'L-0263', 'noodles', '', '麺', true),
  noun('roti', 'roti', 'L-0264', 'bread', '', 'パン'),
  noun('kopi', 'kopi', 'L-0261', 'coffee', '', 'コーヒー'),
  noun('teh', 'teh', 'L-0261', 'tea', '', '紅茶'),
  noun('air', 'air', 'L-0259', 'water', '', '水'),
  noun('ais', 'ais', 'L-0258', 'ice', '', '氷'),
  noun('kuah', 'kuah', 'L-1048', 'gravy', '', 'カレーソース'),
  noun('orang', 'orang', 'L-0058', 'person', 'a', '人'),
];
export const nounOf = (id: string): Noun => {
  const n = NOUNS.find((x) => x.id === id);
  if (!n) throw new Error(`no noun ${id}`);
  return n;
};

/** A colour: the word, its ledger row, the hue the pictures use (a clear, typical hue), and the meanings. */
export interface Colour {
  id: string;
  ms: string;
  ledger: string;
  /** An equal other form, labelled «Also»: «jingga» beside «oren» (ledger L-0227 «oren / jingga»; Sam, 8 Dec: teach both, Journal 313). */
  variant?: { ms: string; label: 'also' };
  hex: string;
  en: string;
  /** Japanese: as a predicate (赤いです) and before a noun (赤い家, 緑の家). */
  ja: { pred: string; attr: string };
}
export const COLOURS: Colour[] = [
  { id: 'merah', ms: 'merah', ledger: 'L-0226', hex: '#e53935', en: 'red', ja: { pred: '赤いです', attr: '赤い' } },
  { id: 'jingga', ms: 'oren', ledger: 'L-0227', variant: { ms: 'jingga', label: 'also' }, hex: '#fb8c00', en: 'orange', ja: { pred: 'オレンジ色です', attr: 'オレンジ色の' } },
  { id: 'kuning', ms: 'kuning', ledger: 'L-0228', hex: '#fdd835', en: 'yellow', ja: { pred: '黄色いです', attr: '黄色い' } },
  { id: 'hijau', ms: 'hijau', ledger: 'L-0229', hex: '#43a047', en: 'green', ja: { pred: '緑です', attr: '緑の' } },
  { id: 'biru', ms: 'biru', ledger: 'L-0230', hex: '#1e88e5', en: 'blue', ja: { pred: '青いです', attr: '青い' } },
  { id: 'ungu', ms: 'ungu', ledger: 'L-0231', hex: '#8e24aa', en: 'purple', ja: { pred: '紫です', attr: '紫の' } },
  { id: 'merahjambu', ms: 'merah jambu', ledger: 'L-0232', hex: '#f48fb1', en: 'pink', ja: { pred: 'ピンクです', attr: 'ピンクの' } },
  { id: 'coklat', ms: 'coklat', ledger: 'L-0233', hex: '#795548', en: 'brown', ja: { pred: '茶色です', attr: '茶色の' } },
  { id: 'hitam', ms: 'hitam', ledger: 'L-0234', hex: '#212121', en: 'black', ja: { pred: '黒いです', attr: '黒い' } },
  { id: 'putih', ms: 'putih', ledger: 'L-0235', hex: '#ffffff', en: 'white', ja: { pred: '白いです', attr: '白い' } },
  { id: 'kelabu', ms: 'kelabu', ledger: 'L-0236', hex: '#9e9e9e', en: 'grey', ja: { pred: '灰色です', attr: '灰色の' } },
];
export const colourOf = (id: string): Colour => {
  const c = COLOURS.find((x) => x.id === id);
  if (!c) throw new Error(`no colour ${id}`);
  return c;
};
/** A colour word with its labelled other form, if it has one. */
const colourWords = (id: string): { ms: string; alt?: string } => {
  const c = colourOf(id);
  return { ms: c.ms, alt: c.variant?.ms };
};

/**
 * The colours a thing really comes in (the curated noun-colour table): no «teh biru», no «pisang ungu». A colour picture,
 * and every wrong colour option, comes from this table only.
 */
export const NOUN_COLOURS: Record<string, string[]> = {
  rumah: ['merah', 'jingga', 'kuning', 'hijau', 'biru', 'ungu', 'merahjambu', 'coklat', 'putih', 'kelabu'],
  kad: ['merah', 'jingga', 'kuning', 'hijau', 'biru', 'ungu', 'merahjambu', 'coklat', 'hitam', 'putih', 'kelabu'],
  jam: ['merah', 'kuning', 'hijau', 'biru', 'ungu', 'merahjambu', 'coklat', 'hitam', 'putih', 'kelabu'],
  epal: ['merah', 'hijau', 'kuning'],
  pisang: ['kuning', 'hijau', 'coklat'],
  mangga: ['hijau', 'kuning', 'jingga'],
  nasi: ['putih', 'kuning', 'merah'],
};
export const COLOUR_NOUNS = Object.keys(NOUN_COLOURS);
export const colourPlausible = (n: string, c: string): boolean => (NOUN_COLOURS[n] ?? []).includes(c);

/** An adjective of a size pair, with its meanings (Japanese: predicate, negative, before a noun). */
export interface Adj { ms: string; ledger: string; en: string; ja: { pred: string; neg: string; attr: string } }
const adj = (ms: string, ledger: string, en: string, pred: string, neg: string, attr: string): Adj => ({ ms, ledger, en, ja: { pred, neg, attr } });
const A = {
  besar: adj('besar', 'L-0237', 'big', '大きいです', '大きくないです', '大きい'),
  kecil: adj('kecil', 'L-0238', 'small', '小さいです', '小さくないです', '小さい'),
  panjang: adj('panjang', 'L-0146', 'long', '長いです', '長くないです', '長い'),
  pendek: adj('pendek', 'L-0239', 'short', '短いです', '短くないです', '短い'),
  tinggiP: adj('tinggi', 'L-0144', 'tall', '背が高いです', '背が高くないです', '背が高い'),
  pendekP: adj('pendek', 'L-0239', 'short', '背が低いです', '背が低くないです', '背が低い'),
  tinggi: adj('tinggi', 'L-0144', 'tall', '高いです', '高くないです', '高い'),
  rendah: adj('rendah', 'L-0240', 'low', '低いです', '低くないです', '低い'),
  berat: adj('berat', 'L-0145', 'heavy', '重いです', '重くないです', '重い'),
  ringan: adj('ringan', 'L-0241', 'light', '軽いです', '軽くないです', '軽い'),
  tebal: adj('tebal', 'L-0242', 'thick', '厚いです', '厚くないです', '厚い'),
  nipis: adj('nipis', 'L-0243', 'thin', '薄いです', '薄くないです', '薄い'),
  lebar: adj('lebar', 'L-0147', 'wide', '広いです', '広くないです', '広い'),
  sempit: adj('sempit', 'L-0244', 'narrow', '狭いです', '狭くないです', '狭い'),
  banyak: adj('banyak', 'L-0217', 'a lot of', '多めで', '多くないです', '多めの'),
  sedikit: adj('sedikit', 'L-0216', 'a little', '少なめで', '少なくないです', '少なめの'),
  mahal: adj('mahal', 'L-0121', 'expensive', '高いです', '高くないです', '高い'),
  murah: adj('murah', 'L-0122', 'cheap', '安いです', '安くないです', '安い'),
};

/**
 * An opposite pair, always drawn side by side on one baseline and one scale. Pole 0 is the "more" end (besar, panjang,
 * tinggi, berat, tebal, lebar, banyak, mahal), pole 1 the other. `subj` says how a sentence names the thing:
 * noun + «ini» / «itu» («Rumah ini besar.»), the pronoun alone («Ini berat.», the thing has no chapter 5 noun),
 * or the ordering phrase («Ais sedikit.», Guru c05 g06).
 */
export interface Pair {
  id: string;
  poles: [Adj, Adj];
  nouns: string[];
  subj: 'noun' | 'pronoun' | 'phrase';
  /** What is drawn: one thing in two sizes, on a ruler, buildings, people, a balance, slices side on, roads from above, fill, tags. */
  pic: 'scale' | 'ruler' | 'building' | 'people' | 'balance' | 'slices' | 'roads' | 'fill' | 'tags';
  /** Chapter 3 measurement (g07): «Berapa panjang …?» and the value of each pole, plus a third value for a wrong answer. */
  measure?: { word: string; unit: 'sentimeter' | 'meter' | 'kilo'; sym: string; values: Record<string, [number, number, number]> };
  /** Prices drawn on the tags (RM), per noun: [mahal, murah]. */
  prices?: Record<string, [number, number]>;
  /** The thing a pronoun pair draws (no noun is said). */
  thing?: { en: string; ja: string };
  /** The pole words differ by thing: «tinggi» pairs with «pendek» for people and «rendah» for things. */
  note?: string;
}
export const PAIRS: Pair[] = [
  { id: 'besar', poles: [A.besar, A.kecil], nouns: ['rumah', 'epal', 'mangga', 'jam'], subj: 'noun', pic: 'scale' },
  { id: 'panjang', poles: [A.panjang, A.pendek], nouns: ['pisang', 'roti'], subj: 'noun', pic: 'ruler', measure: { word: 'panjang', unit: 'sentimeter', sym: 'cm', values: { pisang: [25, 15, 35], roti: [40, 20, 30] } } },
  { id: 'tinggiorang', poles: [A.tinggiP, A.pendekP], nouns: ['orang'], subj: 'noun', pic: 'people', note: 'sifat.note.tinggi' },
  { id: 'tinggi', poles: [A.tinggi, A.rendah], nouns: ['rumah'], subj: 'noun', pic: 'building', measure: { word: 'tinggi', unit: 'meter', sym: 'm', values: { rumah: [12, 4, 8] } }, note: 'sifat.note.tinggi' },
  { id: 'berat', poles: [A.berat, A.ringan], nouns: ['kotak'], subj: 'pronoun', pic: 'balance', measure: { word: 'berat', unit: 'kilo', sym: 'kg', values: { kotak: [5, 1, 3] } }, thing: { en: 'this one', ja: 'これ' } },
  { id: 'tebal', poles: [A.tebal, A.nipis], nouns: ['roti'], subj: 'noun', pic: 'slices' },
  { id: 'lebar', poles: [A.lebar, A.sempit], nouns: ['jalan'], subj: 'pronoun', pic: 'roads', measure: { word: 'lebar', unit: 'meter', sym: 'm', values: { jalan: [10, 3, 6] } }, thing: { en: 'this one', ja: 'これ' } },
  { id: 'banyak', poles: [A.banyak, A.sedikit], nouns: ['nasi', 'ais', 'kuah'], subj: 'phrase', pic: 'fill' },
  { id: 'harga', poles: [A.mahal, A.murah], nouns: ['jam', 'kopi', 'epal'], subj: 'noun', pic: 'tags', prices: { jam: [2000, 20], kopi: [20, 2], epal: [10, 1] } },
];
export const pairOf = (id: string): Pair => {
  const p = PAIRS.find((x) => x.id === id);
  if (!p) throw new Error(`no pair ${id}`);
  return p;
};
/** Pairs whose sentences take «ini» / «itu» (the phrase pair «Ais sedikit» does not). */
const refsOf = (P: Pair): Array<'ini' | 'itu'> => (P.subj === 'phrase' ? ['ini'] : ['ini', 'itu']);

/** Hot and cold (chapter 5): a drink, or the day. */
export type Temp = 'panas' | 'sejuk';
export const TEMPS: Record<Temp, { ms: string; ledger: string; en: string; ja: { drink: string; day: string; drinkNeg: string; dayNeg: string; attr: string } }> = {
  panas: { ms: 'panas', ledger: 'L-0256', en: 'hot', ja: { drink: '熱いです', day: '暑いです', drinkNeg: '熱くないです', dayNeg: '暑くないです', attr: '熱い' } },
  sejuk: { ms: 'sejuk', ledger: 'L-0257', en: 'cold', ja: { drink: '冷たいです', day: '寒いです', drinkNeg: '冷たくないです', dayNeg: '寒くないです', attr: '冷たい' } },
};
/** What is hot or cold: drinks and the day («Hari ini panas.»). */
export const TEMP_NOUNS = ['kopi', 'teh', 'air', 'hari'];
/** The drinks: «Teh ini panas.» is taste-side (the «rasa» part); the day is the feelings part's («perasaan»). */
export const DRINK_NOUNS = TEMP_NOUNS.filter((n) => n !== 'hari');
/**
 * The day's temperatures the feelings part says. Chapter 5 gives «Hari ini panas.» word for word (Guru c05, core words, card
 * ms-c05-050); «Hari ini sejuk.» has no chapter 5 line of its own, so the feelings part leaves it out (listed for Sam).
 * (The «tidak» part keeps its day claims as merged.)
 */
export const DAY_TEMPS: Temp[] = ['panas'];

/** Tastes (chapter 5), each with the cue the picture draws beside the food. */
export interface Taste { id: string; ms: string; ledger: string; cue: 'sugar' | 'salt' | 'lemon' | 'chilli' | 'gourd' | 'nosugar'; en: string; ja: string }
export const TASTES: Taste[] = [
  { id: 'manis', ms: 'manis', ledger: 'L-0218', cue: 'sugar', en: 'sweet', ja: '甘いです' },
  { id: 'masin', ms: 'masin', ledger: 'L-0219', cue: 'salt', en: 'salty', ja: 'しょっぱいです' },
  { id: 'masam', ms: 'masam', ledger: 'L-0220', cue: 'lemon', en: 'sour', ja: '酸っぱいです' },
  { id: 'pedas', ms: 'pedas', ledger: 'L-0221', cue: 'chilli', en: 'spicy', ja: '辛いです' },
  { id: 'pahit', ms: 'pahit', ledger: 'L-0222', cue: 'gourd', en: 'bitter', ja: '苦いです' },
  { id: 'tawar', ms: 'tawar', ledger: 'L-0520', cue: 'nosugar', en: 'unsweetened', ja: '甘くないです' },
];
export const tasteOf = (id: string): Taste => TASTES.find((x) => x.id === id)!;
/**
 * The curated food-taste table. `drawn`: the tastes a picture shows (its cue reads unambiguously); `also`: other tastes the
 * food plausibly has, used only as wrong options («Masam.» is never offered for coffee, «Pedas.» never for tea).
 * «tawar» (unsweetened, the card's note) is drawn for drinks only, as sugar crossed out.
 */
export const FOOD_TASTES: Record<string, { drawn: string[]; also: string[] }> = {
  kopi: { drawn: ['pahit', 'manis', 'tawar'], also: [] },
  teh: { drawn: ['manis', 'tawar'], also: ['pahit'] },
  mangga: { drawn: ['masam', 'manis'], also: ['tawar'] },
  epal: { drawn: ['manis', 'masam'], also: ['tawar'] },
  mi: { drawn: ['pedas', 'masin'], also: ['tawar'] },
};
export const TASTE_FOODS = Object.keys(FOOD_TASTES);
const tastesOf = (f: string) => [...FOOD_TASTES[f].drawn, ...FOOD_TASTES[f].also];

/** Feelings (chapter 5), each drawn as a face with a body cue. */
export interface Feel { id: string; ms: string; ledger: string; en: string; ja: string }
export const FEELS: Feel[] = [
  { id: 'gembira', ms: 'gembira', ledger: 'L-0245', en: 'happy', ja: 'うれしいです' },
  { id: 'sedih', ms: 'sedih', ledger: 'L-0246', en: 'sad', ja: '悲しいです' },
  { id: 'marah', ms: 'marah', ledger: 'L-0247', en: 'angry', ja: '怒っています' },
  { id: 'takut', ms: 'takut', ledger: 'L-0248', en: 'scared', ja: '怖いです' },
  { id: 'penat', ms: 'penat', ledger: 'L-0249', en: 'tired', ja: '疲れました' },
  { id: 'lapar', ms: 'lapar', ledger: 'L-0250', en: 'hungry', ja: 'おなかがすきました' },
  { id: 'kenyang', ms: 'kenyang', ledger: 'L-0251', en: 'full', ja: 'おなかがいっぱいです' },
  { id: 'dahaga', ms: 'dahaga', ledger: 'L-0252', en: 'thirsty', ja: 'のどがかわきました' },
  { id: 'bosan', ms: 'bosan', ledger: 'L-0253', en: 'bored', ja: '退屈です' },
  { id: 'risau', ms: 'risau', ledger: 'L-0254', en: 'worried', ja: '心配です' },
  { id: 'sakit', ms: 'sakit', ledger: 'L-0255', en: 'ill', ja: '具合が悪いです' },
];
export const feelOf = (id: string): Feel => FEELS.find((x) => x.id === id)!;
/** Who feels it: «Saya rasa penat.» (the speaker, the plain face) or «Dia rasa penat.» (someone else, an arrow on the face). */
export type Who = 'saya' | 'dia';
/** Faces that could be read either way: never offered as each other's wrong option. */
export const FEEL_CONFUSABLE: Array<[string, string]> = [['penat', 'bosan'], ['risau', 'takut'], ['penat', 'sakit'], ['sedih', 'risau']];
export const feelsConfusable = (a: string, b: string): boolean => FEEL_CONFUSABLE.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** «yang» choices (Guru c05 g04): a thing in two kinds, one ticked. An attribute is a colour id, a size pole or a temperature. */
export const YANG_SETS: Array<{ noun: string; opts: [string, string] }> = [
  { noun: 'epal', opts: ['merah', 'hijau'] },
  { noun: 'pisang', opts: ['kuning', 'hijau'] },
  { noun: 'mangga', opts: ['besar', 'kecil'] },
  { noun: 'mangga', opts: ['hijau', 'kuning'] },
  { noun: 'kad', opts: ['merah', 'biru'] },
  { noun: 'jam', opts: ['hitam', 'putih'] },
  { noun: 'rumah', opts: ['besar', 'kecil'] },
  { noun: 'kopi', opts: ['panas', 'sejuk'] },
  { noun: 'teh', opts: ['panas', 'sejuk'] },
];
/** The kinds of an attribute: a colour, a size (besar / kecil) or a temperature (panas / sejuk). */
export const attrKind = (a: string): 'colour' | 'size' | 'temp' => (a === 'besar' || a === 'kecil' ? 'size' : a === 'panas' || a === 'sejuk' ? 'temp' : 'colour');
/** Attributes a «yang» choice may name for a thing: its set's own, and for colours the thing's other real colours. */
const yangAttrs = (n: string, opts: [string, string]): string[] => {
  const k = attrKind(opts[0]);
  if (k === 'colour') return NOUN_COLOURS[n] ?? opts;
  return k === 'size' ? ['besar', 'kecil'] : ['panas', 'sejuk'];
};

/**
 * Chapter 6 «Yang mana?» (Guru c06 g06, ledger L-0279): a thing in two or three kinds, one ticked. Colours are the thing's own
 * (NOUN_COLOURS), sizes are besar / kecil, temperatures panas / sejuk for drinks. Each set is shown in every rotation of its
 * order, so the ticked one is not always in the same place.
 */
export interface ManaSet { noun: string; items: string[] }
const MANA_BASE: ManaSet[] = [
  { noun: 'epal', items: ['merah', 'hijau', 'kuning'] },
  { noun: 'pisang', items: ['kuning', 'hijau', 'coklat'] },
  { noun: 'mangga', items: ['hijau', 'kuning', 'jingga'] },
  { noun: 'kad', items: ['merah', 'biru', 'hijau'] },
  { noun: 'rumah', items: ['merah', 'kuning', 'biru'] },
  { noun: 'jam', items: ['merah', 'biru', 'hitam'] },
  { noun: 'mangga', items: ['besar', 'kecil'] },
  { noun: 'rumah', items: ['besar', 'kecil'] },
  { noun: 'epal', items: ['besar', 'kecil'] },
  { noun: 'kopi', items: ['panas', 'sejuk'] },
  { noun: 'teh', items: ['panas', 'sejuk'] },
];
const rotate = <T,>(a: T[], k: number): T[] => [...a.slice(k), ...a.slice(0, k)];
/** Every display order of every set (a three-set has three, a two-set two). */
export const MANA_SETS: ManaSet[] = MANA_BASE.flatMap((S) => S.items.map((_, k) => ({ noun: S.noun, items: rotate(S.items, k) })));
const manaKey = (S: { noun: string; items: string[] }) => `${S.noun}|${S.items.join(',')}`;
const MANA_KEYS = new Set(MANA_SETS.map(manaKey));

const attrMs = (a: string): string => (attrKind(a) === 'colour' ? colourOf(a).ms : attrKind(a) === 'size' ? (a === 'besar' ? 'besar' : 'kecil') : TEMPS[a as Temp].ms);
const attrAlt = (a: string): string | undefined => (attrKind(a) === 'colour' ? colourOf(a).variant?.ms : undefined);
const attrEn = (a: string): string => (attrKind(a) === 'colour' ? colourOf(a).en : attrKind(a) === 'size' ? (a === 'besar' ? 'big' : 'small') : TEMPS[a as Temp].en);
const attrJa = (a: string): string => (attrKind(a) === 'colour' ? colourOf(a).ja.attr : attrKind(a) === 'size' ? (a === 'besar' ? '大きい' : '小さい') : TEMPS[a as Temp].ja.attr);

/** «bukan» with nouns (Guru c03 3b pattern 4, c05 g02): things that can be told apart in a picture, in groups of look-alikes. */
export const IS_GROUPS: string[][] = [['epal', 'pisang', 'mangga'], ['nasi', 'mi', 'roti']];
const groupOf = (n: string) => IS_GROUPS.find((g) => g.includes(n)) ?? [];
/** The colour a thing is drawn in when its colour is not the point. */
export const TYPICAL: Record<string, string> = { epal: 'merah', pisang: 'kuning', mangga: 'hijau', nasi: 'putih', mi: 'kuning', roti: 'coklat', rumah: 'putih', jam: 'putih', kad: 'biru', kopi: 'coklat', teh: 'coklat' };

/**
 * Every grammar word of the drill with its ledger row (for the tests and the report). Each is a core row at chapter 5 or earlier.
 */
export const WORDS: Record<string, string[]> = {
  ini: ['L-0985'], itu: ['L-0986'], tidak: ['L-0030'], tak: ['L-0030'], bukan: ['L-0130'], ya: ['L-0029'], yang: ['L-0212'], atau: ['L-0214'],
  mahu: ['L-0213'], nak: ['L-0213'], saya: ['L-0036'], awak: ['L-0038'], encik: ['L-0031'], rasa: ['L-0209'], bagaimana: ['L-0210'], apa: ['L-0010'],
  warna: ['L-0225'], berapa: ['L-0116'], 'hari ini': ['L-0169'], sentimeter: ['L-0152'], meter: ['L-0152'], kilo: ['L-0153'], sikit: ['L-0216'],
};

// ---------------------------------------------------------------- pictures and claims

export type Pole = 0 | 1;

/** What a question or an option shows: a picture, or Malay text. */
export type SifatShown =
  /** One thing in its colour (or its typical colour), with a swatch when the colour is the point. */
  | { kind: 'obj'; noun: string; colour: string; swatch?: boolean }
  /** A colour on its own. */
  | { kind: 'swatch'; colour: string }
  /** Two of a thing side by side on one baseline: side `big` has pole 0; `mark` is the one the hand points at («ini»). */
  | { kind: 'pair'; pair: string; noun: string; big: 0 | 1; mark: 0 | 1 }
  /** A drink (or the day) with a thermometer, steam or ice. */
  | { kind: 'temp'; noun: string; t: Temp }
  /** A food with the cue of its taste. */
  | { kind: 'taste'; food: string; taste: string }
  /** A face with a body cue; `who: 'dia'` puts an arrow on it («Dia rasa …»), a plain face is the speaker's. */
  | { kind: 'face'; feel: string; who?: 'dia' }
  /** Two kinds of a thing, one ticked (the one chosen). */
  | { kind: 'choice'; noun: string; opts: [string, string]; pick: 0 | 1 }
  /** Chapter 6: two or three of a thing in a row (`items` in display order: colours, besar / kecil or panas / sejuk), one ticked. */
  | { kind: 'which'; noun: string; items: string[]; pick: number }
  | { kind: 'ms'; text: string };

/** What a sentence says, whatever its wording. */
export type Sem =
  /** «Rumah ini merah.» */
  | { rel: 'colour'; noun: string; colour: string }
  /** «Rumah ini besar.», «Rumah itu kecil.», «Ini berat.», «Ais sedikit.»; with `neg`: «Rumah ini tidak besar.» */
  | { rel: 'size'; pair: string; noun: string; pole: Pole; ref: 'ini' | 'itu'; neg?: boolean }
  /** «Kopi ini panas.», «Hari ini panas.»; with `neg`: «Kopi ini tidak panas.» */
  | { rel: 'temp'; noun: string; t: Temp; neg?: boolean }
  /** «Ini rumah merah.», «Ini kopi panas.», «Ini rumah besar.»: the adjective inside a noun phrase. */
  | { rel: 'phrase'; noun: string; colour?: string; t?: Temp; pair?: string; pole?: Pole }
  /** «Ini bukan epal. Ini mangga.» */
  | { rel: 'is'; not: string; is: string }
  /** «Saya mahu epal yang merah.» */
  | { rel: 'want'; noun: string; attr: string }
  /** «Kopi ini pahit.» */
  | { rel: 'taste'; food: string; taste: string }
  /** «Saya rasa penat.», «Dia rasa gembira.» (`who: 'dia'`) */
  | { rel: 'feel'; feel: string; who?: 'dia' }
  /** Chapter 6, the answer to «Yang mana merah?» / «Awak mahu yang mana?»: «Yang merah.» (the ticked one is red) */
  | { rel: 'which'; noun: string; items: string[]; attr: string };

export type Claim = Sem;

/** The pole of the item a size claim is about: «ini» is the one pointed at, «itu» the other. */
const poleAt = (s: { big: 0 | 1; mark: 0 | 1 }, ref: 'ini' | 'itu'): Pole => {
  const item = ref === 'ini' ? s.mark : ((1 - s.mark) as 0 | 1);
  return item === s.big ? 0 : 1;
};

/** Is a claim true of a picture? Only the picture's own kind of claim can be. */
export function holds(c: Sem, shown: SifatShown): boolean {
  switch (c.rel) {
    case 'colour':
      return shown.kind === 'obj' && shown.noun === c.noun && shown.colour === c.colour;
    case 'size': {
      if (shown.kind !== 'pair' || shown.pair !== c.pair || shown.noun !== c.noun) return false;
      const p = poleAt(shown, c.ref);
      return c.neg ? p !== c.pole : p === c.pole;
    }
    case 'temp':
      return shown.kind === 'temp' && shown.noun === c.noun && (c.neg ? shown.t !== c.t : shown.t === c.t);
    case 'phrase':
      if (c.colour) return shown.kind === 'obj' && shown.noun === c.noun && shown.colour === c.colour;
      if (c.t) return shown.kind === 'temp' && shown.noun === c.noun && shown.t === c.t;
      return shown.kind === 'pair' && shown.pair === c.pair && shown.noun === c.noun && poleAt(shown, 'ini') === c.pole;
    case 'is':
      return shown.kind === 'obj' && shown.noun === c.is && c.not !== c.is;
    case 'want':
      return shown.kind === 'choice' && shown.noun === c.noun && shown.opts[shown.pick] === c.attr;
    case 'taste':
      return shown.kind === 'taste' && shown.food === c.food && shown.taste === c.taste;
    case 'feel':
      return shown.kind === 'face' && shown.feel === c.feel && (shown.who ?? 'saya') === (c.who ?? 'saya');
    case 'which':
      // «Yang merah.» says the ticked one is red, whatever the thing is.
      return shown.kind === 'which' && shown.items[shown.pick] === c.attr;
  }
}

// ---------------------------------------------------------------- wordings

export interface FSentence {
  part: SifatPart;
  claim: Claim;
  reading: Reading;
  en: string;
  ja: string;
}

/** A sentence's wordings: the one it shows (text), labelled others (variants), and others a build may say (silent). */
export interface Forms { reading: Reading; silent: string[] }

/** «Rumah ini» / «Rumah itu» / «Ini» / «Hari ini»: how a sentence names its thing. */
function subjectMs(n: string, ref: 'ini' | 'itu', P?: Pair): string {
  if (P?.subj === 'pronoun') return cap(ref);
  if (n === 'hari') return 'Hari ini';
  return `${cap(nounOf(n).ms)} ${ref}`;
}
/** Swap in the equal other colour word («oren» → «jingga»). */
const withAlt = (text: string, ms: string, alt: string | undefined, label: 'also'): Reading['variants'] => (alt ? [{ text: text.replace(new RegExp(`\\b${ms}\\b`), alt), label }] : []);

/** The wordings of a claim. */
export function formsOf(c: Claim): Forms {
  switch (c.rel) {
    case 'colour': {
      const w = colourWords(c.colour);
      const text = `${subjectMs(c.noun, 'ini')} ${w.ms}.`;
      return { reading: reading(text, withAlt(text, w.ms, w.alt, 'also')), silent: [`Warna ${nounOf(c.noun).ms} ini ${w.ms}.`] };
    }
    case 'size': {
      const P = pairOf(c.pair);
      const word = P.poles[c.pole].ms;
      if (P.subj === 'phrase') {
        const text = `${cap(nounOf(c.noun).ms)} ${word}.`;
        return { reading: reading(text, word === 'sedikit' ? [{ text: text.replace('sedikit', 'sikit'), label: 'spoken' }] : []), silent: [] };
      }
      const text = `${subjectMs(c.noun, c.ref, P)} ${c.neg ? 'tidak ' : ''}${word}.`;
      return { reading: reading(text, c.neg ? [{ text: text.replace(' tidak ', ' tak '), label: 'spoken' }] : []), silent: [] };
    }
    case 'temp': {
      const text = `${subjectMs(c.noun, 'ini')} ${c.neg ? 'tidak ' : ''}${TEMPS[c.t].ms}.`;
      return { reading: reading(text, c.neg ? [{ text: text.replace(' tidak ', ' tak '), label: 'spoken' }] : []), silent: [] };
    }
    case 'phrase': {
      const N = nounOf(c.noun).ms;
      if (c.colour) {
        const w = colourWords(c.colour);
        const text = `Ini ${N} ${w.ms}.`;
        return { reading: reading(text, withAlt(text, w.ms, w.alt, 'also')), silent: [] };
      }
      if (c.t) return { reading: reading(`Ini ${N} ${TEMPS[c.t].ms}.`), silent: [] };
      return { reading: reading(`Ini ${N} ${pairOf(c.pair!).poles[c.pole!].ms}.`), silent: [] };
    }
    case 'is':
      return { reading: reading(`Ini bukan ${nounOf(c.not).ms}. Ini ${nounOf(c.is).ms}.`), silent: [] };
    case 'want': {
      const a = attrMs(c.attr);
      const text = `Saya mahu ${nounOf(c.noun).ms} yang ${a}.`;
      const alt = attrAlt(c.attr);
      return {
        reading: reading(text, [{ text: text.replace('mahu', 'nak'), label: 'spoken' }, ...withAlt(text, a, alt, 'also')]),
        silent: [`Saya mahu yang ${a}.`, `Yang ${a}.`],
      };
    }
    case 'taste':
      return { reading: reading(`${cap(nounOf(c.food).ms)} ini ${tasteOf(c.taste).ms}.`), silent: [] };
    case 'feel': {
      const w = c.who === 'dia' ? 'Dia' : 'Saya';
      return { reading: reading(`${w} rasa ${feelOf(c.feel).ms}.`), silent: [`${w} ${feelOf(c.feel).ms}.`] };
    }
    case 'which': {
      const a = attrMs(c.attr);
      const text = `Yang ${a}.`;
      return { reading: reading(text, withAlt(text, a, attrAlt(c.attr), 'also')), silent: [] };
    }
  }
}
export const claimReading = (c: Claim): Reading => formsOf(c).reading;
/** Every accepted wording of a claim (shown and silent). */
export const allForms = (c: Claim): string[] => {
  const f = formsOf(c);
  return [...accepted(f.reading), ...f.silent];
};

/** "This house", "These noodles", "This one", "That person". */
function enSubject(n: string, ref: 'ini' | 'itu', P?: Pair): { s: string; be: string } {
  if (P?.subj === 'pronoun') return { s: ref === 'ini' ? 'This one' : 'That one', be: 'is' };
  if (n === 'hari') return { s: "It", be: 'is' };
  const N = nounOf(n);
  const det = N.plural ? (ref === 'ini' ? 'These' : 'Those') : ref === 'ini' ? 'This' : 'That';
  return { s: `${det} ${N.en}`, be: N.plural ? 'are' : 'is' };
}
const article = (word: string, N: Noun): string => (N.article ? (/^[aeiou]/i.test(word) ? 'an ' : 'a ') : '');
const jaThis = (n: string, ref: 'ini' | 'itu') => `${ref === 'ini' ? 'この' : 'あの'}${nounOf(n).ja}は`;

/** English and Japanese meanings of a claim (drafts). */
export function claimMeaning(c: Claim): { en: string; ja: string } {
  switch (c.rel) {
    case 'colour': {
      const S = enSubject(c.noun, 'ini');
      const C = colourOf(c.colour);
      return { en: `${S.s} ${S.be} ${C.en}.`, ja: `${jaThis(c.noun, 'ini')}${C.ja.pred}。` };
    }
    case 'size': {
      const P = pairOf(c.pair);
      const a = P.poles[c.pole];
      const N = nounOf_(c.noun);
      if (P.subj === 'phrase') return { en: `${cap(a.en)} ${N.en}, please.`, ja: `${N.ja}${a.ja.pred}。` };
      const S = enSubject(c.noun, c.ref, P);
      const ja = P.subj === 'pronoun' ? `${c.ref === 'ini' ? 'これ' : 'あれ'}は${c.neg ? a.ja.neg : a.ja.pred}。` : `${jaThis(c.noun, c.ref)}${c.neg ? a.ja.neg : a.ja.pred}。`;
      return { en: `${S.s} ${S.be}${c.neg ? "n't" : ''} ${a.en}.`, ja };
    }
    case 'temp': {
      const T = TEMPS[c.t];
      if (c.noun === 'hari') return { en: `It${c.neg ? " isn't" : "'s"} ${T.en} today.`, ja: `今日は${c.neg ? T.ja.dayNeg : T.ja.day}。` };
      const S = enSubject(c.noun, 'ini');
      return { en: `${S.s} ${S.be}${c.neg ? "n't" : ''} ${T.en}.`, ja: `${jaThis(c.noun, 'ini')}${c.neg ? T.ja.drinkNeg : T.ja.drink}。` };
    }
    case 'phrase': {
      const N = nounOf(c.noun);
      const word = c.colour ? colourOf(c.colour).en : c.t ? TEMPS[c.t].en : pairOf(c.pair!).poles[c.pole!].en;
      const jaAttr = c.colour ? colourOf(c.colour).ja.attr : c.t ? TEMPS[c.t].ja.attr : pairOf(c.pair!).poles[c.pole!].ja.attr;
      return { en: `${N.plural ? 'These are' : 'This is'} ${article(word, N)}${word} ${N.en}.`, ja: `これは${jaAttr}${N.ja}です。` };
    }
    case 'is': {
      const X = nounOf(c.not);
      const Y = nounOf(c.is);
      return { en: `This isn't ${X.article ? X.article + ' ' : ''}${X.en}. It's ${Y.article ? Y.article + ' ' : ''}${Y.en}.`, ja: `これは${X.ja}ではありません。${Y.ja}です。` };
    }
    case 'want': {
      const N = nounOf(c.noun);
      return { en: `I want the ${attrEn(c.attr)} ${N.plural ? N.en : N.en}.`, ja: `${attrJa(c.attr)}${N.ja}がほしいです。` };
    }
    case 'taste': {
      const S = enSubject(c.food, 'ini');
      const T = tasteOf(c.taste);
      return { en: `${S.s} ${S.be} ${T.en}.`, ja: `${jaThis(c.food, 'ini')}${T.ja}。` };
    }
    case 'feel': {
      const F = feelOf(c.feel);
      if (c.who === 'dia') return { en: `He or she feels ${F.en}.`, ja: `あの人は${F.ja}。` };
      return { en: `I feel ${F.en}.`, ja: `${F.ja}。` };
    }
    case 'which':
      return { en: `The ${attrEn(c.attr)} one.`, ja: `${attrJa(c.attr)}のです。`.replace(/のの/, 'の') };
  }
}

/** The Japanese predicate of an attribute: 赤いです, 大きいです, 熱いです (for «どれが赤いですか»). */
const attrPredJa = (a: string): string => {
  if (attrKind(a) === 'colour') return colourOf(a).ja.pred;
  if (attrKind(a) === 'size') return A[a as 'besar' | 'kecil'].ja.pred;
  return TEMPS[a as Temp].ja.drink;
};
/** «Yang mana merah?» "Which one is red?": the question a chapter 6 «yang» answer replies to. */
export function claimAsk(c: Extract<Claim, { rel: 'which' }>): { ms: string; en: string; ja: string } {
  return { ms: `Yang mana ${attrMs(c.attr)}?`, en: `Which one is ${attrEn(c.attr)}?`, ja: `どれが${attrPredJa(c.attr)}か。` };
}
/** «Awak mahu yang mana?» "Which one do you want?": the reply question of chapter 6 (the picture shows the one ticked). */
export const MANA_REPLY = { ms: 'Awak mahu yang mana?', en: 'Which one do you want?', ja: 'どれがほしいですか。' };
/** Nouns of the pronoun pairs (a box, a road) are drawn, not said. */
function nounOf_(id: string): Noun {
  if (id === 'kotak') return { id, ms: '', ledger: [], en: 'box', article: 'a', ja: '箱' };
  if (id === 'jalan') return { id, ms: '', ledger: [], en: 'road', article: 'a', ja: '道' };
  return nounOf(id);
}

/** A yes/no question about a size or temperature: «Rumah ini besar?» "Is this house big?" この家は大きいですか。 */
export function yesNo(c: Extract<Claim, { rel: 'size' } | { rel: 'temp' }>): { ms: string; en: string; ja: string } {
  const m = claimMeaning({ ...c, neg: false } as Claim);
  const ja = m.ja.replace(/(です|ました|います)。$/, '$1か。');
  if (c.rel === 'temp') {
    const word = TEMPS[c.t];
    if (c.noun === 'hari') return { ms: `Hari ini ${word.ms}?`, en: `Is it ${word.en} today?`, ja };
    const S = enSubject(c.noun, 'ini');
    return { ms: `${subjectMs(c.noun, 'ini')} ${word.ms}?`, en: `${cap(S.be)} ${S.s[0].toLowerCase() + S.s.slice(1)} ${word.en}?`, ja };
  }
  const P = pairOf(c.pair);
  const S = enSubject(c.noun, c.ref, P);
  return { ms: `${subjectMs(c.noun, c.ref, P)} ${P.poles[c.pole].ms}?`, en: `${cap(S.be)} ${S.s[0].toLowerCase() + S.s.slice(1)} ${P.poles[c.pole].en}?`, ja };
}
const lowFirst = (s: string) => s[0].toLowerCase() + s.slice(1);

export function claimSentence(c: Claim, part: SifatPart): FSentence {
  const m = claimMeaning(c);
  return { part, claim: c, reading: claimReading(c), en: m.en, ja: m.ja };
}

// ---------------------------------------------------------------- every claim of a part

const sizeNouns = (P: Pair) => P.nouns;
/** Pairs drilled inside a noun phrase («Ini rumah besar.»): those with two or more things, so a wrong option can name the other. */
const PHRASE_PAIRS = ['besar', 'panjang', 'harga'];

/** Every claim a part's questions can be about (its true sentences, each in each wording it shows). `level` 6 adds the chapter 6 «Yang mana?» claims. */
export function partClaims(part: SifatPart, level: SifatLevel = 5): Claim[] {
  const out: Claim[] = [];
  switch (part) {
    case 'warna':
      for (const n of COLOUR_NOUNS) for (const colour of NOUN_COLOURS[n]) out.push({ rel: 'colour', noun: n, colour });
      break;
    case 'saiz':
      for (const P of PAIRS) for (const n of sizeNouns(P)) for (const pole of [0, 1] as Pole[]) for (const ref of refsOf(P)) out.push({ rel: 'size', pair: P.id, noun: n, pole, ref });
      break;
    case 'susunan':
      for (const n of COLOUR_NOUNS) for (const colour of NOUN_COLOURS[n]) out.push({ rel: 'phrase', noun: n, colour });
      for (const n of TEMP_NOUNS.filter((x) => x !== 'hari')) for (const t of ['panas', 'sejuk'] as Temp[]) out.push({ rel: 'phrase', noun: n, t });
      for (const id of PHRASE_PAIRS) for (const n of pairOf(id).nouns) for (const pole of [0, 1] as Pole[]) out.push({ rel: 'phrase', noun: n, pair: id, pole });
      break;
    case 'tidak':
      for (const P of PAIRS.filter((x) => x.subj !== 'phrase')) for (const n of P.nouns) for (const pole of [0, 1] as Pole[]) out.push({ rel: 'size', pair: P.id, noun: n, pole, ref: 'ini', neg: true });
      for (const n of TEMP_NOUNS) for (const t of ['panas', 'sejuk'] as Temp[]) out.push({ rel: 'temp', noun: n, t, neg: true });
      for (const g of IS_GROUPS) for (const not of g) for (const is of g) if (not !== is) out.push({ rel: 'is', not, is });
      break;
    case 'yang':
      for (const S of YANG_SETS) for (const attr of S.opts) out.push({ rel: 'want', noun: S.noun, attr });
      if (level >= SIFAT_EXT_CHAPTER) out.push(...manaClaims());
      break;
    case 'rasa':
      for (const f of TASTE_FOODS) for (const taste of FOOD_TASTES[f].drawn) out.push({ rel: 'taste', food: f, taste });
      for (const n of DRINK_NOUNS) for (const t of ['panas', 'sejuk'] as Temp[]) out.push({ rel: 'temp', noun: n, t });
      break;
    case 'perasaan':
      for (const F of FEELS) out.push({ rel: 'feel', feel: F.id }, { rel: 'feel', feel: F.id, who: 'dia' });
      for (const t of DAY_TEMPS) out.push({ rel: 'temp', noun: 'hari', t });
      break;
  }
  return out;
}

/** The chapter 6 claims: every display order of every set, each of its kinds ticked. */
export function manaClaims(): Claim[] {
  return MANA_SETS.flatMap((S) => S.items.map((attr): Claim => ({ rel: 'which', noun: S.noun, items: S.items, attr })));
}

export function partSentences(part: SifatPart, level: SifatLevel = 5): FSentence[] {
  return partClaims(part, level).map((c) => claimSentence(c, part));
}
export function allSentences(level: SifatLevel = 5): FSentence[] {
  return SIFAT_PARTS.flatMap((p) => partSentences(p, level));
}

/**
 * Every claim that could be said about a picture in a part (true or false): the pool the wrong options come from, and the set
 * a built sentence is checked against. Only curated combinations: a thing's own colours, tastes and pairs, the other side of
 * the same pair, and the same word about another thing that has it.
 */
export function claimPool(part: SifatPart, shown: SifatShown): Claim[] {
  const out: Claim[] = [];
  switch (shown.kind) {
    case 'obj':
      if (part === 'tidak') {
        // «bukan»: the thing named, each look-alike named instead.
        const g = groupOf(shown.noun);
        for (const not of g) for (const is of g) if (not !== is) out.push({ rel: 'is', not, is });
        break;
      }
      for (const n of COLOUR_NOUNS) for (const colour of NOUN_COLOURS[n]) {
        // The thing's own colours, and the picture's colour on the other things that come in it.
        if (n !== shown.noun && colour !== shown.colour) continue;
        out.push(part === 'susunan' ? { rel: 'phrase', noun: n, colour } : { rel: 'colour', noun: n, colour });
      }
      break;
    case 'swatch':
      break;
    case 'pair': {
      const P = pairOf(shown.pair);
      // This pair on this thing and on the pair's other things, either pole, «ini» and «itu».
      for (const n of P.nouns) for (const pole of [0, 1] as Pole[]) {
        if (part === 'susunan') { if (PHRASE_PAIRS.includes(P.id)) out.push({ rel: 'phrase', noun: n, pair: P.id, pole }); continue; }
        for (const ref of refsOf(P)) {
          out.push({ rel: 'size', pair: P.id, noun: n, pole, ref });
          if (part === 'tidak' && P.subj !== 'phrase') out.push({ rel: 'size', pair: P.id, noun: n, pole, ref, neg: true });
        }
      }
      break;
    }
    case 'temp':
      for (const n of TEMP_NOUNS) for (const t of ['panas', 'sejuk'] as Temp[]) {
        // A drink and the day are never each other's wrong option (a hot drink says nothing about the day).
        if (n !== shown.noun && (t !== shown.t || (n === 'hari') !== (shown.noun === 'hari'))) continue;
        // The feelings part says the day only as «Hari ini panas.» (chapter 5 has no line for the cold day).
        if (part === 'perasaan' && n === 'hari' && !DAY_TEMPS.includes(t)) continue;
        if (part === 'susunan') { if (n !== 'hari') out.push({ rel: 'phrase', noun: n, t }); continue; }
        out.push({ rel: 'temp', noun: n, t });
        if (part === 'tidak') out.push({ rel: 'temp', noun: n, t, neg: true });
      }
      break;
    case 'taste':
      // The food's own tastes (drawn and plausible), and the picture's taste on the other foods that have it.
      for (const f of TASTE_FOODS) for (const taste of tastesOf(f)) if (f === shown.food || taste === shown.taste) out.push({ rel: 'taste', food: f, taste });
      break;
    case 'face':
      // Each feeling for the speaker and for someone else (the same feeling for the other person is a fair wrong option).
      for (const F of FEELS) if (F.id === shown.feel || !feelsConfusable(F.id, shown.feel)) out.push({ rel: 'feel', feel: F.id }, { rel: 'feel', feel: F.id, who: 'dia' });
      break;
    case 'which':
      // The same row with each of its kinds ticked.
      for (const attr of shown.items) out.push({ rel: 'which', noun: shown.noun, items: shown.items, attr });
      break;
    case 'choice': {
      for (const a of yangAttrs(shown.noun, shown.opts)) out.push({ rel: 'want', noun: shown.noun, attr: a });
      // The chosen kind on another thing that comes in it.
      const chosen = shown.opts[shown.pick];
      for (const S of YANG_SETS) if (S.noun !== shown.noun && S.opts.includes(chosen)) out.push({ rel: 'want', noun: S.noun, attr: chosen });
      break;
    }
    case 'ms':
      break;
  }
  return out;
}

/** Every wording that says something true of the picture (in the part's own words): what a build may say. */
export function trueForms(part: SifatPart, shown: SifatShown): Set<string> {
  const out = new Set<string>();
  for (const c of claimPool(part, shown)) if (holds(c, shown)) for (const f of allForms(c)) out.add(normal(f));
  return out;
}

export const normal = (text: string) => text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');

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
export const shownKey = (s: SifatShown) => JSON.stringify(s);

/** The picture a true claim describes (pairs: the big one on the left, the hand on the one the sentence is about). */
export function pictureFor(c: Claim): SifatShown {
  switch (c.rel) {
    case 'colour': return { kind: 'obj', noun: c.noun, colour: c.colour, swatch: true };
    case 'size': {
      // The big one is drawn on the left. The item the sentence is about has `pole` (the other pole when negated);
      // «ini» is the one the hand points at, «itu» the other.
      const pole = c.neg ? ((1 - c.pole) as Pole) : c.pole;
      const aboutSide: 0 | 1 = pole === 0 ? 0 : 1;
      const mark: 0 | 1 = c.ref === 'ini' ? aboutSide : ((1 - aboutSide) as 0 | 1);
      return { kind: 'pair', pair: c.pair, noun: c.noun, big: 0, mark };
    }
    case 'temp': return { kind: 'temp', noun: c.noun, t: c.neg ? (c.t === 'panas' ? 'sejuk' : 'panas') : c.t };
    case 'phrase':
      if (c.colour) return { kind: 'obj', noun: c.noun, colour: c.colour };
      if (c.t) return { kind: 'temp', noun: c.noun, t: c.t };
      return { kind: 'pair', pair: c.pair!, noun: c.noun, big: 0, mark: c.pole === 0 ? 0 : 1 };
    case 'is': return { kind: 'obj', noun: c.is, colour: TYPICAL[c.is] };
    case 'want': {
      const S = YANG_SETS.find((x) => x.noun === c.noun && x.opts.includes(c.attr))!;
      return { kind: 'choice', noun: c.noun, opts: S.opts, pick: S.opts[0] === c.attr ? 0 : 1 };
    }
    case 'taste': return { kind: 'taste', food: c.food, taste: c.taste };
    case 'feel': return c.who === 'dia' ? { kind: 'face', feel: c.feel, who: 'dia' } : { kind: 'face', feel: c.feel };
    case 'which': return { kind: 'which', noun: c.noun, items: c.items, pick: c.items.indexOf(c.attr) };
  }
}

/** Is a picture one the drill draws (a curated colour, pair, taste, choice …)? Nothing else is ever offered. */
export function curatedPicture(s: SifatShown): boolean {
  switch (s.kind) {
    case 'obj': return colourPlausible(s.noun, s.colour) || (TYPICAL[s.noun] === s.colour && IS_GROUPS.some((g) => g.includes(s.noun)));
    case 'swatch': return COLOURS.some((c) => c.id === s.colour);
    case 'pair': return PAIRS.some((P) => P.id === s.pair && P.nouns.includes(s.noun));
    case 'temp': return TEMP_NOUNS.includes(s.noun);
    case 'taste': return !!FOOD_TASTES[s.food]?.drawn.includes(s.taste);
    case 'face': return FEELS.some((f) => f.id === s.feel) && (s.who === undefined || s.who === 'dia');
    case 'which': return MANA_KEYS.has(manaKey(s)) && s.pick >= 0 && s.pick < s.items.length;
    case 'choice': return YANG_SETS.some((S) => S.noun === s.noun && S.opts[0] === s.opts[0] && S.opts[1] === s.opts[1]);
    case 'ms': return false;
  }
}

/** Wrong pictures for a claim: the same thing the other way (other colour, other side pointed at, other taste), then another thing. */
export function wrongPictures(c: Claim, rng: Rng): SifatShown[] {
  const out: SifatShown[] = [];
  const add = (s: SifatShown) => {
    if (curatedPicture(s) && !holds(c, s) && !out.some((o) => shownKey(o) === shownKey(s))) out.push(s);
  };
  switch (c.rel) {
    case 'colour':
      for (const col of shuffled(rng, NOUN_COLOURS[c.noun])) add({ kind: 'obj', noun: c.noun, colour: col, swatch: true });
      for (const n of shuffled(rng, COLOUR_NOUNS)) if (colourPlausible(n, c.colour)) add({ kind: 'obj', noun: n, colour: c.colour, swatch: true });
      break;
    case 'size':
    case 'phrase': {
      if (c.rel === 'phrase' && c.colour) {
        for (const col of shuffled(rng, NOUN_COLOURS[c.noun])) add({ kind: 'obj', noun: c.noun, colour: col });
        for (const n of shuffled(rng, COLOUR_NOUNS)) if (colourPlausible(n, c.colour)) add({ kind: 'obj', noun: n, colour: c.colour });
        break;
      }
      if (c.rel === 'phrase' && c.t) {
        add({ kind: 'temp', noun: c.noun, t: c.t === 'panas' ? 'sejuk' : 'panas' });
        for (const n of shuffled(rng, TEMP_NOUNS.filter((x) => x !== 'hari'))) add({ kind: 'temp', noun: n, t: c.t });
        break;
      }
      const right = pictureFor(c) as Extract<SifatShown, { kind: 'pair' }>;
      // The same pair with the hand on the other one, then the same pair on another of its things.
      add({ ...right, mark: (1 - right.mark) as 0 | 1 });
      for (const n of shuffled(rng, pairOf(right.pair).nouns)) add({ ...right, noun: n });
      for (const n of shuffled(rng, pairOf(right.pair).nouns)) add({ ...right, noun: n, mark: (1 - right.mark) as 0 | 1 });
      // Then, for a pair with one thing: another thing at the other end. A sentence that names its thing («Orang ini tinggi»)
      // is false of any other pair whose things differ; a pronoun sentence («Ini berat») is shown on a big or small thing
      // at the other end (a big house for «Ini ringan», a small apple for «Ini berat»), never on a pair that could read as true.
      if (c.rel === 'size' && pairOf(right.pair).subj === 'pronoun') {
        const itemPole = c.neg ? 1 - c.pole : c.pole;
        const aboutSide: 0 | 1 = itemPole === 0 ? 1 : 0;
        const mark: 0 | 1 = c.ref === 'ini' ? aboutSide : ((1 - aboutSide) as 0 | 1);
        for (const n of shuffled(rng, pairOf('besar').nouns)) add({ kind: 'pair', pair: 'besar', noun: n, big: 0, mark });
      } else {
        const others = shuffled(rng, PAIRS.filter((P) => P.subj === 'noun' && !P.nouns.includes(right.noun)));
        for (const P of others) add({ kind: 'pair', pair: P.id, noun: pick(rng, P.nouns), big: 0, mark: right.mark });
      }
      break;
    }
    case 'temp': {
      // The same drink the other way, then another drink. The day is only ever shown against itself, so a claim about
      // the day has one wrong picture and is not asked as a pick question (see `question`).
      const drinks = shuffled(rng, TEMP_NOUNS.filter((n) => n !== 'hari' && c.noun !== 'hari'));
      const other: Temp = c.t === 'panas' ? 'sejuk' : 'panas';
      add({ kind: 'temp', noun: c.noun, t: c.neg ? c.t : other });
      for (const n of drinks) add({ kind: 'temp', noun: n, t: c.neg ? other : c.t });
      for (const n of drinks) add({ kind: 'temp', noun: n, t: c.neg ? c.t : other });
      break;
    }
    case 'is':
      for (const n of shuffled(rng, groupOf(c.is))) add({ kind: 'obj', noun: n, colour: TYPICAL[n] });
      break;
    case 'want': {
      const right = pictureFor(c) as Extract<SifatShown, { kind: 'choice' }>;
      add({ ...right, pick: (1 - right.pick) as 0 | 1 });
      for (const S of shuffled(rng, YANG_SETS)) if (S.noun !== c.noun && attrKind(S.opts[0]) === attrKind(c.attr)) add({ kind: 'choice', noun: S.noun, opts: S.opts, pick: S.opts.includes(c.attr) ? (S.opts[0] === c.attr ? 0 : 1) : 0 });
      for (const S of shuffled(rng, YANG_SETS)) if (S.noun !== c.noun) add({ kind: 'choice', noun: S.noun, opts: S.opts, pick: 0 });
      break;
    }
    case 'taste':
      for (const t of shuffled(rng, FOOD_TASTES[c.food].drawn)) add({ kind: 'taste', food: c.food, taste: t });
      for (const f of shuffled(rng, TASTE_FOODS)) if (FOOD_TASTES[f].drawn.includes(c.taste)) add({ kind: 'taste', food: f, taste: c.taste });
      for (const f of shuffled(rng, TASTE_FOODS)) for (const t of FOOD_TASTES[f].drawn) add({ kind: 'taste', food: f, taste: t });
      break;
    case 'feel': {
      // Other feelings for the same person (never one the face could be read as), and the same feeling for the other person.
      const dia = c.who === 'dia';
      const face = (feel: string, who: 'saya' | 'dia'): SifatShown => (who === 'dia' ? { kind: 'face', feel, who: 'dia' } : { kind: 'face', feel });
      const others = shuffled(rng, FEELS.filter((F) => !feelsConfusable(F.id, c.feel)));
      for (const x of shuffled(rng, [face(c.feel, dia ? 'saya' : 'dia'), ...others.slice(0, 2).map((F) => face(F.id, dia ? 'dia' : 'saya'))])) add(x);
      for (const F of others) add(face(F.id, dia ? 'dia' : 'saya'));
      break;
    }
    case 'which': {
      // The same row with the tick on another one, then another thing's row ticked on something else.
      const right = pictureFor(c) as Extract<SifatShown, { kind: 'which' }>;
      for (const k of shuffled(rng, right.items.map((_, i) => i))) add({ ...right, pick: k });
      for (const S of shuffled(rng, MANA_SETS)) {
        if (attrKind(S.items[0]) !== attrKind(c.attr)) continue;
        const ks = S.items.map((_, i) => i).filter((i) => S.items[i] !== c.attr);
        if (ks.length) add({ kind: 'which', noun: S.noun, items: S.items, pick: pick(rng, ks) });
      }
      break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- the explorer

export interface ExplorerSays {
  /** The part's sentence for the picture. */
  main: FSentence;
  /** A question the sentence answers («Apa warna rumah ini? Merah.», «Bagaimana rasa kopi ini? Pahit.»). */
  ask?: { ms: string; answer: Reading; en: string; ja: string };
  /** Other questions the same picture answers (chapter 6: «Yang mana merah?» and «Awak mahu yang mana?»). */
  more?: Array<{ ms: string; answer: Reading; en: string; ja: string }>;
  /** An i18n key: a note on the picture. */
  note?: string;
  /** Other true sentences about the same picture. */
  also: FSentence[];
}

/** The explorer's settings: which picture the learner has put together. */
export type ExplorerPick =
  | { kind: 'colour'; noun: string; colour: string }
  | { kind: 'size'; pair: string; noun: string; mark: 0 | 1 }
  | { kind: 'phrase'; mode: 'colour' | 'temp' | 'size'; noun: string; colour?: string; t?: Temp; pair?: string; pole?: Pole }
  | { kind: 'neg'; pair: string; noun: string; mark: 0 | 1 }
  | { kind: 'negtemp'; noun: string; t: Temp }
  | { kind: 'is'; is: string; not: string }
  | { kind: 'choice'; set: number; pick: 0 | 1 }
  | { kind: 'taste'; food: string; taste: string }
  | { kind: 'feel'; feel: string; who?: 'dia' }
  | { kind: 'temp'; noun: string; t: Temp }
  /** Chapter 6: set `set` of MANA_BASE with the `pick`th ticked. */
  | { kind: 'which'; set: number; pick: number };

export function explorerPicture(p: ExplorerPick): SifatShown {
  switch (p.kind) {
    case 'colour': return { kind: 'obj', noun: p.noun, colour: p.colour, swatch: true };
    case 'size':
    case 'neg': return { kind: 'pair', pair: p.pair, noun: p.noun, big: 0, mark: p.mark };
    case 'phrase':
      if (p.mode === 'colour') return { kind: 'obj', noun: p.noun, colour: p.colour! };
      if (p.mode === 'temp') return { kind: 'temp', noun: p.noun, t: p.t! };
      return { kind: 'pair', pair: p.pair!, noun: p.noun, big: 0, mark: p.pole === 0 ? 0 : 1 };
    case 'negtemp':
    case 'temp': return { kind: 'temp', noun: p.noun, t: p.t };
    case 'is': return { kind: 'obj', noun: p.is, colour: TYPICAL[p.is] };
    case 'choice': return { kind: 'choice', noun: YANG_SETS[p.set].noun, opts: YANG_SETS[p.set].opts, pick: p.pick };
    case 'taste': return { kind: 'taste', food: p.food, taste: p.taste };
    case 'feel': return p.who === 'dia' ? { kind: 'face', feel: p.feel, who: 'dia' } : { kind: 'face', feel: p.feel };
    case 'which': return { kind: 'which', noun: MANA_BASE[p.set].noun, items: MANA_BASE[p.set].items, pick: p.pick };
  }
}

/** «Apa warna rumah ini?» → «Merah.» (with «Oren.» for «Jingga.»). */
const colourAnswer = (colour: string): Reading => {
  const w = colourWords(colour);
  return reading(`${cap(w.ms)}.`, w.alt ? [{ text: `${cap(w.alt)}.`, label: 'also' }] : []);
};
/** «Dua puluh lima sentimeter.» */
const measureText = (n: number, unit: string) => `${cap(numberToWords(n))} ${unit}.`;

/** What the explorer says about the picture the learner has set. Pure, so the guard reads every string it can say. */
export function explorerSays(part: SifatPart, p: ExplorerPick): ExplorerSays {
  const said = (c: Claim) => claimSentence(c, part);
  switch (p.kind) {
    case 'colour': {
      const c: Claim = { rel: 'colour', noun: p.noun, colour: p.colour };
      const N = nounOf(p.noun);
      return {
        main: said(c),
        ask: { ms: `Apa warna ${N.ms} ini?`, answer: colourAnswer(p.colour), en: `What colour is this ${N.en}?`, ja: `この${N.ja}は何色ですか。` },
        also: [said({ rel: 'phrase', noun: p.noun, colour: p.colour })],
      };
    }
    case 'size': {
      const P = pairOf(p.pair);
      const pic = explorerPicture(p) as Extract<SifatShown, { kind: 'pair' }>;
      const mine = poleAt(pic, 'ini');
      const c: Claim = { rel: 'size', pair: p.pair, noun: p.noun, pole: mine, ref: 'ini' };
      const also = P.subj === 'phrase' ? [] : [said({ rel: 'size', pair: p.pair, noun: p.noun, pole: (1 - mine) as Pole, ref: 'itu' })];
      const M = P.measure;
      const ask = M
        ? (() => {
            const v = M.values[p.noun][mine];
            const q = P.subj === 'pronoun' ? `Berapa ${M.word} ini?` : `Berapa ${M.word} ${nounOf(p.noun).ms} ini?`;
            const N = nounOf_(p.noun);
            return { ms: q, answer: reading(measureText(v, M.unit)), en: `How ${M.word === 'berat' ? 'heavy' : M.word === 'lebar' ? 'wide' : M.word === 'tinggi' ? 'tall' : 'long'} is ${P.subj === 'pronoun' ? 'this one' : 'this ' + N.en}?`, ja: `${P.subj === 'pronoun' ? 'これ' : 'この' + N.ja}の${M.word === 'berat' ? '重さ' : M.word === 'lebar' ? '幅' : M.word === 'tinggi' ? '高さ' : '長さ'}はどのくらいですか。` };
          })()
        : undefined;
      return { main: said(c), ask, note: P.note, also };
    }
    case 'phrase': {
      const c: Claim = p.mode === 'colour' ? { rel: 'phrase', noun: p.noun, colour: p.colour } : p.mode === 'temp' ? { rel: 'phrase', noun: p.noun, t: p.t } : { rel: 'phrase', noun: p.noun, pair: p.pair, pole: p.pole };
      const sentence: Claim = p.mode === 'colour' ? { rel: 'colour', noun: p.noun, colour: p.colour! } : p.mode === 'temp' ? { rel: 'temp', noun: p.noun, t: p.t! } : { rel: 'size', pair: p.pair!, noun: p.noun, pole: p.pole!, ref: 'ini' };
      return { main: said(c), note: 'sifat.note.order', also: [said(sentence)] };
    }
    case 'neg': {
      const P = pairOf(p.pair);
      const pic = explorerPicture(p) as Extract<SifatShown, { kind: 'pair' }>;
      const mine = poleAt(pic, 'ini');
      const c: Claim = { rel: 'size', pair: p.pair, noun: p.noun, pole: (1 - mine) as Pole, ref: 'ini', neg: true };
      const q = yesNo({ rel: 'size', pair: p.pair, noun: p.noun, pole: (1 - mine) as Pole, ref: 'ini' });
      const ans = `Tidak, ${lowFirst(subjectMs(p.noun, 'ini', P))} ${P.poles[mine].ms}.`;
      return {
        main: said(c),
        ask: { ms: q.ms, answer: reading(ans, [{ text: ans.replace(/^Tidak/, 'Tak'), label: 'spoken' }]), en: q.en, ja: q.ja },
        note: 'sifat.note.tidak',
        also: [said({ rel: 'size', pair: p.pair, noun: p.noun, pole: mine, ref: 'ini' })],
      };
    }
    case 'negtemp': {
      const other: Temp = p.t === 'panas' ? 'sejuk' : 'panas';
      const c: Claim = { rel: 'temp', noun: p.noun, t: other, neg: true };
      return { main: said(c), note: 'sifat.note.tidak', also: [said({ rel: 'temp', noun: p.noun, t: p.t })] };
    }
    case 'is': {
      const c: Claim = { rel: 'is', not: p.not, is: p.is };
      const X = nounOf(p.not);
      return {
        main: said(c),
        ask: { ms: `Ini ${X.ms}?`, answer: reading(`Bukan. Ini ${nounOf(p.is).ms}.`), en: `Is this ${X.article ? X.article + ' ' : ''}${X.en}?`, ja: `これは${X.ja}ですか。` },
        note: 'sifat.note.bukan',
        also: [],
      };
    }
    case 'choice': {
      const S = YANG_SETS[p.set];
      const attr = S.opts[p.pick];
      const c: Claim = { rel: 'want', noun: S.noun, attr };
      const q = yangQuestion(S.noun, S.opts);
      return { main: said(c), ask: { ms: q.ms, answer: reading(`Yang ${attrMs(attr)}.`, attrAlt(attr) ? [{ text: `Yang ${attrAlt(attr)}.`, label: 'also' }] : []), en: q.en, ja: q.ja }, also: [] };
    }
    case 'taste': {
      const N = nounOf(p.food);
      return {
        main: said({ rel: 'taste', food: p.food, taste: p.taste }),
        ask: { ms: `Bagaimana rasa ${N.ms} ini?`, answer: reading(`${cap(tasteOf(p.taste).ms)}.`), en: `How does this ${N.en} taste?`, ja: `この${N.ja}の味はどうですか。` },
        also: [],
      };
    }
    case 'feel': {
      const F = feelOf(p.feel);
      if (p.who === 'dia')
        return {
          main: said({ rel: 'feel', feel: p.feel, who: 'dia' }),
          ask: { ms: 'Dia rasa bagaimana?', answer: reading(`Dia rasa ${F.ms}.`), en: 'How does he or she feel?', ja: 'あの人の気分はどうですか。' },
          note: 'sifat.note.dia',
          also: [],
        };
      return {
        main: said({ rel: 'feel', feel: p.feel }),
        ask: { ms: 'Encik rasa bagaimana hari ini?', answer: reading(`Saya rasa ${F.ms}.`), en: 'How do you feel today?', ja: '今日の気分はどうですか。' },
        also: [],
      };
    }
    case 'temp':
      return { main: said({ rel: 'temp', noun: p.noun, t: p.t }), also: [] };
    case 'which': {
      const S = MANA_BASE[p.set];
      const c: Extract<Claim, { rel: 'which' }> = { rel: 'which', noun: S.noun, items: S.items, attr: S.items[p.pick] };
      const q = claimAsk(c);
      const answer = claimReading(c);
      return {
        main: said(c),
        ask: { ms: q.ms, answer, en: q.en, ja: q.ja },
        more: [{ ms: MANA_REPLY.ms, answer, en: MANA_REPLY.en, ja: MANA_REPLY.ja }],
        note: 'sifat.note.mana',
        also: [],
      };
    }
  }
}

/** The explorer's starting picture per part (the Guru examples). */
export function explorerStart(part: SifatPart): ExplorerPick {
  switch (part) {
    case 'warna': return { kind: 'colour', noun: 'rumah', colour: 'merah' };
    case 'saiz': return { kind: 'size', pair: 'besar', noun: 'rumah', mark: 0 };
    case 'susunan': return { kind: 'phrase', mode: 'colour', noun: 'rumah', colour: 'merah' };
    case 'tidak': return { kind: 'neg', pair: 'besar', noun: 'rumah', mark: 1 };
    case 'yang': return { kind: 'choice', set: 2, pick: 0 };
    case 'rasa': return { kind: 'taste', food: 'kopi', taste: 'pahit' };
    case 'perasaan': return { kind: 'feel', feel: 'penat' };
  }
}

/** The sets the chapter 6 explorer offers: each set once, in its base order. */
export const MANA_BASE_SETS: ManaSet[] = MANA_BASE;

/** Every pick the explorer allows in a part (`level` 6 adds the chapter 6 pictures of «yang»). */
export function explorerPicks(part: SifatPart, level: SifatLevel = 5): ExplorerPick[] {
  const out: ExplorerPick[] = [];
  switch (part) {
    case 'warna':
      for (const n of COLOUR_NOUNS) for (const colour of NOUN_COLOURS[n]) out.push({ kind: 'colour', noun: n, colour });
      break;
    case 'saiz':
      for (const P of PAIRS) for (const n of P.nouns) for (const mark of [0, 1] as const) out.push({ kind: 'size', pair: P.id, noun: n, mark });
      break;
    case 'susunan':
      for (const n of COLOUR_NOUNS) for (const colour of NOUN_COLOURS[n]) out.push({ kind: 'phrase', mode: 'colour', noun: n, colour });
      for (const n of TEMP_NOUNS.filter((x) => x !== 'hari')) for (const t of ['panas', 'sejuk'] as Temp[]) out.push({ kind: 'phrase', mode: 'temp', noun: n, t });
      for (const id of PHRASE_PAIRS) for (const n of pairOf(id).nouns) for (const pole of [0, 1] as Pole[]) out.push({ kind: 'phrase', mode: 'size', noun: n, pair: id, pole });
      break;
    case 'tidak':
      for (const P of PAIRS.filter((x) => x.subj !== 'phrase')) for (const n of P.nouns) for (const mark of [0, 1] as const) out.push({ kind: 'neg', pair: P.id, noun: n, mark });
      for (const n of TEMP_NOUNS) for (const t of ['panas', 'sejuk'] as Temp[]) out.push({ kind: 'negtemp', noun: n, t });
      for (const g of IS_GROUPS) for (const is of g) for (const not of g) if (is !== not) out.push({ kind: 'is', is, not });
      break;
    case 'yang':
      YANG_SETS.forEach((_, set) => { for (const p of [0, 1] as const) out.push({ kind: 'choice', set, pick: p }); });
      if (level >= SIFAT_EXT_CHAPTER) MANA_BASE.forEach((S, set) => S.items.forEach((_, pick) => out.push({ kind: 'which', set, pick })));
      break;
    case 'rasa':
      for (const f of TASTE_FOODS) for (const taste of FOOD_TASTES[f].drawn) out.push({ kind: 'taste', food: f, taste });
      for (const n of DRINK_NOUNS) for (const t of ['panas', 'sejuk'] as Temp[]) out.push({ kind: 'temp', noun: n, t });
      break;
    case 'perasaan':
      for (const F of FEELS) out.push({ kind: 'feel', feel: F.id }, { kind: 'feel', feel: F.id, who: 'dia' });
      for (const t of DAY_TEMPS) out.push({ kind: 'temp', noun: 'hari', t });
      break;
  }
  return out;
}

/** Every string the explorer can say in a part (for the guard), with the label it carries on screen. */
export function explorerStrings(part: SifatPart, level: SifatLevel = 5): Array<{ text: string; label?: string }> {
  const out = new Map<string, string | undefined>();
  const r = (x: Reading) => { out.set(x.text, out.get(x.text)); for (const v of x.variants) out.set(v.text, v.label); };
  for (const p of explorerPicks(part, level)) {
    const e = explorerSays(part, p);
    for (const a of [...(e.ask ? [e.ask] : []), ...(e.more ?? [])]) { out.set(a.ms, undefined); r(a.answer); }
    for (const s of [e.main, ...e.also]) r(s.reading);
  }
  return [...out].map(([text, label]) => ({ text, label }));
}

// ---------------------------------------------------------------- reply exchanges

/** A short exchange: a question in Malay, a picture, and the right short answer among three. */
export interface Exchange {
  part: SifatPart;
  question: { ms: string; en: string; ja: string };
  cue: SifatShown;
  answer: Reading;
  answerMeaning: { en: string; ja: string };
  options: string[];
  /** 6 for a chapter 6 item («Yang mana?»): the class shows it labelled «Bab 6». */
  ch?: 6;
}

/** «Apa warna rumah ini?» → «Merah.»; the wrong answers are other colours the thing really comes in. */
export function warnaExchange(n: string, colour: string, rng: Rng): Exchange {
  const N = nounOf(n);
  const others = shuffled(rng, NOUN_COLOURS[n].filter((c) => c !== colour)).slice(0, 2);
  const C = colourOf(colour);
  return {
    part: 'warna',
    question: { ms: `Apa warna ${N.ms} ini?`, en: `What colour is this ${N.en}?`, ja: `この${N.ja}は何色ですか。` },
    cue: { kind: 'obj', noun: n, colour, swatch: true },
    answer: colourAnswer(colour),
    answerMeaning: { en: `${cap(C.en)}.`, ja: `${C.ja.pred.replace(/いです$/, '').replace(/です$/, '')}です。` },
    options: [colourAnswer(colour).text, ...others.map((c) => colourAnswer(c).text)],
  };
}
/** «Warna apa?» with a swatch → «Biru.» (Guru c05: «Warna apa?»). */
export function swatchExchange(colour: string, rng: Rng): Exchange {
  const others = shuffled(rng, COLOURS.filter((c) => c.id !== colour)).slice(0, 2);
  const C = colourOf(colour);
  return {
    part: 'warna',
    question: { ms: 'Warna apa?', en: 'What colour?', ja: '何色ですか。' },
    cue: { kind: 'swatch', colour },
    answer: colourAnswer(colour),
    answerMeaning: { en: `${cap(C.en)}.`, ja: `${C.ja.pred.replace(/いです$/, '').replace(/です$/, '')}です。` },
    options: [colourAnswer(colour).text, ...others.map((c) => colourAnswer(c.id).text)],
  };
}

/** «Berapa panjang pisang ini?» → «Dua puluh lima sentimeter.» (Guru c03 g07); the wrong answers: the other one's value, a third. */
export function measureExchange(pairId: string, n: string, mark: 0 | 1): Exchange {
  const P = pairOf(pairId);
  const M = P.measure!;
  const cue: SifatShown = { kind: 'pair', pair: pairId, noun: n, big: 0, mark };
  const pole = poleAt(cue as Extract<SifatShown, { kind: 'pair' }>, 'ini');
  const [a, b, c] = M.values[n];
  const right = pole === 0 ? a : b;
  const ask = explorerSays('saiz', { kind: 'size', pair: pairId, noun: n, mark }).ask!;
  const unitEn = M.unit === 'sentimeter' ? 'centimetres' : M.unit === 'meter' ? 'metres' : 'kilos';
  return {
    part: 'saiz',
    question: { ms: ask.ms, en: ask.en, ja: ask.ja },
    cue,
    answer: reading(measureText(right, M.unit)),
    answerMeaning: { en: `${right} ${unitEn}.`, ja: `${right}${M.unit === 'sentimeter' ? 'センチ' : M.unit === 'meter' ? 'メートル' : 'キロ'}です。` },
    options: [measureText(right, M.unit), measureText(pole === 0 ? b : a, M.unit), measureText(c, M.unit)],
  };
}

/** «Apa ini?» → «Ini rumah merah.»; wrong: the thing in another of its colours, another thing in this colour. */
export function apaIniExchange(c: Extract<Claim, { rel: 'phrase' }>, rng: Rng): Exchange {
  const cue = pictureFor(c);
  const right = claimReading(c);
  const wrong: string[] = [];
  const pool = shuffled(rng, claimPool('susunan', cue).filter((d) => !holds(d, cue)));
  const sameNoun = pool.filter((d) => d.rel === 'phrase' && d.noun === c.noun);
  const other = pool.filter((d) => d.rel === 'phrase' && d.noun !== c.noun);
  for (const d of [...sameNoun.slice(0, 1), ...other.slice(0, 1), ...sameNoun.slice(1), ...other.slice(1)]) {
    const t = claimReading(d).text;
    if (!wrong.includes(t) && wrong.length < 2) wrong.push(t);
  }
  const m = claimMeaning(c);
  return {
    part: 'susunan',
    question: { ms: 'Apa ini?', en: 'What is this?', ja: 'これは何ですか。' },
    cue,
    answer: right,
    answerMeaning: m,
    options: [right.text, ...wrong],
  };
}

/**
 * «Rumah ini besar?» → «Tidak, rumah ini kecil.» (Guru c05 g02: «Bungkusan ini berat? Tidak, bungkusan ini ringan.»);
 * wrong: «Ya, rumah ini besar.» and «Tidak, rumah itu kecil.» (about the other one, which is big). Pictures: the hand on the
 * small one.
 */
export function tidakExchange(pairId: string, n: string, askPole: Pole): Exchange {
  const P = pairOf(pairId);
  const truePole = (1 - askPole) as Pole;
  const cue: SifatShown = { kind: 'pair', pair: pairId, noun: n, big: 0, mark: truePole === 0 ? 0 : 1 };
  const S = lowFirst(subjectMs(n, 'ini', P));
  const So = lowFirst(subjectMs(n, 'itu', P));
  const right = `Tidak, ${S} ${P.poles[truePole].ms}.`;
  const a = claimMeaning({ rel: 'size', pair: pairId, noun: n, pole: truePole, ref: 'ini' });
  return {
    part: 'tidak',
    question: yesNo({ rel: 'size', pair: pairId, noun: n, pole: askPole, ref: 'ini' }),
    cue,
    answer: reading(right, [{ text: right.replace(/^Tidak/, 'Tak'), label: 'spoken' }]),
    answerMeaning: { en: `No, ${lowFirst(a.en)}`, ja: `いいえ、${a.ja}` },
    options: [right, `Ya, ${S} ${P.poles[askPole].ms}.`, `Tidak, ${So} ${P.poles[truePole].ms}.`],
  };
}
/** «Kopi ini panas?» → «Tidak, kopi ini sejuk.»; wrong: «Ya, kopi ini panas.», «Bukan. Ini teh.» (it is coffee). Drinks only. */
export const TIDAK_TEMP_NOUNS = ['kopi', 'teh', 'air'];
export function tidakTempExchange(n: string, askT: Temp, rng: Rng): Exchange {
  const tT: Temp = askT === 'panas' ? 'sejuk' : 'panas';
  const S = lowFirst(subjectMs(n, 'ini'));
  const right = `Tidak, ${S} ${TEMPS[tT].ms}.`;
  const other = pick(rng, TIDAK_TEMP_NOUNS.filter((x) => x !== n));
  const a = claimMeaning({ rel: 'temp', noun: n, t: tT });
  return {
    part: 'tidak',
    question: yesNo({ rel: 'temp', noun: n, t: askT }),
    cue: { kind: 'temp', noun: n, t: tT },
    answer: reading(right, [{ text: right.replace(/^Tidak/, 'Tak'), label: 'spoken' }]),
    answerMeaning: { en: `No, ${lowFirst(a.en)}`, ja: `いいえ、${a.ja}` },
    options: [right, `Ya, ${S} ${TEMPS[askT].ms}.`, `Bukan. Ini ${nounOf(other).ms}.`],
  };
}
/** «Ini epal?» → «Bukan. Ini mangga.» (Guru c03 3b pattern 4); wrong: «Ya, ini epal.», «Bukan. Ini pisang.» */
export function bukanExchange(not: string, is: string): Exchange {
  const X = nounOf(not);
  const Y = nounOf(is);
  const third = groupOf(is).find((n) => n !== is && n !== not)!;
  return {
    part: 'tidak',
    question: { ms: `Ini ${X.ms}?`, en: `Is this ${X.article ? X.article + ' ' : ''}${X.en}?`, ja: `これは${X.ja}ですか。` },
    cue: { kind: 'obj', noun: is, colour: TYPICAL[is] },
    answer: reading(`Bukan. Ini ${Y.ms}.`),
    answerMeaning: { en: `No. It's ${Y.article ? Y.article + ' ' : ''}${Y.en}.`, ja: `いいえ、${Y.ja}です。` },
    options: [`Bukan. Ini ${Y.ms}.`, `Ya, ini ${X.ms}.`, `Bukan. Ini ${nounOf(third).ms}.`],
  };
}

/** «Awak mahu epal yang merah atau yang hijau?» (Guru c05 g04). */
function yangQuestion(n: string, opts: [string, string]): { ms: string; en: string; ja: string } {
  const N = nounOf(n);
  return {
    ms: `Awak mahu ${N.ms} yang ${attrMs(opts[0])} atau yang ${attrMs(opts[1])}?`,
    en: `Do you want the ${attrEn(opts[0])} ${N.en} or the ${attrEn(opts[1])} one?`,
    ja: `${attrJa(opts[0])}${N.ja}と${attrJa(opts[1])}${N.ja}、どちらがいいですか。`,
  };
}
/** «Awak mahu … yang merah atau yang hijau?» → «Yang merah.»; wrong: «Yang hijau.», «Saya tidak mahu.» (one is ticked). */
export function yangExchange(set: number, p: 0 | 1): Exchange {
  const S = YANG_SETS[set];
  const attr = S.opts[p];
  const q = yangQuestion(S.noun, S.opts);
  const alt = attrAlt(attr);
  return {
    part: 'yang',
    question: q,
    cue: { kind: 'choice', noun: S.noun, opts: S.opts, pick: p },
    answer: reading(`Yang ${attrMs(attr)}.`, alt ? [{ text: `Yang ${alt}.`, label: 'also' }] : []),
    answerMeaning: { en: `The ${attrEn(attr)} one.`, ja: `${attrJa(attr)}のです。`.replace(/のの/, 'の') },
    options: [`Yang ${attrMs(attr)}.`, `Yang ${attrMs(S.opts[1 - p])}.`, 'Saya tidak mahu.'],
  };
}

/** «Bagaimana rasa kopi ini?» → «Pahit.» (f02); wrong: the food's other tastes (never one it could not have). */
export function rasaExchange(food: string, taste: string, rng: Rng): Exchange {
  const N = nounOf(food);
  const others = shuffled(rng, tastesOf(food).filter((t) => t !== taste)).slice(0, 2);
  const T = tasteOf(taste);
  return {
    part: 'rasa',
    question: { ms: `Bagaimana rasa ${N.ms} ini?`, en: `How does this ${N.en} taste?`, ja: `この${N.ja}の味はどうですか。` },
    cue: { kind: 'taste', food, taste },
    answer: reading(`${cap(T.ms)}.`),
    answerMeaning: { en: `${cap(T.en)}.`, ja: `${T.ja.replace(/です$/, '')}です。` },
    options: [`${cap(T.ms)}.`, ...others.map((t) => `${cap(tasteOf(t).ms)}.`)],
  };
}
/**
 * «Encik rasa bagaimana hari ini?» → «Saya rasa penat.» (Guru c05 g05); wrong: feelings the face cannot be mistaken for.
 * With `who: 'dia'`: «Dia rasa bagaimana?» → «Dia rasa penat.» (the face has the arrow on it).
 */
export function feelExchange(feel: string, rng: Rng, who?: 'dia'): Exchange {
  const others = shuffled(rng, FEELS.filter((f) => f.id !== feel && !feelsConfusable(f.id, feel))).slice(0, 2);
  const F = feelOf(feel);
  const W = who === 'dia' ? 'Dia' : 'Saya';
  const m = claimMeaning({ rel: 'feel', feel, ...(who ? { who } : {}) });
  return {
    part: 'perasaan',
    question: who === 'dia' ? { ms: 'Dia rasa bagaimana?', en: 'How does he or she feel?', ja: 'あの人の気分はどうですか。' } : { ms: 'Encik rasa bagaimana hari ini?', en: 'How do you feel today?', ja: '今日の気分はどうですか。' },
    cue: who === 'dia' ? { kind: 'face', feel, who: 'dia' } : { kind: 'face', feel },
    answer: reading(`${W} rasa ${F.ms}.`),
    answerMeaning: m,
    options: [`${W} rasa ${F.ms}.`, ...others.map((f) => `${W} rasa ${f.ms}.`)],
  };
}

/** The claims of the chapter 6 part that a direction can ask (a read question needs two wrong answers: a row of three). */
export function manaClaimsFor(dir: 'read' | 'pick' | 'build'): Claim[] {
  return claimsFor('yang', dir, 6).filter((c) => c.rel === 'which');
}
/** «Awak mahu yang mana?» → «Yang kecil.» (chapter 6); wrong: another one of the row, «Saya tidak mahu.» */
export function manaExchange(c: Extract<Claim, { rel: 'which' }>, rng: Rng): Exchange {
  const others = shuffled(rng, c.items.filter((a) => a !== c.attr));
  const r = claimReading(c);
  const m = claimMeaning(c);
  return {
    part: 'yang',
    ch: 6,
    question: { ...MANA_REPLY },
    cue: pictureFor(c),
    answer: r,
    answerMeaning: m,
    options: [r.text, claimReading({ ...c, attr: others[0] }).text, 'Saya tidak mahu.'],
  };
}

/** Every exchange the drill can ask (for the guard and the review file); `level` 6 adds the chapter 6 reply. */
export function allExchanges(level: SifatLevel = 5): Exchange[] {
  const rng = fixedRng();
  const out: Exchange[] = [];
  for (const n of COLOUR_NOUNS) for (const c of NOUN_COLOURS[n]) for (let k = 0; k < 4; k++) out.push(warnaExchange(n, c, rng));
  for (const c of COLOURS) for (let k = 0; k < 6; k++) out.push(swatchExchange(c.id, rng));
  for (const P of PAIRS) if (P.measure) for (const n of P.nouns) for (const m of [0, 1] as const) out.push(measureExchange(P.id, n, m));
  for (const c of partClaims('susunan')) for (let k = 0; k < 4; k++) out.push(apaIniExchange(c as Extract<Claim, { rel: 'phrase' }>, rng));
  for (const P of PAIRS.filter((x) => x.subj !== 'phrase')) for (const n of P.nouns) for (const pole of [0, 1] as Pole[]) out.push(tidakExchange(P.id, n, pole));
  for (const n of TIDAK_TEMP_NOUNS) for (const t of ['panas', 'sejuk'] as Temp[]) for (let k = 0; k < 3; k++) out.push(tidakTempExchange(n, t, rng));
  for (const g of IS_GROUPS) for (const not of g) for (const is of g) if (not !== is) out.push(bukanExchange(not, is));
  YANG_SETS.forEach((_, set) => { for (const p of [0, 1] as const) out.push(yangExchange(set, p)); });
  for (const f of TASTE_FOODS) for (const t of FOOD_TASTES[f].drawn) for (let k = 0; k < 3; k++) out.push(rasaExchange(f, t, rng));
  for (const F of FEELS) for (let k = 0; k < 6; k++) out.push(feelExchange(F.id, rng));
  for (const F of FEELS) for (let k = 0; k < 4; k++) out.push(feelExchange(F.id, rng, 'dia'));
  if (level >= SIFAT_EXT_CHAPTER) for (const c of manaClaims()) for (let k = 0; k < 2; k++) out.push(manaExchange(c as Extract<Claim, { rel: 'which' }>, rng));
  return out;
}

export function randomExchange(part: SifatPart, rng: Rng, ext = false): Exchange {
  switch (part) {
    case 'warna': {
      if (rng() < 0.4) return swatchExchange(pick(rng, COLOURS).id, rng);
      const n = pick(rng, COLOUR_NOUNS);
      return warnaExchange(n, pick(rng, NOUN_COLOURS[n]), rng);
    }
    case 'saiz': {
      const P = pick(rng, PAIRS.filter((x) => x.measure));
      return measureExchange(P.id, pick(rng, P.nouns), rng() < 0.5 ? 0 : 1);
    }
    case 'susunan':
      return apaIniExchange(pick(rng, partClaims('susunan')) as Extract<Claim, { rel: 'phrase' }>, rng);
    case 'tidak': {
      const r = rng();
      if (r < 0.5) {
        const P = pick(rng, PAIRS.filter((x) => x.subj !== 'phrase'));
        return tidakExchange(P.id, pick(rng, P.nouns), rng() < 0.5 ? 0 : 1);
      }
      if (r < 0.7) return tidakTempExchange(pick(rng, TIDAK_TEMP_NOUNS), rng() < 0.5 ? 'panas' : 'sejuk', rng);
      const g = pick(rng, IS_GROUPS);
      const [not, is] = shuffled(rng, g);
      return bukanExchange(not, is);
    }
    case 'yang':
      if (ext) return manaExchange(pick(rng, manaClaims()) as Extract<Claim, { rel: 'which' }>, rng);
      return yangExchange(Math.floor(rng() * YANG_SETS.length), rng() < 0.5 ? 0 : 1);
    case 'rasa': {
      const f = pick(rng, TASTE_FOODS);
      return rasaExchange(f, pick(rng, FOOD_TASTES[f].drawn), rng);
    }
    case 'perasaan':
      return feelExchange(pick(rng, FEELS).id, rng, rng() < 0.3 ? 'dia' : undefined);
  }
}

// ---------------------------------------------------------------- questions

export interface SifatQuestion {
  part: SifatPart;
  /** read: see the picture, pick the Malay. pick: read the Malay, pick the picture. build: build it from tiles. reply: answer the question. */
  dir: 'read' | 'pick' | 'build' | 'reply';
  shown: SifatShown;
  /** reply: the picture that holds the answer. */
  cue?: SifatShown;
  options: SifatShown[];
  answer: number;
  reading: Reading;
  meaning: { en: string; ja: string };
  questionMeaning?: { en: string; ja: string };
  /** The claim the question is about (read, pick, build): the feedback draws its picture with the words on it. */
  claim?: Claim;
  /** build: the tiles, shuffled (the sentence's tiles plus two decoys); the tiles in order are `tilesAnswer`. */
  blocks?: string[];
  tilesAnswer?: string[];
  /** build: every wording true of the picture (normalised): a build is right when it says any of them. */
  accept?: string[];
  /** 6 for a chapter 6 item («Yang mana?»): the class shows it labelled «Bab 6». */
  ch?: 6;
  /** An i18n key for the instruction when it is not `sifat.q.<dir>` (the chapter 6 questions). */
  prompt?: string;
}

/** Phrases that stay one tile in a build. */
export const TILE_CHUNKS: string[] = ['merah jambu', 'hari ini'];

/** The tiles of a sentence: words, but a chunk («merah jambu», «hari ini») is one tile. */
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

/** Opposites and look-alikes a decoy tile swaps in. */
function swapsFor(w: string): string[] {
  const out: string[] = [];
  for (const P of PAIRS) {
    if (P.poles[0].ms === w) out.push(P.poles[1].ms);
    if (P.poles[1].ms === w) out.push(P.poles[0].ms);
  }
  const sw: Record<string, string[]> = { ini: ['itu'], itu: ['ini'], tidak: ['bukan'], bukan: ['tidak'], panas: ['sejuk'], sejuk: ['panas'], mahu: ['rasa'], rasa: ['mahu'] };
  out.push(...(sw[w] ?? []));
  if (COLOURS.some((c) => c.ms === w)) out.push(...COLOURS.filter((c) => c.ms !== w).map((c) => c.ms).slice(0, 2));
  if (TASTES.some((t) => t.ms === w)) out.push(...TASTES.filter((t) => t.ms !== w).map((t) => t.ms));
  if (FEELS.some((f) => f.ms === w)) out.push(...FEELS.filter((f) => f.ms !== w).map((f) => f.ms));
  return [...new Set(out)];
}

/** Decoy tiles for a build: «bukan» beside «tidak» (and the reverse), the opposite, another colour, «itu» for «ini». */
function decoysFor(part: SifatPart, tiles: string[], rng: Rng): string[] {
  const lower = tiles.map((x) => x.toLowerCase());
  const cand: string[] = [];
  if (part === 'tidak') cand.push(lower.includes('tidak') ? 'bukan' : 'tidak');
  if (part === 'yang') cand.push('itu');
  // «Saya rasa …» against «Dia rasa …»: who it is about is the point of the feelings part.
  if (part === 'perasaan') cand.push(lower.includes('saya') ? 'dia' : lower.includes('dia') ? 'saya' : 'itu');
  for (const x of shuffled(rng, lower)) for (const d of shuffled(rng, swapsFor(x))) if (!lower.includes(d)) cand.push(d);
  const out: string[] = [];
  for (const d of cand) if (out.length < 2 && !out.includes(d)) out.push(d);
  for (const d of shuffled(rng, PART_FILLERS[part])) if (out.length < 2 && !out.includes(d) && !lower.includes(d)) out.push(d);
  return out;
}
/** Fillers when a sentence has fewer than two swappable words. */
const PART_FILLERS: Record<SifatPart, string[]> = {
  warna: ['itu', 'yang'], saiz: ['tidak', 'yang'], susunan: ['yang', 'itu'], tidak: ['bukan', 'tidak', 'ya'], yang: ['itu', 'atau'], rasa: ['tidak', 'mahu'], perasaan: ['tidak', 'mahu'],
};

function buildQ(s: FSentence, shown: SifatShown, rng: Rng): SifatQuestion {
  const w = tilesOf(s.reading.text);
  return {
    part: s.part, dir: 'build', shown, options: [], answer: -1, reading: s.reading, meaning: { en: s.en, ja: s.ja }, claim: s.claim, ...(s.claim.rel === 'which' ? { ch: 6 as const } : {}),
    blocks: shuffled(rng, [...w, ...decoysFor(s.part, w, rng)]), tilesAnswer: w,
    accept: [...new Set([...trueForms(s.part, shown), ...accepted(s.reading).map(normal)])],
  };
}

/** Does a built answer match? Any wording true of the picture counts (case, commas and the full stop ignored). */
export function buildMatches(q: SifatQuestion, built: string[]): boolean {
  const b = normal(built.join(' '));
  return (q.accept ?? accepted(q.reading).map(normal)).includes(b);
}

function choose(rng: Rng, right: SifatShown, wrong: SifatShown[], max = 3): { options: SifatShown[]; answer: number } {
  const seen = new Set([shownKey(right)]);
  const picked: SifatShown[] = [];
  for (const w of wrong) {
    if (picked.length === max) break;
    if (seen.has(shownKey(w))) continue;
    seen.add(shownKey(w));
    picked.push(w);
  }
  if (picked.length < 2) throw new Error(`not enough distractors for ${shownKey(right)}`);
  const options = shuffled(rng, [right, ...picked]);
  return { options, answer: options.findIndex((o) => shownKey(o) === shownKey(right)) };
}

/** What a claim says, for «one wording per meaning». */
const meaningKey = (d: Claim) => JSON.stringify(d);

/**
 * The wrong sentences tried first for a claim, best first: the same thing with the other pole, colour or taste (or «itu» for
 * «ini»), then the same word about another thing. Every one makes sense and is false of the picture.
 */
function rivalClaims(c: Claim, part: SifatPart, shown: SifatShown, rng: Rng): Claim[] {
  const negOf = (x: Claim) => !!(x as { neg?: boolean }).neg;
  const pool = claimPool(part, shown).filter((d) => !holds(d, shown) && d.rel === c.rel && negOf(d) === negOf(c));
  const thing = (d: Claim): string => ('noun' in d ? d.noun : 'food' in d ? d.food : 'is' in d ? d.is : '');
  // A «yang» choice: the other kind in the picture first («yang merah» when «yang biru» is ticked).
  const inPicture = (d: Claim) => (d.rel === 'want' && shown.kind === 'choice' && shown.opts.includes(d.attr) ? 0 : 1);
  const same = pool.filter((d) => thing(d) === thing(c));
  const other = pool.filter((d) => thing(d) !== thing(c));
  const seen = new Set<string>();
  const out: Claim[] = [];
  for (const g of [shuffled(rng, same).sort((a, b) => inPicture(a) - inPicture(b)), shuffled(rng, other)]) for (const d of g) if (!seen.has(meaningKey(d))) { seen.add(meaningKey(d)); out.push(d); }
  return out;
}

function readQ(s: FSentence, shown: SifatShown, rng: Rng): SifatQuestion {
  const ok = trueForms(s.part, shown);
  const texts: string[] = [];
  for (const d of rivalClaims(s.claim, s.part, shown, rng)) {
    const r = claimReading(d);
    if (accepted(r).some((x) => ok.has(normal(x))) || texts.includes(r.text) || r.text === s.reading.text) continue;
    texts.push(r.text);
    if (texts.length === 3) break;
  }
  const { options, answer } = choose(rng, { kind: 'ms', text: s.reading.text }, texts.map((text) => ({ kind: 'ms', text })));
  return { part: s.part, dir: 'read', shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, claim: s.claim, ...(s.claim.rel === 'which' ? { ch: 6 as const, prompt: 'sifat.q.manaread' } : {}) };
}

function pickQ(s: FSentence, shown: SifatShown, rng: Rng): SifatQuestion {
  const { options, answer } = choose(rng, shown, wrongPictures(s.claim, rng));
  // A chapter 6 pick asks «Yang mana merah?»; the picture whose tick is the answer «Yang merah.» is right.
  const which = s.claim.rel === 'which';
  return {
    part: s.part, dir: 'pick', shown: { kind: 'ms', text: which ? claimAsk(s.claim as Extract<Claim, { rel: 'which' }>).ms : s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, claim: s.claim,
    ...(which ? { ch: 6 as const, prompt: 'sifat.q.manapick' } : {}),
  };
}

function replyQ(e: Exchange, rng: Rng): SifatQuestion {
  const opts = shuffled(rng, e.options.map((text) => ({ kind: 'ms', text }) as SifatShown));
  return {
    part: e.part, dir: 'reply', shown: { kind: 'ms', text: e.question.ms }, cue: e.cue, options: opts,
    answer: opts.findIndex((o) => o.kind === 'ms' && o.text === e.answer.text), reading: e.answer, meaning: e.answerMeaning,
    questionMeaning: { en: e.question.en, ja: e.question.ja },
    ...(e.ch ? { ch: e.ch } : {}),
  };
}

/**
 * One question of a part, in a given direction. `ext` asks for the chapter 6 kind of the part («Yang mana?», only for a part
 * that has one); the chapter 5 question is the same as ever.
 */
export function question(part: SifatPart, dir: SifatQuestion['dir'], rng: Rng = Math.random, ext = false): SifatQuestion {
  if (ext && PART_EXT[part]) {
    if (dir === 'reply') return replyQ(randomExchange(part, rng, true), rng);
    return sentenceQuestion(claimSentence(pick(rng, manaClaimsFor(dir)), part), dir, rng);
  }
  if (dir === 'reply') return replyQ(randomExchange(part, rng), rng);
  return sentenceQuestion(claimSentence(pick(rng, claimsFor(part, dir)), part), dir, rng);
}

const usable = new Map<string, Claim[]>();
/**
 * The claims of a part that can be asked in a direction: a read question needs two curated wrong sentences and a pick question
 * two curated wrong pictures. Claims about the day («Hari ini panas.») have only one of each (a drink is never the day's wrong
 * option), so they are built and explored but not read or picked.
 */
export function claimsFor(part: SifatPart, dir: 'read' | 'pick' | 'build', level: SifatLevel = 5): Claim[] {
  const key = part + '|' + dir + '|' + level;
  if (!usable.has(key)) {
    usable.set(key, partClaims(part, level).filter((c) => {
      if (dir === 'build') return true;
      try {
        sentenceQuestion(claimSentence(c, part), dir, fixedRng());
        return true;
      } catch {
        return false;
      }
    }));
  }
  return usable.get(key)!;
}

/** A read, pick or build question about one sentence (its own picture). */
export function sentenceQuestion(s: FSentence, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random): SifatQuestion {
  const shown = pictureFor(s.claim);
  if (dir === 'build') return buildQ(s, shown, rng);
  return dir === 'pick' ? pickQ(s, shown, rng) : readQ(s, shown, rng);
}

/** The directions of a round of 8; «Rumah merah» (word order) builds more. */
const ROUND_DIRS: Record<SifatPart, SifatQuestion['dir'][]> = {
  warna: ['read', 'pick', 'read', 'reply', 'build', 'pick', 'read', 'reply'],
  saiz: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  susunan: ['build', 'read', 'pick', 'reply', 'build', 'read', 'build', 'reply'],
  tidak: ['read', 'reply', 'pick', 'build', 'read', 'reply', 'build', 'pick'],
  yang: ['read', 'pick', 'reply', 'build', 'read', 'reply', 'pick', 'build'],
  rasa: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  perasaan: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
};
/** At level 6 the «yang» round gives the slots 4 (read), 5 (reply) and 6 (pick) to the chapter 6 «Yang mana?» items. */
const EXT_SLOTS = [4, 5, 6];

/** One round of a part: 8 questions. At `level` 6 the «yang» part mixes in the chapter 6 items; every other round is as at chapter 5. */
export function round(part: SifatPart, rng: Rng = Math.random, size = 8, level: SifatLevel = 5): SifatQuestion[] {
  const out: SifatQuestion[] = [];
  const seen = new Set<string>();
  const dirs = ROUND_DIRS[part];
  for (let i = 0; out.length < size && i < size * 10; i++) {
    const slot = out.length % dirs.length;
    const q = question(part, dirs[slot], rng, level >= SIFAT_EXT_CHAPTER && !!PART_EXT[part] && EXT_SLOTS.includes(slot));
    const k = `${q.dir}|${q.reading.text}|${q.shown.kind === 'ms' ? q.shown.text : ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

/** Every Malay string a question can show or speak. */
export function questionStrings(q: SifatQuestion): string[] {
  const out = [...accepted(q.reading)];
  if (q.shown.kind === 'ms') out.push(q.shown.text);
  for (const o of q.options) if (o.kind === 'ms') out.push(o.text);
  if (q.blocks) out.push(q.blocks.join(' '));
  return out;
}

/** The mistake-log item ID of a question: one per part and right answer. */
export function sifatItem(q: SifatQuestion): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `sifat:ms:${q.part}:${ask}${q.reading.text}`;
}

/** Every decoy tile a part can show (for the guard). */
export function decoyWords(part: SifatPart, level: SifatLevel = 5): string[] {
  const rng = fixedRng();
  const out = new Set<string>(PART_FILLERS[part]);
  for (const s of partSentences(part, level)) for (let k = 0; k < 4; k++) for (const d of decoysFor(part, tilesOf(s.reading.text), rng)) out.add(d);
  return [...out];
}

/** A fixed generator for the enumerations: the words do not depend on it. */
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

// ---------------------------------------------------------------- Read first (the reference card before Play)

/**
 * One row of a part's «Read first» card: the pattern (Malay, with slots such as [thing] that the view shows in the interface
 * language), what it is for (an i18n key, or a word's meaning), and an example claim whose picture, Malay and meaning the card
 * draws with the same functions the items use, so the card cannot drift from the drill. `wrong` is a word order shown crossed
 * out (never asked).
 */
export interface ReadFirstRow {
  form: string;
  use: string | { en: string; ja: string };
  example: Claim;
  wrong?: string;
  /** The example as a question and its answer («Yang mana merah? Yang merah.»), when the card shows both. */
  say?: { ms: string; en: string; ja: string };
  /** 6: a chapter 6 row («Bab 6» chip). */
  ch?: 6;
  /** A second half shown beside this one: the two uses of «rasa» (an i18n key for the row's heading in `heading`). */
  versus?: Omit<ReadFirstRow, 'versus' | 'heading'>;
  heading?: string;
}

/** The slots a Read-first pattern may hold (shown in the interface language, never as Malay words). */
export const READ_FIRST_SLOTS = ['thing', 'colour', 'adj', 'taste', 'feeling', 'food', 'drink'];

/**
 * The row both «rasa» cards end with: the two uses of «rasa» side by side. «Bagaimana rasa kopi ini? Pahit.» (rasa + a food =
 * its taste) against «Saya rasa penat.» (saya rasa + an adjective = how you feel).
 */
function rasaContrast(): ReadFirstRow {
  const taste: Claim = { rel: 'taste', food: 'kopi', taste: 'pahit' };
  const ask = explorerSays('rasa', { kind: 'taste', food: 'kopi', taste: 'pahit' }).ask!;
  return {
    heading: 'sifat.rf.contrast',
    form: 'Bagaimana rasa [food] ini?',
    use: 'sifat.rf.contrast.taste',
    example: taste,
    say: { ms: `${ask.ms} ${ask.answer.text}`, en: `${ask.en} ${cap(tasteOf('pahit').en)}.`, ja: `${ask.ja}${tasteOf('pahit').ja}。` },
    versus: { form: 'Saya rasa [feeling].', use: 'sifat.rf.contrast.feel', example: { rel: 'feel', feel: 'penat' } },
  };
}

/** The rows of a part's «Read first» card; `level` 6 adds the chapter 6 rows of «yang» (each marked `ch: 6`). */
export function readFirstRows(part: SifatPart, level: SifatLevel = 5): ReadFirstRow[] {
  switch (part) {
    case 'warna':
      return [
        { form: '[thing] ini [colour].', use: 'sifat.rf.warna.is', example: { rel: 'colour', noun: 'rumah', colour: 'merah' } },
        ...COLOURS.map((c): ReadFirstRow => ({
          form: c.variant ? `${c.ms} · ${c.variant.ms}` : c.ms,
          use: c.variant ? 'sifat.rf.warna.jingga' : { en: c.en, ja: c.ja.attr.replace(/[いの]$/, '') },
          example: { rel: 'colour', noun: COLOUR_NOUNS.find((n) => colourPlausible(n, c.id))!, colour: c.id },
        })),
      ];
    case 'saiz':
      return PAIRS.map((P): ReadFirstRow => ({
        form: `${P.poles[0].ms} ↔ ${P.poles[1].ms}`,
        use: `sifat.rf.saiz.${P.id}`,
        example: { rel: 'size', pair: P.id, noun: P.nouns[0], pole: 0, ref: 'ini' },
      }));
    case 'susunan':
      return [
        { form: 'Ini [thing] [colour].', use: 'sifat.rf.susunan.phrase', example: { rel: 'phrase', noun: 'rumah', colour: 'merah' }, wrong: 'Ini merah rumah.' },
        { form: '[thing] ini [colour].', use: 'sifat.rf.susunan.sentence', example: { rel: 'colour', noun: 'rumah', colour: 'merah' } },
        { form: 'Ini [thing] [adj].', use: 'sifat.rf.susunan.size', example: { rel: 'phrase', noun: 'rumah', pair: 'besar', pole: 0 }, wrong: 'Ini besar rumah.' },
        { form: 'Ini [drink] panas / sejuk.', use: 'sifat.rf.susunan.temp', example: { rel: 'phrase', noun: 'kopi', t: 'panas' } },
      ];
    case 'tidak':
      return [
        { form: '[thing] ini tidak [adj].', use: 'sifat.rf.tidak.tidak', example: { rel: 'size', pair: 'besar', noun: 'rumah', pole: 0, ref: 'ini', neg: true }, wrong: 'Rumah ini bukan besar.' },
        { form: '[drink] ini tidak panas.', use: 'sifat.rf.tidak.temp', example: { rel: 'temp', noun: 'kopi', t: 'panas', neg: true } },
        { form: 'Ini bukan [thing]. Ini [thing].', use: 'sifat.rf.tidak.bukan', example: { rel: 'is', not: 'epal', is: 'mangga' }, wrong: 'Ini tidak epal.' },
      ];
    case 'yang': {
      const rows: ReadFirstRow[] = [
        { form: 'Saya mahu [thing] yang [colour].', use: 'sifat.rf.yang.want', example: { rel: 'want', noun: 'epal', attr: 'merah' } },
        { form: 'Saya mahu [thing] yang [adj].', use: 'sifat.rf.yang.size', example: { rel: 'want', noun: 'mangga', attr: 'besar' } },
        { form: 'Saya mahu [drink] yang panas.', use: 'sifat.rf.yang.temp', example: { rel: 'want', noun: 'kopi', attr: 'panas' } },
      ];
      if (level >= SIFAT_EXT_CHAPTER) {
        const which = (noun: string, items: string[], attr: string): Extract<Claim, { rel: 'which' }> => ({ rel: 'which', noun, items, attr });
        const said = (c: Extract<Claim, { rel: 'which' }>, q: { ms: string; en: string; ja: string }): ReadFirstRow['say'] => {
          const m = claimMeaning(c);
          return { ms: `${q.ms} ${claimReading(c).text}`, en: `${q.en} ${m.en}`, ja: `${q.ja}${m.ja}` };
        };
        const red = which('epal', ['merah', 'hijau', 'kuning'], 'merah');
        const big = which('mangga', ['besar', 'kecil'], 'besar');
        const small = which('mangga', ['kecil', 'besar'], 'kecil');
        rows.push(
          { form: 'Yang mana [colour]?', use: 'sifat.rf.yang.mana', example: red, say: said(red, claimAsk(red)), ch: 6 },
          { form: 'Yang mana [adj]?', use: 'sifat.rf.yang.manasize', example: big, say: said(big, claimAsk(big)), ch: 6 },
          { form: 'Awak mahu yang mana?', use: 'sifat.rf.yang.reply', example: small, say: said(small, MANA_REPLY), ch: 6 },
        );
      }
      return rows;
    }
    case 'rasa':
      return [
        ...TASTES.map((T): ReadFirstRow => ({ form: `[food] ini ${T.ms}.`, use: `sifat.rf.rasa.${T.id}`, example: { rel: 'taste', food: TASTE_FOODS.find((f) => FOOD_TASTES[f].drawn.includes(T.id))!, taste: T.id } })),
        { form: '[drink] ini panas / sejuk.', use: 'sifat.rf.rasa.temp', example: { rel: 'temp', noun: 'teh', t: 'panas' } },
        rasaContrast(),
      ];
    case 'perasaan':
      return [
        { form: 'Saya rasa [feeling].', use: 'sifat.rf.perasaan.saya', example: { rel: 'feel', feel: 'penat' } },
        { form: 'Dia rasa [feeling].', use: 'sifat.rf.perasaan.dia', example: { rel: 'feel', feel: 'gembira', who: 'dia' } },
        ...FEELS.map((F): ReadFirstRow => ({ form: F.ms, use: { en: F.en, ja: F.ja.replace(/です$/, '') }, example: { rel: 'feel', feel: F.id } })),
        { form: 'Hari ini panas.', use: 'sifat.rf.perasaan.day', example: { rel: 'temp', noun: 'hari', t: 'panas' } },
        rasaContrast(),
      ];
  }
}

/** Every Malay string a part's Read-first card shows (slots taken out), for the guard. */
export function readFirstStrings(part: SifatPart, level: SifatLevel = 5): Array<{ text: string; label?: string }> {
  const out: Array<{ text: string; label?: string }> = [];
  const row = (r: Omit<ReadFirstRow, 'versus' | 'heading'>) => {
    out.push({ text: r.form.replace(/\[\w+\]\s*/g, '').replace(/[↔·/]/g, ' ').replace(/\s+/g, ' ').trim() });
    const rd = claimReading(r.example);
    out.push({ text: r.say ? r.say.ms : rd.text });
    for (const v of rd.variants) out.push({ text: v.text, label: v.label });
  };
  for (const r of readFirstRows(part, level)) {
    row(r);
    if (r.versus) row(r.versus);
  }
  return out;
}

// ---------------------------------------------------------------- Hanashishou

/**
 * Malay episodes that use a part's words in a line the learner says at band 1 or 2 (#speak), checked in Hanashishou's own
 * story files (content/packs/<pack>/targets/ms/story/<episode>.ink) at the pinned commit 0c6cef2 (the one
 * content/concepts/hanashishou-index.json records):
 *   warna    daily-life/lost_wallet «Warna coklat. Ada IC saya …» (band 1); home-condo/lift_chat «Merah jambu, wah! …» (band ≤ 2)
 *   saiz     daily-life/return_item «Baju ini kecil sangat.» (band ≤ 2); daily-life/shoe_size «Kecil. Ada saiz 42?» (band ≤ 2)
 *   susunan  social/miku_karaoke «Ada teh panas?» (band 1)
 *   tidak    daily-life/wrong_order «Saya tunggu. Tak pedas, ya.» (band 1, the spoken «tak»)
 *   yang     daily-life/shoe_size «Okey. Saya cuba yang hitam.» (band 1)
 *   rasa     office/team_dinner «Sikit boleh. Jangan pedas sangat.» (band 1)
 *   perasaan social/monday_catchup «Seronok. Tapi saya penat lepas itu.» (band ≤ 2)
 * Every one is placed at course chapter 16 or 17 (A2), after this drill. «describing» is the concept these links carry.
 */
export const HS_EPISODES: Record<SifatPart, Array<{ pack: string; episode: string; chapter: number }>> = {
  warna: [{ pack: 'daily-life', episode: 'lost_wallet', chapter: 16 }, { pack: 'home-condo', episode: 'lift_chat', chapter: 17 }],
  saiz: [{ pack: 'daily-life', episode: 'return_item', chapter: 17 }, { pack: 'daily-life', episode: 'shoe_size', chapter: 17 }],
  susunan: [{ pack: 'social', episode: 'miku_karaoke', chapter: 17 }],
  tidak: [{ pack: 'daily-life', episode: 'wrong_order', chapter: 16 }],
  yang: [{ pack: 'daily-life', episode: 'shoe_size', chapter: 17 }],
  rasa: [{ pack: 'office', episode: 'team_dinner', chapter: 17 }],
  perasaan: [{ pack: 'social', episode: 'monday_catchup', chapter: 17 }],
};
/** The concept the Hanashishou links carry (content/concepts/concepts.json). */
export const HS_CONCEPT = 'describing';
