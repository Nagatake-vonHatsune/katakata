// Tenses & Frequency (時制と頻度), the English side of Sudah & Selalu (concept-ladder plan B.2 and F7): the same shape as the
// Malay drill (a hub, a screen per part with the timeline or week-strip explorer, an 8-question round, a summary that points on
// to Hanashishou) for English tense, aspect and frequency, A1 to A2. Route #/kala/en[/<part>]. Practice only: nothing here
// touches the review schedule. Records in state.kala.en, mistakes as kala:en:<part>:<sentence>.
// The levels are not yet checked against the English Grammar Profile (plan F0), so every level chip says so.
import { followUp, recordAnswer, reviewRound } from '../core/review';
import { getLang, t } from '../core/i18n';
import { activity, ACTIVITIES, type KalaShown } from '../core/kala';
import {
  countEn, EN_GOING_WHEN, EN_HS, EN_LADDER, EN_PART_FORMS, EN_PART_ICON, EN_PART_LEVEL, EN_PART_TITLE, EN_PARTS, enActivitiesFor, enApproxSentence,
  enBuildMatches, enHsUrl, enKalaItem, enRound, enRungOf, enSentence, enSubjectsFor, EN_SUBJECTS, enTakes,
  type EnForm, type EnHsLink, type EnPart, type EnQuestion, type EnShown, type EnSubjectId, type Reading,
} from '../core/kala-en';
import { HANASHISHOU_URL } from '../core/bridge';
import { update } from '../core/state';
import { hasEnglishVoice, speak, stopSpeech } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { shownPicture, timeline, weekPicture } from './kala-charts';
import { againClass, homeButton, leads, nextCard, partButton, passOn } from './next';
import { topBar } from './widgets';
import { actionFor, actionLine } from './action';

const canSpeak = () => typeof speechSynthesis !== 'undefined';

function listen(text: string): HTMLElement | null {
  if (!canSpeak()) return null;
  return button(t('sess.listen'), () => void speak(text, { lang: 'en' }), 'btn btn-audio btn-small nm-listen');
}

/** The English reading: the main line first, each variant with its label (Spoken, Formal, Also said). */
function readingBoxEn(r: Reading): HTMLElement {
  return h(
    'div',
    { class: 'nm-reading kala-en-reading', 'aria-live': 'polite' },
    h('div', { class: 'nm-reading-main' }, h('b', { lang: 'en' }, r.text), listen(r.text)),
    r.variants.map((v) => h('div', { class: 'nm-reading-alt' }, h('span', { class: 'nm-tag' + (v.label === 'spoken' ? ' nm-tag-spoken' : '') }, t('nm.label.' + v.label)), h('span', { lang: 'en' }, v.text), listen(v.text))),
  );
}

/** The Japanese meaning (draft) under a sentence, on a Japanese interface; elsewhere the English is its own meaning. */
function meaningLine(ja: string): HTMLElement | null {
  return getLang() === 'ja' ? h('p', { class: 'small muted kala-meaning', lang: 'ja' }, '= ', ja) : null;
}

function voiceNote(): HTMLElement {
  const note = h('p', { class: 'muted small nm-voice-note kala-en-voice-note' });
  if (!canSpeak()) note.textContent = t('kala.en.no_voice');
  else void hasEnglishVoice().then((ok) => !ok && (note.textContent = t('kala.en.no_voice')));
  return note;
}

