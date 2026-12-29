// Latihan: a course's own drills (the English course, Sam, 22 Dec 2026: «English, chapters 1 to 9»). A drill is content, not code:
// content/<lang>/latihan/cNN.json (format content/schema/latihan.schema.json) holds one pack for a chapter, two to four steps, each
// with a card (pattern, notes, the usual slips with why) and a bank of sentences. The questions, rounds and screens are the ones
// of Jangan Silap! (silap.ts, src/views/silap.ts), so a drill here gets reading, listening, gaps, building and fixing for free, and
// a new course needs content only. tools/course-check.mjs holds every sentence to its chapter's words. A step is a concept of concept
// review («latihan:en:c03a», review.ts): a miss comes back on «Practise again». Nothing else is recorded.
// Route #/<lang>/latihan[/cNN[/<step>]].
import { chapterOpen, course, type Course } from './course';
import { itemId, join, type Meaning, type SilapDir, type SilapItem, type SilapStep } from './silap';

/** A text in the three support languages. In the course's own language it is a cue (the situation), never the sentence. */
export interface LText { en: string; ja: string; ms: string }

export interface LItem {
  /** The sentence as it is around the gap: [before, the right word, after]. */
  gap: [string, string, string];
  meaning: LText;
  ctx?: LText;
  ask?: string;
  /** Wrong words for the gap: [word, slip]. */
  wrong: Array<[string, string]>;
  /** Whole wrong sentences: [sentence, slip]. Without them, the sentence with each wrong word. */
  slips?: Array<[string, string]>;
  alts?: string[];
  /** Wrong meanings a read or listening question offers first. */
  not?: LText[];
}

export interface LStep {
  id: string;
  /** The headline, in the language being learnt. */
  text: string;
  about: LText;
  round: SilapDir[];
  pattern: string;
  /** The item shown on the card. */
  example: number;
  notes: LText[];
  decoys: string[];
  /** Another drill to go on with, and the string key of its words. */
  link?: { route: string; label: string };
  items: LItem[];
}

export interface LPack {
  schema: 'katakata.latihan/1';
  lang: Course;
  id: string;
  chapter: number;
  status: 'live' | 'draft';
  ja_review: 'pending' | 'done';
  ms_review: 'pending' | 'done';
  icon: string;
  title: { text: string; meaning: LText };
  /** Words only a wrong answer may use (-san). */
  slip_words?: string[];
  slips: Record<string, LText>;
  steps: LStep[];
}

const files = import.meta.glob<LPack>('../../content/*/latihan/c*.json', { eager: true, import: 'default' });
const ALL: LPack[] = Object.values(files).filter((p) => p.status === 'live').sort((a, b) => a.chapter - b.chapter);

export const drillPacks = (c: Course = course): LPack[] => ALL.filter((p) => p.lang === c && chapterOpen(p.chapter, c));
export const drillPack = (id: string | number, c: Course = course): LPack | undefined => drillPacks(c).find((p) => p.id === id || p.chapter === id);

const mean = (t: LText): Meaning => ({ en: t.en, ja: t.ja, my: t.ms });

export function toItem(it: LItem): SilapItem {
  const [pre, answer, post] = it.gap;
  const cap = (w: string) => (pre.trim() || !w ? w : w[0].toUpperCase() + w.slice(1));
  return {
    ms: join(pre, answer, post),
    ...mean(it.meaning),
    ...(it.ctx ? { ctx: mean(it.ctx) } : {}),
    ...(it.ask ? { ask: it.ask } : {}),
    gap: { pre, answer, post, wrong: it.wrong.map(([w, note]) => ({ w, note })) },
    slips: (it.slips ?? it.wrong.map(([w, note]): [string, string] => [join(pre, cap(w), post), note])).map(([w, note]) => ({ w, note })),
    ...(it.alts ? { alts: it.alts } : {}),
    ...(it.not ? { readWrong: it.not.map(mean) } : {}),
  };
}

/** A pack's steps in the shape of the question engine. The pack name carries the course, so its pools stay its own. */
const cache = new Map<string, SilapStep[]>();
export function drillSteps(p: LPack): SilapStep[] {
  const pack = `${p.lang}-${p.id}`;
  if (!cache.has(pack))
    cache.set(
      pack,
      p.steps.map((s) => {
        const items = s.items.map(toItem);
        return {
          pack,
          id: s.id,
          ms: s.text,
          chapter: p.chapter,
          round: s.round,
          pattern: s.pattern,
          example: items[s.example].ms,
          notes: s.notes.length,
          decoys: s.decoys,
          ...(s.link ? { link: '#/' + s.link.route, linkLabel: s.link.label } : {}),
          items: () => items,
          lang: p.lang,
        };
      }),
    );
  return cache.get(pack)!;
}
export const drillStep = (p: LPack, id: string): SilapStep | undefined => drillSteps(p).find((s) => s.id === id);
/** The content behind an engine step. */
export function drillSource(step: SilapStep): { pack: LPack; step: LStep } {
  const pack = ALL.find((p) => `${p.lang}-${p.id}` === step.pack)!;
  return { pack, step: pack.steps.find((s) => s.id === step.id)! };
}

/** The mistake log's name for an item: «latihan:en:c03a:<sentence>». Its first three parts are the concept (review.ts). */
export const drillItem = (step: SilapStep, it: SilapItem): string => `latihan:${step.pack.replace('-', ':')}${step.id}:${itemId(it)}`;
/** The drill step behind a concept («latihan:en:c03a»), or null for any other concept. */
export function conceptDrill(concept: string): { pack: LPack; step: LStep } | null {
  const m = /^latihan:(\w+):(c\d\d)(\w+)/.exec(concept);
  const pack = m && ALL.find((p) => p.lang === m[1] && p.id === m[2] && chapterOpen(p.chapter, p.lang));
  const step = pack ? pack.steps.find((s) => s.id === m[3]) : undefined;
  return pack && step ? { pack, step } : null;
}
