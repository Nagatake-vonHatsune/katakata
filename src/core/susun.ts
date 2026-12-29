// Susun Ayat variants (Sam, 12 Dec 2026): each Kelas frame has its own example plus other sentences on the same
// pattern (content/susun/alternatives.json), so a repeat of the game is not the same sentence to memorise.
import alternatives from '../../content/susun/alternatives.json';
import stretch from '../../content/susun/stretch.json';
import { freshPick } from './fresh';
import type { Frame } from './types';

export interface SusunVariant {
  ms: string;
  en: string;
  ja?: string | null;
  my?: string | null;
}

export const ALTERNATIVES: Record<string, SusunVariant[]> = (alternatives as { frames: Record<string, SusunVariant[]> }).frames;

/** The Malay ⚡ patterns' other sentences (Sam, 29 Dec 2026: «one more pass at increasing the lesson questions content and variations»): none
 *  has the pattern's decoy as a tile. */
export const STRETCH_ALTERNATIVES: Record<string, SusunVariant[]> = (stretch as { frames: Record<string, SusunVariant[]> }).frames;

/** The frame's own example first, then its alternatives. A ⚡ frame (decoys) has its own list; another course's pattern carries its
 *  sentences itself (`more`). */
export function variants(frame: Frame): SusunVariant[] {
  const own = { ms: frame.example, en: frame.meaning_en, ja: frame.meaning_ja, my: frame.meaning_my };
  return [own, ...(frame.more ?? (frame.decoys?.length ? STRETCH_ALTERNATIVES : ALTERNATIVES)[frame.id] ?? [])];
}

/** One sentence for this run, avoiding the ones the last runs used (memory only, never saved). */
export function pickVariant(frame: Frame, rng: () => number = Math.random): SusunVariant {
  const all = variants(frame);
  return all[freshPick(`susun:${frame.id}`, all.length, 1, rng)[0]];
}
