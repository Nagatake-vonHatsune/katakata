// Warna & Saiz · A·B·C: the comparison drill pack (src/core/sifat-abc.ts). A pack screen with the five steps A to E, a screen
// per step (its card: the pattern, a picture, notes and slips, then Play and a link to the matching Lebih & Paling part), a
// five-item round (read, pick a picture, build, read, fix a slip) and a summary. Route #/sifat/ms/abc[/<step>].
// Steps open by chapter like the rest of Warna & Saiz (A at chapter 5, B to E at chapter 6; a teacher's device sees all).
// Practice only: nothing is written (no record, no mistake log, no review schedule).
import { followUp } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound } from '../core/fresh';
import { currentChapter } from '../core/progress';
import {
  ABC_CARD_EXTRA, ABC_CARDS, ABC_LINK, ABC_LINK16, ABC_STEP_CHAPTER, ABC_STEP_MS, ABC_STEPS, ABC_TER16, ABC_TER16_WORDS, abcMeaning, abcReading, abcRound,
  buildMatches, type AbcQuestion, type AbcShown, type AbcStep,
} from '../core/sifat-abc';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { readingBox } from './nombor';
import { abcPicture } from './sifat-pictures';
import { againClass, homeButton, leads, nextCard, partButton, passOn } from './next';
import { topBar } from './widgets';
import { actionFor, actionLine } from './action';

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
const meaningLine = (m: { en: string; ja: string }) => h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
const pic = (s: AbcShown, o: { small?: boolean; words?: boolean } = {}) => h('div', { class: 'kala-pic sifat-pic abc-pic' + (o.small ? '' : ' kala-pic-big') }, abcPicture(s, { small: o.small, words: o.words, names: !!o.words }));

/** The chapter this screen works at: the learner's, or every step on a teacher's device. */
export const abcChapter = (): number => (isTeacherMode() ? 99 : currentChapter());
export const abcOpen = (step: AbcStep, chapter = abcChapter()): boolean => ABC_STEP_CHAPTER[step] <= chapter;

export function renderAbc(root: HTMLElement, go: (r: string) => void, step?: string): void {
  stopSpeech();
  if (step && (ABC_STEPS as string[]).includes(step)) {
    if (!abcOpen(step as AbcStep)) return void history.replaceState(null, '', '#/sifat/ms/abc'), renderAbc(root, go);
    return renderStep(root, go, step as AbcStep);
  }
  const ch = abcChapter();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat abc' },
      topBar('🔤 ' + t('abc.title'), () => go('sifat/ms')),
      h('p', { class: 'lead' }, t('abc.lead')),
      getLang() === 'ja' ? h('p', { class: 'small muted' }, t('abc.ja_draft')) : null,
      h(
        'div',
        { class: 'list' },
        ABC_STEPS.map((s) => {
          const open = abcOpen(s, ch);
          return h(
            'button',
            { class: 'list-item nm-part-item abc-step-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-step': s, disabled: !open, onclick: () => open && go(`sifat/ms/abc/${s}`) },
            h('span', { class: 'li-title' }, h('b', null, s.toUpperCase() + '  '), h('span', { lang: 'ms' }, ABC_STEP_MS[s]), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + ABC_STEP_CHAPTER[s])),
            h('span', { class: 'muted small' }, open ? t('abc.step.' + s) : t('sifat.locked', { n: ABC_STEP_CHAPTER[s] })),
          );
        }),
      ),
    ),
  );
}

/** A step's card: the pattern, the example on its picture, the notes, and the slips (✗ wrong, ✓ right, why). */
export function abcCard(step: AbcStep): HTMLElement {
  const C = ABC_CARDS[step];
  const r = abcReading(C.example);
  const extra = ABC_CARD_EXTRA[step];
  const ter16 = step === 'e' && abcChapter() >= ABC_TER16;
  return h(
    'section',
    { class: 'card-box stack abc-card', 'data-step': step },
    h('h2', { class: 'h3' }, t('abc.card')),
    h('p', { class: 'abc-pattern', lang: 'ms' }, h('code', null, C.pattern)),
    pic(C.shown, { words: true }),
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, r.text), listen(r.text))),
    meaningLine(abcMeaning(C.example)),
    extra ? h('p', { class: 'abc-extra' }, h('b', { lang: 'ms' }, abcReading(extra).text), ' ', listen(abcReading(extra).text), h('span', { class: 'small muted' }, ' = ', meaningOf(abcMeaning(extra)))) : null,
    h('ul', { class: 'word-list abc-notes' }, Array.from({ length: C.notes }, (_, i) => h('li', null, t(`abc.${step}.note.${i + 1}`)))),
    C.slips.length
      ? h('div', { class: 'stack abc-slips' }, h('h3', null, t('abc.slips')), C.slips.map((s) => h('p', { class: 'small abc-slip', 'data-slip': s.note }, h('span', { class: 'abc-x' }, '✗ '), h('s', { lang: 'ms' }, s.text), ' → ', t('abc.slip.' + s.note))))
      : null,
    ter16
      ? h('div', { class: 'stack abc-ter16' }, h('h3', null, t('abc.ter16')), h('p', { class: 'small' }, ABC_TER16_WORDS.map((w, i) => [i ? ' · ' : '', h('b', { lang: 'ms' }, w.ms), ` (${getLang() === 'ja' ? w.ja : w.en})`])), h('a', { href: ABC_LINK16, class: 'abc-link16' }, t('abc.ter16.link')))
      : null,
  );
}

