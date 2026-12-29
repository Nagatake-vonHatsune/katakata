// A class on screen: what each screen counts as in the class record, the bar that shows a class is on, and the way it ends
// (src/core/classlog.ts keeps it; src/views/students.ts shows the classes a student has had).
import { tr } from '../classrecord/strings';
import type { ActivityKind, ActivityStart, L3 } from '../classrecord/format';
import { optionCount, type ClassActivity, type ClassRun, type ClassSource, type Slide } from '../core/classroom';
import { classActivity, classAnswer, classCover, classEnd, classNow, classOn, classOnlyAnswer, classPause, coverItem, itemText, onClass } from '../core/classlog';
import { itemsOf } from '../core/classitems';
import { content } from '../core/content';
import { course } from '../core/course';
import { storyFor } from '../core/cerita';
import { hasCourseGuru, loadCourseGuru } from '../core/course-guru';
import { loadChapter } from '../core/guru';
import { getLang, inEveryLang, t } from '../core/i18n';
import { conceptById, conceptName } from '../core/konsep';
import type { Session } from '../core/session';
import { slots } from '../core/slots';
import { button, h, toast } from '../core/ui';
import { runTitle } from './classroom';
import { stepLabel } from './lesson';
import { renderStrip, teacherHooks } from './teacher';

