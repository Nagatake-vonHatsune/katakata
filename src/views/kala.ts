// Sudah & Selalu (時制と頻度): a standalone drill for Malay aspect and frequency, open from day one (Sam, 3 Dec 2026),
// Level 1 = chapter 4 words. Mirrors Nombor & Masa: a hub, a screen per part with a hands-on explorer (the timeline or
// the week strip), a chart, draft memory hooks, an 8-question round, and a summary that points on to Hanashishou's
// Malay episodes. Practice only: nothing here touches the review schedule. Route #/kala/ms[/<part>].
// Level 2 (#/kala/ms/<part>/2, A2): the affixed verbs and time words of chapters 9 to 11 («di-» and «pagi tadi» from chapter 9,
// ber- verbs and «Setiap pagi … pukul …» from 10, meN- verbs from 11); a learner before chapter 9 never sees it. Level 2 rounds
// have their own records (state.kala2) and mistake IDs (kala:ms2:…).
import { followUp, recordAnswer, reviewRound } from '../core/review';
import { getLang, t } from '../core/i18n';
import {
  activitiesFor, activity, AKAN_WHEN, approxSentence, buildMatches, DAILY, hsEpisodes2, hsEpisodeUrl, hsEpisodeUrl2, HS_EPISODES, KALA_PART_ICON, KALA_PART_MS, KALA_PARTS, kalaItem,
  kalaLevel2, kerapSentence, L2_PART_CHAPTER, L2_PARTS, l2Open, PART_FORMS, PART_FORMS2, round, sentence, sentenceChapter, subjectsFor, SUBJECTS, THINGS,
  type Daily, type Form, type KalaLevel2, type KalaPart, type KalaQuestion, type KalaShown, type SubjectId, type When2,
} from '../core/kala';
import { currentChapter } from '../core/progress';
import { isTeacherMode } from '../core/teacher';
import { HANASHISHOU_URL } from '../core/bridge';
import { update } from '../core/state';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { readingBox } from './nombor';
import { chartContent, dailyPicture, freqBoard, shownPicture, timeline, type KalaChart } from './kala-charts';
import { againClass, homeButton, nextCard, ofIdea, passOn } from './next';
import { topBar } from './widgets';
import { ladderLinks } from './konsep';
import { kalaLangTabs, renderKalaEn } from './kala-en';
import { actionFor, actionLine } from './action';

const PART_CHART: Record<KalaPart, KalaChart> = { sudah: 'timeline', sedang: 'timeline', akan: 'timeline', pernah: 'timeline', kali: 'freq', bila: 'timeline' };
const canSpeak = () => typeof speechSynthesis !== 'undefined';

function listen(text: string): HTMLElement | null {
  if (!canSpeak()) return null;
  return button(t('sess.listen'), () => void speak(text), 'btn btn-audio btn-small nm-listen');
}

const meaningOf = (m: { en: string; ja: string }) => (getLang() === 'ja' ? m.ja : m.en);
function meaningLine(m: { en: string; ja: string }): HTMLElement {
  return h('p', { class: 'small muted kala-meaning' }, '= ', meaningOf(m));
}

export function openChart(id: KalaChart, l2: boolean = drillLevel2() !== null): void {
  void sheet((close) => [chartContent(id, l2), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: t('kala.chart.' + id) });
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
    h('span', { class: 'kala-chip' }, t('kala.level1')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: 4 })),
  );
}

// ---------------------------------------------------------------- Level 2

/**
 * The Level 2 level of this screen: 11 on a teacher's device, otherwise the learner's (9, 10 or 11 from chapter 9), or null
 * before chapter 9 (Level 2 is not shown).
 */
export function drillLevel2(): KalaLevel2 | null {
  return isTeacherMode() ? 11 : kalaLevel2(currentChapter());
}
/** Is Level 2 of a part open here? */
const l2Here = (part: KalaPart): KalaLevel2 | null => {
  const l = drillLevel2();
  return l && l2Open(part, l) ? l : null;
};
/** «Bab 9», «Bab 10», «Bab 11»: the chapter a Level 2 item belongs to. */
export const babN = (n: number): HTMLElement => h('span', { class: 'kala-bab sifat-bab', lang: 'ms', 'data-ch': String(n) }, t('sifat.babn', { n }));

