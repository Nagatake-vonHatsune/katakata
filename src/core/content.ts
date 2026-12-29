import { packs as livePacks } from 'virtual:katakata-content';
import sharedCards from '../../content/bridge/shared-cards.json';
import { chapterOpen, course, DEFAULT_COURSE, setCourseId, type Course } from './course';
import type { Lang } from './i18n';
import { plain } from './ja';
import { readPack, type PackFile } from './packs';
import { onTeacherChange } from './teacher';
import type { Card, DuniaPack, Frame, KelasPack, Pack, ScenarioLine, StretchPack } from './types';

/** A dialogue line with where it sits: its chapter, whether it is ⚡ content, and its position in its pack's dialogue. */
export interface LineRef {
  line: ScenarioLine;
  chapter: number;
  stretch: boolean;
  index: number;
  lines: ScenarioLine[];
}

export interface Content {
  chapters: KelasPack[];
  scenes: DuniaPack[];
  /** ⚡ stages, one per chapter that has one. Kept out of chapters, scenes and the learning path. */
  stretch: StretchPack[];
  cards: Map<string, Card>;
  /** IDs of ⚡ cards: never introduced by Today's practice or Sedia Kelas, and no distractors until met. */
  stretchCards: Set<string>;
  frames: Map<string, Frame & { chapter: number; stretch?: boolean }>;
  lines: Map<string, LineRef>;
  /** Dunia cards that recycle a live Kelas word share that word's schedule. */
  alias: Map<string, string>;
  /**
   * Words of a Dunia scene that a chapter from 19 on also teaches (chapter card -> scene). A learner meets them early, in the scene, so
   * knowing one says nothing about the chapter the learner has reached (progress.ts, session.ts).
   */
  sceneHome: Map<string, string>;
  /** The order new words are introduced in. */
  path: string[];
  sceneName(sceneId: string, lang: Lang): string;
}

export function norm(term: string): string {
  return plain(term).toLowerCase().replace(/[.!?,]/g, '').trim();
}

/**
 * `open` says which chapters are on screen (all of them unless given). A word a Dunia scene shares with a chapter that is not open keeps
 * that chapter card's schedule, so nothing a learner knows is lost when the chapter opens or closes: the scene's own card stands in for it.
 */
export function buildContent(allPacks: Pack[], open: (chapter: number) => boolean = () => true): Content {
  const packs = allPacks.filter((p) => p.kind === 'dunia' || open(p.chapter));
  const chapters = packs.filter((p): p is KelasPack => p.kind === 'kelas').sort((a, b) => a.chapter - b.chapter);
  const scenes = packs.filter((p): p is DuniaPack => p.kind === 'dunia').sort((a, b) => a.chapter - b.chapter || a.id.localeCompare(b.id));
  const stretch = packs.filter((p): p is StretchPack => p.kind === 'stretch').sort((a, b) => a.chapter - b.chapter);
  const cards = new Map<string, Card>();
  const stretchCards = new Set<string>();
  const frames = new Map<string, Frame & { chapter: number; stretch?: boolean }>();
  const lines = new Map<string, LineRef>();
  for (const p of packs) for (const c of p.cards) cards.set(c.id, c);
  for (const x of stretch) for (const c of x.cards) stretchCards.add(c.id);
  for (const ch of chapters) for (const f of ch.frames) frames.set(f.id, { ...f, chapter: ch.chapter });
  for (const x of stretch) for (const f of x.frames) frames.set(f.id, { ...f, chapter: x.chapter, stretch: true });
  for (const p of [...chapters, ...stretch])
    p.scenario.lines.forEach((line, index) => lines.set(line.id, { line, chapter: p.chapter, stretch: p.kind === 'stretch', index, lines: p.scenario.lines }));

  const kelasByTerm = new Map<string, string>();
  for (const ch of allPacks.filter((p): p is KelasPack => p.kind === 'kelas').sort((a, b) => a.chapter - b.chapter)) for (const c of ch.cards) kelasByTerm.set(norm(c.term), c.id);
  const alias = new Map<string, string>();
  for (const s of scenes)
    for (const c of s.cards) {
      const k = kelasByTerm.get(norm(c.term));
      if (k) alias.set(c.id, k);
      if (k && !cards.has(k)) cards.set(k, { ...c, id: k });
    }
  const later = new Set(Object.values(sharedCards as Record<string, string>));
  const sceneHome = new Map<string, string>();
  for (const s of scenes) for (const c of s.cards) if (later.has(alias.get(c.id) ?? '') && !sceneHome.has(alias.get(c.id)!)) sceneHome.set(alias.get(c.id)!, c.scene);

  // Learning path: each chapter's core words, then its primed scene, then the
  // rest of the chapter. Live scenes whose chapter is not live come last.
  const path: string[] = [];
  const seen = new Set<string>();
  const push = (id: string) => {
    const real = alias.get(id) ?? id;
    if (!seen.has(real) && cards.has(real)) {
      seen.add(real);
      path.push(real);
    }
  };
  const usedScenes = new Set<string>();
  for (const ch of chapters) {
    for (const id of ch.sedia_kelas.cards) push(id);
    // The Sedia Kelas scene first, then any other scene that primes this chapter.
    const primed = scenes
      .filter((s) => s.chapter === ch.chapter)
      .sort((a, b) => Number(b.id === ch.sedia_kelas.scene) - Number(a.id === ch.sedia_kelas.scene));
    for (const scene of primed) {
      usedScenes.add(scene.id);
      for (const c of scene.cards) push(c.id);
    }
    for (const c of ch.cards) if (!c.recognise_only) push(c.id);
    for (const c of ch.cards) if (c.recognise_only) push(c.id);
  }
  for (const s of scenes) if (!usedScenes.has(s.id)) for (const c of s.cards) push(c.id);

  return {
    chapters,
    scenes,
    stretch,
    cards,
    stretchCards,
    frames,
    lines,
    alias,
    sceneHome,
    path,
    sceneName(sceneId, lang) {
      if (sceneId.startsWith('kelas-')) {
        const ch = chapters.find((c) => `kelas-${c.id}` === sceneId);
        return ch ? (lang === 'ja' ? ch.scenario.title_ja ?? ch.title.ms : (lang === 'ms' && ch.scenario.title_my) || (ch.scenario.title_en ?? ch.title.en)) : sceneId;
      }
      const x = stretch.find((p) => `stretch-${p.id}` === sceneId);
      if (x) return `${x.chapter} ⚡`;
      const s = scenes.find((x) => `dunia-${x.id}` === sceneId);
      return s ? `${s.title.ms}` : sceneId;
    },
  };
}

