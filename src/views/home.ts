import { content, support } from '../core/content';
import { course } from '../core/course';
import { courseSwitch } from './course';
import { drillPacks } from '../core/latihan';
import { daysBetween, dayKey } from '../core/dates';
import { getLang, t } from '../core/i18n';
import { inIOSBrowserTab } from '../core/platform';
import { knownCount, minutesThisWeek, nextChapter, streak } from '../core/progress';
import { buildToday } from '../core/session';
import { button, h, mount, sheet } from '../core/ui';
import { langButton } from './langswitch';
import { hasStories } from './cerita';
import { iosSteps } from './onboarding';
import { sessionMeta } from './session';
import { checkpointBar, flamesLine } from './stretch';
import { teacher } from '../core/teacher';
import { launcher, teacherMenu, type TeacherNav } from './teacher';
import { activeSlot, ME, slots } from '../core/slots';
import { copyMark, hasStudents } from '../core/studentscopy';
import { tr } from '../classrecord/strings';
import { slotBanner } from './memorycard';
import { quickSwitch } from './students';
import { dueConcepts, inCourse } from '../core/review';
import { kajiRecord, stageStretches, unfinished } from '../core/kaji';
import { buildFirst, newcomer } from '../core/firstvisit';
import { saveNow, state, update } from '../core/state';
import { funCard, helpButton } from './firstvisit';
import type { Session } from '../core/session';

export interface Nav extends TeacherNav {
  go(route: string): void;
  startToday(): void;
  run(session: Session): void;
}

function banners(nav: Nav): HTMLElement[] {
  const out: HTMLElement[] = [];
  if (inIOSBrowserTab())
    out.push(
      h(
        'div',
        { class: 'banner' },
        h('p', null, t('home.ios_banner')),
        button(t('home.ios_how'), () => void sheet((close) => [h('h2', { class: 'h3' }, t('onb.ios_title')), h('p', null, t('onb.ios_body')), iosSteps(), button(t('common.close'), () => close(), 'btn btn-primary btn-wide')]), 'btn btn-small'),
      ),
    );
  const hasProgress = Object.keys(state.srs).length > 0;
  // A copy of all students holds this learner too.
  const many = hasStudents();
  const saved = [state.lastBackupAt, many ? copyMark()?.at : undefined].filter((x) => x !== undefined).sort().pop();
  const last = saved?.slice(0, 10) ?? dayKey(new Date(state.createdAt));
  if (state.settings.backupReminder && hasProgress && daysBetween(last, dayKey()) >= 7)
    out.push(h('div', { class: 'banner' }, h('p', null, t('home.backup_banner')), button(t('home.backup_now'), () => nav.go(many ? 'students' : 'rekod'), 'btn btn-small')));
  return out;
}

/** Three chapters finished and not tested yet: a way into their revision, the latest three first. */
function kajiPrompt(nav: Nav): HTMLElement | null {
  if (teacher.on) return null;
  const x = stageStretches().flatMap((g) => g.list).filter((y) => y.kind === 'block' && !unfinished(y).length && !kajiRecord(y)).pop();
  return x ? h('button', { class: 'semak-cta kaji-cta', type: 'button', onclick: () => nav.go(`kaji/${x.id}`) }, '🏅 ' + t('kaji.cta', { a: x.chapters[0], b: x.chapters[x.chapters.length - 1] })) : null;
}

