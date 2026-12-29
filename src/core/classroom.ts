// Class runs (teacher mode, Sam 17 Nov 2026): a chapter, a Jambatan scene, a Cari Benda board, a Nombor & Masa part, a Sudah & Selalu part, a Lebih & Paling part or a
// Sebab & Kalau part, shown
// on a projector one slide at a time and paced by the teacher. Everything is open, whatever the device's learner has unlocked.
// Slides are built from the content only; the run (src/views/classroom.ts) plays on a copy of the learner (beginClassRun in
// state.ts), so nothing here can reach the learner's data. Kept free of DOM code so it can be tested.
import { content, srsKey } from './content';
import { KALA_L2_CHAPTER, round as kalaRound, type KalaPart, type KalaQuestion } from './kala';
import { round as bandingRound, type BandingPart, type BandingQuestion } from './banding';
import { round2 as bandingRound2, type BandingPart2, type BandingQuestion2 } from './banding2';
import { round as sambungRound, type SambungPart, type SambungQuestion } from './sambung';
import { round2 as sambungRound2 } from './sambung2';
import { l2Open, round as sifatRound, round2 as sifatRound2, type SifatPart, type SifatQuestion } from './sifat';
import { round, type NumberLevel, type PartId, type Question } from './nombor';
import { stretchPack } from './progress';
import { cariCards, CARI_BOARD, distractors, otherLineReplies, type ReplyOption } from './session';
import type { ScenarioLine } from './types';
import { shuffle } from './ui';

export type ClassSource =
  | { kind: 'chapter'; chapter: number }
  /** A Jambatan scene (its words and Laju!). */
  | { kind: 'scene'; sceneId: string }
  /** A Cari Benda board: any Dunia scene with at least four drawn objects. */
  | { kind: 'board'; sceneId: string }
  | { kind: 'nombor'; part: PartId }
  /** Sudah & Selalu (Malay only): a part's explorer and its round of 8; `level: 2` is Level 2 (chapters 9 to 11, all open). */
  | { kind: 'kala'; lang: 'ms'; part: KalaPart; level?: 2 }
  /** Lebih & Paling (Malay only, Level 1): a part's explorer and its round of 8. */
  | { kind: 'banding'; lang: 'ms'; part: BandingPart | BandingPart2; level?: 2 }
  /** Sebab & Kalau (Malay only, Level 1): a part's explorer and its round of 8. */
  | { kind: 'sambung'; lang: 'ms'; part: SambungPart; level?: 2 }
  /** Warna & Saiz (Malay only): a part's explorer and its round of 8; `level: 2` is Level 2 (chapters 8 and 15, all open). */
  | { kind: 'sifat'; lang: 'ms'; part: SifatPart; level?: 2 }
  /** A mixed set from several chapters, chosen beforehand (a quick class, src/core/kilat.ts): cards, patterns and dialogue lines by ID. */
  | { kind: 'mix'; words?: string[]; frames?: string[]; lines?: string[] };

/** 'words' = the chapter's Sedia Kelas words; 'allwords' = every word of the chapter's own pack (Sam, 18 Nov 2026). */
/** 'hear' = Laju! by ear (the word is read aloud and hidden), 'say' = the meaning is shown and the class says the word, 'replies' = single reply steps (mixed sets). */
/** 'check' = the exit check of a class lesson: a few words, frames and reply steps of the chapter mixed (Sam, 22 Dec 2026). */
export type ClassActivity = 'words' | 'allwords' | 'frames' | 'dialogue' | 'xwords' | 'xframes' | 'xdialogue' | 'cari' | 'xcari' | 'laju' | 'nombor' | 'kala' | 'banding' | 'sambung' | 'sifat' | 'explore' | 'check' | 'hear' | 'say' | 'replies';

