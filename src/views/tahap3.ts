// Tahap 3 (#/tahap3): Stage 3, the step up after the chapters and Lanjutan (src/core/tahap3.ts). A hub of six units; a unit
// (#/tahap3/<n>) has Kata baharu (#/tahap3/<n>/kata: the ten words, then an eight-question round), Bacaan & dengar
// (#/tahap3/<n>/bacaan: the passage screen of Bacaan) and Laras bahasa (#/tahap3/<n>/laras: spoken and formal Malay side by
// side, then a round). Opens with Lanjutan at chapter 17 (a teacher's device sees it at once). Practice only: nothing is
// written (no record, no mistake log, no review schedule).
import { followUp } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound } from '../core/fresh';
import { UNITS, blankOf, larasRound, meaningIn, unitOf, wordRound, type LarasQuestion, type TLaras, type TUnit, type TWord, type WordQuestion } from '../core/tahap3';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { renderPassage } from './bacaan';
import { LANJUT_CHAPTER, lanjutOpen } from './lanjut';
import { againClass, homeButton, leads, nextCard, partButton, passOn } from './next';
import { topBar } from './widgets';
import { actionLine } from './action';
import { ladderLinks } from './konsep';

/** Tahap 3 opens with Lanjutan (chapter 17). */
export const TAHAP3_CHAPTER = LANJUT_CHAPTER;
export const tahap3Open = lanjutOpen;

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const two = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
/** A unit's title in the interface language, under the Malay (none in the Malay interface). */
const titleLine = (u: TUnit) => (getLang() === 'ms' ? null : h('span', { class: 'muted small' }, two(u.title)));
const unitName = (u: TUnit) => `${u.emoji} Bab ${u.unit} · ${u.title.ms}`;

export function renderTahap3(root: HTMLElement, go: (r: string) => void, arg?: string, sub?: string): void {
  stopSpeech();
  const u = arg ? unitOf(Number(arg)) : undefined;
  if (!tahap3Open() || !u) return hub(root, go);
  if (sub === 'kata') return renderWords(root, go, u);
  if (sub === 'bacaan') return renderPassage(root, go, u.passage, `tahap3/${u.unit}`, `tahap3:${u.unit}:bacaan`, undefined, undefined, () => onwardButton(go, u, 'bacaan', true));
  if (sub === 'laras') return renderLaras(root, go, u);
  return renderUnit(root, go, u);
}

