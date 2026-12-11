// Teacher material (Guru): one chapter's classroom material, ported from Cikgu Sensai (frozen 30 Nov 2026). The data is
// content/guru/<lang>/cNN.json (format content/schema/guru.schema.json, checked by tools/guru-check.mjs), bundled as the lazy
// virtual module virtual:katakata-guru so it loads only when a teacher opens the Guru area.
// Nothing here reads or writes learner data (no state, no IndexedDB): the Guru area works the same on any device.

export interface GText {
  en: string;
  ja?: string;
}
export type GLine = { speaker: string; ms: string } | { cue: GText };
export interface GStep {
  from: number;
  to: number;
  do: GText;
  ref?: string;
  /** Stage 2: the stage entry this step uses (the papers of blocks 18C and 18D) and the section of it. */
  stage?: string;
  stage_section?: 'test' | 'sheet' | 'record';
}
export interface GBlock {
  id: string;
  unit?: string;
  title: GText;
  goal: GText;
  minutes: number;
  steps: GStep[];
}
export interface GSection {
  heading: GText;
  lines: GText[];
}
interface GComponent {
  id: string;
  /** The Cikgu Sensai unit (2A, 2B …) when the chapter has several. */
  unit?: string;
  title: GText;
  block?: string;
  minutes?: number;
  points?: string[];
  explain?: GText;
  key?: GText[];
}
export interface GSheet extends GComponent {
  goal?: GText;
  /** The Kata-Kata frames a review sheet reviews. */
  frames?: string[];
  sections: GSection[];
}
export interface GItem {
  cue?: string;
  prompt: string;
  answer?: string;
}
export interface GDrill extends GComponent {
  type: string;
  frames?: string[];
  parts: Array<{ heading: GText; setup?: string[]; items: GItem[] }>;
  then?: GText;
}
export interface GQa {
  q: string;
  a: string;
}
export interface GPassageLine {
  label?: string;
  ms: string;
}
export interface GWriteTask {
  task: GText;
  lines?: number;
  model: string;
}
export interface GTestItem {
  id: string;
  sub_type: string;
  prompt: string;
  read?: string;
  answer: string;
  cards?: string[];
  points?: string[];
}
export interface GConversation extends GComponent {
  frames?: string[];
  setting?: GText;
  model: GLine[];
  gapped: GLine[];
  gap_key: string[];
  changed: { setting: GText; lines: GLine[]; then?: GText };
}
export interface GTest extends GComponent {
  reading_text?: GPassageLine[];
  items: GTestItem[];
  self_check?: GText[];
}
export interface GuruChapter {
  schema: 'katakata.guru/1';
  /** A review chapter (Stage 2: chapter 18) has no grammar, words, drills, conversation, listening, reading or test of its own: its review sheets lead to the stage entry. */
  kind?: 'review';
  lang: 'ms';
  id: string;
  chapter: number;
  /** The stage entry (content/guru/ms/stageN.json) the review chapter leads to. */
  stage?: string;
  /** The Kata-Kata review pack the chapter is built on: its frames, its scenario lines and its Sedia Kelas review cards. */
  review_pack?: { frames: string[]; lines: string[]; cards: string[] };
  status: 'live' | 'draft';
  ja_review: 'pending' | 'reviewed';
  source: { repo: string; commit: string; files: string[]; note?: string };
  title: GText;
  genre?: GText;
  goal: GText;
  scene?: GText;
  plan: { units?: Array<{ id: string; title: GText; goal: GText }>; before_after?: GText[]; blocks: GBlock[]; listen_for?: GText[]; key?: GText[] };
  opener?: GSheet;
  grammar?: Omit<GComponent, 'points'> & {
    /** `drills`: on-screen drills for the point (a Kata-Kata route and a label in en, ja and ms), shown as «drill on screen» links. */
    points: Array<{ id: string; label: GText; drills?: Array<{ route: string; label: { en: string; ja: string; ms: string } }> }>;
    notes: Array<{ id: string; unit?: string; frames?: string[]; points?: string[]; qa: Array<{ a: string; b: string }>; note: GText; contrast?: GText }>;
  };
  examples?: GComponent & { groups: Array<{ unit?: string; title: GText; items: Array<{ card: string; ms: string; label?: GText }> }> };
  drills?: GDrill[];
  conversations?: GConversation[];
  listening?: Array<GComponent & { read?: GText; script: GLine[]; before?: GText[]; questions: GQa[]; after?: GText[] }>;
  reading?: Array<GComponent & { type?: string; text: GPassageLine[]; questions: GQa[]; write?: GWriteTask[]; check?: GText }>;
  writing: Array<GComponent & { goal?: GText; sections?: GSection[]; tasks: GWriteTask[]; check?: GText }>;
  review: GSheet[];
  tasks: Array<GComponent & { type?: string; cards: Array<{ role: GText; brief: GText }>; change?: GText; criteria: GText[]; sample?: string[] }>;
  culture: Array<GComponent & { en: string[]; ja?: string[]; sources: Array<{ name: GText; cards?: string[]; ledger?: string[]; where?: string }>; source_note?: GText; prompt?: GText }>;
  tests?: GTest[];
  skills: GSheet[];
  fast?: GComponent & {
    goals: GText[];
    core: string[];
    core_note?: GText;
    patterns: Array<{ frames?: string[]; examples: string[] }>;
    remember?: GText;
    model?: GLine[];
    task?: GText[];
    self_check?: GItem[];
    guide?: GText[];
    steps: GStep[];
  };
}

