// Sebab & Kalau (つなぎ言葉): a standalone drill for Malay linking words, open from day one, Level 1 = chapters 4 to 7.
// Mirrors Lebih & Paling and Sudah & Selalu: a hub, a screen per part with a hands-on explorer (put two steps in order, pick a
// reason, a 👍 and a 👎, a branch of a fork), a chart, draft memory hooks, an 8-question round, and a summary. Practice only:
// nothing here touches the review schedule. Route #/sambung/ms[/<part>].
// Level 2 (#/sambung/ms/<part>/2, A2): the linkers of chapter 14 («sambil», «jadi», «supaya», «walaupun», «Mula-mula … akhirnya»,
// «jika»); a learner before chapter 14 never sees it. Level 2 rounds have their own records (state.sambung2) and mistake IDs
// (sambung:ms2:…).
import { followUp, recordAnswer, reviewRound } from '../core/review';
import { HANASHISHOU_URL } from '../core/bridge';
import { getLang, t } from '../core/i18n';
import { hsPlayUrl } from '../core/kala';
import {
  actOf, CAUSE_PAIRS, evalPairs, explorerActs, explorerPicture, explorerSays, explorerStart, HS_EPISODES, PART_CHAPTER, propOf, reasonOf, round, RULES,
  SAMBUNG_CHAPTER, SAMBUNG_PART_ICON, SAMBUNG_PART_MS, SAMBUNG_PARTS, sambungItem, buildMatches, STEPS, SUBJ_ORDER, SUBJECTS, thingOf, THINGS,
  type ExplorerPick, type SambungPart, type SambungQuestion, type SambungShown,
} from '../core/sambung';
import {
  explorerItems2, explorerSays2, l2Open, pictureFor2, L2_PART_CHAPTER, L2_PARTS, round2, SAMBUNG_PART_MS2, sambungItem2, sambungLevel2, type SambungLevel2,
} from '../core/sambung2';
import { currentChapter } from '../core/progress';
import { isTeacherMode } from '../core/teacher';
import { babN } from './kala';
import { update } from '../core/state';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { readingBox } from './nombor';
import { chartContent, PART_CHART, shownPicture, type SambungChart } from './sambung-charts';
import { againClass, homeButton, nextCard, ofIdea, passOn } from './next';
import { topBar } from './widgets';
import { ladderLinks } from './konsep';
import { actionFor, actionLine } from './action';

const canSpeak = () => typeof speechSynthesis !== 'undefined';

function listen(text: string): HTMLElement | null {
  if (!canSpeak()) return null;
  return button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen');
}

const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
function meaningLine(m: { en: string; ja: string }): HTMLElement {
  return h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
}

export function openChart(id: SambungChart, l2: boolean = drillLevel2() !== null): void {
  void sheet((close) => [chartContent(id, l2), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: t('sambung.chart.' + id) });
  requestAnimationFrame(() => document.querySelector('.sheet')?.scrollTo(0, 0));
}

function voiceNote(): HTMLElement {
  const note = h('p', { class: 'muted small nm-voice-note' });
  if (!canSpeak()) note.textContent = t('nm.no_voice');
  else void voiceKind().then((k) => k === 'none' && (note.textContent = t('nm.no_voice')));
  return note;
}

function levelLine(chapter = SAMBUNG_CHAPTER): HTMLElement {
  return h(
    'div',
    { class: 'kala-level' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('sambung.level1')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: chapter })),
  );
}

// ---------------------------------------------------------------- Level 2

/** The Level 2 level of this screen: 14 on a teacher's device or from chapter 14, otherwise null (Level 2 is not shown). */
export function drillLevel2(): SambungLevel2 | null {
  return isTeacherMode() ? 14 : sambungLevel2(currentChapter());
}
const l2Here = (part: SambungPart): SambungLevel2 | null => {
  const l = drillLevel2();
  return l && l2Open(part, l) ? l : null;
};

function levelLine2(): HTMLElement {
  return h(
    'div',
    { class: 'kala-level kala-level2-line' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('sambung2.level2')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: 14 })),
  );
}