const allPacks: Pack[] = (livePacks as unknown as PackFile[]).map(readPack);
const built = new Map<string, Content>();

/** A course's content: its own packs only, and only the chapters open on this device (all of them in teacher mode). Built once each. */
export function contentFor(c: Course): Content {
  const all = courseContent(c);
  if (all.chapters.every((ch) => chapterOpen(ch.chapter, c))) return all;
  const key = `${c} open`;
  let x = built.get(key);
  if (!x) built.set(key, (x = buildContent(allPacks.filter((p) => p.lang === c), (n) => chapterOpen(n, c, false))));
  return x;
}

/** Every chapter of a course, whether or not it is open yet. */
export function courseContent(c: Course): Content {
  let x = built.get(c);
  if (!x) built.set(c, (x = buildContent(allPacks.filter((p) => p.lang === c))));
  return x;
}

/** The content of the course on screen (Malay until `setCourse` is called). */
export let content: Content = contentFor(DEFAULT_COURSE);

// Teacher mode opens and closes chapters.
onTeacherChange(() => {
  content = contentFor(course);
});

/** Put a course on screen. */
export function setCourse(c: Course): void {
  setCourseId(c);
  content = contentFor(c);
}

/** Run `fn` with another course on screen (a student slot's summary, a report section), then put the present one back. */
export function withCourse<T>(c: Course, fn: () => T): T {
  const now = course;
  if (c === now) return fn();
  setCourse(c);
  try {
    return fn();
  } finally {
    setCourse(now);
  }
}

/** The schedule key for a card (Dunia recycled words point at their Kelas card). */
export function srsKey(cardId: string): string {
  return content.alias.get(cardId) ?? cardId;
}

/** A dialogue line's (or reply's) meaning in the UI language; English where the Japanese is missing. An English course line has a
 *  Malay meaning (`my`) and no English one: the line itself is English. */
export function lineMeaning(l: { en: string; ja?: string; my?: string }, lang: string): string {
  // A Japanese course line has an empty Japanese meaning: nothing to show on a Japanese screen.
  return lang === 'ja' && l.ja != null ? l.ja : (lang === 'ms' && l.my) || l.en;
}

/** A title or meaning in the UI language, from fields in Japanese, English and (English course) Malay. */
export function support(x: { en?: string | null; ja?: string | null; my?: string | null }, lang: Lang): string {
  return (lang === 'ja' && x.ja) || (lang === 'ms' && x.my) || x.en || '';
}

/** A pattern's example in the UI language. */
export function frameMeaning(f: Frame, lang: Lang): string {
  return support({ en: f.meaning_en, ja: f.meaning_ja, my: f.meaning_my }, lang);
}

/** A card's note in the UI language. */
export function cardNote(card: Card, lang: Lang): string | null {
  return (lang === 'ja' && card.note_ja) || (lang === 'ms' && card.note_my) || card.note;
}

/** Japanese learners see Japanese; English and Malay interfaces show the English meaning (a Malay interface shows Malay for an English word). */
export function gloss(card: Card, lang: Lang): string {
  return lang === 'ja' ? card.gloss_ja : (lang === 'ms' && card.gloss_my) || card.gloss_en;
}
