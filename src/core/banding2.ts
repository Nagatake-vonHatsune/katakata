// Lebih & Paling, Level 2 (chapter 16, A2): pure generators like banding.ts (no DOM), so every sentence is unit-tested
// (tests/unit/banding2.test.ts runs the stage checker at chapter 16 over all of them).
//
// The comparison ladder (content/concepts, comparison ms A2) points at Guru c16 g06, «two ter-»: the ter- of «termurah»,
// «terbesar», «terbaik» (chapter 6: the most) against the ter- of «tertinggal», «terlupa», «terlepas», «tertumpah»
// (chapter 16: by accident), and at the frame ms-c16-f05 «Yang ini termurah, tetapi dompet saya tertinggal di rumah.»
// Level 2 also compares what chapters 7 and 15 added: distance («dekat», «jauh», Ch7) and age («tua», «muda», Ch15, with
// «sama umur» for the same age), and asks about people with «Siapa …?» (Ch2) instead of «Yang mana …?».
//
// Parts at Level 2: lebih, sama, paling and mana on the two new scenes, and a new part, «ter», for the two ter-. kurang and
// sangat have no Level 2 («kurang jauh», «kurang tua» are not what a learner needs next). Every claim is still about a
// picture: bars with numbers, or (for the accidents) a small scene of what happened; an option is right exactly when its
// claim is true of the picture. Every Malay word is a core ledger row placed at chapter 16 or earlier. English and
// Japanese meanings are drafts (Japanese ja_review: pending).

import {
  adj, adjsFor, buildQ, cap, choose, claimMeaning, claimReading, explorerSays, fixedRng, holds, lebihExchange,
  manaExchange, palingExchange, pick, pictureFor, rivalClaims, replyQ, samaExchange, SCENES, shuffled, trueClaims, wrongPictures,
  normal, type BandingPart, type BandingQuestion, type BandingShown, type BSentence, type Claim, type Exchange, type ExplorerSays,
  type ManaKind, type Reading, type Rng, type SceneId, type TileLists,
} from './banding';
import { accepted } from './nombor';

/** Level 2 opens at chapter 16 (Guru c16 g06, the comparison ladder's ms A2). */
export type BandingLevel2 = 16;
export const BANDING_L2_CHAPTER: BandingLevel2 = 16;
export const bandingLevel2 = (chapter: number): BandingLevel2 | null => (chapter >= BANDING_L2_CHAPTER ? 16 : null);

export type BandingPart2 = Exclude<BandingPart, 'kurang' | 'sangat'> | 'ter';
export const L2_PARTS: BandingPart2[] = ['lebih', 'sama', 'paling', 'mana', 'ter'];
export const L2_PART_CHAPTER: Record<BandingPart2, BandingLevel2> = { lebih: 16, sama: 16, paling: 16, mana: 16, ter: 16 };
export const l2Open = (part: string, level: BandingLevel2 | null): boolean => !!level && (L2_PARTS as string[]).includes(part) && L2_PART_CHAPTER[part as BandingPart2] <= level;

/** Part titles at Level 2 (Malay). Every word is a core ledger row at chapter 16 or earlier. */
export const BANDING_PART_MS2: Record<BandingPart2, string> = {
  lebih: 'Lebih dekat, lebih tua',
  sama: 'Sama jauh, sama umur',
  paling: 'Paling dekat, paling muda',
  mana: 'Siapa? Yang mana?',
  ter: 'Termurah atau tertinggal?',
};
export const BANDING_PART_ICON2: Record<BandingPart2, string> = { lebih: '⬆️', sama: '🟰', paling: '🏆', mana: '👉', ter: '🔀' };

/** The Guru points and Kelas frames each Level 2 part drills. */
export const PART_SOURCES2: Record<BandingPart2, { points: string[]; frames: string[] }> = {
  lebih: { points: ['ms-c06-g02', 'ms-c07-g05'], frames: ['ms-x18-f03'] },
  sama: { points: ['ms-c06-g03'], frames: [] },
  paling: { points: ['ms-c06-g04'], frames: [] },
  mana: { points: ['ms-c06-g06'], frames: [] },
  ter: { points: ['ms-c16-g06'], frames: ['ms-c16-f01', 'ms-c16-f02', 'ms-c16-f03', 'ms-c16-f05'] },
};

