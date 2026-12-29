// Savefile (spec 10.2): one .katakata file, JSON inside, with schema version and checksum.
import { emptyRecords, mergeRecords } from './score';
import { migrate } from './state';
import { mergeMistakes } from './mistakes';
import { mergeIdeas, mergeReview } from './review';
import { stampCourse } from './course';
import { mergeHs } from './hslist';
import type { AppState, SrsState } from './types';

export const SAVEFILE_KIND = 'katakata-savefile';
export const SAVEFILE_VERSION = 1;

export interface Savefile {
  app: 'katakata';
  kind: typeof SAVEFILE_KIND;
  schemaVersion: number;
  savedAt: string;
  checksum: string;
  state: AppState;
}

/** Stable JSON (sorted keys) so the checksum doesn't depend on key order. */
export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return '[' + v.map(stableStringify).join(',') + ']';
  if (v && typeof v === 'object')
    return (
      '{' +
      Object.keys(v as object)
        .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
        .sort()
        .map((k) => JSON.stringify(k) + ':' + stableStringify((v as Record<string, unknown>)[k]))
        .join(',') +
      '}'
    );
  return JSON.stringify(v);
}

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function buildSavefile(state: AppState, now = new Date()): Promise<Savefile> {
  const clean = JSON.parse(JSON.stringify(state)) as AppState;
  return {
    app: 'katakata',
    kind: SAVEFILE_KIND,
    schemaVersion: SAVEFILE_VERSION,
    savedAt: now.toISOString(),
    checksum: await sha256(stableStringify(clean)),
    state: clean,
  };
}

export type ParseResult = { ok: true; file: Savefile } | { ok: false; reason: 'not_savefile' | 'checksum' | 'too_new' };

export async function parseSavefile(text: string): Promise<ParseResult> {
  let data: Savefile;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'not_savefile' };
  }
  if (!data || data.app !== 'katakata' || data.kind !== SAVEFILE_KIND || !data.state) return { ok: false, reason: 'not_savefile' };
  if (data.schemaVersion > SAVEFILE_VERSION) return { ok: false, reason: 'too_new' };
  if ((await sha256(stableStringify(data.state))) !== data.checksum) return { ok: false, reason: 'checksum' };
  return { ok: true, file: { ...data, state: migrate(data.state as AppState & Record<string, unknown>) } };
}

export function summarise(file: Savefile, chapterOf: (cardId: string) => number | undefined) {
  const ids = Object.keys(file.state.srs).filter((id) => file.state.srs[id].reps > 0);
  const chapters = ids.map(chapterOf).filter((c): c is number => typeof c === 'number');
  return { words: ids.length, maxChapter: chapters.length ? Math.max(...chapters) : 0, savedAt: file.savedAt };
}

/** Memory card filename (Sam, 17 Nov 2026): katakata-card_<name>_<YYYY-MM-DD>.json. */
export function cardFilename(safeStudent: string, now = new Date()): string {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `katakata-card_${safeStudent}_${d}.json`;
}

function mergeNombor(a: AppState['nombor'] = {}, b: AppState['nombor'] = {}): AppState['nombor'] {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const m = out[k];
    out[k] = m ? { plays: Math.max(m.plays, v.plays), best: Math.max(m.best, v.best), total: Math.max(m.total, v.total), last: later(v.last, m.last) ? v.last : m.last } : v;
  }
  return out;
}

/** Sudah & Selalu records: per language, merged part by part like Nombor & Masa. */
function mergeKala(a: AppState['kala'] = {}, b: AppState['kala'] = {}): AppState['kala'] {
  const out: AppState['kala'] = { ...a };
  for (const [lang, parts] of Object.entries(b)) out[lang] = mergeNombor(out[lang], parts);
  return out;
}

/** Lebih & Paling records: the same shape as Sudah & Selalu's. */
const mergeBanding = (a: AppState['banding'] = {}, b: AppState['banding'] = {}): AppState['banding'] => mergeKala(a, b);

/** Sebab & Kalau records: the same shape again. */
const mergeSambung = (a: AppState['sambung'] = {}, b: AppState['sambung'] = {}): AppState['sambung'] => mergeKala(a, b);

/** Warna & Saiz records: the same shape again. */
const mergeSifat = (a: AppState['sifat'] = {}, b: AppState['sifat'] = {}): AppState['sifat'] => mergeKala(a, b);

function later(a?: string, b?: string): boolean {
  return (a ?? '') > (b ?? '');
}

