// Teacher mode around the app (Sam, 17 Nov 2026): the projector layout switch, the 先生モード strip, the class launcher and
// the teacher menu on Home, the upright-phone hint, the screen wake lock, and number keys on ordinary screens.
import { activities, boards, chapterBoard, jambatanScenes, buildSlides, type ClassActivity, type ClassSource } from '../core/classroom';
import { course } from '../core/course';
import { content, support } from '../core/content';
import { getLang, t } from '../core/i18n';
import { keyAction } from '../core/keys';
import { KALA_PART_ICON, KALA_PART_MS, KALA_PARTS, L2_PARTS as KALA_L2_PARTS } from '../core/kala';
import { BANDING_PART_ICON, BANDING_PART_MS, BANDING_PARTS } from '../core/banding';
import { SAMBUNG_PART_ICON, SAMBUNG_PART_MS, SAMBUNG_PARTS } from '../core/sambung';
import { L2_PARTS as SAMBUNG_L2_PARTS, SAMBUNG_PART_MS2 } from '../core/sambung2';
import { BANDING_PART_ICON2, BANDING_PART_MS2, L2_PARTS as BANDING_L2_PARTS } from '../core/banding2';
import { bandingTitle } from './classroom';
import { L2_PARTS, SIFAT_PART_ICON, SIFAT_PART_MS, SIFAT_PARTS } from '../core/sifat';
import { PARTS } from '../core/nombor';
import { isIOS } from '../core/platform';
import { fullscreenSupported, keepAwake, toggleFullscreen } from '../core/screen';
import { inClassRun } from '../core/state';
import { setTeacher, teacher } from '../core/teacher';
import { warmVoices } from '../core/tts';
import { button, h, toast } from '../core/ui';
import { cariCards } from '../core/session';
import { loadSlots } from '../core/slots';
import { classOn } from '../core/classlog';
import { PART_ICON, PART_MS, numberLevel } from './nombor';

export interface TeacherNav {
  go(route: string): void;
  runClass(src: ClassSource, activity: ClassActivity): void;
}

/** Extra items for the strip and the menu (Part 3 adds the student slot banner and the Students link). */
export const teacherHooks: { banner?: () => HTMLElement | null; menu?: (nav: TeacherNav) => HTMLElement[]; classBar?: () => void } = {};

/** Set the projector layout, the wake lock and the strip from the current preference. Call after every change. */
export function applyTeacher(): void {
  const on = teacher.on;
  const root = document.documentElement;
  if (on) root.setAttribute('data-teacher', '');
  else root.removeAttribute('data-teacher');
  keepAwake(on);
  if (on) warmVoices();
  renderStrip();
}

export async function setTeacherMode(on: boolean): Promise<void> {
  // The student in use stays in use: since 29 Dec 2026 students do not need teacher mode (Home shows whose turn it is).
  await setTeacher({ on });
  if (on) await loadSlots();
  applyTeacher();
  toast(t(on ? 'teach.on' : 'teach.off'));
}

/** The strip at the top of every screen in teacher mode: the 先生モード badge (one tap turns it off) and the slot banner. */
export function renderStrip(): void {
  document.getElementById('teacher-strip')?.remove();
  if (!teacher.on) return teacherHooks.classBar?.();
  const strip = h(
    'div',
    { id: 'teacher-strip', class: 'teacher-strip', role: 'region', 'aria-label': t('teach.mode') },
    h(
      'button',
      { class: 'teacher-badge', type: 'button', title: t('teach.badge_off'), 'aria-label': t('teach.badge_off'), onclick: () => void setTeacherMode(false).then(() => window.dispatchEvent(new CustomEvent('katakata:teacher'))) },
      '🎓 ',
      t('teach.mode'),
      h('span', { class: 'badge-x', 'aria-hidden': 'true' }, ' ✕'),
    ),
    // While a class is on, the class bar says whose it is.
    classOn() ? null : teacherHooks.banner?.() ?? null,
    h('span', { class: 'strip-gap' }),
    fullscreenSupported() ? h('button', { class: 'icon-btn strip-fs', type: 'button', 'aria-label': t('teach.fullscreen'), title: t('teach.fullscreen'), onclick: () => void toggleFullscreen() }, '⛶') : null,
  );
  const hint = h('p', { class: 'rotate-hint', role: 'note' }, '📱↻ ', t('teach.rotate'));
  strip.append(hint);
  document.body.prepend(strip);
  teacherHooks.classBar?.();
}

