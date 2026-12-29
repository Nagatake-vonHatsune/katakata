// «What's next» on an end screen (src/core/next.ts picks the step): one clear button to a related exercise, a line on why, and, when the
// chapter is complete, a line that says so with its Hanashishou scene. The screen's own buttons (again, home) stay under it. Nothing shows
// while a class lesson is open: there the teacher sets the pace.
import { firstStepsUrl, sceneUrl } from '../core/bridge';
import { content, support } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
export { ideaId, noteDone, ofIdea } from '../core/next';
import { nextFor, noteDone, type Finished, type NextStep, type NextUp } from '../core/next';
import { dialogueNeeded, dialogueReplyIds } from '../core/progress';
import { stretchReplyIds } from '../core/session';
import { button, h } from '../core/ui';
import { lessonOpen } from './lesson';
import { conceptLabel, conceptRoute } from './semak';

/** Under this share right, «Play again» stays the screen's main button and the next step waits beside it. */
export const PASS_ON = 0.6;
export const passOn = (right: number, total: number): boolean => total > 0 && right / total >= PASS_ON;

/** The class of «Play again»: the main button only when nothing else on the screen is. */
export const againClass = (main: boolean, extra = ''): string => `btn ${main ? 'btn-primary ' : ''}btn-wide${extra ? ' ' + extra : ''}`;

export const stepRoute = (s: NextStep): string | null => (s.concept ? conceptRoute(s.concept) : s.route);

const chapterTitle = (n: number): string => content.chapters.find((c) => c.chapter === n)?.title.ms ?? '';

/** What the button says. */
export function stepLabel(s: NextStep): Array<string | HTMLElement> {
  const n = s.chapter;
  switch (s.kind) {
    case 'prep':
      return ['🎒 ' + t('next.prep')];
    case 'dialogue':
      return ['💬 ' + t('next.dialogue')];
    case 'words':
      return ['📇 ' + t('next.words', { n })];
    case 'idea':
      return ['🎯 ', t('next.idea') + ' ', h('span', null, conceptLabel(s.concept!))];
    case 'read':
      return ['📖 ' + t('next.read', { n })];
    case 'story':
      return ['📖 ', t('next.story') + ' ', h('span', { lang: course }, s.name ?? '')];
    case 'stretch':
      return [t('next.stretch', { n })];
    case 'stretch-dialogue':
      return ['⚡ ' + t('stretch.play_dialogue')];
    case 'review':
      return ['🔁 ' + t('home.semak', { n: s.left ?? 0 })];
    case 'revise':
      return ['🏅 ' + t('kaji.chapter_btn', { a: s.chapters![0], b: s.chapters![s.chapters!.length - 1] })];
    case 'revise-all':
      return ['🏅 ' + t('next.revise_all')];
    case 'chapter':
      return ['➡️ ', t('next.chapter', { n }) + ' · ', h('span', { lang: course }, chapterTitle(n))];
  }
}

/** Why this step: one short line. */
function why(up: NextUp): string {
  const s = up.step;
  const need = (total: number) => t('dialogue.need', { n: dialogueNeeded(total), b: total });
  switch (s.kind) {
    case 'prep':
      return t('next.why.prep', { k: s.left ?? 0, n: s.chapter });
    case 'dialogue':
      return `${t('next.why.flame')} ${need(dialogueReplyIds(s.chapter).length)}`;
    case 'words':
      return `${t('next.why.flame')} ${t('stretch.to_go', { n: s.left ?? 0 })}`;
    case 'idea':
      return t(s.level === 'weak' ? 'next.why.weak' : 'next.why.idea', { n: s.chapter });
    case 'read':
    case 'story':
      return t('next.why.read');
    case 'stretch':
      return t('stretch.tip');
    case 'stretch-dialogue':
      return need(stretchReplyIds(s.chapter).length);
    case 'review':
      return t('next.why.review');
    case 'revise':
    case 'revise-all':
      return t('next.why.revise');
    case 'chapter': {
      const c = content.chapters.find((x) => x.chapter === s.chapter);
      return c ? support(c.title, getLang()) : '';
    }
  }
}

/** The chapter's page in Hanashishou, for a chapter that is complete: a scene on its subject, or the phrases of «First steps». */
function hanashishou(chapter: number): HTMLElement | null {
  const scene = sceneUrl(chapter, course);
  const url = scene ?? firstStepsUrl(chapter, course);
  return url ? h('a', { class: 'btn btn-wide link-btn next-hs', href: url, target: '_blank', rel: 'noopener' }, (scene ? '🎭 ' + t('sedia.hs_scene') : '💬 ' + t('sedia.first_steps')) + ' ↗') : null;
}

/**
 * The card, or null where there is nothing to say. `quiet`: the round did not go well, so «Play again» is the main button. Showing it
 * marks what was finished as done, so it is not offered straight back.
 */
export function nextCard(go: (route: string) => void, at: Finished, opts: { quiet?: boolean } = {}): HTMLElement | null {
  if (at.id) noteDone(at.id);
  if (lessonOpen()) return null;
  const up = nextFor(at);
  const route = up && stepRoute(up.step);
  if (!up || !route) return null;
  const { step } = up;
  // «Practise again» and a revision have no end screen of their own that says which it was: opening them counts.
  const open = () => {
    if (step.kind === 'review' || step.kind === 'revise') noteDone(step.id);
    go(route);
  };
  const line = why(up);
  return h(
    'section',
    { class: 'card-box stack next-step', 'data-next': step.kind, 'data-id': step.id, 'data-complete': up.complete ? 'yes' : 'no' },
    up.complete ? h('p', { class: 'next-complete', role: 'status' }, h('b', null, '🏁 ' + t('next.complete', { n: up.chapter }))) : up.leaving ? h('p', { class: 'next-for-now' }, t('next.for_now', { n: up.chapter })) : null,
    h('h2', { class: 'h3' }, t('next.title')),
    line ? h('p', { class: 'small' }, line) : null,
    button([...stepLabel(step), ' ›'], open, `btn ${opts.quiet ? '' : 'btn-primary '}btn-wide next-go`),
    up.complete ? hanashishou(up.chapter) : null,
  );
}

/** The next part of a set that goes in order (a drill's next step, the next set of idioms): the screen's main button, or, after a round that
 *  did not go well and in a class lesson, one that waits beside «Play again». */
export function partButton(label: string, onclick: () => void, main: boolean, cls: string): HTMLButtonElement {
  return button(`${label} ›`, onclick, `btn ${main ? 'btn-primary' : 'btn-ghost'} btn-wide ${cls}`);
}
/** Is the way on the main button: the round went well, and no class lesson is open. */
export const leads = (right: number, total: number): boolean => passOn(right, total) && !lessonOpen();
export const homeButton = (go: (route: string) => void): HTMLButtonElement => button(t('common.home'), () => go(''), 'btn btn-ghost btn-wide sum-home');