/** Merge: per card keep the more recently reviewed schedule; lists are unioned by id. */
export function mergeStates(local: AppState, incoming: AppState): AppState {
  const srs: Record<string, SrsState> = { ...local.srs };
  for (const [id, s] of Object.entries(incoming.srs)) {
    const mine = srs[id];
    if (!mine || (s.last ?? 0) > (mine.last ?? 0) || (!mine.last && !s.last && s.reps > mine.reps)) srs[id] = s;
  }
  const byId = <T extends { id: string }>(a: T[], b: T[]) => {
    const m = new Map(a.map((x) => [x.id, x]));
    for (const x of b) if (!m.has(x.id)) m.set(x.id, x);
    return [...m.values()];
  };
  const maxRec = (a: Record<string, number>, b: Record<string, number>) => {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
    return out;
  };
  const tally = (a: AppState['frames'] = {}, b: AppState['frames'] = {}) => {
    const out = { ...a };
    for (const [k, v] of Object.entries(b)) {
      const m = out[k];
      out[k] = m ? { tries: Math.max(m.tries, v.tries), correct: Math.max(m.correct, v.correct), last: later(v.last, m.last) ? v.last : m.last } : v;
    }
    return out;
  };
  const frames = tally(local.frames, incoming.frames);
  const lines = tally(local.lines, incoming.lines);
  // Dialogue scores: the best play-through of either copy.
  const dialogues = { ...(local.dialogues ?? {}) };
  for (const [k, v] of Object.entries(incoming.dialogues ?? {})) {
    const m = dialogues[k];
    dialogues[k] = m
      ? { best: Math.max(m.best, v.best), total: Math.max(m.total, v.total), plays: Math.max(m.plays, v.plays), last: later(v.last, m.last) ? v.last : m.last }
      : v;
  }
  // Questions: if either copy marks one answered, it is answered.
  const questions = byId(local.questions, incoming.questions).map((q) => {
    const other = incoming.questions.find((x) => x.id === q.id);
    return other ? { ...q, answered: q.answered || other.answered } : q;
  });
  // A day stamp is one per date. A chapter stamp (ready, dialogue, chapter, ⚡ stretch) is one per kind, course and chapter: the
  // earliest date wins, so two copies that reached the same checkpoint on different days merge into one stamp.
  const stamps = byId(local.stamps, incoming.stamps)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((s, i, all) =>
      all.findIndex((x) => x.kind === s.kind && (s.kind === 'day' ? x.date === s.date : x.chapter === s.chapter && stampCourse(x) === stampCourse(s))) === i,
    );
  return {
    ...local,
    profile: { ...local.profile, name: local.profile.name || incoming.profile.name },
    srs,
    kanaSeen: maxRec(local.kanaSeen, incoming.kanaSeen),
    frames,
    lines,
    dialogues,
    myHooks: { ...incoming.myHooks, ...local.myHooks },
    questions,
    reports: byId(local.reports, incoming.reports),
    stamps,
    studySeconds: maxRec(local.studySeconds, incoming.studySeconds),
    howToSeen: { ...incoming.howToSeen, ...local.howToSeen },
    scores: mergeRecords(local.scores ?? emptyRecords(), incoming.scores ?? emptyRecords()),
    mistakes: mergeMistakes(local.mistakes, incoming.mistakes),
    nombor: mergeNombor(local.nombor, incoming.nombor),
    kala: mergeKala(local.kala, incoming.kala),
    banding: mergeBanding(local.banding, incoming.banding),
    sambung: mergeSambung(local.sambung, incoming.sambung),
    sifat: mergeSifat(local.sifat, incoming.sifat),
    sifat2: mergeSifat(local.sifat2, incoming.sifat2),
    kala2: mergeKala(local.kala2, incoming.kala2),
    sambung2: mergeSambung(local.sambung2, incoming.sambung2),
    banding2: mergeBanding(local.banding2, incoming.banding2),
    ...reviewField(mergeReview(local.review, incoming.review)),
    ...storiesField(mergeStories(local.cerita, incoming.cerita)),
    ...given('ideas', mergeIdeas(local.ideas, incoming.ideas)),
    ...given('hs', mergeHs(local.hs, incoming.hs)),
    ...given('kaji', mergeKaji(local.kaji, incoming.kaji)),
    lastBackupAt: later(incoming.lastBackupAt, local.lastBackupAt) ? incoming.lastBackupAt : local.lastBackupAt,
  };
}

/** Two copies of a learner: the better score of each story. No record on either side: none after the merge. */
function mergeStories(a: AppState['cerita'], b: AppState['cerita']): AppState['cerita'] {
  if (!a || !b) return a ?? b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const m = out[k];
    out[k] = m ? { best: Math.max(m.best, v.best), total: Math.max(m.total, v.total), plays: Math.max(m.plays, v.plays), last: (v.last ?? '') > (m.last ?? '') ? v.last : m.last } : v;
  }
  return out;
}

/** The revision tests of two copies: the better result at each level. */
function mergeKaji(a: AppState['kaji'], b: AppState['kaji']): AppState['kaji'] {
  if (!a || !b) return a ?? b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const m = out[k];
    if (!m) {
      out[k] = v;
      continue;
    }
    const best = { ...m.best };
    for (const l of [1, 2, 3] as const) if ((v.best[l] ?? -1) > (best[l] ?? -1)) best[l] = v.best[l];
    out[k] = { best, plays: Math.max(m.plays, v.plays), last: later(v.last, m.last) ? v.last : m.last };
  }
  return out;
}

/** An optional field, only when there is something in it. */
const given = <K extends 'ideas' | 'kaji' | 'hs'>(key: K, v: AppState[K]): Partial<AppState> => (v ? { [key]: v } : {});

/** The stories read, only when there are some (as for the review field). */
const storiesField = (c: AppState['cerita']): Pick<AppState, 'cerita'> => (c ? { cerita: c } : {});

/** The review field only when there is one, so a merged learner with no concept review gets no empty key. */
function reviewField(r: ReturnType<typeof mergeReview>): { review?: NonNullable<ReturnType<typeof mergeReview>> } {
  return r ? { review: r } : {};
}