export type Slide =
  | { kind: 'word'; cardId: string }
  /** bank: the tiles in their shuffled order (with ⚡ decoys). */
  | { kind: 'frame'; frameId: string; bank: string[] }
  /** One line of a dialogue scene; the lines before it are on screen too. */
  | { kind: 'line'; lineId: string; index: number; lines: string[] }
  /** A reply step: the class calls out one of the options, then the teacher reveals. */
  | { kind: 'reply'; lineId: string; index: number; lines: string[]; options: ReplyOption[] }
  | { kind: 'cari'; sceneId: string; cardId: string; board: string[] }
  /** hear: the word is read aloud and shown only with the answer. */
  | { kind: 'laju'; cardId: string; options: string[]; hear?: true }
  /** The meaning is shown; the class says the word. */
  | { kind: 'say'; cardId: string }
  | { kind: 'nm'; part: PartId; q: Question }
  /** Nombor & Masa: the part's hands-on explorer (roll the numbers, turn the calendar, spin the clock). */
  | { kind: 'explore'; part: PartId }
  /** Sudah & Selalu: one question of the round (read, pick, build or reply). */
  | { kind: 'kq'; part: KalaPart; q: KalaQuestion }
  /** Sudah & Selalu: the part's hands-on explorer (move the marker along the timeline, tick the week strip, watch the ladder). */
  | { kind: 'kexplore'; part: KalaPart; level?: 2 }
  /** Lebih & Paling: one question of the round (read, pick, build or reply). */
  | { kind: 'bq'; part: BandingPart | BandingPart2; q: BandingQuestion | BandingQuestion2 }
  /** Lebih & Paling: the part's hands-on explorer (move the bars or the gauge; the sentence follows). */
  | { kind: 'bexplore'; part: BandingPart | BandingPart2; level?: 2 }
  /** Sebab & Kalau: one question of the round (read, pick, build or reply). */
  | { kind: 'sq'; part: SambungPart; q: SambungQuestion }
  /** Sebab & Kalau: the part's hands-on explorer (put the steps in order, choose a reason, the 👍 and 👎, a branch). */
  | { kind: 'sexplore'; part: SambungPart; level?: 2 }
  /** Warna & Saiz: one question of the round (read, pick, build or reply). */
  | { kind: 'fq'; part: SifatPart; q: SifatQuestion }
  /** Warna & Saiz: the part's hands-on explorer (a thing and its colour, two sizes, a taste, a face, a choice). */
  | { kind: 'fexplore'; part: SifatPart; level?: 2 };

/** The exit check: this many word questions (Laju!), frames and reply steps, in that order. */
export const CHECK_WORDS = 4;
export const CHECK_FRAMES = 2;
export const CHECK_REPLIES = 2;

/** At most this many Cari Benda rounds in one class run. */
export const CLASS_CARI_ROUNDS = 8;
/** A Sudah & Selalu class round: 8 slides, as in the app. */
export const KALA_CLASS_QUESTIONS = 8;
/** A Lebih & Paling class round: 8 slides, as in the app. */
export const BANDING_CLASS_QUESTIONS = 8;
/** A Sebab & Kalau class round: 8 slides, as in the app. */
export const SAMBUNG_CLASS_QUESTIONS = 8;
/** A Warna & Saiz class round: 8 slides, as in the app. */
export const SIFAT_CLASS_QUESTIONS = 8;

function chapterPack(n: number) {
  return content.chapters.find((c) => c.chapter === n);
}

/** The chapter's picture scene for Cari Benda (its Sedia Kelas scene, when it has at least four drawn objects). */
export function chapterBoard(n: number): string | null {
  const scene = chapterPack(n)?.sedia_kelas.scene;
  return scene && content.scenes.some((s) => s.id === scene) && cariCards(scene).length >= 4 ? scene : null;
}

/** Dunia scenes that make a Cari Benda board. */
export function boards(): string[] {
  return content.scenes.filter((s) => cariCards(s.id).length >= 4).map((s) => s.id);
}

export function jambatanScenes(): string[] {
  return content.scenes.filter((s) => s.world.id === 'jambatan').map((s) => s.id);
}

