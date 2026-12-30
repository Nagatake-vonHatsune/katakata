// The first visit (Sam, 30 Dec 2026: new users should manage «without my presence as facilitator», and «users who want to try it for fun»
// should get a suggested activity). Three things, all made of what the app already has:
//   - `buildFirst`: a guided first practice of three words, with a tip on each kind of step (views/session.ts);
//   - `funPicks`: short things to try for fun, one suggested at a time. «#/cuba» opens today's, so the address can be shared;
//   - `newcomer`: who gets the short Home. Only a learner who came in through the first-visit screens (`profile.fresh`) and is still new:
//     nobody who already had the app, no student made by a teacher, and never teacher mode.
import { content, srsKey } from './content';
import { course, type Course } from './course';
import { newIds, newWordBlock, type Session, type Step } from './session';
import { state } from './state';
import { shuffle } from './ui';
import type { AppState } from './types';

/** The first three words: greetings that stand alone and differ from each other. */
export const FIRST_WORDS: Record<Course, string[]> = {
  ms: ['ms-c01-002', 'ms-c01-016', 'ms-c01-012'], // Selamat pagi, terima kasih, Apa khabar?
  en: ['en-c01-008', 'en-c01-015', 'en-c01-020'], // Good morning, How are you?, I'm fine, thank you.
  ja: ['ja-c01-001', 'ja-c01-007', 'ja-c01-003'], // おはようございます, ありがとうございます, こんにちは
};

export function buildFirst(s: AppState = state): Session {
  const own = FIRST_WORDS[course].filter((id) => content.cards.has(id) && !s.srs[srsKey(id)]);
  const ids = own.length === 3 ? own : newIds(3, s);
  const steps: Step[] = newWordBlock(ids);
  if (ids.length) steps.push({ kind: 'mc', cardId: ids[0], dir: 'x2ms' });
  return { kind: 'first', steps };
}

/** A picture scene to try: three of its words are shown, then looked for among six things. */
export interface Taste {
  id: string;
  scene: string;
  icon: string;
  words: string[];
}
export const TASTES: Taste[] = [
  { id: 'mamak', scene: 'lepak-mamak', icon: '🧋', words: ['ms-d-lepak-mamak-04', 'ms-d-lepak-mamak-05', 'ms-d-lepak-mamak-06'] }, // teh tarik, roti canai, kopi O
  { id: 'pasar', scene: 'pasar-pagi', icon: '🐟', words: ['ms-d-pasar-pagi-04', 'ms-d-pasar-pagi-03', 'ms-d-pasar-pagi-02'] }, // ikan, buah, sayur
  { id: 'hujan', scene: 'cuaca-hujan', icon: '☂️', words: ['ms-d-cuaca-hujan-04', 'ms-d-cuaca-hujan-07', 'ms-d-cuaca-hujan-10'] }, // hujan, payung, matahari
  { id: 'baju', scene: 'pakaian-kedai', icon: '👕', words: ['ms-d-pakaian-kedai-01', 'ms-d-pakaian-kedai-04', 'ms-d-pakaian-kedai-05'] }, // baju, topi, beg
];
export const TASTE_BOARD = 6;
export const tasteOf = (id: string): Taste | undefined => TASTES.find((x) => x.id === id && content.scenes.some((s) => s.id === x.scene));

export function buildTaste(x: Taste): Session {
  const drawn = content.scenes.find((s) => s.id === x.scene)!.cards.filter((c) => c.image).map((c) => c.id);
  const others = drawn.filter((id) => !x.words.includes(id)).slice(0, TASTE_BOARD - x.words.length);
  const board = shuffle([...x.words, ...others]);
  return {
    kind: 'cuba',
    steps: [...x.words.map((cardId) => ({ kind: 'intro' as const, cardId })), ...shuffle(x.words).map((cardId) => ({ kind: 'cari' as const, sceneId: x.scene, cardId, board }))],
  };
}

export type FunKind = 'taste' | 'story' | 'shop' | 'web';
export interface FunPick {
  id: string;
  kind: FunKind;
  route: string;
}

/** What to suggest, in turn: `offset` steps on from today's. Null where a course has nothing short to offer. */
export function funPick(picks: FunPick[], offset = 0, day = Math.floor(Date.now() / 86_400_000)): FunPick | null {
  return picks.length ? picks[(((day + offset) % picks.length) + picks.length) % picks.length] : null;
}

/** Words after which a learner has found their feet and Home shows everything by itself. */
export const NEW_UNTIL = 20;

export function newcomer(s: AppState = state): boolean {
  return !!s.profile.fresh && !s.howToSeen['home-all'] && Object.keys(s.srs).length < NEW_UNTIL;
}