function levelLine2(level: KalaLevel2): HTMLElement {
  return h(
    'div',
    { class: 'kala-level kala-level2-line' },
    h('span', { class: 'kala-chip on', lang: 'ms' }, 'Bahasa Melayu'),
    h('span', { class: 'kala-chip' }, t('kala.level2')),
    h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + t('common.chapter', { n: level > 9 ? `9–${level}` : 9 })),
  );
}

/**
 * Level 1 | Level 2 on a part's screen, once the learner has reached chapter 9 (or on a teacher's device). A part whose Level 2
 * opens later says so on the disabled button («Opens at chapter 10»).
 */
function levelPicker(part: KalaPart, l2: boolean, go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level) return null;
  const open = l2Open(part, level);
  const b = (on: boolean, label: string, route: string, lv: string, ok = true) =>
    h('button', { class: 'btn btn-small kala-chip-btn kala-level-btn' + (on ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(on), 'data-level': lv, disabled: !ok, onclick: () => ok && !on && go(route) }, label);
  return h(
    'div',
    { class: 'row kala-chips kala-level-pick', role: 'radiogroup', 'aria-label': t('sifat.level') },
    b(!l2, t('kala.level1'), `kala/ms/${part}`, '1'),
    b(l2, open ? t('kala.level2') : `${t('kala.level2')} · ${t('kala.locked', { n: L2_PART_CHAPTER[part]! })}`, `kala/ms/${part}/2`, '2', open),
  );
}

/** The hub's Level 2 section: shown from chapter 9 (or on a teacher's device); parts that open at chapter 10 say so until then. */
function hubLevel2(go: (r: string) => void): HTMLElement | null {
  const level = drillLevel2();
  if (!level) return null;
  const ui = getLang();
  return h(
    'section',
    { class: 'stack kala-l2', 'data-level': String(level) },
    h('h2', { class: 'kala-l2-title' }, t('kala.level2')),
    h('p', { class: 'small muted' }, t('kala.lead2')),
    levelLine2(level),
    h(
      'div',
      { class: 'list' },
      L2_PARTS.map((p) => {
        const open = l2Open(p, level);
        const ch = L2_PART_CHAPTER[p]!;
        return h(
          'button',
          { class: 'list-item nm-part-item kala-part-item kala-l2-item' + (open ? '' : ' kala-locked'), type: 'button', 'data-part': p, 'data-level': '2', disabled: !open, onclick: () => open && go(`kala/ms/${p}/2`) },
          h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, KALA_PART_ICON[p] + '  '), h('span', { lang: 'ms' }, KALA_PART_MS[p]), ' ', h('span', { class: 'kala-chip kala-chip-ch' }, '📘 ' + ch)),
          ui === 'ms' && open ? null : h('span', { class: 'muted small' }, open ? t('kala.l2.' + p) : t('kala.locked', { n: ch })),
        );
      }),
    ),
  );
}

// ---------------------------------------------------------------- hub

export function renderKala(root: HTMLElement, go: (r: string) => void, lang?: string, arg?: string, sub?: string): void {
  stopSpeech();
  // #/kala/en is the English side (Tenses & Frequency); #/kala and any other language show the Malay hub.
  if (lang === 'en') return renderKalaEn(root, go, arg);
  if (lang !== 'ms') return void history.replaceState(null, '', '#/kala/ms'), renderKala(root, go, 'ms', arg);
  if (arg && (KALA_PARTS as string[]).includes(arg)) {
    // #/kala/ms/<part>/2 is Level 2; where it is not open (before chapter 9, or a chapter 10 part at chapter 9) Level 1 shows.
    if (sub === '2' && !l2Here(arg as KalaPart)) return void history.replaceState(null, '', `#/kala/ms/${arg}`), renderPart(root, go, arg as KalaPart);
    return renderPart(root, go, arg as KalaPart, sub === '2');
  }
  const ui = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala' },
      topBar('⏳ ' + t('kala.title'), () => go('')),
      kalaLangTabs('ms', go),
      h('p', { class: 'lead' }, t('kala.lead')),
      levelLine(),
      h(
        'div',
        { class: 'list' },
        KALA_PARTS.map((p, i) =>
          h(
            'button',
            { class: 'list-item nm-part-item kala-part-item', type: 'button', 'data-part': p, onclick: () => go(`kala/ms/${p}`) },
            h('span', { class: 'li-title' }, h('span', { 'aria-hidden': 'true' }, KALA_PART_ICON[p] + '  '), `${i + 1}. `, h('span', { lang: 'ms' }, KALA_PART_MS[p])),
            ui === 'ms' ? null : h('span', { class: 'muted small' }, t('kala.part.' + p)),
          ),
        ),
      ),
      hubLevel2(go),
      h(
        'section',
        { class: 'card-box stack' },
        h('h2', { class: 'h3' }, t('nm.charts')),
        h('div', { class: 'row' }, (['timeline', 'freq'] as KalaChart[]).map((c) => button('📊 ' + t('kala.chart.' + c), () => openChart(c), 'btn btn-ghost btn-small kala-chart-open'))),
      ),
      ladderLinks('kala'),
      voiceNote(),
    ),
  );
}

