// Jambatan (spec 2 stage 3, spec 10.5): hand the learner's words to Hanashishou.
// The file is read by Hanashishou's "Bring words from Kata-Kata" screen (hanashishou/src/bridge/katakata.ts).
// Card state is SM-2 in both apps, so progress carries over as-is.
import hanashishou from '../../content/bridge/hanashishou-ms.json';
import { contentFor } from './content';
import { courseAvailable, type Course } from './course';
import { plain } from './ja';
import type { AppState, SrsState } from './types';

export const HANASHISHOU_URL = 'https://hanashishou.vonhatsune.workers.dev/';
/** Hanashishou's import screen, in the learner's interface language. */
export const hanashishouImportUrl = (lang: string) => `${HANASHISHOU_URL}#/katakata?ui=${encodeURIComponent(lang)}`;
/** Hanashishou's «First steps» chapter (content/primer/en, English for beginners by phrase) that goes with a chapter of the English
 *  course, where there is one: chapter 6 (comparing) has none. */
export const FIRST_STEPS: Record<number, string> = { 1: 'hello', 2: 'me', 3: 'numbers', 4: 'time', 5: 'food', 7: 'around', 8: 'shop', 9: 'health' };
/** The same for the Japanese course (content/primer/ja, whose chapter IDs start with «ja-»). */
export const FIRST_STEPS_JA: Record<number, string> = Object.fromEntries(Object.entries(FIRST_STEPS).map(([n, id]) => [n, `ja-${id}`]));
/** The link to it, with the way back to the chapter (Hanashishou SPEC 8.2), or null. */
export function firstStepsUrl(chapter: number, c: Course = 'en'): string | null {
  const id = c === 'en' ? FIRST_STEPS[chapter] : c === 'ja' ? FIRST_STEPS_JA[chapter] : undefined;
  return id ? `${HANASHISHOU_URL}#/primer/${id}?target=${c}&from=katakata&back=${encodeURIComponent(`#/${c}/sedia/${chapter}`)}` : null;
}
/** The Hanashishou scene on the same subject for chapters 10 to 18 of the English and Japanese courses (elementary) and the chapters from 19 on (English to 36, Japanese to 54; listed ahead of the chapters themselves): each has replies at its easiest level
 *  (band 1), which these chapters prepare for. tests/unit/course.test.ts checks them against content/concepts/hanashishou-index.json. */
export const SCENES: Record<number, string> = {
  10: 'home-condo/new_neighbour',
  11: 'office/report_deadline',
  12: 'home-condo/ceiling_leak',
  13: 'health/clinic_visit',
  14: 'social/weekend_plans',
  15: 'daily-life/lost_wallet',
  16: 'daily-life/missed_bus',
  17: 'social/wedding_invite',
  18: 'social/monday_catchup',
  19: 'home-condo/moving_out',
  20: 'daily-life/phone_plan',
  21: 'office/extra_task',
  22: 'health/gym_membership',
  23: 'daily-life/airport_checkin',
  24: 'social/borrowed_money',
  25: 'social/family_dinner',
  26: 'social/mock_interview',
  27: 'home-condo/wifi_down',
  28: 'home-condo/noisy_renovation',
  29: 'daily-life/ask_directions',
  30: 'office/meeting_disagree',
  31: 'social/quiet_library',
  32: 'home-condo/bbq_booking',
  33: 'social/demo_day',
  34: 'home-condo/blocked_car',
  35: 'social/trio_road_trip',
  36: 'office/town_hall',
  37: 'social/hotpot_market',
  38: 'social/rooftop_fireworks',
  39: 'office/new_joiner',
  40: 'office/feedback_junior',
  41: 'social/client_dinner',
  42: 'social/trio_surprise_party',
  43: 'social/mamak_lepak',
  44: 'social/group_project',
  45: 'daily-life/price_haggle',
  46: 'daily-life/return_item',
  47: 'social/trio_movie_night',
  48: 'social/concert_encore',
  49: 'health/physio_session',
  50: 'daily-life/grab_pickup',
  51: 'daily-life/food_allergy',
  52: 'office/handover_notes',
  53: 'health/blood_test',
  54: 'social/chair_speech',
};
/** The link to it, with the way back to the chapter, or null. */
export function sceneUrl(chapter: number, c: Course = 'en'): string | null {
  const at = c === 'en' || c === 'ja' ? SCENES[chapter] : undefined;
  return at ? `${HANASHISHOU_URL}#/play/${at}?target=${c}&from=katakata&back=${encodeURIComponent(`#/${c}/sedia/${chapter}`)}` : null;
}
/** Hanashishou's Level Check for the course being learnt, with the way back to «My record». Kata-Kata has no level test of its own: two
 *  tests would give a learner two levels, and Hanashishou's covers A1 to C1 in four skills (its docs/LEVEL-CHECK.md). */