/** Bahasa Melayu / English: the two sides of the drill (concept-ladder plan: one hub, language tabs). */
export function kalaLangTabs(on: 'ms' | 'en', go: (r: string) => void): HTMLElement {
  const tab = (lang: 'ms' | 'en', label: string) =>
    h('button', { class: 'btn btn-small kala-chip-btn kala-lang-tab' + (on === lang ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': String(on === lang), lang, 'data-lang': lang, onclick: () => on !== lang && go(`kala/${lang}`) }, label);
  return h('div', { class: 'row kala-chips kala-lang-tabs', role: 'tablist', 'aria-label': t('kala.en.tabs') }, tab('ms', 'Bahasa Melayu'), tab('en', 'English'));
}

function levelLine(part?: EnPart): HTMLElement {
  return h(
    'div',
    { class: 'kala-level' },
    h('span', { class: 'kala-chip on', lang: 'en' }, 'English'),
    h('span', { class: 'kala-chip' }, part ? EN_PART_LEVEL[part] : 'A1 · A2'),
    h('span', { class: 'kala-chip kala-chip-unverified', title: t('kala.en.unverified_why') }, t('kala.en.unverified')),
  );
}

export function renderKalaEn(root: HTMLElement, go: (r: string) => void, arg?: string): void {
  stopSpeech();
  if (arg && (EN_PARTS as string[]).includes(arg)) return renderPart(root, go, arg as EnPart);
  const ui = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala kala-en' },
      topBar('⏳ ' + t('kala.title'), () => go('')),
      kalaLangTabs('en', go),
      h('h2', { class: 'kala-en-title' }, h('span', { lang: 'en' }, 'Tenses & Frequency'), ui === 'ja' ? h('span', { class: 'muted small' }, '  時制と頻度') : null),
      h('p', { class: 'lead' }, t('kala.en.lead')),
      levelLine(),
      h(
        'div',
        { class: 'list' },
        EN_PARTS.map((p, i) =>
          h(
            'button',
            { class: 'list-item nm-part-item kala-part-item', type: 'button', 'data-part': p, onclick: () => go(`kala/en/${p}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, EN_PART_ICON[p] + '  '), `${i + 1}. `, h('span', { lang: 'en' }, EN_PART_TITLE[p]), h('span', { class: 'kala-chip kala-chip-lvl' }, EN_PART_LEVEL[p])),
            h('span', { class: 'muted small' }, t('kala.en.part.' + p)),
          ),
        ),
      ),
      h(
        'section',
        { class: 'card-box stack' },
        h('h2', { class: 'h3' }, t('nm.charts')),
        h('div', { class: 'row' }, button('📊 ' + t('kala.en.chart.verbs'), () => openChart('verbs'), 'btn btn-ghost btn-small kala-chart-open'), button('📊 ' + t('kala.chart.freq'), () => openChart('freq'), 'btn btn-ghost btn-small kala-chart-open')),
      ),
      voiceNote(),
    ),
  );
}

// ---------------------------------------------------------------- charts

type EnChart = 'verbs' | 'freq';
const PART_CHART: Record<EnPart, EnChart> = { past: 'verbs', now: 'verbs', future: 'verbs', perfect: 'verbs', often: 'freq', when: 'verbs' };

/** The English ladder: five rungs, rough shares, never graded (Sam's Malay scale, 4 Dec 2026, in English). */
function ladderEn(on: string | null): HTMLElement {
  return h(
    'ol',
    { class: 'kala-ladder kala-en-ladder', 'aria-label': t('kala.en.ladder') },
    EN_LADDER.map((r) =>
      h(
        'li',
        { class: 'kala-rung' + (on === r.word ? ' on' : ''), 'data-word': r.word, 'aria-current': on === r.word ? 'true' : null },
        h('div', { class: 'kala-rung-main' }, h('b', { lang: 'en' }, r.word), h('span', { class: 'kala-rung-pct' }, r.pct)),
        h('div', { class: 'kala-rung-sub small muted' }, h('span', { lang: 'ja' }, r.ja)),
        r.explain ? h('div', { class: 'kala-rung-explain small' }, r.explain) : null,
      ),
    ),
  );
}

function chartContent(id: EnChart): HTMLElement {
  if (id === 'freq')
    return h(
      'div',
      { class: 'stack kala-chart kala-en-chart', 'data-chart': 'freq' },
      h('h3', null, t('kala.chart.exact')),
      h('ul', { class: 'word-list' }, [7, 3, 2, 1, 0].map((n) => h('li', null, h('b', { lang: 'en' }, `She ${n === 0 ? 'never plays' : 'plays'} golf${n === 0 ? '' : ' ' + countEn(n)}.`), h('span', { class: 'small muted' }, ` · ${t('kala.count', { n })}`)))),
      h('p', { class: 'small' }, t('kala.en.chart.position')),
      h('h3', null, t('kala.en.ladder')),
      ladderEn(null),
      h('p', { class: 'small muted' }, t('kala.en.approx_note')),
    );
  return h(
    'div',
    { class: 'stack kala-chart kala-en-chart', 'data-chart': 'verbs' },
    h('p', { class: 'small' }, t('kala.en.chart.verbs_note')),
    h(
      'table',
      { class: 'kala-en-verbs', tabindex: '0' }, // it scrolls sideways on a phone, so the keyboard has to reach it
      h('thead', null, h('tr', null, ['base', '-s', 'past', 'have + …', '-ing'].map((x) => h('th', { lang: 'en' }, x)))),
      h('tbody', null, ACTIVITIES.map((a) => h('tr', null, h('td', { lang: 'en' }, a.icon + ' ' + a.en.base), [a.en.s, a.en.past, a.en.pp, a.en.ing].map((x) => h('td', { lang: 'en' }, x))))),
    ),
    h('h3', null, t('kala.en.chart.patterns')),
    h(
      'ul',
      { class: 'word-list kala-en-patterns', lang: 'en' },
      ['She cooked yesterday. · She didn\'t cook yesterday.', 'She cooks every day. · She is cooking now.', 'She is going to cook tomorrow.', 'She has already eaten. · She hasn\'t eaten yet. · She has just eaten.', 'She has played golf before. · She has never played golf.'].map((x) => h('li', null, x)),
    ),
    h('p', { class: 'small muted' }, t('kala.en.chart.will')),
  );
}

function openChart(id: EnChart): void {
  void sheet((close) => [chartContent(id), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: id === 'freq' ? t('kala.chart.freq') : t('kala.en.chart.verbs') });
  requestAnimationFrame(() => document.querySelector('.sheet')?.scrollTo(0, 0));
}

// ---------------------------------------------------------------- part screen with its explorer

function renderPart(root: HTMLElement, go: (r: string) => void, part: EnPart): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala kala-en', 'data-part': part, 'data-l': 'en' },
      topBar(`${EN_PART_ICON[part]} ${EN_PART_TITLE[part]}`, () => go('kala/en')),
      h('p', { class: 'muted' }, t('kala.en.part.' + part)),
      levelLine(part),
      h('section', { class: 'card-box nm-explore kala-explore' }, h('h2', { class: 'h3' }, t('nm.explore')), explorerEn(part)),
      voiceNote(),
      h(
        'div',
        { class: 'stack' },
        button(t('nm.play'), () => playRound(root, go, part), 'btn btn-primary btn-wide nm-play kala-play'),
        button('📊 ' + (PART_CHART[part] === 'freq' ? t('kala.chart.freq') : t('kala.en.chart.verbs')), () => openChart(PART_CHART[part]), 'btn btn-ghost btn-wide nm-chart-btn'),
      ),
      h('section', { class: 'card-box' }, h('h2', { class: 'h3' }, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, [1, 2].map((n) => h('li', null, t(`kala.en.hook.${part}.${n}`))))),
    ),
  );
}

/** The label on each form button (a word or two, not a sentence). */
const FORM_LABEL: Partial<Record<EnForm, string>> = {
  past: 'yesterday', 'past-neg': "didn't", simple: 'every day', cont: 'now', already: 'already', just: 'just', yet: 'yet', ever: 'before', never: 'never',
};

/**
 * The explorer: choose who and what, then move along the line (or tick the days); the sentence follows, with the five forms
 * of the verb and the one in use lit up.
 */
export function explorerEn(part: EnPart): HTMLElement {
  let subjectId: EnSubjectId = 'i';
  const forms: Array<{ form: EnForm; when?: (typeof EN_GOING_WHEN)[number]; label: string }> =
    part === 'future'
      ? EN_GOING_WHEN.map((w) => ({ form: 'going' as EnForm, when: w, label: `going to … ${w === 'esok' ? 'tomorrow' : w === 'lusa' ? 'the day after tomorrow' : 'next week'}` }))
      : part === 'often'
        ? []
        : part === 'when'
          ? EN_PART_FORMS.when.map((f) => ({ form: f, when: f === 'going' ? ('esok' as const) : undefined, label: f === 'past' ? 'yesterday' : f === 'cont' ? 'now' : f === 'going' ? 'tomorrow' : 'every day' }))
          : EN_PART_FORMS[part].map((f) => ({ form: f, label: FORM_LABEL[f]! }));
  let pos = 0;
  let actId = enActivitiesFor(part, forms[0]?.form)[0].id;
  let ticks = new Set<number>([1, 4]);
  const who = h('div', { class: 'row kala-chips', role: 'radiogroup', 'aria-label': t('kala.who') });
  const what = h('div', { class: 'row kala-chips kala-acts', role: 'radiogroup', 'aria-label': t('kala.what') });
  const stage = h('div', { class: 'nm-stage kala-stage' });
  const control = h('div', { class: 'stack kala-control' });
  const out = h('div', { class: 'nm-reading-slot' });

  const chip = (label: string | HTMLElement[], on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);
  const formNow = () => forms[pos];
  const validActs = () => (part === 'often' ? enActivitiesFor('often') : enActivitiesFor(part, part === 'when' ? undefined : formNow().form).filter((a) => enTakes(part, formNow().form, a.id)));

  /** The five forms of the verb, the one in the sentence lit. */
  const verbForms = (form: EnForm) => {
    const a = activity(actId);
    const used: keyof typeof a.en = form === 'past' ? 'past' : form === 'cont' ? 'ing' : ['already', 'just', 'yet', 'ever', 'never'].includes(form) ? 'pp' : form === 'past-neg' || form === 'going' ? 'base' : EN_SUBJECTS.find((s) => s.id === subjectId)!.third ? 's' : 'base';
    return h(
      'p',
      { class: 'small kala-en-forms', 'aria-label': t('kala.en.chart.verbs') },
      (['base', 's', 'past', 'pp', 'ing'] as const).flatMap((k, i) => [i ? ' · ' : '', h(k === used ? 'b' : 'span', { lang: 'en', class: k === used ? 'kala-en-form-on' : 'muted' }, a.en[k].split(' ')[0])]),
    );
  };

  const draw = () => {
    if (!validActs().some((a) => a.id === actId)) actId = validActs()[0].id;
    const a = activity(actId);
    if (!enSubjectsFor(a).some((s) => s.id === subjectId)) subjectId = enSubjectsFor(a)[0].id;
    who.replaceChildren(...EN_SUBJECTS.map((s) => {
      const b = chip([h('span', { lang: 'en' }, s.en)], s.id === subjectId, () => ((subjectId = s.id), draw()));
      if (!enSubjectsFor(a).some((x) => x.id === s.id)) (b as HTMLButtonElement).disabled = true;
      return b;
    }));
    what.replaceChildren(...validActs().map((x) => chip([h('span', { 'aria-hidden': 'true' }, x.icon + ' '), h('span', { lang: 'en' }, x.en.base)], x.id === actId, () => ((actId = x.id), draw()), ' kala-act')));
    if (part === 'often') {
      const n = ticks.size;
      const s = enSentence('often', `f-${n}` as EnForm, subjectId, actId);
      const approx = enApproxSentence(n, subjectId, actId);
      stage.replaceChildren(
        h(
          'div',
          { class: 'kala-freq', 'data-count': String(n) },
          weekPicture(n, actId, false, (d) => {
            const next = new Set(ticks);
            if (next.has(d)) next.delete(d);
            else next.add(d);
            ticks = next;
            draw();
          }, ticks, false),
          ladderEn(enRungOf(n)),
        ),
      );
      out.replaceChildren(
        readingBoxEn(s.reading),
        meaningLine(s.ja) ?? '',
        verbForms(s.form),
        ...(approx
          ? [h(
              'div',
              { class: 'kala-approx', 'data-word': approx.word },
              h('div', { class: 'nm-reading-alt' }, h('span', { class: 'nm-tag kala-tag-approx' }, '≈ ' + t('kala.approx')), h('span', { lang: 'en' }, approx.text), listen(approx.text)),
              h('p', { class: 'small muted' }, getLang() === 'ja' ? h('span', { lang: 'ja' }, '= ' + approx.ja + ' · ') : '', t('kala.en.approx_hint')),
            )]
          : []),
      );
      return;
    }
    const f = formNow();
    const s = enSentence(part, f.form, subjectId, actId, f.when);
    stage.replaceChildren(s.shown.kind === 'line' ? timeline(s.shown.mark, actId, s.shown.when) : weekPicture(7, actId));
    control.replaceChildren(
      forms.length > 1
        ? h('input', {
            type: 'range', min: '0', max: String(forms.length - 1), step: '1', value: String(pos), class: 'kala-slider', 'aria-label': t('kala.drag'),
            oninput: (e: Event) => {
              pos = Number((e.target as HTMLInputElement).value);
              draw();
              control.querySelector<HTMLInputElement>('.kala-slider')?.focus();
            },
          })
        : '',
      h('div', { class: 'row kala-chips kala-forms', role: 'radiogroup', 'aria-label': t('kala.drag') }, forms.map((x, i) => chip([h('span', { lang: 'en' }, x.label)], i === pos, () => ((pos = i), draw()), ' kala-form'))),
    );
    out.replaceChildren(readingBoxEn(s.reading), meaningLine(s.ja) ?? '', verbForms(s.form));
  };
  draw();
  return h(
    'div',
    { class: 'stack' },
    actionLine('explore', null, { text: part === 'often' ? t('kala.en.tick') : t('kala.drag') }),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('kala.who')), who),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('kala.what')), what),
    stage,
    part === 'often' ? null : control,
    out,
  );
}

// ---------------------------------------------------------------- the round

function shownEl(s: EnShown, big: boolean): HTMLElement {
  if (s.kind === 'en') return big ? h('div', { class: 'nm-ms-prompt kala-en-prompt' }, h('b', { lang: 'en' }, s.text), listen(s.text)) : h('span', { lang: 'en' }, s.text);
  return h('div', { class: 'kala-pic' + (big ? ' kala-pic-big' : '') }, shownPicture(s as KalaShown, !big));
}

function playRound(root: HTMLElement, go: (r: string) => void, part: EnPart): void {
  const make = () => enRound(part, Math.random, 8);
  const idOf = (q: EnQuestion) => q.reading.text;
  const qs = reviewRound(`kala:en:${part}`, make, idOf, enKalaItem);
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
      recordAnswer(ok, { id: enKalaItem(q), game: 'kala', answer: answer ?? null, right: q.reading.text });
      if (!ok) followUp(qs, i, make, { idOf, kindOf: (x) => `${x.dir}:${(x as { ch?: number }).ch ?? ''}`, key: `kala:en:${part}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        readingBoxEn(q.reading),
        meaningLine(q.ja) ?? '',
        h('div', { class: 'row' }, button('📊 ' + (PART_CHART[part] === 'freq' ? t('kala.chart.freq') : t('kala.en.chart.verbs')), () => openChart(PART_CHART[part]), 'btn btn-ghost nm-fb-chart'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    if (q.dir === 'build') body.append(builder(q, finish));
    else {
      const pics = q.options[0].kind !== 'en';
      const list = h('div', { class: 'options nm-options' + (pics ? ' kala-options-pics' : '') + (q.dir === 'form' ? ' kala-en-words' : '') });
      q.options.forEach((o, k) => {
        const b = h('button', { class: 'opt nm-opt kala-opt', type: 'button', 'data-right': String(k === q.answer) }, shownEl(o, false)) as HTMLButtonElement;
        b.addEventListener('click', () => {
          list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
          const ok = k === q.answer;
          b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
          if (!ok) list.children[q.answer].classList.add('opt-answer');
          finish(ok, o.kind === 'en' ? o.text : o.kind === 'week' ? `${o.count}/7` : o.kind === 'line' ? `${o.mark}${o.when ? ' ' + o.when : ''}` : null);
        });
        list.append(b);
      });
      body.append(list);
    }
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round kala-en', 'data-part': part, 'data-dir': q.dir, 'data-l': 'en' },
        topBar(`${EN_PART_ICON[part]} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part)),
        actionLine(actionFor(q.dir, !!q.options.length && q.options[0].kind !== 'en'), t(q.dir === 'form' ? 'kala.en.q.form' : 'kala.en.q.' + q.dir)),
        stage,
        body,
        feedback,
      ),
    );
    stage.replaceChildren(shownEl(q.shown, true));
    // A gapped sentence is never spoken (it has a hole); the full sentence is, after the answer.
    if (q.gapText) stage.append(h('p', { class: 'kala-en-gap', lang: 'en' }, h('b', null, q.gapText)));
  };
  const summary = () => {
    update((s) => {
      const r = (((s.kala ??= {}).en ??= {})[part] ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    const nx = EN_PARTS[EN_PARTS.indexOf(part) + 1];
    const main = leads(right, qs.length);
    const onward = nx ? null : nextCard(go, { kind: 'kala-en' }, { quiet: !passOn(right, qs.length) });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala kala-en' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h(
          'div',
          { class: 'stack' },
          nx ? partButton(t('imb.next', { s: EN_PART_TITLE[nx] }), () => go(`kala/en/${nx}`), main, 'kala-en-next') : null,
          button(t('nm.again'), () => playRound(root, go, part), againClass(!main || !(nx || onward))),
          button(t('kala.en.back'), () => go('kala/en'), 'btn btn-ghost btn-wide'),
          homeButton(go),
        ),
        hanashishou(part),
      ),
    );
  };
  next();
}

const hsLabel = (l: EnHsLink): string => (l.kind === 'focus' ? t('kala.en.hs.focus.' + l.topic) : l.kind === 'lesson' ? t('kala.en.hs.lesson') : t('kala.en.hs.talk.' + l.id));

/** «Next in Hanashishou 話匠»: English Focus work on the same tenses (opens in a new tab, with a «← Kata-Kata» chip back here). */
function hanashishou(part: EnPart): HTMLElement {
  const links = EN_HS[part];
  return h(
    'section',
    { class: 'card-box stack kala-hs kala-en-hs' },
    h('h2', { class: 'h3' }, t('kala.hs.title')),
    links.length
      ? [
          h('p', { class: 'small' }, t('kala.en.hs.body')),
          h('ul', { class: 'word-list' }, links.map((l) => h('li', null, h('a', { href: enHsUrl(HANASHISHOU_URL, l, part), target: '_blank', rel: 'noopener', class: 'kala-hs-link', 'data-hs': l.kind === 'focus' ? `focus/${l.pack}/${l.topic}` : `${l.kind}/${l.id}` }, hsLabel(l))))),
          h('p', { class: 'small muted' }, t('kala.en.hs.lang')),
        ]
      : h('p', { class: 'small muted' }, t('kala.en.hs.none')),
  );
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: EnQuestion, finish: (ok: boolean, answer?: string | null) => void): HTMLElement {
  const bank = q.blocks!.map((w, k) => ({ w, k }));
  const built: typeof bank = [];
  let done = false;
  const answer = h('div', { class: 'tiles tiles-answer nm-built', role: 'group', 'aria-label': t('tiles.answer') });
  const bankRow = h('div', { class: 'tiles tiles-bank nm-bank' });
  const draw = () => {
    answer.replaceChildren(...built.map((b) => h('button', { class: 'tile tile-on', type: 'button', lang: 'en', onclick: () => !done && (built.splice(built.indexOf(b), 1), bank.push(b), draw()) }, b.w)));
    bankRow.replaceChildren(...bank.map((b) => h('button', { class: 'tile nm-tile', type: 'button', lang: 'en', onclick: () => !done && (bank.splice(bank.indexOf(b), 1), built.push(b), draw()) }, b.w)));
  };
  draw();
  const check = button(t('nm.check'), () => {
    if (done || !built.length) return;
    done = true;
    check.disabled = true;
    const words = built.map((b) => b.w);
    const ok = enBuildMatches(q, words);
    answer.classList.add(ok ? 'nm-built-ok' : 'nm-built-no');
    finish(ok, words.join(' '));
  }, 'btn btn-primary btn-wide nm-check');
  return h('div', { class: 'stack nm-builder', 'data-answer': q.tilesAnswer!.join(' ') }, answer, bankRow, h('div', { class: 'row' }, button(t('nm.clear'), () => !done && (bank.push(...built.splice(0)), draw()), 'btn btn-ghost'), check));
}

