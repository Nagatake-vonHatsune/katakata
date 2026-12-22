// Jangan Silap! (src/core/silap.ts): the Malay trouble-spot trainers. A hub with the five packs, a screen per pack (its steps),
// a screen per step (its card: the pattern, an example, notes and the common slips, then Play and a link to more practice), a
// five-item round (read, fill the gap, build, fix a slip; the pronoun steps start with the gap) and a summary.
// Route #/silap/ms[/<pack>[/<step>]]. Steps open by chapter (a teacher's device sees all). Practice only: nothing is written.
import { followUp } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound } from '../core/fresh';
import { currentChapter } from '../core/progress';
import {
  SILAP_PACK_ICON, SILAP_PACK_MS, SILAP_PACKS, buildMatches, exampleItem, fillGap, itemId, packChapter, packSteps, silapRound, silapStep,
  type Meaning, type SilapItem, type SilapOption, type SilapPackId, type SilapQuestion, type SilapStep,
} from '../core/silap';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import { button, h, mount } from '../core/ui';
import { lanjutOpen } from './lanjut';
import { topBar } from './widgets';
import { actionFor, actionLine } from './action';

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const meaningOf = (m: Meaning) => (getLang() === 'ja' ? m.ja : m.en);
const meaningLine = (m: Meaning) => h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
const ctxLine = (it: SilapItem) => (it.ctx ? h('p', { class: 'silap-ctx' }, '📍 ', meaningOf(it.ctx)) : null);
const askLine = (it: SilapItem) => (it.ask ? h('div', { class: 'nm-ms-prompt silap-ask' }, h('span', null, '💬 '), h('b', { lang: 'ms' }, it.ask), listen(it.ask)) : null);
const slipNote = (note: string, w: string) => t('silap.slip.' + note, { w: w || t('silap.none') });
const slipLine = (s: { w: string; note: string }, shown = s.w) =>
  h('p', { class: 'small abc-slip silap-slip', 'data-slip': s.note }, h('span', { class: 'abc-x' }, '✗ '), h('s', { lang: 'ms' }, shown), ' → ', slipNote(s.note, s.w));
const stepTitle = (s: SilapStep) => `${s.id.toUpperCase()} · ${s.ms}`;

/** The chapter this screen works at: the learner's, or everything on a teacher's device. */
export const silapChapter = (): number => (isTeacherMode() ? 99 : currentChapter());

export function renderSilap(root: HTMLElement, go: (r: string) => void, _lang?: string, pack?: string, step?: string): void {
  stopSpeech();
  const ch = silapChapter();
  if (pack && (SILAP_PACKS as string[]).includes(pack)) {
    const p = pack as SilapPackId;
    const st = step ? silapStep(p, step) : undefined;
    if (st && st.chapter <= ch) return renderStep(root, go, st);
    if (step) history.replaceState(null, '', `#/silap/ms/${p}`);
    if (packChapter(p) > ch) return void history.replaceState(null, '', '#/silap/ms'), renderSilap(root, go);
    return renderPack(root, go, p);
  }
  if (pack) history.replaceState(null, '', '#/silap/ms');
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat silap' },
      topBar('🛟 ' + t('silap.title'), () => go('')),
      h('p', { class: 'lead' }, t('silap.lead')),
      getLang() === 'ja' ? h('p', { class: 'small muted' }, t('abc.ja_draft')) : null,
      h(
        'div',
        { class: 'list' },
        SILAP_PACKS.map((p) => {
          const open = packChapter(p) <= ch;
          return h(
            'button',
            { class: 'list-item nm-part-item silap-pack-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-pack': p, disabled: !open, onclick: () => open && go(`silap/ms/${p}`) },
            h('span', { class: 'li-title' }, SILAP_PACK_ICON[p] + ' ', h('span', { lang: 'ms' }, SILAP_PACK_MS[p]), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + packChapter(p))),
            h('span', { class: 'muted small' }, open ? t('silap.pack.' + p) : t('sifat.locked', { n: packChapter(p) })),
          );
        }),
      ),
    ),
  );
}

