/**
 * Cakap (#/cakap, #/cakap/<chapter>/ayat | /bual; src/core/cakap.ts): say it aloud. «Sentences» goes through the chapter's patterns: hear, say,
 * record, compare. «Play a role» is the chapter's conversation: the app reads the other people, the learner says their own lines. Works with
 * no microphone too (say it, then hear the model). Recordings stay in memory and go when the screen is left. Nothing is saved or scored.
 */
import { CAKAP_SIZE, conversationOf, hasConversation, rolesOf, sentencesOf, type SayLine } from '../core/cakap';
import { content } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { nextChapter } from '../core/progress';
import { canRecord, Recorder } from '../core/recorder';
import { speak, speakLines, stopSpeech } from '../core/tts';
import type { KelasPack } from '../core/types';
import { button, h, mount, progressBar } from '../core/ui';
import { actionLine } from './action';
import { meaning } from './bacaan';
import { againClass, homeButton, nextCard } from './next';
import { topBar } from './widgets';

type Go = (r: string) => void;

/** One recorder at a time; leaving the screen for any other lets it go. */
let recorder: Recorder | null = null;
function freshRecorder(): Recorder {
  recorder?.forget();
  const r = (recorder = new Recorder());
  const here = location.hash;
  const away = () => {
    if (location.hash === here && recorder === r) return;
    r.forget();
    removeEventListener('hashchange', away);
  };
  addEventListener('hashchange', away);
  return r;
}

export function renderCakap(root: HTMLElement, go: Go, arg?: string, mode?: string): void {
  stopSpeech();
  recorder?.forget();
  recorder = null;
  const ch = content.chapters.find((c) => c.chapter === Number(arg));
  if (ch && mode === 'ayat') return sentences(root, go, ch);
  if (ch && mode === 'bual' && hasConversation(ch)) return chooseRole(root, go, ch);
  if (ch) return chapterScreen(root, go, ch);
  const here = nextChapter();
  mount(
    root,
    h(
      'div',
      { class: 'screen cakap' },
      topBar('🎙️ ' + t('cakap.title'), () => go('main')),
      h('p', { class: 'lead' }, t('cakap.lead')),
      h('p', { class: 'small muted' }, '🔒 ' + t('cakap.private')),
      h(
        'div',
        { class: 'list' },
        content.chapters.map((c) =>
          h(
            'button',
            { class: 'list-item' + (c.chapter === here ? ' cerita-next' : ''), type: 'button', 'data-chapter': String(c.chapter), onclick: () => go(`cakap/${c.chapter}`) },
            h('span', { class: 'li-title' }, `${t('common.chapter', { n: c.chapter })}  `, h('span', { lang: course }, c.title.ms)),
          ),
        ),
      ),
    ),
  );
}

function chapterScreen(root: HTMLElement, go: Go, ch: KelasPack): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen cakap', 'data-chapter': String(ch.chapter) },
      topBar('🎙️ ' + t('cakap.title'), () => go('cakap')),
      h('h2', { class: 'center', lang: course }, ch.title.ms),
      h(
        'div',
        { class: 'list' },
        h('button', { class: 'list-item cakap-ayat', type: 'button', onclick: () => go(`cakap/${ch.chapter}/ayat`) }, h('span', { class: 'li-title' }, '🗣️ ' + t('cakap.sentences')), h('span', { class: 'muted small' }, t('cakap.sentences_about', { n: Math.min(CAKAP_SIZE, ch.frames.length) }))),
        hasConversation(ch) ? h('button', { class: 'list-item cakap-bual', type: 'button', onclick: () => go(`cakap/${ch.chapter}/bual`) }, h('span', { class: 'li-title' }, '🎭 ' + t('cakap.role')), h('span', { class: 'muted small' }, t('cakap.role_about'))) : null,
      ),
      h('p', { class: 'small muted' }, '🔒 ' + t('cakap.private')),
    ),
  );
}

