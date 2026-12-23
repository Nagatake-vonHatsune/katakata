// The ⚑ report Kata-Kata sends to the teacher's sheet (src/core/flag.ts): one fact per column, no name.
import type { ItemContext } from './types';
import type { Report, Who } from './flag';

export const FLAG_KINDS = ['error', 'better_example', 'idea'] as const;
export type FlagKind = (typeof FLAG_KINDS)[number];

/** English labels in the sheet (the sheet is for the maker). */
const KIND_LABEL: Record<FlagKind, string> = { error: 'Something is wrong', better_example: 'Better example', idea: 'Idea or request' };

export interface FlagPlace {
  /** The route, e.g. #/sedia/7 or a session's kind. */
  route: string;
  /** Interface language. */
  lang: string;
  version: string;
  item?: ItemContext;
}

/** KK·<route>·<item kind:id ch N>, so two reports about the same card share a code. */
export function flagWhere(p: FlagPlace): string {
  const parts = ['KK', p.route || '#/'];
  if (p.item) parts.push(`${p.item.kind}:${p.item.id ?? '-'}${p.item.chapter ? ` ch${p.item.chapter}` : ''}`);
  return `${parts.join('·')} · interface ${p.lang}`;
}

export function buildFlagReport(p: FlagPlace, who: Who, kind: FlagKind, note: string, snap: { screen: string; typed: string }): Report {
  const about = p.item?.text ? `${p.item.kind === 'card' ? 'Card' : p.item.kind === 'frame' ? 'Frame' : p.item.kind === 'line' ? 'Line' : 'About'}: «${p.item.text}»\n` : '';
  return {
    who,
    app: `Kata-Kata v${p.version}`,
    where: flagWhere(p),
    screen: about + snap.screen,
    typed: snap.typed,
    note: `[${KIND_LABEL[kind]}] ${note.trim() || '(no note)'}`,
  };
}

/** Replace each learner or student name in a captured text by [name] (names on the slot banner, the student list…). */
export function redactNames(text: string, names: string[]): string {
  let out = text;
  for (const n of names.map((x) => x.trim()).filter((x) => x.length >= 2).sort((a, b) => b.length - a.length)) {
    out = out.split(n).join('[name]');
  }
  return out;
}
