// Concept ladders on screen (#/konsep and #/konsep/<id>): the model behind the screens, as pure functions.
// Data: content/concepts/concepts.json (read-only here; changes to it need Sam, AGENTS.md rule 10). Each pointer is parsed by
// src/core/pointers.mjs, the module tools/concepts-check.mjs resolves them with, so what the screen links to is what the check proved exists.
// Nothing here reads or writes learner data.
import conceptsJson from '../../content/concepts/concepts.json';
import setsJson from '../../content/concepts/hanashishou-sets.json';
import { contentFor } from './content';
import { chapterOpen, courseAvailable, courseInfo, routeChapter, type Course } from './course';
import { tIn, type Lang } from './i18n';
import { drillPack } from './latihan';
import { LEVELS, parsePointer, type Pointer } from './pointers.mjs';
import { unitOf } from './tahap3';
import { SET_MS, type MajmukSet } from './majmuk';

export type RungLang = 'ms' | 'en' | 'ja';
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface Concept {
  id: string;
  name: { en: string; ja: string };
  ja_review: 'pending' | 'reviewed';
  langs: RungLang[];
  rungs: Partial<Record<RungLang, Record<Level, string[]>>>;
  level_check?: { en?: Partial<Record<Level, string>>; ja?: Partial<Record<Level, string>> };
}

export const LEVEL_LIST = LEVELS as Level[];
export const CONCEPTS: Concept[] = (conceptsJson as unknown as { concepts: Concept[] }).concepts;
export const conceptById = (id: string | undefined): Concept | undefined => CONCEPTS.find((c) => c.id === id);

/** The names on a Malay screen. Interface wording, not part of the concept list Kata-Kata shares with Hanashishou (which has en and ja). */
export const NAME_MS: Record<string, string> = {
  'tense-aspect': 'Kala dan aspek',
  frequency: 'Kekerapan dan rutin',
  'time-dates': 'Masa dan tarikh',
  'numbers-quantity': 'Nombor, wang dan kuantiti',
  comparison: 'Perbandingan',
  'place-direction': 'Tempat dan arah',
  describing: 'Menerangkan orang dan benda',
  questions: 'Bertanya soalan',
  'requests-politeness': 'Permintaan dan kesopanan',
  linking: 'Kata hubung: sebab, syarat, pertentangan, tujuan, urutan',
  modality: 'Kebenaran, keperluan dan kewajipan',
  passive: 'Ayat pasif',
  'mishaps-apology': 'Kemalangan kecil dan meminta maaf',
  invitations: 'Mengajak, menerima, menolak',
  register: 'Laras bahasa: lisan dan baku, santai dan formal',
  'greetings-self': 'Memberi salam dan memperkenalkan diri',
  'ms-affixes': 'Imbuhan (ber-, meN-, di-, -kan, -i, ter-)',
  'word-building': 'Membina kata: imbuhan dan kata majmuk',
  'giving-lending': 'Memberi, meminjamkan dan membantu',
  'say-tell': 'Kata, beritahu, cakap atau bual',
  'reported-speech': 'Menyampaikan kata orang',
};
/** The concept's name in the interface language. */
export const conceptName = (c: Concept, ui: Lang): string => (ui === 'ja' ? c.name.ja : (ui === 'ms' && NAME_MS[c.id]) || c.name.en);
/** A Japanese name is a draft until a native speaker has reviewed it. */
export const isDraftName = (c: Concept, ui: Lang): boolean => ui === 'ja' && c.ja_review === 'pending';

// ---------------------------------------------------------------- Hanashishou links

/**
 * The only Kata-Kata route a Hanashishou return chip is sent to from here. Hanashishou's own allowlist (src/app/links.ts `safeBack`, SPEC 8.2)
 * accepts `^#/konsep(/[A-Za-z0-9_-]{1,40}){1,2}$`; a `back` that fails it would simply get no chip, so we never build one.
 */
export const BACK_KONSEP = /^#\/konsep(\/[A-Za-z0-9_-]{1,40}){1,2}$/;
/** Hanashishou's concept parameter (src/app/links.ts `CONCEPT`). */
const CONCEPT_OK = /^[a-z0-9][a-z0-9-]{0,40}$/;