export const L2_SCENES: SceneId[] = ['jarak', 'umur'];
/** People are asked about with «Siapa …?»; places and things with «Yang mana …?». */
export const PEOPLE: SceneId[] = ['umur'];

/** Grammar words new at Level 2, with their ledger rows (for the tests and the review file). */
export const WORDS2: Record<string, string[]> = {
  dekat: ['L-0313'], jauh: ['L-0314'], tua: ['L-2035'], muda: ['L-2036'], umur: ['L-0131'], siapa: ['L-0049'],
  tertinggal: ['L-0619'], terlupa: ['L-0644'], terlepas: ['L-0621'], tertumpah: ['L-1237'], di: ['L-0053'], maaf: ['L-0018'],
  nama: ['L-0048'], rumah: ['L-0070'], pejabat: ['L-0064'], meja: ['L-0567'], kunci: ['L-1251'], dompet: ['L-1224'],
  'beg tangan': ['L-0623'], 'cermin mata': ['L-1232'], payung: ['L-0437'], 'kereta api': ['L-0340'], kopi: ['L-0261'], teh: ['L-0261'],
  termurah: ['L-0275'], terbesar: ['L-0276'], terbaik: ['L-0277'],
  // Sam, 12 Dec 2026 ("Take all eight"): chapter 16 rows L-2042 to L-2046, and lupa and telefon placed at chapter 16; bas is Ch7 «bas / teksi».
  terdekat: ['L-2042'], terjauh: ['L-2043'], tertua: ['L-2044'], termuda: ['L-2045'], sebaya: ['L-2046'], bas: ['L-0339'],
  telefon: ['L-0573'], lupa: ['L-0479'],
};

// ---------------------------------------------------------------- the two ter-

/** Things you can leave behind by accident (all core rows at chapter 16 or earlier). */
export type ThingId = 'kunci' | 'dompet' | 'beg' | 'cermin' | 'payung' | 'telefon';
export const THINGS: Record<ThingId, { ms: string; icon: string; en: string; ja: string }> = {
  kunci: { ms: 'kunci', icon: '🔑', en: 'my key', ja: '鍵' },
  dompet: { ms: 'dompet', icon: '👛', en: 'my wallet', ja: '財布' },
  beg: { ms: 'beg tangan', icon: '👜', en: 'my handbag', ja: 'ハンドバッグ' },
  cermin: { ms: 'cermin mata', icon: '👓', en: 'my glasses', ja: '眼鏡' },
  payung: { ms: 'payung', icon: '☂️', en: 'my umbrella', ja: '傘' },
  telefon: { ms: 'telefon', icon: '📱', en: 'my phone', ja: '携帯電話' },
};
/** What you can miss by accident (terlepas). */
export type RideId = 'kereta' | 'bas';
export const RIDES: Record<RideId, { ms: string; icon: string; en: string; ja: string }> = {
  kereta: { ms: 'kereta api', icon: '🚆', en: 'the train', ja: '電車' },
  bas: { ms: 'bas', icon: '🚌', en: 'the bus', ja: 'バス' },
};
export type PlaceId = 'rumah' | 'pejabat';
export const PLACES: Record<PlaceId, { ms: string; icon: string; en: string; ja: string }> = {
  rumah: { ms: 'rumah', icon: '🏠', en: 'at home', ja: '家' },
  pejabat: { ms: 'pejabat', icon: '🏢', en: 'at the office', ja: 'オフィス' },
};
export type DrinkId = 'kopi' | 'teh';
export const DRINKS: Record<DrinkId, { ms: string; icon: string; en: string; ja: string }> = {
  kopi: { ms: 'kopi', icon: '☕', en: 'coffee', ja: 'コーヒー' },
  teh: { ms: 'teh', icon: '🍵', en: 'tea', ja: 'お茶' },
};

/** An accident (ter- of chapter 16): what the small picture shows. */
export type Oops =
  | { what: 'tinggal'; thing: ThingId; place: PlaceId }
  | { what: 'lepas'; ride: RideId }
  | { what: 'lupa' }
  | { what: 'tumpah'; drink: DrinkId };

/** A Level 2 claim: a comparison (banding.ts), or an accident. */
export type Claim2 = Claim | { rel: 'oops'; oops: Oops };
/** What a Level 2 question or option shows: bars, Malay, or the small accident picture. */
export type Shown2 = BandingShown | { kind: 'oops'; oops: Oops };

