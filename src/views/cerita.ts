/**
 * Cerita (#/cerita, #/cerita/<id>; src/core/cerita.ts): the list of the course's stories, and a story. A story is read (each line with its 🔊;
 * tapping a line shows what it means) or listened to with the text hidden, then answered. Finishing the questions marks it as read, with
 * the best score. The review schedule doesn't change.
 */
import type { ShownLine } from '../core/bacaan';
import { againQuestions, nextStory, recordStory, shownText, storiesFor, storyFor, storyQuestions, storyRecord, storyWords, type Story } from '../core/cerita';
import { content, gloss } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { nextChapter } from '../core/progress';
import { state, update } from '../core/state';
import { speak, speakLines, stopSpeech } from '../core/tts';
import { classResult } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { actionLine } from './action';
import { meaning, questionsSection } from './bacaan';
import { lessonOpen } from './lesson';
import { nextCard } from './next';
import { askTeacher, topBar } from './widgets';

type Go = (r: string) => void;

export function renderCerita(root: HTMLElement, go: Go, arg?: string): void {
  stopSpeech();
  const s = arg ? storyFor(arg) : undefined;
  return s ? renderStory(root, go, s) : renderList(root, go);
}

const storyMark = (s: Story): string | null => {
  const r = storyRecord(state, s);
  return r ? `✅ ${t('cerita.read', { a: r.best, b: r.total })}` : null;
};

function renderList(root: HTMLElement, go: Go): void {
  const all = storiesFor();
  const done = all.filter((s) => storyRecord(state, s)).length;
  // Where to go on: the first story not read yet, up to the chapter the learner is on; after those, the first one left.
  const left = all.filter((s) => !storyRecord(state, s));
  const next = left.find((s) => s.chapter <= nextChapter()) ?? left[0];
  mount(
    root,
    h(
      'div',
      { class: 'screen cerita-list' },
      topBar('📖 ' + t('cerita.title'), () => go('')),
      h('p', { class: 'lead' }, t('cerita.lead')),
      done ? h('p', { class: 'small muted' }, t('cerita.count', { a: done, b: all.length })) : null,
      h(
        'div',
        { class: 'list' },
        all.map((s) => {
          const m = meaning(shownText(s.title));
          return h(
            'button',
            { class: 'list-item cerita-item' + (s === next ? ' cerita-next' : ''), type: 'button', 'data-story': s.id, onclick: () => go(`cerita/${s.id}`) },
            h('span', { class: 'cerita-pic', 'aria-hidden': 'true' }, s.emoji),
            h(
              'span',
              { class: 'cerita-item-text' },
              h('span', { class: 'small muted' }, t('common.chapter', { n: s.chapter }), s === next ? ' · ' + t('cerita.next_up') : ''),
              h('span', { class: 'li-title', lang: course }, s.title.text),
              m ? h('span', { class: 'muted small' }, m) : null,
              storyMark(s) ? h('span', { class: 'small cerita-done' }, storyMark(s)) : null,
            ),
          );
        }),
      ),
    ),
  );
}

type Mode = 'read' | 'listen';

