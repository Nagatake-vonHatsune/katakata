// Sudah & Selalu (時制と頻度): a standalone drill for Malay aspect and frequency, open from day one (Sam, 3 Dec 2026),
// Level 1 = chapter 4 words. Mirrors Nombor & Masa: a hub, a screen per part with a hands-on explorer (the timeline or
// the week strip), a chart, draft memory hooks, an 8-question round, and a summary that points on to Hanashishou's
// Malay episodes. Practice only: nothing here touches the review schedule. Route #/kala/ms[/<part>].
import { getLang, t } from '../core/i18n';
import {
  activitiesFor, activity, AKAN_WHEN, approxSentence, buildMatches, hsEpisodeUrl, HS_EPISODES, KALA_PART_ICON, KALA_PART_MS, KALA_PARTS, kalaItem,
  PART_FORMS, round, sentence, subjectsFor, SUBJECTS, type Form, type KalaPart, type KalaQuestion, type KalaShown, type SubjectId, type When,
} from '../core/kala';
import { HANASHISHOU_URL } from '../core/bridge';
import { logMistake } from '../core/mistakes';
import { update } from '../core/state';
import { speak, stopSpeech, voiceKind } from '../core/tts';
import { button, h, mount, sheet } from '../core/ui';
import { readingBox } from './nombor';
import { chartContent, freqBoard, shownPicture, timeline, type KalaChart } from './kala-charts';
import { topBar } from './widgets';
import { ladderLinks } from './konsep';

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

export function openChart(id: KalaChart): void {
  void sheet((close) => [chartContent(id), button(t('common.close'), () => close(), 'btn btn-ghost btn-wide')], { label: t('kala.chart.' + id) });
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

// ---------------------------------------------------------------- hub

export function renderKala(root: HTMLElement, go: (r: string) => void, lang?: string, arg?: string): void {
  stopSpeech();
  // Malay only for now (Level 1); #/kala and any other language show the Malay hub.
  if (lang !== 'ms') return void history.replaceState(null, '', '#/kala/ms'), renderKala(root, go, 'ms', arg);
  if (arg && (KALA_PARTS as string[]).includes(arg)) return renderPart(root, go, arg as KalaPart);
  const ui = getLang();
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala' },
      topBar('⏳ ' + t('kala.title'), () => go('')),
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
      h(
        'section',
        { class: 'card-box stack' },
        h('h3', null, t('nm.charts')),
        h('div', { class: 'row' }, (['timeline', 'freq'] as KalaChart[]).map((c) => button('📊 ' + t('kala.chart.' + c), () => openChart(c), 'btn btn-ghost btn-small kala-chart-open'))),
      ),
      ladderLinks('kala'),
      voiceNote(),
    ),
  );
}

// ---------------------------------------------------------------- part screen with its explorer

