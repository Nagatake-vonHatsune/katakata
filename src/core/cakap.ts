// Cakap (#/cakap; the product spec's «say it» game, and its phase 3 «Bual», playing a role in the chapter's conversation): hear a line, say it
// aloud, record it and compare it with the model. The recording stays on the device, in memory only (src/core/recorder.ts), and nothing is
// scored: the ear is the judge. Lines come from the chapter's own patterns and dialogue. Pure: no DOM.
import type { ShownLine } from './bacaan';
import { variants } from './susun';
import type { KelasPack } from './types';

export interface SayLine extends ShownLine {
  /** The pattern or dialogue line it comes from. */
  id: string;
}

/** Sentences of a round. */
export const CAKAP_SIZE = 6;

const line = (id: string, x: { ms: string; en: string; ja?: string | null; my?: string | null }, who?: string): SayLine => ({ id, ms: x.ms, en: x.en, ja: x.ja ?? '', ...(x.my ? { my: x.my } : {}), ...(who ? { who } : {}) });

/** The sentences to say in a chapter: one for each pattern (another at each visit where there are more), in the chapter's order. */
export function sentencesOf(ch: KelasPack, rng: () => number = Math.random, size = CAKAP_SIZE): SayLine[] {
  const all = ch.frames.map((f) => {
    const pool = variants(f);
    return line(f.id, pool[Math.floor(rng() * pool.length)]);
  });
  // More patterns than fit: every visit leaves out others.
  while (all.length > size) all.splice(Math.floor(rng() * all.length), 1);
  return all;
}

/** The people of the chapter's conversation, in order of speaking. */
export const rolesOf = (ch: KelasPack): string[] => [...new Set(ch.scenario.lines.map((l) => l.speaker).filter(Boolean))];

export const conversationOf = (ch: KelasPack): SayLine[] => ch.scenario.lines.map((l) => line(l.id, l, l.speaker));

export const hasConversation = (ch: KelasPack): boolean => ch.scenario.lines.length > 2 && rolesOf(ch).length > 1;
