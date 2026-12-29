// Lanjutan (#/lanjut): the advanced trainers that come after Level 2 of the concept drills. A hub (Simpulan Bahasa, Imbuhan), then Simpulan Bahasa
// (#/lanjut/simpulan[/<set>]): seven sets of body-word idioms (src/core/simpulan.ts), each with a card list (the idiom, its
// meaning, an example sentence and a usage note) and an eight-question round (meaning, pick the idiom, fill the sentence, which
// body word). Opens at chapter 17 (a teacher's device sees it at once). Practice only: nothing is written (no record, no
// mistake log, no review schedule). Imbuhan (#/lanjut/imbuhan[/<part>]) is in lanjut-imbuhan.ts, Kata Majmuk
// (#/lanjut/majmuk[/<set>]) in lanjut-majmuk.ts.
import { followUp } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound } from '../core/fresh';
import { currentChapter } from '../core/progress';
import { SET_EMOJI, SET_WORDS, SIMPULAN_SETS, idiomsOf, meaningText, simpulanRound, type Idiom, type SimpulanQuestion, type SimpulanSet } from '../core/simpulan';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { ladderLinks } from './konsep';
import { againClass, homeButton, leads, partButton } from './next';
import { topBar } from './widgets';
import { renderImbuhan } from './lanjut-imbuhan';
import { renderMajmuk } from './lanjut-majmuk';
import { actionLine } from './action';

/** Lanjutan opens at chapter 17, the last chapter with new words, after the last Level 2 of the concept drills opens (chapter 16). */
export const LANJUT_CHAPTER = 17;
export const lanjutOpen = (): boolean => isTeacherMode() || currentChapter() >= LANJUT_CHAPTER;

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const two = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
const setName = (s: SimpulanSet) => SET_WORDS[s].join(' · ');

export function renderLanjut(root: HTMLElement, go: (r: string) => void, arg?: string, sub?: string): void {
  stopSpeech();
  if (!lanjutOpen()) return hub(root, go);
  if (arg === 'simpulan') {
    if (sub && (SIMPULAN_SETS as string[]).includes(sub)) return renderSet(root, go, sub as SimpulanSet);
    return renderSimpulan(root, go);
  }
  if (arg === 'imbuhan') return renderImbuhan(root, go, sub);
  if (arg === 'majmuk') return renderMajmuk(root, go, sub);
  return hub(root, go);
}

function hub(root: HTMLElement, go: (r: string) => void): void {
  const open = lanjutOpen();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut' },
      topBar('🧩 ' + t('lanjut.title'), () => go('')),
      h('p', { class: 'lead' }, t('lanjut.lead')),
      open ? null : h('p', { class: 'card-box lanjut-locked' }, t('lanjut.locked', { n: LANJUT_CHAPTER })),
      h(
        'div',
        { class: 'list' },
        h(
          'button',
          { class: 'list-item nm-part-item lanjut-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-part': 'simpulan', disabled: !open, onclick: () => open && go('lanjut/simpulan') },
          h('span', { class: 'li-title' }, '💬 ', h('span', { lang: 'ms' }, 'Simpulan bahasa'), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + LANJUT_CHAPTER)),
          h('span', { class: 'muted small' }, open ? t('lanjut.simpulan.sub') : t('sifat.locked', { n: LANJUT_CHAPTER })),
        ),
        h(
          'button',
          { class: 'list-item nm-part-item lanjut-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-part': 'imbuhan', disabled: !open, onclick: () => open && go('lanjut/imbuhan') },
          h('span', { class: 'li-title' }, '🔧 ', h('span', { lang: 'ms' }, 'Imbuhan'), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + LANJUT_CHAPTER)),
          h('span', { class: 'muted small' }, open ? t('lanjut.imbuhan.sub') : t('sifat.locked', { n: LANJUT_CHAPTER })),
        ),
        h(
          'button',
          { class: 'list-item nm-part-item lanjut-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-part': 'majmuk', disabled: !open, onclick: () => open && go('lanjut/majmuk') },
          h('span', { class: 'li-title' }, '🧱 ', h('span', { lang: 'ms' }, 'Kata majmuk'), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + LANJUT_CHAPTER)),
          h('span', { class: 'muted small' }, open ? t('lanjut.majmuk.sub') : t('sifat.locked', { n: LANJUT_CHAPTER })),
        ),
      ),
      h('p', { class: 'small muted' }, t('lanjut.practice_only')),
    ),
  );
}

