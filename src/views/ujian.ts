// Ujian (#/ujian): a timed test across the concept trainers, scored by concept (src/core/ujian.ts). Exam style: no feedback
// during the test, a countdown, «Skip» for a question to leave; time up ends the test and a question left blank is not
// right. Each answer goes through concept review (recordAnswer), so a missed idea comes back on «Practise again» with
// other questions. Class runs play on a copy of the learner, so nothing reaches the learner from a class (AGENTS rule 9).
import { getLang, t } from '../core/i18n';
import { noteRun, recentRuns } from '../core/fresh';
import { course } from '../core/course';
import { drillPacks } from '../core/latihan';
import { dueConcepts, inCourse, missedItems, recordAnswer } from '../core/review';
import { srsKey } from '../core/content';
import { Rating, review } from '../core/srs';
import { saveNow, update } from '../core/state';
import { classAnswer, classResult } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { buildUjian, byConcept, courseSources, ujianScore, ujianSources, UJIAN_SIZE_LIST, UJIAN_SIZES, type UjianLevels, type UjianQuestion, type UjianSize } from '../core/ujian';
import { drillLevel2 as bandingL2 } from './banding';
import { drillLevel2 as kalaL2 } from './kala';
import { drillLevel2 as sambungL2 } from './sambung';
import { conceptLabel } from './semak';
import { drillLevel as sifatL1, drillLevel2 as sifatL2 } from './sifat';
import { silapChapter } from './silap';
import type { Finished } from '../core/next';
import { againClass, homeButton, nextCard, passOn } from './next';
import { topBar } from './widgets';
import { actionLine, type ActionKind } from './action';

/** The fresh-rounds key for the last test's items (memory only), so the next test asks others where it can. */
const recentKey = () => (course === 'ms' ? 'ujian' : 'ujian:' + course);
/** Where the questions come from: the Malay trainers at the learner's levels, and the course's drills up to the learner's chapter (in Malay, those of chapter 19 on). */
const sourcesHere = () => [...(course === 'ms' ? ujianSources(levelsHere()) : []), ...courseSources(course, silapChapter())];
const scopeLine = () => {
  const lv = levelsHere();
  if (course !== 'ms') return t('ujian.scope_drills', { n: Math.max(...drillPacks().map((p) => p.chapter).filter((n) => n <= silapChapter()), 1) });
  return t(lv.kala2 || lv.banding2 || lv.sambung2 || lv.sifat2 ? 'ujian.scope_l2' : 'ujian.scope_l1');
};

