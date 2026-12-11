// The shared meanings of the multilingual ledger (content/ledger/shared-meanings.json, built by `npm run ledger:shared` from the
// Senses, English, Japanese and Links tabs). A card's ledger row links to one or more senses; each sense has a neutral gloss in
// English and Japanese and the English and Japanese words that share it exactly. Sam's choice (11 Dec 2026): word cards keep their
// own meaning and add the shared meanings, with the same meaning's words in the other languages.
// The index is its own chunk, loaded once at start (main.ts) and precached with the rest of the build.
import type { Lang } from './i18n';
import type { Card } from './types';

export interface SharedSense {
  en: string;
  ja: string;
  words: { en: string[]; ja: string[] };
}
export interface SharedIndex {
  cards: Record<string, string[]>;
  senses: Record<string, SharedSense>;
}
export interface SharedRow {
  gloss: string;
  words: Array<{ lang: 'en' | 'ja'; text: string }>;
}

let index: SharedIndex | null = null;
let loading: Promise<SharedIndex> | null = null;

export function loadShared(): Promise<SharedIndex> {
  loading ??= import('../../content/ledger/shared-meanings.json').then((m) => (index = m.default as SharedIndex));
  return loading;
}

/** For tests: use this index. */
export function setSharedIndex(x: SharedIndex | null): void {
  index = x;
  loading = x ? Promise.resolve(x) : null;
}

const flat = (s: string) => s.toLowerCase().replace(/[.。、,;；・()（）'"«»\s]+/g, ' ').trim();

/**
 * The rows to show for a card in an interface language, or null while the index is loading. A row is a shared meaning (in Japanese
 * for a Japanese interface, otherwise in English) and its words in English and Japanese, leaving out a word that only repeats the
 * gloss. A meaning that says nothing the card's own meaning does not already say, and has no words, is left out.
 */
export function sharedRows(card: Card, lang: Lang, x: SharedIndex | null = index): SharedRow[] | null {
  if (!x) return null;
  const own = flat(lang === 'ja' ? card.gloss_ja : card.gloss_en);
  const rows: SharedRow[] = [];
  for (const id of x.cards[card.id] ?? []) {
    const s = x.senses[id];
    if (!s) continue;
    const gloss = (lang === 'ja' && s.ja) || s.en;
    const words = [
      ...s.words.en.map((text) => ({ lang: 'en' as const, text })),
      ...s.words.ja.map((text) => ({ lang: 'ja' as const, text })),
    ].filter((w) => flat(w.text) !== flat(gloss));
    if (!words.length && flat(gloss) === own) continue;
    rows.push({ gloss, words });
  }
  return rows;
}