export const levelCheckUrl = (c: Course) => `${HANASHISHOU_URL}#/check?target=${c}&from=katakata&back=${encodeURIComponent(c === 'ms' ? '#/rekod' : `#/${c}/rekod`)}`;
export const WORD_LIBRARY_KIND = 'katakata-word-library';

const inHanashishou = new Set(Object.keys((hanashishou as { words: Record<string, unknown> }).words).map((w) => w.toLowerCase()));

/**
 * The Hanashishou words a card term stands for. A term with slash alternatives ("pintu masuk / pintu keluar", "krew / kru")
 * is matched one alternative at a time, each as a whole word (or phrase), never as a part of a word; "(Kak)" style notes
 * are dropped. The whole term counts first, so a deck word spelt with a slash would still join.
 * Hanashishou's planImport matches the exported word to its deck as a whole word only, so the export below sends each
 * matching alternative as its own entry.
 */
export function hanashishouForms(term: string): string[] {
  const whole = term.trim().toLowerCase();
  if (inHanashishou.has(whole)) return [whole];
  const alts = whole
    .replace(/\([^)]*\)/g, ' ')
    .split('/')
    .map((a) => a.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  return [...new Set(alts.filter((a) => inHanashishou.has(a)))];
}

export function isInHanashishou(term: string): boolean {
  return hanashishouForms(term).length > 0;
}

export interface WordLibraryEntry {
  word: string;
  gloss_en: string;
  gloss_ja: string;
  chapter: number;
  scene: string;
  inHanashishou: boolean;
  srs: Omit<SrsState, 'last'>;
}

export interface WordLibrary {
  app: 'katakata';
  kind: typeof WORD_LIBRARY_KIND;
  version: 1;
  student: string;
  exportedAt: string;
  uiLang: AppState['settings']['lang'];
  /** Hanashishou band to start Malay at: always 1 (Sam, 14 Nov 2026). Hanashishou's own adaptive rule moves a learner to band 2. */
  suggestedBand: 1;
  words: WordLibraryEntry[];
  /** The words of the English and Japanese courses (since 29 Dec 2026): Hanashishou puts them in the decks of those languages. Only
   *  where the learner has met some; Hanashishou finds «a / b» terms by each side. */
  courses?: Partial<Record<'en' | 'ja', CourseWord[]>>;
}
export interface CourseWord {
  word: string;
  chapter: number;
  srs: Omit<SrsState, 'last'>;
}

// Sam, 14 Nov 2026: suggest Hanashishou band 1 after Stage 1 (chapters 1 to 9) and band 1 after Stage 2 (chapters 10 to 18);
// band 2 is left to Hanashishou's adaptive rule.
export function suggestedBand(_s: AppState): 1 {
  return 1;
}

/** The words met in another course, one entry per spelling, as Hanashishou writes them (kanji without the small kana). */
function courseWords(c: 'en' | 'ja', s: AppState): CourseWord[] {
  if (!courseAvailable(c)) return [];
  const seen = new Set<string>();
  const out: CourseWord[] = [];
  for (const card of contentFor(c).cards.values()) {
    const st = s.srs[card.id];
    const word = plain(card.term);
    if (!st || seen.has(word.toLowerCase())) continue;
    seen.add(word.toLowerCase());
    const { ease, interval, reps, due, lapses } = st;
    out.push({ word, chapter: card.chapter, srs: { ease, interval, reps, due, lapses } });
  }
  return out;
}

/** Every word the learner has met (has a schedule for), with its SM-2 state. */
export function buildWordLibrary(s: AppState, now = new Date()): WordLibrary {
  const words: WordLibraryEntry[] = [];
  const seen = new Set<string>();
  // The Malay course, whichever course is on screen.
  const ms = contentFor('ms');
  for (const card of ms.cards.values()) {
    const key = ms.alias.get(card.id) ?? card.id;
    const st = s.srs[key];
    if (!st || seen.has(card.term.toLowerCase())) continue;
    seen.add(card.term.toLowerCase());
    const { ease, interval, reps, due, lapses } = st;
    // One entry per Hanashishou word the card stands for; a card with none is sent under its own term.
    const forms = hanashishouForms(card.term);
    for (const word of forms.length ? forms : [card.term]) {
      words.push({
        word,
        gloss_en: card.gloss_en,
        gloss_ja: card.gloss_ja,
        chapter: card.chapter,
        scene: card.scene,
        inHanashishou: forms.length > 0,
        srs: { ease, interval, reps, due, lapses },
      });
    }
  }
  const courses = Object.fromEntries((['en', 'ja'] as const).map((c) => [c, courseWords(c, s)] as const).filter(([, w]) => w.length));
  return {
    app: 'katakata',
    kind: WORD_LIBRARY_KIND,
    version: 1,
    student: s.profile.name,
    exportedAt: now.toISOString(),
    uiLang: s.settings.lang,
    suggestedBand: suggestedBand(s),
    words,
    ...(Object.keys(courses).length ? { courses } : {}),
  };
}
