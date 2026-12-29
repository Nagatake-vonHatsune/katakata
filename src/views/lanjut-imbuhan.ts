// Lanjutan › Imbuhan (#/lanjut/imbuhan[/<part>]): one trainer per main Malay affix (src/core/imbuhan.ts). A part list, then each
// part's card (how the affix works, the meN- sound-change table where it applies, and its words with their roots and ledger
// meanings) and an eight-question round. The wrong spellings in a spelling question are shown only as options, crossed out once
// answered, and never spoken. Practice only: nothing is written.
import { followUp } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound } from '../core/fresh';
import { IMB, IMB_PARTS, IMB_PART_MS, imbMeaning, imbRound, meaningOf, type ImbItem, type ImbPart, type ImbQuestion } from '../core/imbuhan';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { ladderLinks } from './konsep';
import { againClass, homeButton, leads, partButton } from './next';
import { topBar } from './widgets';
import { actionLine } from './action';

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const two = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
const gloss = (w: string) => two(meaningOf(w));
const ms = (s: string) => h('span', { lang: 'ms' }, s);

export const isImbPart = (s?: string): s is ImbPart => !!s && (IMB_PARTS as string[]).includes(s);

export function renderImbuhan(root: HTMLElement, go: (r: string) => void, sub?: string): void {
  if (isImbPart(sub)) return renderPart(root, go, sub);
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut imbuhan' },
      topBar('🔧 Imbuhan', () => go('lanjut')),
      h('p', { class: 'lead' }, t('imb.lead')),
      getLang() === 'ja' ? h('p', { class: 'small muted' }, t('lanjut.ja_draft')) : null,
      h(
        'div',
        { class: 'list' },
        IMB_PARTS.map((p) =>
          h(
            'button',
            { class: 'list-item nm-part-item imb-part-item', type: 'button', 'data-imb': p, onclick: () => go(`lanjut/imbuhan/${p}`) },
            h('span', { class: 'li-title' }, h('b', { lang: 'ms' }, IMB_PART_MS[p])),
            h('span', { class: 'muted small' }, t('imb.part.' + p)),
          ),
        ),
      ),
      ladderLinks('imbuhan'),
    ),
  );
}

/** One word on a part's card: the word (with listen), its root when there is one, and its ledger meaning. */
function wordRow(x: ImbItem): HTMLElement {
  return h(
    'li',
    { class: 'imb-word', 'data-form': x.form },
    h('b', { lang: 'ms' }, x.form),
    ' ',
    listen(x.form),
    x.base ? h('span', { class: 'small muted imb-base' }, ' ← ', ms(x.base)) : null,
    h('span', { class: 'small imb-gloss' }, ' = ', gloss(x.form)),
  );
}

function partCard(p: ImbPart): HTMLElement {
  const P = IMB[p];
  return h(
    'section',
    { class: 'card-box stack imb-card' },
    h('div', { class: 'stack imb-notes' }, P.notes.map((n) => h('p', { class: 'small imb-note' }, '💡 ', two(n)))),
    P.table
      ? h(
          'div',
          { class: 'imb-table' },
          h('p', { class: 'small' }, h('b', null, t('imb.table'))),
          h('ul', { class: 'small imb-rules' }, P.table.map((r) => h('li', null, two(r.rule), ': ', ms(r.ex)))),
        )
      : null,
    p === 'akar'
      ? h('ul', { class: 'imb-families' }, P.families!.map((f) => h('li', { class: 'imb-family' }, f.map((w, k) => [k ? ' · ' : '', h('b', { lang: 'ms' }, w), h('span', { class: 'small muted' }, ' (' + gloss(w) + ')')]).flat())))
      : h('div', null, h('p', { class: 'small' }, h('b', null, t('imb.words'))), h('ul', { class: 'imb-words' }, P.items.map(wordRow))),
  );
}

function renderPart(root: HTMLElement, go: (r: string) => void, p: ImbPart): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala lanjut imbuhan', 'data-imb': p },
      topBar('🔧 ' + IMB_PART_MS[p], () => go('lanjut/imbuhan')),
      h('p', { class: 'muted small' }, t('imb.part.' + p)),
      button(t('imb.play'), () => playRound(root, go, p), 'btn btn-primary btn-wide nm-play imb-play'),
      partCard(p),
      // di-: the spelling (dimasak joined, di rumah apart) has its own trainer in Jangan Silap! › Di & di- D.
      p === 'di' ? h('p', { class: 'small' }, h('a', { href: '#/silap/ms/di/d', class: 'imb-silap' }, t('imb.silap_di'))) : null,
      button(t('imb.play'), () => playRound(root, go, p), 'btn btn-primary btn-wide nm-play imb-play'),
    ),
  );
}

export const optionText = (q: ImbQuestion, o: string) => (q.dir === 'meaning' ? imbMeaning(o, getLang()) : q.dir === 'sort' ? t(`imb.sort.${q.part}.${o}`) : o);