/** A label without the picture in front of it: the reports are plain text. */
const plainLabel = (x: string): string => x.replace(/\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim();

const chapterOf = (n: number) => content.chapters.find((c) => c.chapter === n);
/** The title of a chapter in the three languages. */
export function topicOf(n: number | undefined): L3 | undefined {
  const x = n === undefined ? undefined : chapterOf(n)?.title;
  if (!x) return undefined;
  const own = x.ms;
  const say = (l: 'en' | 'ja' | 'ms', other?: string | null) => (l === course ? own : other ? `${own} (${other})` : own);
  return { en: say('en', x.en), ja: say('ja', x.ja ?? x.en), ms: say('ms', x.my) };
}
const inChapter = (n: number, key: string): L3 => inEveryLang(() => `${t('common.chapter', { n })} · ${plainLabel(t(key))}`);
const clean = (x: { en: string; ja: string; ms: string }): L3 => ({ en: plainLabel(x.en), ja: plainLabel(x.ja), ms: plainLabel(x.ms) });

const drill = (ref: string, title: L3): ActivityStart => ({ kind: 'drill', ref, title });
const TRAINERS: Record<string, string> = { nombor: 'mode.nombor', kala: 'mode.kala', banding: 'mode.banding', sambung: 'mode.sambung', sifat: 'mode.sifat', tahap3: 'mode.tahap3', lanjut: 'mode.lanjut' };

/** What a screen counts as in a class; null: a menu, or a screen that teaches nothing (records, settings). */
export function routeActivity(route: string): ActivityStart | null {
  const [head, a, b, c] = route.split('/');
  const n = Number(/^c?(\d+)/.exec(a ?? '')?.[1]);
  const ch = n ? { chapter: n, topic: topicOf(n) } : {};
  const at = (kind: ActivityKind, title: L3): ActivityStart => ({ kind, ref: `${course}:${route}`, title, ...ch });
  switch (head) {
    case 'bacaan':
      return a ? at('reading', inChapter(n, 'bacaan.title')) : null;
    case 'cerita': {
      const s = a ? storyFor(a) : undefined;
      return s ? { ...at('story', clean(inEveryLang(() => `${t('cerita.title')} · ${s.title.text}`))), chapter: s.chapter, topic: topicOf(s.chapter) } : null;
    }
    case 'guru':
      return n && b !== 'print' ? at('grammar', inChapter(n, 'lesson.guru_notes')) : null;
    case 'silap':
      return a && b && c ? drill(`silap:${b}-${c}`, clean(inEveryLang(() => stepLabel({ kind: 'route', route, label: 'silap' })))) : null;
    case 'latihan':
      return a && b ? { ...drill(`latihan:${course}:${a}${b}`, clean(inEveryLang(() => stepLabel({ kind: 'route', route, label: 'latihan' })))), ...ch } : null;
    case 'lanjut':
    case 'tahap3':
    case 'nombor':
    case 'kala':
    case 'banding':
    case 'sambung':
    case 'sifat': {
      const part = head === 'nombor' ? a : b;
      if (!part) return null;
      const name = [head === 'kala' && a === 'en' ? 'English' : '', head === 'lanjut' || head === 'tahap3' ? a : '', part, head !== 'nombor' && c ? `(${c})` : ''].filter(Boolean).join(' ');
      return drill(`${route}`, clean(inEveryLang(() => `${t(TRAINERS[head])} · ${name}`)));
    }
    case 'ujian':
      return a ? { kind: 'exam', ref: `ujian:${course}:${a}`, title: clean(inEveryLang(() => t('ujian.title'))) } : null;
    case 'kaji':
      return a ? { kind: 'exam', ref: `kaji:${course}:${a}`, title: clean(inEveryLang(() => `${t('mode.kaji')} · ${a === 'all' ? '1+' : a}`)) } : null;
    case 'laju':
      return { kind: 'game', ref: `laju:${course}`, title: clean(inEveryLang(() => t('mode.laju'))) };
    case 'kedai':
      return { kind: 'game', ref: `kedai:${course}`, title: clean(inEveryLang(() => t('kedai.title'))) };
    case 'jaring':
      return a === 'main' && b ? { kind: 'game', ref: `jaring:${course}:${b}`, title: inChapter(Number(b), 'jaring.game'), chapter: Number(b), topic: topicOf(Number(b)) } : null;
    case 'cakap':
      return a && b ? at('talk', inChapter(n, 'cakap.title')) : null;
    case 'konsep': {
      const k = conceptById(a);
      return k ? { kind: 'grammar', ref: `konsep:${k.id}`, title: { en: conceptName(k, 'en'), ja: conceptName(k, 'ja'), ms: conceptName(k, 'ms') } } : null;
    }
    default:
      return null;
  }
}

/** Called on every change of screen. */
export function classScreen(route: string): void {
  if (!classOn()) return;
  const a = routeActivity(route);
  if (!a) return classPause();
  classActivity(a);
  if (a.kind === 'drill') classCover({ id: a.ref, type: 'point', text: typeof a.title === 'string' ? a.title : a.title.en, ...(typeof a.title === 'string' ? {} : { meaning: a.title }) });
  if (a.kind === 'reading' || a.kind === 'story') classCover({ id: a.ref, type: 'text', text: typeof a.title === 'string' ? a.title : a.title.en });
  const n = a.chapter;
  if (route.startsWith('guru/') && n) void coverGrammar(a.ref, n);
}

/** The grammar points of a chapter's teacher page. */
async function coverGrammar(ref: string, n: number): Promise<void> {
  if (hasCourseGuru(n)) {
    const g = await loadCourseGuru(n);
    classActivity({ kind: 'grammar', ref, title: inChapter(n, 'lesson.guru_notes'), chapter: n, topic: topicOf(n) });
    for (const x of g?.grammar ?? []) classCover({ id: `${course}:g${n}${x.id}`, type: 'point', text: x.title });
    return;
  }
  const g = await loadChapter(n).catch(() => null);
  for (const x of g?.grammar?.points ?? []) classCover({ id: `ms:${x.id}`, type: 'point', text: x.label.en, meaning: { en: x.label.en, ...(x.label.ja ? { ja: x.label.ja } : {}) } });
}

const SESSION: Record<string, [ActivityKind, string]> = {
  today: ['practice', 'home.today'], sedia: ['words', 'mode.sedia'], kata: ['words', 'mode.sedia'], ulang: ['review', 'mode.ulang'], kad: ['game', 'game.kad.name'], cari: ['game', 'game.cari.name'], susun: ['patterns', 'game.susun.name'],
  dialogue: ['dialogue', 'teach.act.dialogue'], stretch: ['words', 'stretch.title'], kaji: ['review', 'mode.kaji'],
};
/** A practice session on the ordinary screens. */
export function classSession(s: Session): void {
  if (!classOn()) return;
  const [kind, key] = SESSION[s.kind] ?? ['practice', 'home.today'];
  classActivity({ kind, ref: `${course}:${s.kind}${s.chapter ? `:${s.chapter}` : ''}`, title: s.chapter ? inChapter(s.chapter, key) : clean(inEveryLang(() => t(key))), ...(s.chapter ? { chapter: s.chapter, topic: topicOf(s.chapter) } : {}) });
}

const ACT: Partial<Record<ClassActivity, ActivityKind>> = { words: 'words', allwords: 'words', xwords: 'words', frames: 'patterns', xframes: 'patterns', dialogue: 'dialogue', xdialogue: 'dialogue', cari: 'game', xcari: 'game', laju: 'game', check: 'check', explore: 'grammar', hear: 'game', say: 'words', replies: 'dialogue' };
/** A class run on the big screen. */
export function classRunActivity(src: ClassSource, activity: ClassActivity): void {
  if (!classOn()) return;
  const chapter = src.kind === 'chapter' ? src.chapter : undefined;
  // A mixed set (a quick class) is named by its activity: the words it holds are noted as they come.
  const ref = src.kind === 'mix' ? `${course}:mix:${activity}` : `${course}:${Object.values(src).join(':')}:${activity}`;
  const title = clean(inEveryLang(() => runTitle(src, activity)));
  classActivity({ kind: ACT[activity] ?? 'drill', ref, title, ...(chapter ? { chapter, topic: topicOf(chapter) } : {}) });
  if (src.kind !== 'chapter' && src.kind !== 'scene' && src.kind !== 'board' && src.kind !== 'mix') classCover({ id: ref.replace(/:[^:]*$/, ''), type: 'point', text: (title as { en: string }).en, meaning: title });
}

/** A slide of a class run is on screen. */
export function classSlide(s: Slide | undefined): void {
  if (!s || !classOn()) return;
  if (s.kind === 'word' || s.kind === 'say') coverItem(s.cardId);
  else if (s.kind === 'frame') coverItem(s.frameId);
}

/** A slide's answer has just been shown: what the class said, if the teacher put it in (a number, or the tiles). */
export function classRevealed(run: ClassRun): void {
  const s = run.slide;
  if (!s || !classOn() || !optionCount(s)) return;
  const it = itemsOf(s, run.chosen, run.built);
  if (!it) return;
  classOnlyAnswer(it.ok, it.entry);
}

// ---------- the bar ----------

/** A speaking card of a quick class (src/views/kilat.ts), and the teacher's mark on it. */
export function classTalkCard(task: string, title: () => string, card: { frame?: string; words?: string[] }): void {
  if (!classOn()) return;
  classActivity({ kind: 'talk', ref: `${course}:kilat:${task}`, title: clean(inEveryLang(title)) });
  if (card.frame) coverItem(card.frame);
  card.words?.forEach(coverItem);
}
export function classTalkMark(card: { frame?: string; words?: string[] }, ok: boolean): void {
  const id = card.frame ?? (card.words?.length === 1 ? card.words[0] : undefined); // a mark on several words says nothing of one of them
  if (id) classAnswer({ id, ok, ...itemText(id, '') });
}

const minutesOn = (iso: string): number => Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000));
export const studentName = (slot: string): string => {
  const x = slots().list.find((y) => y.id === slot);
  return x ? x.name : '';
};