/** The Guru sections in screen order; each is shown only when the chapter has material for it. */
export const GURU_SECTIONS = ['plan', 'grammar', 'words', 'drills', 'conversation', 'listening', 'reading', 'tasks', 'culture', 'test', 'skills', 'fast'] as const;
export type GuruSection = (typeof GURU_SECTIONS)[number];

export function sectionsOf(g: GuruChapter): GuruSection[] {
  const has: Record<GuruSection, boolean> = {
    plan: g.plan.blocks.length > 0,
    grammar: (g.grammar?.notes.length ?? 0) > 0,
    words: (g.examples?.groups.length ?? 0) > 0,
    drills: (g.drills?.length ?? 0) > 0,
    conversation: (g.conversations?.length ?? 0) > 0,
    listening: (g.listening?.length ?? 0) > 0,
    reading: (g.reading?.length ?? 0) + g.writing.length > 0,
    tasks: g.tasks.length > 0,
    culture: g.culture.length > 0,
    test: (g.tests?.length ?? 0) > 0 || g.review.length > 0,
    skills: g.skills.length > 0,
    fast: !!g.fast,
  };
  return GURU_SECTIONS.filter((s) => has[s]);
}

/**
 * Print export (Sam, 11 Dec 2026): what each printout holds. A learner printout (handout, test paper, stage review) has no
 * answers, no teacher keys, no listening scripts and name and date lines; a teacher printout shows the answers and the
 * scripts. The print screen is #/guru/N/print/<kind> and #/guru/stageN/print/<kind>[-a|-b] (a stage test or key can be one
 * version only). A4 portrait, offline, through the browser's own print sheet (which can also save a PDF).
 */
export const PRINT_KINDS = ['plan', 'handout', 'test', 'key', 'all'] as const;
export type PrintKind = (typeof PRINT_KINDS)[number];
export interface PrintSpec<S> {
  sections: S[];
  /** for learners: answers, keys, scripts, teacher meta and drill links are left out */
  learner: boolean;
  /** answers and keys shown (teacher printouts) */
  answers: boolean;
  /** listening scripts printed open */
  scripts: boolean;
}

const CHAPTER_PRINT: Record<PrintKind, { sections: GuruSection[] | 'all'; learner: boolean }> = {
  plan: { sections: ['plan'], learner: false },
  handout: { sections: ['grammar', 'words', 'drills', 'conversation', 'listening', 'reading', 'tasks', 'skills'], learner: true },
  test: { sections: ['test'], learner: true },
  key: { sections: ['drills', 'conversation', 'listening', 'reading', 'tasks', 'test'], learner: false },
  all: { sections: 'all', learner: false },
};

/** The printouts a chapter offers (those with something to print). */
export function chapterPrintKinds(g: GuruChapter): PrintKind[] {
  return PRINT_KINDS.filter((k) => chapterPrintSpec(g, k).sections.length > 0);
}

export function chapterPrintSpec(g: GuruChapter, kind: PrintKind): PrintSpec<GuruSection> {
  const has = sectionsOf(g);
  const c = CHAPTER_PRINT[kind];
  const sections = c.sections === 'all' ? has : has.filter((s) => (c.sections as GuruSection[]).includes(s));
  return { sections, learner: c.learner, answers: !c.learner, scripts: !c.learner && kind !== 'plan' };
}

/** The printout the Print button opens from a section: the lesson plan from the plan, the test paper from the test. */
export function defaultPrintKind(section: string | undefined): PrintKind {
  return section === 'plan' || section === 'fast' ? 'plan' : section === 'test' ? 'test' : 'handout';
}

export const STAGE_PRINT_KINDS = ['review', 'test', 'scripts', 'key', 'all'] as const;
export type StagePrintKind = (typeof STAGE_PRINT_KINDS)[number];

export function stagePrintKinds(s: GuruStage): StagePrintKind[] {
  return STAGE_PRINT_KINDS.filter((k) => stagePrintSpec(s, k).sections.length > 0);
}