export function prompt(q: ImbQuestion): HTMLElement {
  const x = q.item;
  if (q.dir === 'form') return h('div', { class: 'nm-ms-prompt imb-form-prompt' }, h('b', { lang: 'ms' }, IMB_PART_MS[q.part] + ' + ' + x.base), h('p', { class: 'small muted' }, '= ', gloss(x.form)));
  if (q.dir === 'root') return h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, x.form), listen(x.form));
  if (q.dir === 'meaning' || q.dir === 'sort')
    return h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, x.form), listen(x.form), q.dir === 'sort' ? h('p', { class: 'small muted' }, '= ', gloss(x.form)) : null);
  if (q.dir === 'cloze') return h('div', { class: 'nm-ms-prompt imb-cloze' }, h('b', { lang: 'ms' }, q.sentence!.ms), h('p', { class: 'small muted' }, two(q.sentence!)));
  return h('div', { class: 'nm-ms-prompt imb-meaning-prompt' }, h('b', null, gloss(x.form)));
}

/** After an answer: the right word with its root and meaning (or the whole sentence for di-), never a wrong spelling. */
function answerCard(q: ImbQuestion): HTMLElement {
  const x = q.item;
  if (q.dir === 'cloze') {
    const s = q.sentence!;
    const full = s.ms.replace('_____', s.answer === 'me' ? s.me : s.di);
    return h('section', { class: 'card-box stack imb-answer' }, h('p', null, ms(full), ' ', listen(full)), h('p', { class: 'small muted' }, two(s)));
  }
  return h(
    'section',
    { class: 'card-box stack imb-answer' },
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, x.form), listen(x.form))),
    x.base ? h('p', { class: 'small muted' }, ms(x.base), ' → ', ms(x.form)) : null,
    h('p', { class: 'small' }, '= ', gloss(x.form)),
    q.dir === 'sort' ? h('p', { class: 'small imb-sort-answer' }, t(`imb.sort.${q.part}.${x.sort}`)) : null,
  );
}

function playRound(root: HTMLElement, go: (r: string) => void, p: ImbPart): void {
  const make = () => imbRound(p);
  const qs = freshRound(`lanjut:imbuhan:${p}`, make, (q) => `${q.dir}:${q.item.form}`);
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
      else followUp(qs, i, make, { idOf: (x) => x.item.form, kindOf: (x) => x.dir, key: `lanjut:imbuhan:${p}`, runIdOf: (x) => `${x.dir}:${x.item.form}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        ...(q.dir === 'form' ? [h('p', { class: 'small muted imb-not-words' }, t('imb.not_words'))] : []),
        answerCard(q),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    const instruction = q.dir === 'form' ? t('imb.q.form', { p: IMB_PART_MS[q.part] }) : q.dir === 'pick' && q.part === 'akar' ? t('imb.q.family') : t('imb.q.' + q.dir);
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round lanjut imbuhan imb-round', 'data-imb': p, 'data-dir': q.dir },
        topBar(`🔧 ${IMB_PART_MS[p]} · ${i + 1} / ${qs.length}`, () => renderPart(root, go, p)),
        actionLine(q.dir === 'cloze' ? 'gap' : 'pick', instruction),
        prompt(q),
        options(q, finish),
        feedback,
      ),
    );
  };
  const summary = () => {
    const nx = IMB_PARTS[IMB_PARTS.indexOf(p) + 1];
    const main = leads(right, qs.length);
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala lanjut imbuhan' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        h(
          'div',
          { class: 'stack' },
          partButton(nx ? t('imb.next', { s: IMB_PART_MS[nx] }) : t('next.on_to', { s: 'Kata majmuk' }), () => go(nx ? `lanjut/imbuhan/${nx}` : 'lanjut/majmuk'), main, nx ? 'imb-next-part' : 'next-on'),
          button(t('nm.again'), () => playRound(root, go, p), againClass(!main)),
          button(t('imb.back'), () => go('lanjut/imbuhan'), 'btn btn-ghost btn-wide'),
          homeButton(go),
        ),
      ),
    );
  };
  next();
}

function options(q: ImbQuestion, finish: (ok: boolean) => void): HTMLElement {
  const isMs = q.dir !== 'meaning' && q.dir !== 'sort';
  const list = h('div', { class: 'options nm-options imb-options' });
  q.options.forEach((o, k) => {
    const wrongSpelling = !!q.wrong?.includes(o);
    const b = h(
      'button',
      { class: 'opt nm-opt imb-opt', type: 'button', 'data-right': String(k === q.answer), 'data-wrong-spelling': String(wrongSpelling) },
      h('span', isMs ? { lang: 'ms' } : null, optionText(q, o)),
    ) as HTMLButtonElement;
    b.addEventListener('click', () => {
      list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      const ok = k === q.answer;
      b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
      if (!ok) list.children[q.answer].classList.add('opt-answer');
      list.querySelectorAll('[data-wrong-spelling="true"]').forEach((x) => x.classList.add('imb-struck'));
      classAnswer({ id: `imbuhan:${q.part}:${q.sentence?.ms ?? q.item.form}`, ok, text: q.sentence?.ms ?? q.item.form, meaning: q.sentence ? { en: q.sentence.en, ja: q.sentence.ja } : { en: imbMeaning(q.item.form, 'en'), ja: imbMeaning(q.item.form, 'ja') }, answer: optionText(q, o), ...(q.dir === 'cloze' || q.dir === 'sort' || q.dir === 'root' ? { right: optionText(q, q.options[q.answer]) } : {}) });
      finish(ok);
    });
    list.append(b);
  });
  return list;
}

/** For the lesson booklet (src/views/booklet.ts): the question's prompt and an option's words, as the round shows them. */
export { prompt as imbPrompt, optionText as imbOptionText };
