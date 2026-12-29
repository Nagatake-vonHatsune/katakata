// What a class run's slide asked, and what was answered, as an entry of the mistake log (the same item IDs as the practice screens use, so a
// miss in class comes back in the student's own review).
import { bandingItem, buildMatches as bandingBuilt, type BandingQuestion } from './banding';
import { bandingItem2, type BandingQuestion2 } from './banding2';
import { rightOption, type Slide } from './classroom';
import { content, gloss } from './content';
import { getLang } from './i18n';
import { buildMatches as kalaBuilt, kalaItem } from './kala';
import { nomborItem, shownLabel } from './mistakes';
import { buildMatches as nomborBuilt } from './nombor';
import { buildMatches as sambungBuilt, sambungItem } from './sambung';
import { sambungItem2 } from './sambung2';
import { buildMatches as sifatBuilt, sifatItem } from './sifat';
import type { MistakeEntry } from './types';

export interface SlideAnswer {
  ok: boolean;
  entry: Omit<MistakeEntry, 'date'>;
}

/** Null: the teacher showed the answer without putting one in, so nothing was answered. */
export function itemsOf(s: Slide, chosen: number | null, built: number[]): SlideAnswer | null {
  const right = rightOption(s);
  switch (s.kind) {
    case 'frame': {
      if (!built.length) return null;
      const f = content.frames.get(s.frameId)!;
      const said = built.map((i) => s.bank[i]).join(' ');
      return { ok: said === f.example.split(/\s+/).filter(Boolean).join(' '), entry: { id: s.frameId, game: 'susun', answer: said, right: f.example } };
    }
    case 'reply': {
      if (chosen === null) return null;
      return { ok: chosen === right, entry: { id: s.lineId, game: 'reply', answer: s.options[chosen]?.ms ?? null, right: s.options[right ?? 0]?.ms ?? '' } };
    }
    case 'laju': {
      if (chosen === null) return null;
      const l = getLang();
      return { ok: chosen === right, entry: { id: s.cardId, game: 'laju', answer: gloss(content.cards.get(s.options[chosen])!, l), right: gloss(content.cards.get(s.cardId)!, l) } };
    }
    case 'cari': {
      if (chosen === null) return null;
      const c = content.cards.get(s.cardId)!;
      return { ok: chosen === right, entry: { id: s.cardId, game: 'cari', answer: content.cards.get(s.board[chosen])?.term ?? null, right: c.term } };
    }
    case 'nm':
    case 'kq':
    case 'bq':
    case 'sq':
    case 'fq': {
      const q = s.q;
      const words = built.map((i) => q.blocks?.[i] ?? '');
      if (q.dir === 'build' ? !built.length : chosen === null) return null;
      const label = (o: unknown): string | null => {
        const x = o as { kind: string; text?: string };
        if (x.kind === 'ms') return x.text ?? null;
        return s.kind === 'nm' ? shownLabel(o as Parameters<typeof shownLabel>[0]) : null;
      };
      const answer = q.dir === 'build' ? words.join(' ') : label(q.options[chosen!]);
      const ok = q.dir !== 'build' ? chosen === right : s.kind === 'nm' ? nomborBuilt(s.q, words) : s.kind === 'kq' ? kalaBuilt(s.q, words) : s.kind === 'bq' ? bandingBuilt(s.q as BandingQuestion, words) : s.kind === 'sq' ? sambungBuilt(s.q, words) : sifatBuilt(s.q, words);
      // Banding and Sambung name their Level 2 items by functions of their own; a Level 2 question says its chapter.
      const l2 = 'ch' in q && !!q.ch;
      const id = s.kind === 'nm' ? nomborItem(s.q) : s.kind === 'kq' ? kalaItem(s.q) : s.kind === 'bq' ? banding2Item(s.q) : s.kind === 'sq' ? (l2 ? sambungItem2(s.q) : sambungItem(s.q)) : sifatItem(s.q);
      const game = ({ nm: 'nombor', kq: 'kala', bq: 'banding', sq: 'sambung', fq: 'sifat' } as const)[s.kind];
      return { ok, entry: { id, game, answer, right: q.reading.text } };
    }
    default:
      return null;
  }
}

export const banding2Item = (q: BandingQuestion | BandingQuestion2): string => ('l2' in q && q.l2 ? bandingItem2(q as BandingQuestion2) : bandingItem(q as BandingQuestion));