// ---------------------------------------------------------------- the class launcher (Home, teacher mode)

type Tab = 'chapters' | 'jambatan' | 'cari' | 'nombor' | 'kala' | 'banding' | 'sambung' | 'sifat';
/** `level`: the Level 1 | Level 2 choice of the tabs that have a Level 2 (Warna & Saiz, Sudah & Selalu), shared between them. */
const pick: { tab: Tab; src: ClassSource | null; act: ClassActivity | null; level: 1 | 2 } = { tab: 'chapters', src: null, act: null, level: 1 };
/** The course the pick was made in: chapter 1 of one course is not chapter 1 of the other. */
let pickCourse = course;
const LEVEL_TABS: Tab[] = ['kala', 'banding', 'sambung', 'sifat'];

function sameSrc(a: ClassSource | null, b: ClassSource): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function srcTitle(src: ClassSource): string {
  const lang = getLang();
  if (src.kind === 'chapter') {
    const ch = content.chapters.find((c) => c.chapter === src.chapter);
    return `${t('common.chapter', { n: src.chapter })} · ${ch?.title.ms ?? ''}`;
  }
  if (src.kind === 'nombor') return `${PART_ICON[src.part]} ${PART_MS[src.part]}`;
  if (src.kind === 'kala') return `${KALA_PART_ICON[src.part]} ${KALA_PART_MS[src.part]}${src.level === 2 ? ' · ' + t('kala.level2') : ''}`;
  if (src.kind === 'banding') return bandingTitle(src);
  if (src.kind === 'sambung') return `${SAMBUNG_PART_ICON[src.part]} ${src.level === 2 ? SAMBUNG_PART_MS2[src.part] + ' · ' + t('sambung2.level2') : SAMBUNG_PART_MS[src.part]}`;
  if (src.kind === 'mix') return `🎲 ${t('kilat.mix')}`;
  if (src.kind === 'sifat') return `${SIFAT_PART_ICON[src.part]} ${SIFAT_PART_MS[src.part]}${src.level === 2 ? ' · ' + t('sifat.level2') : ''}`;
  const sc = content.scenes.find((s) => s.id === src.sceneId);
  return sc ? `${sc.title.ms}${lang !== 'ms' && sc.title.en ? ' · ' + (lang === 'ja' ? sc.title.ja ?? sc.title.en : sc.title.en) : ''}` : src.sceneId;
}