function renderStory(root: HTMLElement, go: Go, s: Story): void {
  const lines = s.parts.flatMap((p) => p.lines.map(shownText));
  const own = storyQuestions(s, Math.random);
  const asked = [...own, ...(storyRecord(state, s)?.plays ? againQuestions(s, Math.random) : [])];
  const quiz = { shown: { questions: asked }, picked: asked.map((): number | null => null) };
  let mode: Mode = 'read';
  let recorded = false;
  const title = shownText(s.title);
  const hasMeanings = !!meaning(lines.find((l) => l.ms) ?? title);

  const text = h('div', { class: 'cerita-text' });
  const questions = h('div', { class: 'cerita-quiz' });
  const end = h('div', { class: 'cerita-end stack' });
  const tabs = h('div', { class: 'row bacaan-tabs', role: 'group', 'aria-label': t('cerita.title') });
  const tip = h('p', { class: 'small bacaan-tip' });

  /** The line being read out stands out, so eyes and ears follow the same words. */
  const mark = (i: number): void => text.querySelectorAll('.cerita-line').forEach((el, j) => el.classList.toggle('is-speaking', i === j));
  const spoken = (l: ShownLine): string => l.ms;
  const playAll = (slow = false): void => void speakLines(lines.map(spoken), mark, { slow });

  const drawText = (showText: boolean): void => {
    text.replaceChildren(
      h(
        'div',
        { class: 'row' },
        button('🔊 ' + t('bacaan.play_all'), () => playAll(), 'btn btn-small cerita-play'),
        button('🐢 ' + t('bacaan.play_slow'), () => playAll(true), 'btn btn-small btn-ghost'),
        mode === 'listen' ? button((showText ? '🙈 ' : '👁 ') + t(showText ? 'bacaan.hide_text' : 'bacaan.show_text'), () => drawText(!showText), 'btn btn-small btn-ghost cerita-reveal') : null,
        showText && hasMeanings ? meaningsButton() : null,
      ),
      showText ? h('div', { class: 'cerita-parts' }, s.parts.map((p) => part(p.emoji, p.lines.map(shownText)))) : h('p', { class: 'muted bacaan-hidden' }, t('cerita.hidden')),
    );
  };

  /** Every meaning at once, or none. */
  const meaningsButton = (): HTMLElement => {
    const b = button(t('bacaan.show_meanings'), () => {
      const show = !!text.querySelector('.cerita-meaning[hidden]');
      text.querySelectorAll<HTMLElement>('.cerita-line').forEach((el) => setMeaning(el, show));
      b.textContent = t(show ? 'bacaan.hide_meanings' : 'bacaan.show_meanings');
    }, 'btn btn-small btn-ghost cerita-meanings');
    return b;
  };

  const drawTabs = (): void => {
    const tab = (m: Mode, label: string): HTMLElement =>
      h('button', { class: 'btn btn-small bacaan-tab' + (mode === m ? ' btn-primary' : ' btn-ghost'), type: 'button', 'aria-pressed': String(mode === m), 'data-mode': m, onclick: () => ((mode = m), stopSpeech(), drawTabs(), drawText(m === 'read'), tabs.querySelector<HTMLElement>(`[data-mode="${m}"]`)?.focus()) }, label);
    tabs.replaceChildren(tab('read', '📖 ' + t('bacaan.read')), tab('listen', '🎧 ' + t('bacaan.listen')));
    tip.textContent = t(mode === 'read' ? (hasMeanings ? 'cerita.tip_read' : 'cerita.tip_read_plain') : 'cerita.tip_listen');
  };

  const drawQuiz = (): void => {
    questions.replaceChildren(questionsSection(quiz.shown, quiz, (i) => {
      drawQuiz();
      // The answer's own line takes the focus, so a keyboard or a screen reader goes on from there; the page stays where it is.
      questions.querySelectorAll<HTMLElement>('.bacaan-q')[i]?.querySelector<HTMLElement>('.bacaan-feedback')?.focus({ preventScroll: true });
    }));
    if (recorded || quiz.picked.some((x) => x === null)) return;
    recorded = true;
    // The two questions of a second visit are practice: the story's best score stays out of its own questions.
    const right = own.filter((q, i) => quiz.picked[i] === q.answer).length;
    // Read together in class: the learner's own list of stories stays as it is.
    if (!lessonOpen()) update((st) => recordStory(st, s, right));
    classResult({ right, total: own.length });
    drawEnd();
  };

  const drawEnd = (): void => {
    const after = nextStory(s);
    const onward = recorded ? nextCard(go, { kind: 'story', id: `story:${s.id}`, chapter: s.chapter }) : null;
    end.replaceChildren(
      ...(recorded ? [h('p', { class: 'cerita-finished', role: 'status' }, '🎉 ' + t('cerita.finished'))] : []),
      // Another exercise of the chapter first; the next story stays one tap away.
      ...(onward ? [onward] : []),
      ...(recorded && after ? [button(`${after.emoji} ${t('cerita.next')} ›`, () => go(`cerita/${after.id}`), `btn ${onward ? '' : 'btn-primary '}btn-wide cerita-after`)] : []),
      button('📚 ' + t('cerita.all'), () => go('cerita'), 'btn btn-ghost btn-wide'),
      button('🙋 ' + t('tanya.title'), () => void askTeacher({ kind: 'general', text: `📖 ${s.title.text}`, chapter: s.chapter }), 'btn btn-ghost btn-wide'),
    );
  };

  drawTabs();
  drawText(true);
  drawQuiz();
  drawEnd();
  const ui = getLang();
  const draft = (ui === 'ja' && s.lang !== 'ja' && s.ja_review === 'pending') || (s.lang === 'ja' && s.ja_review === 'pending');
  mount(
    root,
    h(
      'div',
      { class: 'screen cerita', 'data-story': s.id },
      topBar('📖 ' + t('cerita.title'), () => (stopSpeech(), go('cerita'))),
      h('p', { class: 'cerita-cover', 'aria-hidden': 'true' }, s.emoji),
      h('h2', { class: 'cerita-title', lang: course }, s.title.text),
      h('p', { class: 'muted center' }, meaning(title) ? meaning(title) + ' · ' : '', t('common.chapter', { n: s.chapter })),
      words(s),
      actionLine('read'),
      tabs,
      tip,
      text,
      questions,
      end,
      h('p', { class: 'muted small' }, t('bacaan.practice_only'), draft ? ' ' + t('cerita.draft') : ''),
    ),
  );
}

