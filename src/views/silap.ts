// Jangan Silap! (src/core/silap.ts): the Malay trouble-spot trainers. A hub with the five packs, a screen per pack (its steps),
// a screen per step (its card: the pattern, an example, notes and the common slips, then Play and a link to more practice), a
// five-item round (read, fill the gap, build, fix a slip; the pronoun steps start with the gap; later runs bring other kinds in, roundsOf in silap.ts) and a summary.
// Route #/silap/ms[/<pack>[/<step>]]. Steps open by chapter (a teacher's device sees all). A miss goes to concept review; nothing else is recorded.
import { classOnlyAnswer } from '../core/classlog';
import { conceptOf, followUp, recordAnswer, reviewRound } from '../core/review';
import { getLang, t } from '../core/i18n';
import { freshRound, recentRuns } from '../core/fresh';
import type { Course } from '../core/course';
import { currentChapter } from '../core/progress';
import {
  SILAP_PACK_ICON, SILAP_PACK_MS, SILAP_PACKS, buildMatches, exampleItem, fillGap, itemId, packChapter, packSteps, silapItem, silapRound, silapStep,
  type Meaning, type SilapItem, type SilapOption, type SilapPackId, type SilapQuestion, type SilapStep,
} from '../core/silap';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import { button, h, mount } from '../core/ui';
import { lanjutOpen } from './lanjut';
import { lessonOpen } from './lesson';
import { againClass, homeButton, ideaId, leads, nextCard, noteDone, ofIdea, partButton, passOn } from './next';
import { topBar } from './widgets';
import { actionFor, actionLine } from './action';

/** What the screens need to know about a set of packs: Jangan Silap! (Malay) below, a course's own drills in src/views/latihan.ts. */
export interface SilapTrainer {
  /** The language of the sentences (their `lang` attribute; the voice follows the course on screen). */
  lang: Course;
  /** The address of the hub; a pack is `<base>/<pack>`, a step `<base>/<pack>/<step>`. */
  base: string;
  /** The follow-up memory's prefix. */
  key: string;
  icon: (pack: string) => string;
  packTitle: (pack: string) => string;
  steps: (pack: string) => SilapStep[];
  /** One line on what a step practises. */
  about: (step: SilapStep) => string;
  note: (step: SilapStep, n: number) => string;
  slip: (step: SilapStep, note: string, w: string) => string;
  /** The mistake log's name for an item, where the trainer takes part in concept review; and one answer (said: what was chosen or built). */
  itemOf?: (step: SilapStep, it: SilapItem) => string;
  answered?: (step: SilapStep, it: SilapItem, ok: boolean, said: string | null) => void;
}
const SILAP: SilapTrainer = {
  lang: 'ms',
  base: 'silap/ms',
  key: 'silap',
  icon: (p) => SILAP_PACK_ICON[p as SilapPackId],
  packTitle: (p) => SILAP_PACK_MS[p as SilapPackId],
  steps: (p) => packSteps(p as SilapPackId),
  about: (s) => t(`silap.${s.pack}.${s.id}`),
  note: (s, n) => t(`silap.${s.pack}.${s.id}.note.${n}`),
  slip: (_s, note, w) => t('silap.slip.' + note, { w }),
  // A miss comes back on «Practise again» with other sentences, as in the other trainers; a class lesson writes nothing (AGENTS rule 9).
  itemOf: silapItem,
  answered: (s, it, ok, said) => {
    (lessonOpen() ? classOnlyAnswer : recordAnswer)(ok, { id: silapItem(s, it), game: 'silap', answer: said, right: it.ms });
  },
};