function sourcesFor(tab: Tab): Array<{ src: ClassSource; label: HTMLElement | string; sub?: string }> {
  const lang = getLang();
  switch (tab) {
    case 'chapters':
      return content.chapters.map((ch) => ({ src: { kind: 'chapter', chapter: ch.chapter } as ClassSource, label: h('span', null, h('b', { class: 'ln-num' }, String(ch.chapter)), ' ', h('span', { lang: course, class: 'ln-name' }, ch.title.ms)), sub: support(ch.title, lang) }));
    case 'jambatan':
      return jambatanScenes().map((id) => {
        const sc = content.scenes.find((s) => s.id === id)!;
        return { src: { kind: 'scene', sceneId: id } as ClassSource, label: h('span', { lang: course, class: 'ln-name' }, sc.title.ms), sub: `${sc.cards.length}` };
      });
    case 'cari':
      return boards().map((id) => {
        const sc = content.scenes.find((s) => s.id === id)!;
        return { src: { kind: 'board', sceneId: id } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, cariCards(id).slice(0, 2).map((c) => c.image).join('')), ' ', h('span', { lang: course, class: 'ln-name' }, sc.title.ms)) };
      });
    case 'nombor':
      return PARTS.map((p, i) => ({ src: { kind: 'nombor', part: p } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, PART_MS[p])) }));
    case 'kala':
      // Level 2 (the level choice above the list): every part, chapters 9 to 11 together.
      if (pick.level === 2)
        return KALA_L2_PARTS.map((p, i) => ({ src: { kind: 'kala', lang: 'ms', part: p, level: 2 } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, KALA_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, KALA_PART_MS[p])) }));
      return KALA_PARTS.map((p, i) => ({ src: { kind: 'kala', lang: 'ms', part: p } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, KALA_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, KALA_PART_MS[p])) }));
    case 'banding':
      // Level 2 (the level choice above the list): the five Level 2 parts, chapter 16.
      if (pick.level === 2)
        return BANDING_L2_PARTS.map((p, i) => ({ src: { kind: 'banding', lang: 'ms', part: p, level: 2 } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, BANDING_PART_ICON2[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, BANDING_PART_MS2[p])) }));
      return BANDING_PARTS.map((p, i) => ({ src: { kind: 'banding', lang: 'ms', part: p } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, BANDING_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, BANDING_PART_MS[p])) }));
    case 'sambung':
      // Level 2 (the level choice above the list): every part, chapter 14.
      if (pick.level === 2)
        return SAMBUNG_L2_PARTS.map((p, i) => ({ src: { kind: 'sambung', lang: 'ms', part: p, level: 2 } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, SAMBUNG_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, SAMBUNG_PART_MS2[p])) }));
      return SAMBUNG_PARTS.map((p, i) => ({ src: { kind: 'sambung', lang: 'ms', part: p } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, SAMBUNG_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, SAMBUNG_PART_MS[p])) }));
    case 'sifat':
      // Level 2 (the level choice above the list): the four parts with a Level 2, chapters 8 and 15 together.
      if (pick.level === 2)
        return L2_PARTS.map((p, i) => ({ src: { kind: 'sifat', lang: 'ms', part: p, level: 2 } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, SIFAT_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, SIFAT_PART_MS[p])) }));
      return SIFAT_PARTS.map((p, i) => ({ src: { kind: 'sifat', lang: 'ms', part: p } as ClassSource, label: h('span', null, h('span', { 'aria-hidden': 'true' }, SIFAT_PART_ICON[p]), ` ${i + 1}. `, h('span', { lang: course, class: 'ln-name' }, SIFAT_PART_MS[p])) }));
  }
}