/** Level 1 | Level 2 on a part's screen, from chapter 14 (or on a teacher's device). */
function levelPicker(part: SambungPart, l2: boolean, go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level) return null;
  const open = l2Open(part, level);
  const b = (on: boolean, label: string, route: string, lv: string, ok = true) =>
    h('button', { class: 'btn btn-small kala-chip-btn kala-level-btn' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(on), 'data-level': lv, disabled: !ok, onclick: () => ok && !on && go(route) }, label);
  return h(
    'div',
    { class: 'row kala-chips kala-level-pick', role: 'radiogroup', 'aria-label': t('sifat.level') },
    b(!l2, t('sambung.level1'), `sambung/ms/${part}`, '1'),
    b(l2, open ? t('sambung2.level2') : `${t('sambung2.level2')} · ${t('kala.locked', { n: L2_PART_CHAPTER[part] })}`, `sambung/ms/${part}/2`, '2', open),
  );
}

/** The hub's Level 2 section: shown from chapter 14 (or on a teacher's device). */
function hubLevel2(go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level) return null;
  const ui = getLang();
  return h(
    'section',
    { class: 'stack kala-l2 sambung-l2', 'data-level': String(level) },
    h('h2', { class: 'kala-l2-title' }, t('sambung2.level2')),
    h('p', { class: 'small muted' }, t('sambung2.lead')),
    levelLine2(),
    h(
      'div',
      { class: 'list' },
      L2_PARTS.map((p) =>
        h(
          'button',
          { class: 'list-item nm-part-item sambung-part-item kala-l2-item', type: 'button', 'data-part': p, 'data-level': '2', onclick: () => go(`sambung/ms/${p}/2`) },
          h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, SAMBUNG_PART_ICON[p] + '  '), h('span', { lang: 'ms' }, SAMBUNG_PART_MS2[p]), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + L2_PART_CHAPTER[p])),
          ui === 'ms' ? null : h('span', { class: 'muted small' }, t('sambung2.part.' + p)),
        ),
      ),
    ),
  );
}

// ---------------------------------------------------------------- hub

export function renderSambung(root: HTMLElement, go: (r: string) => void, lang?: string, arg?: string, sub?: string): void {
  stopSpeech();
  // Malay only for now; #/sambung and any other language show the Malay hub.
  if (lang !== 'ms') return void history.replaceState(null, '', '#/sambung/ms'), renderSambung(root, go, 'ms', arg);
  if (arg && (SAMBUNG_PARTS as string[]).includes(arg)) {
    // #/sambung/ms/<part>/2 is Level 2; before chapter 14 Level 1 shows.
    if (sub === '2' && !l2Here(arg as SambungPart)) return void history.replaceState(null, '', `#/sambung/ms/${arg}`), renderPart(root, go, arg as SambungPart);
    return renderPart(root, go, arg as SambungPart, sub === '2');
  }
  const ui = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sambung' },
      topBar('🔗 ' + t('sambung.title'), () => go('')),
      h('p', { class: 'lead' }, t('sambung.lead')),
      levelLine(),
      h(
        'div',
        { class: 'list' },
        SAMBUNG_PARTS.map((p, i) =>
          h(
            'button',
            { class: 'list-item nm-part-item sambung-part-item', type: 'button', 'data-part': p, onclick: () => go(`sambung/ms/${p}`) },
            h(
              'span',
              { class: 'li-title' },
              h('span', { 'aria-hidden': 'true' }, SAMBUNG_PART_ICON[p] + '  '),
              `${i + 1}. `,
              h('span', { lang: 'ms' }, SAMBUNG_PART_MS[p]),
              h('span', { class: 'kala-chip kala-chip-ch sambung-part-ch' }, '📘 ' + PART_CHAPTER[p]),
            ),
            ui === 'ms' ? null : h('span', { class: 'muted small' }, t('sambung.part.' + p)),
          ),
        ),
      ),
      h(
        'section',
        { class: 'card-box stack' },
        h('h2', { class: 'h3' }, t('nm.charts')),
        h('div', { class: 'row' }, (['order', 'join'] as SambungChart[]).map((c) => button('📊 ' + t('sambung.chart.' + c), () => openChart(c), 'btn btn-ghost btn-small sambung-chart-open'))),
      ),
      hubLevel2(go),
      ladderLinks('sambung'),
      voiceNote(),
    ),
  );
}

