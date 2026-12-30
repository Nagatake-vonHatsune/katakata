// Session runner: one step at a time, progress bar, safe mistakes, summary at the end.
import { content, gloss, srsKey } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { addStudySeconds, awardStamps, dialogueNeeded, isReady, nextChapter, recordDialogue, unseenStretchOpen } from '../core/progress';
import { estimateMinutes, gameOf, requeue, type Session, type Step } from '../core/session';
import { foldRecords, Scorer } from '../core/score';
import { coverItem } from '../core/classlog';
import { newSrs, Rating, review, weakness } from '../core/srs';
import type { Finished } from '../core/next';
import { saveNow, state, update } from '../core/state';
import { stopSpeech } from '../core/tts';
import type { ItemContext } from '../core/types';
import { button, confirmDialog, h, mount, progressBar, toast } from '../core/ui';
import { cariBenda } from '../games/cari-benda';
import type { Game, GameContext, StepResult } from '../games/game';
import { kadKata } from '../games/kad-kata';
import { susunAyat } from '../games/susun-ayat';
import { reply } from '../games/reply';
import { askTeacher, howTo, reportContent } from './widgets';
import { setFlagItem } from './flag';
import { classSession } from './classlog';
import { another } from './firstvisit';
import { nextCard } from './next';
import { stampEl } from './stamps';
import { langButton } from './langswitch';
import { pointsBadge, scorePill, scoreStats } from './points';

const games: Record<'kad' | 'cari' | 'susun' | 'reply', Game> = {
  kad: kadKata as Game,
  cari: cariBenda as Game,
  susun: susunAyat as Game,
  reply: reply as Game,
};

export function sessionMeta(steps: Step[]): string {
  return t('home.today_meta', { min: estimateMinutes(steps), n: steps.length });
}

function applyResult(step: Step, res: StepResult, learned: Set<string>, missed: Set<string>, reviewed: Set<string>): boolean {
  if (step.kind === 'intro') coverItem(step.cardId);
  else if (step.kind === 'susun') coverItem(step.frameId);
  let wrong = false;
  update((s) => {
    if (step.kind === 'intro') {
      const key = srsKey(step.cardId);
      if (!s.srs[key]) s.srs[key] = newSrs();
      learned.add(key);
      return;
    }
    if (step.kind === 'reply') {
      const l = (s.lines[step.lineId] ??= { tries: 0, correct: 0 });
      l.tries++;
      if (res.outcome === 'correct') l.correct++;
      l.last = new Date().toISOString();
      wrong = res.outcome !== 'correct';
      return;
    }
    if (step.kind === 'susun') {
      const f = (s.frames[step.frameId] ??= { tries: 0, correct: 0 });
      f.tries++;
      if (res.outcome === 'correct') f.correct++;
      f.last = new Date().toISOString();
      wrong = res.outcome !== 'correct';
      return;
    }
    const key = srsKey(step.cardId);
    const grade = res.outcome === 'rated' ? res.grade! : res.outcome === 'correct' ? Rating.Good : Rating.Again;
    wrong = grade === Rating.Again;
    if (wrong) missed.add(key);
    if (!step.retry) {
      if (!learned.has(key)) reviewed.add(key);
      // Revision asks words before they are due: right leaves the date alone (else practising often would push it far away), wrong counts.
      if ('keep' in step && step.keep && !wrong) return;
      s.srs[key] = review(s.srs[key], grade);
    }
  });
  return wrong;
}

