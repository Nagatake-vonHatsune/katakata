// Lanjutan › Kata Majmuk (#/lanjut/majmuk[/<set>]): common Malay compound words in seven sets and a spelling set
// (src/core/majmuk.ts). A list of the sets; a word set shows its cards (the compound, its parts, its meaning, an example and a
// note) and plays eight questions (meaning, pick the compound, fill the sentence, the missing word; the joined set asks for the
// spelling instead of the missing word); the spelling set shows three rule cards (apart or joined, affixes, doubling) and plays
// eight spelling questions. Practice only: nothing is written (no record, no mistake log, no review schedule).
import { followUp } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound } from '../core/fresh';
import {
  EJA_CARDS, MAJMUK_SETS, SET_EMOJI, SET_GLOSS, SET_MS, majmukRound, meaningText, wordsOf,
  type EjaCard, type Majmuk, type MajmukQuestion, type MajmukSet,
} from '../core/majmuk';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { actionLine } from './action';
import { againClass, homeButton, leads, partButton } from './next';
import { topBar } from './widgets';

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const two = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
const isSet = (s?: string): s is MajmukSet => !!s && (MAJMUK_SETS as string[]).includes(s);

export function renderMajmuk(root: HTMLElement, go: (r: string) => void, sub?: string): void {
  stopSpeech();
  if (isSet(sub)) return renderSet(root, go, sub);
  if (sub) history.replaceState(null, '', '#/lanjut/majmuk');
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut majmuk' },
      topBar('🧱 Kata majmuk', () => go('lanjut')),
      h('p', { class: 'lead' }, t('majmuk.lead')),
      getLang() === 'ja' ? h('p', { class: 'small muted' }, t('lanjut.ja_draft')) : null,
      h(
        'div',
        { class: 'list' },
        MAJMUK_SETS.map((s) =>
          h(
            'button',
            { class: 'list-item nm-part-item majmuk-set-item', type: 'button', 'data-set': s, onclick: () => go(`lanjut/majmuk/${s}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, SET_EMOJI[s] + ' '), h('span', { lang: 'ms' }, SET_MS[s]), getLang() === 'ms' ? null : h('span', { class: 'muted small' }, ' · ' + two(SET_GLOSS[s]))),
            h('span', { class: 'muted small', lang: 'ms' }, s === 'eja' ? 'kapal terbang · kerjasama · mengambil alih · kapal-kapal terbang' : wordsOf(s).map((x) => x.ms).join(' · ')),
          ),
        ),
      ),
    ),
  );
}

/** One compound on its set's card list: the compound, how it is built, its meaning, the example (with its translation), the note. */
export function majmukCard(x: Majmuk): HTMLElement {
  return h(
    'section',
    { class: 'card-box stack majmuk-card', 'data-id': x.id },
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, x.ms), listen(x.ms))),
    h('p', { class: 'small muted majmuk-parts', lang: 'ms' }, x.parts.join(' + '), x.joined ? h('span', { class: 'kala-chip majmuk-joined' }, ' 🔗 ' + t('majmuk.joined')) : null),
    h('p', { class: 'majmuk-meaning' }, '= ', two(x.meaning)),
    h('p', { class: 'small majmuk-example' }, h('span', { lang: 'ms' }, x.example.ms), ' ', listen(x.example.ms)),
    h('p', { class: 'small muted majmuk-example-tr' }, two(x.example)),
    x.note ? h('p', { class: 'small majmuk-note' }, '💡 ', two(x.note)) : null,
  );
}

function ejaCard(c: EjaCard): HTMLElement {
  return h(
    'section',
    { class: 'card-box stack majmuk-rule', 'data-rule': c.rule },
    h('h2', { class: 'h3' }, two(c.title)),
    h('ul', { class: 'small majmuk-points' }, c.points.map((p) => h('li', null, two(p)))),
    h('p', { class: 'small majmuk-right' }, c.right.map((w) => h('span', { class: 'majmuk-ok' }, '✓ ', h('b', { lang: 'ms' }, w), ' '))),
    h('p', { class: 'small majmuk-wrong' }, c.wrong.map((w) => h('span', { class: 'abc-slip' }, h('span', { class: 'abc-x' }, '✗ '), h('s', { lang: 'ms' }, w), ' '))),
  );
}

function renderSet(root: HTMLElement, go: (r: string) => void, set: MajmukSet): void {
  const play = () => button(t('majmuk.play'), () => playRound(root, go, set), 'btn btn-primary btn-wide nm-play majmuk-play');
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut majmuk', 'data-set': set },
      topBar(`${SET_EMOJI[set]} ${SET_MS[set]}`, () => go('lanjut/majmuk')),
      getLang() === 'ms' ? null : h('p', { class: 'small muted' }, two(SET_GLOSS[set])),
      play(),
      set === 'eja' ? h('div', { class: 'stack majmuk-rules' }, EJA_CARDS.map(ejaCard)) : h('div', { class: 'stack majmuk-cards' }, wordsOf(set).map(majmukCard)),
      play(),
    ),
  );
}

const optionText = (q: MajmukQuestion, o: string) => (q.dir === 'meaning' ? meaningText(o, getLang()) : o);
const SPELL = new Set(['jarak', 'imbuhan', 'gandaan']);

function playRound(root: HTMLElement, go: (r: string) => void, set: MajmukSet): void {
  const make = () => majmukRound(set);
  const idOf = (q: MajmukQuestion) => (q.eja ? `${q.dir}:${q.eja.ms}` : `${q.dir}:${q.word.id}`);
  const qs = freshRound(`lanjut:majmuk:${set}`, make, idOf);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean) => {
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (practice only: nothing saved).
      else followUp(qs, i, make, { idOf: (x) => (x.eja ? x.eja.ms : x.word.id), kindOf: (x) => x.dir, key: `lanjut:majmuk:${set}`, runIdOf: idOf });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        ...(q.eja
          ? [
              h('p', { class: 'majmuk-fixed', lang: 'ms' }, q.eja.ms.replace('_____', q.eja.right), ' ', listen(q.eja.ms.replace('_____', q.eja.right))),
              h('p', { class: 'small muted' }, two(q.eja.tr)),
              h('p', { class: 'small majmuk-why' }, '💡 ', two(q.eja.why)),
            ]
          : [majmukCard(q.word)]),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    const prompt =
      q.dir === 'meaning'
        ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, q.word.ms), listen(q.word.ms))
        : q.dir === 'pick'
          ? h('div', { class: 'nm-ms-prompt majmuk-meaning-prompt' }, h('b', null, two(q.word.meaning)))
          : q.dir === 'part'
            ? h('div', { class: 'nm-ms-prompt majmuk-frame' }, h('b', { lang: 'ms' }, q.blank!), h('p', { class: 'small muted' }, '= ', two(q.word.meaning)))
            : h('div', { class: 'nm-ms-prompt majmuk-blank' }, h('b', { lang: 'ms' }, q.blank!), h('p', { class: 'small muted' }, two(q.eja ? q.eja.tr : q.word.example)));
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round lanjut majmuk majmuk-round', 'data-set': set, 'data-dir': q.dir },
        topBar(`${SET_EMOJI[set]} ${SET_MS[set]} · ${i + 1} / ${qs.length}`, () => renderSet(root, go, set)),
        actionLine(q.dir === 'meaning' || q.dir === 'pick' ? 'pick' : 'gap', t('majmuk.q.' + q.dir)),
        prompt,
        options(q, finish),
        feedback,
      ),
    );
  };
  const summary = () => {
    const nx = MAJMUK_SETS[MAJMUK_SETS.indexOf(set) + 1];
    const main = leads(right, qs.length);
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala lanjut majmuk' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        h(
          'div',
          { class: 'stack' },
          partButton(nx ? t('simp.next', { s: SET_MS[nx] }) : t('next.on_to', { s: t('tahap3.title') }), () => go(nx ? `lanjut/majmuk/${nx}` : 'tahap3'), main, nx ? 'majmuk-next-set' : 'next-on'),
          button(t('nm.again'), () => playRound(root, go, set), againClass(!main)),
          button(t('simp.back'), () => go('lanjut/majmuk'), 'btn btn-ghost btn-wide'),
          homeButton(go),
        ),
      ),
    );
  };
  next();
}

function options(q: MajmukQuestion, finish: (ok: boolean) => void): HTMLElement {
  const ms = q.dir !== 'meaning';
  const list = h('div', { class: 'options nm-options majmuk-options' });
  q.options.forEach((o, k) => {
    const b = h('button', { class: 'opt nm-opt majmuk-opt', type: 'button', 'data-right': String(k === q.answer) }, h('span', ms ? { lang: 'ms' } : null, optionText(q, o))) as HTMLButtonElement;
    b.addEventListener('click', () => {
      list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      const ok = k === q.answer;
      b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
      if (!ok) {
        list.children[q.answer].classList.add('opt-answer');
        // A wrong spelling is crossed out once answered (never read aloud).
        if (SPELL.has(q.dir)) b.querySelector('span')?.replaceWith(h('s', { lang: 'ms' }, o));
      }
      classAnswer({ id: `majmuk:${q.eja ? q.eja.ms : q.word.id}`, ok, text: q.eja ? q.eja.right : q.word.ms, ...(q.eja ? {} : { meaning: q.word.meaning }), answer: optionText(q, o) });
      finish(ok);
    });
    list.append(b);
  });
  return list;
}