function renderPack(root: HTMLElement, go: (r: string) => void, p: SilapPackId): void {
  const ch = silapChapter();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat silap', 'data-pack': p },
      topBar(`${SILAP_PACK_ICON[p]} ${SILAP_PACK_MS[p]}`, () => go('silap/ms')),
      h('p', { class: 'lead' }, t('silap.pack.' + p)),
      h(
        'div',
        { class: 'list' },
        packSteps(p).map((s) => {
          const open = s.chapter <= ch;
          return h(
            'button',
            { class: 'list-item nm-part-item silap-step-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-step': s.id, disabled: !open, onclick: () => open && go(`silap/ms/${p}/${s.id}`) },
            h('span', { class: 'li-title' }, h('b', null, s.id.toUpperCase() + '  '), h('span', { lang: 'ms' }, s.ms), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + s.chapter)),
            h('span', { class: 'muted small' }, open ? t(`silap.${p}.${s.id}`) : t('sifat.locked', { n: s.chapter })),
          );
        }),
      ),
    ),
  );
}

/** A step's card: the pattern, the example (with its situation), the notes and the example's slips. */
export function silapCard(step: SilapStep): HTMLElement {
  const ex = exampleItem(step);
  return h(
    'section',
    { class: 'card-box stack abc-card silap-card', 'data-pack': step.pack, 'data-step': step.id },
    h('h3', null, t('abc.card')),
    h('p', { class: 'abc-pattern', lang: 'ms' }, h('code', null, step.pattern)),
    ctxLine(ex),
    askLine(ex),
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, ex.ms), listen(ex.ms))),
    meaningLine(ex),
    h('ul', { class: 'word-list abc-notes' }, Array.from({ length: step.notes }, (_, i) => h('li', null, t(`silap.${step.pack}.${step.id}.note.${i + 1}`)))),
    h('div', { class: 'stack abc-slips' }, h('h4', null, t('abc.slips')), ex.slips.map((s) => slipLine(s))),
  );
}

function renderStep(root: HTMLElement, go: (r: string) => void, step: SilapStep): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat silap', 'data-pack': step.pack, 'data-step': step.id },
      topBar(`${SILAP_PACK_ICON[step.pack]} ${stepTitle(step)}`, () => go(`silap/ms/${step.pack}`)),
      h('p', { class: 'muted' }, t(`silap.${step.pack}.${step.id}`)),
      silapCard(step),
      button(t('abc.play'), () => playRound(root, go, step), 'btn btn-primary btn-wide nm-play silap-play'),
      // A link into Lanjutan (opens at chapter 17) shows only once Lanjutan is open, so it never leads to a locked page.
      step.link && (!step.link.startsWith('#/lanjut') || lanjutOpen()) ? h('p', { class: 'small' }, h('a', { href: step.link, class: 'silap-more' }, t(step.linkLabel ?? 'silap.more'))) : null,
    ),
  );
}

