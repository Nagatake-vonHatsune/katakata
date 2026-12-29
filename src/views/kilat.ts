// Kelas kilat, the quick class (Sam, 29 Dec 2026). #/kilat: how long, how fast, how far, and one button. #/kilat/plan: the class it made,
// where any part can be drawn again or changed to another kind. #/kilat/now: the part in hand with its clock and steps, as in a class
// lesson. #/kilat/talk/<step>: a speaking card, where the teacher listens and marks. #/kilat/done: what was covered.
// The planner is src/core/kilat.ts, what is kept (this tab, and the last picks) src/core/kilat-store.ts. A class turns teacher mode on
// while it runs, so its practice screens write nothing to the learner.
import { shownText, storyFor } from '../core/cerita';
import { content, frameMeaning, gloss, support } from '../core/content';
import { course, courseInfo } from '../core/course';
import { getLang, t } from '../core/i18n';
import { isFinished } from '../core/kaji';
import {
  CORE_KINDS, KILAT_FOCUS, KILAT_MINUTES, KILAT_PACES, KILAT_SPANS, minutesAfter, PART_ICON, planKilat, remember, swapPart,
  type KilatOptions, type KilatPart, type KilatPlan, type KilatStep, type PartKind, type TalkCard, type TalkId,
} from '../core/kilat';
import { freshKilat, goPart, kilatHistory, lastOptions, loadKilat, saveHistory, saveKilat, saveOptions, type KilatNow } from '../core/kilat-store';
import { stepCount } from '../core/lesson';
import { nextChapter } from '../core/progress';
import { state } from '../core/state';
import { teacher } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import { button, h, mount, toast } from '../core/ui';
import type { ClassActivity, ClassSource } from '../core/classroom';
import { classAutoStart } from '../core/classlog';
import { classTalkCard, classTalkMark } from './classlog';
import { stepLabel } from './lesson';
import { setTeacherMode } from './teacher';
import { topBar } from './widgets';

export interface KilatNav {
  go(route: string): void;
  /** A class run that comes back to `back` when it ends. */
  runLessonStep(src: ClassSource, activity: ClassActivity, limit: number | undefined, back: string): void;
}

const TALK_ICON: Record<TalkId, string> = { hello: '👋', own: '✍️', ask: '❓', chain: '🔗', explain: '🤔', truths: '🤥', minute: '⏱️', retell: '📖', scene: '🎭', wrap: '🎒' };
const partName = (kind: PartKind): string => t(`kilat.part.${kind}`);
const talkTitle = (task: TalkId): string => t(`kilat.talk.${task}`);

const mmss = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

let clock: ReturnType<typeof setInterval> | null = null;
function stopClock(): void {
  if (clock) clearInterval(clock);
  clock = null;
}

/** The label of a step, on its button and in the plan. */
export function kilatLabel(step: KilatStep): string {
  if (step.kind === 'talk') return `${TALK_ICON[step.task]} ${talkTitle(step.task)}`;
  if (step.kind === 'class' && step.src.kind === 'mix') return `${step.activity === 'frames' ? '🧱' : step.activity === 'check' ? '✅' : step.activity === 'hear' ? '👂' : '📇'} ${t(`teach.act.${step.activity}`)}`;
  if (step.kind === 'route') {
    const [route, a, b] = step.route.split('/');
    if (route === 'bacaan') return `📖 ${t('bacaan.title')} · ${t('common.chapter', { n: a })}${b ? ' · 2' : ''}`;
    if (route === 'cerita') {
      const s = storyFor(a);
      return `${s?.emoji ?? '📖'} ${t('cerita.title')}${s ? ` · ${shownText(s.title).ms}` : ''}`;
    }
    if (route === 'jaring') return `🕸️ ${t('jaring.game')} · ${t('common.chapter', { n: b })}`;
    if (route === 'kedai') return `🏪 ${t('kedai.title')}`;
  }
  return stepLabel(step);
}

