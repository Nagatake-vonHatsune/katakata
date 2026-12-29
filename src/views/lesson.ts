// Pelajaran (teacher mode, Sam 22 Dec 2026): a ready-to-teach two-hour class for every chapter, on the TV. #/pelajaran lists the
// chapters; #/pelajaran/N is the lesson: a timeline of nine timed stages, a clock for the stage in hand, and the stage's steps,
// each a class run (back here when it ends) or a practice-only screen (a chip on that screen brings the teacher back).
// #/pelajaran/N/print is the lesson plan on A4; #/pelajaran/N/print/student and /teacher are the lesson booklets (src/views/booklet.ts).
// The plan is src/core/lesson.ts. The teacher's place in the lesson is kept in
// sessionStorage, never in learner data; class runs and the practice-only screens write nothing.
import { type ClassActivity, type ClassSource } from '../core/classroom';
import { course, readRoute, routeIn } from '../core/course';
import { content, gloss, support } from '../core/content';
import { getLang, t } from '../core/i18n';
import { IMB_PART_MS, type ImbPart } from '../core/imbuhan';
import { BOOKLET_KINDS, BOOKLET_VERSIONS, bookletFor, bookletRoute, parseBookletArg } from '../core/booklet';
import { conceptDrill } from '../core/latihan';
import { kilatUnderWay } from '../core/kilat-store';
import { goStage, lessonPlan, parsePlace, placeFor, stepCount, STAGES, type Lesson, type LessonPlace, type LessonStep } from '../core/lesson';
import { silapStep, SILAP_PACK_ICON, SILAP_PACK_MS, type SilapPackId } from '../core/silap';
import { teacher } from '../core/teacher';
import { stopSpeech } from '../core/tts';
import { button, h, mount } from '../core/ui';
import { bookletPaper } from './booklet';
import { runTitle } from './classroom';
import { setTeacherMode } from './teacher';
import { topBar } from './widgets';

export interface LessonNav {
  go(route: string): void;
  /** A class run that returns to `back` (this lesson) when it ends. */
  runLessonStep(src: ClassSource, activity: ClassActivity, limit: number | undefined, back: string): void;
}

/** The lesson in progress, one per course. */
const key = (): string => 'katakata.lesson' + (course === 'ms' ? '' : '.' + course);

export function loadPlace(): LessonPlace | null {
  try {
    return parsePlace(sessionStorage.getItem(key()));
  } catch {
    return null;
  }
}
function savePlace(p: LessonPlace | null): void {
  try {
    if (p) sessionStorage.setItem(key(), JSON.stringify(p));
    else sessionStorage.removeItem(key());
  } catch {
    // Private browsing with storage off: the lesson still runs, it just forgets its place on reload.
  }
}

/** The label of a step, as the button and the printed plan show it. */
export function stepLabel(step: LessonStep): string {
  if (step.kind === 'class') return runTitle(step.src, step.activity);
  const [route, a, b, c] = step.route.split('/');
  if (route === 'bacaan') return `📖 ${t('bacaan.title')}`;
  if (route === 'guru') return `📘 ${t('lesson.guru_notes')}`;
  if (route === 'silap') {
    const st = silapStep(b, c);
    return `${SILAP_PACK_ICON[b as SilapPackId]} ${SILAP_PACK_MS[b as SilapPackId]}${st ? ' · ' + st.ms : ''}`;
  }
  if (route === 'latihan') {
    const d = conceptDrill(`latihan:${course}:${a}${b}`);
    if (d) return `${step.label === 'card' ? '📇' : '🎯'} ${t(step.label === 'card' ? 'lesson.drill_card' : 'mode.latihan')} · ${d.step.text}`;
  }
  if (route === 'lanjut' && a === 'imbuhan') return `🧩 Imbuhan · ${IMB_PART_MS[b as ImbPart] ?? b}`;
  return step.route;
}