/** The recording controls for one line. `done` is called once the line has been said (recorded, or said without a microphone). */
function sayBox(r: Recorder, l: SayLine, done: () => void): HTMLElement {
  const box = h('div', { class: 'cakap-say stack' });
  const note = h('p', { class: 'small', 'aria-live': 'polite' });
  const compare = async (): Promise<void> => {
    await r.play(l.id);
    void speak(l.ms);
  };
  const draw = (saying: boolean): void => {
    note.textContent = '';
    const own = r.has(l.id);
    const main = saying
      ? button('⏹ ' + t('cakap.stop'), () => r.stop(), 'btn btn-wide btn-big cakap-stop')
      : button((own ? '🔁 ' : '🔴 ') + t(own ? 'cakap.record_again' : 'cakap.record'), () => void record(), 'btn btn-wide btn-big cakap-record' + (own ? '' : ' btn-primary'));
    box.replaceChildren(
      ...(canRecord() ? [main] : []),
      ...(own && !saying ? [h('div', { class: 'row' }, button('▶️ ' + t('cakap.mine'), () => (stopSpeech(), void r.play(l.id)), 'btn btn-small cakap-mine'), button('🔊 ' + t('cakap.model'), () => (r.quiet(), void speak(l.ms)), 'btn btn-small'), button('🆚 ' + t('cakap.both'), () => (stopSpeech(), void compare()), 'btn btn-small cakap-both'))] : []),
      ...(!own && !saying ? [button('🗣️ ' + t('cakap.said'), () => (void speak(l.ms), done()), 'btn btn-ghost btn-wide cakap-said')] : []),
      note,
    );
    if (saying) main.focus({ preventScroll: true });
  };
  const record = async (): Promise<void> => {
    stopSpeech();
    r.quiet();
    note.textContent = '';
    try {
      const ok = await r.record(l.id, () => {
        draw(true);
        note.textContent = '🔴 ' + t('cakap.recording');
      });
      draw(false);
      if (ok) {
        done();
        void compare();
      }
    } catch {
      draw(false);
      note.textContent = t('cakap.no_mic');
    }
  };
  draw(false);
  if (!canRecord()) note.textContent = t('cakap.no_mic');
  return box;
}

const lineText = (l: SayLine, cls = 'cakap-line'): HTMLElement => h('p', { class: cls, lang: course }, l.ms);
const meaningOf = (l: SayLine): string => meaning(l);

/** The sentences of a chapter, one at a time. */
function sentences(root: HTMLElement, go: Go, ch: KelasPack): void {
  const r = freshRecorder();
  const list = sentencesOf(ch);
  let i = 0;
  const step = (): void => {
    if (i >= list.length) return ending();
    const l = list[i];
    const m = meaningOf(l);
    const foot = h('div', { class: 'stack' });
    const next = (): void => {
      if (foot.childElementCount) return;
      foot.append(button(t('common.next') + ' ›', () => (stopSpeech(), r.quiet(), i++, step()), 'btn btn-primary btn-wide cakap-next'));
    };
    // The words can be folded away, to say the line from memory.
    const words = lineText(l);
    const hide = button('🙈 ' + t('cakap.hide'), () => {
      words.classList.toggle('is-hidden');
      const off = words.classList.contains('is-hidden');
      words.setAttribute('aria-hidden', String(off));
      hide.textContent = off ? '👁 ' + t('cakap.show') : '🙈 ' + t('cakap.hide');
    }, 'btn btn-small btn-ghost cakap-hide');
    mount(
      root,
      h(
        'div',
        { class: 'screen cakap cakap-play', 'data-line': l.id },
        topBar('🗣️ ' + t('cakap.sentences'), () => (stopSpeech(), go(`cakap/${ch.chapter}`)), h('span', { class: 'pill' }, `${i + 1} / ${list.length}`)),
        progressBar(i, list.length, t('cakap.title')),
        actionLine('say', undefined, { text: t('cakap.action') }),
        h('div', { class: 'card-box cakap-card' }, words, m ? h('p', { class: 'muted' }, m) : null, h('div', { class: 'row' }, button('🔊 ' + t('cakap.listen'), () => (r.quiet(), void speak(l.ms)), 'btn btn-small cakap-listen'), button('🐢 ' + t('bacaan.play_slow'), () => (r.quiet(), void speak(l.ms, { slow: true })), 'btn btn-small btn-ghost'), hide)),
        sayBox(r, l, next),
        foot,
      ),
    );
    void speak(l.ms);
  };
  const ending = (): void => {
    r.forget();
    finish(root, go, ch, () => sentences(root, go, ch));
  };
  step();
}

function finish(root: HTMLElement, go: Go, ch: KelasPack, again: () => void, extra: Array<HTMLElement | null> = []): void {
  const onward = nextCard(go, { kind: 'speak', id: `speak:${ch.chapter}`, chapter: ch.chapter });
  mount(
    root,
    h(
      'div',
      { class: 'screen summary cakap cakap-end' },
      topBar('🎙️ ' + t('cakap.title'), () => go(`cakap/${ch.chapter}`)),
      h('p', { class: 'center cakap-bravo' }, '👏 ' + t('cakap.done')),
      onward,
      h('div', { class: 'stack' }, extra, button(t('cakap.again'), again, againClass(!onward, 'cakap-again')), button('🎙️ ' + t('cakap.other'), () => go('cakap'), 'btn btn-wide'), homeButton(go)),
      h('p', { class: 'small muted' }, '🔒 ' + t('cakap.private')),
    ),
  );
}