// ---------------------------------------------------------------- part screen with its explorer

function renderPart(root: HTMLElement, go: (r: string) => void, part: SambungPart, l2 = false): void {
  const ui = getLang();
  const hooks = l2 ? [h('li', null, t(`sambung2.hook.${part}`))] : [1, 2].map((n) => h('li', null, t(`sambung.hook.${part}.${n}`)));
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sambung' + (l2 ? ' kala-level2 sambung-level2' : ''), 'data-part': part, 'data-l': l2 ? '2' : '1', ...(l2 ? { 'data-level': '14' } : {}) },
      topBar(`${SAMBUNG_PART_ICON[part]} ${l2 ? SAMBUNG_PART_MS2[part] : SAMBUNG_PART_MS[part]}`, () => go('sambung/ms')),
      ui === 'ms' ? null : h('p', { class: 'muted' }, t((l2 ? 'sambung2.part.' : 'sambung.part.') + part)),
      levelPicker(part, l2, go),
      l2 ? levelLine2() : levelLine(PART_CHAPTER[part]),
      h('section', { class: 'card-box nm-explore sambung-explore' }, h('h2', { class: 'h3' }, t('nm.explore')), l2 ? explorer2(part) : explorer(part)),
      voiceNote(),
      h(
        'div',
        { class: 'stack' },
        button(t('nm.play'), () => playRound(root, go, part, l2), 'btn btn-primary btn-wide nm-play sambung-play'),
        button('📊 ' + t('sambung.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost btn-wide nm-chart-btn'),
      ),
      h('section', { class: 'card-box' }, h('h2', { class: 'h3' }, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, hooks)),
    ),
  );
}

/**
 * The explorer: put the picture together (two steps in order, a reason, a 👍 and a 👎, a branch); the sentence follows, with
 * every other true way to say the same picture. Every sentence comes from explorerSays() in the core, which the guard reads.
 */