/** The return route for a concept page. */
export const konsepBack = (conceptId: string): string => `#/konsep/${conceptId}`;

const enc = encodeURIComponent;

/**
 * Where a Hanashishou pointer opens, with the return chip parameters: `from=katakata&concept=<id>&back=#/konsep/<id>` (SPEC 8.2), or null when the
 * pointer has no screen there (ladder features `lf:`, frameworks `fw:`, and every Kata-Kata pointer). Pure; `base` is Hanashishou's address with a
 * trailing slash. The query is built with URLSearchParams, so `#` and `/` in `back` are percent-encoded and Hanashishou decodes them.
 *   focus:pack/topic@band  →  #/focus/<pack>?mode=<band>&topic=<topic>&target=<rung language>
 *                                                                           (grammar round; no mode or topic when the pointer has none)
 *   lesson:id              →  #/focus/lesson/<id>?target=en                 (lessons are English)
 *   talk:id / email:id     →  #/focus/talk/<id> / #/focus/emails/<id>, ?target=en   (the packs are `talk` and `emails`)
 * Everything opens in one learnt language, so every link names it; Hanashishou asks before it switches.
 *   ep:pack/episode        →  #/play/<pack>/<episode>?target=<rung language>
 */
export function hsLink(p: Pointer, rungLang: RungLang, conceptId: string, base: string): string | null {
  const back = konsepBack(conceptId);
  if (!BACK_KONSEP.test(back) || !CONCEPT_OK.test(conceptId)) return null;
  const q = new URLSearchParams();
  let path: string;
  switch (p.kind) {
    case 'focus':
      path = `/focus/${enc(p.pack)}`;
      if (p.band) q.set('mode', String(p.band));
      if (p.topic) q.set('topic', p.topic);
      q.set('target', rungLang);
      break;
    case 'lesson':
      path = `/focus/lesson/${enc(p.id)}`;
      q.set('target', 'en');
      break;
    case 'talk':
      path = `/focus/talk/${enc(p.id)}`;
      q.set('target', 'en');
      break;
    case 'email':
      path = `/focus/emails/${enc(p.id)}`;
      q.set('target', 'en');
      break;
    case 'episode':
      path = `/play/${enc(p.pack)}/${enc(p.episode)}`;
      q.set('target', rungLang);
      break;
    default:
      return null;
  }
  q.set('from', 'katakata');
  q.set('concept', conceptId);
  q.set('back', back);
  return `${base}#${path}?${q.toString()}`;
}

// ---------------------------------------------------------------- the lines of a rung

/** One pointer as a readable line. `app` is a Kata-Kata route without «#/»; `hs` an absolute Hanashishou address; neither: text only. */
export interface LineView {
  ptr: string;
  label: string;
  app?: string;
  hs?: string;
  /** Why a line has no link (a Hanashishou ladder feature or framework has no page). */
  note?: string;
}
export interface RungView {
  level: Level;
  gap: boolean;
  /** English and Japanese rungs: the level is not checked yet (against the English Grammar Profile; against the JF Standard). */
  unverified: boolean;
  lines: LineView[];
}
export interface BlockView {
  lang: RungLang;
  rungs: RungView[];
}
export interface ConceptView {
  id: string;
  name: string;
  draft: boolean;
  blocks: BlockView[];
}

