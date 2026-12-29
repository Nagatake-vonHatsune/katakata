// Hanashishou's weak ideas on «Practise again», so both apps have one list (Sam, 24 Dec 2026: «concept refining»). Hanashishou's game room
// links here with the names of what waits there: `#/semak?hs=<language>.<set>.<topic>,…&more=<n>` (writer: hanashishou/src/bridge/weak.ts).
// The names come after the «#», which a browser never sends to a server; they are kept with the learner on this device until the next such
// link, or until the learner takes them off. Anyone can write a link, so only Hanashishou's own sets and topics are taken, and nothing of
// the link's text is ever shown: the labels come from content/concepts/hanashishou-sets.json.
import setsJson from '../../content/concepts/hanashishou-sets.json';
import { HANASHISHOU_URL } from './bridge';
import { isCourse, type Course } from './course';
import { getLang, type Lang } from './i18n';
import type { AppState, HsList } from './types';

const SETS = setsJson as Record<string, { title: Record<Lang, string>; topics: Record<string, Record<Lang, string>> }>;
/** The most ideas taken from one link. */
export const HS_MAX = 40;

/** The learnt language of a Hanashishou set: its name says so («ms-passive», «ja-pairs»; English ones have no mark). */
const setLang = (pack: string): Course => (/^(ms|ja)-/.exec(pack)?.[1] as Course | undefined) ?? 'en';

export interface HsIdea {
  id: string;
  lang: Course;
  pack: string;
  topic: string;
}
/** An entry of the link, if it is one of Hanashishou's topics. */
export function hsIdea(entry: string): HsIdea | null {
  const [lang, pack, topic, ...rest] = entry.split('.');
  if (rest.length || !isCourse(lang) || !topic || !Object.hasOwn(SETS, pack) || !Object.hasOwn(SETS[pack].topics, topic) || setLang(pack) !== lang) return null;
  return { id: entry, lang, pack, topic };
}

/** What a link brings, or null when the address is no such link. Names we do not know count as «more». */
export function readHsLink(hash: string, now = new Date()): HsList | null {
  const m = /^#\/?(?:\w\w\/)?semak\?(.*)$/.exec(hash);
  if (!m) return null;
  const q = new URLSearchParams(m[1]);
  if (!q.has('hs')) return null;
  const all = [...new Set(q.get('hs')!.split(',').filter(Boolean))].slice(0, HS_MAX);
  const ideas = all.filter((x) => hsIdea(x));
  const extra = /^\d{1,3}$/.test(q.get('more') ?? '') ? Number(q.get('more')) : 0;
  return { at: now.toISOString(), ideas, more: Math.min(999, extra + all.length - ideas.length) };
}

/** The list the learner holds, as ideas (a set that Hanashishou has renamed since drops out). */
export const hsIdeas = (s: AppState): HsIdea[] => (s.hs?.ideas ?? []).map(hsIdea).filter((x): x is HsIdea => !!x);
export const hsLabel = (x: HsIdea, ui: Lang = getLang()): string => SETS[x.pack].topics[x.topic][ui] || SETS[x.pack].topics[x.topic].en;

/** Where an idea is practised: a round on its topic in Hanashishou, with the way back to the list. */
export function hsPractice(x: HsIdea): string {
  const q = new URLSearchParams({ mode: 'mix', topic: x.topic, target: x.lang, from: 'katakata', back: '#/semak' });
  return `${HANASHISHOU_URL}#/focus/${encodeURIComponent(x.pack)}?${q}`;
}
/** Hanashishou's own «Redo my mistakes», for what has no name here. */
export const HS_REDO = `${HANASHISHOU_URL}#/games`;

/** Two copies of a learner: the later list. */
export const mergeHs = (a?: HsList, b?: HsList): HsList | undefined => (!a || !b ? a ?? b : b.at > a.at ? b : a);