export function renderKilat(root: HTMLElement, nav: KilatNav, arg?: string, sub?: string): void {
  stopSpeech();
  stopClock();
  const now = loadKilat();
  if (now && arg === 'plan') return planScreen(root, nav, now);
  if (now && now.part >= 0) {
    if (arg === 'now') return runScreen(root, nav, now);
    if (arg === 'talk') return talkScreen(root, nav, now, Number(sub));
    if (arg === 'done') return doneScreen(root, nav, now);
  }
  if (arg) return nav.go('kilat');
  setupScreen(root, nav, now);
}

// ---------------------------------------------------------------- how long, how fast, how far

function startingOptions(): KilatOptions {
  const last = lastOptions();
  const chapters = content.chapters.map((c) => c.chapter);
  // What the learner has finished, whether or not teacher mode has everything open.
  const reached = Math.max(0, ...chapters.filter((n) => isFinished(n, state, false))) || nextChapter(state);
  const upto = Math.max(last.upto ?? 0, reached);
  return { minutes: 60, pace: 'steady', focus: 'balanced', span: 'last9', ...last, upto: chapters.includes(upto) ? upto : chapters[0] };
}

function choice<K extends string | number>(name: string, label: string, items: readonly K[], on: K, text: (k: K) => string, set: (k: K) => void): HTMLElement {
  return h(
    'div',
    { class: 'setting-block kilat-choice', 'data-choice': name },
    h('span', { class: 'kilat-choice-label', id: `kilat-${name}` }, label),
    h(
      'div',
      { class: 'seg kilat-seg', role: 'radiogroup', 'aria-labelledby': `kilat-${name}` },
      items.map((k) =>
        h('button', { class: 'seg-btn' + (k === on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(k === on), 'data-value': String(k), onclick: () => set(k) }, text(k)),
      ),
    ),
  );
}

function setupScreen(root: HTMLElement, nav: KilatNav, now: KilatNow | null, options = startingOptions()): void {
  const set = (patch: Partial<KilatOptions>, focus: string): void => {
    setupScreen(root, nav, now, { ...options, ...patch });
    root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
  };
  const pick = <K extends string | number>(name: 'minutes' | 'pace' | 'focus' | 'span', items: readonly K[], text: (k: K) => string) =>
    choice(name, t(`kilat.${name}`), items, options[name] as K, text, (k) => set({ [name]: k } as Partial<KilatOptions>, `[data-choice="${name}"] .on`));
  const upto = h(
    'select',
    { class: 'input kilat-upto', id: 'kilat-upto', onchange: () => set({ upto: Number(upto.value) }, '#kilat-upto') } as Record<string, unknown>,
    content.chapters.map((c) => h('option', { value: String(c.chapter), selected: c.chapter === options.upto }, `${t('common.chapter', { n: c.chapter })} · ${support(c.title, getLang()) || c.title.ms}`)),
  ) as HTMLSelectElement;
  const make = (): void => {
    const plan = planKilat(options, kilatHistory());
    if (!plan) return toast(t('kilat.nothing'));
    saveOptions(options);
    saveKilat(freshKilat(plan));
    nav.go('kilat/plan');
  };
  mount(
    root,
    h(
      'div',
      { class: 'screen kilat kilat-setup' },
      topBar('⚡ ' + t('kilat.title'), () => nav.go('')),
      h('p', { class: 'lead' }, t('kilat.lead')),
      now && now.part >= 0 ? button(`▶ ${t('kilat.continue', { k: now.part + 1, n: now.plan.parts.length })}`, () => nav.go('kilat/now'), 'btn btn-wide kilat-continue') : null,
      h(
        'section',
        { class: 'card-box stack' },
        pick('minutes', KILAT_MINUTES, (n) => t('lesson.min', { n })),
        pick('pace', KILAT_PACES, (k) => t(`kilat.pace.${k}`)),
        h('p', { class: 'small muted kilat-about' }, t(`kilat.pace_about.${options.pace}`)),
        h('div', { class: 'setting-block kilat-choice' }, h('label', { class: 'kilat-choice-label', for: 'kilat-upto' }, t('kilat.upto')), upto),
        pick('span', KILAT_SPANS, (k) => t(`kilat.span.${k}`)),
        pick('focus', KILAT_FOCUS, (k) => t(`kilat.focus.${k}`)),
      ),
      button(`⚡ ${t('kilat.make')}`, make, 'btn btn-primary btn-wide btn-big btn-next kilat-make'),
      h('p', { class: 'small muted' }, t('kilat.fresh_note')),
    ),
  );
}

// ---------------------------------------------------------------- the class it made

const chaptersText = (plan: KilatPlan): string => {
  const a = plan.chapters[0];
  const b = plan.chapters[plan.chapters.length - 1];
  return a === b ? t('common.chapter', { n: a }) : t('kaji.range', { a, b });
};
const summary = (plan: KilatPlan): string => [t('lesson.minutes', { n: plan.options.minutes }), t(`kilat.pace.${plan.options.pace}`), chaptersText(plan)].join(' · ');

/** «Another one» and, for a part in the middle, the kinds it can be changed to. */
function swapControls(now: KilatNow, i: number, redraw: (x: KilatNow, focus: string) => void): HTMLElement | null {
  const part = now.plan.parts[i];
  if (part.kind === 'break') return null;
  const swap = (kind: PartKind, focus: string): void => {
    // While the class runs, its own entry is the newest in the history: it does not count against itself.
    const running = now.part >= 0;
    const past = running ? kilatHistory().slice(1) : kilatHistory();
    const plan = swapPart(now.plan, i, kind, past);
    if (!plan) return toast(t('kilat.no_other'));
    const next: KilatNow = { ...now, plan, marks: Object.fromEntries(Object.entries(now.marks).filter(([k]) => !k.startsWith(`${i}:`))) };
    saveKilat(next);
    if (running) saveHistory(remember(plan, past));
    redraw(next, focus);
  };
  const kinds = h(
    'select',
    { class: 'input kilat-kind', 'aria-label': t('kilat.change_kind', { k: i + 1 }), onchange: () => swap(kinds.value as PartKind, `[data-part="${i}"] .kilat-kind`) } as Record<string, unknown>,
    CORE_KINDS.map((k) => h('option', { value: k, selected: k === part.kind }, `${PART_ICON[k]} ${partName(k)}`)),
  ) as HTMLSelectElement;
  return h(
    'div',
    { class: 'row kilat-swap', 'data-part': String(i) },
    h('button', { class: 'btn btn-small kilat-again', type: 'button', 'aria-label': `${t('kilat.another')}: ${partName(part.kind)}`, onclick: () => swap(part.kind, `[data-part="${i}"] .kilat-again`) }, '🔀 ' + t('kilat.another')),
    CORE_KINDS.includes(part.kind) ? kinds : null,
  );
}

function planScreen(root: HTMLElement, nav: KilatNav, now: KilatNow, focus?: string): void {
  const { plan } = now;
  const running = now.part >= 0;
  const start = async (): Promise<void> => {
    if (running) return nav.go('kilat/now');
    const wasOff = !teacher.on;
    if (wasOff) await setTeacherMode(true);
    classAutoStart(); // with a student in use, the class goes into their record
    saveHistory(remember(plan, kilatHistory()));
    saveKilat({ ...goPart(now, 0, Date.now()), ...(wasOff ? { wasOff: true as const } : {}) });
    nav.go('kilat/now');
  };
  mount(
    root,
    h(
      'div',
      { class: 'screen kilat kilat-plan' },
      topBar('⚡ ' + t('kilat.title'), () => nav.go(running ? 'kilat/now' : 'kilat')),
      h('p', { class: 'lead kilat-summary' }, summary(plan)),
      button(`▶ ${t(running ? 'kilat.back' : 'kilat.start')}`, () => void start(), 'btn btn-primary btn-wide btn-big btn-next kilat-start'),
      h('p', { class: 'small muted' }, t('kilat.plan_note')),
      h(
        'ol',
        { class: 'kilat-parts' },
        plan.parts.map((p, i) =>
          h(
            'li',
            { class: 'card-box kilat-part', 'data-kind': p.kind },
            h('div', { class: 'kilat-part-head' }, h('b', null, `${PART_ICON[p.kind]} ${partName(p.kind)}`), h('span', { class: 'pill' }, t('lesson.min', { n: p.minutes }))),
            p.steps.length ? h('ul', { class: 'kilat-part-steps' }, p.steps.map((s) => h('li', null, kilatLabel(s)))) : null,
            swapControls(now, i, (x, f) => planScreen(root, nav, x, f)),
          ),
        ),
      ),
      running ? null : button('🎲 ' + t('kilat.make_other'), () => {
        const other = planKilat(plan.options, remember(plan, kilatHistory()));
        if (!other) return toast(t('kilat.nothing'));
        const next = freshKilat(other);
        saveKilat(next);
        planScreen(root, nav, next, '.kilat-start');
        window.scrollTo(0, 0);
      }, 'btn btn-wide kilat-other'),
      running ? null : h('p', { class: 'small muted' }, t('kilat.teacher_note')),
    ),
  );
  if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- the class

/** Marks for a step's cards, as «3 / 4» once some are marked. */
function marked(now: KilatNow, part: number, step: number, s: KilatStep): string | null {
  if (s.kind !== 'talk') return null;
  const n = Object.keys(now.marks).filter((k) => k.startsWith(`${part}:${step}:`)).length;
  return n ? `✓ ${n} / ${s.cards.length}` : s.cards.length > 1 ? t('kilat.cards_n', { n: s.cards.length }) : null;
}

function runScreen(root: HTMLElement, nav: KilatNav, now: KilatNow, focus?: string): void {
  stopClock();
  const { plan } = now;
  const part: KilatPart = plan.parts[now.part];
  const last = now.part === plan.parts.length - 1;
  const goTo = (i: number): void => {
    const next = goPart(now, i, Date.now());
    saveKilat(next);
    runScreen(root, nav, next);
    window.scrollTo(0, 0);
  };
  const open = (step: KilatStep, i: number): void => {
    stopClock();
    if (step.kind === 'talk') nav.go(`kilat/talk/${i}`);
    else if (step.kind === 'class') nav.runLessonStep(step.src, step.activity, step.limit, 'kilat/now');
    else nav.go(step.route);
  };
  const clockEl = h('p', { class: 'lesson-clock', role: 'timer', 'data-testid': 'kilat-clock' });
  const wholeEl = h('p', { class: 'lesson-total muted small kilat-whole' });
  const tick = (): void => {
    if (!clockEl.isConnected) return stopClock();
    const used = Date.now() - now.since;
    clockEl.textContent = `⏱️ ${mmss(used)} / ${part.minutes}:00`;
    clockEl.classList.toggle('over', used > part.minutes * 60_000);
    wholeEl.textContent = `${t('kilat.whole', { a: mmss(Date.now() - now.started), b: plan.options.minutes })} · ${t('kilat.still', { n: minutesAfter(plan, now.part) })}`;
  };
  mount(
    root,
    h(
      'div',
      { class: 'screen lesson lesson-run kilat kilat-run', 'data-kind': part.kind, 'data-part-index': String(now.part) },
      topBar(`⚡ ${t('kilat.title')} · ${chaptersText(plan)}`, () => nav.go('kilat')),
      h(
        'nav',
        { class: 'lesson-timeline', 'aria-label': t('lesson.parts') },
        h(
          'ol',
          null,
          plan.parts.map((p, i) =>
            h(
              'li',
              { class: i === now.part ? 'on' : now.done.includes(i) ? 'past' : '' },
              h(
                'button',
                { type: 'button', class: 'lesson-stage-btn', 'data-kind': p.kind, 'aria-current': i === now.part ? 'step' : 'false', onclick: () => goTo(i) },
                h('span', { class: 'lesson-stage-name' }, now.done.includes(i) && i !== now.part ? '✓ ' : '', partName(p.kind)),
                h('span', { class: 'lesson-stage-min' }, t('lesson.min', { n: p.minutes })),
              ),
            ),
          ),
        ),
        wholeEl,
      ),
      h(
        'section',
        { class: 'card-box lesson-stage stack', 'data-kind': part.kind },
        h('p', { class: 'card-kicker' }, t('lesson.part', { k: now.part + 1, total: plan.parts.length }), ' · ', t('lesson.min', { n: part.minutes })),
        h('h2', { class: 'lesson-stage-title' }, `${PART_ICON[part.kind]} ${partName(part.kind)}`),
        clockEl,
        h('div', { class: 'lesson-tip' }, h('span', { class: 'card-kicker' }, '🧑‍🏫 ', t('lesson.tip')), h('p', null, t(`kilat.tip.${part.kind}`))),
        part.steps.length
          ? h(
              'div',
              { class: 'lesson-steps stack' },
              part.steps.map((step, i) => {
                const n = marked(now, now.part, i, step);
                return h(
                  'button',
                  { class: 'opt lesson-step', type: 'button', 'data-step': String(i), 'data-kind': step.kind, onclick: () => open(step, i) },
                  h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(i + 1)),
                  h('span', { class: 'lesson-step-label' }, '▶ ', kilatLabel(step)),
                  step.kind === 'class' ? h('span', { class: 'lesson-step-n muted small' }, t('lesson.slides', { n: stepCount(step) })) : n ? h('span', { class: 'lesson-step-n muted small' }, n) : null,
                );
              }),
            )
          : null,
        swapControls(now, now.part, (x, f) => runScreen(root, nav, x, f)),
      ),
      h(
        'footer',
        { class: 'row lesson-nav' },
        h('button', { class: 'btn lesson-prev', type: 'button', disabled: now.part === 0, onclick: () => goTo(now.part - 1) }, `‹ ${t('lesson.prev')}`),
        last
          ? button(`✓ ${t('kilat.finish')}`, () => end(nav, now), 'btn btn-primary btn-next kilat-finish')
          : button(`${t('lesson.next')} ›`, () => goTo(now.part + 1), 'btn btn-primary btn-next lesson-next'),
      ),
      h('p', { class: 'muted small' }, t('lesson.keys')),
      h(
        'div',
        { class: 'row kilat-more' },
        button('📋 ' + t('kilat.see_plan'), () => nav.go('kilat/plan'), 'btn btn-small btn-ghost kilat-see-plan'),
        last ? null : button(t('kilat.end_early'), () => end(nav, now), 'btn btn-small btn-ghost kilat-end'),
      ),
    ),
  );
  tick();
  clock = setInterval(tick, 1000);
  if (focus) root.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
}

function end(nav: KilatNav, now: KilatNow): void {
  saveKilat({ ...now, done: now.done.includes(now.part) ? now.done : [...now.done, now.part] });
  nav.go('kilat/done');
}

// ---------------------------------------------------------------- speaking cards

const meaningBox = (open: boolean, text: string): HTMLElement | null => (open && text ? h('p', { class: 'kilat-mean' }, text) : null);

/** What a card shows, and its meanings when they are open. */
function cardBody(task: TalkId, card: TalkCard, open: boolean): HTMLElement {
  const lang = getLang();
  const say = (text: string): HTMLElement => button('▶', () => void speak(text), 'btn btn-audio btn-small');
  if (card.frame) {
    const f = content.frames.get(card.frame);
    if (f)
      return h(
        'div',
        { class: 'stack kilat-body' },
        h('p', { class: 'kilat-frame', lang: course }, f.frame),
        h('p', { class: 'kilat-example' }, h('span', { lang: course }, f.example), ' ', say(f.example)),
        meaningBox(open, frameMeaning(f, lang)),
      );
  }
  if (card.words) {
    const cards = card.words.map((id) => content.cards.get(id)).filter((c) => !!c);
    return h(
      'ul',
      { class: 'kilat-words' + (task === 'explain' ? ' kilat-one' : '') },
      cards.map((c) => h('li', null, c.image ? h('span', { 'aria-hidden': 'true' }, c.image + ' ') : null, h('b', { lang: course }, c.term), open ? h('span', { class: 'kilat-mean' }, gloss(c, lang)) : null)),
    );
  }
  if (card.story) {
    const s = storyFor(card.story);
    if (s)
      return h(
        'div',
        { class: 'stack kilat-body' },
        h('p', { class: 'kilat-frame', lang: course }, s.title.text),
        meaningBox(open, support(shownText(s.title), lang)),
        h('ol', { class: 'kilat-scenes', 'aria-label': t('kilat.scenes') }, s.parts.map((p) => h('li', null, h('span', { 'aria-hidden': 'true' }, p.emoji), open ? h('span', { class: 'small', lang: course }, p.lines[0].text) : null))),
      );
  }
  const ch = content.chapters.find((c) => c.chapter === card.chapter);
  if (ch && task === 'scene') {
    const people = [...new Set(ch.scenario.lines.map((l) => l.speaker).filter(Boolean))];
    return h(
      'div',
      { class: 'stack kilat-body' },
      h('p', { class: 'kilat-frame' }, content.sceneName(`kelas-${ch.id}`, lang)),
      h('p', null, '👥 ', people.join(' · ')),
      open ? h('ol', { class: 'kilat-lines' }, ch.scenario.lines.map((l) => h('li', null, h('b', null, l.speaker, ': '), h('span', { lang: course }, l.ms)))) : null,
    );
  }
  if (ch) return h('div', { class: 'stack kilat-body' }, h('p', { class: 'kilat-frame', lang: course }, ch.title.ms), meaningBox(open, support(ch.title, lang)));
  return h('div', { class: 'kilat-body kilat-plain', 'aria-hidden': 'true' }, TALK_ICON[task]);
}

function talkScreen(root: HTMLElement, nav: KilatNav, now: KilatNow, stepIndex: number, at = 0, open = false, hidden = true): void {
  const step = now.plan.parts[now.part].steps[stepIndex];
  if (!step || step.kind !== 'talk') return nav.go('kilat/now');
  stopSpeech();
  const { task, cards } = step;
  const card = cards[at];
  classTalkCard(task, () => talkTitle(task), card);
  const key = `${now.part}:${stepIndex}:${at}`;
  const draw = (x: KilatNow, i = at, o = open, hid = hidden): void => talkScreen(root, nav, x, stepIndex, i, o, hid);
  const next = (x: KilatNow): void => {
    if (at + 1 < cards.length) draw(x, at + 1, false, true);
    else nav.go('kilat/now');
  };
  const mark = (ok: boolean): void => {
    if (now.marks[key] === undefined) classTalkMark(card, ok);
    const x = { ...now, marks: { ...now.marks, [key]: ok } };
    saveKilat(x);
    next(x);
  };
  const plain = !card.frame && !card.words && !card.story && !card.chapter;
  // One person sees the word of «Explain the word»; the class sees it once it has been guessed.
  const secret = task === 'explain' && hidden;
  mount(
    root,
    h(
      'div',
      { class: 'screen kilat kilat-talk', 'data-task': task, 'data-card': String(at) },
      topBar(`${TALK_ICON[task]} ${talkTitle(task)}`, () => nav.go('kilat/now'), cards.length > 1 ? h('span', { class: 'pill' }, `${at + 1} / ${cards.length}`) : h('span')),
      h('p', { class: 'lead kilat-how' }, t(`kilat.how.${task}`, { lang: courseInfo().label })),
      h(
        'section',
        { class: 'card-box stack kilat-card' },
        secret ? button('👁 ' + t('kilat.show_word'), () => draw(now, at, open, false), 'btn btn-wide btn-big kilat-show') : cardBody(task, card, open),
        plain || secret
          ? null
          : button((open ? '🙈 ' : '💡 ') + t(open ? 'kilat.hide_help' : 'kilat.show_help'), () => {
              draw(now, at, !open);
              root.querySelector<HTMLElement>('.kilat-help')?.focus({ preventScroll: true });
            }, 'btn btn-small kilat-help'),
      ),
      h('p', { class: 'small muted kilat-listen' }, '🧑‍🏫 ', t('kilat.listen')),
      h(
        'div',
        { class: 'row kilat-marks', role: 'group', 'aria-label': t('kilat.mark') },
        ([true, false] as const).map((ok) =>
          h('button', { class: 'btn kilat-mark' + (now.marks[key] === ok ? ' on' : ''), type: 'button', 'aria-pressed': String(now.marks[key] === ok), 'data-ok': String(ok), onclick: () => mark(ok) }, `${ok ? '👍' : '🔁'} ${t(ok ? 'kilat.good' : 'kilat.once_more')}`),
        ),
      ),
      button(at + 1 < cards.length ? `${t('kilat.next_card')} ›` : t('lesson.back'), () => next(now), 'btn btn-primary btn-wide btn-next kilat-next-card'),
    ),
  );
}

// ---------------------------------------------------------------- the end

/** The patterns and words of a card, for the list of what to go over again. */
function cardText(card: TalkCard): string {
  if (card.frame) return content.frames.get(card.frame)?.example ?? '';
  if (card.words) return card.words.map((id) => content.cards.get(id)?.term).filter(Boolean).join(' · ');
  if (card.story) return storyFor(card.story)?.title.text ?? '';
  return content.chapters.find((c) => c.chapter === card.chapter)?.title.ms ?? '';
}

function doneScreen(root: HTMLElement, nav: KilatNav, now: KilatNow): void {
  const { plan } = now;
  const again = Object.entries(now.marks).filter(([, ok]) => !ok).flatMap(([k]) => {
    const [p, s, c] = k.split(':').map(Number);
    const step = plan.parts[p]?.steps[s];
    const card = step?.kind === 'talk' ? step.cards[c] : undefined;
    return step?.kind === 'talk' && card ? [{ task: step.task, text: cardText(card) }] : [];
  });
  const close = async (then: string): Promise<void> => {
    saveKilat(null);
    if (now.wasOff && teacher.on) await setTeacherMode(false);
    nav.go(then);
  };
  mount(
    root,
    h(
      'div',
      { class: 'screen kilat kilat-done' },
      topBar('⚡ ' + t('kilat.title'), () => nav.go('kilat/now')),
      h('h2', { class: 'center' }, '🎉 ', t('kilat.done')),
      h('p', { class: 'lead center' }, summary(plan)),
      h(
        'section',
        { class: 'card-box stack' },
        h('h3', null, t('kilat.covered')),
        h(
          'ul',
          { class: 'word-list kilat-covered' },
          plan.parts.map((p, i) => (now.done.includes(i) && p.steps.length ? h('li', null, h('span', null, h('b', null, `${PART_ICON[p.kind]} ${partName(p.kind)}`), h('br'), h('span', { class: 'small muted' }, p.steps.map((s, k) => [k ? ' · ' : '', kilatLabel(s)])))) : null)),
        ),
      ),
      again.length
        ? h('section', { class: 'card-box stack kilat-again-list' }, h('h3', null, '🔁 ', t('kilat.go_over')), h('ul', { class: 'word-list' }, again.map((x) => h('li', null, h('span', null, talkTitle(x.task), x.text ? [': ', h('b', { lang: course }, x.text)] : null)))))
        : null,
      button(t('kilat.close'), () => void close(''), 'btn btn-primary btn-wide btn-next kilat-close'),
      button('⚡ ' + t('kilat.new'), () => void close('kilat'), 'btn btn-wide kilat-new'),
    ),
  );
}
