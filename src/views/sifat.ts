// Warna & Saiz (形容詞): a standalone drill for Malay adjectives, Level 1 = chapter 5 (with the chapter 3 measures).
// Built like Lebih & Paling and Sebab & Kalau: a hub, a screen per part with a «Read first» card, a hands-on explorer and
// draft memory hooks, an 8-question round, and a summary. Every item shows its meaning as a picture (sifat-pictures.ts).
// Practice only: nothing here touches the review schedule. Route #/sifat/ms[/<part>].
// Level: every part is open from day one at chapter 5. From chapter 6 (the learner's chapter, or teacher mode) the «yang» part
// also asks «Yang mana?» (ledger L-0279, Ch6); the chapter 6 rows and items carry a «Bab 6» label in teacher mode and on the cards.
// Level 2 (#/sifat/ms/<part>/2): warna, saiz and susunan from chapter 8, «yang» from chapter 15; a learner before chapter 8
// never sees it. Level 2 rounds have their own records (state.sifat2) and mistake IDs (sifat:ms2:…).
import { followUp, recordAnswer, reviewRound } from '../core/review';
import { HANASHISHOU_URL } from '../core/bridge';
import { PELANGI_MS } from '../core/pelangi';
import { getLang, t } from '../core/i18n';
import { hsPlayUrl } from '../core/kala';
import { currentChapter } from '../core/progress';
import {
  buildMatches, claimMeaning, claimReading, COLOUR_NOUNS, DRINK_NOUNS, explorerPicture, explorerSays, explorerStart, FEELS, FOOD_TASTES,
  HS_CONCEPT, HS_EPISODES, IS_GROUPS, MANA_BASE_SETS, NOUN_COLOURS, nounOf, PAIRS, pairOf, PART_EXT, pictureFor, readFirstRows, round, SIFAT_CHAPTER, SIFAT_EXT_CHAPTER, SIFAT_JA_REVIEW,
  SIFAT_PART_ICON, SIFAT_PART_MS, SIFAT_PARTS, sifatItem, sifatLevel, sifatLevel2, TASTE_FOODS, tasteOf, TEMP_NOUNS, TEMPS, YANG_SETS, attrKind, colourOf, feelOf,
  ATTR2, claimChapter, COMBO_SETS, FEATURES, HATS, hairOf, L2_PART_CHAPTER, L2_PARTS, l2Open, LOST, NOUN_COLOURS2, PHRASE_PAIRS2_IDS, SHADE_BASES, SHADE_NOUNS, SHIRTS, SHOES, TONES, TROUSERS, YANG2_BASE_SETS, colourNouns2, pairs2, round2,
  type ExplorerPick, type Feature, type Hair, type Sex, type SifatLevel, type SifatLevel2, type SifatPart, type SifatQuestion, type SifatShown, type Temp,
} from '../core/sifat';
import { update } from '../core/state';
import { isTeacherMode } from '../core/teacher';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { readingBox } from './nombor';
import { readFirstCard } from './readfirst';
import { colourLabel, sifatPicture } from './sifat-pictures';
import { againClass, homeButton, nextCard, ofIdea, passOn } from './next';
import { topBar } from './widgets';
import { ladderLinks } from './konsep';
import { renderAbc } from './sifat-abc';
import { actionFor, actionLine } from './action';
import { renderPelangi } from './pelangi';

const canSpeak = () => typeof speechSynthesis !== 'undefined';

function listen(text: string): HTMLElement | null {
  if (!canSpeak()) return null;
  return button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen');
}

const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
function meaningLine(m: { en: string; ja: string }): HTMLElement {
  return h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
}

function voiceNote(): HTMLElement {
  const note = h('p', { class: 'muted small nm-voice-note' });
  if (!canSpeak()) note.textContent = t('nm.no_voice');
  else void voiceKind().then((k) => k === 'none' && (note.textContent = t('nm.no_voice')));
  return note;
}

function levelLine(part?: SifatPart, level: SifatLevel = drillLevel()): HTMLElement {
  return h(
    'div',
    { class: 'kala-level' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('sifat.level1')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: SIFAT_CHAPTER })),
    // The «yang» part also reaches chapter 6 («Yang mana?») once the learner has.
    part && PART_EXT[part] && level >= SIFAT_EXT_CHAPTER ? h('span', { class: 'kala-chip kala-chip-ch sifat-ext-chip' }, '📘 + ' + t('common.chapter', { n: SIFAT_EXT_CHAPTER })) : null,
  );
}

/**
 * The level of this screen: 6 once the learner has reached chapter 6 (or on a teacher's device, where everything is open),
 * otherwise 5, so a chapter 5 learner never meets «Yang mana?».
 */
export function drillLevel(): SifatLevel {
  return isTeacherMode() ? 6 : sifatLevel(currentChapter());
}
/** The label a chapter 6 item carries in teacher mode (and on the Read-first rows): «Bab 6». */
export const BAB6 = 'Bab 6';
const bab6 = (cls = ''): HTMLElement => h('span', { class: 'sifat-bab' + (cls ? ' ' + cls : ''), lang: 'ms', 'data-ch': '6' }, t('sifat.bab6'));
/** «Bab 8», «Bab 15»: the chapter a Level 2 item or row belongs to. */
const babN = (n: number): HTMLElement => (n === 6 ? bab6() : h('span', { class: 'sifat-bab', lang: 'ms', 'data-ch': String(n) }, t('sifat.babn', { n })));

/**
 * The Level 2 level of this screen: 15 on a teacher's device, otherwise the learner's (8 from chapter 8, 15 from chapter 15),
 * or null before chapter 8 (Level 2 is not shown).
 */
export function drillLevel2(): SifatLevel2 | null {
  return isTeacherMode() ? 15 : sifatLevel2(currentChapter());
}
/** Is Level 2 of a part open here? */
const l2Here = (part: SifatPart): SifatLevel2 | null => {
  const l = drillLevel2();
  return l && l2Open(part, l) ? l : null;
};

function levelLine2(level: SifatLevel2): HTMLElement {
  return h(
    'div',
    { class: 'kala-level sifat-level2-line' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('sifat.level2')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: 8 })),
    level >= 15 ? h('span', { class: 'kala-chip kala-chip-ch sifat-ext-chip' }, '📘 + ' + t('common.chapter', { n: 15 })) : null,
  );
}

