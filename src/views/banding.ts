// Lebih & Paling (比較): a standalone drill for Malay comparison, open from day one, Level 1 = chapter 6 words.
// Mirrors Sudah & Selalu: a hub, a screen per part with a hands-on explorer (bars you move, or a gauge), a chart, draft
// memory hooks, an 8-question round, and a summary. Practice only: nothing here touches the review schedule.
// Route #/banding/ms[/<part>].
// Level 2 (#/banding/ms/<part>/2, A2): chapter 16. lebih, sama, paling and mana on distance («dekat», «jauh») and age («tua»,
// «muda», «sama umur»), people asked with «Siapa …?», and a new part «ter» for the two ter- (termurah against tertinggal). A
// learner before chapter 16 never sees it. Level 2 rounds have their own records (state.banding2) and mistake IDs (banding:ms2:…).
import { followUp, recordAnswer, reviewRound } from '../core/review';
import { getLang, t } from '../core/i18n';
import {
  adj, adjsFor, BANDING_CHAPTER, BANDING_PART_ICON, BANDING_PART_MS, BANDING_PARTS, bandingItem, buildMatches, DEGREE_ITEMS, explorerItems,
  explorerSays, explorerStart, formatValue, HS_EPISODES, round, SCENES, scenesFor, type BandingPart, type BandingQuestion, type BandingShown, type DegreeId,
  type SceneId,
} from '../core/banding';
import {
  BANDING_PART_ICON2, BANDING_PART_MS2, bandingItem2, bandingLevel2, claimMeaning2, claimReading2, explorerItems2, explorerSays2, explorerStart2,
  HS_EPISODES2, L2_PART_CHAPTER, L2_PARTS, l2Open, round2, scenesFor2, terExamplePicture, terExamples, type BandingLevel2, type BandingPart2,
  type BandingQuestion2, type Shown2,
} from '../core/banding2';
import { currentChapter } from '../core/progress';
import { isTeacherMode } from '../core/teacher';
import { babN } from './kala';
import { update } from '../core/state';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { readingBox } from './nombor';
import { chartContent, itemLabel, shownPicture, type BandingChart } from './banding-charts';
import { againClass, homeButton, nextCard, ofIdea, passOn } from './next';
import { topBar } from './widgets';
import { ladderLinks } from './konsep';
import { actionFor, actionLine } from './action';

type AnyPart = BandingPart | BandingPart2;
const PART_CHART: Record<AnyPart, BandingChart> = { lebih: 'compare', kurang: 'compare', sama: 'compare', paling: 'compare', sangat: 'degree', mana: 'compare', ter: 'compare' };
const canSpeak = () => typeof speechSynthesis !== 'undefined';

function listen(text: string): HTMLElement | null {
  if (!canSpeak()) return null;
  return button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen');
}

const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
function meaningLine(m: { en: string; ja: string }): HTMLElement {
  return h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
}

export function openChart(id: BandingChart, l2: boolean = drillLevel2() !== null): void {
  void sheet((close) => [chartContent(id, l2), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: t('banding.chart.' + id) });
  requestAnimationFrame(() => document.querySelector('.sheet')?.scrollTo(0, 0));
}

function voiceNote(): HTMLElement {
  const note = h('p', { class: 'muted small nm-voice-note' });
  if (!canSpeak()) note.textContent = t('nm.no_voice');
  else void voiceKind().then((k) => k === 'none' && (note.textContent = t('nm.no_voice')));
  return note;
}

function levelLine(): HTMLElement {
  return h(
    'div',
    { class: 'kala-level' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('banding.level1')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: BANDING_CHAPTER })),
  );
}

// ---------------------------------------------------------------- Level 2

/** The Level 2 level of this screen: 16 on a teacher's device or from chapter 16, otherwise null (Level 2 is not shown). */
export function drillLevel2(): BandingLevel2 | null {
  return isTeacherMode() ? 16 : bandingLevel2(currentChapter());
}
const l2Here = (part: string): BandingLevel2 | null => {
  const l = drillLevel2();
  return l && l2Open(part, l) ? l : null;
};