function renderPart(root: HTMLElement, go: (r: string) => void, part: KalaPart): void {
  const ui = getLang();
  const hooks = [1, 2].map((n) => h('li', null, t(`kala.hook.${part}.${n}`)));
  mount(
    root,
    h(
      'div',
      { class: 'screen nm kala', 'data-part': part },
      topBar(`${KALA_PART_ICON[part]} ${KALA_PART_MS[part]}`, () => go('kala/ms')),
      ui === 'ms' ? null : h('p', { class: 'muted' }, t('kala.part.' + part)),
      levelLine(),
      h('section', { class: 'card-box nm-explore kala-explore' }, h('h3', null, t('nm.explore')), explorer(part)),
      voiceNote(),
      h(
        'div',
        { class: 'stack' },
        button(t('nm.play'), () => playRound(root, go, part), 'btn btn-primary btn-wide nm-play kala-play'),
        button('📊 ' + t('kala.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part]), 'btn btn-ghost btn-wide nm-chart-btn'),
      ),
      h('section', { class: 'card-box' }, h('h3', null, t('nm.hooks')), h('ul', { class: 'word-list nm-hooks' }, hooks)),
    ),
  );
}

/** The explorer: choose who and what, then move the action along the line (or tick the days); the sentence follows. */
export function explorer(part: KalaPart): HTMLElement {
  let subjectId: SubjectId = 'saya';
  const forms: Array<{ form: Form; when?: When; label: string }> =
    part === 'akan'
      ? AKAN_WHEN.map((w) => ({ form: 'akan' as Form, when: w, label: `akan … ${w}` }))
      : part === 'kali'
        ? []
        : PART_FORMS[part].map((f) => ({ form: f, label: FORM_LABEL[f] }));
  let pos = part === 'sudah' ? 0 : part === 'sedang' ? 1 : part === 'pernah' ? 1 : part === 'bila' ? 0 : 0;
  let actId = activitiesFor(part, forms[pos]?.form)[0].id;
  let ticks = new Set<number>([1, 4]);
  const who = h('div', { class: 'row kala-chips', role: 'radiogroup', 'aria-label': t('kala.who') });
  const what = h('div', { class: 'row kala-chips kala-acts', role: 'radiogroup', 'aria-label': t('kala.what') });
  const stage = h('div', { class: 'nm-stage kala-stage' });
  const control = h('div', { class: 'stack kala-control' });
  const out = h('div', { class: 'nm-reading-slot' });

  const chip = (label: string | HTMLElement[], on: boolean, onclick: () => void, cls = '') =>
    h('button', { class: 'btn btn-small kala-chip-btn' + (on ? ' on' : '') + cls, type: 'button', role: 'radio', 'aria-checked': String(on), onclick }, label);

  const formNow = () => forms[pos];
  const validActs = () => activitiesFor(part, part === 'kali' ? undefined : formNow().form);

  const draw = () => {
    // Keep the activity valid for the form (Pernah / Baru: experiences against just-done actions) and the subject for the activity.
    if (!validActs().some((a) => a.id === actId)) actId = validActs()[0].id;
    const a = activity(actId);
    if (!subjectsFor(a).some((s) => s.id === subjectId)) subjectId = subjectsFor(a)[0].id;
    who.replaceChildren(...SUBJECTS.map((s) => {
      const ok = subjectsFor(a).some((x) => x.id === s.id);
      const b = chip([h('span', { lang: 'ms' }, s.ms)], s.id === subjectId, () => ((subjectId = s.id), draw()));
      if (!ok) (b as HTMLButtonElement).disabled = true;
      return b;
    }));
    what.replaceChildren(...validActs().map((x) => chip([h('span', { 'aria-hidden': 'true' }, x.icon + ' '), h('span', { lang: 'ms' }, x.ms)], x.id === actId, () => ((actId = x.id), draw()), ' kala-act')));
    if (part === 'kali') {
      const n = ticks.size;
      stage.replaceChildren(freqBoard(actId, ticks, (next) => {
        ticks = next;
        draw();
      }));
      const s = sentence(`kali-${n}` as Form, subjectId, actId);
      const approx = approxSentence(n, subjectId, actId);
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
      );
      return;
    }
    const f = formNow();
    const s = sentence(f.form, subjectId, actId, f.when);
    stage.replaceChildren(timeline(s.shown.kind === 'line' ? s.shown.mark : 'now', actId, s.when));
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
    h('p', { class: 'small muted' }, part === 'kali' ? t('kala.tick') : t('kala.drag')),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('kala.who')), who),
    h('div', { class: 'kala-pick' }, h('span', { class: 'small kala-pick-label' }, t('kala.what')), what),
    stage,
    part === 'kali' ? null : control,
    out,
  );
}

/** The Malay on each form button (a word, not a sentence). */
const FORM_LABEL: Record<string, string> = {
  sudah: 'sudah', belum: 'belum', sedang: 'sedang', masih: 'masih', akan: 'akan', pernah: 'pernah', 'belum-pernah': 'belum pernah', baru: 'baru',
  semalam: 'semalam', 'hari-ini': 'hari ini', sekarang: 'sekarang', esok: 'esok',
};