const canSpeak = () => typeof speechSynthesis !== 'undefined';
const listen = (text: string): HTMLElement | null => (canSpeak() ? button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen') : null);
const meaningOf = (m: Meaning) => (getLang() === 'ja' ? m.ja : (getLang() === 'ms' && m.my) || m.en);
const meaningLine = (m: Meaning) => h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
const ctxLine = (it: SilapItem) => (it.ctx ? h('p', { class: 'silap-ctx' }, '📍 ', meaningOf(it.ctx)) : null);
const askLine = (tr: SilapTrainer, it: SilapItem) => (it.ask ? h('div', { class: 'nm-ms-prompt silap-ask' }, h('span', null, '💬 '), h('b', { lang: tr.lang }, it.ask), listen(it.ask)) : null);
const slipLine = (tr: SilapTrainer, step: SilapStep, s: { w: string; note: string }, shown = s.w) =>
  h('p', { class: 'small abc-slip silap-slip', 'data-slip': s.note }, h('span', { class: 'abc-x' }, '✗ '), h('s', { lang: tr.lang }, shown), ' → ', tr.slip(step, s.note, s.w || t('silap.none')));
const stepTitle = (s: SilapStep) => `${s.id.toUpperCase()} · ${s.ms}`;

/** The chapter this screen works at: the learner's, or everything on a teacher's device. */
export const silapChapter = (): number => (isTeacherMode() ? 99 : currentChapter());

export function renderSilap(root: HTMLElement, go: (r: string) => void, _lang?: string, pack?: string, step?: string): void {
  stopSpeech();
  const ch = silapChapter();
  if (pack && (SILAP_PACKS as string[]).includes(pack)) {
    const p = pack as SilapPackId;
    const st = step ? silapStep(p, step) : undefined;
    if (st && st.chapter <= ch) return renderStep(root, go, st, SILAP);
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
export function silapCard(step: SilapStep, tr: SilapTrainer = SILAP): HTMLElement {
  const ex = exampleItem(step);
  return h(
    'section',
    { class: 'card-box stack abc-card silap-card', 'data-pack': step.pack, 'data-step': step.id },
    h('h2', { class: 'h3' }, t('abc.card')),
    h('p', { class: 'abc-pattern', lang: tr.lang }, h('code', null, step.pattern)),
    ctxLine(ex),
    askLine(tr, ex),
    h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: tr.lang }, ex.ms), listen(ex.ms))),
    meaningLine(ex),
    h('ul', { class: 'word-list abc-notes' }, Array.from({ length: step.notes }, (_, i) => h('li', null, tr.note(step, i + 1)))),
    h('div', { class: 'stack abc-slips' }, h('h3', null, t('abc.slips')), ex.slips.map((s) => slipLine(tr, step, s))),
  );
}

export function renderStep(root: HTMLElement, go: (r: string) => void, step: SilapStep, tr: SilapTrainer): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat silap', 'data-pack': step.pack, 'data-step': step.id },
      topBar(`${tr.icon(step.pack)} ${stepTitle(step)}`, () => go(`${tr.base}/${step.pack}`)),
      h('p', { class: 'muted' }, tr.about(step)),
      silapCard(step, tr),
      button(t('abc.play'), () => playRound(root, go, step, tr), 'btn btn-primary btn-wide nm-play silap-play'),
      // A link into Lanjutan (opens at chapter 17) shows only once Lanjutan is open, so it never leads to a locked page.
      step.link && (!step.link.startsWith('#/lanjut') || lanjutOpen()) ? h('p', { class: 'small' }, h('a', { href: step.link, class: 'silap-more' }, t(step.linkLabel ?? 'silap.more'))) : null,
    ),
  );
}

