// How far a learner is with a line of a concept ladder (src/views/konsep.ts), from what is saved already: the answers on a trainer part's
// ideas (review.ts `ideaLevel`), the sentence patterns built, a chapter's stamps, and the revision tests passed (kaji.ts). Reads only.
// Null: a line with nothing to go by (a Hanashishou page, or a trainer that keeps no record: Lanjutan, Tahap 3, A·B·C).
import { DEFAULT_COURSE, stampCourse, type Course } from './course';
import { KAJI_PASS } from './kaji';
import { parsePointer, type Pointer } from './pointers.mjs';
import { ideaLevel, type IdeaLevel } from './review';
import { packSteps, SILAP_PACKS, silapConcept, type SilapPackId } from './silap';
import { state } from './state';
import type { AppState, Stamp } from './types';

/** A sentence pattern is strong once it was built right this many times. */
export const FRAME_STRONG = 3;

/** Several levels as one: one that needs work shows first, strong only when all are. */
export function together(levels: IdeaLevel[]): IdeaLevel {
  if (levels.includes('weak')) return 'weak';
  if (levels.length && levels.every((l) => l === 'solid')) return 'solid';
  return levels.every((l) => l === 'new') ? 'new' : 'learning';
}

function frameLevel(id: string, s: AppState): IdeaLevel {
  const f = s.frames[id];
  if (!f?.tries) return 'new';
  return f.correct >= FRAME_STRONG ? 'solid' : 'learning';
}

/** A chapter: strong when its words and its dialogue are done, or a revision test over it was passed; begun once its class prep is done. */
function chapterLevel(course: Course, chapter: number, s: AppState): IdeaLevel {
  const has = (kind: Stamp['kind']) => s.stamps.some((x) => x.kind === kind && x.chapter === chapter && stampCourse(x) === course);
  const prefix = course === DEFAULT_COURSE ? '' : `${course}:`;
  const tested = Object.entries(s.kaji ?? {}).some(([key, r]) => {
    const m = /^(?:(\w+):)?(\d+)-(\d+)$/.exec(key);
    return !!m && (m[1] ? `${m[1]}:` : '') === prefix && chapter >= Number(m[2]) && chapter <= Number(m[3]) && Object.values(r.best).some((n) => n >= KAJI_PASS);
  });
  if (tested || (has('chapter') && has('dialogue'))) return 'solid';
  return has('ready') || has('chapter') || has('dialogue') ? 'learning' : 'new';
}

/** The ideas behind a trainer's address, without «#/»; empty when it keeps no record of them. */
export function routeConcepts(route: string): string[] {
  const seg = route.split('/');
  const drill = /^(?:(en|ja)\/)?latihan\/(c\d\d)\/(\w+)$/.exec(route);
  if (drill) return [`latihan:${drill[1] ?? DEFAULT_COURSE}:${drill[2]}${drill[3]}`];
  const [game, lang, part, level] = seg;
  if (game === 'nombor') return lang ? [`nombor:${lang}`] : [];
  if (game === 'silap') return part && SILAP_PACKS.includes(part as SilapPackId) ? packSteps(part as SilapPackId).map(silapConcept) : [];
  if (!['kala', 'banding', 'sambung', 'sifat'].includes(game) || !part || part === 'abc') return [];
  return [`${game}:${lang}${level === '2' ? '2' : ''}:${part}`];
}

/** How far the learner is with a ladder pointer, or null when nothing tells. */
export function pointerLevel(ptr: string, s: AppState = state): IdeaLevel | null {
  const p = parsePointer(ptr) as Pointer | null;
  if (!p) return null;
  if (p.kind === 'frame') return together(p.ids.map((id) => frameLevel(id, s)));
  if (p.kind === 'guru' && !p.stage) return chapterLevel(DEFAULT_COURSE, p.chapter, s);
  if (p.kind === 'stretch' || p.kind === 'guru') return s.stamps.some((x) => x.kind === 'stretch' && x.chapter === p.chapter && stampCourse(x) === DEFAULT_COURSE) ? 'solid' : 'new';
  if (p.kind !== 'route') return null;
  const route = ptr.slice(2);
  const page = /^(?:(en|ja)\/)?sedia\/(\d+)$/.exec(route);
  if (page) return chapterLevel((page[1] as Course | undefined) ?? DEFAULT_COURSE, Number(page[2]), s);
  const ideas = routeConcepts(route);
  return ideas.length ? together(ideas.map((c) => ideaLevel(c, s))) : null;
}

/** Of these pointers, how many have something to go by, how many are strong, and whether any was begun. */
export function countStrong(ptrs: string[], s: AppState = state): { strong: number; total: number; begun: boolean } {
  const levels = ptrs.map((x) => pointerLevel(x, s)).filter((l): l is IdeaLevel => l !== null);
  return { strong: levels.filter((l) => l === 'solid').length, total: levels.length, begun: levels.some((l) => l !== 'new') };
}