export async function runSession(root: HTMLElement, session: Session, onExit: (to?: string) => void): Promise<void> {
  setFlagItem(null);
  classSession(session);
  let steps = session.steps.slice();
  if (!steps.length) {
    mount(root, h('div', { class: 'screen center' }, h('p', { class: 'lead' }, t('sess.empty')), button(t('sum.home'), () => onExit(), 'btn btn-primary btn-wide sum-home')));
    return;
  }
  const learned = new Set<string>();
  const missed = new Set<string>();
  const reviewed = new Set<string>();
  const started = Date.now();
  const scorer = new Scorer();
  const showPoints = state.settings.showPoints;
  const pill = scorePill();
  let lastTick = Date.now();
  let quit = false;
  // A full dialogue play-through: the first try of each reply step counts («わからない» is wrong); retries do not.
  const replyTotal = session.dialogue ? session.steps.filter((x) => x.kind === 'reply').length : 0;
  const tally = { right: 0, answered: 0 };
  const scoreText = () => t('dialogue.score', { a: tally.right, b: replyTotal, n: dialogueNeeded(replyTotal) });
  const scoreAria = () => t('dialogue.score_aria', { a: tally.right, b: replyTotal, n: dialogueNeeded(replyTotal) });
  const tick = () => {
    const now = Date.now();
    addStudySeconds(Math.min(120, Math.round((now - lastTick) / 1000)));
    lastTick = now;
  };

  for (let i = 0; i < steps.length && !quit; i++) {
    const step = steps[i];
    const gameId = gameOf(step);
    // The first practice explains itself step by step and «Just for fun» needs no rules, so the games' own cards wait for the next session.
    const tip = session.kind === 'first' ? firstTip(steps, i) : null;
    if (session.kind !== 'first' && session.kind !== 'cuba') await howTo(gameId);
    const body = h('div', { class: 'step-body' });
    const header = h(
      'header',
      { class: 'session-bar' },
      h('h1', { class: 'visually-hidden' }, t(`game.${gameId}.name`)),
      h(
        'button',
        {
          class: 'icon-btn',
          type: 'button',
          'aria-label': t('sess.quit'),
          onclick: async () => {
            if (await confirmDialog(t('sess.quit_confirm'), t('sess.quit'), t('common.cancel'))) {
              quit = true;
              stopSpeech();
              tick();
              setFlagItem(null);
              onExit();
            }
          },
        },
        '×',
      ),
      progressBar(i, steps.length, t('sess.progress', { i: i + 1, n: steps.length })),
      h('span', { class: 'count' }, t('sess.progress', { i: i + 1, n: steps.length })),
      showPoints ? pill.el : null,
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('common.help'), onclick: () => void howTo(gameId, true) }, '?'),
      langButton(t('lang.next_question')),
    );
    mount(root, h('div', { class: 'screen session' }, header, tip, body));
    const shownAt = performance.now();
    const firstTry = !!session.dialogue && step.kind === 'reply' && !step.retry;
    const scoreEl = session.dialogue ? h('p', { class: 'small dialogue-score', 'aria-label': scoreAria() }, scoreText()) : undefined;
    const ctx: GameContext = {
      dialogueScore: scoreEl,
      answered: (correct, opts = {}) => {
        if (firstTry && scoreEl) {
          tally.answered++;
          if (correct) tally.right++;
          scoreEl.textContent = scoreText();
          scoreEl.setAttribute('aria-label', scoreAria());
        }
        const hit = scorer.hit(gameId, correct, (opts.at ?? performance.now()) - shownAt, opts.base);
        if (!showPoints) return null;
        pill.update(scorer);
        return pointsBadge(hit);
      },
      body,
      dontKnow: (onClick) => button(t('sess.dont_know'), onClick, 'btn btn-ghost btn-dontknow'),
      footer: (context: ItemContext, onNext: () => void, nextLabel?: string) => {
        setFlagItem(context);
        return h(
          'div',
          { class: 'footer' },
          h(
            'div',
            { class: 'footer-aux' },
            button(t('sess.ask'), () => void askTeacher(context), 'btn btn-small btn-ghost'),
            button(t('sess.report'), () => void reportContent(context), 'btn btn-small btn-ghost'),
          ),
          nextLabel === '' ? null : button(nextLabel ?? t('sess.next'), onNext, 'btn btn-primary btn-wide btn-next'),
        );
      },
    };
    const res = await games[gameId].run(step, ctx);
    if (quit) return;
    stopSpeech();
    tick();
    const wrong = applyResult(step, res, learned, missed, reviewed);
    if (wrong) {
      // Missed recall comes back as an easier recognition question.
      const again: Step = step.kind === 'recall' ? { kind: 'mc', cardId: step.cardId, dir: 'ms2x' } : step;
      steps = requeue(steps, i, again);
    }
  }
  if (quit) return;
  let dialogue: { right: number; total: number; needed: number; best: number } | null = null;
  if (session.dialogue && replyTotal) {
    let best = 0;
    update((s) => (best = recordDialogue(s, session.dialogue!, tally.right, replyTotal).best));
    dialogue = { right: tally.right, total: replyTotal, needed: dialogueNeeded(replyTotal), best };
  }
  const stamps = awardStamps(true);
  // One-time "⚡ is open" notice for a chapter whose last 🔥 is now lit (design note section 2; seen-state in howToSeen).
  const opened = unseenStretchOpen();
  if (opened.length) update((s) => opened.forEach((n) => (s.howToSeen[`stretch-${n}`] = true)));
  let beat = { score: false, combo: false, fastest: false };
  update((s) => (beat = foldRecords(s.scores, scorer, 'session')));
  void saveNow();
  const points = showPoints && scorer.right > 0 ? scoreStats(scorer, beat) : null;
  setFlagItem(null);
  showSummary(root, session, { learned, missed, reviewed, seconds: Math.round((Date.now() - started) / 1000), stamps, points, opened, dialogue }, onExit);
  if (opened.length) toast(t('stretch.open', { n: opened[0] }));
}

/** The guided first practice: a tip the first time each kind of step comes up. */
function firstTip(steps: Step[], i: number): HTMLElement | null {
  const like = (s: Step) => s.kind + ('dir' in s ? s.dir : '');
  if (steps.slice(0, i).some((s) => like(s) === like(steps[i]))) return null;
  const key = steps[i].kind === 'intro' ? 'first.tip.1' : like(steps[i]) === 'mcx2ms' ? 'first.tip.3' : 'first.tip.2';
  return h('p', { class: 'note first-tip' }, '🦌 ', t(key, { btn: t('sess.got_it') }));
}