export function levelsHere(): UjianLevels {
  return { sifat: sifatL1(), kala2: kalaL2(), banding2: bandingL2(), sambung2: sambungL2(), sifat2: sifatL2() };
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function renderUjian(root: HTMLElement, go: (r: string) => void, arg?: string): void {
  const size = Number(arg) as UjianSize;
  if (UJIAN_SIZE_LIST.includes(size)) return startTest(root, go, size);
  mount(
    root,
    h(
      'div',
      { class: 'screen ujian' },
      topBar('⏱️ ' + t('ujian.title'), () => go('')),
      h('p', { class: 'lead' }, t('ujian.lead')),
      h('p', { class: 'small muted ujian-scope' }, scopeLine()),
      h(
        'div',
        { class: 'stack' },
        UJIAN_SIZE_LIST.map((n) =>
          button(t('ujian.size', { n: UJIAN_SIZES[n].questions, min: UJIAN_SIZES[n].seconds / 60 }), () => go(`ujian/${n}`), 'btn btn-primary btn-wide ujian-size'),
        ),
      ),
      h('p', { class: 'small muted' }, t('ujian.not_official')),
    ),
  );
}

/** A text in the interface language, where the question has it. */
const tell = (m: { en?: string; ja?: string; my?: string }): string => (getLang() === 'ja' ? m.ja : (getLang() === 'ms' && m.my) || m.en) ?? '';

/** What a question asked, in a line, for the review at the end. */
const asked = (q: UjianQuestion): string => (q.kind === 'reply' || q.kind === 'gloss' ? q.prompt.ms ?? '' : q.kind === 'baca' ? q.prompt.ask ?? '' : q.prompt.figure ?? tell(q.prompt));

function promptEl(q: UjianQuestion): HTMLElement {
  if (q.kind === 'gloss') return h('div', { class: 'nm-ms-prompt ujian-prompt' }, h('b', { lang: course }, q.prompt.ms ?? ''));
  if (q.kind === 'word') return h('div', { class: 'nm-ms-prompt ujian-prompt' }, h('b', null, tell(q.prompt)));
  if (q.kind === 'baca')
    return h(
      'div',
      { class: 'stack ujian-prompt' },
      h('div', { class: 'card-box ujian-text', lang: course }, (q.prompt.text ?? []).map((l) => h('p', null, l.who ? h('b', null, l.who + ': ') : null, l.ms))),
      h('p', { class: 'nm-ms-prompt' }, h('b', { lang: q.prompt.en !== undefined ? course : undefined }, q.prompt.ask ?? '')),
      tell(q.prompt) ? h('p', { class: 'small muted' }, tell(q.prompt)) : null,
    );
  if (q.game === 'latihan' || q.game === 'silap')
    return h(
      'div',
      { class: 'stack ujian-prompt' },
      q.prompt.ctx ? h('p', { class: 'silap-ctx' }, '📍 ', tell(q.prompt.ctx)) : null,
      q.prompt.ask ? h('div', { class: 'nm-ms-prompt silap-ask' }, h('span', null, '💬 '), h('b', { lang: course }, q.prompt.ask)) : null,
      h('p', { class: 'silap-meaning' }, h('b', null, tell(q.prompt))),
      q.prompt.gap ? h('p', { class: 'nm-ms-prompt silap-gap', lang: course }, q.prompt.gap[0], h('span', { class: 'silap-blank' }, '＿＿＿'), q.prompt.gap[1]) : null,
    );
  if (q.kind === 'reply') return h('div', { class: 'nm-ms-prompt ujian-prompt' }, h('b', { lang: course }, q.prompt.ms ?? ''));
  if (q.prompt.figure) return h('div', { class: 'nm-ms-prompt ujian-prompt ujian-figure' }, h('b', null, q.prompt.figure));
  const lang = getLang();
  return h('div', { class: 'nm-ms-prompt ujian-prompt' }, h('b', { lang: lang === 'ja' ? 'ja' : 'en' }, (lang === 'ja' ? q.prompt.ja : q.prompt.en) ?? ''));
}

/** One test, as the runner needs it. */
export interface TestRun {
  title: string;
  seconds: number;
  questions: UjianQuestion[];
  /** Where the back arrow of the results leads. */
  back: string;
  /** The name of a part of the test, and where to practise it (null: nowhere). */
  label?: (concept: string) => string;
  practise?: (concept: string) => string | null;
  /** Called once, when the test ends; what it returns stands under the score. */
  finished?: (right: number, total: number) => HTMLElement | null;
  /** What this test was, for «What's next» (a test on its own belongs to no chapter). */
  at?: Finished;
  again: () => void;
}

function startTest(root: HTMLElement, go: (r: string) => void, size: UjianSize): void {
  const { questions, seconds } = UJIAN_SIZES[size];
  const qs = buildUjian(sourcesHere(), questions, Math.random, {
    due: new Set(dueConcepts().map((c) => c.concept)),
    missed: missedItems(),
    recent: new Set(recentRuns(recentKey()).flat()),
  });
  noteRun(recentKey(), qs.map((q) => q.item));
  runTest(root, go, { title: t('ujian.title'), seconds, questions: qs, back: 'ujian', again: () => startTest(root, go, size) });
}

/** An answer, as it counts for the learner: an idea goes to concept review, a word missed comes back for review soon, a text's question nowhere. */
function noteAnswer(q: UjianQuestion, k: number): void {
  const ok = k === q.answer;
  if (q.kind === 'baca') return classAnswer({ id: q.item, ok, text: q.prompt.ask ?? '', answer: q.options[k], right: q.right });
  recordAnswer(ok, { id: q.item, game: q.game, answer: q.whole?.[k] ?? q.options[k], right: q.right });
  if (!ok && (q.kind === 'gloss' || q.kind === 'word'))
    update((s) => {
      const key = srsKey(q.item);
      if (s.srs[key]) s.srs[key] = review(s.srs[key], Rating.Again);
    });
}

const ACTION: Record<UjianQuestion['kind'], ActionKind> = { reply: 'reply', gap: 'gap', meaning: 'pick', gloss: 'pick', word: 'pick', baca: 'pick' };
/** The language of a question's options: the interface's for meanings, the course's otherwise. */
const optionLang = (q: UjianQuestion): string => (q.own ? getLang() : course);

/** Runs a test: one question at a time, no feedback, a countdown, then the results by idea. */
export function runTest(root: HTMLElement, go: (r: string) => void, run: TestRun): void {
  const { questions: qs, seconds } = run;
  const answers: Array<number | null> = qs.map(() => null);
  const started = Date.now();
  let i = 0;
  let over = false;
  const left = () => seconds - Math.floor((Date.now() - started) / 1000);
  const clock = h('span', { class: 'pill ujian-clock', role: 'timer', 'aria-label': t('ujian.time_left') }, mmss(seconds));
  const timer = setInterval(() => {
    // The screen was left (another route): stop quietly.
    if (!clock.isConnected) return void clearInterval(timer);
    clock.textContent = mmss(left());
    if (left() <= 0) finish(true);
  }, 500);
  const finish = (timeUp: boolean) => {
    if (over) return;
    over = true;
    clearInterval(timer);
    results(root, go, run, answers, Math.min(seconds, Math.round((Date.now() - started) / 1000)), timeUp);
  };
  const next = () => {
    if (over) return;
    if (i >= qs.length) return finish(false);
    const q = qs[i];
    const list = h('div', { class: 'options nm-options ujian-options' });
    q.options.forEach((o, k) => {
      list.append(
        h(
          'button',
          {
            class: 'opt nm-opt ujian-opt',
            type: 'button',
            lang: optionLang(q),
            'data-right': String(k === q.answer),
            onclick: () => {
              if (over) return;
              answers[i] = k;
              noteAnswer(q, k);
              i += 1;
              next();
            },
          },
          o,
        ),
      );
    });
    mount(
      root,
      h(
        'div',
        { class: 'screen nm ujian ujian-run', 'data-kind': q.kind, 'data-concept': q.concept },
        topBar(`⏱️ ${i + 1} / ${qs.length}`, () => (finish(false), undefined), clock),
        actionLine(ACTION[q.kind], t('ujian.q.' + q.kind)),
        h('div', { class: 'nm-q-stage ujian-stage' }, promptEl(q)),
        list,
        h('div', { class: 'row' }, button(t('ujian.skip') + ' ›', () => ((i += 1), next()), 'btn btn-ghost ujian-skip')),
      ),
    );
  };
  next();
}

function results(root: HTMLElement, go: (r: string) => void, run: TestRun, answers: Array<number | null>, used: number, timeUp: boolean): void {
  const qs = run.questions;
  const label = run.label ?? conceptLabel;
  const score = ujianScore(qs, answers);
  const verdict = run.finished?.(score, qs.length) ?? null;
  classResult({ right: score, total: qs.length });
  void saveNow();
  const rows = byConcept(qs, answers);
  const misses = qs.map((q, k) => ({ q, a: answers[k] })).filter((x) => x.a !== x.q.answer);
  const lang = getLang();
  /** In a revision test, a part that went wrong has its way to practise beside it. */
  const practiseButton = (r: { concept: string; right: number; total: number }, name: string): HTMLElement | null => {
    const at = r.right < r.total ? run.practise?.(r.concept) : null;
    if (!at) return null;
    const b = button(t('semak.practise') + ' ›', () => go(at), 'btn btn-small ujian-practise');
    b.setAttribute('aria-label', `${t('semak.practise')}: ${name}`);
    return b;
  };
  const meaningOf = (q: UjianQuestion) => (q.meaning ? (lang === 'ja' ? q.meaning.ja : q.meaning.en) : '');
  // One way on: the level a passed revision opened, else the ideas that wait for another try, else the next exercise.
  const up = !!verdict?.querySelector('.kaji-up');
  const due = dueConcepts().some(inCourse);
  const good = passOn(score, qs.length);
  const onward = up || due ? null : nextCard(go, run.at ?? { kind: 'ujian' }, { quiet: !good });
  mount(
    root,
    h(
      'div',
      { class: 'screen summary nm ujian ujian-results' },
      topBar('⏱️ ' + run.title, () => go(run.back)),
      timeUp ? h('p', { class: 'feedback neutral ujian-timeup' }, t('ujian.timeup')) : null,
      h('p', { class: 'center nm-score ujian-score' }, t('nm.score', { a: score, b: qs.length })),
      h('p', { class: 'center small muted ujian-time' }, t('ujian.time_used', { used: mmss(used), all: mmss(run.seconds) })),
      verdict,
      h(
        'section',
        { class: 'card-box stack ujian-by' },
        h('h2', null, t('ujian.by_idea')),
        h(
          'ul',
          { class: 'word-list ujian-by-list' },
          rows.map((r) => h('li', { class: 'ujian-by-row', 'data-concept': r.concept, 'data-weak': String(r.right < r.total) }, h('span', null, label(r.concept)), h('b', null, ` ${r.right} / ${r.total}`), practiseButton(r, label(r.concept)))),
        ),
      ),
      misses.length
        ? h(
            'section',
            { class: 'card-box stack ujian-review' },
            h('h2', null, t('ujian.review')),
            h('p', { class: 'small muted' }, t('ujian.review_body')),
            h(
              'ul',
              { class: 'word-list ujian-miss-list' },
              misses.map(({ q, a }) =>
                h(
                  'li',
                  { class: 'ujian-miss', 'data-concept': q.concept },
                  h('div', { class: 'small muted' }, asked(q)),
                  a === null ? h('div', { class: 'small' }, t('ujian.no_answer')) : h('div', { class: 'small' }, h('s', { lang: optionLang(q) }, q.whole?.[a] ?? q.options[a])),
                  h('div', null, '✓ ', h('b', { lang: optionLang(q) }, q.right), meaningOf(q) && q.kind === 'reply' ? h('span', { class: 'small muted' }, ' = ' + meaningOf(q)) : null),
                ),
              ),
            ),
          )
        : null,
      onward,
      h(
        'div',
        { class: 'stack' },
        due ? button('🔁 ' + t('rekod.semak'), () => go('semak'), `btn ${up ? '' : 'btn-primary '}btn-wide ujian-semak`) : null,
        button(t('ujian.again'), run.again, againClass(!up && !due && (!onward || !good), 'ujian-again')),
        homeButton(go),
      ),
      h('p', { class: 'small muted' }, t('ujian.not_official')),
    ),
  );
}