// ---------------------------------------------------------------- part screen with its explorer

function renderPart(root: HTMLElement, go: (r: string) => void, part: KalaPart, l2 = false): void {
  const ui = getLang();
  const level = l2 ? l2Here(part)! : null;
  const hooks = l2 ? [h('li', null, t(`kala.hook2.${part}.1`))] : [1, 2].map((n) => h('li', null, t(`kala.hook.${part}.${n}`)));
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala' + (l2 ? ' kala-level2' : ''), 'data-part': part, 'data-l': l2 ? '2' : '1', ...(level ? { 'data-level': String(level) } : {}) },
      topBar(`${KALA_PART_ICON[part]} ${KALA_PART_MS[part]}`, () => go('kala/ms')),
      ui === 'ms' ? null : h('p', { class: 'muted' }, t((l2 ? 'kala.l2.' : 'kala.part.') + part)),
      levelPicker(part, l2, go),
      level ? levelLine2(level) : levelLine(),
      h('section', { class: 'card-box nm-explore kala-explore' }, h('h2', { class: 'h3' }, t('nm.explore')), explorer(part, level ?? undefined)),
      voiceNote(),
      h(
        'div',
        { class: 'stack' },
        button(t('nm.play'), () => playRound(root, go, part, level ?? undefined), 'btn btn-primary btn-wide nm-play kala-play'),
        button('📊 ' + t('kala.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost btn-wide nm-chart-btn'),
      ),
      h('section', { class: 'card-box' }, h('h2', { class: 'h3' }, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, hooks)),
    ),
  );
}

/**
 * The explorer: choose who and what, then move the action along the line (or tick the days); the sentence follows. With a
 * Level 2 level it offers that level's verbs only (and its things for «di-»), «pagi tadi» on the line, and for «Berapa kali?»
 * a second mode, «Setiap pagi … pukul …», with the times that activity really has; a «Bab N» chip names the sentence's chapter.
 */
