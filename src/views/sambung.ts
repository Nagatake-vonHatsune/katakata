// Sebab & Kalau (つなぎ言葉): a standalone drill for Malay linking words, open from day one, Level 1 = chapters 4 to 7.
// Mirrors Lebih & Paling and Sudah & Selalu: a hub, a screen per part with a hands-on explorer (put two steps in order, pick a
// reason, a 👍 and a 👎, a branch of a fork), a chart, draft memory hooks, an 8-question round, and a summary. Practice only:
// nothing here touches the review schedule. Route #/sambung/ms[/<part>].
import { HANASHISHOU_URL } from '../core/bridge';
import { getLang, t } from '../core/i18n';
import { hsPlayUrl } from '../core/kala';
import {
  actOf, CAUSE_PAIRS, evalPairs, explorerActs, explorerPicture, explorerSays, explorerStart, HS_EPISODES, PART_CHAPTER, propOf, reasonOf, round, RULES,
  SAMBUNG_CHAPTER, SAMBUNG_PART_ICON, SAMBUNG_PART_MS, SAMBUNG_PARTS, sambungItem, buildMatches, STEPS, SUBJ_ORDER, SUBJECTS, thingOf, THINGS,
  type ExplorerPick, type SambungPart, type SambungQuestion, type SambungShown,
} from '../core/sambung';
import { logMistake } from '../core/mistakes';
import { update } from '../core/state';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { readingBox } from './nombor';
import { chartContent, PART_CHART, shownPicture, type SambungChart } from './sambung-charts';
import { topBar } from './widgets';
import { ladderLinks } from './konsep';

const canSpeak = () => typeof speechSynthesis !== 'undefined';

function listen(text: string): HTMLElement | null {
  if (!canSpeak()) return null;
  return button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen');
}

const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
function meaningLine(m: { en: string; ja: string }): HTMLElement {
  return h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
}

export function openChart(id: SambungChart): void {
  void sheet((close) => [chartContent(id), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: t('sambung.chart.' + id) });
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

// ---------------------------------------------------------------- hub

export function renderSambung(root: HTMLElement, go: (r: string) => void, lang?: string, arg?: string): void {
  stopSpeech();
  // Malay only for now (Level 1); #/sambung and any other language show the Malay hub.
  if (lang !== 'ms') return void history.replaceState(null, '', '#/sambung/ms'), renderSambung(root, go, 'ms', arg);
  if (arg && (SAMBUNG_PARTS as string[]).includes(arg)) return renderPart(root, go, arg as SambungPart);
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
        h('h3', null, t('nm.charts')),
        h('div', { class: 'row' }, (['order', 'join'] as SambungChart[]).map((c) => button('📊 ' + t('sambung.chart.' + c), () => openChart(c), 'btn btn-ghost btn-small sambung-chart-open'))),
      ),
      ladderLinks('sambung'),
      voiceNote(),
    ),
  );
}

// ---------------------------------------------------------------- part screen with its explorer

function renderPart(root: HTMLElement, go: (r: string) => void, part: SambungPart): void {
  const ui = getLang();
  const hooks = [1, 2].map((n) => h('li', null, t(`sambung.hook.${part}.${n}`)));
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala sambung', 'data-part': part },
      topBar(`${SAMBUNG_PART_ICON[part]} ${SAMBUNG_PART_MS[part]}`, () => go('sambung/ms')),
      ui === 'ms' ? null : h('p', { class: 'muted' }, t('sambung.part.' + part)),
      levelLine(PART_CHAPTER[part]),
      h('section', { class: 'card-box nm-explore sambung-explore' }, h('h3', null, t('nm.explore')), explorer(part)),
      voiceNote(),
      h(
        'div',
        { class: 'stack' },
        button(t('nm.play'), () => playRound(root, go, part), 'btn btn-primary btn-wide nm-play sambung-play'),
        button('📊 ' + t('sambung.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part]), 'btn btn-ghost btn-wide nm-chart-btn'),
      ),
      h('section', { class: 'card-box' }, h('h3', null, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, hooks)),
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
  return h('div', { class: 'stack' }, h('p', { class: 'small muted' }, t('sambung.explore_hint.' + part)), stage, out, controls);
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
  }
}

function playRound(root: HTMLElement, go: (r: string) => void, part: SambungPart): void {
  const qs = round(part, Math.random);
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
      else logMistake({ id: sambungItem(q), game: 'sambung', answer: answer ?? null, right: q.reading.text });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        readingBox(q.reading),
        meaningLine(q.meaning),
        h('div', { class: 'row' }, button('📊 ' + t('sambung.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part]), 'btn btn-ghost nm-fb-chart'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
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
        { class: 'screen nm nm-round kala kala-round sambung sambung-round', 'data-part': part, 'data-dir': q.dir },
        topBar(`${SAMBUNG_PART_ICON[part]} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part)),
        h('p', { class: 'instruction' }, t(promptKey(q))),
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
    // Rounds played per part, for the progress report (practice only).
    update((s) => {
      const r = (((s.sambung ??= {}).ms ??= {})[part] ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala sambung' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        h('div', { class: 'stack' }, button(t('nm.again'), () => playRound(root, go, part), 'btn btn-primary btn-wide'), button('📊 ' + t('sambung.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part]), 'btn btn-ghost btn-wide'), button(t('sambung.back'), () => go('sambung/ms'), 'btn btn-ghost btn-wide')),
        hanashishou(part),
      ),
    );
  };
  next();
}

/**
 * «Next in Hanashishou 話匠»: Malay episodes where the linker comes up in a line the learner says (checked in the story files).
 * Links carry target=ms, from=katakata, concept=linking and back=#/sambung/ms/<part> (Hanashishou SPEC 8.2), like Sudah & Selalu's.
 */
function hanashishou(part: SambungPart): HTMLElement {
  const eps = HS_EPISODES[part];
  return h(
    'section',
    { class: 'card-box stack kala-hs sambung-hs' },
    h('h3', null, t('sambung.hs.title')),
    h('p', { class: 'small' }, t('sambung.hs.body')),
    h('ul', { class: 'word-list' }, eps.map((e) => h('li', null, h('a', { href: hsPlayUrl(HANASHISHOU_URL, e.pack, e.episode, 'linking', `#/sambung/ms/${part}`), target: '_blank', rel: 'noopener', class: 'kala-hs-link sambung-hs-link', 'data-episode': `${e.pack}/${e.episode}` }, t(`sambung.hs.ep.${e.episode}`)), h('span', { class: 'small muted' }, ' · ' + t('kala.hs.chapter', { n: e.chapter }))))),
    part === 'tetapi' ? h('p', { class: 'small muted' }, t('sambung.hs.tapi')) : null,
    h('p', { class: 'small muted' }, t('kala.hs.lang')),
  );
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: SambungQuestion, finish: (ok: boolean, answer?: string | null) => void): HTMLElement {
  const bank = q.blocks!.map((w, k) => ({ w, k }));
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
    const words = built.map((b) => b.w);
    const ok = buildMatches(q, words);
    answer.classList.add(ok ? 'nm-built-ok' : 'nm-built-no');
    finish(ok, words.join(' '));
  }, 'btn btn-primary btn-wide nm-check');
  return h('div', { class: 'stack nm-builder', 'data-answer': q.tilesAnswer!.join(' ') }, answer, bankRow, h('div', { class: 'row' }, button(t('nm.clear'), () => !done && (bank.push(...built.splice(0)), draw()), 'btn btn-ghost'), check));
}