/** The drills, as the route's first segment: their product title, icon and the key of a part's description. */
const DRILL: Record<string, { title: string; icon: string; part: (arg: string | undefined, sub: string | undefined) => string | string[] | null }> = {
  kala: { title: 'kala.title', icon: '⏳', part: (a, s) => (s ? (a === 'en' ? `kala.en.part.${s}` : `kala.part.${s}`) : null) },
  nombor: { title: 'nm.title', icon: '🔢', part: (a) => (a ? `nm.part.${a}` : null) },
  banding: { title: 'banding.title', icon: '⚖️', part: (_a, s) => (s ? `banding.part.${s}` : null) },
  sambung: { title: 'sambung.title', icon: '🔗', part: (_a, s) => (s ? `sambung.part.${s}` : null) },
  sifat: { title: 'sifat.title', icon: '🎨', part: (_a, s) => (s === 'abc' ? 'abc.title' : s ? `sifat.part.${s}` : null) },
  silap: { title: 'silap.title', icon: '🛟', part: (_a, s) => (s ? `silap.pack.${s}` : null) },
  // Lanjutan (#/lanjut/simpulan, #/lanjut/imbuhan[/<part>], #/lanjut/majmuk[/<set>]): the trainer, then an Imbuhan part's description
  // (a Kata Majmuk set's Malay name is added in lineFor, as it is not a translated key).
  lanjut: { title: 'lanjut.title', icon: '🧩', part: (a, s) => (a ? [`lanjut.part.${a}`, ...(a === 'imbuhan' && s ? [`imb.part.${s}`] : [])] : null) },
};

/** A Tahap 3 unit part's Malay name, as on its unit page (src/views/tahap3.ts). */
const TAHAP3_PART_MS: Record<string, string> = { kata: 'Kata baharu', bacaan: 'Bacaan & dengar', laras: 'Laras bahasa' };

/** Hanashishou's own names for its question sets and their topics (made by tools/hanashishou-index.mjs). */
const SETS = setsJson as Record<string, { title: Record<Lang, string>; topics: Record<string, Record<Lang, string>> }>;

const words = (id: string) => id.replace(/[_-]/g, ' ');

function lineFor(ptr: string, p: Pointer | null, rungLang: RungLang, c: Concept, ui: Lang, hsBase: string): LineView {
  const tt = (key: string, params: Record<string, string | number> = {}) => tIn(ui, key, params);
  const chapter = (n: number) => tt('common.chapter', { n });
  const range = (one: string, many: string, from: number, to: number) => (from === to ? tt(one, { a: from }) : tt(many, { a: from, b: to }));
  if (!p || p.kind === 'gap') return { ptr, label: ptr };
  switch (p.kind) {
    case 'frame':
      return {
        ptr,
        app: p.stage ? `sedia/${p.chapter}/x` : `sedia/${p.chapter}`,
        label: [chapter(p.chapter), p.stage ? tt('konsep.stage') : null, range('konsep.frame', 'konsep.frames', p.from, p.to)].filter(Boolean).join(' · '),
      };
    case 'guru':
      return {
        ptr,
        app: p.stage ? `sedia/${p.chapter}/x` : `sedia/${p.chapter}`,
        label: [chapter(p.chapter), range('konsep.guru', 'konsep.gurus', p.from, p.to)].join(' · '),
      };
    case 'stretch':
      return { ptr, app: `sedia/${p.chapter}/x`, label: [chapter(p.chapter), tt('konsep.stage')].join(' · ') };
    case 'route': {
      const app = ptr.slice(2);
      const drill = DRILL[p.route];
      // Tahap 3 (#/tahap3[/<unit>[/<part>]]): the stage, then the unit as its hub shows it («Bab N · <Malay title>»), then the part's Malay name.
      if (p.route === 'tahap3') {
        const u = p.arg ? unitOf(Number(p.arg)) : undefined;
        return { ptr, app, label: [`🎓 ${tt('tahap3.title')}`, u ? `Bab ${u.unit} · ${u.title.ms}` : null, p.sub ? TAHAP3_PART_MS[p.sub] ?? p.sub : null].filter(Boolean).join(' · ') };
      }
      // The English or the Japanese course: a chapter by its title, or a drill step under its chapter.
      if (p.route === 'en' || p.route === 'ja') {
        const { flag, label } = courseInfo(p.route);
        const step = (p as { rest?: string[] }).rest?.[0];
        const pack = p.arg === 'latihan' ? drillPack(p.sub ?? '', p.route) : undefined;
        const n = pack ? pack.chapter : Number(p.sub);
        const title = contentFor(p.route).chapters.find((x) => x.chapter === n)?.title.ms;
        const what = pack ? ['🎯 ' + tt('mode.latihan'), step ? pack.steps.find((s) => s.id === step)?.text : pack.title.text] : [title];
        return { ptr, app, label: [`${flag} ${label}`, chapter(n), ...what].filter(Boolean).join(' · ') };
      }
      if (drill) {
        const part = drill.part(p.arg, p.sub);
        // Warna & Saiz Level 2 (`#/sifat/ms/<part>/2`) says so in its label.
        const level2 = p.route === 'sifat' && p.extra === 1 && (p as { rest?: string[] }).rest?.[0] === '2';
        // Tenses & Frequency (`#/kala/en/<part>`) is the English side of Sudah & Selalu, under its own name.
        const title = p.route === 'kala' && p.arg === 'en' ? 'kala.en.title' : drill.title;
        // A Kata Majmuk set (`#/lanjut/majmuk/<set>`) is named in Malay, as on its set list (src/views/lanjut-majmuk.ts).
        const majmukSet = p.route === 'lanjut' && p.arg === 'majmuk' && p.sub ? SET_MS[p.sub as MajmukSet] ?? p.sub : null;
        return { ptr, app, label: [`${drill.icon} ${tt(title)}`, ...[part ?? []].flat().map((k) => tt(k)), majmukSet, level2 ? tt('sifat.level2') : null].filter(Boolean).join(' · ') };
      }
      if (p.route === 'sedia' && p.arg) return { ptr, app, label: [chapter(Number(p.arg)), p.sub === 'x' ? tt('konsep.stage') : null].filter(Boolean).join(' · ') };
      return { ptr, app, label: ptr };
    }
    default: {
      // Hanashishou
      const band = p.kind !== 'episode' && p.kind !== 'framework' && p.band ? tt('konsep.band', { n: p.band }) : null;
      const what = tt(`konsep.hs.${p.kind}`);
      let name: string;
      if (p.kind === 'focus') {
        const set = SETS[p.pack];
        name = (p.topic ? set?.topics[p.topic] : set?.title)?.[ui] ?? [p.pack, p.topic].filter(Boolean).map((x) => words(x as string)).join(' · ');
      }
      else if (p.kind === 'episode') name = `${words(p.pack)} · ${words(p.episode)}`;
      else if (p.kind === 'feature') name = p.id === '*' ? tt('konsep.hs.any') : words(p.id);
      else name = words(p.id);
      const label = ['Hanashishou', what, name, band].filter(Boolean).join(' · ');
      const hs = hsLink(p, rungLang, c.id, hsBase);
      return hs ? { ptr, hs, label } : { ptr, label, note: tt('konsep.no_page') };
    }
  }
}