export function explorer(part: SambungPart): HTMLElement {
  const chip = (label: string | Array<HTMLElement | string | null>, on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);
  const group = (labelKey: string, cls: string) => h('div', { class: 'row kala-chips ' + cls, role: 'radiogroup', 'aria-label': t(labelKey) });
  const picker = (labelKey: string, el: HTMLElement) => h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t(labelKey)), el);
  const msChip = (iconText: string, ms: string) => [h('span', { 'aria-hidden': 'true' }, iconText + ' '), h('span', { lang: 'ms' }, ms)];

  const stage = h('div', { class: 'nm-stage sambung-stage' });
  const out = h('div', { class: 'nm-reading-slot sambung-out' });
  const controls = h('div', { class: 'stack sambung-control' });
  let pick: ExplorerPick = explorerStart(part);

  const say = () => {
    const said = explorerSays(part, pick);
    // The reading box already shows its own variants; the list adds only the other wordings.
    const inBox = new Set([said.main.reading.text, ...said.main.reading.variants.map((v) => v.text)]);
    const e = { ...said, also: said.also.filter((s) => !inBox.has(s.reading.text)) };
    const shown: SambungShown = explorerPicture(pick);
    stage.replaceChildren(shownPicture(shown, false, pick.kind === 'fork' ? pick.c : undefined));
    out.replaceChildren(
      ...(e.ask ? [h('div', { class: 'nm-ms-prompt sambung-ask' }, h('b', { lang: 'ms' }, e.ask.ms), listen(e.ask.ms)), meaningLine(e.ask), h('p', { class: 'sambung-ask-answer' }, h('b', { lang: 'ms' }, e.ask.answer))] : []),
      readingBox(e.main.reading),
      meaningLine(e.main),
      ...(e.note ? [h('p', { class: 'small kala-note sambung-note', 'data-note': e.note }, t(e.note))] : []),
      ...(e.also.length
        ? [h('div', { class: 'sambung-also' }, h('p', { class: 'small kala-pick-label' }, t('sambung.also')), h('ul', { class: 'word-list' }, e.also.map((s) => h('li', null, h('span', { lang: 'ms' }, s.reading.text), h('span', { class: 'small muted' }, ' = ', meaningOf(s))))))]
        : []),
    );
  };

  const draw = () => {
    const rows: HTMLElement[] = [];
    // The chapter 7 part has two kinds of picture: a route (Guru g04) or a day with getting about (g06).
    if (part === 'kemudian') {
      const mode = group('sambung.mode', 'sambung-mode');
      mode.append(
        chip(t('sambung.mode.route'), pick.kind === 'route', () => ((pick = explorerStart('kemudian')), draw()), ' sambung-mode-route'),
        chip(t('sambung.mode.day'), pick.kind === 'seq', () => ((pick = { kind: 'seq', subj: 'saya', a: 'keretaapi', b: 'kaki' }), draw()), ' sambung-mode-day'),
      );
      rows.push(picker('sambung.mode', mode));
    }
    const p = pick;
    if (p.kind === 'seq') {
      const who = group('sambung.who', 'sambung-who');
      who.append(...SUBJ_ORDER.map((s) => chip([h('span', { lang: 'ms' }, SUBJECTS[s].ms[0].toUpperCase() + SUBJECTS[s].ms.slice(1))], p.subj === s, () => ((pick = { ...p, subj: s }), draw()), ' sambung-subj')));
      const acts = explorerActs(part);
      const first = group('sambung.first', 'sambung-first');
      first.append(...acts.map((a) => chip(msChip(a.icon, a.clause), p.a === a.id, () => ((pick = { ...p, a: a.id, b: p.b === a.id ? acts.find((x) => x.id !== a.id)!.id : p.b }), draw()), ' sambung-act-a')));
      const then = group('sambung.then', 'sambung-then');
      then.append(...acts.filter((a) => a.id !== p.a).map((a) => chip(msChip(a.icon, a.clause), p.b === a.id, () => ((pick = { ...p, b: a.id }), draw()), ' sambung-act-b')));
      rows.push(picker('sambung.who', who), picker('sambung.first', first), picker('sambung.then', then));
    } else if (p.kind === 'route') {
      const first = group('sambung.first', 'sambung-first');
      first.append(...STEPS.map((s) => chip(msChip(s.arrow + (s.at && s.at !== '2' ? s.at : ''), s.ms), p.a === s.id, () => ((pick = { ...p, a: s.id, b: p.b === s.id ? STEPS.find((x) => x.id !== s.id)!.id : p.b }), draw()), ' sambung-step-a')));
      const then = group('sambung.then', 'sambung-then');
      then.append(...STEPS.filter((s) => s.id !== p.a).map((s) => chip(msChip(s.arrow + (s.at && s.at !== '2' ? s.at : ''), s.ms), p.b === s.id, () => ((pick = { ...p, b: s.id }), draw()), ' sambung-step-b')));
      rows.push(picker('sambung.first', first), picker('sambung.then', then));
    } else if (p.kind === 'cause') {
      const who = group('sambung.who', 'sambung-who');
      who.append(...SUBJ_ORDER.map((s) => chip([h('span', { lang: 'ms' }, SUBJECTS[s].ms[0].toUpperCase() + SUBJECTS[s].ms.slice(1))], p.subj === s, () => ((pick = { ...p, subj: s }), draw()), ' sambung-subj')));
      const why = group('sambung.reason', 'sambung-reasons');
      why.append(...CAUSE_PAIRS.map(([r], i) => chip(msChip(reasonOf(r).icon, reasonOf(r).ms), p.pair === i, () => ((pick = { ...p, pair: i }), draw()), ' sambung-reason')));
      rows.push(picker('sambung.who', who), picker('sambung.reason', why));
    } else if (p.kind === 'eval') {
      const what = group('sambung.thing', 'sambung-things');
      what.append(...THINGS.map((T) => chip(msChip(T.icon, T.ms), p.thing === T.id, () => {
        const pairs = evalPairs(T.id);
        const keep = pairs.find(([g, b]) => g === p.good && b === p.bad) ?? pairs[0];
        pick = { ...p, thing: T.id, good: keep[0], bad: keep[1] };
        draw();
      }, ' sambung-thing')));
      const pairs = evalPairs(p.thing);
      const good = group('sambung.good', 'sambung-good');
      good.append(...[...new Set(pairs.map(([g]) => g))].map((g) => chip(['👍 ', h('span', { lang: 'ms' }, propOf(g).ms)], p.good === g, () => {
        const keep = pairs.find(([x, b]) => x === g && b === p.bad) ?? pairs.find(([x]) => x === g)!;
        pick = { ...p, good: g, bad: keep[1] };
        draw();
      }, ' sambung-prop-good')));
      const bad = group('sambung.bad', 'sambung-bad');
      bad.append(...pairs.filter(([g]) => g === p.good).map(([, b]) => chip(['👎 ', h('span', { lang: 'ms' }, propOf(b).ms)], p.bad === b, () => ((pick = { ...p, bad: b }), draw()), ' sambung-prop-bad')));
      const order = group('sambung.order', 'sambung-order');
      order.append(chip('👍 → 👎', p.goodFirst, () => ((pick = { ...p, goodFirst: true }), draw()), ' sambung-good-first'), chip('👎 → 👍', !p.goodFirst, () => ((pick = { ...p, goodFirst: false }), draw()), ' sambung-bad-first'));
      rows.push(picker('sambung.thing', what), picker('sambung.good', good), picker('sambung.bad', bad), picker('sambung.order', order));
    } else if (p.kind === 'fork') {
      const which = group('sambung.rule', 'sambung-rules');
      which.append(...RULES.map((R) => chip([h('span', { 'aria-hidden': 'true' }, R.icon + ' '), h('span', { lang: 'ms' }, R.conds.map((c) => c.ms).join(' / '))], p.rule === R.id, () => ((pick = { kind: 'fork', rule: R.id, c: 0 }), draw()), ' sambung-rule')));
      const branch = group('sambung.branch', 'sambung-branches');
      const R = RULES.find((x) => x.id === p.rule)!;
      branch.append(...R.conds.map((c, i) => chip([h('span', { 'aria-hidden': 'true' }, c.icon + ' '), h('span', { lang: 'ms' }, c.ms)], p.c === i, () => ((pick = { ...p, c: i }), draw()), ' sambung-branch')));
      rows.push(picker('sambung.rule', which), picker('sambung.branch', branch));
    }
    controls.replaceChildren(...rows);
    say();
  };
  draw();
  // The picture and its sentence first, so they stay in view; the choices under them.
  return h('div', { class: 'stack' }, actionLine('explore', null, { text: t('sambung.explore_hint.' + part) }), stage, out, controls);
}

