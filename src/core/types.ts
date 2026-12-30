// Shared data shapes. Card fields match the Hanashishou word-library format (spec 5.5).
import type { Course } from './course';
import type { ScoreRecords } from './score';

export type LinkType = 'babak' | 'bunyi' | 'kanji' | 'pinjam' | 'keluarga' | 'pasangan' | 'amaran' | 'hook_saya';

export interface Link {
  type: LinkType;
  target?: string;
  text?: string;
}

export interface Card {
  id: string;
  lang: Course;
  term: string;
  gloss_en: string;
  gloss_ja: string;
  /** The Malay meaning of a word of another course (a Malay word needs none). */
  gloss_my?: string;
  pos: string;
  affix_tag: string;
  note: string | null;
  /** Japanese version of the note, where the note is written in two languages (shown when the UI is Japanese). */
  note_ja?: string | null;
  note_my?: string | null;
  /** Cards too close in meaning to be wrong answers for this one («hi» for «hello»). */
  near?: string[];
  /** A register label shown as a chip: 'formal' = formal or written use (speech prefers another word, given in the note). */
  register?: 'formal';
  links: Link[];
  scene: string;
  chapter: number;
  image?: string;
  seen_in_class?: number;
  recognise_only?: boolean;
}

/** A title: `ms` is the text in the language of the course (Malay in the Malay course, English in the English one); `en`, `ja` and `my`
 *  (Malay, for another course) are its meaning. */
export interface Text3 {
  ms: string;
  en: string;
  ja?: string | null;
  my?: string | null;
}

export interface Frame {
  id: string;
  frame: string;
  example: string;
  meaning_en: string;
  meaning_ja?: string | null;
  meaning_my?: string | null;
  /** Other sentences on the same pattern, kept in the pack itself (English course; Malay's are in content/susun/alternatives.json). */
  more?: Array<{ ms: string; en: string; ja?: string | null; my?: string | null }>;
  /** ⚡ frames: near-miss tiles that must be left out (design note section 4). */
  decoys?: string[];
}

export interface ScenarioLine {
  id: string;
  speaker: string;
  /** The line, in the language of the course (the name is from when Malay was the only course). */
  ms: string;
  en: string;
  my?: string;
  /** Japanese draft of the line (content/source/ja-support.json), shown when the UI is Japanese. */
  ja?: string;
  /** ⚡ dialogue: the line is a reply step; these are the wrong replies (Malay), shown with the line itself. */
  choices?: string[];
  /** English for each wrong reply, in the same order (shown after answering). */
  choices_en?: string[];
  /** Japanese for each wrong reply, in the same order. */
  choices_ja?: string[];
  choices_my?: string[];
  /** choices_en / _ja / _my say why the reply is wrong (English course), not what it means. */
  choices_why?: boolean;
  /** ⚡ dialogue: a usage note on this line (Sam, 17 Nov 2026: «bungkus» vs «balut»), shown directly under its own line (B3). */
  note?: string;
  note_ja?: string;
  note_my?: string;
}

export interface KelasPack {
  schema: string;
  lang: Course;
  kind: 'kelas';
  id: string;
  chapter: number;
  status: 'live' | 'draft';
  title: Text3;
  /** What the learner can do after the chapter (English course). */
  can?: { en: string; ja: string; my: string };
  cards: Card[];
  frames: Frame[];
  scenario: { title_en: string | null; title_ja?: string | null; title_my?: string | null; lines: ScenarioLine[] };
  sedia_kelas: { cards: string[]; frames: string[]; scene: string | null };
}

export interface DuniaPack {
  schema: string;
  lang: Course;
  kind: 'dunia';
  id: string;
  chapter: number;
  status: 'live' | 'draft';
  world: { id: string; ms: string; en: string; ja?: string | null };
  title: Text3;
  setting: { en: string | null; ja?: string | null };
  cards: Card[];
}

/**
 * A chapter's ⚡ stage (content/ms/stretch/xNN.json). Its cards are the chapter's extension rows («ChN (extension)»);
 * they are never added to the chapter pack, so chapter progress, stamps, Sedia Kelas and the learning path do not change.
 * Another course's stage (content/<lang>/stretch/xNN.json) is read into the same shape by packs.ts.
 */
export interface StretchPack {
  schema: string;
  lang: Course;
  kind: 'stretch';
  id: string;
  chapter: number;
  status: 'live' | 'draft';
  title: Text3;
  cards: Card[];
  frames: Frame[];
  scenario: { title_en: string | null; title_ja?: string | null; title_my?: string | null; lines: ScenarioLine[] };
  /**
   * Cari Benda ⚡ (design note section 4), only where the chapter has a picture scene and at least four extension nouns can be
   * drawn: `scene` is that Dunia scene (its world and title frame the board), `core` the drawn core objects mixed in.
   */
  cari?: { scene: string; core: string[] };
}

export type Pack = KelasPack | DuniaPack | StretchPack;

