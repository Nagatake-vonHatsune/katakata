// Ujian (#/ujian): a timed test across the concept trainers, scored by concept (src/core/ujian.ts). Exam style: no feedback
// during the test, a countdown, «Skip» for a question to leave; time up ends the test and a question left blank is not
// right. Each answer goes through concept review (recordAnswer), so a missed idea comes back on «Practise again» with
// other questions. Class runs play on a copy of the learner, so nothing reaches the learner from a class (AGENTS rule 9).
import { getLang, t } from '../core/i18n';
import { noteRun, recentRuns } from '../core/fresh';
import { dueConcepts, missedItems, recordAnswer } from '../core/review';
import { button, h, mount } from '../core/ui';
import { buildUjian, byConcept, ujianScore, ujianSources, UJIAN_SIZE_LIST, UJIAN_SIZES, type UjianLevels, type UjianQuestion, type UjianSize } from '../core/ujian';
import { drillLevel2 as bandingL2 } from './banding';
import { drillLevel2 as kalaL2 } from './kala';
import { drillLevel2 as sambungL2 } from './sambung';
import { conceptLabel } from './semak';
import { drillLevel as sifatL1, drillLevel2 as sifatL2 } from './sifat';
import { topBar } from './widgets';
import { actionLine } from './action';

/** The fresh-rounds key for the last test's items (memory only), so the next test asks others where it can. */
const RECENT_KEY = 'ujian';

export function levelsHere(): UjianLevels {
  return { sifat: sifatL1(), kala2: kalaL2(), banding2: bandingL2(), sambung2: sambungL2(), sifat2: sifatL2() };
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export function renderUjian(root: HTMLElement, go: (r: string) => void, arg?: string): void {
  const size = Number(arg) as UjianSize;
  if (UJIAN_SIZE_LIST.includes(size)) return startTest(root, go, size);
  const lv = levelsHere();
  const l2 = !!(lv.kala2 || lv.banding2 || lv.sambung2 || lv.sifat2);
  mount(
    root,
    h(
      'div',
      { class: 'screen ujian' },
      topBar('⏱️ ' + t('ujian.title'), () => go('')),
      h('p', { class: 'lead' }, t('ujian.lead')),
      h('p', { class: 'small muted ujian-scope' }, l2 ? t('ujian.scope_l2') : t('ujian.scope_l1')),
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

function promptEl(q: UjianQuestion): HTMLElement {
  if (q.kind === 'reply') return h('div', { class: 'nm-ms-prompt ujian-prompt' }, h('b', { lang: 'ms' }, q.prompt.ms ?? ''));
  if (q.prompt.figure) return h('div', { class: 'nm-ms-prompt ujian-prompt ujian-figure' }, h('b', null, q.prompt.figure));
  const lang = getLang();
  return h('div', { class: 'nm-ms-prompt ujian-prompt' }, h('b', { lang: lang === 'ja' ? 'ja' : 'en' }, (lang === 'ja' ? q.prompt.ja : q.prompt.en) ?? ''));
}

function startTest(root: HTMLElement, go: (r: string) => void, size: UjianSize): void {
  const { questions, seconds } = UJIAN_SIZES[size];
  const qs = buildUjian(ujianSources(levelsHere()), questions, Math.random, {
    due: new Set(dueConcepts().map((c) => c.concept)),
    missed: missedItems(),
    recent: new Set(recentRuns(RECENT_KEY).flat()),
  });
  noteRun(RECENT_KEY, qs.map((q) => q.item));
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
    results(root, go, size, qs, answers, Math.min(seconds, Math.round((Date.now() - started) / 1000)), timeUp);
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
            lang: 'ms',
            'data-right': String(k === q.answer),
            onclick: () => {
              if (over) return;
              answers[i] = k;
              recordAnswer(k === q.answer, { id: q.item, game: q.game, answer: o, right: q.right });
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
        actionLine(q.kind === 'reply' ? 'reply' : 'pick', t('ujian.q.' + q.kind)),
        h('div', { class: 'nm-q-stage ujian-stage' }, promptEl(q)),
        list,
        h('div', { class: 'row' }, button(t('ujian.skip') + ' ›', () => ((i += 1), next()), 'btn btn-ghost ujian-skip')),
      ),
    );
  };
  next();
}

function results(root: HTMLElement, go: (r: string) => void, size: UjianSize, qs: UjianQuestion[], answers: Array<number | null>, used: number, timeUp: boolean): void {
  const score = ujianScore(qs, answers);
  const rows = byConcept(qs, answers);
  const misses = qs.map((q, k) => ({ q, a: answers[k] })).filter((x) => x.a !== x.q.answer);
  const lang = getLang();
  const meaningOf = (q: UjianQuestion) => (q.meaning ? (lang === 'ja' ? q.meaning.ja : q.meaning.en) : '');
  mount(
    root,
    h(
      'div',
      { class: 'screen summary nm ujian ujian-results' },
      topBar('⏱️ ' + t('ujian.title'), () => go('ujian')),
      timeUp ? h('p', { class: 'feedback neutral ujian-timeup' }, t('ujian.timeup')) : null,
      h('p', { class: 'center nm-score ujian-score' }, t('nm.score', { a: score, b: qs.length })),
      h('p', { class: 'center small muted ujian-time' }, t('ujian.time_used', { used: mmss(used), all: mmss(UJIAN_SIZES[size].seconds) })),
      h(
        'section',
        { class: 'card-box stack ujian-by' },
        h('h2', null, t('ujian.by_idea')),
        h(
          'ul',
          { class: 'word-list ujian-by-list' },
          rows.map((r) => h('li', { class: 'ujian-by-row', 'data-concept': r.concept, 'data-weak': String(r.right < r.total) }, h('span', null, conceptLabel(r.concept)), h('b', null, ` ${r.right} / ${r.total}`))),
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
                  h('div', { class: 'small muted' }, q.kind === 'reply' ? q.prompt.ms ?? '' : q.prompt.figure ?? (lang === 'ja' ? q.prompt.ja : q.prompt.en) ?? ''),
                  a === null ? h('div', { class: 'small' }, t('ujian.no_answer')) : h('div', { class: 'small' }, h('s', { lang: 'ms' }, q.options[a])),
                  h('div', null, '✓ ', h('b', { lang: 'ms' }, q.right), meaningOf(q) && q.kind === 'reply' ? h('span', { class: 'small muted' }, ' = ' + meaningOf(q)) : null),
                ),
              ),
            ),
          )
        : null,
      h(
        'div',
        { class: 'stack' },
        dueConcepts().length ? button('🔁 ' + t('rekod.semak'), () => go('semak'), 'btn btn-primary btn-wide ujian-semak') : null,
        button(t('ujian.again'), () => startTest(root, go, size), 'btn btn-wide ujian-again'),
        button(t('common.home'), () => go(''), 'btn btn-ghost btn-wide'),
      ),
      h('p', { class: 'small muted' }, t('ujian.not_official')),
    ),
  );
}