/** The launcher: pick a source, then an activity, then Start. Fits a phone held sideways (844×390) without scrolling. */
export function launcher(nav: TeacherNav): HTMLElement {
  const box = h('section', { class: 'launcher', 'aria-label': t('teach.launcher') });
  // The scenes and drills are Malay: another course has its chapters only.
  const tabs: Tab[] = course === 'ms' ? ['chapters', 'jambatan', 'cari', 'nombor', 'kala', 'banding', 'sambung', 'sifat'] : ['chapters'];
  if (!tabs.includes(pick.tab) || (pick.src && pickCourse !== course)) Object.assign(pick, { tab: 'chapters', src: null, act: null });
  pickCourse = course;
  const draw = () => {
    const acts = pick.src ? activities(pick.src) : [];
    if (pick.act && !acts.some((a) => a.id === pick.act)) pick.act = null;
    if (pick.src && !pick.act && acts.length === 1) pick.act = acts[0].id;
    const chosen = acts.find((a) => a.id === pick.act);
    const count = pick.src && pick.act ? (pick.act === 'nombor' || pick.act === 'kala' || pick.act === 'banding' || pick.act === 'sambung' || pick.act === 'sifat' ? 8 : chosen?.count ?? 0) : 0;
    box.replaceChildren(
      h(
        'div',
        { class: 'launch-head' },
        h('h2', null, '🎓 ', t('teach.launcher')),
        h(
          'div',
          { class: 'seg launch-tabs', role: 'tablist' },
          tabs.map((tab) =>
            h(
              'button',
              {
                class: 'seg-btn' + (pick.tab === tab ? ' on' : ''),
                type: 'button',
                role: 'tab',
                'aria-selected': String(pick.tab === tab),
                'data-tab': tab,
                onclick: () => {
                  pick.tab = tab;
                  draw();
                },
              },
              t(`teach.tab.${tab}`),
            ),
          ),
        ),
        LEVEL_TABS.includes(pick.tab)
          ? h(
              'div',
              { class: `seg launch-level ${pick.tab}-launch-level`, role: 'radiogroup', 'aria-label': t('sifat.level') },
              ([1, 2] as const).map((lv) =>
                h(
                  'button',
                  {
                    class: 'seg-btn' + (pick.level === lv ? ' on' : ''),
                    type: 'button',
                    role: 'radio',
                    'aria-checked': String(pick.level === lv),
                    'data-level': String(lv),
                    onclick: () => {
                      if (pick.level === lv) return;
                      pick.level = lv;
                      pick.src = null;
                      pick.act = null;
                      draw();
                    },
                  },
                  t(`${pick.tab}.level${lv}`),
                ),
              ),
            )
          : null,
      ),
      h(
        'div',
        { class: 'launch-body' },
        h(
          'div',
          { class: `launch-items launch-${pick.tab}`, role: 'listbox', 'aria-label': t(`teach.tab.${pick.tab}`) },
          sourcesFor(pick.tab).map((x) =>
            h(
              'button',
              {
                class: 'launch-item' + (sameSrc(pick.src, x.src) ? ' on' : ''),
                type: 'button',
                role: 'option',
                'aria-selected': String(sameSrc(pick.src, x.src)),
                title: x.sub ?? '',
                onclick: () => {
                  pick.src = x.src;
                  pick.act = null;
                  draw();
                },
              },
              x.label,
            ),
          ),
        ),
        h(
          'div',
          { class: 'launch-acts' },
          pick.src ? h('p', { class: 'launch-src' }, srcTitle(pick.src)) : h('p', { class: 'muted small' }, t('teach.launcher_body')),
          pick.src
            ? h(
                'div',
                { class: 'launch-act-list', role: 'radiogroup', 'aria-label': t('teach.pick') },
                acts.map((a) =>
                  h(
                    'button',
                    {
                      class: 'seg-btn launch-act' + (pick.act === a.id ? ' on' : ''),
                      type: 'button',
                      role: 'radio',
                      'aria-checked': String(pick.act === a.id),
                      'data-act': a.id,
                      onclick: () => {
                        pick.act = a.id;
                        draw();
                      },
                    },
                    t(`teach.act.${a.id}`),
                    a.id === 'explore' ? null : h('span', { class: 'launch-n' }, ` ${a.id === 'nombor' || a.id === 'kala' || a.id === 'banding' || a.id === 'sambung' || a.id === 'sifat' ? 8 : a.count}`),
                  ),
                ),
              )
            : null,
          pick.act === 'laju'
            ? h(
                'label',
                { class: 'setting launch-timer' },
                h('span', null, t('teach.laju_timer')),
                (() => {
                  const cb = h('input', { type: 'checkbox', role: 'switch', checked: teacher.lajuTimer }) as HTMLInputElement;
                  cb.addEventListener('change', () => void setTeacher({ lajuTimer: cb.checked }));
                  return cb;
                })(),
              )
            : null,
          button(
            pick.act ? (pick.act === 'explore' ? `▶ ${t('teach.act.explore')}` : '▶ ' + t('teach.start', { n: count })) : t('teach.pick'),
            () => {
              if (!pick.src || !pick.act) return;
              if (pick.act !== 'explore' && !buildSlides(pick.src, pick.act, numberLevel()).length) return;
              nav.runClass(pick.src, pick.act);
            },
            'btn btn-primary btn-wide launch-start',
          ),
        ),
      ),
    );
    const start = box.querySelector<HTMLButtonElement>('.launch-start');
    if (start) start.disabled = !pick.act;
  };
  draw();
  return box;
}