/** Level 1 | Level 2 on a part's screen (only where the part's Level 2 is open). */
function levelPicker(part: SifatPart, l2: boolean, go: (r: string) => void): HTMLElement | null {
  if (!l2Here(part)) return null;
  const b = (on: boolean, label: string, route: string, lv: string) =>
    h('button', { class: 'btn btn-small kala-chip-btn sifat-level-btn' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(on), 'data-level': lv, onclick: () => !on && go(route) }, label);
  return h('div', { class: 'row kala-chips sifat-level-pick', role: 'radiogroup', 'aria-label': t('sifat.level') }, b(!l2, t('sifat.level1'), `sifat/ms/${part}`, '1'), b(l2, t('sifat.level2'), `sifat/ms/${part}/2`, '2'));
}

/** «Show names» in questions: colour names under the swatches, for colour-blind learners. Off by default, kept for the session. */
let showNames = false;

// ---------------------------------------------------------------- Read first

/** The «Read first» card of a part: built from readFirstRows(), the same claims and pictures the items use. */
export function sifatReadFirst(part: SifatPart, open = true, level: SifatLevel = drillLevel()): HTMLElement {
  type Row = ReturnType<typeof readFirstRows>[number];
  const item = (r: Omit<Row, 'versus' | 'heading'>) => ({
    form: r.form,
    use: typeof r.use === 'string' ? t(r.use) : meaningOf(r.use),
    example: r.say ? { text: r.say.ms, variants: [] } : claimReading(r.example),
    meaning: r.say ? { en: r.say.en, ja: r.say.ja } : claimMeaning(r.example),
    picture: sifatPicture(pictureFor(r.example), { small: true, names: true, words: true }),
    wrong: r.wrong,
    chip: r.ch ? t(r.ch === 6 ? 'sifat.bab6' : 'sifat.babn', { n: r.ch }) : undefined,
  });
  const items = readFirstRows(part, level).map((r) => ({ ...item(r), ...(r.versus ? { versus: item(r.versus), heading: t(r.heading!) } : {}) }));
  return readFirstCard({
    items,
    open,
    jaPending: SIFAT_JA_REVIEW === 'pending',
    slot: (id) => t('sifat.slot.' + id),
    note: t(level >= 8 ? 'sifat.rf2.note.' + part : 'sifat.rf.note.' + part),
    cls: 'sifat-readfirst' + (level >= 8 ? ' sifat-readfirst2' : ''),
  });
}

function openReadFirst(part: SifatPart, level: SifatLevel = drillLevel()): void {
  void sheet((close) => [sifatReadFirst(part, true, level), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: t('rf.title') });
  requestAnimationFrame(() => document.querySelector('.sheet')?.scrollTo(0, 0));
}

/** The way to the rainbow slider: on the hub and on the colours part, beside the trainer. */
const pelangiLink = (go: (r: string) => void): HTMLElement =>
  h('button', { class: 'list-item nm-part-item pl-hub-item', type: 'button', onclick: () => go('sifat/ms/pelangi') }, h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, '🌈  '), h('span', { lang: 'ms' }, PELANGI_MS)), h('span', { class: 'muted small' }, t('pelangi.hub')));

// ---------------------------------------------------------------- hub

