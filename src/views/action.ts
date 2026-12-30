// The action line (Sam, 22 Dec 2026): every drill opens with one plain line that says what to do («Tap the right picture.»), with
// the question under it. The same line tells the gentle nudge (src/core/nudge.ts) what the student should do next, so a new
// drill only needs `actionLine(kind, question)` at the top of its screen to have both. Strings: `action.*` and `nudge.*`.
import { t } from '../core/i18n';
import { onScreen, startNudge, type NudgeStep } from '../core/nudge';
import { state } from '../core/state';
import { isTeacherMode } from '../core/teacher';
import { h } from '../core/ui';

/** What the student does on this screen. */
export type ActionKind =
  | 'learn' // read and listen, then go on
  | 'pick' // tap one of the answers
  | 'pic' // tap one of the pictures
  | 'sentence' // look at the picture, tap the sentence
  | 'gap' // tap the word for the gap
  | 'fix' // tap the sentence with no mistake
  | 'reply' // read the line, tap the reply
  | 'build' // tap the words in order, then Check
  | 'listen' // listen, tap the picture
  | 'say' // say it aloud, then show the answer
  | 'rate' // tap how it went
  | 'read' // a passage, then its questions
  | 'explore' // change the choices, watch the sentence
  | 'quick'; // against the clock (Laju!)

export const ACTION_ICON: Record<ActionKind, string> = {
  learn: '👀', pick: '👆', pic: '👆', sentence: '👆', gap: '✏️', fix: '🔍', reply: '💬', build: '🧩', listen: '👂', say: '🗣️', rate: '👆', read: '📖', explore: '🎛️', quick: '⏱️',
};

/** The button a line names («then tap "Check"»), by its string key. */
const BUTTON: Partial<Record<ActionKind, string>> = { learn: 'sess.got_it', build: 'nm.check', say: 'sess.show' };

type Child = Node | string | number | null | undefined | false | Child[];

export function actionText(kind: ActionKind, buttonKey = BUTTON[kind]): string {
  return t('action.' + kind, buttonKey ? { btn: bare(t(buttonKey)) } : {});
}

/** The action line, with the question under it. `button`: the string key of the button the
 *  line names, when it is not the usual one; `text`: the screen's own wording. */
export function actionLine(kind: ActionKind, question?: Child, opts: { button?: string; text?: string } = {}): HTMLElement {
  return h(
    'div',
    { class: 'ask' },
    h('p', { class: 'action' + (opts.text ? ' action-own' : ''), 'data-action': kind }, h('span', { class: 'action-icon', 'aria-hidden': 'true' }, ACTION_ICON[kind]), ' ', opts.text ?? actionText(kind, opts.button)),
    question ? h('p', { class: 'instruction' }, question) : null,
  );
}

/** The line for a trainer question: its direction, and whether its options are pictures. */
export function actionFor(dir: string, pics = false, pictureShown = true): ActionKind {
  if (dir === 'build' || dir === 'dictate') return 'build';
  if (pics) return 'pic';
  if (dir === 'reply') return 'reply';
  if (dir === 'gap' || dir === 'form') return 'gap';
  if (dir === 'fix') return 'fix';
  return dir === 'read' && pictureShown ? 'sentence' : 'pick';
}

/** A button's label without its icons: "🔊 Listen" → "Listen", "Next ›" → "Next". */
export function bare(label: string): string {
  return label.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}!?！？)）]+$/gu, '');
}

const TIP: Partial<Record<ActionKind, string>> = { pic: 'nudge.pic', reply: 'nudge.reply', gap: 'nudge.gap' };

/** Where the student should act now, found from the screen itself. Never the right answer: the whole set of options. */
export function nextStep(root: ParentNode = document): NudgeStep | null {
  // The first visit's Home: the way in.
  const start = [...root.querySelectorAll<HTMLElement>('.home-first .today')].filter(onScreen)[0];
  if (start) return { els: [start], text: t('nudge.start'), chars: 0 };
  const line = [...root.querySelectorAll<HTMLElement>('[data-action]')].filter(onScreen).pop();
  if (!line) return null;
  const kind = line.dataset.action as ActionKind;
  const scope = line.closest<HTMLElement>('.screen') ?? document.body;
  const chars = scope.innerText.length;
  const find = (sel: string) => [...scope.querySelectorAll<HTMLElement>(sel)].filter(onScreen);
  const step = (els: HTMLElement[], text: string, clear?: HTMLElement[]): NudgeStep | null => (els.length ? { els, text, chars, ...(clear ? { clear } : {}) } : null);
  const tapButton = (b: HTMLElement) => step([b], t('nudge.next', { btn: bare(b.textContent ?? '') }));

  // Answered, or a card to read: the next step is the button that goes on.
  const next = find('.btn-next:not(:disabled), .nm-play:not(:disabled)')[0];
  if (next) return tapButton(next);
  if (kind === 'build') {
    const bank = find('.tiles-bank')[0];
    const left = bank?.querySelector('.tile');
    const check = find('.nm-check, .susun-check')[0] as HTMLButtonElement | undefined;
    // «Check» in the trainers is never greyed out, so there the bank must be empty first.
    if (check && !check.disabled && (!left || check.classList.contains('susun-check'))) return step([check], t('nudge.build_check', { btn: bare(check.textContent ?? '') }));
    return bank && left ? step([bank], t(find('.tiles-answer .tile').length ? 'nudge.build_more' : 'nudge.build')) : null;
  }
  if (kind === 'say') return step(find('.kad-show'), line.innerText.replace(ACTION_ICON.say, '').trim());
  if (kind === 'rate') return step(find('.rate-row'), t('action.rate'));
  if (kind === 'read') return step(find('.bacaan-options').filter((x) => x.querySelector('button:not(:disabled)')).slice(0, 1), t('nudge.read'));
  if (kind === 'listen') {
    const audio = find('.btn-audio')[0];
    return step(find('.cari-board').slice(0, 1), audio ? t('nudge.listen', { btn: bare(audio.textContent ?? '') }) : t('nudge.pic'));
  }
  const options = find('.options').filter((x) => x.querySelector('button:not(:disabled)'))[0];
  if (!options) return null;
  const dk = find('.btn-dontknow')[0];
  return step([options], dk ? t('nudge.dk', { btn: bare(dk.textContent ?? '') }) : t(TIP[kind] ?? 'nudge.pick'), dk ? [dk] : undefined);
}

/** No tips: switched off, on the class TV (the teacher sets the pace), or against a clock. */
export function nudgeOff(): boolean {
  return state.settings.nudge === false || isTeacherMode() || document.body.dataset.classRun === '1' || onScreen(document.querySelector('[role="timer"], .laju'));
}

export function watchForPauses(): void {
  startNudge({ step: () => nextStep(document.getElementById('app') ?? document), off: nudgeOff, closeLabel: () => t('nudge.close') });
}