export interface BSentence2 {
  part: BandingPart2;
  claim: Claim2;
  reading: Reading;
  en: string;
  ja: string;
}

const reading = (text: string, variants: Reading['variants'] = []): Reading => ({ text, variants });

export function allOops(): Oops[] {
  const out: Oops[] = [];
  for (const thing of Object.keys(THINGS) as ThingId[]) for (const place of Object.keys(PLACES) as PlaceId[]) out.push({ what: 'tinggal', thing, place });
  for (const ride of Object.keys(RIDES) as RideId[]) out.push({ what: 'lepas', ride });
  out.push({ what: 'lupa' });
  for (const drink of Object.keys(DRINKS) as DrinkId[]) out.push({ what: 'tumpah', drink });
  return out;
}

export function oopsReading(o: Oops): Reading {
  switch (o.what) {
    case 'tinggal':
      return reading(`Saya tertinggal ${THINGS[o.thing].ms} di ${PLACES[o.place].ms}.`);
    case 'lepas':
      return reading(`Saya terlepas ${RIDES[o.ride].ms}.`);
    case 'lupa':
      return reading('Maaf, saya terlupa nama awak.', [{ text: 'Maaf, saya lupa nama awak.', label: 'also' }]);
    case 'tumpah':
      return reading(`${cap(DRINKS[o.drink].ms)} tertumpah di meja.`);
  }
}

export function oopsMeaning(o: Oops): { en: string; ja: string } {
  switch (o.what) {
    case 'tinggal':
      return { en: `I left ${THINGS[o.thing].en} ${PLACES[o.place].en} by accident.`, ja: `${PLACES[o.place].ja}に${THINGS[o.thing].ja}を置き忘れました。` };
    case 'lepas':
      return { en: `I missed ${RIDES[o.ride].en}.`, ja: `${RIDES[o.ride].ja}に乗り遅れました。` };
    case 'lupa':
      return { en: 'Sorry, I forgot your name.', ja: 'すみません、お名前をうっかり忘れました。' };
    case 'tumpah':
      return { en: `The ${DRINKS[o.drink].en} spilled on the table.`, ja: `${DRINKS[o.drink].ja}が机にこぼれました。` };
  }
}

/** The «most» ter- claims the «ter» part sets against the accidents: chapter 6's whole words, and terdekat, terjauh, tertua, termuda. */
export function terMostClaims(): Claim[] {
  const out: Claim[] = [];
  for (const [sc, a] of [['sewa', 'murah'], ['saiz', 'besar'], ['nilai', 'baik'], ['jarak', 'dekat'], ['jarak', 'jauh'], ['umur', 'tua'], ['umur', 'muda']] as Array<[SceneId, string]>)
    for (const x of SCENES[sc].items) out.push({ rel: 'most', scene: sc, x: x.id, adj: a, whole: true });
  return out;
}

const oopsKey = (o: Oops) => JSON.stringify(o);

// ---------------------------------------------------------------- claims, sentences and pictures

export function claimReading2(c: Claim2): Reading {
  return c.rel === 'oops' ? oopsReading(c.oops) : claimReading(c);
}
export function claimMeaning2(c: Claim2): { en: string; ja: string } {
  return c.rel === 'oops' ? oopsMeaning(c.oops) : claimMeaning(c);
}
export function claimSentence2(c: Claim2, part: BandingPart2): BSentence2 {
  const m = claimMeaning2(c);
  return { part, claim: c, reading: claimReading2(c), en: m.en, ja: m.ja };
}

/** Is a Level 2 claim true of a picture? An accident holds only of its own picture; a comparison only of bars. */
export function holds2(c: Claim2, shown: Shown2): boolean {
  if (c.rel === 'oops') return shown.kind === 'oops' && oopsKey(shown.oops) === oopsKey(c.oops);
  if (shown.kind === 'oops') return false;
  return holds(c, shown);
}

export function pictureFor2(c: Claim2, rng: Rng, size?: number): Shown2 {
  return c.rel === 'oops' ? { kind: 'oops', oops: c.oops } : pictureFor(c, rng, size);
}

/** Scenes a Level 2 part compares on. */
export function scenesFor2(part: BandingPart2): SceneId[] {
  if (part === 'ter') return [];
  return L2_SCENES;
}