function lajuPool(ids: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    const c = content.cards.get(id);
    const k = srsKey(id);
    if (!c || c.recognise_only || seen.has(k)) continue;
    seen.add(k);
    out.push(id);
  }
  return out;
}

/** What a source offers, with the number of slides each activity would have (0 = not offered). */
export function activities(src: ClassSource): Array<{ id: ClassActivity; count: number }> {
  const out: Array<{ id: ClassActivity; count: number }> = [];
  const push = (id: ClassActivity, count: number) => count > 0 && out.push({ id, count });
  if (src.kind === 'chapter') {
    const ch = chapterPack(src.chapter);
    const x = stretchPack(src.chapter);
    if (ch) {
      push('words', ch.sedia_kelas.cards.length);
      push('allwords', ch.cards.length);
      push('frames', ch.frames.length);
      push('dialogue', ch.scenario.lines.length);
    }
    if (x) {
      push('xwords', x.cards.length);
      push('xframes', x.frames.length);
      push('xdialogue', x.scenario.lines.length);
    }
    const board = chapterBoard(src.chapter);
    if (board) push('cari', Math.min(CLASS_CARI_ROUNDS, cariCards(board).length));
    if (x?.cari) push('xcari', Math.min(CLASS_CARI_ROUNDS, x.cards.filter((c) => c.image).length));
    if (ch) push('laju', lajuPool([...ch.cards.map((c) => c.id), ...ch.sedia_kelas.cards]).length);
    if (ch) push('check', checkSize(src.chapter));
  } else if (src.kind === 'scene') {
    const sc = content.scenes.find((s) => s.id === src.sceneId);
    if (sc) {
      push('words', sc.cards.length);
      if (cariCards(sc.id).length >= 4) push('cari', Math.min(CLASS_CARI_ROUNDS, cariCards(sc.id).length));
      push('laju', lajuPool(sc.cards.map((c) => c.id)).length);
    }
  } else if (src.kind === 'board') {
    push('cari', Math.min(CLASS_CARI_ROUNDS, cariCards(src.sceneId).length));
  } else if (src.kind === 'mix') {
    const words = (src.words ?? []).filter((id) => content.cards.has(id)).length;
    const frames = (src.frames ?? []).filter((id) => content.frames.has(id)).length;
    const lines = (src.lines ?? []).filter((id) => content.lines.has(id)).length;
    push('laju', words);
    push('hear', words);
    push('say', words);
    push('frames', frames);
    push('replies', lines);
    push('check', words + frames + lines);
  } else if (src.kind === 'kala') {
    push('explore', 1);
    push('kala', KALA_CLASS_QUESTIONS);
  } else if (src.kind === 'banding') {
    push('explore', 1);
    push('banding', BANDING_CLASS_QUESTIONS);
  } else if (src.kind === 'sambung') {
    push('explore', 1);
    push('sambung', SAMBUNG_CLASS_QUESTIONS);
  } else if (src.kind === 'sifat') {
    push('explore', 1);
    push('sifat', SIFAT_CLASS_QUESTIONS);
  } else {
    push('explore', 1);
    push('nombor', 8);
  }
  return out;
}

/**
 * A dialogue as slides: one per line. A reply step (the class calls out one of three replies) is a line with wrong replies of its own
 * (a ⚡ dialogue) or, in a chapter dialogue, every line after the first, whose wrong replies are other lines of the same dialogue,
 * the same way the app builds it (Sam, 18 Nov 2026). The first line, and a ⚡ line with no wrong replies, are plain line slides.
 */