function chooseRole(root: HTMLElement, go: Go, ch: KelasPack): void {
  const lang = getLang();
  const title = ch.scenario[lang === 'ja' ? 'title_ja' : lang === 'ms' ? 'title_my' : 'title_en'] ?? (lang === 'ms' ? null : ch.scenario.title_en);
  mount(
    root,
    h(
      'div',
      { class: 'screen cakap' },
      topBar('🎭 ' + t('cakap.role'), () => go(`cakap/${ch.chapter}`)),
      title ? h('h2', { class: 'center' }, title) : null,
      h('p', { class: 'lead' }, t('cakap.who')),
      h('div', { class: 'stack' }, rolesOf(ch).map((who) => button(h('span', { lang: course }, who), () => role(root, go, ch, who), 'btn btn-wide cakap-as'))),
    ),
  );
}

/** The conversation with the learner in one role. The learner's line shows its meaning first; the words come on request or after. */
function role(root: HTMLElement, go: Go, ch: KelasPack, me: string): void {
  const r = freshRecorder();
  const all = conversationOf(ch);
  let i = 0;
  const log = h('ol', { class: 'cakap-log' });
  const now = h('div', { class: 'stack cakap-now' });
  const bubble = (l: SayLine): HTMLElement => h('li', { class: 'cakap-turn' + (l.who === me ? ' is-me' : '') }, h('b', { class: 'small', lang: course }, l.who), h('span', { lang: course }, l.ms));
  mount(root, h('div', { class: 'screen cakap cakap-role', 'data-role': me }, topBar('🎭 ' + t('cakap.role'), () => (stopSpeech(), go(`cakap/${ch.chapter}/bual`)), h('span', { class: 'pill', lang: course }, me)), log, now));
  const seen = (el: HTMLElement): void => el.scrollIntoView({ block: 'nearest' });
  const step = (): void => {
    if (i >= all.length) return over();
    const l = all[i];
    const m = meaningOf(l);
    if (l.who !== me) {
      log.append(bubble(l));
      const next = button(t('common.next') + ' ›', () => (stopSpeech(), i++, step()), 'btn btn-primary btn-wide cakap-next');
      now.replaceChildren(...(m ? [h('p', { class: 'muted small' }, m)] : []), h('div', { class: 'row' }, button('🔊 ' + t('cakap.listen'), () => void speak(l.ms), 'btn btn-small')), next);
      void speak(l.ms);
      return seen(now);
    }
    const words = h('div', { class: 'cakap-words' });
    const show = (): void => words.replaceChildren(lineText(l));
    const hint = button('👁 ' + t('cakap.show'), () => (show(), hint.remove()), 'btn btn-small btn-ghost cakap-show');
    const foot = h('div', { class: 'stack' });
    now.replaceChildren(
      actionLine('say', undefined, { text: t(m ? 'cakap.your_turn' : 'cakap.your_turn_plain') }),
      h('div', { class: 'card-box cakap-card' }, m ? h('p', { class: 'cakap-mean' }, m) : null, words, m ? hint : null),
      sayBox(r, l, () => {
        show();
        hint.remove();
        if (foot.childElementCount) return;
        foot.append(button(t('common.next') + ' ›', () => (stopSpeech(), r.quiet(), log.append(bubble(l)), i++, step()), 'btn btn-primary btn-wide cakap-next'));
        seen(foot);
      }),
      foot,
    );
    if (!m) show();
    seen(now);
  };
  /** The end: the whole conversation again, the learner's own voice in their lines where there is one. */
  const over = (): void => {
    let playing = false;
    const playAll = async (): Promise<void> => {
      if (playing) return;
      playing = true;
      for (const l of all) {
        if (recorder !== r) return;
        if (r.has(l.id)) await r.play(l.id);
        else await sayAndWait(l.ms);
      }
      playing = false;
    };
    const mine = all.some((l) => r.has(l.id));
    finish(root, go, ch, () => role(root, go, ch, me), [button('▶️ ' + t(mine ? 'cakap.whole_mine' : 'cakap.whole'), () => void playAll(), 'btn btn-wide cakap-whole'), button('🎭 ' + t('cakap.swap'), () => chooseRole(root, go, ch), 'btn btn-wide cakap-swap')]);
  };
  step();
}

/** Reads a line and waits for its end (or a little, where the device has no voice). */
const sayAndWait = (text: string): Promise<void> =>
  new Promise((done) => {
    const late = setTimeout(done, 1500 + text.length * 120);
    void speakLines([text], (i) => i === -1 && (clearTimeout(late), done()));
  });