/** Every claim of a Level 2 part. */
export function partClaims2(part: BandingPart2): Claim2[] {
  if (part === 'ter') return [...terMostClaims(), ...allOops().map((oops) => ({ rel: 'oops', oops }) as Claim2)];
  const out: Claim2[] = [];
  const rel: Claim['rel'] = part === 'lebih' ? 'more' : part === 'sama' ? 'equal' : 'most';
  for (const sc of scenesFor2(part)) {
    const items = SCENES[sc].items;
    for (const a of adjsFor(part === 'mana' ? 'paling' : part, sc))
      for (const x of items) {
        if (rel === 'most') {
          out.push({ rel, scene: sc, x: x.id, adj: a.ms });
          continue;
        }
        for (const y of items) {
          if (x.id === y.id) continue;
          out.push(rel === 'equal' ? { rel, scene: sc, x: x.id, y: y.id, adj: a.ms } : { rel: 'more', scene: sc, x: x.id, y: y.id, adj: a.ms });
        }
      }
  }
  return out;
}

export function partSentences2(part: BandingPart2): BSentence2[] {
  return partClaims2(part).map((c) => claimSentence2(c, part));
}
export function allSentences2(): BSentence2[] {
  return L2_PARTS.flatMap(partSentences2);
}

// ---------------------------------------------------------------- «Siapa …?» for people

/** «Yang mana lebih tua?» → «Siapa lebih tua?»; «A atau B, yang mana lebih tua?» → «Siapa lebih tua, A atau B?». */
export function siapa(ms: string): string {
  const atau = ms.match(/^(.+ atau .+), yang mana (.+)\?$/);
  if (atau) return `Siapa ${atau[2]}, ${atau[1]}?`;
  const ask = ms.match(/^Yang mana (.+)\?$/);
  return ask ? `Siapa ${ask[1]}?` : ms;
}
const whoEn = (en: string) => en.replace(/^Which one is /, 'Who is ').replace(/^Which is /, 'Who is ');
const whoJa = (ja: string) => ja.replace(/どちらのほうが/, '誰のほうが').replace(/どれが/, '誰が').replace(/と、誰のほうが/, 'と、どちらのほうが');

/** The explorer at Level 2: the same sentences as Level 1, with «Siapa …?» for people. */
export function explorerSays2(part: BandingPart2, shown: BandingShown, adjMs?: string): ExplorerSays {
  if (part === 'ter') return { main: null, also: [] };
  const e = explorerSays(part, shown, adjMs);
  if (shown.kind === 'bars' && PEOPLE.includes(shown.scene) && e.ask) e.ask = { ms: siapa(e.ask.ms), en: whoEn(e.ask.en), ja: whoJa(e.ask.ja) };
  return e;
}

/** Where the bars start in the Level 2 explorer (the same layout as Level 1). */
export function explorerItems2(part: BandingPart2, sc: SceneId): string[] {
  const ids = SCENES[sc].items.map((i) => i.id);
  return part === 'paling' || part === 'mana' ? ids : ids.slice(0, 2);
}
export function explorerStart2(part: BandingPart2, sc: SceneId): number[] {
  const S = SCENES[sc];
  const n = explorerItems2(part, sc).length;
  const steps = Math.floor((S.max - S.min) / S.step);
  const at = (f: number) => S.min + Math.round(f * steps) * S.step;
  if (part === 'sama') return [...Array(n)].map(() => at(0.5));
  const spread = [0.75, 0.35, 0.55, 0.15];
  return [...Array(n)].map((_, i) => at(spread[i]));
}