/** SM-2 card state, the same shape as Hanashishou's SrsState (plus `last`, the last review time). */
export interface SrsState {
  ease: number;
  interval: number; // days
  reps: number;
  due: number; // epoch ms
  lapses: number;
  last?: number; // epoch ms
}

export type QuestionType = 'meaning' | 'usage' | 'pronunciation' | 'grammar' | 'other';

export interface ItemContext {
  kind: 'card' | 'frame' | 'line' | 'general';
  id?: string;
  /** The Malay text the question is about, copied so the teacher can read it without the app. */
  text?: string;
  chapter?: number;
}

export interface Question {
  id: string;
  createdAt: string;
  type: QuestionType;
  text: string;
  context: ItemContext;
  answered: boolean;
}

export interface ContentReport {
  id: string;
  createdAt: string;
  kind: 'error' | 'better_example';
  text: string;
  context: ItemContext;
}

export interface Stamp {
  id: string;
  /** ready = class prep, dialogue = the chapter dialogue played once, chapter = every card known, stretch = ⚡ done. */
  kind: 'day' | 'ready' | 'dialogue' | 'chapter' | 'stretch';
  date: string; // YYYY-MM-DD
  chapter?: number;
  /** The course of a chapter stamp; absent for Malay (and for day stamps). */
  course?: Course;
}

export interface Settings {
  lang: 'ja' | 'en' | 'ms';
  theme: 'auto' | 'light' | 'dark';
  kanaHints: boolean;
  backupReminder: boolean;
  speechRate: number;
  /** Colour palette (light and dark variants each); see styles.css [data-palette]. */
  palette: 'kancil' | 'cyan' | 'royal' | 'rebel';
  /** Text size: sets the root font size, everything else is in rem. */
  textSize: 's' | 'm' | 'l' | 'xl';
  /** Show points, speed bonus and combo during practice (records are kept either way). */
  showPoints: boolean;
  /** Outline the next step, with a short tip, when the learner has paused for a long time (src/core/nudge.ts). Absent = on, so an older saved state stays as it is. */
  nudge?: boolean;
}

export interface AppState {
  schemaVersion: 1;
  createdAt: string;
  profile: { name: string; onboarded: boolean; persisted?: boolean; voice?: 'ms' | 'id' | 'none'; /** The course (src/core/course.ts); absent means Malay. */ course?: Course; /** Where the learner starts in each course, for one who is not a beginner (set with a new student); absent: chapter 1. */ start?: Partial<Record<Course, number>>; /** Came in through the first-visit screens (30 Dec 2026 on): Home starts short (src/core/firstvisit.ts). */ fresh?: boolean };
  settings: Settings;
  srs: Record<string, SrsState>;
  /** Times a card's term has been shown, for fading katakana hints. */
  kanaSeen: Record<string, number>;
  frames: Record<string, { tries: number; correct: number; last?: string }>;
  /** Reply steps per dialogue line ID (the line chosen as the reply). Added for the ⚡ stage; migrate() fills it. */
  lines: Record<string, { tries: number; correct: number; last?: string }>;
  /**
   * Full play-throughs per dialogue ('c04' = the chapter 4 dialogue, 'x04' = the ⚡ 4 dialogue): the best score (reply steps
   * right on the first try in one play-through), the number of reply steps, and plays. Sam, 17 Nov 2026: the dialogue 🔥 needs
   * 60 % (rounded up). Added after Build A; migrate() fills it.
   */
  dialogues: Record<string, { best: number; total: number; plays: number; last?: string }>;
  myHooks: Record<string, string>;
  questions: Question[];
  reports: ContentReport[];
  stamps: Stamp[];
  /** Seconds studied per local day (YYYY-MM-DD). */
  studySeconds: Record<string, number>;
  howToSeen: Record<string, boolean>;
  lastBackupAt?: string;
  /** Personal bests for points (src/core/score.ts). */
  scores: ScoreRecords;
  /**
   * Wrong answers in every game (Sam, 17 Nov 2026): the most recent MISTAKE_CAP entries and a count per item. Added with
   * teacher mode; migrate() gives old saves an empty log (schemaVersion unchanged). Class runs never write to it.
   */
  mistakes: MistakeLog;
  /** Nombor & Masa rounds played per part (practice only; for the progress report). Added with teacher mode. */
  nombor: Record<string, { plays: number; best: number; total: number; last?: string }>;
  /**
   * Sudah & Selalu rounds played per language and part (practice only; for the progress report): kala.ms.sudah …
   * Added 3 Dec 2026; migrate() gives old saves an empty record.
   */
  kala: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Lebih & Paling rounds played per language and part (practice only; for the progress report): banding.ms.lebih …
   * Added 4 Dec 2026; migrate() gives old saves an empty record.
   */
  banding: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Sebab & Kalau rounds played per language and part (practice only; for the progress report): sambung.ms.sebab …
   * Added 4 Dec 2026; migrate() gives old saves an empty record.
   */
  sambung: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Warna & Saiz rounds played per language and part (practice only; for the progress report): sifat.ms.warna …
   * Added 8 Dec 2026; migrate() gives old saves an empty record.
   */
  sifat: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Warna & Saiz Level 2 rounds (chapters 8 and 15), kept apart from Level 1: sifat2.ms.warna …
   * Added 9 Dec 2026; migrate() gives old saves an empty record.
   */
  sifat2: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Sudah & Selalu Level 2 rounds (chapters 9 to 11), kept apart from Level 1: kala2.ms.sudah …
   */
  kala2: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Sebab & Kalau Level 2 rounds (chapter 14), kept apart from Level 1: sambung2.ms.sebab …
   * Added 11 Dec 2026; migrate() gives old saves an empty record.
   */
  sambung2: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Lebih & Paling Level 2 rounds (chapter 16), kept apart from Level 1: banding2.ms.ter …
   * Added 11 Dec 2026; migrate() gives old saves an empty record.
   */
  banding2: Record<string, Record<string, { plays: number; best: number; total: number; last?: string }>>;
  /**
   * Concept review (Sam, 22 Dec 2026; src/core/review.ts): the trainer concepts the learner missed, by concept ID
   * ("kala:ms2:sudah", "nombor:jam"). Optional: absent until the first miss, and removed when the last concept clears, so
   * old saves and seeded states are unchanged. Class runs never write to it.
   */
  review?: Record<string, ConceptReview>;
  /**
   * Stories read (src/core/cerita.ts), by story: «c04», «en:c04». Optional like `review`: absent until the first story is finished, so old saves
   * and seeded states are unchanged.
   */
  cerita?: Record<string, { best: number; total: number; plays: number; last?: string }>;
  /**
   * How the ideas are going (src/core/review.ts): the learner's last answers on each concept, newest last, «1» right and «0» not. Optional:
   * absent until the first answer. The revision page and the concept ladders read it.
   */
  ideas?: Record<string, string>;
  /** Revision (src/core/kaji.ts): the tests taken, by stretch of chapters: «1-3», «en:1-9». Optional: absent until the first test. */
  kaji?: Record<string, KajiRecord>;
  /** What waits in Hanashishou's «Redo my mistakes», from its link (src/core/hslist.ts). Added 29 Dec 2026; absent until then. */
  hs?: HsList;
}