function hub(root: HTMLElement, go: (r: string) => void): void {
  const open = tahap3Open();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut tahap3' },
      topBar('🎓 ' + t('tahap3.title'), () => go('')),
      h('p', { class: 'lead' }, t('tahap3.lead')),
      open ? null : h('p', { class: 'card-box lanjut-locked tahap3-locked' }, t('tahap3.locked', { n: TAHAP3_CHAPTER })),
      getLang() === 'ja' ? h('p', { class: 'small muted' }, t('lanjut.ja_draft')) : null,
      h(
        'div',
        { class: 'list' },
        UNITS.map((u) =>
          h(
            'button',
            { class: 'list-item nm-part-item tahap3-unit' + (open ? '' : ' sifat-locked'), type: 'button', 'data-unit': String(u.unit), disabled: !open, onclick: () => open && go(`tahap3/${u.unit}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, u.emoji + ' '), 'Bab ' + u.unit + ' · ', h('span', { lang: 'ms' }, u.title.ms)),
            open ? titleLine(u) : h('span', { class: 'muted small' }, t('sifat.locked', { n: TAHAP3_CHAPTER })),
          ),
        ),
      ),
      h('p', { class: 'small muted' }, t('lanjut.practice_only')),
      open ? ladderLinks('tahap3') : null,
    ),
  );
}

function renderUnit(root: HTMLElement, go: (r: string) => void, u: TUnit): void {
  const part = (key: string, icon: string, ms: string, subKey: string) =>
    h(
      'button',
      { class: 'list-item nm-part-item tahap3-part', type: 'button', 'data-part': key, onclick: () => go(`tahap3/${u.unit}/${key}`) },
      h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, icon + ' '), h('span', { lang: 'ms' }, ms)),
      h('span', { class: 'muted small' }, t(subKey)),
    );
  const next = unitOf(u.unit + 1);
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut tahap3 tahap3-unit-screen', 'data-unit': String(u.unit) },
      topBar(unitName(u), () => go('tahap3')),
      titleLine(u) ? h('p', { class: 'muted' }, two(u.title)) : null,
      h('p', { class: 'lead' }, two(u.focus)),
      h(
        'div',
        { class: 'list' },
        part('kata', '📇', 'Kata baharu', 'tahap3.kata.sub'),
        part('bacaan', '📖', 'Bacaan & dengar', 'tahap3.bacaan.sub'),
        part('laras', '🎚️', 'Laras bahasa', 'tahap3.laras.sub'),
      ),
      next ? button(t('tahap3.next', { s: `Bab ${next.unit} · ${next.title.ms}` }), () => go(`tahap3/${next.unit}`), 'btn btn-ghost btn-wide tahap3-next') : null,
      h('p', { class: 'small muted' }, t('lanjut.practice_only')),
    ),
  );
}

// ---- Kata baharu ----

/** One word on the unit's list: the word, its meaning, the example (with its translation) and the note. */
export function wordCard(w: TWord): HTMLElement {
  return h(
    'section',
    { class: 'card-box stack simp-card tahap3-card' },
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, w.ms), listen(w.ms))),
    h('p', { class: 'simp-meaning' }, '= ', two(w.meaning)),
    h('p', { class: 'small simp-example' }, h('span', { lang: 'ms' }, w.example.ms), ' ', listen(w.example.ms)),
    getLang() === 'ms' ? null : h('p', { class: 'small muted simp-example-tr' }, two(w.example)),
    w.note ? h('p', { class: 'small simp-note' }, '💡 ', two(w.note)) : null,
  );
}

function renderWords(root: HTMLElement, go: (r: string) => void, u: TUnit): void {
  const play = () => button(t('simp.play'), () => playWords(root, go, u), 'btn btn-primary btn-wide nm-play tahap3-play');
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut tahap3 tahap3-kata', 'data-unit': String(u.unit) },
      topBar(`📇 Kata baharu · Bab ${u.unit}`, () => go(`tahap3/${u.unit}`)),
      h('p', { class: 'lead' }, t('tahap3.kata.lead')),
      play(),
      h('div', { class: 'stack simp-cards' }, u.words.map(wordCard)),
      play(),
    ),
  );
}

function playWords(root: HTMLElement, go: (r: string) => void, u: TUnit): void {
  const make = () => wordRound(u);
  const qs = freshRound(`tahap3:${u.unit}:kata`, make, (q) => `${q.dir}:${q.word.ms}`);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary(root, go, u, right, qs.length, () => playWords(root, go, u), `tahap3/${u.unit}/kata`);
    const q = qs[i];
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean) => {
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (concept review, practice only: nothing saved).
      else followUp(qs, i, make, { idOf: (x) => x.word.ms, kindOf: (x) => x.dir, key: `tahap3:${u.unit}:kata`, runIdOf: (x) => `${x.dir}:${x.word.ms}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        wordCard(q.word),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    const prompt =
      q.dir === 'meaning'
        ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, q.word.ms), listen(q.word.ms))
        : q.dir === 'pick'
          ? h('div', { class: 'nm-ms-prompt simp-meaning-prompt' }, h('b', null, two(q.word.meaning)))
          : h('div', { class: 'nm-ms-prompt simp-blank' }, h('b', { lang: 'ms' }, blankOf(q.word)), getLang() === 'ms' ? null : h('p', { class: 'small muted' }, two(q.word.example)));
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round lanjut tahap3 tahap3-round', 'data-unit': String(u.unit), 'data-dir': q.dir },
        topBar(`📇 Bab ${u.unit} · ${i + 1} / ${qs.length}`, () => renderWords(root, go, u)),
        actionLine(q.dir === 'use' ? 'gap' : 'pick', t('tahap3.q.' + q.dir)),
        prompt,
        options(q, (o) => (q.dir === 'meaning' ? meaningIn(u, o, getLang()) : o), q.dir !== 'meaning', finish),
        feedback,
      ),
    );
  };
  next();
}

// ---- Laras bahasa ----

function pairCard(l: TLaras): HTMLElement {
  return h(
    'section',
    { class: 'card-box stack tahap3-pair' },
    h('p', { class: 'small' }, h('span', { class: 'kala-chip' }, '💬 ' + t('tahap3.laras.spoken')), ' ', h('span', { lang: 'ms' }, l.casual)),
    h('p', { class: 'small' }, h('span', { class: 'kala-chip kala-chip-ch' }, '📝 ' + t('tahap3.laras.formal')), ' ', h('b', { lang: 'ms' }, l.formal), ' ', listen(l.formal)),
    getLang() === 'ms' ? null : h('p', { class: 'small muted' }, getLang() === 'ja' ? l.ja : l.en),
  );
}

function renderLaras(root: HTMLElement, go: (r: string) => void, u: TUnit): void {
  const play = () => button(t('simp.play'), () => playLaras(root, go, u), 'btn btn-primary btn-wide nm-play tahap3-play');
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut tahap3 tahap3-laras', 'data-unit': String(u.unit) },
      topBar(`🎚️ Laras bahasa · Bab ${u.unit}`, () => go(`tahap3/${u.unit}`)),
      h('p', { class: 'lead' }, t('tahap3.laras.lead')),
      play(),
      h('div', { class: 'stack' }, u.laras.map(pairCard)),
      play(),
    ),
  );
}