// ---------------------------------------------------------------- the round

function shownEl(s: KalaShown, big: boolean): HTMLElement {
  if (s.kind === 'ms') return big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: 'ms' }, s.text), listen(s.text)) : h('span', { lang: 'ms' }, s.text);
  return h('div', { class: 'kala-pic' + (big ? ' kala-pic-big' : '') }, shownPicture(s, !big));
}

function promptFor(q: KalaQuestion): string {
  return t('kala.q.' + q.dir);
}

function playRound(root: HTMLElement, go: (r: string) => void, part: KalaPart): void {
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
      else logMistake({ id: kalaItem(q), game: 'kala', answer: answer ?? null, right: q.reading.text });
      feedback.replaceChildren(
        h('div', { class: 'feedback ' + (ok ? 'ok' : 'neutral') }, ok ? t('nm.right') : t('nm.answer')),
        readingBox(q.reading),
        meaningLine(q.meaning),
        ...(q.note ? [h('p', { class: 'small kala-note' }, t(q.note))] : []),
        h('div', { class: 'row' }, button('📊 ' + t('kala.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part]), 'btn btn-ghost nm-fb-chart'), button(t('nm.next') + ' ›', () => ((i += 1), next()), 'btn btn-primary btn-next nm-next')),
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
          finish(ok, o.kind === 'ms' ? o.text : o.kind === 'week' ? `${o.count}/7` : `${o.mark}${o.when ? ' ' + o.when : ''}`);
        });
        list.append(b);
      });
      body.append(list);
    }
    mount(
      root,
      h(
        'div',
        { class: 'screen nm nm-round kala kala-round', 'data-part': part, 'data-dir': q.dir },
        topBar(`${KALA_PART_ICON[part]} ${i + 1} / ${qs.length}`, () => renderPart(root, go, part)),
        h('p', { class: 'instruction' }, promptFor(q)),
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
    // Rounds played per part, for the progress report (practice only).
    update((s) => {
      const r = (((s.kala ??= {}).ms ??= {})[part] ??= { plays: 0, best: 0, total: qs.length });
      r.plays++;
      r.best = Math.max(r.best, right);
      r.total = qs.length;
      r.last = new Date().toISOString();
    });
    mount(
      root,
      h(
        'div',
        { class: 'screen summary nm kala' },
        h('h1', { class: 'center' }, '🎉 ' + t('nm.done')),
        h('p', { class: 'center nm-score' }, t('nm.score', { a: right, b: qs.length })),
        h('div', { class: 'stack' }, button(t('nm.again'), () => playRound(root, go, part), 'btn btn-primary btn-wide'), button('📊 ' + t('kala.chart.' + PART_CHART[part]), () => openChart(PART_CHART[part]), 'btn btn-ghost btn-wide'), button(t('kala.back'), () => go('kala/ms'), 'btn btn-ghost btn-wide')),
        hanashishou(part),
      ),
    );
  };
  next();
}

/** «Next in Hanashishou 話匠»: Malay episodes only (Focus is English only); the link asks Hanashishou to switch to Malay (it confirms first) and adds a back button. */
function hanashishou(part: KalaPart): HTMLElement {
  const eps = HS_EPISODES[part];
  return h(
    'section',
    { class: 'card-box stack kala-hs' },
    h('h3', null, t('kala.hs.title')),
    eps.length
      ? [
          h('p', { class: 'small' }, t('kala.hs.body')),
          h('ul', { class: 'word-list' }, eps.map((e) => h('li', null, h('a', { href: hsEpisodeUrl(HANASHISHOU_URL, e.pack, e.episode, part), target: '_blank', rel: 'noopener', class: 'kala-hs-link', 'data-episode': `${e.pack}/${e.episode}` }, t(`kala.hs.ep.${e.episode}`)), h('span', { class: 'small muted' }, ' · ' + t('kala.hs.chapter', { n: e.chapter }))))),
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