/** The teacher menu (Home, teacher mode): keys, TV and full-screen help, preferences, links. */
export function teacherMenu(nav: TeacherNav): HTMLElement {
  const toggle = (label: string, on: boolean, set: (v: boolean) => void) => {
    const cb = h('input', { type: 'checkbox', checked: on, role: 'switch' }) as HTMLInputElement;
    cb.addEventListener('change', () => set(cb.checked));
    return h('label', { class: 'setting' }, h('span', null, label), cb);
  };
  const iphone = isIOS() && !fullscreenSupported();
  return h(
    'section',
    { class: 'card-box teacher-menu stack' },
    h('h2', null, '🎓 ', t('teach.menu')),
    h(
      'div',
      { class: 'row' },
      // Class lessons and the Guru notes are the Malay course's.
      button('⚡ ' + t('kilat.title'), () => nav.go('kilat'), 'btn btn-primary teacher-kilat'),
      button('📋 ' + t('lesson.title'), () => nav.go('pelajaran'), 'btn btn-primary teacher-lessons'),
      button('📘 ' + t('guru.open'), () => nav.go('guru'), 'btn btn-primary teacher-guru'),
      ...(teacherHooks.menu?.(nav) ?? []),
      h('a', { class: 'btn link-btn teacher-desk-link', href: './teacher/' }, '🗂️ ', t('teach.desk')),
      fullscreenSupported() ? button('⛶ ' + t('teach.fullscreen'), () => void toggleFullscreen(), 'btn') : null,
    ),
    iphone ? h('p', { class: 'small teacher-iphone' }, '📱 ', t('teach.iphone_fs')) : null,
    h('p', { class: 'small' }, '📺 ', t('teach.tv')),
    h('div', { class: 'keys-box' }, h('h3', null, '⌨️ ', t('teach.keys_title')), h('p', { class: 'small' }, t('teach.keys'))),
    toggle(t('teach.trans_default'), teacher.translations, (v) => void setTeacher({ translations: v })),
    toggle(t('teach.autoplay'), teacher.autoplay, (v) => void setTeacher({ autoplay: v })),
    h('p', { class: 'muted small' }, t('teach.class_note')),
    button('🎓 ' + t('teach.badge_off'), () => void setTeacherMode(false).then(() => nav.go('')), 'btn btn-ghost btn-wide'),
  );
}

// ---------------------------------------------------------------- number keys on ordinary screens (teacher mode)

function visible(el: Element | null): el is HTMLElement {
  return !!el && (el as HTMLElement).offsetParent !== null && !(el as HTMLButtonElement).disabled;
}

/** In teacher mode, the keys also drive ordinary practice: 1 to 4 choose, → / Space / PageDown press Next, P plays. */
export function ordinaryKeys(e: KeyboardEvent): void {
  if (!teacher.on || inClassRun() || document.querySelector('.sheet-backdrop')) return;
  const a = keyAction(e);
  if (!a) return;
  const app = document.getElementById('app');
  if (!app) return;
  let target: HTMLElement | null = null;
  if (a.kind === 'choose') {
    const opts = [...app.querySelectorAll('.opt, .cari-obj')].filter(visible);
    target = opts[a.n - 1] ?? null;
  } else if (a.kind === 'next') {
    target = [...app.querySelectorAll('.btn-next, .nm-next')].find(visible) ?? null;
  } else if (a.kind === 'audio') {
    target = [...app.querySelectorAll('.btn-audio, .nm-listen')].find(visible) ?? null;
  }
  if (!target) return;
  e.preventDefault();
  target.click();
}

export { chapterBoard };

/** Part 3: the slot banner in the strip, and Students and memory cards in the teacher menu. */
export function installSlotHooks(go: (r: string) => void, redraw: () => void, banner: (go: (r: string) => void) => HTMLElement, items: { saveCard: () => Promise<void>; loadCard: (redraw: () => void) => Promise<void> }): void {
  teacherHooks.banner = () => banner(go);
  teacherHooks.menu = () => [
    button('👥 ' + t('slots.title'), () => go('students'), 'btn btn-primary teacher-students'),
    button('💾 ' + t('card.save'), () => void items.saveCard(), 'btn teacher-card-save'),
    button('📂 ' + t('card.load'), () => void items.loadCard(redraw), 'btn teacher-card-load'),
  ];
}