/** The chapter's own words that come up in the story, folded away: a look before reading, or after. */
function words(s: Story): HTMLElement | null {
  const list = storyWords(s, content.cards.values()).filter((c) => !content.stretchCards.has(c.id) && !content.alias.has(c.id));
  if (!list.length) return null;
  const ui = getLang();
  return h(
    'details',
    { class: 'card-box cerita-words' },
    h('summary', null, t('cerita.words', { n: s.chapter, k: list.length })),
    h('ul', { class: 'word-list compact' }, list.map((c) => h('li', null, h('b', { lang: course }, c.term), ' · ', gloss(c, ui)))),
  );
}

function setMeaning(line: HTMLElement, show: boolean): void {
  const m = line.querySelector<HTMLElement>('.cerita-meaning');
  if (!m) return;
  m.hidden = !show;
  line.querySelector('.cerita-say')?.setAttribute('aria-expanded', String(show));
}

/** A scene: its picture and its lines. A line is a button that shows its meaning (plain text where there is none to show). */
function part(emoji: string, lines: ShownLine[]): HTMLElement {
  return h(
    'section',
    { class: 'card-box cerita-part' },
    h('div', { class: 'cerita-scene', 'aria-hidden': 'true' }, emoji),
    h(
      'ol',
      { class: 'cerita-lines' },
      lines.map((l) => {
        const m = meaning(l);
        const words = [l.who ? h('b', { class: 'cerita-who', lang: course }, l.who + ': ') : null, h('span', { lang: course, class: 'cerita-line-text' }, l.ms)];
        const li = h(
          'li',
          { class: 'cerita-line' + (l.who ? ' cerita-speech' : '') },
          h('button', { class: 'icon-btn bacaan-line-play', type: 'button', 'aria-label': t('bacaan.play_line'), onclick: () => void speak(l.ms) }, '🔊'),
          h(
            'div',
            { class: 'cerita-line-body' },
            m ? h('button', { class: 'cerita-say', type: 'button', 'aria-expanded': 'false', onclick: () => setMeaning(li, li.querySelector<HTMLElement>('.cerita-meaning')!.hidden !== false) }, words) : h('p', { class: 'cerita-say' }, words),
            m ? h('p', { class: 'muted small cerita-meaning', hidden: true }, m) : null,
          ),
        );
        return li;
      }),
    ),
  );
}

/** Is there a story for this course? The Home tile shows only then. */
export const hasStories = (): boolean => storiesFor().length > 0;