function playRound(root: HTMLElement, go: (r: string) => void, step: SilapStep, tr: SilapTrainer): void {
  const key = `${tr.key}:${step.pack}:${step.id}`;
  // The first run since the app was opened asks in the step's own order; later runs bring the other kinds of question in.
  const again = recentRuns(key).length > 0;
  const make = () => silapRound(step, Math.random, again);
  const idOf = (q: SilapQuestion) => itemId(q.item);
  // With concept review, a round steers away from the sentences that were missed.
  const qs = tr.itemOf ? reviewRound(key, make, idOf, (q) => tr.itemOf!(step, q.item)) : freshRound(key, make, idOf);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const it = q.item;
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const finish = (ok: boolean, chosen?: SilapOption, built?: string) => {
      // Judge: what was believed is the sentence with the slip. Turning down a right sentence leaves nothing to put right, so it is noted as not known.
      tr.answered?.(step, it, ok, built ?? (q.dir === 'gap' ? fillGap(it, chosen!.w!) : q.dir === 'judge' ? chosen!.ok || ok ? q.shown!.ms! : null : chosen!.ms ?? meaningOf(chosen!.meaning!)));
      if (ok) right++;
      // A miss brings a different question on the same idea a few questions later (Jangan Silap! saves nothing; a course drill notes the miss above).
      else followUp(qs, i, make, { idOf: (x) => itemId(x.item), kindOf: (x) => x.dir, key });
      const notes: Array<{ w: string; note: string; shown: string }> = [];
      if (q.dir === 'fix') for (const o of q.options) if (o.note) notes.push({ w: o.w!, note: o.note, shown: o.ms! });
      if (q.shown?.note) notes.push({ w: q.shown.w!, note: q.shown.note, shown: q.shown.ms! });
      if (q.dir === 'gap' && chosen?.note) notes.push({ w: chosen.w!, note: chosen.note, shown: fillGap(it, chosen.w!) });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        h('div', { class: 'nm-reading' }, h('div', { class: 'nm-reading-main' }, h('b', { lang: tr.lang }, it.ms), listen(it.ms))),
        meaningLine(it),
        ...(it.alts?.length ? [h('p', { class: 'small muted silap-alts' }, t('silap.also'), ' ', it.alts.map((a, k) => [k ? ' · ' : '', h('span', { lang: tr.lang }, a)]))] : []),
        ...(notes.length ? [h('div', { class: 'stack abc-fb-slips' }, notes.map((n) => slipLine(tr, step, n, n.shown)))] : []),
        h('div', { class: 'row' }, button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round sifat silap silap-round', 'data-pack': step.pack, 'data-step': step.id, 'data-dir': q.dir },
        topBar(`${tr.icon(step.pack)} ${step.id.toUpperCase()} · ${i + 1} / ${qs.length}`, () => renderStep(root, go, step, tr)),
        actionLine(actionFor(q.dir, false, false), t(q.dir === 'hear' ? 'latihan.q.hear' : 'silap.q.' + q.dir)),
        ctxLine(it),
        askLine(tr, it),
        // hear: the sentence is spoken and its text comes with the answer; a device with no voice shows the text instead.
        // dictate: the same, and then the sentence is built; the meaning is one tap away, for a room with no sound.
        q.dir === 'dictate' && canSpeak()
          ? h('div', { class: 'stack' }, h('div', { class: 'nm-ms-prompt silap-hear' }, listen(it.ms)), h('details', { class: 'silap-nosound small' }, h('summary', null, t('silap.nosound')), meaningOf(it)))
          : q.dir === 'judge'
          ? h('div', null, h('div', { class: 'nm-ms-prompt silap-judge' }, h('b', { lang: tr.lang }, q.shown!.ms!)), meaningLine(it))
          : q.dir === 'hear' && canSpeak()
          ? h('div', { class: 'nm-ms-prompt silap-hear' }, listen(it.ms))
          : q.dir === 'read' || q.dir === 'hear'
          ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: tr.lang }, it.ms), listen(it.ms))
          : h('p', { class: 'silap-meaning' }, h('b', null, meaningOf(it))),
        q.dir === 'gap' ? h('p', { class: 'nm-ms-prompt silap-gap', lang: tr.lang }, it.gap.pre, h('span', { class: 'silap-blank' }, '＿＿＿'), it.gap.post) : null,
        q.tiles ? builder(q, finish, tr) : options(q, finish, tr),
        feedback,
      ),
    );
  };
  const summary = () => {
    const steps = tr.steps(step.pack);
    const at = steps[steps.indexOf(step) + 1];
    const nx = at && at.chapter <= silapChapter() ? at : undefined;
    // The pack's next step while there is one; after the last, another exercise of the chapter.
    const concept = tr.itemOf ? conceptOf(tr.itemOf(step, qs[0].item)) : null;
    if (concept) noteDone(ideaId(concept));
    const onward = nx || !concept ? null : nextCard(go, ofIdea(concept), { quiet: !passOn(right, qs.length) });
    const main = leads(right, qs.length);
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala sifat silap' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h(
          'div',
          { class: 'stack' },
          nx ? partButton(t('abc.next', { s: nx.id.toUpperCase() }), () => go(`${tr.base}/${step.pack}/${nx.id}`), main, 'silap-next-step') : null,
          button(t('nm.again'), () => playRound(root, go, step, tr), againClass(!main || !(nx || onward))),
          button(t('silap.back'), () => go(`${tr.base}/${step.pack}`), 'btn btn-ghost btn-wide'),
          homeButton(go),
        ),
      ),
    );
  };
  next();
}