const mmss = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const chapterTitle = (n: number): string => content.chapters.find((c) => c.chapter === n)?.title.ms ?? '';
const chapterSub = (n: number): string => {
  const c = content.chapters.find((x) => x.chapter === n);
  return c ? support(c.title, getLang()) : '';
};

let clock: ReturnType<typeof setInterval> | null = null;
function stopClock(): void {
  if (clock) clearInterval(clock);
  clock = null;
}

export function renderLesson(root: HTMLElement, nav: LessonNav, arg?: string, sub?: string, extra?: string): void {
  stopSpeech();
  stopClock();
  if (!teacher.on) return offScreen(root, nav);
  const n = Number(arg);
  const lesson = arg ? lessonPlan(n) : null;
  if (!lesson) {
    if (arg) history.replaceState(null, '', '#/' + routeIn(course, 'pelajaran'));
    return listScreen(root, nav);
  }
  if (sub === 'print') return printScreen(root, nav, lesson, extra);
  return lessonScreen(root, nav, lesson);
}

function offScreen(root: HTMLElement, nav: LessonNav): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen lesson' },
      topBar('📋 ' + t('lesson.title'), () => nav.go('')),
      h('p', { class: 'lead' }, t('lesson.needs_teacher')),
      button('🎓 ' + t('lesson.turn_on'), () => void setTeacherMode(true).then(() => nav.go(location.hash.replace(/^#\/?/, ''))), 'btn btn-primary btn-wide lesson-turn-on'),
    ),
  );
}

function listScreen(root: HTMLElement, nav: LessonNav): void {
  const place = loadPlace();
  mount(
    root,
    h(
      'div',
      { class: 'screen lesson' },
      topBar('📋 ' + t('lesson.title'), () => nav.go('')),
      h('p', { class: 'lead' }, t('lesson.lead')),
      place && lessonPlan(place.chapter)
        ? button(`▶ ${t('lesson.continue', { n: place.chapter, k: place.stage + 1 })}`, () => nav.go(`pelajaran/${place.chapter}`), 'btn btn-primary btn-wide lesson-continue')
        : null,
      h(
        'div',
        { class: 'list lesson-list' },
        content.chapters.map((c) => {
          const l = lessonPlan(c.chapter)!;
          return h(
            'button',
            { class: 'list-item lesson-item', type: 'button', 'data-chapter': String(c.chapter), onclick: () => nav.go(`pelajaran/${c.chapter}`) },
            h('span', { class: 'li-title' }, h('b', { class: 'ln-num' }, String(c.chapter)), ' ', h('span', { lang: course }, c.title.ms)),
            h('span', { class: 'li-sub muted small' }, `${chapterSub(c.chapter)} · ${t('lesson.minutes', { n: l.minutes })} · ${t('lesson.parts_n', { n: l.stages.length })}`),
          );
        }),
      ),
      h('p', { class: 'muted small' }, t('lesson.nothing_saved')),
    ),
  );
}

function lessonScreen(root: HTMLElement, nav: LessonNav, lesson: Lesson): void {
  const n = lesson.chapter;
  let place = loadPlace();
  if (!place || place.chapter !== n || place.stage >= lesson.stages.length) place = placeFor(n, Date.now());
  savePlace(place);
  const goTo = (i: number) => {
    place = goStage(place!, i, lesson.stages.length, Date.now());
    savePlace(place);
    draw();
  };
  const startStep = (step: LessonStep) => {
    savePlace(place);
    stopClock();
    if (step.kind === 'class') nav.runLessonStep(step.src, step.activity, step.limit, `pelajaran/${n}`);
    else nav.go(step.route);
  };

  const draw = () => {
    const p = place!;
    const st = lesson.stages[p.stage];
    const clockEl = h('p', { class: 'lesson-clock', role: 'timer', 'data-testid': 'lesson-clock' });
    const tick = () => {
      if (!clockEl.isConnected) return stopClock();
      const used = Date.now() - p.since;
      clockEl.textContent = `⏱️ ${mmss(used)} / ${st.minutes}:00`;
      clockEl.classList.toggle('over', used > st.minutes * 60_000);
    };
    mount(
      root,
      h(
        'div',
        { class: 'screen lesson lesson-run', 'data-chapter': String(n), 'data-stage': st.id },
        topBar(`📋 ${t('common.chapter', { n })} · ${chapterTitle(n)}`, () => nav.go('pelajaran'), button('🖨', () => nav.go(`pelajaran/${n}/print`), 'icon-btn lesson-print-btn')),
        h(
          'nav',
          { class: 'lesson-timeline', 'aria-label': t('lesson.parts') },
          h(
            'ol',
            null,
            lesson.stages.map((s, i) =>
              h(
                'li',
                { class: i === p.stage ? 'on' : p.done.includes(i) ? 'past' : '' },
                h(
                  'button',
                  { type: 'button', class: 'lesson-stage-btn', 'data-stage': s.id, 'aria-current': i === p.stage ? 'step' : 'false', onclick: () => goTo(i) },
                  h('span', { class: 'lesson-stage-name' }, p.done.includes(i) && i !== p.stage ? '✓ ' : '', t(`lesson.stage.${s.id}`)),
                  h('span', { class: 'lesson-stage-min' }, t('lesson.min', { n: s.minutes })),
                ),
              ),
            ),
          ),
          h('p', { class: 'lesson-total muted small' }, t('lesson.total', { n: lesson.minutes })),
        ),
        h(
          'section',
          { class: 'card-box lesson-stage stack', 'data-stage': st.id },
          h('p', { class: 'card-kicker' }, t('lesson.part', { k: p.stage + 1, total: lesson.stages.length }), ' · ', t('lesson.min', { n: st.minutes })),
          h('h2', { class: 'lesson-stage-title' }, t(`lesson.stage.${st.id}`)),
          clockEl,
          h('div', { class: 'lesson-tip' }, h('span', { class: 'card-kicker' }, '🧑‍🏫 ', t('lesson.tip')), h('p', null, t(`lesson.tip.${st.id}`))),
          h(
            'div',
            { class: 'lesson-steps stack' },
            st.steps.map((step, i) =>
              h(
                'button',
                { class: 'opt lesson-step', type: 'button', 'data-step': String(i), 'data-kind': step.kind, onclick: () => startStep(step) },
                h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(i + 1)),
                h('span', { class: 'lesson-step-label' }, '▶ ', stepLabel(step)),
                step.kind === 'class' && step.activity !== 'explore' ? h('span', { class: 'lesson-step-n muted small' }, t('lesson.slides', { n: stepCount(step) })) : null,
              ),
            ),
          ),
        ),
        h(
          'footer',
          { class: 'row lesson-nav' },
          button(`‹ ${t('lesson.prev')}`, () => goTo(p.stage - 1), 'btn lesson-prev'),
          p.stage < lesson.stages.length - 1
            ? button(`${t('lesson.next')} ›`, () => goTo(p.stage + 1), 'btn btn-primary btn-next lesson-next')
            : button(`✓ ${t('lesson.finish')}`, () => {
                savePlace(null);
                nav.go('pelajaran');
              }, 'btn btn-primary btn-next lesson-finish'),
        ),
        h('p', { class: 'muted small' }, t('lesson.keys')),
      ),
    );
    root.querySelector<HTMLButtonElement>('.lesson-prev')!.disabled = p.stage === 0;
    tick();
    stopClock();
    clock = setInterval(tick, 1000);
  };
  draw();
}