export function explorer(part: KalaPart, level?: KalaLevel2): HTMLElement {
  let subjectId: SubjectId = 'saya';
  const forms: Array<{ form: Form; when?: When2; label: string }> =
    part === 'akan'
      ? AKAN_WHEN.map((w) => ({ form: 'akan' as Form, when: w, label: `akan … ${w}` }))
      : part === 'kali'
        ? []
        : (level ? PART_FORMS2 : PART_FORMS)[part].map((f) => ({ form: f, label: FORM_LABEL[f] }));
  let pos = level && part === 'bila' ? 1 : part === 'sedang' ? 1 : part === 'pernah' ? 1 : 0;
  // Level 2: only the new verbs (the Level 1 «Bila?» verbs stay for «pagi tadi», chapter 9).
  const acts = (form?: Form) => activitiesFor(part, form, level).filter((a) => !level || a.ch || part === 'bila');
  let daily = false;
  let at: Daily | null = null;
  let actId = acts(forms[pos]?.form)[0].id;
  let ticks = new Set<number>([1, 4]);
  const bab = h('div', { class: 'kala-bab-slot' });
  const mode = h('div', { class: 'row kala-chips kala-mode', role: 'radiogroup', 'aria-label': t('kala.what') });
  const who = h('div', { class: 'row kala-chips', role: 'radiogroup', 'aria-label': t('kala.who') });
  const what = h('div', { class: 'row kala-chips kala-acts', role: 'radiogroup', 'aria-label': t('kala.what') });
  const stage = h('div', { class: 'nm-stage kala-stage' });
  const control = h('div', { class: 'stack kala-control' });
  const out = h('div', { class: 'nm-reading-slot' });

  const chip = (label: string | HTMLElement[], on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);

  const formNow = () => forms[pos];
  const validActs = () => (part === 'kali' ? (level ? acts(daily ? 'harian' : 'kali-2') : activitiesFor(part)) : acts(formNow().form));

  const draw = () => {
    // Keep the activity valid for the form (Pernah / Baru: experiences against just-done actions) and the subject for the activity.
    if (!validActs().some((a) => a.id === actId)) actId = validActs()[0].id;
    const a = activity(actId);
    if (!subjectsFor(a).some((s) => s.id === subjectId)) subjectId = subjectsFor(a)[0].id;
    // A «di-» verb takes things (Kek, Surat …), every other verb the people.
    const people = THINGS.some((x) => x.id === subjectsFor(a)[0].id) ? THINGS : SUBJECTS;
    if (level && part === 'kali')
      mode.replaceChildren(
        chip([h('span', { lang: 'ms' }, 'kali seminggu')], !daily, () => ((daily = false), draw()), ' kala-mode-btn'),
        chip([h('span', { lang: 'ms' }, 'setiap pagi … pukul …')], daily, () => ((daily = true), draw()), ' kala-mode-btn'),
      );
    who.replaceChildren(...people.map((s) => {
      const ok = subjectsFor(a).some((x) => x.id === s.id);
      const b = chip([h('span', { lang: 'ms' }, s.ms)], s.id === subjectId, () => ((subjectId = s.id), draw()));
      if (!ok) (b as HTMLButtonElement).disabled = true;
      return b;
    }));
    what.replaceChildren(...validActs().map((x) => chip([h('span', { 'aria-hidden': 'true' }, x.icon + ' '), h('span', { lang: 'ms' }, x.ms)], x.id === actId, () => ((actId = x.id), draw()), ' kala-act')));
    if (part === 'kali' && daily) {
      // «Setiap pagi saya bersarapan pukul tujuh.»: the activity's own times (curated), on a clock.
      const times = DAILY[actId];
      if (!at || !times.some((d) => d.dp === at!.dp && d.hour === at!.hour)) at = times[0];
      const s = sentence('harian', subjectId, actId, undefined, at);
      stage.replaceChildren(dailyPicture(at.dp, at.hour, actId));
      control.replaceChildren(h('div', { class: 'row kala-chips kala-times', role: 'radiogroup', 'aria-label': t('kala.drag') }, times.map((d) => chip(`${d.dp === 'pagi' ? '🌅' : d.dp === 'petang' ? '🌇' : '🌙'} ${d.hour}:00`, d === at, () => ((at = d), draw()), ' kala-time'))));
      bab.replaceChildren(babN(sentenceChapter(s)));
      out.replaceChildren(readingBox(s.reading), meaningLine(s));
      return;
    }
    if (part === 'kali') {
      const n = ticks.size;
      stage.replaceChildren(freqBoard(actId, ticks, (next) => {
        ticks = next;
        draw();
      }));
      const s = sentence(`kali-${n}` as Form, subjectId, actId);
      const approx = approxSentence(n, subjectId, actId);
      // «kerap» (S2b, Sam 10 Dec 2026): a rough word beside the ladder, for the curated lines only; not tied to a number of days, never asked.
      const kerap = n > 0 ? kerapSentence(subjectId, actId, level ?? undefined) : null;
      control.replaceChildren();
      bab.replaceChildren(level ? babN(sentenceChapter(s)) : '');
      out.replaceChildren(
        readingBox(s.reading),
        meaningLine(s),
        ...(approx
          ? [h(
              'div',
              { class: 'kala-approx', 'data-word': approx.word },
              h('div', { class: 'nm-reading-alt' }, h('span', { class: 'nm-tag kala-tag-approx' }, '≈ ' + t('kala.approx')), h('span', { lang: 'ms' }, approx.text), listen(approx.text)),
              h('p', { class: 'small muted' }, '= ', meaningOf(approx), ' · ', t('kala.approx_hint')),
            )]
          : []),
        ...(kerap
          ? [h(
              'div',
              { class: 'kala-approx kala-kerap', 'data-word': 'kerap' },
              h('div', { class: 'nm-reading-alt' }, h('span', { class: 'nm-tag kala-tag-approx' }, '≈ ' + t('kala.approx')), h('span', { lang: 'ms' }, kerap.text), listen(kerap.text)),
              h('p', { class: 'small muted' }, '= ', meaningOf(kerap), ' · ', t('kala.kerap_hint')),
            )]
          : []),
      );
      return;
    }
    const f = formNow();
    const s = sentence(f.form, subjectId, actId, f.when);
    stage.replaceChildren(timeline(s.shown.kind === 'line' ? s.shown.mark : 'now', actId, s.when));
    bab.replaceChildren(level ? babN(sentenceChapter(s)) : '');
    control.replaceChildren(
      h(
        'input',
        {
          type: 'range', min: '0', max: String(forms.length - 1), step: '1', value: String(pos), class: 'kala-slider', 'aria-label': t('kala.drag'),
          oninput: (e: Event) => {
            pos = Number((e.target as HTMLInputElement).value);
            draw();
            control.querySelector<HTMLInputElement>('.kala-slider')?.focus();
          },
        },
      ),
      h('div', { class: 'row kala-chips kala-forms', role: 'radiogroup', 'aria-label': t('kala.drag') }, forms.map((x, i) => chip([h('span', { lang: 'ms' }, x.label)], i === pos, () => ((pos = i), draw()), ' kala-form'))),
    );
    out.replaceChildren(readingBox(s.reading), meaningLine(s));
  };
  draw();
  return h(
    'div',
    { class: 'stack' },
    actionLine('explore', null, { text: part === 'kali' ? t('kala.tick') : t('kala.drag') }),
    level && part === 'kali' ? mode : null,
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('kala.who')), who),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('kala.what')), what),
    stage,
    part === 'kali' && !level ? null : control,
    level ? bab : null,
    out,
  );
}

