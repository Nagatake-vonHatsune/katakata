// Ulang kaji (#/kaji, #/kaji/<stretch>; src/core/kaji.ts): revision of chapters the learner has finished. The list: everything so far, then
// each stage's blocks of three chapters and the stage as a whole, with what is still to finish for those not open yet. A stretch: its level,
// mixed practice, the test that passes the level, how the words and ideas are going (the weak ones first, each with its way to practise),
// and its chapters.
import { content, gloss, support } from '../core/content';
import { course } from '../core/course';
import { noteRun, recentRuns } from '../core/fresh';
import { getLang, t } from '../core/i18n';
import {
  buildKaji, buildKajiTest, finishedChapters, ideasOf, KAJI_LEVELS, kajiRecord, levelOpen, levelsPassed, neededFor, recordKaji, sourceLabel, sourceRoute, stageStretches, stretchOf,
  TEST_SIZE, unfinished, wordStats, type Idea, type KajiLevel, type Stretch,
} from '../core/kaji';
import { nextChapter } from '../core/progress';
import { dueConcepts, inCourse, type IdeaLevel } from '../core/review';
import type { Session } from '../core/session';
import { update } from '../core/state';
import { button, h, mount, progressBar } from '../core/ui';
import { conceptLabel, conceptRoute } from './semak';
import { sessionMeta } from './session';
import { checkpointBar, flamesText } from './stretch';
import { runTest } from './ujian';
import { topBar } from './widgets';

export interface KajiNav {
  go(route: string): void;
  run(session: Session): void;
}

/** «Chapters 1 to 3», «Chapter 1», or, when some between are missing, «5 chapters». */
export function stretchName(x: Stretch): string {
  const a = x.chapters[0];
  const b = x.chapters[x.chapters.length - 1];
  if (a === b) return t('common.chapter', { n: a });
  return b - a + 1 === x.chapters.length ? t('kaji.range', { a, b }) : t('kaji.n_chapters', { n: x.chapters.length });
}

/** The levels passed, as medals: 🏅🏅·. */
function medals(x: Stretch): HTMLElement {
  const n = levelsPassed(x);
  return h('span', { class: 'kaji-medals', role: 'img', 'aria-label': t('kaji.passed_n', { n }) }, '🏅'.repeat(n) + '·'.repeat(3 - n));
}

export function renderKaji(root: HTMLElement, nav: KajiNav, id?: string): void {
  const x = stretchOf(id);
  if (x) return renderStretch(root, nav, x);
  mount(
    root,
    h(
      'div',
      { class: 'screen kaji' },
      topBar('🏅 ' + t('mode.kaji'), () => nav.go('')),
      h('p', { class: 'lead' }, t('kaji.lead')),
      finishedChapters().length ? list(nav) : notYet(nav),
    ),
  );
}

function notYet(nav: KajiNav): HTMLElement {
  const n = nextChapter();
  return h('section', { class: 'card-box stack kaji-none' }, h('p', null, t('kaji.none')), checkpointBar(n), button(t('kaji.none_go', { n }), () => nav.go(`sedia/${n}`), 'btn btn-primary btn-wide'));
}

function list(nav: KajiNav): HTMLElement {
  const all = stretchOf('all')!;
  const waiting = dueConcepts().filter(inCourse).length;
  // Stages up to the first one not begun: the ones after it would be a long list of closed doors.
  const groups = stageStretches();
  const begun = groups.filter((g) => g.list.some((x) => unfinished(x).length < x.chapters.length)).length;
  return h(
    'div',
    { class: 'stack' },
    h(
      'button',
      { class: 'today kaji-all', type: 'button', onclick: () => nav.go('kaji/all') },
      h('span', { class: 'today-title' }, t('kaji.all')),
      h('span', { class: 'today-meta' }, stretchName(all)),
      h('span', { class: 'today-cta' }, t('home.start') + ' ›'),
    ),
    waiting ? button('🔁 ' + t('home.semak', { n: waiting }), () => nav.go('semak'), 'btn btn-wide kaji-semak') : null,
    groups.slice(0, Math.max(1, begun)).map((g) =>
      h(
        'section',
        { class: 'stack kaji-stage', 'data-stage': `${g.from}-${g.to}` },
        h('h2', { class: 'h3' }, t('kaji.range', { a: g.from, b: g.to })),
        h('div', { class: 'list' }, g.list.map((x) => row(x, nav))),
      ),
    ),
  );
}