function levelLine2(): HTMLElement {
  return h(
    'div',
    { class: 'kala-level kala-level2-line' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('banding2.level2')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: 16 })),
  );
}

/** Level 1 | Level 2 on a part's screen that has both, from chapter 16 (or on a teacher's device). */
function levelPicker(part: AnyPart, l2: boolean, go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level || !(BANDING_PARTS as string[]).includes(part) || !(L2_PARTS as string[]).includes(part)) return null;
  const b = (on: boolean, label: string, route: string, lv: string) =>
    h('button', { class: 'btn btn-small kala-chip-btn kala-level-btn' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(on), 'data-level': lv, onclick: () => !on && go(route) }, label);
  return h(
    'div',
    { class: 'row kala-chips kala-level-pick', role: 'radiogroup', 'aria-label': t('sifat.level') },
    b(!l2, t('banding.level1'), `banding/ms/${part}`, '1'),
    b(l2, t('banding2.level2'), `banding/ms/${part}/2`, '2'),
  );
}

/** The hub's Level 2 section: shown from chapter 16 (or on a teacher's device). */
function hubLevel2(go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level) return null;
  const ui = getLang();
  return h(
    'section',
    { class: 'stack kala-l2 banding-l2', 'data-level': String(level) },
    h('h2', { class: 'kala-l2-title' }, t('banding2.level2')),
    h('p', { class: 'small muted' }, t('banding2.lead')),
    levelLine2(),
    h(
      'div',
      { class: 'list' },
      L2_PARTS.map((p) =>
        h(
          'button',
          { class: 'list-item nm-part-item kala-l2-item', type: 'button', 'data-part': p, 'data-level': '2', onclick: () => go(`banding/ms/${p}/2`) },
          h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, BANDING_PART_ICON2[p] + '  '), h('span', { lang: 'ms' }, BANDING_PART_MS2[p]), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + L2_PART_CHAPTER[p])),
          ui === 'ms' ? null : h('span', { class: 'muted small' }, t('banding2.part.' + p)),
        ),
      ),
    ),
  );
}

// ---------------------------------------------------------------- hub