export function renderSifat(root: HTMLElement, go: (r: string) => void, lang?: string, arg?: string, sub?: string): void {
  stopSpeech();
  // Malay only for now; #/sifat and any other language show the Malay hub.
  if (lang !== 'ms') return void history.replaceState(null, '', '#/sifat/ms'), renderSifat(root, go, 'ms', arg);
  // #/sifat/ms/abc[/<step>]: the A·B·C comparison pack (sifat-abc.ts).
  if (arg === 'abc') return renderAbc(root, go, sub);
  // #/sifat/ms/pelangi: the rainbow colour slider (pelangi.ts).
  if (arg === 'pelangi') return renderPelangi(root, go);
  if (arg && (SIFAT_PARTS as string[]).includes(arg)) {
    // #/sifat/ms/<part>/2 is Level 2; where it is not open (before chapter 8, or «yang» before 15) the Level 1 screen shows.
    if (sub === '2' && !l2Here(arg as SifatPart)) return void history.replaceState(null, '', `#/sifat/ms/${arg}`), renderPart(root, go, arg as SifatPart);
    return renderPart(root, go, arg as SifatPart, sub === '2');
  }
  const ui = getLang();
  const level = drillLevel();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat', 'data-level': String(level) },
      topBar('🎨 ' + t('sifat.title'), () => go('')),
      h('p', { class: 'lead' }, t('sifat.lead')),
      levelLine(),
      h(
        'div',
        { class: 'list' },
        SIFAT_PARTS.map((p, i) =>
          h(
            'button',
            { class: 'list-item nm-part-item sifat-part-item', type: 'button', 'data-part': p, onclick: () => go(`sifat/ms/${p}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, SIFAT_PART_ICON[p] + '  '), `${i + 1}. `, h('span', { lang: 'ms' }, SIFAT_PART_MS[p]), PART_EXT[p] && level >= SIFAT_EXT_CHAPTER ? h('span', { class: 'kala-chip kala-chip-ch sifat-ext-chip' }, '📘 + ' + SIFAT_EXT_CHAPTER) : null),
            ui === 'ms' ? null : h('span', { class: 'muted small' }, t('sifat.part.' + p)),
          ),
        ),
      ),
      pelangiLink(go),
      h(
        'section',
        { class: 'stack abc-hub' },
        h('h2', null, '🔤 ' + t('abc.title')),
        h('button', { class: 'list-item nm-part-item abc-hub-item', type: 'button', onclick: () => go('sifat/ms/abc') }, h('span', { class: 'li-title', lang: 'ms' }, 'besar → lebih besar → paling besar → terbesar'), h('span', { class: 'muted small' }, t('abc.hub'))),
      ),
      hubLevel2(go),
      ladderLinks('sifat'),
      voiceNote(),
    ),
  );
}

/** The hub's Level 2 section: shown from chapter 8 (or on a teacher's device); «yang» waits for chapter 15. */
function hubLevel2(go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level) return null;
  const ui = getLang();
  return h(
    'section',
    { class: 'stack sifat-l2', 'data-level': String(level) },
    h('h2', { class: 'sifat-l2-title' }, t('sifat.level2')),
    h('p', { class: 'small muted' }, t('sifat.lead2')),
    levelLine2(level),
    h(
      'div',
      { class: 'list' },
      L2_PARTS.map((p) => {
        const open = l2Open(p, level);
        const ch = L2_PART_CHAPTER[p]!;
        return h(
          'button',
          { class: 'list-item nm-part-item sifat-part-item sifat-l2-item' + (open ? '' : ' sifat-locked'), type: 'button', 'data-part': p, 'data-level': '2', disabled: !open, onclick: () => open && go(`sifat/ms/${p}/2`) },
          h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, SIFAT_PART_ICON[p] + '  '), h('span', { lang: 'ms' }, SIFAT_PART_MS[p]), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + ch)),
          ui === 'ms' && open ? null : h('span', { class: 'muted small' }, open ? t('sifat.part2.' + p) : t('sifat.locked', { n: ch })),
        );
      }),
    ),
  );
}

// ---------------------------------------------------------------- part screen

function renderPart(root: HTMLElement, go: (r: string) => void, part: SifatPart, l2 = false): void {
  const ui = getLang();
  const level: SifatLevel = l2 ? l2Here(part)! : drillLevel();
  const hooks = [1, 2].map((n) => h('li', null, t(`sifat.${l2 ? 'hook2' : 'hook'}.${part}.${n}`)));
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sifat' + (l2 ? ' sifat-level2' : ''), 'data-part': part, 'data-level': String(level), 'data-l': l2 ? '2' : '1' },
      topBar(`${SIFAT_PART_ICON[part]} ${SIFAT_PART_MS[part]}`, () => go('sifat/ms')),
      ui === 'ms' ? null : h('p', { class: 'muted' }, t((l2 ? 'sifat.part2.' : 'sifat.part.') + part)),
      levelPicker(part, l2, go),
      l2 ? levelLine2(level as SifatLevel2) : levelLine(part, level),
      sifatReadFirst(part, true, level),
      button(t('nm.play'), () => playRound(root, go, part, l2), 'btn btn-primary btn-wide nm-play sifat-play'),
      h('section', { class: 'card-box nm-explore sifat-explore' }, h('h2', { class: 'h3' }, t('nm.explore')), l2 ? explorer2(part, level as SifatLevel2) : explorer(part, level)),
      part === 'warna' ? pelangiLink(go) : null,
      voiceNote(),
      h('section', { class: 'card-box' }, h('h2', { class: 'h3' }, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, hooks)),
    ),
  );
}

/**
 * The explorer: put a picture together (a thing and its colour, two of a thing and which one is meant, a drink and its
 * temperature, a food and its taste, a face, a choice); the Malay follows at once, standard form first and variants labelled,
 * with a voice button. Every sentence comes from explorerSays() in the core, which the guard reads.
 */
export function explorer(part: SifatPart, level: SifatLevel = drillLevel()): HTMLElement {
  const chip = (label: string | Array<HTMLElement | string | null>, on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);
  const group = (labelKey: string, cls: string) => h('div', { class: 'row kala-chips ' + cls, role: 'radiogroup', 'aria-label': t(labelKey) });
  const picker = (labelKey: string, el: HTMLElement) => h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t(labelKey)), el);
  const ms = (text: string) => [h('span', { lang: 'ms' }, text)];
  const dot = (colour: string) => h('span', { class: 'sf-dot', style: `background:${colourOf(colour).hex}`, 'aria-hidden': 'true' });

  const stage = h('div', { class: 'nm-stage sifat-stage' });
  const out = h('div', { class: 'nm-reading-slot sifat-out' });
  const controls = h('div', { class: 'stack sifat-control' });
  let pick: ExplorerPick = explorerStart(part);

  const say = () => {
    const said = explorerSays(part, pick);
    const inBox = new Set([said.main.reading.text, ...said.main.reading.variants.map((v) => v.text)]);
    const also = said.also.filter((s) => !inBox.has(s.reading.text));
    stage.replaceChildren(sifatPicture(explorerPicture(pick), { names: true, words: true }));
    out.replaceChildren(
      ...(pick.kind === 'which' ? [h('p', { class: 'small sifat-bab-line' }, bab6())] : []),
      ...(said.ask ? [h('div', { class: 'nm-ms-prompt sifat-ask' }, h('b', { lang: 'ms' }, said.ask.ms), listen(said.ask.ms)), meaningLine(said.ask), h('p', { class: 'sifat-ask-answer' }, h('b', { lang: 'ms' }, said.ask.answer.text), said.ask.answer.variants.map((v) => h('span', { class: 'small muted' }, ' · ', t('nm.label.' + v.label), ': ', h('span', { lang: 'ms' }, v.text))))] : []),
      readingBox(said.main.reading),
      meaningLine(said.main),
      ...(said.more ?? []).flatMap((m) => [h('div', { class: 'nm-ms-prompt sifat-ask sifat-more' }, h('b', { lang: 'ms' }, m.ms), listen(m.ms)), meaningLine(m)]),
      ...(said.note ? [h('p', { class: 'small kala-note sifat-note', 'data-note': said.note }, t(said.note))] : []),
      ...(also.length ? [h('div', { class: 'sifat-also' }, h('p', { class: 'small kala-pick-label' }, t('sifat.also')), h('ul', { class: 'word-list' }, also.map((s) => h('li', null, h('span', { lang: 'ms' }, s.reading.text), h('span', { class: 'small muted' }, ' = ', meaningOf(s))))))] : []),
    );
  };

  const nounChips = (nouns: string[], current: string, set: (n: string) => void, cls: string) => {
    const g = group('sifat.thing', cls);
    g.append(...nouns.map((n) => chip(ms(n === 'hari' ? 'hari ini' : nounOf(n).ms), current === n, () => set(n), ' sifat-noun')));
    return picker('sifat.thing', g);
  };
  const tempChips = (current: Temp, set: (t: Temp) => void) => {
    const g = group('sifat.temp', 'sifat-temps');
    g.append(...(['panas', 'sejuk'] as Temp[]).map((x) => chip(ms(TEMPS[x].ms), current === x, () => set(x), ' sifat-temp')));
    return picker('sifat.temp', g);
  };
  const colourChips = (n: string, current: string, set: (c: string) => void) => {
    const g = group('sifat.colour', 'sifat-colours');
    g.append(...NOUN_COLOURS[n].map((c) => chip([dot(c), h('span', { lang: 'ms' }, colourOf(c).ms), colourLabel(c) ? h('span', { class: 'small muted' }, ' ' + colourLabel(c)) : null], current === c, () => set(c), ' sifat-colour')));
    return picker('sifat.colour', g);
  };
  const pairChips = (pairs: string[], current: string, set: (p: string) => void) => {
    const g = group('sifat.pair', 'sifat-pairs');
    g.append(...pairs.map((id) => chip(ms(`${pairOf(id).poles[0].ms} / ${pairOf(id).poles[1].ms}`), current === id, () => set(id), ' sifat-pair')));
    return picker('sifat.pair', g);
  };
  const markChips = (current: 0 | 1, set: (m: 0 | 1) => void) => {
    const g = group('sifat.mark', 'sifat-marks');
    g.append(...([0, 1] as const).map((m) => chip(t('sifat.mark.' + m), current === m, () => set(m), ' sifat-mark')));
    return picker('sifat.mark', g);
  };
  const whoChips = (current: 'saya' | 'dia', set: (w: 'saya' | 'dia') => void) => {
    const g = group('sifat.who', 'sifat-whos');
    g.append(...(['saya', 'dia'] as const).map((w) => chip(ms(w), current === w, () => set(w), ' sifat-who')));
    return picker('sifat.who', g);
  };
  const modeChips = (modes: Array<[string, boolean, () => void]>) => {
    const g = group('sifat.mode', 'sifat-modes');
    g.append(...modes.map(([key, on, f]) => chip(t('sifat.mode.' + key), on, f, ' sifat-mode-' + key)));
    return picker('sifat.mode', g);
  };

  const draw = () => {
    const rows: HTMLElement[] = [];
    const p = pick;
    const set = (x: ExplorerPick) => () => ((pick = x), draw());
    switch (p.kind) {
      case 'colour':
        rows.push(
          nounChips(COLOUR_NOUNS, p.noun, (n) => set({ ...p, noun: n, colour: NOUN_COLOURS[n].includes(p.colour) ? p.colour : NOUN_COLOURS[n][0] })(), 'sifat-nouns'),
          colourChips(p.noun, p.colour, (c) => set({ ...p, colour: c })()),
        );
        break;
      case 'size':
      case 'neg': {
        const pairs = PAIRS.filter((P) => p.kind === 'size' || P.subj !== 'phrase').map((P) => P.id);
        if (p.kind === 'neg') rows.push(modeChips([['size', true, () => {}], ['temp', false, set({ kind: 'negtemp', noun: 'kopi', t: 'sejuk' })], ['bukan', false, set({ kind: 'is', is: 'mangga', not: 'epal' })]]));
        rows.push(pairChips(pairs, p.pair, (id) => set({ ...p, pair: id, noun: pairOf(id).nouns[0] })()));
        const P = pairOf(p.pair);
        if (P.subj !== 'pronoun' && P.nouns.length > 1) rows.push(nounChips(P.nouns, p.noun, (n) => set({ ...p, noun: n })(), 'sifat-nouns'));
        rows.push(markChips(p.mark, (m) => set({ ...p, mark: m })()));
        break;
      }
      case 'negtemp':
        rows.push(modeChips([['size', false, set({ kind: 'neg', pair: 'besar', noun: 'rumah', mark: 1 })], ['temp', true, () => {}], ['bukan', false, set({ kind: 'is', is: 'mangga', not: 'epal' })]]));
        rows.push(nounChips(TEMP_NOUNS, p.noun, (n) => set({ ...p, noun: n })(), 'sifat-nouns'), tempChips(p.t, (x) => set({ ...p, t: x })()));
        break;
      case 'is': {
        rows.push(modeChips([['size', false, set({ kind: 'neg', pair: 'besar', noun: 'rumah', mark: 1 })], ['temp', false, set({ kind: 'negtemp', noun: 'kopi', t: 'sejuk' })], ['bukan', true, () => {}]]));
        const all = IS_GROUPS.flat();
        const grp = IS_GROUPS.find((g) => g.includes(p.is))!;
        rows.push(nounChips(all, p.is, (n) => {
          const g = IS_GROUPS.find((x) => x.includes(n))!;
          set({ kind: 'is', is: n, not: g.includes(p.not) && p.not !== n ? p.not : g.find((x) => x !== n)! })();
        }, 'sifat-nouns'));
        const nots = group('sifat.not', 'sifat-nots');
        nots.append(...grp.filter((n) => n !== p.is).map((n) => chip(ms(`bukan ${nounOf(n).ms}`), p.not === n, () => set({ ...p, not: n })(), ' sifat-not')));
        rows.push(picker('sifat.not', nots));
        break;
      }
      case 'phrase': {
        rows.push(modeChips([
          ['colour', p.mode === 'colour', set({ kind: 'phrase', mode: 'colour', noun: 'rumah', colour: 'merah' })],
          ['size', p.mode === 'size', set({ kind: 'phrase', mode: 'size', noun: 'rumah', pair: 'besar', pole: 0 })],
          ['temp', p.mode === 'temp', set({ kind: 'phrase', mode: 'temp', noun: 'kopi', t: 'panas' })],
        ]));
        if (p.mode === 'colour') rows.push(nounChips(COLOUR_NOUNS, p.noun, (n) => set({ ...p, noun: n, colour: NOUN_COLOURS[n].includes(p.colour!) ? p.colour : NOUN_COLOURS[n][0] })(), 'sifat-nouns'), colourChips(p.noun, p.colour!, (c) => set({ ...p, colour: c })()));
        else if (p.mode === 'temp') rows.push(nounChips(TEMP_NOUNS.filter((n) => n !== 'hari'), p.noun, (n) => set({ ...p, noun: n })(), 'sifat-nouns'), tempChips(p.t!, (x) => set({ ...p, t: x })()));
        else {
          const ids = ['besar', 'panjang', 'harga'];
          rows.push(pairChips(ids, p.pair!, (id) => set({ ...p, pair: id, noun: pairOf(id).nouns[0] })()), nounChips(pairOf(p.pair!).nouns, p.noun, (n) => set({ ...p, noun: n })(), 'sifat-nouns'));
          const poles = group('sifat.adj', 'sifat-poles');
          poles.append(...([0, 1] as const).map((k) => chip(ms(pairOf(p.pair!).poles[k].ms), p.pole === k, () => set({ ...p, pole: k })(), ' sifat-pole')));
          rows.push(picker('sifat.adj', poles));
        }
        break;
      }
      case 'choice':
      case 'which': {
        // «yang» at chapter 5 is the choice; from chapter 6 «Yang mana?» is a second mode (labelled «Bab 6»).
        if (level >= SIFAT_EXT_CHAPTER) rows.push(modeChips([['yang', p.kind === 'choice', set({ kind: 'choice', set: 2, pick: 0 })], ['mana', p.kind === 'which', set({ kind: 'which', set: 0, pick: 0 })]]));
        if (p.kind === 'choice') {
          const sets = group('sifat.set', 'sifat-sets');
          sets.append(...YANG_SETS.map((S, i) => chip(ms(`${nounOf(S.noun).ms}: ${S.opts.map((a) => (attrKind(a) === 'colour' ? colourOf(a).ms : a)).join(' / ')}`), p.set === i, () => set({ kind: 'choice', set: i, pick: 0 })(), ' sifat-set')));
          const S = YANG_SETS[p.set];
          const which = group('sifat.pick', 'sifat-picks');
          which.append(...([0, 1] as const).map((k) => chip(['✓ ', h('span', { lang: 'ms' }, attrKind(S.opts[k]) === 'colour' ? colourOf(S.opts[k]).ms : S.opts[k])], p.pick === k, () => set({ ...p, pick: k })(), ' sifat-pick')));
          rows.push(picker('sifat.set', sets), picker('sifat.pick', which));
        } else {
          const sets = group('sifat.set', 'sifat-sets sifat-mana-sets');
          const attrName = (a: string) => (attrKind(a) === 'colour' ? colourOf(a).ms : a);
          sets.append(...MANA_BASE_SETS.map((S, i) => chip(ms(`${nounOf(S.noun).ms}: ${S.items.map(attrName).join(' / ')}`), p.set === i, () => set({ kind: 'which', set: i, pick: 0 })(), ' sifat-set')));
          const S = MANA_BASE_SETS[p.set];
          const which = group('sifat.pick', 'sifat-picks');
          which.append(...S.items.map((a, k) => chip(['✓ ', h('span', { lang: 'ms' }, attrName(a))], p.pick === k, () => set({ ...p, pick: k })(), ' sifat-pick')));
          rows.push(picker('sifat.set', sets), picker('sifat.pick', which));
        }
        break;
      }
      case 'taste':
      case 'feel':
      case 'temp': {
        if (part === 'rasa')
          rows.push(modeChips([['taste', p.kind === 'taste', set({ kind: 'taste', food: 'kopi', taste: 'pahit' })], ['temp', p.kind === 'temp', set({ kind: 'temp', noun: 'kopi', t: 'panas' })]]));
        else if (part === 'perasaan')
          rows.push(modeChips([['feel', p.kind === 'feel', set({ kind: 'feel', feel: 'penat' })], ['day', p.kind === 'temp', set({ kind: 'temp', noun: 'hari', t: 'panas' })]]));
        if (p.kind === 'taste') {
          rows.push(nounChips(TASTE_FOODS, p.food, (f) => set({ ...p, food: f, taste: FOOD_TASTES[f].drawn.includes(p.taste) ? p.taste : FOOD_TASTES[f].drawn[0] })(), 'sifat-nouns'));
          const tastes = group('sifat.taste', 'sifat-tastes');
          tastes.append(...FOOD_TASTES[p.food].drawn.map((x) => chip(ms(tasteOf(x).ms), p.taste === x, () => set({ ...p, taste: x })(), ' sifat-taste')));
          rows.push(picker('sifat.taste', tastes));
        } else if (p.kind === 'feel') {
          // «Saya rasa …» (the speaker) or «Dia rasa …» (someone else, an arrow on the face).
          rows.push(whoChips(p.who ?? 'saya', (w) => set({ kind: 'feel', feel: p.feel, ...(w === 'dia' ? { who: 'dia' as const } : {}) })()));
          const feels = group('sifat.feel', 'sifat-feels');
          feels.append(...FEELS.map((F) => chip(ms(F.ms), p.feel === F.id, () => set({ kind: 'feel', feel: F.id, ...(p.who ? { who: p.who } : {}) })(), ' sifat-feel')));
          rows.push(picker('sifat.feel', feels));
        } else if (part === 'rasa') rows.push(nounChips(DRINK_NOUNS, p.noun, (n) => set({ ...p, noun: n })(), 'sifat-nouns'), tempChips(p.t, (x) => set({ ...p, t: x })()));
        // perasaan's day: one picture («Hari ini panas.»), nothing to choose.
        break;
      }
    }
    controls.replaceChildren(...rows);
    say();
  };
  draw();
  return h('div', { class: 'stack' }, actionLine('explore', null, { text: t('sifat.explore_hint.' + part) }), stage, out, controls);
}

/**
 * The Level 2 explorer: the same idea with the chapter 8 and 15 pictures (things you buy and carry, a colour and a size on one
 * thing, shades, lost things, people and what they wear, «yang» + a clause). Every sentence comes from explorerSays() at the
 * Level 2 level, which the guard reads; the «Bab 8» / «Bab 15» chip says which chapter the picture's sentence belongs to.
 */
export function explorer2(part: SifatPart, level: SifatLevel2): HTMLElement {
  const chip = (label: string | Array<HTMLElement | string | null>, on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);
  const picker = (labelKey: string, cls: string, chips: HTMLElement[]) =>
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t(labelKey)), h('div', { class: 'row kala-chips ' + cls, role: 'radiogroup', 'aria-label': t(labelKey) }, chips));
  const ms = (text: string) => [h('span', { lang: 'ms' }, text)];
  const dot = (hex: string) => h('span', { class: 'sf-dot', style: `background:${hex}`, 'aria-hidden': 'true' });
  const colourChip = (c: string, on: boolean, f: () => void) => chip([dot(colourOf(c).hex), h('span', { lang: 'ms' }, colourOf(c).ms), colourLabel(c) ? h('span', { class: 'small muted' }, ' ' + colourLabel(c)) : null], on, f, ' sifat-colour');
  const pairLabel = (id: string) => `${pairOf(id).poles[0].ms} / ${pairOf(id).poles[1].ms}`;

  const stage = h('div', { class: 'nm-stage sifat-stage' });
  const out = h('div', { class: 'nm-reading-slot sifat-out' });
  const controls = h('div', { class: 'stack sifat-control' });
  let pick: ExplorerPick = explorerStart(part, level);

  const say = () => {
    const said = explorerSays(part, pick, level);
    const inBox = new Set([said.main.reading.text, ...said.main.reading.variants.map((v) => v.text)]);
    const also = said.also.filter((s) => !inBox.has(s.reading.text));
    stage.replaceChildren(sifatPicture(explorerPicture(pick), { names: true, words: true }));
    out.replaceChildren(
      h('p', { class: 'small sifat-bab-line' }, babN(claimChapter(said.main.claim))),
      ...(said.ask ? [h('div', { class: 'nm-ms-prompt sifat-ask' }, h('b', { lang: 'ms' }, said.ask.ms), listen(said.ask.ms)), meaningLine(said.ask), h('p', { class: 'sifat-ask-answer' }, h('b', { lang: 'ms' }, said.ask.answer.text), said.ask.answer.variants.map((v) => h('span', { class: 'small muted' }, ' · ', t('nm.label.' + v.label), ': ', h('span', { lang: 'ms' }, v.text))))] : []),
      readingBox(said.main.reading),
      meaningLine(said.main),
      ...(said.note ? [h('p', { class: 'small kala-note sifat-note', 'data-note': said.note }, t(said.note))] : []),
      ...(also.length ? [h('div', { class: 'sifat-also' }, h('p', { class: 'small kala-pick-label' }, t('sifat.also')), h('ul', { class: 'word-list' }, also.map((s) => h('li', null, h('span', { lang: 'ms' }, s.reading.text), h('span', { class: 'small muted' }, ' = ', meaningOf(s))))))] : []),
    );
  };

  const nounChips = (nouns: string[], current: string, set: (n: string) => void) =>
    picker('sifat.thing', 'sifat-nouns', nouns.map((n) => chip(ms(nounOf(n).ms), current === n, () => set(n), ' sifat-noun')));
  const markChips = (current: 0 | 1, set: (m: 0 | 1) => void) =>
    picker('sifat.mark', 'sifat-marks', ([0, 1] as const).map((m) => chip(t('sifat.mark.' + m), current === m, () => set(m), ' sifat-mark')));
  const modeChips = (modes: Array<[string, boolean, () => void]>) =>
    picker('sifat.mode', 'sifat-modes', modes.map(([key, on, f]) => chip(t('sifat.mode.' + key), on, f, ' sifat-mode-' + key)));

  const draw = () => {
    const rows: HTMLElement[] = [];
    const p = pick;
    const set = (x: ExplorerPick) => () => ((pick = x), draw());
    const nouns = colourNouns2(level);
    const colourPick = (n: string, c: string) => (NOUN_COLOURS2[n].includes(c) ? c : NOUN_COLOURS2[n][0]);
    switch (part) {
      case 'warna': {
        if (level >= 15)
          rows.push(modeChips([
            ['colour', p.kind === 'colour', set({ kind: 'colour', noun: 'baju', colour: 'biru' })],
            ['shade', p.kind === 'shade', set({ kind: 'shade', noun: 'baju', base: 'biru', mark: 0 })],
            ['lost', p.kind === 'lost', set({ kind: 'lost', noun: 'beg', colour: 'hitam', feature: 'tali' })],
          ]));
        if (p.kind === 'colour')
          rows.push(
            nounChips(nouns, p.noun, (n) => set({ ...p, noun: n, colour: colourPick(n, p.colour) })()),
            picker('sifat.colour', 'sifat-colours', NOUN_COLOURS2[p.noun].map((c) => colourChip(c, p.colour === c, () => set({ ...p, colour: c })()))),
          );
        else if (p.kind === 'shade')
          rows.push(
            nounChips(SHADE_NOUNS, p.noun, (n) => set({ ...p, noun: n })()),
            picker('sifat.base', 'sifat-bases', Object.keys(SHADE_BASES).map((b) => chip([dot(SHADE_BASES[b].gelap), dot(SHADE_BASES[b].muda), h('span', { lang: 'ms' }, ' ' + colourOf(b).ms)], p.base === b, () => set({ ...p, base: b })(), ' sifat-base'))),
            picker('sifat.mark', 'sifat-marks sifat-tones', ([0, 1] as const).map((m) => chip(ms(`${colourOf(p.base).ms} ${TONES[m === 0 ? 'gelap' : 'muda'].ms}`), p.mark === m, () => set({ ...p, mark: m })(), ' sifat-mark'))),
          );
        else if (p.kind === 'lost') {
          const L = LOST[p.noun];
          rows.push(
            nounChips(Object.keys(LOST), p.noun, (n) => set({ ...p, noun: n, colour: LOST[n].colours.includes(p.colour) ? p.colour : LOST[n].colours[0], feature: LOST[n].features.includes(p.feature) ? p.feature : LOST[n].features[0] })()),
            picker('sifat.colour', 'sifat-colours', L.colours.map((c) => colourChip(c, p.colour === c, () => set({ ...p, colour: c })()))),
            picker('sifat.feature', 'sifat-features', L.features.map((f: Feature) => chip(ms(FEATURES[f].ms), p.feature === f, () => set({ ...p, feature: f })(), ' sifat-feature'))),
          );
        }
        break;
      }
      case 'saiz': {
        if (p.kind !== 'size') break;
        const ids = pairs2(level).map((P) => P.id);
        rows.push(
          picker('sifat.pair', 'sifat-pairs', ids.map((id) => chip([h('span', { lang: 'ms' }, pairLabel(id)), pairOf(id).ch === 15 && level >= 15 ? h('span', { class: 'small muted' }, ' · ' + pairOf(id).nouns.map((n) => nounOf(n).ms).join(', ')) : null], p.pair === id, () => set({ ...p, pair: id, noun: pairOf(id).nouns.includes(p.noun) ? p.noun : pairOf(id).nouns[0] })(), ' sifat-pair'))),
        );
        if (pairOf(p.pair).nouns.length > 1) rows.push(nounChips(pairOf(p.pair).nouns, p.noun, (n) => set({ ...p, noun: n })()));
        rows.push(markChips(p.mark, (m) => set({ ...p, mark: m })()));
        break;
      }
      case 'susunan': {
        const phrasePairs = PHRASE_PAIRS2_IDS.filter((id) => (pairOf(id).ch ?? 8) <= level);
        const modes: Array<[string, boolean, () => void]> = [
          ['colour', p.kind === 'phrase' && p.mode === 'colour', set({ kind: 'phrase', mode: 'colour', noun: 'baju', colour: 'biru' })],
          ['size', p.kind === 'phrase' && p.mode === 'size', set({ kind: 'phrase', mode: 'size', noun: 'buku', pair: 'tebal8', pole: 0 })],
          ['combo', p.kind === 'combo', set({ kind: 'combo', set: 0, mark: 0 })],
        ];
        if (level >= 15) modes.push(['wear', p.kind === 'person', set({ kind: 'person', sex: 'lelaki', shirt: 'biru', shoes: 'hitam' })]);
        rows.push(modeChips(modes));
        if (p.kind === 'phrase' && p.mode === 'colour')
          rows.push(
            nounChips(nouns, p.noun, (n) => set({ ...p, noun: n, colour: colourPick(n, p.colour!) })()),
            picker('sifat.colour', 'sifat-colours', NOUN_COLOURS2[p.noun].map((c) => colourChip(c, p.colour === c, () => set({ ...p, colour: c })()))),
          );
        else if (p.kind === 'phrase') {
          rows.push(picker('sifat.pair', 'sifat-pairs', phrasePairs.map((id) => chip(ms(pairLabel(id)), p.pair === id, () => set({ ...p, pair: id, noun: pairOf(id).nouns[0] })(), ' sifat-pair'))));
          if (pairOf(p.pair!).nouns.length > 1) rows.push(nounChips(pairOf(p.pair!).nouns, p.noun, (n) => set({ ...p, noun: n })()));
          rows.push(picker('sifat.adj', 'sifat-poles', ([0, 1] as const).map((k) => chip(ms(pairOf(p.pair!).poles[k].ms), p.pole === k, () => set({ ...p, pole: k })(), ' sifat-pole'))));
        } else if (p.kind === 'combo') {
          const sets = COMBO_SETS.map((S, i) => ({ S, i })).filter(({ S }) => (pairOf(S.pair).ch ?? 8) <= level);
          rows.push(
            picker('sifat.set', 'sifat-sets', sets.map(({ S, i }) => chip([dot(colourOf(S.colours[0]).hex), dot(colourOf(S.colours[1]).hex), h('span', { lang: 'ms' }, ` ${nounOf(S.noun).ms}: ${pairLabel(S.pair)}`)], p.set === i, () => set({ kind: 'combo', set: i, mark: p.mark })(), ' sifat-set'))),
            markChips(p.mark, (m) => set({ ...p, mark: m })()),
          );
        } else if (p.kind === 'person') {
          rows.push(
            picker('sifat.sex', 'sifat-sexes', (['lelaki', 'perempuan'] as Sex[]).map((x) => chip(ms(x), p.sex === x, () => set({ ...p, sex: x })(), ' sifat-sex'))),
            picker('sifat.shirt', 'sifat-shirts', [
              ...SHIRTS.map((c) => colourChip(c, !p.stripes && p.shirt === c, () => { const { stripes: _s, ...rest } = p; set({ ...rest, shirt: c })(); })),
              chip(ms('berjalur'), !!p.stripes, () => set({ ...p, shirt: 'biru', stripes: true })(), ' sifat-stripes'),
            ]),
            picker('sifat.shoes', 'sifat-shoes', SHOES.map((c) => colourChip(c, p.shoes === c, () => set({ ...p, shoes: c })()))),
            picker('sifat.trousers', 'sifat-trousers', [
              chip(t('sifat.wear.none'), !p.trousers, () => { const { trousers: _t, ...rest } = p; set(rest)(); }, ' sifat-notrousers'),
              ...TROUSERS.map((c) => colourChip(c, p.trousers === c, () => set({ ...p, trousers: c })())),
            ]),
            picker('sifat.hat', 'sifat-hats', [
              chip(t('sifat.wear.none'), !p.hat, () => { const { hat: _h, ...rest } = p; set(rest)(); }, ' sifat-nohat'),
              ...HATS.map((c) => colourChip(c, p.hat === c, () => set({ ...p, hat: c })())),
            ]),
            picker('sifat.hair', 'sifat-hair', (['panjang', 'pendek'] as Hair[]).map((x) => chip(ms(x), hairOf(p) === x, () => {
              const { hair: _r, ...rest } = p;
              set(x === (p.sex === 'perempuan' ? 'panjang' : 'pendek') ? rest : { ...rest, hair: x })();
            }, ' sifat-hairlen'))),
            picker('sifat.glasses', 'sifat-glasses', [false, true].map((g) => chip(t('sifat.glasses.' + (g ? 'yes' : 'no')), !!p.glasses === g, () => {
              const { glasses: _g, ...rest } = p;
              set(g ? { ...rest, glasses: true } : rest)();
            }, ' sifat-glass'))),
          );
        }
        break;
      }
      case 'yang': {
        if (p.kind !== 'pick2') break;
        const S = YANG2_BASE_SETS[p.set];
        rows.push(
          picker('sifat.set', 'sifat-sets', YANG2_BASE_SETS.map((X, i) => chip(ms(`${nounOf(X.noun).ms}: ${X.items.map((a) => ATTR2[a].ms).join(' / ')}`), p.set === i, () => set({ kind: 'pick2', set: i, pick: 0 })(), ' sifat-set'))),
          picker('sifat.pick', 'sifat-picks', ([0, 1] as const).map((k) => chip(['✓ ', h('span', { lang: 'ms' }, ATTR2[S.items[k]].ms)], p.pick === k, () => set({ ...p, pick: k })(), ' sifat-pick'))),
        );
        break;
      }
    }
    controls.replaceChildren(...rows);
    say();
  };
  draw();
  return h('div', { class: 'stack' }, actionLine('explore', null, { text: t('sifat.explore_hint2.' + part) }), stage, out, controls);
}

// ---------------------------------------------------------------- the round

function shownEl(s: SifatShown, big: boolean, o: { words?: boolean } = {}): HTMLElement {
  if (s.kind === 'ms') return big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, s.text), listen(s.text)) : h('span', { lang: 'ms' }, s.text);
  return h('div', { class: 'kala-pic sifat-pic' + (big ? ' kala-pic-big' : '') }, sifatPicture(s, { small: !big, names: showNames || !!o.words, words: o.words }));
}

/** The instruction for a question. */
export function promptKey(q: SifatQuestion): string {
  return q.prompt ?? 'sifat.q.' + q.dir;
}

/** What a learner chose, for the mistake log (a picture as a short description). */
function answerText(o: SifatShown): string {
  switch (o.kind) {
    case 'ms': return o.text;
    case 'obj': return `${nounOf(o.noun).ms} ${colourOf(o.colour).ms}`;
    case 'swatch': return colourOf(o.colour).ms;
    case 'pair': return `${o.noun}: ${pairOf(o.pair).poles[o.mark === o.big ? 0 : 1].ms}`;
    case 'temp': return `${o.noun} ${TEMPS[o.t].ms}`;
    case 'taste': return `${nounOf(o.food).ms} ${tasteOf(o.taste).ms}`;
    case 'face': return `${o.who === 'dia' ? 'dia' : 'saya'} ${feelOf(o.feel).ms}`;
    case 'choice': return `${nounOf(o.noun).ms} ✓ ${o.opts[o.pick]}`;
    case 'which': return `${nounOf(o.noun).ms} ✓ ${o.items[o.pick]}`;
    case 'combo': return `${nounOf(o.noun).ms} ${colourOf(o.colours[o.mark]).ms}: ${pairOf(o.pair).poles[o.mark === 0 ? 0 : 1].ms}`;
    case 'shade': return `${nounOf(o.noun).ms} ${colourOf(o.base).ms} ${o.mark === o.dark ? 'gelap' : 'muda'}`;
    case 'person': return `${o.sex}: baju ${o.stripes ? 'berjalur' : colourOf(o.shirt).ms}, kasut ${colourOf(o.shoes).ms}${o.trousers ? `, seluar ${colourOf(o.trousers).ms}` : ''}${o.hat ? `, topi ${colourOf(o.hat).ms}` : ''}${o.glasses ? ', cermin mata' : ''}, rambut ${hairOf(o)}`;
    case 'lost': return `${nounOf(o.noun).ms} ${colourOf(o.colour).ms}, ${FEATURES[o.feature].ms}`;
    case 'pick2': return `${nounOf(o.noun).ms} ✓ ${ATTR2[o.items[o.pick]].ms}`;
  }
}

/** The picture a question is about, with the Malay words on it (feedback). Pairs show both words. */
function feedbackPicture(q: SifatQuestion): SifatShown | null {
  if (q.dir === 'reply') return q.cue ?? null;
  if (q.dir === 'pick') return q.options[q.answer];
  return q.shown.kind === 'ms' ? null : q.shown;
}

function namesToggle(onChange: () => void): HTMLElement | null {
  // The colour-name labels follow the interface language: none in Malay (the Malay name is the answer, so nothing to show).
  if (getLang() === 'ms') return null;
  const box = h('input', { type: 'checkbox', class: 'sifat-names-toggle' }) as HTMLInputElement;
  box.checked = showNames;
  box.addEventListener('change', () => {
    showNames = box.checked;
    onChange();
  });
  return h('label', { class: 'small sifat-names' }, box, ' ', t('sifat.names'));
}

function playRound(root: HTMLElement, go: (r: string) => void, part: SifatPart, l2 = false): void {
  const level: SifatLevel = l2 ? l2Here(part) ?? 15 : drillLevel();
  const make = () => (l2 ? round2(part, Math.random, 8, level as SifatLevel2) : round(part, Math.random, 8, level));
  const idOf = (q: SifatQuestion) => q.reading.text;
  const qs = reviewRound(`sifat:${part}:${level}`, make, idOf, sifatItem);
  let i = 0;
  let right = 0;
  const next = () => {
    stopSpeech();
    if (i >= qs.length) return summary();
    const q = qs[i];
    const stage = h('div', { class: 'nm-q-stage kala-q-stage' });
    const feedback = h('div', { class: 'nm-feedback', 'aria-live': 'polite' });
    const body = h('div', { class: 'stack' });
    let answered = false;
    const finish = (ok: boolean, answer?: string | null) => {
      answered = true;
      if (ok) right++;
      recordAnswer(ok, { id: sifatItem(q), game: 'sifat', answer: answer ?? null, right: q.reading.text });
      if (!ok) followUp(qs, i, make, { idOf, kindOf: (x) => `${x.dir}:${(x as { ch?: number }).ch ?? ''}`, key: `sifat:${part}:${level}` });
      const pic = feedbackPicture(q);
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        ...(pic ? [h('div', { class: 'kala-pic sifat-pic sifat-fb-pic' }, sifatPicture(pic, { names: true, words: true }))] : []),
        readingBox(q.reading),
        meaningLine(q.meaning),
        h('div', { class: 'row' }, button('📖 ' + t('rf.title'), () => openReadFirst(part, level), 'btn btn-ghost nm-fb-chart sifat-fb-rf'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    const drawStage = () => {
      stage.replaceChildren(shownEl(q.shown, true));
      if (q.questionMeaning) stage.append(meaningLine(q.questionMeaning));
      // The answer is in this picture.
      if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue sifat-pic' }, sifatPicture(q.cue, { names: showNames })));
    };
    const drawOptions = () => {
      if (q.dir === 'build') return;
      const pics = q.options[0].kind !== 'ms';
      const list = h('div', { class: 'options nm-options' + (pics ? ' kala-options-pics sifat-options-pics' : '') });
      q.options.forEach((o, k) => {
        const b = h('button', { class: 'opt nm-opt kala-opt sifat-opt', type: 'button', 'data-right': String(k === q.answer) }, shownEl(o, false)) as HTMLButtonElement;
        b.addEventListener('click', () => {
          list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
          const ok = k === q.answer;
          b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
          if (!ok) list.children[q.answer].classList.add('opt-answer');
          finish(ok, answerText(o));
        });
        list.append(b);
      });
      body.replaceChildren(list);
    };
    if (q.dir === 'build') body.append(builder(q, finish));
    else drawOptions();
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round sifat sifat-round' + (l2 ? ' sifat-round2' : ''), 'data-part': part, 'data-dir': q.dir, ...(q.ch ? { 'data-ch': String(q.ch) } : {}) },
        topBar(`${SIFAT_PART_ICON[part]} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part, l2)),
        actionLine(actionFor(q.dir, !!q.options.length && q.options[0].kind !== 'ms'), [t(promptKey(q)), q.ch && isTeacherMode() ? [' ', babN(q.ch)] : null]),
        namesToggle(() => { drawStage(); if (!answered) drawOptions(); }),
        stage,
        body,
        feedback,
      ),
    );
    drawStage();
  };
  const summary = () => {
    // Rounds played per part, for the progress report (practice only).
    // Level 2 rounds are kept apart (state.sifat2), so the two levels' records never mix.
    update((s) => {
      const r = ((((l2 ? (s.sifat2 ??= {}) : (s.sifat ??= {})).ms ??= {})[part]) ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    const onward = nextCard(go, ofIdea(`sifat:${l2 ? 'ms2' : 'ms'}:${part}`), { quiet: !passOn(right, qs.length) });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala sifat' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h('div', { class: 'stack' }, button(t('nm.again'), () => playRound(root, go, part, l2), againClass(!onward || !passOn(right, qs.length))), button('📖 ' + t('rf.title'), () => openReadFirst(part, level), 'btn btn-ghost btn-wide'), button(t('sifat.back'), () => go('sifat/ms'), 'btn btn-ghost btn-wide'), homeButton(go)),
        hanashishou(part),
      ),
    );
  };
  next();
}

/**
 * «Next in Hanashishou 話匠»: Malay episodes where the learner says these words in a line (checked in the story files).
 * Links carry target=ms, from=katakata, concept=describing and back=#/sifat/ms/<part> (Hanashishou SPEC 8.2).
 */
function hanashishou(part: SifatPart): HTMLElement | null {
  const eps = HS_EPISODES[part];
  if (!eps.length) return null;
  return h(
    'section',
    { class: 'card-box stack kala-hs sifat-hs' },
    h('h2', { class: 'h3' }, t('sifat.hs.title')),
    h('p', { class: 'small' }, t('sifat.hs.body')),
    h('ul', { class: 'word-list' }, eps.map((e) => h('li', null, h('a', { href: hsPlayUrl(HANASHISHOU_URL, e.pack, e.episode, HS_CONCEPT, `#/sifat/ms/${part}`), target: '_blank', rel: 'noopener', class: 'kala-hs-link sifat-hs-link', 'data-episode': `${e.pack}/${e.episode}` }, t(`sifat.hs.ep.${e.episode}`)), h('span', { class: 'small muted' }, ' · ' + t('kala.hs.chapter', { n: e.chapter }))))),
    h('p', { class: 'small muted' }, t('kala.hs.lang')),
  );
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: SifatQuestion, finish: (ok: boolean, answer?: string | null) => void): HTMLElement {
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