function playRound(root: HTMLElement, go: (r: string) => void, step: SilapStep): void {
  const make = () => silapRound(step);
  const qs = freshRound(`silap:${step.pack}:${step.id}`, make, (q) => itemId(q.item));
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const it = q.item;
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean, chosen?: SilapOption) => {
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (concept review, practice only: nothing saved).
      else followUp(qs, i, make, { idOf: (x) => itemId(x.item), kindOf: (x) => x.dir, key: `silap:${step.pack}:${step.id}` });
      const notes: Array<{ w: string; note: string; shown: string }> = [];
      if (q.dir === 'fix') for (const o of q.options) if (o.note) notes.push({ w: o.w!, note: o.note, shown: o.ms! });
      if (q.dir === 'gap' && chosen?.note) notes.push({ w: chosen.w!, note: chosen.note, shown: fillGap(it, chosen.w!) });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: 'ms' }, it.ms), listen(it.ms))),
        meaningLine(it),
        ...(it.alts?.length ? [h('p', { class: 'small muted silap-alts' }, t('silap.also'), ' ', it.alts.map((a, k) => [k ? ' · ' : '', h('span', { lang: 'ms' }, a)]))] : []),
        ...(notes.length ? [h('div', { class: 'stack abc-fb-slips' }, notes.map((n) => slipLine(n, n.shown)))] : []),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round sifat silap silap-round', 'data-pack': step.pack, 'data-step': step.id, 'data-dir': q.dir },
        topBar(`${SILAP_PACK_ICON[step.pack]} ${step.id.toUpperCase()} · ${i + 1} / ${qs.length}`, () => renderStep(root, go, step)),
        actionLine(actionFor(q.dir, false, false), t('silap.q.' + q.dir)),
        ctxLine(it),
        askLine(it),
        q.dir === 'read'
          ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, it.ms), listen(it.ms))
          : h('p', { class: 'silap-meaning' }, h('b', null, meaningOf(it))),
        q.dir === 'gap' ? h('p', { class: 'nm-ms-prompt silap-gap', lang: 'ms' }, it.gap.pre, h('span', { class: 'silap-blank' }, '＿＿＿'), it.gap.post) : null,
        q.dir === 'build' ? builder(q, finish) : options(q, finish),
        feedback,
      ),
    );
  };
  const summary = () => {
    const steps = packSteps(step.pack);
    const nx = steps[steps.indexOf(step) + 1];
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala sifat silap' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        h(
          'div',
          { class: 'stack' },
          button(t('nm.again'), () => playRound(root, go, step), 'btn btn-primary btn-wide'),
          nx && nx.chapter <= silapChapter() ? button(t('abc.next', { s: nx.id.toUpperCase() }), () => go(`silap/ms/${step.pack}/${nx.id}`), 'btn btn-ghost btn-wide silap-next-step') : null,
          button(t('silap.back'), () => go(`silap/ms/${step.pack}`), 'btn btn-ghost btn-wide'),
        ),
      ),
    );
  };
  next();
}

function optionLabel(q: SilapQuestion, o: SilapOption): HTMLElement {
  if (q.dir === 'read') return h('span', null, meaningOf(o.meaning!));
  if (q.dir === 'gap') return o.w ? h('span', { lang: 'ms' }, q.item.gap.pre ? o.w : o.w[0].toUpperCase() + o.w.slice(1)) : h('span', { class: 'muted' }, t('silap.none'));
  return h('span', { lang: 'ms' }, o.ms!);
}

function options(q: SilapQuestion, finish: (ok: boolean, chosen?: SilapOption) => void): HTMLElement {
  const list = h('div', { class: 'options nm-options' });
  q.options.forEach((o, k) => {
    const b = h('button', { class: 'opt nm-opt kala-opt silap-opt', type: 'button', 'data-right': String(k === q.answer) }, optionLabel(q, o)) as HTMLButtonElement;
    b.addEventListener('click', () => {
      list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
      const ok = k === q.answer;
      b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
      if (!ok) list.children[q.answer].classList.add('opt-answer');
      finish(ok, o);
    });
    list.append(b);
  });
  return list;
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: SilapQuestion, finish: (ok: boolean) => void): HTMLElement {
  const bank = q.tiles!.map((w, k) => ({ w, k }));
  const built: typeof bank = [];
  let done = false;
  const answer = h('div', { class: 'tiles tiles-answer nm-built', 'aria-label': 'answer' });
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
    finish(ok);
  }, 'btn btn-primary btn-wide nm-check');
  return h('div', { class: 'stack nm-builder', 'data-answer': q.accept![0] }, answer, bankRow, h('div', { class: 'row' }, button(t('nm.clear'), () => !done && (bank.push(...built.splice(0)), draw()), 'btn btn-ghost'), check));
}