function dialogueSlides(lines: ScenarioLine[], stretch: boolean): Slide[] {
  const ids = lines.map((l) => l.id);
  return lines.map((l, index) => {
    if (index > 0 && (stretch ? l.choices?.length : true)) {
      // A chapter dialogue whose lines carry their own wrong replies (the English course) uses those, as the app's reply step does.
      const right: ReplyOption = { ms: l.ms, en: l.en, ja: l.ja, my: l.my, correct: true, lineId: l.id };
      const wrong: ReplyOption[] = stretch || l.choices?.length
        ? l.choices!.slice(0, 2).map((ms, i) => ({ ms, en: l.choices_en?.[i] ?? '', ja: l.choices_ja?.[i], ...(l.choices_why ? { my: l.choices_my?.[i], why: true } : {}), correct: false }))
        : otherLineReplies(lines, index);
      return { kind: 'reply' as const, lineId: l.id, index, lines: ids, options: shuffle([right, ...wrong]) };
    }
    return { kind: 'line' as const, lineId: l.id, index, lines: ids };
  });
}

function cariSlides(sceneId: string, targets: string[], board?: (target: string) => string[]): Slide[] {
  const all = cariCards(sceneId).map((c) => c.id);
  return shuffle(targets)
    .slice(0, CLASS_CARI_ROUNDS)
    .map((cardId) => ({ kind: 'cari' as const, sceneId, cardId, board: board ? board(cardId) : all }));
}

function lajuSlides(ids: string[]): Slide[] {
  return shuffle(lajuPool(ids)).map((cardId) => {
    const card = content.cards.get(cardId)!;
    return { kind: 'laju' as const, cardId, options: shuffle([cardId, ...distractors(card).map((c) => c.id)]) };
  });
}

/** How many slides the chapter's exit check has. */
function checkSize(n: number): number {
  const ch = chapterPack(n);
  if (!ch) return 0;
  const words = Math.min(CHECK_WORDS, lajuPool([...ch.sedia_kelas.cards, ...ch.cards.map((c) => c.id)]).length);
  const frames = Math.min(CHECK_FRAMES, ch.frames.length);
  const replies = Math.min(CHECK_REPLIES, Math.max(0, ch.scenario.lines.length - 1));
  return words + frames + replies;
}

/**
 * The exit check of a class lesson: word meanings first (Laju!, from the Sedia Kelas words, then the rest of the pack), then
 * tile-order frames, then reply steps of the chapter dialogue, each drawn afresh, so a second class meets other items.
 */
function checkSlides(n: number): Slide[] {
  const ch = chapterPack(n);
  if (!ch) return [];
  const prep = new Set(ch.sedia_kelas.cards);
  const pool = lajuPool([...ch.sedia_kelas.cards, ...ch.cards.map((c) => c.id)]);
  const words = [...shuffle(pool.filter((id) => prep.has(id))), ...shuffle(pool.filter((id) => !prep.has(id)))].slice(0, CHECK_WORDS);
  const laju = lajuSlides(words).sort((a, b) => words.indexOf((a as { cardId: string }).cardId) - words.indexOf((b as { cardId: string }).cardId));
  const frames = shuffle(ch.frames)
    .slice(0, CHECK_FRAMES)
    .map((f): Slide => ({ kind: 'frame', frameId: f.id, bank: bankOrder(f.example, f.decoys ?? []) }));
  const steps = dialogueSlides(ch.scenario.lines, false).filter((s) => s.kind === 'reply');
  const replies = shuffle(steps).slice(0, CHECK_REPLIES).sort((a, b) => (a as { index: number }).index - (b as { index: number }).index);
  return [...laju, ...frames, ...replies];
}