function renderSimpulan(root: HTMLElement, go: (r: string) => void): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut simpulan' },
      topBar('💬 Simpulan bahasa', () => go('lanjut')),
      h('p', { class: 'lead' }, t('simp.lead')),
      getLang() === 'ja' ? h('p', { class: 'small muted' }, t('lanjut.ja_draft')) : null,
      h(
        'div',
        { class: 'list' },
        SIMPULAN_SETS.map((s) =>
          h(
            'button',
            { class: 'list-item nm-part-item simp-set-item', type: 'button', 'data-set': s, onclick: () => go(`lanjut/simpulan/${s}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, SET_EMOJI[s] + ' '), h('span', { lang: 'ms' }, setName(s))),
            h('span', { class: 'muted small', lang: 'ms' }, idiomsOf(s).map((x) => x.ms).join(' · ')),
          ),
        ),
      ),
      ladderLinks('simpulan'),
    ),
  );
}

/** One idiom on the set's card list: the idiom, its meaning, the example (with its translation) and the note. */
export function idiomCard(x: Idiom): HTMLElement {
  return h(
    'section',
    { class: 'card-box stack simp-card', 'data-id': x.id },
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, x.ms), listen(x.ms))),
    h('p', { class: 'simp-meaning' }, '= ', two(x.meaning)),
    h('p', { class: 'small simp-example' }, h('span', { lang: 'ms' }, x.example.ms), ' ', listen(x.example.ms)),
    h('p', { class: 'small muted simp-example-tr' }, two(x.example)),
    x.note ? h('p', { class: 'small simp-note' }, '💡 ', two(x.note)) : null,
  );
}

function renderSet(root: HTMLElement, go: (r: string) => void, set: SimpulanSet): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut simpulan', 'data-set': set },
      topBar(`${SET_EMOJI[set]} ${setName(set)}`, () => go('lanjut/simpulan')),
      button(t('simp.play'), () => playRound(root, go, set), 'btn btn-primary btn-wide nm-play simp-play'),
      h('div', { class: 'stack simp-cards' }, idiomsOf(set).map(idiomCard)),
      button(t('simp.play'), () => playRound(root, go, set), 'btn btn-primary btn-wide nm-play simp-play'),
    ),
  );
}

const optionText = (q: SimpulanQuestion, o: string) => (q.dir === 'meaning' ? meaningText(o, getLang()) : o);

function playRound(root: HTMLElement, go: (r: string) => void, set: SimpulanSet): void {
  const make = () => simpulanRound(set);
  const qs = freshRound(`lanjut:simpulan:${set}`, make, (q) => `${q.dir}:${q.idiom.id}`);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean, chosen: string) => {
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (concept review, practice only: nothing saved).
      else followUp(qs, i, make, { idOf: (x) => x.idiom.id, kindOf: (x) => x.dir, key: `lanjut:simpulan:${set}`, runIdOf: (x) => `${x.dir}:${x.idiom.id}` });
      const trap = q.dir === 'meaning' && chosen.startsWith('lit:');
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        ...(trap ? [h('p', { class: 'small simp-trap' }, t('simp.trap'))] : []),
        idiomCard(q.idiom),
        h('p', { class: 'small muted simp-literal' }, t('simp.literal', { x: two(q.idiom.literal) })),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    const prompt =
      q.dir === 'meaning'
        ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, q.idiom.ms), listen(q.idiom.ms))
        : q.dir === 'pick'
          ? h('div', { class: 'nm-ms-prompt simp-meaning-prompt' }, h('b', null, two(q.idiom.meaning)))
          : q.dir === 'use'
            ? h('div', { class: 'nm-ms-prompt simp-blank' }, h('b', { lang: 'ms' }, q.blank!), h('p', { class: 'small muted' }, two(q.idiom.example)))
            : h('div', { class: 'nm-ms-prompt simp-frame' }, h('b', { lang: 'ms' }, q.frame!), h('p', { class: 'small muted' }, '= ', two(q.idiom.meaning)));
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round lanjut simpulan simp-round', 'data-set': set, 'data-dir': q.dir },
        topBar(`${SET_EMOJI[set]} ${setName(set)} · ${i + 1} / ${qs.length}`, () => renderSet(root, go, set)),
        actionLine(q.dir === 'use' || q.dir === 'body' ? 'gap' : 'pick', t('simp.q.' + q.dir)),
        prompt,
        options(q, finish),
        feedback,
      ),
    );
  };
  const summary = () => {
    const nx = SIMPULAN_SETS[SIMPULAN_SETS.indexOf(set) + 1];
    const main = leads(right, qs.length);
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala lanjut simpulan' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        h(
          'div',
          { class: 'stack' },
          partButton(nx ? t('simp.next', { s: setName(nx) }) : t('next.on_to', { s: 'Imbuhan' }), () => go(nx ? `lanjut/simpulan/${nx}` : 'lanjut/imbuhan'), main, nx ? 'simp-next-set' : 'next-on'),
          button(t('nm.again'), () => playRound(root, go, set), againClass(!main)),
          button(t('simp.back'), () => go('lanjut/simpulan'), 'btn btn-ghost btn-wide'),
          homeButton(go),
        ),
      ),
    );
  };
  next();
}

function options(q: SimpulanQuestion, finish: (ok: boolean, chosen: string) => void): HTMLElement {
  const ms = q.dir !== 'meaning';
  const list = h('div', { class: 'options nm-options simp-options' });
  q.options.forEach((o, k) => {
    const b = h('button', { class: 'opt nm-opt simp-opt', type: 'button', 'data-right': String(k === q.answer), 'data-trap': String(o.startsWith('lit:')) }, h('span', ms ? { lang: 'ms' } : null, optionText(q, o))) as HTMLButtonElement;
    b.addEventListener('click', () => {
      list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      const ok = k === q.answer;
      b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
      if (!ok) list.children[q.answer].classList.add('opt-answer');
      classAnswer({ id: `simpulan:${q.idiom.id}`, ok, text: q.idiom.ms, meaning: q.idiom.meaning, answer: optionText(q, o) });
      finish(ok, o);
    });
    list.append(b);
  });
  return list;
}