/** True while a class lesson or a quick class is under way in this tab: its practice screens are the class's, so they write nothing. */
export function lessonOpen(): boolean {
  const place = loadPlace();
  return teacher.on && (!!kilatUnderWay() || (!!place && !!lessonPlan(place.chapter)));
}

/** The floating chip on a practice-only screen opened from a lesson: one tap back to the lesson. */
export function lessonChip(go: (r: string) => void): void {
  document.getElementById('lesson-chip')?.parentElement?.remove();
  const route = readRoute(location.hash.replace(/^#\/?/, ''), course).route.split('/')[0];
  if (!teacher.on || route === 'pelajaran' || route === 'kilat' || route === '') return;
  const place = loadPlace();
  const quick = kilatUnderWay();
  const lesson = place && lessonPlan(place.chapter) ? place : null;
  if (!lesson && !quick) return;
  // The one the teacher was in last.
  const toQuick = !!quick && (!lesson || quick.since >= lesson.since);
  document.body.append(
    h(
      'nav',
      { 'aria-label': t('lesson.title') },
      toQuick
        ? h('button', { id: 'lesson-chip', class: 'lesson-chip', type: 'button', onclick: () => void (location.hash = '#/' + routeIn(quick.plan.course, 'kilat/now')) }, '⚡ ', t('kilat.chip'))
        : h('button', { id: 'lesson-chip', class: 'lesson-chip', type: 'button', onclick: () => go(`pelajaran/${lesson!.chapter}`) }, '📋 ', t('lesson.chip', { n: lesson!.chapter })),
    ),
  );
}

// ---------------------------------------------------------------- the plan and the booklets on A4

/** The lesson plan on paper: the nine parts with their minutes, steps and tips, the words and the sentence patterns. */
function planPaper(lesson: Lesson): HTMLElement {
  const n = lesson.chapter;
  const ch = content.chapters.find((c) => c.chapter === n)!;
  const lang = getLang();
  const words = ch.sedia_kelas.cards.map((id) => content.cards.get(id)).filter((c) => !!c);
  return h(
    'div',
    { class: 'gp-paper bk-plan' },
    h('p', { class: 'gp-brand' }, 'Kata-Kata · ', t('lesson.print_brand')),
    h('h1', null, `${t('common.chapter', { n })} · `, h('span', { lang: course }, ch.title.ms)),
    h('p', { class: 'muted' }, `${chapterSub(n)} · ${t('lesson.total', { n: lesson.minutes })}`),
    h(
      'table',
      { class: 'lesson-plan-table' },
      h('thead', null, h('tr', null, h('th', null, '#'), h('th', null, t('lesson.print_part')), h('th', null, t('lesson.print_min')), h('th', null, t('lesson.print_screen')), h('th', null, t('lesson.tip')))),
      h(
        'tbody',
        null,
        lesson.stages.map((s, i) =>
          h(
            'tr',
            null,
            h('td', null, String(i + 1)),
            h('td', null, t(`lesson.stage.${s.id}`)),
            h('td', null, String(s.minutes)),
            h('td', null, h('ul', null, s.steps.map((st) => h('li', null, stepLabel(st))))),
            h('td', null, t(`lesson.tip.${s.id}`)),
          ),
        ),
      ),
    ),
    words.length
      ? h(
          'section',
          null,
          h('h2', null, t('lesson.print_words')),
          h('ul', { class: 'lesson-print-words' }, words.map((c) => h('li', null, h('b', { lang: course }, c!.term), ' · ', gloss(c!, lang)))),
        )
      : null,
    ch.frames.length
      ? h(
          'section',
          null,
          h('h2', null, t('lesson.print_frames')),
          h('ul', { class: 'lesson-print-frames' }, ch.frames.map((f) => h('li', null, h('span', { lang: course }, f.example), f.meaning_en ? h('span', { class: 'muted' }, ` · ${f.meaning_en}`) : null))),
        )
      : null,
  );
}

/** #/pelajaran/N/print[/<kind>[-v]]: the lesson plan (as before), the student booklet or the teacher booklet (src/views/booklet.ts),
 *  versions A, B and C. */
function printScreen(root: HTMLElement, nav: LessonNav, lesson: Lesson, arg: string | undefined): void {
  const n = lesson.chapter;
  const at = parseBookletArg(arg);
  if (!at) {
    history.replaceState(null, '', '#/' + routeIn(course, `pelajaran/${n}/print`));
    return printScreen(root, nav, lesson, undefined);
  }
  const { kind, version } = at;
  const ch = content.chapters.find((c) => c.chapter === n)!;
  const where = `${t('common.chapter', { n })} · ${ch.title.ms}`;
  let body: HTMLElement[];
  if (kind === 'plan') body = [planPaper(lesson)];
  else {
    const learner = kind === 'student';
    const booklet = bookletFor(lesson, version);
    body = [
      ...(learner ? [] : [planPaper(lesson)]),
      h(
        'div',
        { class: 'gp-paper bk-paper' },
        h(
          'header',
          { class: 'gp-head' },
          h('p', { class: 'gp-brand' }, 'Kata-Kata · ', t(learner ? 'booklet.student_copy' : 'booklet.teacher_copy'), ' · ', t('booklet.version', { v: version })),
          h('h1', { class: 'gp-title' }, `${t('common.chapter', { n })} · `, h('span', { lang: course }, ch.title.ms)),
          h('p', { class: 'gp-sub' }, `${chapterSub(n)} · ${t('lesson.total', { n: lesson.minutes })}`),
          learner
            ? h('div', { class: 'gp-name' }, ['guru.print_name', 'guru.print_class', 'guru.print_date'].map((k) => h('span', { class: 'gp-field' }, t(k), h('span', { class: 'gp-fill' }))))
            : null,
        ),
        bookletPaper(booklet, kind),
      ),
    ];
  }
  const doc = h(
    'article',
    { class: 'guru-print-doc lesson-print-doc', 'data-chapter': String(n), 'data-kind': kind, 'data-version': version },
    body,
    h('footer', { class: 'gp-foot muted small' }, where, ' · ', t(`booklet.kind.${kind}`), kind === 'plan' ? '' : ` · ${t('booklet.version', { v: version })}`, ' · ', t('lesson.print_foot')),
  );
  // Paper has no buttons: the ▶ listen buttons the shared renderers add are left out.
  doc.querySelectorAll('button').forEach((b) => b.remove());
  const seg = <K extends string>(cls: string, label: string, items: readonly K[], on: K, text: (k: K) => string, go: (k: K) => void) =>
    h(
      'div',
      { class: `seg guru-seg ${cls}`, role: 'radiogroup', 'aria-label': label },
      items.map((k) => h('button', { class: 'seg-btn' + (k === on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(k === on), 'data-kind': k, onclick: () => go(k) }, text(k))),
    );
  mount(
    root,
    h(
      'div',
      { class: 'screen guru guru-print-screen lesson-print-screen' },
      h(
        'div',
        { class: 'guru-print-bar' },
        topBar(`🖨 ${t('lesson.title')} · ${t('common.chapter', { n })}`, () => nav.go(`pelajaran/${n}`)),
        h(
          'section',
          { class: 'guru-print-controls card-box' },
          seg('gp-kinds bk-kinds', t('guru.print_what'), BOOKLET_KINDS, kind, (k) => t(`booklet.kind.${k}`), (k) => nav.go(bookletRoute(n, k, version))),
          kind === 'plan' ? null : seg('gp-versions bk-versions', t('guru.print_version'), BOOKLET_VERSIONS, version, (v) => t('booklet.version', { v }), (v) => nav.go(bookletRoute(n, kind, v))),
          h('p', { class: 'muted small gp-hint' }, t(`booklet.hint.${kind}`)),
          h('div', { class: 'row gp-go' }, button(t('guru.print_go'), () => window.print(), 'btn btn-primary gp-print'), h('span', { class: 'muted small' }, t('guru.print_help'))),
        ),
      ),
      doc,
    ),
  );
  window.scrollTo(0, 0);
}

export { STAGES };
