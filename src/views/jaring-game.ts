/** Jaring! (#/jaring/main, #/jaring/main/<chapter>; src/core/jaring.ts): connect a word to the three that belong with it. Practice only. */
import { content, gloss } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { jaringRound, webCard, websFor, type WebQuestion } from '../core/jaring';
import { nextChapter } from '../core/progress';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import type { Card } from '../core/types';
import { classAnswer } from '../core/classlog';
import { button, h, mount, progressBar } from '../core/ui';
import { actionLine } from './action';
import { againClass, homeButton, nextCard, passOn } from './next';
import { chips, topBar } from './widgets';

type Go = (r: string) => void;

export const hasWebs = (): boolean => websFor().length > 0;
const cardOf = (term: string): Card => webCard(term, content.cards.values())!;

export function renderJaringGame(root: HTMLElement, go: Go, arg?: string): void {
  stopSpeech();
  const webs = websFor();
  if (!webs.length) return go('jaring');
  const chapters = [...new Set(webs.map((w) => w.chapter))].sort((a, b) => a - b);
  const n = Number(arg);
  if (chapters.includes(n)) return play(root, go, n);
  const here = nextChapter();
  mount(
    root,
    h(
      'div',
      { class: 'screen jaring-game' },
      topBar('🕸️ ' + t('jaring.game'), () => go('main')),
      h('p', { class: 'lead' }, t('jaring.game_lead')),
      h(
        'div',
        { class: 'list' },
        content.chapters.filter((ch) => chapters.includes(ch.chapter)).map((ch) =>
          h(
            'button',
            { class: 'list-item' + (ch.chapter === here && !isTeacherMode() ? ' cerita-next' : ''), type: 'button', 'data-chapter': String(ch.chapter), onclick: () => go(`jaring/main/${ch.chapter}`) },
            h('span', { class: 'li-title' }, `${t('common.chapter', { n: ch.chapter })}  `, h('span', { lang: course }, ch.title.ms)),
          ),
        ),
      ),
      h('p', { class: 'small muted' }, t('bacaan.practice_only')),
    ),
  );
}

function play(root: HTMLElement, go: Go, chapter: number): void {
  const qs = jaringRound(websFor(), chapter);
  let i = 0;
  let clean = 0;
  const step = (): void => (i < qs.length ? question(qs[i]) : done());

  const question = (q: WebQuestion): void => {
    const hub = cardOf(q.web.hub);
    const need = q.words.filter((w) => w.right).length;
    let found = 0;
    let slips = 0;
    const note = h('div', { class: 'jaring-note', 'aria-live': 'polite' });
    const count = h('p', { class: 'small muted center jaring-count' }, t('jaring.found', { a: 0, b: need }));
    const web = h('div', { class: 'jaring-web' });
    const words = q.words.map((w, k) => {
      const c = cardOf(w.term);
      const b = h(
        'button',
        {
          class: `jaring-node n${k}`,
          type: 'button',
          'data-right': String(w.right),
          onclick: () => {
            b.disabled = true;
            void speak(c.term, { cardId: c.id });
            b.append(h('span', { class: 'jaring-mean' }, gloss(c, getLang())));
            if (w.right) {
              found++;
              b.classList.add('is-linked');
              b.prepend(h('span', { class: 'visually-hidden' }, t('jaring.linked') + ' '));
              count.textContent = t('jaring.found', { a: found, b: need });
              if (found === need) solved();
              else note.replaceChildren();
            } else {
              slips++;
              b.classList.add('is-far');
              note.replaceChildren(h('p', { class: 'feedback neutral' }, h('b', { lang: course }, c.term), ' · ', t('jaring.not_this')));
            }
          },
        },
        h('span', { lang: course, class: 'jaring-term' }, c.term),
      );
      return b;
    });
    const solved = (): void => {
      if (!slips) clean++;
      classAnswer({ id: hub.id, ok: !slips, text: hub.term, meaning: { en: hub.gloss_en, ja: hub.gloss_ja } });
      words.forEach((b) => (b.disabled = true));
      web.classList.add('is-done');
      const next = button(t('common.next') + ' ›', () => (stopSpeech(), i++, step()), 'btn btn-primary btn-wide jaring-next');
      note.replaceChildren(h('p', { class: 'feedback ok' }, t('jaring.done')), h('p', { class: 'small' }, t('jaring.hook_now')), chips(hub), next);
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    };
    web.append(
      h('div', { class: 'jaring-hub' }, h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('bacaan.play_line'), onclick: () => void speak(hub.term, { cardId: hub.id }) }, '🔊'), h('b', { lang: course }, hub.term), h('span', { class: 'small jaring-mean' }, gloss(hub, getLang()))),
      h('div', { class: 'jaring-nodes' }, words),
    );
    mount(
      root,
      h(
        'div',
        { class: 'screen jaring-game jaring-play', 'data-hub': q.web.hub },
        topBar('🕸️ ' + t('jaring.game'), () => (stopSpeech(), go('jaring/main')), h('span', { class: 'pill' }, `${i + 1} / ${qs.length}`)),
        progressBar(i, qs.length, t('jaring.game')),
        actionLine('pick', t('jaring.q'), { text: t('jaring.action', { n: need }) }),
        web,
        count,
        note,
      ),
    );
    void speak(hub.term, { cardId: hub.id });
  };

  const done = (): void => {
    const good = passOn(clean, qs.length);
    const onward = nextCard(go, { kind: 'jaring', chapter }, { quiet: !good });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary jaring-game jaring-end' },
        topBar('🕸️ ' + t('jaring.game'), () => go('jaring/main')),
        h('p', { class: 'center nm-score' }, t('jaring.score', { a: clean, b: qs.length })),
        h(
          'section',
          { class: 'card-box' },
          h('h2', { class: 'h3' }, t('jaring.webs')),
          h('ul', { class: 'word-list compact' }, qs.map((q) => h('li', null, h('b', { lang: course }, cardOf(q.web.hub).term), ' · ', h('span', { lang: course }, q.web.links.map((x) => cardOf(x).term).join(', '))))),
        ),
        onward,
        h('div', { class: 'stack' }, button(t('jaring.again'), () => play(root, go, chapter), againClass(!onward || !good, 'jaring-again')), button('🕸️ ' + t('jaring.title'), () => go('jaring'), 'btn btn-wide'), homeButton(go)),
        h('p', { class: 'small muted' }, t('bacaan.practice_only')),
      ),
    );
  };
  step();
}