/** The «ter» part's explorer: a list of examples, each with its picture and which ter- it is. */
export interface TerExample {
  id: string;
  claim: Claim2;
  kind: 'most' | 'oops';
}
export function terExamples(): TerExample[] {
  const most = terMostClaims().filter((c) => c.rel === 'most' && ['kondo-C', 'bilik-B', 'kafe-A'].includes(c.x));
  const oops: Oops[] = [{ what: 'tinggal', thing: 'dompet', place: 'rumah' }, { what: 'lupa' }, { what: 'lepas', ride: 'kereta' }, { what: 'tumpah', drink: 'kopi' }];
  const out: TerExample[] = [];
  // Interleaved, so the two ter- sit side by side: termurah, tertinggal, terbesar, terlupa, …
  const ms = most.map((c) => ({ id: `most-${(c as Extract<Claim, { rel: 'most' }>).scene}`, claim: c as Claim2, kind: 'most' as const }));
  const os = oops.map((o) => ({ id: `oops-${o.what}`, claim: { rel: 'oops', oops: o } as Claim2, kind: 'oops' as const }));
  for (let i = 0; i < Math.max(ms.length, os.length); i++) {
    if (ms[i]) out.push(ms[i]);
    if (os[i]) out.push(os[i]);
  }
  return out;
}
/** The picture of an example (fixed values, so the explorer and its test agree). */
export function terExamplePicture(ex: TerExample): Shown2 {
  if (ex.claim.rel === 'oops') return { kind: 'oops', oops: ex.claim.oops };
  const c = ex.claim as Extract<Claim, { rel: 'most' }>;
  const values: Record<string, { items: string[]; values: number[] }> = {
    sewa: { items: ['kondo-A', 'kondo-B', 'kondo-C'], values: [2600, 1900, 1400] },
    saiz: { items: ['bilik-A', 'bilik-B', 'bilik-C'], values: [12, 26, 18] },
    nilai: { items: ['kafe-A', 'kafe-B', 'kafe-C'], values: [5, 3, 2] },
  };
  return { kind: 'bars', scene: c.scene, ...values[c.scene] };
}

// ---------------------------------------------------------------- reply exchanges

/** A Level 2 exchange: the Level 1 shape, its part a Level 2 part. */
export interface Exchange2 extends Omit<Exchange, 'part'> {
  part: BandingPart2;
}

function toPeople(e: Exchange, sc: SceneId): Exchange {
  if (!PEOPLE.includes(sc)) return e;
  return { ...e, question: { ms: siapa(e.question.ms), en: whoEn(e.question.en), ja: whoJa(e.question.ja) } };
}

export const MANA_KINDS2: ManaKind[] = ['lebih', 'atau', 'paling', 'pilih'];

/** Every Malay string a Level 2 exchange can produce (every scene, adjective, pair and truth). */
export function allExchanges2(): Exchange2[] {
  const rng = fixedRng();
  const out: Exchange2[] = [];
  const as2 = (e: Exchange, part: BandingPart2): Exchange2 => ({ ...e, part });
  for (const sc of L2_SCENES) {
    const S = SCENES[sc];
    for (const a of S.adjs)
      for (const x of S.items)
        for (const y of S.items) {
          if (x.id === y.id) continue;
          for (const t of ['x', 'y', 'eq'] as const) out.push(as2(lebihExchange(sc, x.id, y.id, a.ms, t, rng), 'lebih'));
        }
    for (const x of S.items)
      for (const y of S.items) {
        if (x.id === y.id) continue;
        for (const t of ['eq', 'x', 'y'] as const) out.push(as2(samaExchange(sc, x.id, y.id, false, t, rng), 'sama'));
      }
    for (const a of S.adjs) for (const x of S.items) for (const top of S.items) for (let k = 0; k < 4; k++) out.push(as2(palingExchange(sc, x.id, a.ms, top.id, rng), 'paling'));
    for (const a of S.adjs)
      for (const kind of MANA_KINDS2) {
        if (kind === 'pilih' && !S.choose) continue;
        for (let k = 0; k < 24; k++) out.push(as2(toPeople(manaExchange(kind, sc, a.ms, rng), sc), 'mana'));
      }
  }
  return out;
}

export function randomExchange2(part: BandingPart2, rng: Rng): Exchange2 {
  const sc = pick(rng, L2_SCENES);
  const S = SCENES[sc];
  const [x, y] = shuffled(rng, S.items.map((i) => i.id));
  const a = pick(rng, S.adjs).ms;
  switch (part) {
    case 'lebih':
      return { ...lebihExchange(sc, x, y, a, pick(rng, ['x', 'y', 'eq'] as const), rng), part };
    case 'sama':
      return { ...samaExchange(sc, x, y, false, pick(rng, ['eq', 'eq', 'x', 'y'] as const), rng), part };
    case 'paling':
      return { ...palingExchange(sc, x, a, pick(rng, S.items).id, rng), part };
    default: {
      const kind = pick(rng, MANA_KINDS2.filter((k) => k !== 'pilih' || S.choose));
      return { ...toPeople(manaExchange(kind, sc, a, rng), sc), part: 'mana' };
    }
  }
}

// ---------------------------------------------------------------- questions