/** Hanashishou's weak ideas, as its link named them (src/core/hslist.ts). */
export interface HsList {
  at: string;
  /** «en.tenses.pp_ps»: learnt language, question set, topic. */
  ideas: string[];
  /** How many others wait there (scenes, lessons, emails, exam questions). */
  more: number;
}

/** The tests of one stretch of chapters: the best result in per cent at each level (1 to 3). */
export interface KajiRecord {
  best: Partial<Record<1 | 2 | 3, number>>;
  plays: number;
  last?: string;
}

/** One concept waiting for review. */
export interface ConceptReview {
  game: MistakeGame;
  /** Right answers still needed on questions other than the missed ones. */
  need: number;
  /** The missed item IDs (newest last, at most REVIEW_KEEP): later rounds steer away from them. */
  missed: string[];
  /** Misses on this concept since it last cleared. */
  misses: number;
  /** ISO time of the last miss. */
  last: string;
  /**
   * Spaced review (Sam, 22 Dec 2026: «what students missed comes back days later»): once the concept is fixed (`need` right
   * answers on other questions), it is checked again on expanding days (SPACING_DAYS). `step` is how many spaced checks are
   * scheduled or passed (absent while it is being fixed), `due` the ISO time the next check opens, `at` the time of the last
   * change (for savefile merges).
   */
  step?: number;
  due?: string;
  at?: string;
}

export type MistakeGame = 'kad-mc' | 'kad-recall' | 'susun' | 'reply' | 'cari' | 'laju' | 'nombor' | 'kala' | 'banding' | 'sambung' | 'sifat' | 'latihan' | 'silap';

export interface MistakeEntry {
  /** The item: a card ID, a frame ID, a dialogue line ID, or "nombor:<part>:<right answer>",
   *  or "kala:ms:<part>:<right answer>" (a reply: "kala:ms:<part>:<question> → <answer>"), or the same with "banding:ms:", "sambung:ms:" or "sifat:ms:" (Level 2: "sifat:ms2:", "kala:ms2:", "sambung:ms2:", "banding:ms2:").
   *  A course drill: "latihan:en:c03a:<sentence>" (chapter 3, step a). Jangan Silap!: "silap:ms:ganti-a:<sentence>". */
  id: string;
  game: MistakeGame;
  /** What the learner answered; null = «わからない» or not recalled. */
  answer: string | null;
  right: string;
  /** ISO time. */
  date: string;
  /** Susun Ayat: the decoy tiles left in the sentence. */
  decoys?: string[];
}

export interface MistakeLog {
  log: MistakeEntry[];
  /** Wrong answers per item ID, over all time (kept when old log entries drop off). */
  counts: Record<string, number>;
}
