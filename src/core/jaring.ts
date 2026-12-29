// Jaring! (#/jaring/main; the product spec's web game, level 2): a word comes up in the middle of a web, and the learner connects it to the
// words that belong with it. Webs are data, content/jaring/<course>.json: a hub, the four words that belong with it, a topic. Every word is a
// card of that chapter or an earlier one, so meanings, notes and hooks come from the cards. Wrong words come from webs on other topics.
// Pure: no DOM; practice only (a hook the learner writes is saved, as everywhere). Checked by tools/games-check.mjs.
import { norm } from './content';
import { course, type Course } from './course';
import { shuffled, type Rng } from './nombor';
import type { Card } from './types';

export interface Web {
  chapter: number;
  topic: string;
  hub: string;
  links: string[];
}

const files = import.meta.glob<{ schema: string; lang: Course; webs: Web[] }>('../../content/jaring/*.json', { eager: true, import: 'default' });
export const WEBS = Object.values(files);
export const websFor = (c: Course = course): Web[] => WEBS.find((f) => f.lang === c)?.webs ?? [];

export const JARING_SIZE = 6;
/** Words that belong, and words that don't, around the hub. */
export const JARING_RIGHT = 3;
export const JARING_WRONG = 3;

/** Topics too close for one to give a wrong word for the other («menu» for a kitchen web). */
const CLOSE = [
  ['food', 'shop', 'count', 'home', 'event'], ['home', 'place', 'repair', 'parcel'], ['travel', 'place', 'way', 'office'], ['health', 'body', 'feel', 'mishap'],
  ['weather', 'travel', 'fun'], ['fun', 'body', 'health', 'event'], ['work', 'tech', 'office', 'language', 'plan'], ['people', 'life', 'event', 'work', 'greet'],
  ['greet', 'bye', 'sorry', 'time', 'invite'], ['time', 'plan', 'logic', 'life'], ['describe', 'compare', 'colour', 'clothes', 'lost', 'place'],
  ['clothes', 'shop', 'count', 'lost'], ['invite', 'event', 'plan', 'fun', 'food'], ['rule', 'sign', 'health', 'passive'], ['repair', 'tech', 'home', 'mishap'], ['number', 'shop', 'time', 'count'],
  ['parcel', 'office', 'shop'], ['language', 'people', 'greet'], ['mishap', 'home', 'way', 'travel'],
];
const close = (a: string, b: string): boolean => a === b || CLOSE.some((g) => g.includes(a) && g.includes(b));

export interface WebQuestion {
  web: Web;
  words: Array<{ term: string; right: boolean }>;
}

/** Every topic a word stands under, as a hub or a link. */
export function topicsOf(webs: Web[]): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const w of webs) for (const t of [w.hub, ...w.links]) m.set(t, (m.get(t) ?? new Set()).add(w.topic));
  return m;
}

/** Words of chapters up to `chapter` that have nothing to do with this web. */
export function strangers(web: Web, webs: Web[], chapter: number): string[] {
  const topics = topicsOf(webs);
  const mine = new Set([...topics.get(web.hub)!, web.topic]);
  const near = new Set(webs.filter((w) => [w.hub, ...w.links].includes(web.hub)).flatMap((w) => [w.hub, ...w.links]));
  const open = [...new Set(webs.filter((w) => w.chapter <= chapter).flatMap((w) => [w.hub, ...w.links]))];
  return open.filter((t) => t !== web.hub && !near.has(t) && ![...topics.get(t)!].some((x) => [...mine].some((y) => close(x, y))));
}

/** A round for a chapter: its own webs first, then earlier ones, so chapter 1 repeats a little and later rounds revise. */
export function jaringRound(webs: Web[], chapter: number, rng: Rng = Math.random, size = JARING_SIZE): WebQuestion[] {
  const own = shuffled(rng, webs.filter((w) => w.chapter === chapter));
  const before = shuffled(rng, webs.filter((w) => w.chapter < chapter));
  const take = [...own.slice(0, size), ...before].slice(0, size);
  const used = new Set<string>();
  return shuffled(rng, take).map((web) => {
    const all = strangers(web, webs, Math.max(chapter, 2));
    const fresh = all.filter((t) => !used.has(t));
    const wrong = shuffled(rng, fresh.length >= JARING_WRONG ? fresh : all).slice(0, JARING_WRONG);
    wrong.forEach((t) => used.add(t));
    const right = shuffled(rng, web.links).slice(0, JARING_RIGHT);
    return { web, words: shuffled(rng, [...right.map((term) => ({ term, right: true })), ...wrong.map((term) => ({ term, right: false }))]) };
  });
}

/** The card a web's word stands on: the chapter's own card before a scene's. */
export function webCard(term: string, cards: Iterable<Card>): Card | undefined {
  let found: Card | undefined;
  for (const c of cards) if (c.term === term || norm(c.term) === norm(term)) if (!found || c.chapter < found.chapter || (c.term === term && found.term !== term)) found = c;
  return found;
}