function row(x: Stretch, nav: KajiNav): HTMLElement {
  const left = unfinished(x);
  const open = !left.length;
  return h(
    'button',
    { class: 'list-item kaji-item' + (open ? '' : ' kaji-closed'), type: 'button', 'data-stretch': x.id, 'data-open': open ? 'yes' : 'no', onclick: () => nav.go(open ? `kaji/${x.id}` : `sedia/${left[0]}`) },
    h('span', { class: 'li-title kaji-title' }, x.kind === 'stage' ? t('kaji.stage') : stretchName(x), open ? medals(x) : null),
    h('span', { class: 'muted small' }, open ? (x.kind === 'stage' ? stretchName(x) : titles(x)) : t('kaji.left', { list: left.join(', ') })),
  );
}

/** The chapters' titles, for a short stretch. */
const titles = (x: Stretch): string => x.chapters.map((n) => content.chapters.find((c) => c.chapter === n)).map((c) => (c ? support(c.title, getLang()) || c.title.ms : '')).join(' · ');

// ---------------------------------------------------------------- one stretch

const recentKey = (x: Stretch): string => `kaji:${course}:${x.id}`;

function renderStretch(root: HTMLElement, nav: KajiNav, x: Stretch, at?: KajiLevel): void {
  const top = levelOpen(x);
  const level = at ?? (x.kind === 'all' ? 1 : top);
  const rec = kajiRecord(x);
  const session = buildKaji(x, level);
  const size = TEST_SIZE[x.kind];
  mount(
    root,
    h(
      'div',
      { class: 'screen kaji', 'data-stretch': x.id, 'data-level': String(level) },
      topBar('🏅 ' + stretchName(x), () => nav.go('kaji')),
      x.kind === 'all' ? null : h('p', { class: 'center' }, medals(x)),
      h(
        'section',
        { class: 'card-box stack' },
        h(
          'div',
          { class: 'row kaji-levels', role: 'group', 'aria-label': t('kaji.levels') },
          KAJI_LEVELS.map((l) =>
            h('button', { class: 'btn btn-small kaji-level' + (l === level ? ' btn-primary' : ' btn-ghost'), type: 'button', 'data-level': String(l), 'aria-pressed': String(l === level), disabled: l > top, onclick: () => renderStretch(root, nav, x, l) }, (l > top ? '🔒 ' : '') + t('kaji.level', { n: l })),
          ),
        ),
        h('p', { class: 'kaji-about' }, t(`kaji.level${level}`)),
        session.steps.length ? button(`${t('kaji.practise')} · ${sessionMeta(session.steps)}`, () => nav.run(session), 'btn btn-primary btn-wide kaji-start') : null,
        button(`⏱️ ${t('kaji.test')} · ${t('kaji.test_meta', { n: size })}`, () => startTest(root, nav, x, level), 'btn btn-wide kaji-test'),
        h('p', { class: 'small muted' }, x.kind === 'all' ? t('kaji.all_note') : t('kaji.pass', { a: neededFor(size), b: size }), rec?.best[level] !== undefined ? ' ' + t('kaji.best', { n: rec.best[level]! }) : ''),
        top < 3 ? h('p', { class: 'small muted' }, t('kaji.locked', { n: top })) : null,
      ),
      wordsBox(x),
      ideasBox(x, nav),
      h(
        'section',
        { class: 'card-box stack' },
        h('h2', { class: 'h3' }, t('kaji.chapters')),
        h(
          'ul',
          { class: 'word-list kaji-chapters' },
          x.chapters.map((n) => {
            const c = content.chapters.find((y) => y.chapter === n)!;
            return h('li', null, h('a', { href: `#/${course === 'ms' ? '' : course + '/'}sedia/${n}` }, t('common.chapter', { n }), ' ', h('span', { lang: course }, c.title.ms)), ' ', flamesText(n));
          }),
        ),
      ),
    ),
  );
}