/**
 * The Level 2 explorer: pick a picture (two things at once or one after the other, a reason or a goal, a 👍 and a 👎, three
 * steps, a branch); the sentence follows with its labelled other wordings, a question it answers, and every other true way to
 * say the same picture. Every sentence comes from explorerSays2() in the core, which the guard reads.
 */
export function explorer2(part: SambungPart): HTMLElement {
  const items = explorerItems2(part);
  let id = items[0].id;
  const stage = h('div', { class: 'nm-stage sambung-stage' });
  const out = h('div', { class: 'nm-reading-slot sambung-out' });
  const chips = h('div', { class: 'row kala-chips sambung-items', role: 'radiogroup', 'aria-label': t('sambung2.pick') });
  const draw = () => {
    const it = items.find((x) => x.id === id)!;
    const e = explorerSays2(part, id);
    const inBox = new Set([e.main.reading.text, ...e.main.reading.variants.map((v) => v.text)]);
    const also = e.also.filter((s) => !inBox.has(s.reading.text));
    chips.replaceChildren(
      ...items.map((x) =>
        h('button', { class: 'btn btn-small kala-chip-btn sambung-item' + (x.id === id ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(x.id === id), 'data-item': x.id, onclick: () => ((id = x.id), draw()) }, h('span', { 'aria-hidden': 'true' }, x.icon + ' '), h('span', { lang: 'ms' }, x.ms)),
      ),
    );
    stage.replaceChildren(shownPicture(pictureFor2(it.claim), false, it.claim.rel === 'cond' ? it.claim.c : undefined));
    out.replaceChildren(
      ...(e.ask ? [h('div', { class: 'nm-ms-prompt sambung-ask' }, h('b', { lang: 'ms' }, e.ask.question.ms), listen(e.ask.question.ms)), meaningLine(e.ask.question), h('p', { class: 'sambung-ask-answer' }, h('b', { lang: 'ms' }, e.ask.answer.text))] : []),
      h('p', { class: 'small sifat-bab-line' }, babN(e.main.ch)),
      readingBox(e.main.reading),
      meaningLine(e.main),
      ...(e.note ? [h('p', { class: 'small kala-note sambung-note', 'data-note': e.note }, t(e.note))] : []),
      ...(also.length
        ? [h('div', { class: 'sambung-also' }, h('p', { class: 'small kala-pick-label' }, t('sambung.also')), h('ul', { class: 'word-list' }, also.map((s) => h('li', null, h('span', { lang: 'ms' }, s.reading.text), h('span', { class: 'small muted' }, ' = ', meaningOf(s))))))]
        : []),
    );
  };
  draw();
  return h('div', { class: 'stack sambung-explore2' }, actionLine('explore', null, { text: t('sambung2.explore_hint.' + part) }), stage, out, h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('sambung2.pick')), chips));
}