export function renderBanding(root: HTMLElement, go: (r: string) => void, lang?: string, arg?: string, sub?: string): void {
  stopSpeech();
  // Malay only for now; #/banding and any other language show the Malay hub.
  if (lang !== 'ms') return void history.replaceState(null, '', '#/banding/ms'), renderBanding(root, go, 'ms', arg);
  if (arg && ((BANDING_PARTS as string[]).includes(arg) || arg === 'ter')) {
    // #/banding/ms/<part>/2 is Level 2; before chapter 16 Level 1 shows («ter» has only Level 2: the hub shows instead).
    if (sub === '2' || arg === 'ter') {
      if (l2Here(arg)) {
        if (sub !== '2') history.replaceState(null, '', `#/banding/ms/${arg}/2`);
        return renderPart(root, go, arg as AnyPart, true);
      }
      if (arg === 'ter') return void history.replaceState(null, '', '#/banding/ms'), renderBanding(root, go, 'ms');
      history.replaceState(null, '', `#/banding/ms/${arg}`);
    }
    return renderPart(root, go, arg as BandingPart);
  }
  const ui = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala banding' },
      topBar('⚖️ ' + t('banding.title'), () => go('')),
      h('p', { class: 'lead' }, t('banding.lead')),
      levelLine(),
      h(
        'div',
        { class: 'list' },
        BANDING_PARTS.map((p, i) =>
          h(
            'button',
            { class: 'list-item nm-part-item banding-part-item', type: 'button', 'data-part': p, onclick: () => go(`banding/ms/${p}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, BANDING_PART_ICON[p] + '  '), `${i + 1}. `, h('span', { lang: 'ms' }, BANDING_PART_MS[p])),
            ui === 'ms' ? null : h('span', { class: 'muted small' }, t('banding.part.' + p)),
          ),
        ),
      ),
      h(
        'section',
        { class: 'card-box stack' },
        h('h2', { class: 'h3' }, t('nm.charts')),
        h('div', { class: 'row' }, (['compare', 'degree'] as BandingChart[]).map((c) => button('📊 ' + t('banding.chart.' + c), () => openChart(c), 'btn btn-ghost btn-small banding-chart-open'))),
      ),
      hubLevel2(go),
      ladderLinks('banding'),
      voiceNote(),
    ),
  );
}

// ---------------------------------------------------------------- part screen with its explorer

function renderPart(root: HTMLElement, go: (r: string) => void, part: AnyPart, l2 = false): void {
  const ui = getLang();
  const hooks = l2 ? [h('li', null, t(`banding2.hook.${part}`))] : [1, 2].map((n) => h('li', null, t(`banding.hook.${part}.${n}`)));
  const p1 = part as BandingPart;
  const p2 = part as BandingPart2;
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala banding' + (l2 ? ' kala-level2 banding-level2' : ''), 'data-part': part, 'data-l': l2 ? '2' : '1', ...(l2 ? { 'data-level': '16' } : {}) },
      topBar(l2 ? `${BANDING_PART_ICON2[p2]} ${BANDING_PART_MS2[p2]}` : `${BANDING_PART_ICON[p1]} ${BANDING_PART_MS[p1]}`, () => go('banding/ms')),
      ui === 'ms' ? null : h('p', { class: 'muted' }, t((l2 ? 'banding2.part.' : 'banding.part.') + part)),
      levelPicker(part, l2, go),
      l2 ? levelLine2() : levelLine(),
      h('section', { class: 'card-box nm-explore banding-explore' }, h('h2', { class: 'h3' }, t('nm.explore')), l2 && part === 'ter' ? terExplorer() : explorer(part as BandingPart, l2)),
      voiceNote(),
      h(
        'div',
        { class: 'stack' },
        button(t('nm.play'), () => playRound(root, go, part, l2), 'btn btn-primary btn-wide nm-play banding-play'),
        button('📊 ' + t('banding.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost btn-wide nm-chart-btn'),
      ),
      h('section', { class: 'card-box' }, h('h2', { class: 'h3' }, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, hooks)),
    ),
  );
}

/**
 * The explorer: choose what to compare and the word, then move the bars (or the gauge); the sentence follows, with any other
 * true way to say the same picture. Every sentence comes from explorerSays() in the core, which the guard reads.
 */
export function explorer(part: BandingPart, l2 = false): HTMLElement {
  const chip = (label: string | Array<HTMLElement | string>, on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);
  const stage = h('div', { class: 'nm-stage banding-stage' });
  const control = h('div', { class: 'stack banding-control' });
  const out = h('div', { class: 'nm-reading-slot banding-out' });

  const say = (shown: BandingShown, adjMs?: string) => {
    const e = l2 ? explorerSays2(part as BandingPart2, shown, adjMs) : explorerSays(part, shown, adjMs);
    out.replaceChildren(
      ...(e.ask ? [h('div', { class: 'nm-ms-prompt banding-ask' }, h('b', { lang: 'ms' }, e.ask.ms), listen(e.ask.ms)), meaningLine(e.ask)] : []),
      ...(e.main ? [readingBox(e.main.reading), meaningLine(e.main)] : []),
      ...(e.note ? [h('p', { class: 'small kala-note banding-note', 'data-note': e.note }, t(e.note))] : []),
      ...(e.also.length
        ? [h('div', { class: 'banding-also' }, h('p', { class: 'small kala-pick-label' }, t('banding.also')), h('ul', { class: 'word-list' }, e.also.map((s) => h('li', null, h('span', { lang: 'ms' }, s.reading.text), h('span', { class: 'small muted' }, ' = ', meaningOf(s))))))]
        : []),
    );
  };

  if (part === 'sangat') {
    let thing: DegreeId = 'kopi';
    let value = 60;
    const what = h('div', { class: 'row kala-chips', role: 'radiogroup', 'aria-label': t('banding.thing') });
    const draw = () => {
      what.replaceChildren(...DEGREE_ITEMS.map((d) => chip([h('span', { 'aria-hidden': 'true' }, d.icon + ' '), h('span', { lang: 'ms' }, d.ms), ' ', h('span', { 'aria-hidden': 'true' }, d.adjIcon)], d.id === thing, () => ((thing = d.id), draw()), ' banding-thing')));
      const shown: BandingShown = { kind: 'gauge', item: thing, value };
      stage.replaceChildren(shownPicture(shown, false));
      say(shown);
    };
    control.replaceChildren(
      h('input', {
        type: 'range', min: '0', max: '100', step: '5', value: String(value), class: 'kala-slider banding-gauge-slider', 'aria-label': t('banding.gauge_hint'),
        oninput: (e: Event) => ((value = Number((e.target as HTMLInputElement).value)), draw()),
      }),
    );
    draw();
    return h(
      'div',
      { class: 'stack' },
      actionLine('explore', null, { text: t('banding.gauge_hint') }),
      h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('banding.thing')), what),
      stage,
      control,
      out,
    );
  }

  // Level 2 compares on its own scenes (distance and age); the bars and sliders work the same way.
  const scenes = l2 ? scenesFor2(part as BandingPart2) : scenesFor(part === 'mana' ? 'paling' : part);
  const itemsOf = (s: SceneId) => (l2 ? explorerItems2(part as BandingPart2, s) : explorerItems(part, s));
  const startOf = (s: SceneId) => (l2 ? explorerStart2(part as BandingPart2, s) : explorerStart(part, s));
  let sc: SceneId = scenes[0];
  let adjMs = adjsFor(part, sc)[0].ms;
  let values = startOf(sc);
  const which = h('div', { class: 'row kala-chips', role: 'radiogroup', 'aria-label': t('banding.scene') });
  const word = h('div', { class: 'row kala-chips', role: 'radiogroup', 'aria-label': t('banding.word') });
  const draw = (keepSliders = false) => {
    const S = SCENES[sc];
    const items = itemsOf(sc);
    which.replaceChildren(...scenes.map((id) => chip([h('span', { 'aria-hidden': 'true' }, SCENES[id].icon + ' '), t('banding.scene.' + id)], id === sc, () => {
      sc = id;
      adjMs = adjsFor(part, sc)[0].ms;
      values = startOf(sc);
      draw();
    }, ' banding-scene')));
    word.replaceChildren(...adjsFor(part, sc).map((a) => chip([h('span', { lang: 'ms' }, a.ms)], a.ms === adjMs, () => ((adjMs = a.ms), draw(true)), ' banding-adj')));
    const shown: BandingShown = { kind: 'bars', scene: sc, items, values };
    stage.replaceChildren(shownPicture(shown, false));
    if (!keepSliders)
      control.replaceChildren(
        ...items.map((id, i) =>
          h(
            'label',
            { class: 'banding-slider-row' },
            h('span', { class: 'small banding-slider-label' }, itemLabel(sc, id)),
            h('input', {
              type: 'range', min: String(S.min), max: String(S.max), step: String(S.step), value: String(values[i]), class: 'kala-slider banding-slider', 'data-item': id,
              'aria-label': itemLabel(sc, id), 'aria-valuetext': formatValue(S.unit, values[i]),
              oninput: (e: Event) => {
                const el = e.target as HTMLInputElement;
                values = values.map((v, k) => (k === i ? Number(el.value) : v));
                el.setAttribute('aria-valuetext', formatValue(S.unit, values[i]));
                draw(true);
              },
            }),
          ),
        ),
      );
    say(shown, adjMs);
  };
  draw();
  return h(
    'div',
    { class: 'stack' },
    actionLine('explore', null, { text: t('banding.slide') }),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('banding.scene')), which),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('banding.word')), word),
    stage,
    control,
    out,
  );
}

/** The ter- word of an example (the explorer's chip): «termurah» or «tertinggal», never a sentence. */
function terWord(c: BandingQuestion2['shown'] | Parameters<typeof claimReading2>[0]): string {
  if (!('rel' in c)) return '';
  if (c.rel === 'oops') return { tinggal: 'tertinggal', lepas: 'terlepas', lupa: 'terlupa', tumpah: 'tertumpah' }[c.oops.what];
  return c.rel === 'most' ? adj(c.adj).ter?.word ?? '' : '';
}

/**
 * The «ter» explorer: tap an example, see its picture, its sentence and which ter- it is (the most, chapter 6, against by
 * accident, chapter 16). Every sentence is claimReading2() of terExamples(), which the guard reads.
 */
export function terExplorer(): HTMLElement {
  const exs = terExamples();
  let id = exs[0].id;
  const stage = h('div', { class: 'nm-stage banding-stage' });
  const out = h('div', { class: 'nm-reading-slot banding-out' });
  const chips = h('div', { class: 'row kala-chips banding-ter-items', role: 'radiogroup', 'aria-label': t('banding2.pick') });
  const draw = () => {
    const ex = exs.find((x) => x.id === id)!;
    chips.replaceChildren(
      ...exs.map((x) =>
        h('button', { class: 'btn btn-small kala-chip-btn banding-ter-item' + (x.id === id ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(x.id === id), 'data-item': x.id, 'data-kind': x.kind, onclick: () => ((id = x.id), draw()) }, h('span', { lang: 'ms' }, terWord(x.claim))),
      ),
    );
    stage.replaceChildren(shownPicture(terExamplePicture(ex), false));
    out.replaceChildren(
      h('p', { class: 'small sifat-bab-line' }, babN(ex.kind === 'most' ? 6 : 16)),
      readingBox(claimReading2(ex.claim)),
      meaningLine(claimMeaning2(ex.claim)),
      h('p', { class: 'small kala-note banding-note', 'data-note': 'banding2.ter.' + ex.kind }, t('banding2.ter.' + ex.kind)),
    );
  };
  draw();
  return h('div', { class: 'stack banding-ter-explore' }, actionLine('explore', null, { text: t('banding2.explore_hint.ter') }), h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('banding2.pick')), chips), stage, out);
}

// ---------------------------------------------------------------- the round

function shownEl(s: BandingShown | Shown2, big: boolean): HTMLElement {
  if (s.kind === 'ms') return big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, s.text), listen(s.text)) : h('span', { lang: 'ms' }, s.text);
  return h('div', { class: 'kala-pic banding-pic' + (big ? ' kala-pic-big' : '') }, shownPicture(s, !big));
}

/** The instruction for a question («Yang mana?» builds an answer to a question, not a caption). */
export function promptKey(q: BandingQuestion | BandingQuestion2): string {
  return q.dir === 'build' && q.questionMeaning ? 'banding.q.build_reply' : 'banding.q.' + q.dir;
}

/** What a learner chose, for the mistake log (a picture as its values). */
function answerText(o: BandingShown | Shown2): string {
  if (o.kind === 'oops') return `oops:${JSON.stringify(o.oops)}`;
  return o.kind === 'ms' ? o.text : o.kind === 'gauge' ? `${o.value}/100` : o.values.join('/');
}

function playRound(root: HTMLElement, go: (r: string) => void, part: AnyPart, l2 = false): void {
  type Q = BandingQuestion | BandingQuestion2;
  const make = (): Q[] => (l2 ? round2(part as BandingPart2, Math.random) : round(part as BandingPart, Math.random));
  const idOf = (q: Q) => q.reading.text;
  const itemOf = (q: Q) => (l2 ? bandingItem2(q as BandingQuestion2) : bandingItem(q as BandingQuestion));
  const qs: Q[] = reviewRound<Q>(`banding:${part}:${l2 ? 2 : 1}`, make, idOf, itemOf);
  const icon = l2 ? BANDING_PART_ICON2[part as BandingPart2] : BANDING_PART_ICON[part as BandingPart];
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
      recordAnswer(ok, { id: l2 ? bandingItem2(q as BandingQuestion2) : bandingItem(q as BandingQuestion), game: 'banding', answer: answer ?? null, right: q.reading.text });
      if (!ok) followUp(qs, i, make, { idOf, kindOf: (x) => `${x.dir}:${(x as { ch?: number }).ch ?? ''}`, key: `banding:${part}:${l2 ? 2 : 1}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        readingBox(q.reading),
        meaningLine(q.meaning),
        h('div', { class: 'row' }, button('📊 ' + t('banding.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost nm-fb-chart'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    if (q.dir === 'build') body.append(builder(q as BandingQuestion, finish));
    else {
      const pics = q.options[0].kind !== 'ms';
      const list = h('div', { class: 'options nm-options' + (pics ? ' kala-options-pics banding-options-pics' : '') });
      q.options.forEach((o, k) => {
        const b = h('button', { class: 'opt nm-opt kala-opt banding-opt', type: 'button', 'data-right': String(k === q.answer) }, shownEl(o, false)) as HTMLButtonElement;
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
        { class: 'screen nm nm-round kala kala-round banding banding-round' + (l2 ? ' kala-round2 banding-round2' : ''), 'data-part': part, 'data-dir': q.dir },
        topBar(`${icon} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part, l2)),
        actionLine(actionFor(q.dir, !!q.options.length && q.options[0].kind !== 'ms'), t(promptKey(q))),
        stage,
        body,
        feedback,
      ),
    );
    stage.replaceChildren(shownEl(q.shown, true));
    if (q.questionMeaning) stage.append(meaningLine(q.questionMeaning));
    // The answer is in this picture: full size, so every value is readable.
    if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue banding-pic' }, shownPicture(q.cue, false)));
  };
  const summary = () => {
    // Rounds played per part, for the progress report (practice only). Level 2 rounds are kept apart (state.banding2).
    update((s) => {
      const r = (((l2 ? (s.banding2 ??= {}) : (s.banding ??= {})).ms ??= {})[part] ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    const onward = nextCard(go, ofIdea(`banding:${l2 ? 'ms2' : 'ms'}:${part}`), { quiet: !passOn(right, qs.length) });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala banding' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h('div', { class: 'stack' }, button(t('nm.again'), () => playRound(root, go, part, l2), againClass(!onward || !passOn(right, qs.length))), button('📊 ' + t('banding.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost btn-wide'), button(t('banding.back'), () => go('banding/ms'), 'btn btn-ghost btn-wide'), homeButton(go)),
        hanashishou(part, l2),
      ),
    );
  };
  next();
}

/** «Next in Hanashishou 話匠»: no episode is known to practise comparison yet, so the summary says so. */
function hanashishou(part: AnyPart, l2 = false): HTMLElement {
  const eps = l2 ? HS_EPISODES2[part as BandingPart2] : HS_EPISODES[part as BandingPart];
  return h(
    'section',
    { class: 'card-box stack kala-hs banding-hs' },
    h('h2', { class: 'h3' }, t('banding.hs.title')),
    eps.length ? h('ul', { class: 'word-list' }, eps.map((e) => h('li', null, `${e.pack}/${e.episode}`))) : h('p', { class: 'small muted' }, t('banding.hs.none')),
  );
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: BandingQuestion, finish: (ok: boolean, answer?: string | null) => void): HTMLElement {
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