/** A Level 2 question: the Level 1 shape with Level 2 pictures, its part a Level 2 part, and its chapter. */
export interface BandingQuestion2 extends Omit<BandingQuestion, 'part' | 'shown' | 'cue' | 'options'> {
  part: BandingPart2;
  shown: Shown2;
  cue?: Shown2;
  options: Shown2[];
  level: BandingLevel2;
}

/** Multi-word tiles and decoys of Level 2 (kept apart from Level 1's lists, which its chapter 6 guard reads). */
export const TILES2: TileLists = {
  names: ['beg tangan', 'cermin mata', 'kereta api', 'Encik Tanaka', 'Cik Mei Ling', 'Encik Rahman', 'Puan Aini'],
  decoys: {
    dekat: ['jauh'], jauh: ['dekat'], tua: ['muda'], muda: ['tua'], umur: ['tua'], daripada: ['dengan'], dengan: ['daripada'],
    lebih: ['paling'], paling: ['lebih'], sama: ['lebih'], siapa: ['yang mana'],
    tertinggal: ['termurah'], terlupa: ['tertinggal'], terlepas: ['tertinggal'], tertumpah: ['tertinggal'], termurah: ['tertinggal'],
    terbesar: ['tertinggal'], terbaik: ['terlupa'], di: ['daripada'],
    terdekat: ['tertinggal'], terjauh: ['terlepas'], tertua: ['terlupa'], termuda: ['tertumpah'], sebaya: ['sama'], lupa: ['terlupa'],
  },
};
export const FILLER_DECOYS2 = ['lebih', 'paling', 'tertinggal', 'termurah'];
TILES2.filler = FILLER_DECOYS2;
/** Every decoy tile Level 2 can show (for the guard). */
export const DECOY_WORDS2 = [...new Set([...Object.values(TILES2.decoys!).flat(), ...FILLER_DECOYS2])];

const as2 = (q: BandingQuestion, part: BandingPart2): BandingQuestion2 => ({ ...q, part, level: 16 });

function buildQ2(s: BSentence2, shown: Shown2, rng: Rng, extra?: Partial<BandingQuestion>): BandingQuestion2 {
  // buildQ reads only the sentence and its tiles; the picture rides along as it is.
  // buildQ reads the sentence's text and meanings only; the claim it carries is not used.
  const q = buildQ(s as unknown as BSentence, shown as BandingShown, rng, extra, TILES2);
  return { ...as2(q, s.part), shown };
}

/** Wrong pictures for a «ter» claim: the other kind of ter- first, then pictures where the claim is false. */
function wrongPictures2(c: Claim2, right: Shown2, rng: Rng): Shown2[] {
  if (c.rel === 'oops') {
    const others = shuffled(rng, allOops().filter((o) => oopsKey(o) !== oopsKey(c.oops)));
    // The nearest accident first (the same «tertinggal» with another thing or place), then one other, then a «most» picture.
    const near = others.filter((o) => o.what === c.oops.what);
    const far = others.filter((o) => o.what !== c.oops.what);
    const most = pick(rng, terMostClaims());
    return [...near.slice(0, 1), ...far.slice(0, 1), pictureFor(most, rng, 3)].map((x) => ('kind' in x ? x : ({ kind: 'oops', oops: x } as Shown2)));
  }
  const bars = wrongPictures(c, right as BandingShown, rng);
  return [...bars.slice(0, 2), { kind: 'oops', oops: pick(rng, allOops()) }];
}

const key2 = (s: Shown2) => JSON.stringify(s);
function choose2(rng: Rng, right: Shown2, wrong: Shown2[], max = 3): { options: Shown2[]; answer: number } {
  const seen = new Set([key2(right)]);
  const picked: Shown2[] = [];
  for (const w of wrong) {
    if (picked.length === max) break;
    if (seen.has(key2(w))) continue;
    seen.add(key2(w));
    picked.push(w);
  }
  if (picked.length < 2) throw new Error(`not enough distractors for ${key2(right)}`);
  const options = shuffled(rng, [right, ...picked]);
  return { options, answer: options.findIndex((o) => key2(o) === key2(right)) };
}