/** The slides of a mixed set, in the order the planner chose. */
function mixSlides(src: Extract<ClassSource, { kind: 'mix' }>, activity: ClassActivity): Slide[] {
  const words = (src.words ?? []).filter((id) => content.cards.has(id));
  const race = (hear: boolean): Slide[] =>
    words.map((cardId) => ({ kind: 'laju', cardId, options: shuffle([cardId, ...distractors(content.cards.get(cardId)!).map((c) => c.id)]), ...(hear ? { hear: true as const } : {}) }));
  const frames = (): Slide[] => (src.frames ?? []).flatMap((id) => {
    const f = content.frames.get(id);
    return f ? [{ kind: 'frame' as const, frameId: f.id, bank: bankOrder(f.example, f.decoys ?? []) }] : [];
  });
  const replies = (): Slide[] => (src.lines ?? []).flatMap((id) => {
    const ref = content.lines.get(id);
    return ref ? dialogueSlides(ref.lines, false).filter((s) => s.kind === 'reply' && s.lineId === id) : [];
  });
  switch (activity) {
    case 'laju': return race(false);
    case 'hear': return race(true);
    case 'say': return words.map((cardId) => ({ kind: 'say', cardId }));
    case 'frames': return frames();
    case 'replies': return replies();
    case 'check': return [...race(false), ...frames(), ...replies()];
    default: return [];
  }
}

/** The slides of one class activity. Option and tile orders are fixed here, so Back shows the same slide again. */
export function buildSlides(src: ClassSource, activity: ClassActivity, level: NumberLevel = 'n10'): Slide[] {
  if (src.kind === 'sifat') {
    // The class is a teacher's tool: everything is open, so «yang» includes the chapter 6 «Yang mana?» items (labelled «Bab 6»).
    // Level 2 in class is level 15 (chapter 8 and 15 items, each labelled «Bab 8» / «Bab 15»); a part with no Level 2 has none.
    if (src.level === 2) {
      if (!l2Open(src.part, 15)) return [];
      if (activity === 'explore') return [{ kind: 'fexplore', part: src.part, level: 2 }];
      return activity === 'sifat' ? sifatRound2(src.part, Math.random, SIFAT_CLASS_QUESTIONS, 15).map((q) => ({ kind: 'fq' as const, part: src.part, q })) : [];
    }
    if (activity === 'explore') return [{ kind: 'fexplore', part: src.part }];
    return activity === 'sifat' ? sifatRound(src.part, Math.random, SIFAT_CLASS_QUESTIONS, 6).map((q) => ({ kind: 'fq' as const, part: src.part, q })) : [];
  }
  if (src.kind === 'sambung') {
    // Level 2 in class: the chapter 14 linkers, every part open, each question labelled «Bab N».
    if (activity === 'explore') return [{ kind: 'sexplore', part: src.part, ...(src.level === 2 ? { level: 2 as const } : {}) }];
    return activity === 'sambung' ? (src.level === 2 ? sambungRound2 : sambungRound)(src.part, Math.random, SAMBUNG_CLASS_QUESTIONS).map((q) => ({ kind: 'sq' as const, part: src.part, q })) : [];
  }
  if (src.kind === 'banding') {
    // Level 2 in class: chapter 16, every Level 2 part open (distance, age, «Siapa», the two ter-).
    if (activity === 'explore') return [{ kind: 'bexplore', part: src.part, ...(src.level === 2 ? { level: 2 as const } : {}) }];
    if (activity !== 'banding') return [];
    const qs: Array<BandingQuestion | BandingQuestion2> = src.level === 2 ? bandingRound2(src.part as BandingPart2, Math.random, BANDING_CLASS_QUESTIONS) : bandingRound(src.part as BandingPart, Math.random, BANDING_CLASS_QUESTIONS);
    return qs.map((q) => ({ kind: 'bq' as const, part: src.part, q }));
  }
  if (src.kind === 'kala') {
    // Level 2 in class is level 11: every part open, chapter 9, 10 and 11 items together, each labelled «Bab 9» … «Bab 11».
    const l2 = src.level === 2 ? KALA_L2_CHAPTER : undefined;
    if (activity === 'explore') return [{ kind: 'kexplore', part: src.part, ...(l2 ? { level: 2 as const } : {}) }];
    return activity === 'kala' ? kalaRound(src.part, Math.random, KALA_CLASS_QUESTIONS, l2).map((q) => ({ kind: 'kq' as const, part: src.part, q })) : [];
  }
  if (src.kind === 'nombor') {
    if (activity === 'explore') return [{ kind: 'explore', part: src.part }];
    return activity === 'nombor' ? round(src.part, Math.random, level).map((q) => ({ kind: 'nm' as const, part: src.part, q })) : [];
  }
  if (src.kind === 'mix') return mixSlides(src, activity);
  if (src.kind === 'board') return activity === 'cari' ? cariSlides(src.sceneId, cariCards(src.sceneId).map((c) => c.id)) : [];
  if (src.kind === 'scene') {
    const sc = content.scenes.find((s) => s.id === src.sceneId);
    if (!sc) return [];
    if (activity === 'words') return sc.cards.map((c) => ({ kind: 'word' as const, cardId: c.id }));
    if (activity === 'cari') return cariSlides(sc.id, cariCards(sc.id).map((c) => c.id));
    if (activity === 'laju') return lajuSlides(sc.cards.map((c) => c.id));
    return [];
  }
  const ch = chapterPack(src.chapter);
  const x = stretchPack(src.chapter);
  const frameSlide = (f: { id: string; example: string; decoys?: string[] }): Slide => ({ kind: 'frame', frameId: f.id, bank: bankOrder(f.example, f.decoys ?? []) });
  switch (activity) {
    case 'words':
      return ch ? ch.sedia_kelas.cards.map((cardId) => ({ kind: 'word' as const, cardId })) : [];
    case 'allwords':
      return ch ? ch.cards.map((c) => ({ kind: 'word' as const, cardId: c.id })) : [];
    case 'frames': {
      if (!ch) return [];
      const prep = new Set(ch.sedia_kelas.frames);
      return [...ch.frames.filter((f) => prep.has(f.id)), ...ch.frames.filter((f) => !prep.has(f.id))].map(frameSlide);
    }
    case 'dialogue':
      return ch ? dialogueSlides(ch.scenario.lines, false) : [];
    case 'xwords':
      return x ? x.cards.map((c) => ({ kind: 'word' as const, cardId: c.id })) : [];
    case 'xframes':
      return x ? x.frames.map(frameSlide) : [];
    case 'xdialogue':
      return x ? dialogueSlides(x.scenario.lines, true) : [];
    case 'cari': {
      const board = chapterBoard(src.chapter);
      return board ? cariSlides(board, cariCards(board).map((c) => c.id)) : [];
    }
    case 'xcari': {
      if (!x?.cari) return [];
      const drawn = x.cards.filter((c) => c.image).map((c) => c.id);
      const core = x.cari.core.filter((id) => content.cards.get(id)?.image);
      return cariSlides(x.cari.scene, drawn, (target) => {
        const others = shuffle(drawn.filter((id) => id !== target)).slice(0, 2);
        return shuffle([target, ...others, ...shuffle(core).slice(0, CARI_BOARD - 1 - others.length)]);
      });
    }
    case 'laju':
      return ch ? lajuSlides([...ch.cards.map((c) => c.id), ...ch.sedia_kelas.cards]) : [];
    case 'check':
      return checkSlides(src.chapter);
  }
  return [];
}