let clock: ReturnType<typeof setInterval> | null = null;
/** The bar at the top while a class is on: whose it is, how long it has run, and End class. */
export function drawClassBar(go: (r: string) => void): void {
  document.getElementById('class-bar')?.remove();
  if (clock) clearInterval(clock);
  clock = null;
  const c = classNow();
  if (!c) return;
  const l = getLang();
  const time = h('span', { class: 'class-bar-time' });
  const tick = () => (time.textContent = tr(l, 'r.min', { n: minutesOn(c.startedAt) }));
  tick();
  clock = setInterval(tick, 10_000);
  const bar = h(
    'section',
    { id: 'class-bar', class: 'class-bar', 'aria-label': tr(l, 'c.on') },
    h('span', { class: 'class-bar-dot', 'aria-hidden': 'true' }, '●'),
    h('b', null, studentName(c.slot)),
    time,
    button(tr(l, 'c.end'), () => void finishClass(go), 'btn btn-small class-bar-end'),
  );
  const strip = document.getElementById('teacher-strip');
  if (strip) strip.querySelector('.strip-gap')?.before(bar);
  else document.body.prepend(bar);
}

/** End the class and open its record, where the teacher can add a note and save the report. */
export async function finishClass(go: (r: string) => void): Promise<void> {
  const done = await classEnd();
  if (!done) {
    toast(tr(getLang(), 'c.nothing'));
    return go('');
  }
  toast(tr(getLang(), 'c.saved'));
  go(`students/${done.slot}/${done.record.id}`);
}

export function installClassBar(go: (r: string) => void): void {
  // The bar sits in the teacher strip when there is one, so the two are drawn together.
  teacherHooks.classBar = () => drawClassBar(go);
  onClass(renderStrip);
  renderStrip();
}