function renderStep(root: HTMLElement, go: (r: string) => void, step: AbcStep): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat abc', 'data-step': step },
      topBar(`🔤 ${step.toUpperCase()} · ${ABC_STEP_MS[step]}`, () => go('sifat/ms/abc')),
      h('p', { class: 'muted' }, t('abc.step.' + step)),
      abcCard(step),
      button(t('abc.play'), () => playRound(root, go, step), 'btn btn-primary btn-wide nm-play abc-play'),
      h('p', { class: 'small' }, h('a', { href: ABC_LINK[step], class: 'abc-more' }, t('abc.more.' + (step === 'a' ? 'a' : 'banding')))),
    ),
  );
}

function playRound(root: HTMLElement, go: (r: string) => void, step: AbcStep): void {
  const make = () => abcRound(step);
  const qs = freshRound(`sifat:abc:${step}`, make, (q) => q.reading.text);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean) => {
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (concept review, practice only: nothing saved).
      else followUp(qs, i, make, { idOf: (x) => x.reading.text, kindOf: (x) => x.dir, key: `sifat:abc:${step}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        pic(q.shown, { words: true }),
        readingBox(q.reading),
        meaningLine(q.meaning),
        ...(q.slips ? [h('div', { class: 'stack abc-fb-slips' }, q.slips.map((s) => h('p', { class: 'small abc-slip', 'data-slip': s.note }, h('span', { class: 'abc-x' }, '✗ '), h('s', { lang: 'ms' }, s.text), ' → ', t('abc.slip.' + s.note))))] : []),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round sifat abc abc-round', 'data-step': step, 'data-dir': q.dir },
        topBar(`🔤 ${step.toUpperCase()} · ${i + 1} / ${qs.length}`, () => renderStep(root, go, step)),
        actionLine(actionFor(q.dir, q.dir === 'pick'), t('abc.q.' + q.dir)),
        q.dir === 'pick' ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, q.reading.text), listen(q.reading.text)) : pic(q.shown),
        q.dir === 'build' ? builder(q, finish) : options(q, finish),
        feedback,
      ),
    );
  };
  const summary = () => {
    const at = ABC_STEPS[ABC_STEPS.indexOf(step) + 1];
    const nx = at && abcOpen(at) ? at : undefined;
    const onward = nx ? null : nextCard(go, { kind: 'abc', id: `abc:${step}`, chapter: ABC_STEP_CHAPTER[step] }, { quiet: !passOn(right, qs.length) });
    const main = leads(right, qs.length);
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala sifat abc' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h(
          'div',
          { class: 'stack' },
          nx ? partButton(t('abc.next', { s: nx.toUpperCase() }), () => go(`sifat/ms/abc/${nx}`), main, 'abc-next-step') : null,
          button(t('nm.again'), () => playRound(root, go, step), againClass(!main || !(nx || onward))),
          button(t('abc.back'), () => go('sifat/ms/abc'), 'btn btn-ghost btn-wide'),
          homeButton(go),
        ),
      ),
    );
  };
  next();
}

function options(q: AbcQuestion, finish: (ok: boolean) => void): HTMLElement {
  const pics = q.dir === 'pick';
  const list = h('div', { class: 'options nm-options' + (pics ? ' kala-options-pics sifat-options-pics' : '') });
  q.options.forEach((o, k) => {
    const b = h('button', { class: 'opt nm-opt kala-opt sifat-opt abc-opt', type: 'button', 'data-right': String(k === q.answer) }, typeof o === 'string' ? h('span', { lang: 'ms' }, o) : pic(o, { small: true })) as HTMLButtonElement;
    b.addEventListener('click', () => {
      list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      const ok = k === q.answer;
      b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
      if (!ok) list.children[q.answer].classList.add('opt-answer');
      classAnswer({ id: `abc:${q.step}:${q.reading.text}`, ok, text: q.reading.text, meaning: q.meaning, ...(typeof o === 'string' ? { answer: o } : {}) });
      finish(ok);
    });
    list.append(b);
  });
  return list;
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: AbcQuestion, finish: (ok: boolean) => void): HTMLElement {
  const bank = q.tiles!.map((w, k) => ({ w, k }));
  const built: typeof bank = [];
  let done = false;
  const answer = h('div', { class: 'tiles tiles-answer nm-built', role: 'group', 'aria-label': t('tiles.answer') });
  const bankRow = h('div', { class: 'tiles tiles-bank nm-bank' });
  const draw = () => {
    answer.replaceChildren(...built.map((b) => h('button', { class: 'tile tile-on', type: 'button', lang: 'ms', onclick: () => !done && (built.splice(built.indexOf(b), 1), bank.push(b), draw()) }, b.w)));
    bankRow.replaceChildren(...bank.map((b) => h('button', { class: 'tile nm-tile', type: 'button', lang: 'ms', onclick: () => !done && (bank.splice(bank.indexOf(b), 1), built.push(b), draw()) }, b.w)));
  };
  draw();
  const check = button(t('nm.check'), () => {
    if (done || !built.length) return;
    done = true;
    check.disabled = true;
    const ok = buildMatches(q, built.map((b) => b.w));
    answer.classList.add(ok ? 'nm-built-ok' : 'nm-built-no');
    classAnswer({ id: `abc:${q.step}:${q.reading.text}`, ok, text: q.reading.text, meaning: q.meaning, answer: built.map((b) => b.w).join(' ') });
    finish(ok);
  }, 'btn btn-primary btn-wide nm-check');
  return h('div', { class: 'stack nm-builder', 'data-answer': q.accept![0] }, answer, bankRow, h('div', { class: 'row' }, button(t('nm.clear'), () => !done && (bank.push(...built.splice(0)), draw()), 'btn btn-ghost'), check));
}