/** Read for the «ter» part: the picture's sentence among a sentence of the other ter- and false ones of the same kind. */
function terReadQ(s: BSentence2, shown: Shown2, rng: Rng): BandingQuestion2 {
  const ok = new Set<string>(accepted(s.reading).map(normal));
  const texts: string[] = [];
  const add = (r: Reading) => {
    if (accepted(r).some((x) => ok.has(normal(x))) || texts.includes(r.text)) return;
    texts.push(r.text);
  };
  if (s.claim.rel === 'oops') {
    const o = s.claim.oops;
    const others = shuffled(rng, allOops().filter((x) => oopsKey(x) !== oopsKey(o)));
    for (const x of others.filter((x) => x.what === o.what).slice(0, 1)) add(oopsReading(x));
    for (const x of others.filter((x) => x.what !== o.what).slice(0, 1)) add(oopsReading(x));
    add(claimReading(pick(rng, terMostClaims())));
  } else {
    // A whole word on its picture: another item «termurah» (false here), and an accident (not in the picture).
    for (const t of trueClaims(shown as BandingShown)) for (const a of accepted(claimReading(t))) ok.add(normal(a));
    const c = s.claim as Claim;
    for (const d of rivalClaims(c, shown as BandingShown, rng)) {
      if (texts.length >= 2) break;
      if (d.rel !== 'most' || !d.whole || holds(d, shown as BandingShown)) continue;
      add(claimReading(d));
    }
    add(oopsReading(pick(rng, allOops())));
  }
  const { options, answer } = choose2(rng, { kind: 'ms', text: s.reading.text }, texts.map((text) => ({ kind: 'ms', text }) as Shown2));
  return { part: s.part, dir: 'read', shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, level: 16 };
}