/** The Malay on each form button (a word, not a sentence). */
const FORM_LABEL: Record<string, string> = {
  sudah: 'sudah', belum: 'belum', sedang: 'sedang', masih: 'masih', akan: 'akan', pernah: 'pernah', 'belum-pernah': 'belum pernah', baru: 'baru',
  semalam: 'semalam', 'hari-ini': 'hari ini', sekarang: 'sekarang', esok: 'esok', tadi: 'pagi tadi',
};

// ---------------------------------------------------------------- the round

function shownEl(s: KalaShown, big: boolean): HTMLElement {
  if (s.kind === 'ms') return big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, s.text), listen(s.text)) : h('span', { lang: 'ms' }, s.text);
  return h('div', { class: 'kala-pic' + (big ? ' kala-pic-big' : '') }, shownPicture(s, !big));
}

function promptFor(q: KalaQuestion): string {
  return t('kala.q.' + q.dir);
}

function playRound(root: HTMLElement, go: (r: string) => void, part: KalaPart, level?: KalaLevel2): void {
  const l2 = level !== undefined;
  const make = () => round(part, Math.random, 8, level);
  const idOf = (q: KalaQuestion) => q.reading.text;
  const qs = reviewRound(`kala:ms:${part}:${level ?? 1}`, make, idOf, kalaItem);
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
      recordAnswer(ok, { id: kalaItem(q), game: 'kala', answer: answer ?? null, right: q.reading.text });
      if (!ok) followUp(qs, i, make, { idOf, kindOf: (x) => `${x.dir}:${(x as { ch?: number }).ch ?? ''}`, key: `kala:ms:${part}:${level ?? 1}` });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        readingBox(q.reading),
        meaningLine(q.meaning),
        ...(q.note ? [h('p', { class: 'small kala-note' }, t(q.note))] : []),
        h('div', { class: 'row' }, button('📊 ' + t('kala.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost nm-fb-chart'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
      );
      feedback.querySelector<HTMLButtonElement>('.nm-next')?.focus();
    };
    if (q.dir === 'build') body.append(builder(q, finish));
    else {
      const pics = q.options[0].kind !== 'ms';
      const list = h('div', { class: 'options nm-options' + (pics ? ' kala-options-pics' : '') });
      q.options.forEach((o, k) => {
        const b = h('button', { class: 'opt nm-opt kala-opt', type: 'button', 'data-right': String(k === q.answer) }, shownEl(o, false)) as HTMLButtonElement;
        b.addEventListener('click', () => {
          list.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
          const ok = k === q.answer;
          b.classList.add(ok ? 'opt-correct' : 'opt-chosen');
          if (!ok) list.children[q.answer].classList.add('opt-answer');
          finish(ok, o.kind === 'ms' ? o.text : o.kind === 'week' ? `${o.count}/7` : o.kind === 'daily' ? `${o.dp} ${o.hour}` : `${o.mark}${o.when ? ' ' + o.when : ''}`);
        });
        list.append(b);
      });
      body.append(list);
    }
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round' + (l2 ? ' kala-round2' : ''), 'data-part': part, 'data-dir': q.dir, ...(q.ch ? { 'data-ch': String(q.ch) } : {}) },
        topBar(`${KALA_PART_ICON[part]} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part, l2)),
        actionLine(actionFor(q.dir, !!q.options.length && q.options[0].kind !== 'ms'), [promptFor(q), q.ch && isTeacherMode() ? [' ', babN(q.ch)] : null]),
        stage,
        body,
        feedback,
      ),
    );
    stage.replaceChildren(shownEl(q.shown, true));
    if (q.dir === 'reply') {
      stage.append(q.questionMeaning ? meaningLine(q.questionMeaning) : '', q.cue ? h('div', { class: 'kala-pic kala-cue' }, shownPicture(q.cue, true)) : '');
    }
  };
  const summary = () => {
    // Rounds played per part, for the progress report (practice only). Level 2 rounds are kept apart (state.kala2).
    update((s) => {
      const r = (((l2 ? (s.kala2 ??= {}) : (s.kala ??= {})).ms ??= {})[part] ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    const onward = nextCard(go, ofIdea(`kala:${l2 ? 'ms2' : 'ms'}:${part}`), { quiet: !passOn(right, qs.length) });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        onward,
        h('div', { class: 'stack' }, button(t('nm.again'), () => playRound(root, go, part, level), againClass(!onward || !passOn(right, qs.length))), button('📊 ' + t('kala.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part], l2), 'btn btn-ghost btn-wide'), button(t('kala.back'), () => go('kala/ms'), 'btn btn-ghost btn-wide'), homeButton(go)),
        hanashishou(part, l2),
      ),
    );
  };
  next();
}

/**
 * «Next in Hanashishou 話匠»: Malay episodes only (Focus is English only); the link asks Hanashishou to switch to Malay (it
 * confirms first) and adds a back button. After a Level 2 round: Level 1's episodes and the ones with the Level 2 words, back to
 * the part's Level 2 screen.
 */
function hanashishou(part: KalaPart, l2 = false): HTMLElement {
  const eps = l2 ? hsEpisodes2(part) : HS_EPISODES[part];
  const url = (e: { pack: string; episode: string }) => (l2 ? hsEpisodeUrl2(HANASHISHOU_URL, e.pack, e.episode, part) : hsEpisodeUrl(HANASHISHOU_URL, e.pack, e.episode, part));
  return h(
    'section',
    { class: 'card-box stack kala-hs' },
    h('h2', { class: 'h3' }, t('kala.hs.title')),
    eps.length
      ? [
          h('p', { class: 'small' }, t('kala.hs.body')),
          h('ul', { class: 'word-list' }, eps.map((e) => h('li', null, h('a', { href: url(e), target: '_blank', rel: 'noopener', class: 'kala-hs-link', 'data-episode': `${e.pack}/${e.episode}` }, t(`kala.hs.ep.${e.episode}`)), h('span', { class: 'small muted' }, ' · ' + t('kala.hs.chapter', { n: e.chapter }))))),
          h('p', { class: 'small muted' }, t('kala.hs.lang')),
        ]
      : h('p', { class: 'small muted' }, t('kala.hs.none')),
  );
}

/** Build the sentence from tiles: tap a tile to place it, tap a placed tile to take it back. */
function builder(q: KalaQuestion, finish: (ok: boolean, answer?: string | null) => void): HTMLElement {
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