export function stagePrintSpec(s: GuruStage, kind: StagePrintKind): PrintSpec<StageSection> {
  const has = stageSectionsOf(s);
  const want: Record<StagePrintKind, StageSection[]> = { review: ['review'], test: ['test'], scripts: ['scripts'], key: ['test', 'scripts'], all: has };
  const learner = kind === 'review' || kind === 'test';
  return { sections: has.filter((x) => want[kind].includes(x)), learner, answers: !learner, scripts: kind === 'scripts' || kind === 'key' || kind === 'all' };
}

/** «test-a» → test, version A; «key» → key, both versions; anything unknown → null. */
export function parseStagePrint(arg: string | undefined, s: GuruStage): { kind: StagePrintKind; version: string | null } | null {
  const m = /^([a-z]+)(?:-([a-z]))?$/.exec(arg ?? '');
  if (!m || !(STAGE_PRINT_KINDS as readonly string[]).includes(m[1])) return null;
  const version = m[2] ? m[2].toUpperCase() : null;
  if (version && !s.test.versions.some((v) => v.id === version)) return null;
  return { kind: m[1] as StagePrintKind, version };
}

/** The section a component ID belongs to (plan steps link to components). */
export function sectionOfComponent(g: GuruChapter, id: string): GuruSection | null {
  if (g.opener?.id === id) return 'plan';
  if (g.grammar && (g.grammar.id === id || g.grammar.notes.some((n) => n.id === id))) return 'grammar';
  if (g.examples?.id === id) return 'words';
  if (g.drills?.some((d) => d.id === id)) return 'drills';
  if (g.conversations?.some((x) => x.id === id || id.startsWith(x.id + '-'))) return 'conversation';
  if (g.listening?.some((x) => x.id === id)) return 'listening';
  if (g.reading?.some((x) => x.id === id) || g.writing.some((x) => x.id === id)) return 'reading';
  if (g.tasks.some((x) => x.id === id)) return 'tasks';
  if (g.culture.some((x) => x.id === id)) return 'culture';
  if (g.tests?.some((x) => x.id === id) || g.review.some((x) => x.id === id)) return 'test';
  if (g.skills.some((x) => x.id === id)) return 'skills';
  if (g.fast?.id === id) return 'fast';
  return null;
}

/** Prose with Malay marked: «…» is Malay, ‹…› a root or standard form. Split into runs for display. */
export type Run = { text: string; ms?: 'target' | 'mention' };
export function runs(s: string): Run[] {
  const out: Run[] = [];
  const re = /«([^«»‹›]+)»|‹([^«»‹›]+)›/g;
  let at = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (m.index > at) out.push({ text: s.slice(at, m.index) });
    out.push(m[1] !== undefined ? { text: m[1], ms: 'target' } : { text: m[2], ms: 'mention' });
    at = m.index + m[0].length;
  }
  if (at < s.length) out.push({ text: s.slice(at) });
  return out;
}

/** The text in the reading language: Japanese when asked and present, else English. */
export function pick(x: GText | undefined, lang: 'en' | 'ja'): string {
  if (!x) return '';
  return lang === 'ja' && x.ja ? x.ja : x.en;
}

/** One item of a stage test paper (a question, a form, the self-introduction or a role-play card) with its marks and key. */
export interface GStageItem {
  id: string;
  prompt: GText;
  /** A role-play card's title and its tasks. */
  title?: GText;
  tasks?: GText[];
  /** The examiner's lines (speaking). */
  examiner?: string[];
  marks: number;
  chapters: number[];
  answer: string;
  cards?: string[];
  /** Stage 1: comparison / card (chapter 6). Stage 2: the request cards (chapter 12) and the mishap cards (chapter 16), one of each pair is always used. */
  compulsory?: 'comparison' | 'card' | 'request' | 'mishap';
  /** The Kata-Kata frames the item tests (Stage 2). */
  frames?: string[];
}
export interface GStagePart {
  id: string;
  title: GText;
  context?: GText;
  /** What the learner reads or fills in. */
  lines?: string[];
  /** What the teacher reads aloud (listening). */
  script?: Array<{ speaker: string; ms: string }>;
  items: GStageItem[];
}
export interface GStagePaper {
  id: string;
  sub_type: 'listening' | 'reading' | 'writing' | 'speaking';
  title: GText;
  minutes: number;
  marks: number;
  goal: GText;
  explain: GText;
  instructions: GText[];
  parts: GStagePart[];
  key?: GText[];
}
/** A stage's entry in the Guru area: the stage review, the stage test (two parallel versions), the administration sheet and the record. */
export interface GuruStage {
  schema: 'katakata.guru.stage/1';
  lang: 'ms';
  id: string;
  stage: number;
  /** Listed after this chapter. */
  after_chapter: number;
  chapters: number[];
  status: 'live' | 'draft';
  ja_review: 'pending' | 'reviewed';
  source: { repo: string; commit: string; files: string[]; note?: string };
  title: GText;
  goal: GText;
  /** The stage's own review sheet (Stage 1). Stage 2's review is chapter 18: see review_chapter. */
  review?: GSheet;
  review_chapter?: { chapter: number; components: string[] };
  test: {
    id: string;
    title: GText;
    cefr: string;
    marks: { section: number; total: number };
    minutes: { listening: number; reading: number; writing: number; speaking: number };
    /** Teacher guidance shown with the test, not a gate: nothing in the app checks it or records a result. */
    pass: { total: number; section: number; status: GText };
    compulsory_chapter?: number;
    compulsory_kinds?: Array<{ kind: 'request' | 'mishap'; chapter: number; items: number }>;
    versions: Array<{ id: string; papers: GStagePaper[] }>;
    scripts_note?: GText[];
  };
  sheet: GSheet;
  record: {
    id: string;
    title: GText;
    cefr: string;
    chapters: number[];
    completion: { flag: string; label: string; rule: GText; note?: GText };
    hours?: { blocks: Record<string, number>; total_blocks: number; block_minutes: number; total_hours: number; note: GText };
    carry_forward?: { chapters: number[]; note: GText };
    learner_records: GText;
    review_status: string;
  };
}