function showSummary(
  root: HTMLElement,
  session: Session,
  r: {
    learned: Set<string>;
    missed: Set<string>;
    reviewed: Set<string>;
    seconds: number;
    stamps: ReturnType<typeof awardStamps>;
    points: HTMLElement | null;
    opened: number[];
    dialogue: { right: number; total: number; needed: number; best: number } | null;
  },
  onExit: (to?: string) => void,
): void {
  const lang = getLang();
  const hardest = [...r.missed]
    .filter((id) => state.srs[id] && content.cards.has(id))
    .sort((a, b) => weakness(state.srs[b]) - weakness(state.srs[a]))
    .slice(0, 3)
    .map((id) => content.cards.get(id)!);
  const ready = session.kind === 'sedia' && session.chapter && isReady(session.chapter);
  const tip = hardest.length ? t('sum.tip_hard') : session.kind !== 'sedia' && !isReady(nextChapter()) ? t('sum.tip_sedia') : t('sum.tip_daily');
  const mins = Math.max(1, Math.round(r.seconds / 60));
  // One related exercise to go on with (Sam, 29 Dec 2026). A revision session goes back to its page, where the test waits.
  const card = session.back ? null : nextCard(onExit, finishedOf(session));
  mount(
    root,
    h(
      'div',
      { class: 'screen summary' },
      h('img', { class: 'mascot-sm', src: './kancil.svg', alt: '' }),
      h('h1', null, ready ? t('sedia.done', { n: session.chapter! }) : t('sum.title')),
      h(
        'div',
        { class: 'stats' },
        h('div', { class: 'stat' }, h('b', null, String(r.learned.size)), h('span', null, t('sum.learned'))),
        h('div', { class: 'stat' }, h('b', null, String(r.reviewed.size)), h('span', null, t('sum.reviewed'))),
        h('div', { class: 'stat' }, h('b', null, `${mins}`), h('span', null, `${t('sum.minutes')} (${t('misc.min')})`)),
      ),
      r.points,
      r.dialogue ? dialogueResult(session, r.dialogue) : null,
      hardest.length
        ? h(
            'section',
            { class: 'card-box' },
            h('h2', null, t('sum.hardest')),
            h('ul', { class: 'word-list' }, hardest.map((c) => h('li', null, h('b', { lang: course }, c.term), ' — ', gloss(c, lang)))),
          )
        : null,
      h('p', { class: 'tip' }, tip),
      r.stamps.length
        ? h('section', { class: 'card-box stamps-new' }, h('h2', null, t('sum.stamp')), h('div', { class: 'stamp-row' }, r.stamps.map((s) => stampEl(s))))
        : null,
      r.opened.map((n) => h('p', { class: 'stretch-open', role: 'status' }, t('stretch.open', { n }))),
      session.kind === 'cuba' ? button('🎲 ' + t('first.more_fun'), () => onExit(another()?.route ?? ''), `btn ${card ? '' : 'btn-primary '}btn-wide more-fun`) : null,
      card,
      button(t(session.back ? 'kaji.back' : 'sum.home'), () => onExit(), `btn ${card ? '' : 'btn-primary '}btn-wide sum-home`),
    ),
  );
}

/** What the session was, for «What's next». */
function finishedOf(s: Session): Finished {
  const n = s.chapter;
  if (n === undefined) return { kind: s.kind };
  const kind = s.kind === 'sedia' ? 'prep' : s.kind === 'kata' ? 'words' : s.kind === 'stretch' && s.dialogue ? 'stretch-dialogue' : s.kind;
  return { kind, id: `${kind}:${n}`, chapter: n };
}

/** The summary's dialogue card: this play-through's score, how many were needed, and whether the 🔥 (or the ⚡ dialogue) passed. */
function dialogueResult(session: Session, d: { right: number; total: number; needed: number; best: number }): HTMLElement {
  const passed = d.right >= d.needed;
  const stretch = session.kind === 'stretch';
  return h(
    'section',
    { class: 'card-box dialogue-result' + (passed ? ' passed' : '') },
    h('h2', null, t(stretch ? 'dialogue.result_stretch' : 'dialogue.result')),
    h('p', { class: 'dialogue-score big', 'aria-label': t('dialogue.score_aria', { a: d.right, b: d.total, n: d.needed }) }, t('dialogue.score', { a: d.right, b: d.total, n: d.needed })),
    h('p', { class: 'small' }, passed ? t(stretch ? 'dialogue.passed_stretch' : 'dialogue.passed') : t('dialogue.not_yet', { n: d.needed })),
    d.best > d.right ? h('p', { class: 'muted small' }, t('dialogue.best', { a: d.best, b: d.total })) : null,
  );
}