// ---------------------------------------------------------------- the round

function shownEl(s: SambungShown, big: boolean): HTMLElement {
  if (s.kind === 'ms') return big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, s.text), listen(s.text)) : h('span', { lang: 'ms' }, s.text);
  return h('div', { class: 'kala-pic sambung-pic' + (big ? ' kala-pic-big' : '') }, shownPicture(s, !big));
}

/** The instruction for a question. */
export function promptKey(q: SambungQuestion): string {
  return 'sambung.q.' + q.dir;
}

/** What a learner chose, for the mistake log (a picture as a short description). */
function answerText(o: SambungShown): string {
  switch (o.kind) {
    case 'ms': return o.text;
    case 'seq': return o.acts.map((id) => actOf(id).clause).join(' → ');
    case 'route': return o.steps.join(' → ');
    case 'cause': return `${o.reason} ⇒ ${o.out}`;
    case 'eval': return `${thingOf(o.thing).ms}: ${o.props.join(' / ')}`;
    case 'fork': return `${o.rule}: ${o.map.join('/')}`;
    case 'both': return o.acts.map((id) => actOf(id).clause).join(' + ');
    case 'purpose': return `${o.id} ⇒ 🎯`;
  }
}

function playRound(root: HTMLElement, go: (r: string) => void, part: SambungPart, l2 = false): void {
  const make = () => (l2 ? round2(part, Math.random) : round(part, Math.random));
  const idOf = (q: SambungQuestion) => q.reading.text;
  const qs = reviewRound(`sambung:${part}:${l2 ? 2 : 1}`, make, idOf, (q) => (l2 ? sambungItem2(q) : sambungItem(q)));
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const stage = h('div', { class: 'nm-q-stage kala-q-stage' });
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const body = h('div', { class: 'stack' });
    const finish = (ok: boolean, answer?: string | null) => {
      if (ok) right++;
      recordAnswer(ok, { id: l2 ? sambungItem2(q) : sambungItem(q), game: 'sambung', answer: answer ?? null, right: q.reading.text });
      if (!ok) followUp(qs, i, make, { idOf, kindOf: (x) => `${x.dir}:${(x as { ch?: number }).ch ?? ''}`, key: `sambung:${part}:${l2 ? 2 : 1}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        readingBox(q.reading),
        meaningLine(q.meaning),
        h('div', { class: 'row' }, button('📊 ' + t('sambung.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost nm-fb-chart'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    if (q.dir === 'build') body.append(builder(q, finish));
    else {
      const pics = q.options[0].kind !== 'ms';
      const list = h('div', { class: 'options nm-options' + (pics ? ' kala-options-pics sambung-options-pics' : '') });
      q.options.forEach((o, k) => {
        const b = h('button', { class: 'opt nm-opt kala-opt sambung-opt', type: 'button', 'data-right': String(k === q.answer) }, shownEl(o, false)) as HTMLButtonElement;
        b.addEventListener('click', () => {
          list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
          const ok = k === q.answer;
          b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
          if (!ok) list.children[q.answer].classList.add('opt-answer');
          finish(ok, answerText(o));
        });
        list.append(b);
      });
      body.append(list);
    }
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round sambung sambung-round' + (l2 ? ' kala-round2 sambung-round2' : ''), 'data-part': part, 'data-dir': q.dir, ...(q.ch ? { 'data-ch': String(q.ch) } : {}) },
        topBar(`${SAMBUNG_PART_ICON[part]} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part, l2)),
        actionLine(actionFor(q.dir, !!q.options.length && q.options[0].kind !== 'ms'), [t(promptKey(q)), q.ch && isTeacherMode() ? [' ', babN(q.ch)] : null]),
        stage,
        body,
        feedback,
      ),
    );
    stage.replaceChildren(shownEl(q.shown, true));
    if (q.questionMeaning) stage.append(meaningLine(q.questionMeaning));
    // The answer is in this picture.
    if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue sambung-pic' }, shownPicture(q.cue, false)));
  };
  const summary = () => {
    // Rounds played per part, for the progress report (practice only). Level 2 rounds are kept apart (state.sambung2).
    update((s) => {
      const r = (((l2 ? (s.sambung2 ??= {}) : (s.sambung ??= {})).ms ??= {})[part] ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    const onward = nextCard(go, ofIdea(`sambung:${l2 ? 'ms2' : 'ms'}:${part}`), { quiet: !passOn(right, qs.length) });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala sambung' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h('div', { class: 'stack' }, button(t('nm.again'), () => playRound(root, go, part, l2), againClass(!onward || !passOn(right, qs.length))), button('📊 ' + t('sambung.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost btn-wide'), button(t('sambung.back'), () => go('sambung/ms'), 'btn btn-ghost btn-wide'), homeButton(go)),
        hanashishou(part, l2),
      ),
    );
  };
  next();
}