/** Tiles in a shuffled order that is never the sentence itself. */
export function bankOrder(example: string, decoys: string[]): string[] {
  const words = example.split(/\s+/).filter(Boolean);
  if (words.length + decoys.length < 2) return [...words, ...decoys];
  for (let i = 0; i < 12; i++) {
    const s = shuffle([...words, ...decoys]);
    if (s.join(' ') !== [...words, ...decoys].join(' ') && s.filter((w) => !decoys.includes(w)).join(' ') !== words.join(' ')) return s;
  }
  return [...words, ...decoys].reverse();
}

/** How many options the number keys can choose on a slide (frames: the tiles in the bank). */
export function optionCount(s: Slide): number {
  switch (s.kind) {
    case 'reply':
      return s.options.length;
    case 'laju':
      return s.options.length;
    case 'cari':
      return s.board.length;
    case 'nm':
      return s.q.dir === 'build' ? s.q.blocks?.length ?? 0 : s.q.options.length;
    case 'kq':
    case 'bq':
    case 'sq':
    case 'fq':
      return s.q.dir === 'build' ? s.q.blocks?.length ?? 0 : s.q.options.length;
    case 'frame':
      return s.bank.length;
    default:
      return 0;
  }
}

/** The index of the right option, where a slide has one. */
export function rightOption(s: Slide): number | null {
  switch (s.kind) {
    case 'reply':
      return s.options.findIndex((o) => o.correct);
    case 'laju':
      return s.options.indexOf(s.cardId);
    case 'cari':
      return s.board.indexOf(s.cardId);
    case 'nm':
    case 'kq':
    case 'bq':
    case 'sq':
    case 'fq':
      return s.q.dir === 'build' ? null : s.q.answer;
    default:
      return null;
  }
}