/** Which courses are open to the learner: the ladders list the screens of those only. */
export type OpenCourse = (c: Course, chapter?: number) => boolean;
const isOpen: OpenCourse = (c, chapter) => courseAvailable(c) && (chapter === undefined || chapterOpen(chapter, c));

/** The course and the chapter a pointer opens, or null for a drill or a Hanashishou page. */
function pointerChapter(ptr: string): [Course, number] | null {
  const p = parsePointer(ptr) as Pointer | null;
  if (!p) return null;
  if (p.kind === 'frame' || p.kind === 'guru' || p.kind === 'stretch') return ['ms', p.chapter];
  if (p.kind !== 'route') return null;
  const m = /^#\/(?:(en|ja)\/)?(.*)$/.exec(ptr)!;
  const n = routeChapter(m[2]);
  return n === null ? null : [(m[1] as Course | undefined) ?? 'ms', n];
}

/** A rung's pointers a learner can open: a course's screens show only while that course, and the chapter, is open to them. */
export function openPointers(ptrs: string[], open: OpenCourse = isOpen): string[] {
  const out = ptrs.filter((x) => {
    const at = pointerChapter(x);
    return (!at || open(...at)) && (['en', 'ja'] as const).every((c) => !x.startsWith(`#/${c}/`) || open(c));
  });
  return out.length ? out : ['GAP'];
}

/** The languages a concept's ladder shows: the Japanese block waits for the Japanese course to be open, Hanashishou's Japanese sets on it included. */
const openLangs = (c: Concept, open: OpenCourse): RungLang[] => c.langs.filter((l) => l !== 'ja' || open('ja'));