function wordsBox(x: Stretch): HTMLElement | null {
  const w = wordStats(x);
  if (!w.total) return null;
  const line = t('kaji.words_line', { a: w.strong, b: w.total });
  return h(
    'section',
    { class: 'card-box stack kaji-words' },
    h('h2', { class: 'h3' }, t('kaji.words')),
    h('p', null, line),
    progressBar(w.strong, w.total, line),
    h('p', { class: 'small muted' }, t('kaji.words_note')),
    w.hard.length
      ? [h('h3', { class: 'small' }, t('sum.hardest')), h('ul', { class: 'word-list' }, w.hard.map((c) => h('li', null, h('b', { lang: course }, c.term), ' = ', gloss(c, getLang()))))]
      : null,
  );
}

const IDEA_ICON: Record<IdeaLevel, string> = { weak: '🔁', learning: '🌱', new: '○', solid: '✅' };
/** Ideas shown before «Show the others». */
const SHOWN = 5;

function ideasBox(x: Stretch, nav: KajiNav): HTMLElement | null {
  const ideas = ideasOf(x);
  if (!ideas.length) return null;
  const strong = ideas.filter((i) => i.level === 'solid').length;
  const line = t('kaji.ideas_line', { a: strong, b: ideas.length });
  const item = (i: Idea): HTMLElement => {
    const at = conceptRoute(i.concept);
    return h(
      'li',
      { class: 'semak-item kaji-idea', 'data-concept': i.concept, 'data-level': i.level },
      h('div', { class: 'stack' }, h('span', null, conceptLabel(i.concept)), h('span', { class: 'small muted' }, `${IDEA_ICON[i.level]} ${t('kaji.idea.' + i.level)} · ${t('common.chapter', { n: i.chapter })}`)),
      at ? h('button', { class: 'btn btn-small semak-go', type: 'button', 'aria-label': `${t('semak.practise')}: ${conceptLabel(i.concept)}`, onclick: () => nav.go(at) }, t('semak.practise') + ' ›') : null,
    );
  };
  const rest = ideas.slice(SHOWN);
  return h(
    'section',
    { class: 'card-box stack kaji-ideas' },
    h('h2', { class: 'h3' }, t('kaji.ideas')),
    h('p', null, line),
    progressBar(strong, ideas.length, line),
    h('ul', { class: 'word-list semak-list' }, ideas.slice(0, SHOWN).map(item)),
    rest.length ? h('details', { class: 'kaji-rest' }, h('summary', null, t('kaji.ideas_rest', { n: rest.length })), h('ul', { class: 'word-list semak-list' }, rest.map(item))) : null,
  );
}

// ---------------------------------------------------------------- the test

function startTest(root: HTMLElement, nav: KajiNav, x: Stretch, level: KajiLevel): void {
  const key = recentKey(x);
  const { questions, seconds } = buildKajiTest(x, level, undefined, Math.random, new Set(recentRuns(key).flat()));
  noteRun(key, questions.map((q) => q.item));
  runTest(root, nav.go, {
    title: `${stretchName(x)} · ${t('kaji.level', { n: level })}`,
    seconds,
    questions,
    back: `kaji/${x.id}`,
    label: (c) => sourceLabel(c) ?? conceptLabel(c),
    practise: (c) => sourceRoute(c) ?? conceptRoute(c),
    finished: (right, total) => verdict(root, nav, x, level, right, total),
    again: () => startTest(root, nav, x, level),
  });
}

function verdict(root: HTMLElement, nav: KajiNav, x: Stretch, level: KajiLevel, right: number, total: number): HTMLElement {
  let r = { pct: 0, passed: false, opened: null as KajiLevel | null };
  update((s) => (r = recordKaji(s, x, level, right, total)));
  const up = level < 3 && r.passed ? ((level + 1) as KajiLevel) : null;
  return h(
    'section',
    { class: 'card-box stack center kaji-verdict', role: 'status', 'data-passed': r.passed ? 'yes' : 'no' },
    h('p', { class: 'kaji-verdict-line' }, h('b', null, r.passed ? '🏅 ' + t('kaji.passed', { n: level }) : t('kaji.not_yet', { n: neededFor(total) }))),
    h('p', { class: 'small' }, r.passed ? (up ? t('kaji.next_level', { n: up }) : t('kaji.top')) : t('kaji.not_yet_tip')),
    up ? button(`${t('kaji.play_up')} ›`, () => renderStretch(root, nav, x, up), 'btn btn-primary btn-wide kaji-up') : null,
  );
}