/**
 * The teacher-paced run: one slide at a time, nothing timed, nothing advances by itself. Next reveals first where a slide has
 * an answer to reveal (so a two-button clicker is enough), then moves on; Back goes to the slide before, unrevealed.
 */
export class ClassRun {
  index = 0;
  revealed = false;
  /** The option the class chose (0-based), shown before the reveal. */
  chosen: number | null = null;
  /** Frames and Nombor / Sudah & Selalu build questions: the bank tiles placed, in order (indices into the bank). */
  built: number[] = [];
  /** Laju!: answers right in this run (shown on screen only; never saved). */
  right = 0;
  readonly answered = new Set<number>();

  constructor(readonly slides: Slide[]) {}

  get slide(): Slide | undefined {
    return this.slides[this.index];
  }

  get done(): boolean {
    return this.index >= this.slides.length;
  }

  /** A line of a dialogue and the explorers have nothing to reveal (R still shows a line's translation). */
  hasAnswer(s: Slide | undefined = this.slide): boolean {
    return !!s && s.kind !== 'line' && s.kind !== 'explore' && s.kind !== 'kexplore' && s.kind !== 'bexplore' && s.kind !== 'sexplore' && s.kind !== 'fexplore';
  }

  private reset(): void {
    this.revealed = false;
    this.chosen = null;
    this.built = [];
  }

  reveal(): void {
    if (this.done) return;
    this.revealed = true;
  }

  /** Returns what happened: 'revealed' (first press on an unrevealed slide with an answer), 'moved' or 'end'. */
  next(): 'revealed' | 'moved' | 'end' {
    if (this.done) return 'end';
    if (this.hasAnswer() && !this.revealed) {
      this.reveal();
      return 'revealed';
    }
    this.index++;
    this.reset();
    return this.done ? 'end' : 'moved';
  }

  back(): boolean {
    if (this.index === 0) return false;
    this.index = Math.min(this.index, this.slides.length) - 1;
    this.reset();
    return true;
  }

  /** Number key n (1-based). Laju! marks at once; a frame or build question places the nth tile still in the bank. */
  choose(n: number): boolean {
    const s = this.slide;
    if (!s || this.revealed || n < 1 || n > optionCount(s)) return false;
    if (s.kind === 'frame' || ((s.kind === 'nm' || s.kind === 'kq' || s.kind === 'bq' || s.kind === 'sq' || s.kind === 'fq') && s.q.dir === 'build')) {
      const left = [...Array(optionCount(s)).keys()].filter((i) => !this.built.includes(i));
      if (n > left.length) return false;
      this.built.push(left[n - 1]);
      return true;
    }
    this.chosen = n - 1;
    if (s.kind === 'laju') {
      this.revealed = true;
      if (!this.answered.has(this.index)) {
        this.answered.add(this.index);
        if (this.chosen === rightOption(s)) this.right++;
      }
    }
    return true;
  }

  /** Take a placed tile back (frames and build questions). */
  unplace(pos: number): void {
    if (!this.revealed) this.built.splice(pos, 1);
  }
}