/** The whole ladder of one concept for the interface language `ui`. `hsBase` is Hanashishou's address (HANASHISHOU_URL). */
export function conceptView(c: Concept, ui: Lang, hsBase: string, open: OpenCourse = isOpen): ConceptView {
  const blocks: BlockView[] = openLangs(c, open).map((lang) => ({
    lang,
    rungs: LEVEL_LIST.map((level) => {
      const ptrs = openPointers(c.rungs[lang]?.[level] ?? ['GAP'], open);
      const gap = ptrs.length === 1 && ptrs[0] === 'GAP';
      return {
        level,
        gap,
        unverified: lang !== 'ms' && !!c.level_check?.[lang]?.[level]?.startsWith('unverified'),
        lines: gap ? [] : ptrs.map((ptr) => lineFor(ptr, parsePointer(ptr), lang, c, ui, hsBase)),
      };
    }),
  }));
  return { id: c.id, name: conceptName(c, ui), draft: isDraftName(c, ui), blocks };
}

export interface IndexItem {
  id: string;
  name: string;
  draft: boolean;
  langs: RungLang[];
  /** Rungs with at least one pointer, out of every rung of every language the concept covers. */
  practised: number;
  total: number;
}

/** The list on #/konsep. */
export function conceptIndex(ui: Lang, open: OpenCourse = isOpen): IndexItem[] {
  return CONCEPTS.map((c) => {
    const langs = openLangs(c, open);
    const rungs = langs.flatMap((lang) => LEVEL_LIST.map((lv) => openPointers(c.rungs[lang]?.[lv] ?? ['GAP'], open)));
    return {
      id: c.id,
      name: conceptName(c, ui),
      draft: isDraftName(c, ui),
      langs,
      practised: rungs.filter((r) => !(r.length === 1 && r[0] === 'GAP')).length,
      total: rungs.length,
    };
  });
}

/** Every pointer of a concept's ladder that the learner can open, in every language it shows. */
export const conceptPointers = (c: Concept, open: OpenCourse = isOpen): string[] =>
  openLangs(c, open).flatMap((lang) => LEVEL_LIST.flatMap((lv) => openPointers(c.rungs[lang]?.[lv] ?? ['GAP'], open))).filter((x) => x !== 'GAP');

// ---------------------------------------------------------------- drill hubs

export type Hub = 'kala' | 'nombor' | 'banding' | 'sambung' | 'sifat' | 'simpulan' | 'imbuhan' | 'tahap3';
/** The route a hub lives at, without «#/»: a concept lists the drill when one of its Malay pointers is this route or sits under it. */
export const HUB_ROUTE: Record<Hub, string> = { kala: 'kala/ms', nombor: 'nombor', banding: 'banding/ms', sambung: 'sambung/ms', sifat: 'sifat/ms', simpulan: 'lanjut/simpulan', imbuhan: 'lanjut/imbuhan', tahap3: 'tahap3' };
/**
 * Until concepts.json lists a drill's route, the hub points at the concept its own Hanashishou links already name (`hsPlayUrl`). Lebih & Paling and
 * Sebab & Kalau have no pointers there yet (proposed in HANDOFF, rule 10: Sam's call); once they have, the listing wins and this is not used.
 * Warna & Saiz needs none since 9 Dec 2026: its four Level 2 pointers are on describing ms A2 (Sam, Journal 325), and its seven
 * Level 1 parts on describing ms A1 since 11 Dec 2026 (Sam, Journal 359).
 */
export const HUB_FALLBACK: Partial<Record<Hub, string[]>> = { banding: ['comparison'], sambung: ['linking'] };

/** The concepts whose Malay ladders list this drill's route (a pointer equal to it or under it), in list order; the fallback when none does. */
export function hubConcepts(hub: Hub): Concept[] {
  const base = `#/${HUB_ROUTE[hub]}`;
  const listed = CONCEPTS.filter((c) =>
    Object.values(c.rungs.ms ?? {}).some((rung) => rung.some((ptr) => ptr === base || ptr.startsWith(base + '/'))),
  );
  if (listed.length) return listed;
  return (HUB_FALLBACK[hub] ?? []).map((id) => conceptById(id)).filter((c): c is Concept => !!c);
}