/**
 * «Next in Hanashishou 話匠»: Malay episodes where the linker comes up in a line the learner says (checked in the story files).
 * Links carry target=ms, from=katakata, concept=linking and back=#/sambung/ms/<part> (Hanashishou SPEC 8.2), like Sudah & Selalu's.
 */
function hanashishou(part: SambungPart, l2 = false): HTMLElement {
  const eps = HS_EPISODES[part];
  return h(
    'section',
    { class: 'card-box stack kala-hs sambung-hs' },
    h('h2', { class: 'h3' }, t('sambung.hs.title')),
    h('p', { class: 'small' }, t('sambung.hs.body')),
    h('ul', { class: 'word-list' }, eps.map((e) => h('li', null, h('a', { href: hsPlayUrl(HANASHISHOU_URL, e.pack, e.episode, 'linking', `#/sambung/ms/${part}${l2 ? '/2' : ''}`), target: '_blank', rel: 'noopener', class: 'kala-hs-link sambung-hs-link', 'data-episode': `${e.pack}/${e.episode}` }, t(`sambung.hs.ep.${e.episode}`)), h('span', { class: 'small muted' }, ' · ' + t('kala.hs.chapter', { n: e.chapter }))))),
    part === 'tetapi' ? h('p', { class: 'small muted' }, t('sambung.hs.tapi')) : null,
    h('p', { class: 'small muted' }, t('kala.hs.lang')),
  );
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: SambungQuestion, finish: (ok: boolean, answer?: string | null) => void): HTMLElement {
  const bank = q.blocks!.map((w, k) => ({ w, k }));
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
    const words = built.map((b) => b.w);
    const ok = buildMatches(q, words);
    answer.classList.add(ok ? 'nm-built-ok' : 'nm-built-no');
    finish(ok, words.join(' '));
  }, 'btn btn-primary btn-wide nm-check');
  return h('div', { class: 'stack nm-builder', 'data-answer': q.tilesAnswer!.join(' ') }, answer, bankRow, h('div', { class: 'row' }, button(t('nm.clear'), () => !done && (bank.push(...built.splice(0)), draw()), 'btn btn-ghost'), check));
}