function terPickQ(s: BSentence2, shown: Shown2, rng: Rng): BandingQuestion2 {
  const { options, answer } = choose2(rng, shown, wrongPictures2(s.claim, shown, rng));
  return { part: s.part, dir: 'pick', shown: { kind: 'ms', text: s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, level: 16 };
}

export function sentenceQuestion2(s: BSentence2, dir: 'read' | 'pick' | 'build', rng: Rng = Math.random): BandingQuestion2 {
  const shown = pictureFor2(s.claim, rng, s.part === 'ter' ? 3 : undefined);
  if (dir === 'build') return buildQ2(s, shown, rng);
  if (s.part === 'ter') return dir === 'pick' ? terPickQ(s, shown, rng) : terReadQ(s, shown, rng);
  const c = s.claim as Claim;
  const b: BSentence = { part: 'lebih', claim: c, reading: s.reading, en: s.en, ja: s.ja };
  if (dir === 'pick') {
    const { options, answer } = choose(rng, shown as BandingShown, wrongPictures(c, shown as BandingShown, rng));
    return { part: s.part, dir: 'pick', shown: { kind: 'ms', text: s.reading.text }, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, level: 16 };
  }
  return readQ2(b, shown as BandingShown, rng, s.part);
}

/** Read for a comparison part: rival claims on the same scene, the part's own relation first (as Level 1's readQ). */
function readQ2(s: BSentence, shown: BandingShown, rng: Rng, part: BandingPart2): BandingQuestion2 {
  const ok = new Set(trueClaims(shown).map((c) => accepted(claimReading(c)).map(normal)).flat());
  for (const a of accepted(s.reading)) ok.add(normal(a));
  const texts: string[] = [];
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
  return { part, dir: 'read', shown, options, answer, reading: s.reading, meaning: { en: s.en, ja: s.ja }, level: 16 };
}

export function question2(part: BandingPart2, dir: BandingQuestion['dir'], rng: Rng = Math.random): BandingQuestion2 {
  if (dir === 'reply') return as2(replyQ({ ...randomExchange2(part, rng), part: 'lebih' } as Exchange, rng), part);
  if (part === 'mana' && dir === 'build') {
    const e = randomExchange2('mana', rng);
    const text = e.answer.variants.find((v) => v.label === 'also')?.text ?? e.answer.text;
    const s: BSentence2 = { part, claim: { rel: 'oops', oops: { what: 'lupa' } }, reading: { text, variants: [] }, en: e.answerMeaning.en, ja: e.answerMeaning.ja };
    return buildQ2(s, { kind: 'ms', text: e.question.ms }, rng, { cue: e.cue, questionMeaning: { en: e.question.en, ja: e.question.ja } });
  }
  const c = pick(rng, partClaims2(part === 'mana' ? 'paling' : part));
  return sentenceQuestion2(claimSentence2(c, part), dir as 'read' | 'pick' | 'build', rng);
}

/** The directions of a round of 8. «ter» has no reply step: it sorts the two ter- by their pictures. */
export const ROUND_DIRS2: Record<BandingPart2, BandingQuestion['dir'][]> = {
  lebih: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  sama: ['read', 'pick', 'read', 'reply', 'read', 'build', 'pick', 'reply'],
  paling: ['read', 'read', 'pick', 'reply', 'read', 'build', 'pick', 'reply'],
  mana: ['reply', 'reply', 'reply', 'build', 'reply', 'reply', 'reply', 'build'],
  ter: ['read', 'pick', 'read', 'build', 'pick', 'read', 'build', 'pick'],
};

export function round2(part: BandingPart2, rng: Rng = Math.random, size = 8): BandingQuestion2[] {
  const dirs = ROUND_DIRS2[part];
  const out: BandingQuestion2[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 8; i++) {
    const q = question2(part, dirs[out.length % dirs.length], rng);
    const k = `${q.dir}|${q.reading.text}|${q.shown.kind === 'ms' ? q.shown.text : ''}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(q);
  }
  return out;
}

export function questionStrings2(q: BandingQuestion2): string[] {
  const out = [...accepted(q.reading)];
  if (q.shown.kind === 'ms') out.push(q.shown.text);
  for (const o of q.options) if (o.kind === 'ms') out.push(o.text);
  if (q.blocks) out.push(q.blocks.join(' '));
  return out;
}

/** The mistake-log item ID of a Level 2 question. */
export function bandingItem2(q: BandingQuestion2): string {
  const ask = q.dir === 'reply' && q.shown.kind === 'ms' ? `${q.shown.text} → ` : '';
  return `banding:ms2:${q.part}:${ask}${q.reading.text}`;
}

/** Every string the Level 2 explorer can say (each part, scene, adjective, and every order of the bars). */
export function explorerStrings2(): string[] {
  const out = new Set<string>();
  const addS = (e: ExplorerSays) => {
    if (e.ask) out.add(e.ask.ms);
    for (const s of [...(e.main ? [e.main] : []), ...e.also]) for (const r of accepted(s.reading)) out.add(r);
  };
  for (const part of L2_PARTS) {
    if (part === 'ter') {
      for (const ex of terExamples()) for (const r of accepted(claimReading2(ex.claim))) out.add(r);
      continue;
    }
    for (const sc of scenesFor2(part)) {
      const ids = explorerItems2(part, sc);
      const base = [...Array(ids.length)].map((_, i) => i);
      const ranks: number[][] = [];
      const rec = (acc: number[]) => (acc.length === ids.length ? ranks.push(acc) : base.forEach((k) => rec([...acc, k])));
      rec([]);
      for (const a of adjsFor(part === 'mana' ? 'paling' : part, sc))
        for (const r of ranks) addS(explorerSays2(part, { kind: 'bars', scene: sc, items: ids, values: r.map((k) => SCENES[sc].min + k * SCENES[sc].step) }, a.ms));
    }
  }
  return [...out];
}

/** Every Malay string any Level 2 wrong option can use (the guard reads all of them). */
export function claimPool2(): string[] {
  const out = new Set<string>();
  for (const sc of L2_SCENES)
    for (const a of SCENES[sc].adjs)
      for (const x of SCENES[sc].items) {
        out.add(claimReading({ rel: 'most', scene: sc, x: x.id, adj: a.ms }).text);
        for (const y of SCENES[sc].items) {
          if (x.id === y.id) continue;
          out.add(claimReading({ rel: 'more', scene: sc, x: x.id, y: y.id, adj: a.ms }).text);
          out.add(claimReading({ rel: 'equal', scene: sc, x: x.id, y: y.id, adj: adj(a.ms).ms }).text);
        }
      }
  for (const c of partClaims2('ter')) for (const r of accepted(claimReading2(c))) out.add(r);
  return [...out];
}

/** No Hanashishou episode is known to practise comparison or the two ter- (as at Level 1). */
export const HS_EPISODES2: Record<BandingPart2, Array<{ pack: string; episode: string; chapter: number }>> = { lebih: [], sama: [], paling: [], mana: [], ter: [] };

/** Which ter- a sentence uses: for the explorer's note and the chart. */
export const terKind = (c: Claim2): 'most' | 'oops' | null => (c.rel === 'oops' ? 'oops' : c.rel === 'most' && c.whole ? 'most' : null);