/** The sections of a stage entry in screen order. */
export const STAGE_SECTIONS = ['review', 'test', 'scripts', 'sheet', 'record'] as const;
export type StageSection = (typeof STAGE_SECTIONS)[number];
export function stageSectionsOf(s: GuruStage): StageSection[] {
  const hasScripts = s.test.versions.some((v) => v.papers.some((p) => p.parts.some((x) => x.script?.length)));
  return STAGE_SECTIONS.filter((x) => (x !== 'scripts' || hasScripts) && (x !== 'review' || !!s.review));
}

/** The Guru screens in teaching order: every chapter, with a stage entry right after its last chapter. */
export type GuruStop = { kind: 'chapter'; chapter: GuruChapter } | { kind: 'stage'; stage: GuruStage };
export function guruSequence<C extends { chapter: number }, S extends { stage: number; after_chapter: number }>(chapters: C[], stages: S[]): Array<{ kind: 'chapter'; chapter: C } | { kind: 'stage'; stage: S }> {
  const out: Array<{ kind: 'chapter'; chapter: C } | { kind: 'stage'; stage: S }> = [];
  for (const c of chapters) {
    out.push({ kind: 'chapter', chapter: c });
    for (const s of stages.filter((x) => x.after_chapter === c.chapter)) out.push({ kind: 'stage', stage: s });
  }
  // A stage whose last chapter is not ported yet still has its place (after the chapters before it).
  for (const s of stages.filter((x) => !chapters.some((c) => c.chapter === x.after_chapter))) {
    let at = -1;
    out.forEach((x, i) => {
      if (x.kind === 'chapter' && x.chapter.chapter < s.after_chapter) at = i;
    });
    out.splice(at + 1, 0, { kind: 'stage', stage: s });
  }
  return out;
}

/** What the list and the previous / next buttons need of a chapter or a stage: loaded with the index, without the files themselves. */
export interface GuruChapterRef {
  chapter: number;
  id: string;
}
export interface GuruStageRef {
  id: string;
  stage: number;
  after_chapter: number;
  title: GText;
}
export type GuruRefStop = { kind: 'chapter'; chapter: GuruChapterRef } | { kind: 'stage'; stage: GuruStageRef };

let mod: Promise<typeof import('virtual:katakata-guru')> | null = null;
const data = () => (mod ??= import('virtual:katakata-guru'));
const loaded = new Map<string, Promise<unknown>>();
/** The index: chapter numbers and stage titles, in teaching order's raw lists (small; the files load one at a time). */
export async function loadGuruIndex(): Promise<{ chapters: GuruChapterRef[]; stages: GuruStageRef[] }> {
  const m = await data();
  return { chapters: m.index.chapters.slice().sort((a, b) => a.chapter - b.chapter), stages: m.index.stages.slice().sort((a, b) => a.stage - b.stage) };
}
function loadFile<T>(key: string): Promise<T | undefined> {
  let p = loaded.get(key);
  if (!p) {
    p = data().then((m) => m.loaders[key]?.().then((x) => x.default));
    loaded.set(key, p);
  }
  return p as Promise<T | undefined>;
}
/** One Guru chapter (its own chunk, fetched when its screen opens). */
export const loadChapter = (n: number) => loadFile<GuruChapter>(String(n));
/** One stage entry (its own chunk). */
export const loadStage = (id: string) => loadFile<GuruStage>(id);
