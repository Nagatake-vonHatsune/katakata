// The first visit (Sam, 30 Dec 2026: it has to work without a teacher beside the learner): the language of the screens, the language to
// learn, one sound check, then how to start: the first three words with a guide, something for fun, or a look around. The name is asked
// when a file goes to a teacher, the Home Screen step is Home's banner, and «How it works» is a button on Home.
import { setCourse } from '../core/content';
import { course, COURSES, DEFAULT_COURSE, type Course } from '../core/course';
import { getLang, isLang, LANGS, setLang, t, type Lang } from '../core/i18n';
import { requestPersistence } from '../core/platform';
import { saveNow, state, update } from '../core/state';
import { hasVoice, speak, voiceKind } from '../core/tts';
import { button, h, mount } from '../core/ui';
import { changeLang } from './langswitch';

type Panel = (next: () => void) => HTMLElement;
/** What a new learner chose to do first. */
export type StartWith = 'first' | 'fun' | 'home';

export function iosSteps(): HTMLElement {
  return h('ol', { class: 'ios-steps' }, h('li', null, t('onb.ios_step1')), h('li', null, t('onb.ios_step2')), h('li', null, t('onb.ios_step3')));
}

const SAMPLE: Record<Course, string> = { ms: 'Selamat pagi. Apa khabar?', en: 'Good morning. How are you?', ja: 'おはようございます。おげんきですか。' };

/** `quick` (the first visit): «I can hear it» goes straight on. */
export function voiceCheck(onDone: () => void, quick = false): HTMLElement {
  const status = h('p', { class: 'muted', 'aria-live': 'polite' });
  const result = h('div', { class: 'stack' });
  const decide = async (heard: boolean) => {
    const kind = heard ? await voiceKind() : 'none';
    update((s) => (s.profile.voice = heard && kind === 'none' ? 'ms' : kind));
    if (heard && quick) return onDone();
    const said = !heard ? 'onb.voice_none' : course === DEFAULT_COURSE && state.profile.voice === 'id' ? 'onb.voice_id' : 'onb.voice_ms';
    result.replaceChildren(h('p', { class: 'note' }, t(said)), button(t('common.next'), onDone, 'btn btn-primary btn-wide'));
  };
  if (course === DEFAULT_COURSE)
    void voiceKind().then((k) => {
      status.textContent = k === 'ms' ? t('onb.voice_ms') : k === 'id' ? t('onb.voice_id') : '';
    });
  else
    void hasVoice(course).then((ok) => {
      status.textContent = ok ? t('onb.voice_ms') : '';
    });
  return h(
    'div',
    { class: 'stack' },
    h('h1', null, t('onb.voice_title')),
    h('p', null, t('onb.voice_body')),
    button(t('onb.play'), () => void speak(SAMPLE[course]), 'btn btn-audio btn-wide'),
    h('p', { class: 'sentence', lang: course }, SAMPLE[course]),
    status,
    h('p', { class: 'muted small' }, t('onb.voice_volume')),
    h('div', { class: 'row' }, button(t('onb.voice_ng'), () => void decide(false), 'btn btn-ghost'), button(t('onb.voice_ok'), () => void decide(true), 'btn btn-primary')),
    result,
  );
}

/** The device's own language, when the app speaks it: its button is the coloured one on the first screen. */
export function deviceLang(langs: readonly string[] = typeof navigator === 'undefined' ? [] : (navigator.languages ?? [])): Lang | null {
  return langs.map((x) => x.slice(0, 2).toLowerCase()).find(isLang) ?? null;
}

function pickCourse(c: Course): void {
  setCourse(c);
  update((s) => {
    if (c === DEFAULT_COURSE) delete s.profile.course;
    else s.profile.course = c;
  });
  void saveNow();
}

/** A big choice: a picture, what it is, and a line about it. */
const choice = (cls: string, icon: string, title: string, sub: string, onclick: () => void, main = false): HTMLButtonElement =>
  h(
    'button',
    { class: `onb-choice ${cls}${main ? ' main' : ''}`, type: 'button', onclick },
    h('span', { class: 'fun-icon', 'aria-hidden': 'true' }, icon),
    h('span', { class: 'fun-text' }, h('b', null, title), h('span', { class: 'small' }, sub)),
  );

/** `linked`: a link brought them here for one screen, which also says the course; only the language and the sound are asked. */
export function renderOnboarding(root: HTMLElement, linked: boolean, onDone: (how: StartWith) => void, startAt = 0): void {
  const finish = (how: StartWith) => {
    void requestPersistence().then((ok) => update((s) => (s.profile.persisted = ok)));
    update((s) => {
      s.profile.onboarded = true;
      s.profile.fresh = true;
    });
    void saveNow();
    onDone(how);
  };
  const suggest = deviceLang() ?? getLang();
  const panels: Panel[] = [
    // Language first, written in all three languages so anyone can pick; it says «screen», because the next page asks what to learn.
    () =>
      h(
        'div',
        { class: 'stack center' },
        h('img', { class: 'mascot', src: './kancil.svg', alt: 'Sang Kancil' }),
        h('h1', { class: 'brand' }, 'Kata-Kata'),
        h('p', { class: 'muted onb-screen-lang' }, h('span', { lang: 'ja' }, '画面の言語'), ' · ', h('span', { lang: 'en' }, 'Screen language'), ' · ', h('span', { lang: 'ms' }, 'Bahasa skrin')),
        h(
          'div',
          { class: 'stack lang-pick' },
          LANGS.map((l) =>
            button(l.label, () => {
              update((s) => (s.settings.lang = l.id));
              void saveNow();
              if (l.id === getLang()) setLang(l.id);
              else changeLang(l.id);
              renderOnboarding(root, linked, onDone, 1);
            }, l.id === suggest ? 'btn btn-primary btn-wide' : 'btn btn-wide'),
          ),
        ),
      ),
  ];
  if (!linked)
    panels.push((next) =>
      h(
        'div',
        { class: 'stack' },
        h('h1', null, t('onb.learn_title')),
        h('p', null, t('onb.welcome_body')),
        // The language of the screens comes last: few people want to learn the language they read the app in.
        h(
          'div',
          { class: 'stack course-pick' },
          [...COURSES].filter((c) => c.open).sort((a, b) => Number(a.id === getLang()) - Number(b.id === getLang())).map((c) =>
            choice(`course-${c.id}`, c.flag, c.label, t(`onb.course.${c.id}`), () => {
              pickCourse(c.id);
              next();
            }),
          ),
        ),
        h('p', { class: 'muted small' }, t('onb.learn_note')),
      ),
    );
  panels.push((next) => voiceCheck(next, true));
  if (!linked)
    panels.push(() =>
      h(
        'div',
        { class: 'stack' },
        h('h1', null, t('onb.start_title')),
        choice('start-first', '🌱', t('first.words'), t('first.words_sub'), () => finish('first'), true),
        choice('start-fun', '🎲', t('first.fun'), t('first.fun_sub'), () => finish('fun')),
        button(t('first.look'), () => finish('home'), 'btn btn-ghost btn-wide start-look'),
      ),
    );

  let i = startAt;
  const show = () => {
    if (i >= panels.length) return finish('home');
    mount(
      root,
      h(
        'div',
        { class: 'screen onboarding' },
        h('div', { class: 'dots', 'aria-hidden': 'true' }, panels.map((_, j) => h('span', { class: j === i ? 'dot on' : 'dot' }))),
        panels[i](() => {
          i++;
          show();
        }),
      ),
    );
  };
  show();
}