export function renderHome(root: HTMLElement, nav: Nav): void {
  const lang = getLang();
  const today = buildToday();
  const ch = nextChapter();
  const chPack = content.chapters.find((c) => c.chapter === ch);
  const st = streak();
  // Every tile says in a few words what is behind it: several names are Malay, or names only this app uses.
  const tile = (key: string, route: string, icon: string) =>
    h(
      'button',
      { class: 'mode', type: 'button', onclick: () => nav.go(route) },
      h('span', { class: 'mode-icon', 'aria-hidden': 'true' }, icon),
      h('span', { class: 'mode-label' }, t(key)),
      h('span', { class: 'mode-sub' }, t('mode.sub.' + route.split('/')[0])),
    );
  // A first visit starts short: one way in, something for fun, and the rest one tap away (src/core/firstvisit.ts).
  const short = !teacher.on && slots().list.length < 2 && newcomer();
  const untouched = short && !Object.keys(state.srs).length;
  mount(
    root,
    h(
      'div',
      { class: 'screen home' + (teacher.on ? ' home-teacher' : short ? ' home-first' : '') },
      // Teacher mode (Sam, 17 Nov 2026): the class launcher comes first, then the teacher menu, then ordinary practice.
      teacher.on ? launcher(nav) : null,
      teacher.on ? teacherMenu(nav) : null,
      teacher.on ? h('h2', { class: 'ordinary-head' }, t('teach.ordinary')) : null,
      teacher.on ? h('p', { class: 'slot-counts' + (activeSlot().id !== ME ? ' student' : '') }, '👤 ', t('slots.counts_for', { name: activeSlot().name })) : null,
      h(
        'header',
        { class: 'home-head' },
        h('img', { class: 'logo', src: './kancil.svg', alt: '' }),
        h('div', null, h('h1', { class: 'brand-sm' }, 'Kata-Kata'), h('div', { class: 'subtitle-sm' }, t('app.subtitle'))),
        h(
          'div',
          { class: 'head-actions' },
          langButton(),
          h('button', { class: 'icon-btn home-students', type: 'button', 'aria-label': tr(lang, 's.title'), title: tr(lang, 's.title'), onclick: () => nav.go('students') }, '👥'),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('rekod.settings'), title: t('rekod.settings'), onclick: () => nav.go('settings') }, '⚙️'),
        ),
        h(
          'div',
          { class: 'head-stats' },
          st ? h('span', { class: 'pill', title: t('home.streak_rest') }, '🔥 ' + t('home.streak', { n: st })) : null,
          h('span', { class: 'pill' }, t('home.week', { n: minutesThisWeek() })),
        ),
      ),
      // Whose turn it is, once there is more than one learner on this device (teacher mode has it in its strip).
      !teacher.on && slots().list.length > 1 ? h('div', { class: 'home-who' }, slotBanner(() => quickSwitch((r) => nav.go(r)), true)) : null,
      courseSwitch((r) => nav.go(r)),
      banners(nav),
      untouched
        ? h(
            'button',
            { class: 'today', type: 'button', onclick: () => nav.run(buildFirst()) },
            h('span', { class: 'today-title' }, t('first.words')),
            h('span', { class: 'today-meta' }, t('first.words_sub')),
            h('span', { class: 'today-cta' }, t('home.start') + ' ›'),
          )
        : h(
        'button',
        { class: 'today', type: 'button', onclick: () => nav.startToday() },
        h('span', { class: 'today-title' }, t('home.today')),
        h('span', { class: 'today-meta' }, today.steps.length ? sessionMeta(today.steps) : t('home.today_empty')),
        h('span', { class: 'today-cta' }, t('home.start') + ' ›'),
      ),
      short ? funCard((r) => nav.go(r)) : null,
      chPack
        ? h(
            'button',
            { class: 'next-class', type: 'button', onclick: () => nav.go(`sedia/${ch}`) },
            h('span', null, t(short ? 'first.chapter' : 'home.next_class', { title: `${t('common.chapter', { n: ch })} ${chPack.title.ms}` })),
            h('span', { class: 'muted small' }, support(chPack.title, lang)),
            checkpointBar(ch),
            h('span', { class: 'small cp-status' }, flamesLine(ch)),
          )
        : null,
      kajiPrompt(nav),
      // Concept review: only when an idea waits, so a learner with none sees Home as before.
      dueConcepts().some(inCourse)
        ? h('button', { class: 'semak-cta', type: 'button', onclick: () => nav.go('semak') }, '🔁 ' + t('home.semak', { n: dueConcepts().filter(inCourse).length }))
        : null,
      short
        ? h('nav', { class: 'modes', 'aria-label': t('home.modes') }, tile('mode.sedia', 'sedia', '🎒'), hasStories() ? tile('mode.cerita', 'cerita', '📖') : null, tile('mode.main', 'main', '🎲'))
        : h(
        'nav',
        { class: 'modes', 'aria-label': t('home.modes') },
        tile('mode.sedia', 'sedia', '🎒'),
        tile('mode.ulang', 'ulang', '🔁'),
        tile('mode.kaji', 'kaji', '🏅'),
        tile('kilat.title', 'kilat', '⚡'),
        hasStories() ? tile('mode.cerita', 'cerita', '📖') : null,
        tile('mode.main', 'main', '🎲'),
        tile('mode.laju', 'laju', '⏱️'),
        // The trainers below are Malay drills: another course gets its own (src/core/latihan.ts).
        ...(course !== 'ms' ? (drillPacks().length ? [tile('mode.latihan', 'latihan', '🎯'), tile('mode.ujian', 'ujian', '📝')] : []) : [
        tile('mode.nombor', 'nombor', '🔢'),
        tile('mode.kala', 'kala/ms', '⏳'),
        tile('mode.banding', 'banding/ms', '⚖️'),
        tile('mode.sambung', 'sambung/ms', '🔗'),
        tile('mode.sifat', 'sifat/ms', '🎨'),
        tile('mode.lanjut', 'lanjut', '🧩'),
        tile('mode.tahap3', 'tahap3', '🎓'),
        tile('mode.silap', 'silap/ms', '🛟'),
        tile('mode.ujian', 'ujian', '📝'),
        ]),
        tile('mode.tanya', 'tanya', '🙋'),
        tile('mode.jaring', 'jaring', '🕸️'),
        tile('mode.rekod', 'rekod', '📒'),
        course === 'ms' ? tile('mode.jambatan', 'jambatan', '🌉') : null,
        tile('mode.settings', 'settings', '⚙️'),
      ),
      short
        ? button(
            t('first.all'),
            () => {
              update((x) => (x.howToSeen['home-all'] = true));
              void saveNow();
              renderHome(root, nav);
              root.querySelector<HTMLElement>('.modes .mode')?.focus();
            },
            'btn btn-wide home-all',
          )
        : null,
      teacher.on ? null : helpButton(),
      h('p', { class: 'muted small center' }, t('rekod.known_total', { n: knownCount() })),
    ),
  );
}