function playLaras(root: HTMLElement, go: (r: string) => void, u: TUnit): void {
  const make = () => larasRound(u);
  const qs = freshRound(`tahap3:${u.unit}:laras`, make, (q) => `${q.dir}:${q.item.casual}`);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary(root, go, u, right, qs.length, () => playLaras(root, go, u), `tahap3/${u.unit}/laras`);
    const q = qs[i];
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean) => {
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (concept review, practice only: nothing saved).
      else followUp(qs, i, make, { idOf: (x) => x.item.casual, kindOf: (x) => x.dir, key: `tahap3:${u.unit}:laras`, runIdOf: (x) => `${x.dir}:${x.item.casual}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        ...(q.dir === 'spot' ? [h('p', { class: 'small' }, t('tahap3.laras.spoken_are', { w: q.item.casual_words.join(', ') }))] : []),
        pairCard(q.item),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round lanjut tahap3 tahap3-round', 'data-unit': String(u.unit), 'data-dir': q.dir },
        topBar(`🎚️ Bab ${u.unit} · ${i + 1} / ${qs.length}`, () => renderLaras(root, go, u)),
        actionLine('pick', t('tahap3.q.' + q.dir)),
        h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, q.item.casual), listen(q.item.casual)),
        options(q, (o) => o, true, finish),
        feedback,
      ),
    );
  };
  next();
}

// ---- shared ----

function options(q: WordQuestion | LarasQuestion, label: (o: string) => string, ms: boolean, finish: (ok: boolean) => void): HTMLElement {
  const list = h('div', { class: 'options nm-options simp-options tahap3-options' });
  q.options.forEach((o, k) => {
    const b = h('button', { class: 'opt nm-opt simp-opt tahap3-opt', type: 'button', 'data-right': String(k === q.answer) }, h('span', ms ? { lang: 'ms' } : null, label(o))) as HTMLButtonElement;
    b.addEventListener('click', () => {
      list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      const ok = k === q.answer;
      b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
      if (!ok) list.children[q.answer].classList.add('opt-answer');
      if ('word' in q) classAnswer({ id: `tahap3:${q.unit}:${q.word.ms}`, ok, text: q.word.ms, meaning: q.word.meaning, answer: label(o) });
      else classAnswer({ id: `tahap3:${q.unit}:${q.dir}:${q.item.formal}`, ok, text: q.dir === 'spot' ? q.item.casual : q.item.formal, meaning: { en: q.item.en, ja: q.item.ja }, answer: label(o), ...(q.dir === 'spot' ? { right: q.options[q.answer] } : {}) });
      finish(ok);
    });
    list.append(b);
  });
  return list;
}

/** The unit's next part (words, text, spoken and formal), then the next unit; null after the last. */
function onwardButton(go: (r: string) => void, u: TUnit, part: 'kata' | 'bacaan' | 'laras', main: boolean): HTMLElement | null {
  if (part === 'kata') return partButton(t('next.on_to', { s: 'Bacaan & dengar' }), () => go(`tahap3/${u.unit}/bacaan`), main, 'tahap3-on');
  if (part === 'bacaan') return partButton(t('next.on_to', { s: 'Laras bahasa' }), () => go(`tahap3/${u.unit}/laras`), main, 'tahap3-on');
  const next = unitOf(u.unit + 1);
  return next ? partButton(t('tahap3.next', { s: `Bab ${next.unit} · ${next.title.ms}` }), () => go(`tahap3/${next.unit}`), main, 'tahap3-on') : null;
}

function summary(root: HTMLElement, go: (r: string) => void, u: TUnit, right: number, of: number, again: () => void, back: string): void {
  const main = leads(right, of);
  const part = onwardButton(go, u, back.endsWith('/kata') ? 'kata' : 'laras', main);
  const onward = part ? null : nextCard(go, { kind: 'tahap3' }, { quiet: !passOn(right, of) });
  mount(
    root,
    h(
      'div',
      { class: 'screen summary nm kala lanjut tahap3 tahap3-summary' },
      h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
      h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: of })),
      onward,
      h(
        'div',
        { class: 'stack' },
        part,
        button(t('nm.again'), again, againClass(!main || !(part || onward))),
        button(t('tahap3.back_list'), () => go(back), 'btn btn-ghost btn-wide'),
        button(t('tahap3.back_unit', { s: `Bab ${u.unit}` }), () => go(`tahap3/${u.unit}`), 'btn btn-ghost btn-wide tahap3-back-unit'),
        homeButton(go),
      ),
    ),
  );
}
