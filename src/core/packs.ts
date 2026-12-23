// The two pack formats on disk, read into the one shape the app uses (types.ts).
//   katakata.pack/1  the Malay packs, as they have always been: they pass through untouched.
//   katakata.pack/2  a course in another language (content/<lang>/): `text` in the language being learnt, `meaning` {en, ja, ms}
//                    for the support languages. content/schema/course-pack.schema.json has the format.
import type { Course } from './course';
import type { Card, Frame, KelasPack, Pack, ScenarioLine } from './types';

/** Left out: the language being learnt (an English line has no English meaning, a Japanese line no Japanese one). */
export interface Meaning {
  en?: string;
  ja?: string;
  ms: string;
}

export interface CoursePack {
  schema: 'katakata.pack/2';
  lang: Course;
  kind: 'kelas';
  id: string;
  chapter: number;
  status: 'live' | 'draft';
  title: { text: string; ja: string; ms: string };
  /** What the learner can do after the chapter. */
  can: Required<Meaning>;
  cards: Array<{
    id: string;
    text: string;
    pos: string;
    meaning: Required<Meaning>;
    note?: Required<Meaning>;
    /** Other forms of the word that count as taught with it («I'm» with «I»). */
    forms?: string[];
    /** Words of this pack too close in meaning to be offered as wrong answers. */
    near?: string[];
    register?: 'formal';
  }>;
  /** The first sentence is the example. An English `meaning` is a cue: the situation, never the sentence itself. */
  patterns: Array<{ id: string; pattern: string; sentences: Array<{ text: string; meaning: Required<Meaning> }> }>;
  dialogue: {
    title: Required<Meaning>;
    lines: Array<{ id: string; speaker: string; text: string; meaning: Meaning; wrong?: Array<{ text: string; why: Required<Meaning> }>; note?: Required<Meaning> }>;
  };
  prep: { cards: string[]; patterns: string[] };
}

export type PackFile = Pack | CoursePack;

export function readPack(p: PackFile): Pack {
  return p.schema === 'katakata.pack/2' ? readCoursePack(p as CoursePack) : (p as Pack);
}

function readCoursePack(p: CoursePack): KelasPack {
  const byText = new Map(p.cards.map((c) => [c.text.toLowerCase(), c.id]));
  const cards = p.cards.map(
    (c): Card => ({
      id: c.id,
      lang: p.lang,
      term: c.text,
      gloss_en: c.meaning.en,
      gloss_ja: asLabel(c.meaning.ja),
      gloss_my: c.meaning.ms,
      pos: c.pos,
      affix_tag: '',
      note: c.note?.en ?? null,
      note_ja: c.note?.ja ?? null,
      note_my: c.note?.ms ?? null,
      ...(c.near ? { near: c.near.map((x) => byText.get(x.toLowerCase()) ?? x) } : {}),
      ...(c.register ? { register: c.register } : {}),
      links: [],
      scene: `kelas-${p.id}`,
      chapter: p.chapter,
    }),
  );
  const frames = p.patterns.map((f): Frame => {
    const [first, ...more] = f.sentences;
    return {
      id: f.id,
      frame: f.pattern,
      example: first.text,
      meaning_en: first.meaning.en,
      meaning_ja: first.meaning.ja,
      meaning_my: first.meaning.ms,
      more: more.map((s) => ({ ms: s.text, en: s.meaning.en, ja: s.meaning.ja, my: s.meaning.ms })),
    };
  });
  const lines = p.dialogue.lines.map(
    (l): ScenarioLine => ({
      id: l.id,
      speaker: l.speaker,
      ms: l.text,
      en: l.meaning.en ?? '',
      ja: l.meaning.ja ?? '',
      my: l.meaning.ms,
      ...(l.wrong
        ? { choices: l.wrong.map((w) => w.text), choices_en: l.wrong.map((w) => w.why.en), choices_ja: l.wrong.map((w) => w.why.ja), choices_my: l.wrong.map((w) => w.why.ms), choices_why: true }
        : {}),
      ...(l.note ? { note: l.note.en, note_ja: l.note.ja, note_my: l.note.ms } : {}),
    }),
  );
  return {
    schema: p.schema,
    lang: p.lang,
    kind: 'kelas',
    id: p.id,
    chapter: p.chapter,
    status: p.status,
    title: { ms: p.title.text, en: '', ja: p.title.ja, my: p.title.ms },
    can: { en: p.can.en, ja: p.can.ja, my: p.can.ms },
    cards,
    frames,
    scenario: { title_en: p.dialogue.title.en, title_ja: p.dialogue.title.ja, title_my: p.dialogue.title.ms, lines },
    sedia_kelas: { cards: p.prep.cards, frames: p.prep.patterns, scene: null },
  };
}
/** A Japanese meaning as a label: some come from the word sheet written as sentences («試着する。»), and most without the full stop. */
export const asLabel = (ja: string): string => ja.replace(/。\s*$/, '').replace(/。\s*/g, '、');