function optionLabel(q: SilapQuestion, o: SilapOption, tr: SilapTrainer): HTMLElement {
  if (q.dir === 'read' || q.dir === 'hear') return h('span', null, meaningOf(o.meaning!));
  if (q.dir === 'judge') return h('span', null, t(o.ok ? 'silap.yes' : 'silap.no'));
  if (q.dir === 'gap') return o.w ? h('span', { lang: tr.lang }, q.item.gap.pre ? o.w : o.w[0].toUpperCase() + o.w.slice(1)) : h('span', { class: 'muted' }, t('silap.none'));
  return h('span', { lang: tr.lang }, o.ms!);
}

function options(q: SilapQuestion, finish: (ok: boolean, chosen?: SilapOption) => void, tr: SilapTrainer): HTMLElement {
  const list = h('div', { class: 'options nm-options' });
  q.options.forEach((o, k) => {
    const b = h('button', { class: 'opt nm-opt kala-opt silap-opt', type: 'button', 'data-right': String(k === q.answer) }, optionLabel(q, o, tr)) as HTMLButtonElement;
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
function builder(q: SilapQuestion, finish: (ok: boolean, chosen: undefined, built: string) => void, tr: SilapTrainer): HTMLElement {
  const bank = q.tiles!.map((w, k) => ({ w, k }));
  const built: typeof bank = [];
  let done = false;
  const answer = h('div', { class: 'tiles tiles-answer nm-built', role: 'group', 'aria-label': t('tiles.answer') });
  const bankRow = h('div', { class: 'tiles tiles-bank nm-bank' });
  const draw = () => {
    answer.replaceChildren(...built.map((b) => h('button', { class: 'tile tile-on', type: 'button', lang: tr.lang, onclick: () => !done && (built.splice(built.indexOf(b), 1), bank.push(b), draw()) }, b.w)));
    bankRow.replaceChildren(...bank.map((b) => h('button', { class: 'tile nm-tile', type: 'button', lang: tr.lang, onclick: () => !done && (bank.splice(bank.indexOf(b), 1), built.push(b), draw()) }, b.w)));
  };
  draw();
  const check = button(t('nm.check'), () => {
    if (done || !built.length) return;
    done = true;
    check.disabled = true;
    const ok = buildMatches(q, built.map((b) => b.w));
    answer.classList.add(ok ? 'nm-built-ok' : 'nm-built-no');
    finish(ok, undefined, built.map((b) => b.w).join(' '));
  }, 'btn btn-primary btn-wide nm-check');
  return h('div', { class: 'stack nm-builder', 'data-answer': q.accept![0] }, answer, bankRow, h('div', { class: 'row' }, button(t('nm.clear'), () => !done && (bank.push(...built.splice(0)), draw()), 'btn btn-ghost'), check));
}
