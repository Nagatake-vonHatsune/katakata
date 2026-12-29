// The class run (teacher mode, Sam 17 Nov 2026): slides on a projector or TV, paced by the teacher. Nothing is timed and
// nothing moves on by itself (Laju! has an optional clock). Keys: → Space PageDown next, ← PageUp back, 1 to 4 choose,
// R reveal, H translations, P play. The run plays on a copy of the learner (beginClassRun), so no learner data changes.
import { ClassRun, optionCount, rightOption, type ClassActivity, type ClassSource, type Slide, buildSlides } from '../core/classroom';
import { course } from '../core/course';
import { cardNote as noteOf, content, frameMeaning, gloss, lineMeaning, support } from '../core/content';
import { getLang, t } from '../core/i18n';
import { keyAction, type KeyAction } from '../core/keys';
import { KALA_PART_ICON, KALA_PART_MS, buildMatches as kalaBuildMatches, type KalaShown } from '../core/kala';
import { BANDING_PART_ICON, BANDING_PART_MS, buildMatches as bandingBuildMatches, type BandingPart, type BandingQuestion, type BandingShown } from '../core/banding';
import { SAMBUNG_PART_ICON, SAMBUNG_PART_MS, buildMatches as sambungBuildMatches, type SambungShown } from '../core/sambung';
import { SAMBUNG_PART_MS2 } from '../core/sambung2';
import { BANDING_PART_ICON2, BANDING_PART_MS2, type BandingPart2, type Shown2 } from '../core/banding2';
import { SIFAT_PART_ICON, SIFAT_PART_MS, buildMatches as sifatBuildMatches, type SifatShown } from '../core/sifat';
import { buildMatches } from '../core/nombor';
import { fullscreenSupported, toggleFullscreen } from '../core/screen';
import { flushClassMistakes } from '../core/classlog';
import { beginClassRun, endClassRun } from '../core/state';
import { classRevealed, classRunActivity, classSlide } from './classlog';
import { setTeacher, teacher } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import type { Card, ScenarioLine } from '../core/types';
import { button, h, mount } from '../core/ui';
import { layout } from '../games/cari-benda';
import { babN as kalaBab, explorer as kalaExplorer } from './kala';
import { shownPicture } from './kala-charts';
import { explorer as bandingExplorer, promptKey as bandingPrompt, terExplorer as bandingTerExplorer } from './banding';
import { shownPicture as bandingPicture } from './banding-charts';
import { explorer as sambungExplorer, explorer2 as sambungExplorer2, promptKey as sambungPrompt } from './sambung';
import { shownPicture as sambungPicture } from './sambung-charts';
import { explorer as sifatExplorer, explorer2 as sifatExplorer2, promptKey as sifatPrompt } from './sifat';
import { sifatPicture } from './sifat-pictures';
import { explorer, numberLevel, PART_ICON, PART_MS, promptFor, readingBox, shownEl, showQuestion } from './nombor';

export const LAJU_CLASS_SECONDS = 60;

/** The run's title: "Chapter 4 · ⚡ Frames", "Jambatan · Health · Words", "🕒 Masa · Round". */
/** A Lebih & Paling source's title: its part, and «Tahap 2» at Level 2 (chapter 16; the «ter» part is Level 2 only). */
export function bandingTitle(src: Extract<ClassSource, { kind: 'banding' }>): string {
  if (src.level === 2) return `${BANDING_PART_ICON2[src.part as BandingPart2]} ${BANDING_PART_MS2[src.part as BandingPart2]} · ${t('banding2.level2')}`;
  return `${BANDING_PART_ICON[src.part as BandingPart]} ${BANDING_PART_MS[src.part as BandingPart]}`;
}

export function runTitle(src: ClassSource, activity: ClassActivity): string {
  const act = t(`teach.act.${activity}`);
  if (src.kind === 'chapter') return `${t('common.chapter', { n: src.chapter })} · ${act}`;
  if (src.kind === 'nombor') return `${PART_ICON[src.part]} ${PART_MS[src.part]} · ${act}`;
  if (src.kind === 'kala') return `${KALA_PART_ICON[src.part]} ${KALA_PART_MS[src.part]}${src.level === 2 ? ' · ' + t('kala.level2') : ''} · ${act}`;
  if (src.kind === 'banding') return `${bandingTitle(src)} · ${act}`;
  if (src.kind === 'sambung') return `${SAMBUNG_PART_ICON[src.part]} ${src.level === 2 ? SAMBUNG_PART_MS2[src.part] + ' · ' + t('sambung2.level2') : SAMBUNG_PART_MS[src.part]} · ${act}`;
  if (src.kind === 'mix') return `🎲 ${t('kilat.mix')} · ${act}`;
  if (src.kind === 'sifat') return `${SIFAT_PART_ICON[src.part]} ${SIFAT_PART_MS[src.part]}${src.level === 2 ? ' · ' + t('sifat.level2') : ''} · ${act}`;
  const sc = content.scenes.find((s) => s.id === src.sceneId);
  return `${sc ? sc.title.ms : src.sceneId} · ${act}`;
}

function cardGloss(c: Card): HTMLElement {
  const lang = getLang();
  return h('div', { class: 'cl-gloss' }, h('span', null, gloss(c, lang)), lang === 'ja' ? h('span', { class: 'cl-gloss-sub' }, c.gloss_en) : null);
}

function cardNote(c: Card): HTMLElement | null {
  const note = noteOf(c, getLang());
  return note ? h('p', { class: 'cl-note' }, note) : null;
}

function lineNote(l: ScenarioLine): HTMLElement | null {
  const note = support({ en: l.note, ja: l.note_ja, my: l.note_my }, getLang());
  return note ? h('p', { class: 'cl-note', 'data-line': l.id }, note) : null;
}

/** "Puan Aini: …" inside a line (a phone call in chapter 4) is shown as the speaker. */
function split(speaker: string, ms: string): { who: string; text: string } {
  const m = /^\(.*\)$/.test(speaker) ? ms.match(/^([A-Z][\w ]{1,30}):\s+(.*)$/) : null;
  return m ? { who: m[1], text: m[2] } : { who: speaker, text: ms };
}

function audio(text: string, cardId?: string): HTMLElement {
  return h(
    'span',
    { class: 'cl-audio' },
    button('▶', () => void speak(text, { cardId }), 'btn btn-audio cl-play'),
    button('🐢', () => void speak(text, { slow: true, cardId }), 'btn btn-audio btn-ghost cl-slow'),
  );
}

/** What the class does on a question slide, in bold before the question: say a number, or say the words in order. */
function classAction(dir: string): HTMLElement {
  const kind = dir === 'build' ? 'build' : 'pick';
  return h('b', { class: 'cl-action', 'data-class-action': kind }, h('span', { 'aria-hidden': 'true' }, '🙋 '), t('action.class.' + kind), ' ');
}

function numbered(n: number, body: HTMLElement | string, cls: string, onclick: () => void, attrs: Record<string, string> = {}): HTMLButtonElement {
  return h('button', { class: `opt cl-opt ${cls}`, type: 'button', onclick, ...attrs }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(n)), h('span', { class: 'cl-opt-body' }, body)) as HTMLButtonElement;
}

/** The Malay text P plays on a slide, if any (frames and Nombor answers only after the reveal). */
export function slideAudio(s: Slide, revealed: boolean): { text: string; cardId?: string } | null {
  switch (s.kind) {
    case 'say':
      return revealed ? { text: content.cards.get(s.cardId)!.term, cardId: s.cardId } : null;
    case 'word':
    case 'cari':
    case 'laju': {
      const c = content.cards.get(s.cardId)!;
      return { text: c.term, cardId: c.id };
    }
    case 'frame':
      return revealed ? { text: content.frames.get(s.frameId)!.example } : null;
    case 'line':
      return { text: split(content.lines.get(s.lineId)!.line.speaker, content.lines.get(s.lineId)!.line.ms).text };
    case 'reply': {
      const ref = content.lines.get(s.lineId)!;
      const l = revealed ? ref.line : ref.lines[s.index - 1];
      return { text: split(l.speaker, l.ms).text };
    }
    case 'nm':
      return s.q.shown.kind === 'ms' ? { text: s.q.shown.text } : revealed ? { text: s.q.reading.text } : null;
    case 'kq':
    case 'bq':
    case 'sq':
    case 'fq':
      return s.q.shown.kind === 'ms' ? { text: s.q.shown.text } : revealed ? { text: s.q.reading.text } : null;
    default:
      return null;
  }
}

export interface ClassHandlers {
  /** Back to the launcher (the run has ended), or to the lesson when the run is a lesson step. */
  exit(): void;
  /** The 先生モード badge: end the run and turn teacher mode off. */
  turnOff(): void;
}

/** Run one class activity. Resolves when the run ends; the learner is back as it was before the run started. */
/** `limit`: at most this many slides (a lesson stage that takes part of an activity); `lesson`: the run is a step of a class
 *  lesson, so the end screen says «Back to the lesson». */
export interface ClassRunOptions {
  limit?: number;
  lesson?: boolean;
}

export async function runClass(root: HTMLElement, src: ClassSource, activity: ClassActivity, handlers: ClassHandlers, opts: ClassRunOptions = {}): Promise<void> {
  beginClassRun();
  classRunActivity(src, activity);
  document.body.dataset.classRun = '1';
  const slides = () => {
    const all = buildSlides(src, activity, numberLevel());
    return opts.limit ? all.slice(0, opts.limit) : all;
  };
  const backLabel = opts.lesson ? t('lesson.back') : t('teach.to_launcher');
  let run = new ClassRun(slides());
  let showTrans = teacher.translations;
  let clock: ReturnType<typeof setInterval> | null = null;
  let remaining = LAJU_CLASS_SECONDS;
  let timeUp = false;
  const title = runTitle(src, activity);
  const timerEl = h('span', { class: 'cl-timer', 'aria-live': 'off' });
  const keep = new Map<Slide, HTMLElement>();
  /** Slides whose answer has gone into the class record: once each. */
  const noted = new Set<Slide>();

  const startClock = () => {
    if (activity !== 'laju' || !teacher.lajuTimer || clock) return;
    remaining = LAJU_CLASS_SECONDS;
    timeUp = false;
    clock = setInterval(() => {
      remaining = Math.max(0, remaining - 1);
      if (remaining === 0) {
        timeUp = true;
        if (clock) clearInterval(clock);
        clock = null;
        draw();
        return;
      }
      timerEl.textContent = `⏱️ ${remaining}`;
    }, 1000);
  };

  const finish = (then: () => void) => {
    document.removeEventListener('keydown', onKey, true);
    if (clock) clearInterval(clock);
    stopSpeech();
    delete document.body.dataset.classRun;
    endClassRun();
    // What the class got wrong joins the student's own mistakes, when a class with a student is on (src/core/classlog.ts).
    flushClassMistakes();
    then();
  };

  const play = (slow = false) => {
    const s = run.slide;
    const a = s && slideAudio(s, run.revealed);
    if (a) void speak(a.text, { cardId: a.cardId, slow });
  };

  const act = (a: KeyAction) => {
    if (timeUp && a.kind !== 'back') return;
    switch (a.kind) {
      case 'next': {
        const was = run.index;
        const r = run.next();
        draw();
        if (r === 'moved' && run.index !== was && teacher.autoplay && run.slide?.kind !== 'reply' && run.slide?.kind !== 'frame' && run.slide?.kind !== 'nm' && run.slide?.kind !== 'kq' && run.slide?.kind !== 'bq' && run.slide?.kind !== 'sq' && run.slide?.kind !== 'fq') play();
        if (r === 'revealed' && speaksOnReveal(run.slide)) play();
        return;
      }
      case 'back':
        if (run.back()) draw();
        return;
      case 'reveal':
        if (!run.revealed) {
          run.reveal();
          draw();
          if (speaksOnReveal(run.slide)) play();
        }
        return;
      case 'choose':
        if (run.choose(a.n)) draw();
        return;
      case 'translations':
        showTrans = !showTrans;
        draw();
        return;
      case 'audio':
        play();
        return;
    }
  };

  /** Slides whose answer is read aloud when it is shown. */
  function speaksOnReveal(s: Slide | undefined): boolean {
    return s?.kind === 'reply' || s?.kind === 'frame' || s?.kind === 'say';
  }

  function onKey(e: KeyboardEvent): void {
    if (document.querySelector('.sheet-backdrop')) return;
    const a = keyAction(e);
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    act(a);
  }
  document.addEventListener('keydown', onKey, true);

  // ---- slide bodies ----
  const transShown = (current = false) => showTrans || (current && run.revealed);

  const wordSlide = (s: Extract<Slide, { kind: 'word' }>) => {
    const c = content.cards.get(s.cardId)!;
    const open = showTrans || run.revealed;
    return h(
      'div',
      { class: 'cl-two cl-word' },
      h('div', { class: 'cl-main' }, h('div', { class: 'cl-term', lang: course }, c.term), audio(c.term, c.id), c.register === 'formal' ? h('span', { class: 'chip chip-register' }, t('reg.formal')) : null),
      h(
        'div',
        { class: 'cl-side' },
        open ? cardGloss(c) : h('div', { class: 'cl-hidden', 'aria-label': t('teach.trans_off') }, t('teach.hidden')),
        run.revealed ? cardNote(c) : null,
      ),
    );
  };

  const frameSlide = (s: Extract<Slide, { kind: 'frame' }>) => {
    const f = content.frames.get(s.frameId)!;
    const lang = getLang();
    const meaning = frameMeaning(f, lang);
    const left = s.bank.map((w, i) => ({ w, i })).filter((x) => !run.built.includes(x.i));
    const decoys = f.decoys ?? [];
    return h(
      'div',
      { class: 'cl-frame' },
      h('p', { class: 'cl-instr' }, classAction('build'), t('game.susun.prompt'), decoys.length ? h('span', { class: 'cl-x' }, '  ⚡ ', t('stretch.decoy')) : null),
      transShown(true) ? h('div', { class: 'cl-meaning' }, meaning) : h('div', { class: 'cl-hidden cl-meaning' }, t('teach.hidden')),
      run.revealed
        ? h(
            'div',
            { class: 'cl-answer' },
            h('p', { class: 'cl-sentence', lang: course }, f.example),
            audio(f.example),
            h('p', { class: 'cl-pattern' }, `${t('game.susun.frame')}: `, h('span', { lang: course }, f.frame)),
            decoys.length ? h('p', { class: 'cl-note' }, t('stretch.decoy_was'), ' ', h('b', { lang: course }, decoys.join(', '))) : null,
          )
        : h(
            'div',
            { class: 'cl-build' },
            h(
              'div',
              { class: 'tiles tiles-answer cl-built', role: 'group', 'aria-label': t('tiles.answer') },
              run.built.map((i, pos) => h('button', { class: 'tile tile-on', type: 'button', lang: course, onclick: () => (run.unplace(pos), draw()) }, s.bank[i])),
            ),
            h(
              'div',
              { class: 'tiles tiles-bank cl-bank' },
              left.map((x, k) => h('button', { class: 'tile cl-tile', type: 'button', lang: course, onclick: () => act({ kind: 'choose', n: k + 1 }) }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(k + 1)), x.w)),
            ),
          ),
    );
  };

  const bubble = (l: ScenarioLine, current: boolean) => {
    const sp = split(l.speaker, l.ms);
    return h(
      'div',
      { class: 'cl-bubble' + (current ? ' current' : ''), 'data-line': l.id },
      h('div', { class: 'cl-line' }, h('span', { class: 'cl-who' }, sp.who), ' ', h('span', { lang: course, class: 'cl-ms' }, sp.text), audio(sp.text)),
      transShown(current) ? h('p', { class: 'cl-en' }, lineMeaning(l, getLang())) : null,
      lineNote(l),
    );
  };

  const dialogueSlide = (s: Extract<Slide, { kind: 'line' | 'reply' }>) => {
    const ref = content.lines.get(s.lineId)!;
    const lines = ref.lines;
    const shown = lines.slice(0, s.index);
    const convo = h(
      'div',
      { class: 'cl-convo' },
      h('p', { class: 'cl-count small' }, t('teach.line_of', { i: s.index + 1, n: lines.length })),
      shown.map((l) => bubble(l, false)),
      s.kind === 'line' || run.revealed ? bubble(ref.line, true) : null,
    );
    if (s.kind === 'line') return h('div', { class: 'cl-dialogue' }, convo);
    const right = rightOption(s);
    const who = split(ref.line.speaker, ref.line.ms).who;
    const opts = h(
      'div',
      { class: 'cl-replies' },
      h('p', { class: 'cl-instr' }, classAction('pick'), t('teach.who_says', { who })),
      h(
        'div',
        { class: 'options cl-options' },
        s.options.map((o, i) =>
          numbered(
            i + 1,
            h('span', null, h('span', { lang: course }, split(ref.line.speaker, o.ms).text), run.revealed && transShown(true) && lineMeaning(o, getLang()) ? h('span', { class: 'cl-opt-en' }, lineMeaning(o, getLang())) : null),
            optClass(i, right),
            () => act({ kind: 'choose', n: i + 1 }),
          ),
        ),
      ),
      run.revealed ? null : h('p', { class: 'cl-hint small' }, t('teach.call_out')),
    );
    return h('div', { class: 'cl-dialogue cl-reply' }, convo, opts);
  };

  const optClass = (i: number, right: number | null) => {
    if (!run.revealed) return run.chosen === i ? 'cl-chosen' : '';
    if (i === right) return run.chosen === null || run.chosen === i ? 'opt-correct' : 'opt-answer';
    return run.chosen === i ? 'opt-chosen' : '';
  };

  const cariSlide = (s: Extract<Slide, { kind: 'cari' }>) => {
    const scene = content.scenes.find((x) => x.id === s.sceneId)!;
    const target = content.cards.get(s.cardId)!;
    const objs = s.board.map((id) => content.cards.get(id)!).filter(Boolean);
    const pos = layout(`${scene.id}-${s.board.length}`, objs.length);
    const right = rightOption(s);
    return h(
      'div',
      { class: 'cl-two cl-cari' },
      h(
        'div',
        { class: 'cl-main' },
        h('p', { class: 'cl-instr' }, classAction('pick'), t('game.cari.prompt')),
        h('div', { class: 'cl-term', lang: course }, target.term),
        audio(target.term, target.id),
        transShown(true) ? cardGloss(target) : null,
      ),
      h(
        'div',
        { class: `cari-board cl-board world-${scene.world.id}`, role: 'group', 'aria-label': scene.title.ms },
        objs.map((o, i) =>
          h(
            'button',
            {
              class: 'cari-obj ' + (run.revealed ? (i === right ? 'obj-correct' : run.chosen === i ? 'obj-chosen' : '') : run.chosen === i ? 'cl-chosen' : ''),
              type: 'button',
              'data-id': o.id,
              style: `left:${pos[i].x}%;top:${pos[i].y}%`,
              'aria-label': `${i + 1}: ${gloss(o, getLang())}`,
              onclick: () => act({ kind: 'choose', n: i + 1 }),
            },
            h('span', { class: 'cari-emoji', 'aria-hidden': 'true' }, o.image ?? '❓'),
            h('span', { class: 'cl-obj-num', 'aria-hidden': 'true' }, String(i + 1)),
          ),
        ),
      ),
    );
  };

  const lajuSlide = (s: Extract<Slide, { kind: 'laju' }>) => {
    const c = content.cards.get(s.cardId)!;
    const right = rightOption(s);
    const lang = getLang();
    return h(
      'div',
      { class: 'cl-two cl-laju' },
      h(
        'div',
        { class: 'cl-main' },
        h('button', { class: 'cl-term cl-term-btn', type: 'button', ...(s.hear && !run.revealed ? { 'aria-label': t('teach.play') } : { lang: course }), onclick: () => void speak(c.term, { cardId: c.id }) }, s.hear && !run.revealed ? '🔊' : c.term),
        h('p', { class: 'cl-instr' }, classAction('pick'), t(s.hear ? 'kaji.q.hear' : 'sess.choose_meaning')),
        h('p', { class: 'small muted' }, t(s.hear ? 'kilat.tap_again' : 'teach.tap_word')),
        h('p', { class: 'cl-score' }, t('teach.laju_right', { n: run.right })),
      ),
      h(
        'div',
        { class: 'options cl-options' },
        s.options.map((id, i) => numbered(i + 1, gloss(content.cards.get(id)!, lang), optClass(i, right), () => act({ kind: 'choose', n: i + 1 }), { lang })),
      ),
    );
  };

  /** The meaning is on screen; the class says the word, then R shows it. */
  const saySlide = (s: Extract<Slide, { kind: 'say' }>) => {
    const c = content.cards.get(s.cardId)!;
    return h(
      'div',
      { class: 'cl-two cl-say' },
      h('div', { class: 'cl-main' }, h('p', { class: 'cl-instr' }, h('b', { class: 'cl-action' }, h('span', { 'aria-hidden': 'true' }, '🗣️ '), t('kilat.say_it'))), h('div', { class: 'cl-term cl-say-gloss' }, gloss(c, getLang())), c.image ? h('div', { class: 'cl-say-pic', 'aria-hidden': 'true' }, c.image) : null),
      h('div', { class: 'cl-side' }, run.revealed ? [h('div', { class: 'cl-term', lang: course }, c.term), audio(c.term, c.id), cardNote(c)] : h('div', { class: 'cl-hidden', 'aria-label': t('teach.hidden') }, t('teach.hidden'))),
    );
  };

  const nmSlide = (s: Extract<Slide, { kind: 'nm' }>) => {
    const q = s.q;
    // The question's gadget (rolling numbers, the spinning clock) is drawn once per slide, not again on every key press.
    const cached = keep.get(s);
    const stage = cached ?? h('div', { class: 'nm-q-stage cl-nm-stage' });
    if (!cached) {
      keep.set(s, stage);
      queueMicrotask(() => showQuestion(stage, q));
    }
    const right = rightOption(s);
    let body: HTMLElement;
    if (q.dir === 'build') {
      const blocks = q.blocks ?? [];
      const left = blocks.map((w, i) => ({ w, i })).filter((x) => !run.built.includes(x.i));
      const ok = run.revealed && run.built.length ? buildMatches(q, run.built.map((i) => blocks[i])) : null;
      body = h(
        'div',
        { class: 'stack' },
        h('div', { class: 'tiles tiles-answer cl-built' + (ok === true ? ' nm-built-ok' : ok === false ? ' nm-built-no' : '') }, run.built.map((i, pos) => h('button', { class: 'tile tile-on', type: 'button', lang: course, onclick: () => (run.unplace(pos), draw()) }, blocks[i]))),
        run.revealed ? null : h('div', { class: 'tiles tiles-bank cl-bank' }, left.map((x, k) => h('button', { class: 'tile cl-tile', type: 'button', lang: course, onclick: () => act({ kind: 'choose', n: k + 1 }) }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(k + 1)), x.w))),
      );
    } else {
      body = h(
        'div',
        { class: 'options nm-options cl-options' + (q.options[0].kind === 'time' ? ' nm-options-grid' : '') },
        q.options.map((o, i) => numbered(i + 1, shownEl(o, false), 'nm-opt ' + optClass(i, right), () => act({ kind: 'choose', n: i + 1 }))),
      );
    }
    const el = h(
      'div',
      { class: 'cl-two cl-nm nm', 'data-part': s.part },
      h('div', { class: 'cl-main' }, h('p', { class: 'cl-instr' }, classAction(q.dir), promptFor(q)), stage),
      h('div', { class: 'cl-side' }, body, run.revealed ? readingBox(q.reading) : h('p', { class: 'cl-hint small' }, t('teach.call_out'))),
    );
    return el;
  };

  /** Sudah & Selalu: a picture (timeline or week strip) or Malay text, as the app shows it. */
  const kalaShown = (x: KalaShown, big: boolean): HTMLElement =>
    x.kind === 'ms' ? (big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: course }, x.text)) : h('span', { lang: course }, x.text)) : h('div', { class: 'kala-pic' + (big ? ' kala-pic-big' : '') }, shownPicture(x, !big));

  const kqSlide = (s: Extract<Slide, { kind: 'kq' }>) => {
    const q = s.q;
    const right = rightOption(s);
    const lang = getLang();
    const meaning = (m: { en: string; ja: string }) => (lang === 'ja' ? m.ja : m.en);
    const stage = h('div', { class: 'nm-q-stage cl-nm-stage kala-q-stage' }, kalaShown(q.shown, true));
    if (q.dir === 'reply') {
      if (q.questionMeaning && transShown(true)) stage.append(h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.questionMeaning)));
      if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue' }, shownPicture(q.cue, false)));
    }
    let body: HTMLElement;
    if (q.dir === 'build') {
      const blocks = q.blocks ?? [];
      const left = blocks.map((w, i) => ({ w, i })).filter((x) => !run.built.includes(x.i));
      const ok = run.revealed && run.built.length ? kalaBuildMatches(q, run.built.map((i) => blocks[i])) : null;
      body = h(
        'div',
        { class: 'stack' },
        h('div', { class: 'tiles tiles-answer cl-built' + (ok === true ? ' nm-built-ok' : ok === false ? ' nm-built-no' : '') }, run.built.map((i, pos) => h('button', { class: 'tile tile-on', type: 'button', lang: course, onclick: () => (run.unplace(pos), draw()) }, blocks[i]))),
        run.revealed ? null : h('div', { class: 'tiles tiles-bank cl-bank' }, left.map((x, k) => h('button', { class: 'tile cl-tile', type: 'button', lang: course, onclick: () => act({ kind: 'choose', n: k + 1 }) }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(k + 1)), x.w))),
      );
    } else {
      const pics = q.options[0].kind !== 'ms';
      body = h(
        'div',
        { class: 'options nm-options cl-options' + (pics ? ' kala-options-pics' : '') },
        q.options.map((o, i) => numbered(i + 1, h('span', { class: pics ? 'kala-opt-pic' : '' }, kalaShown(o, false)), 'nm-opt kala-opt ' + optClass(i, right), () => act({ kind: 'choose', n: i + 1 }))),
      );
    }
    return h(
      'div',
      { class: 'cl-two cl-nm cl-kq nm kala', 'data-part': s.part, 'data-dir': q.dir, ...(q.ch ? { 'data-ch': String(q.ch) } : {}) },
      h(
        'div',
        { class: 'cl-main' },
        h('p', { class: 'cl-instr' }, classAction(q.dir), t('kala.q.' + q.dir), q.ch ? [' ', kalaBab(q.ch)] : null),
        stage,
        // The answer goes under the picture, not under the options, so the options column keeps its height when R is pressed
        // (a phone held sideways still fits the revealed slide). The reading box shows only when the answer is not already on
        // screen as an option: tiles, or a spoken / alternative form.
        run.revealed ? h('div', { class: 'stack cl-kq-answer' }, q.dir === 'build' || q.reading.variants.length ? readingBox(q.reading) : null, h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.meaning)), q.note ? h('p', { class: 'small kala-note' }, t(q.note)) : null) : null,
      ),
      h('div', { class: 'cl-side' }, body, run.revealed ? null : h('p', { class: 'cl-hint small' }, t('teach.call_out'))),
    );
  };

  const kexploreSlide = (s: Extract<Slide, { kind: 'kexplore' }>) => {
    const el = keep.get(s) ?? h('div', { class: 'cl-explore nm kala', 'data-part': s.part, ...(s.level === 2 ? { 'data-level': '11' } : {}) }, kalaExplorer(s.part, s.level === 2 ? 11 : undefined));
    keep.set(s, el);
    return el;
  };

  /** Lebih & Paling: bars, a gauge or Malay text, as the app shows them. */
  const bandingShown = (x: BandingShown | Shown2, big: boolean): HTMLElement =>
    x.kind === 'ms' ? (big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: course }, x.text)) : h('span', { lang: course }, x.text)) : h('div', { class: 'kala-pic banding-pic' + (big ? ' kala-pic-big' : '') }, bandingPicture(x, !big));

  const bqSlide = (s: Extract<Slide, { kind: 'bq' }>) => {
    const q = s.q;
    const right = rightOption(s);
    const lang = getLang();
    const meaning = (m: { en: string; ja: string }) => (lang === 'ja' ? m.ja : m.en);
    const stage = h('div', { class: 'nm-q-stage cl-nm-stage kala-q-stage' }, bandingShown(q.shown, true));
    if (q.questionMeaning && transShown(true)) stage.append(h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.questionMeaning)));
    if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue banding-pic' }, bandingPicture(q.cue, false)));
    let body: HTMLElement;
    if (q.dir === 'build') {
      const blocks = q.blocks ?? [];
      const left = blocks.map((w, i) => ({ w, i })).filter((x) => !run.built.includes(x.i));
      const ok = run.revealed && run.built.length ? bandingBuildMatches(q as BandingQuestion, run.built.map((i) => blocks[i])) : null;
      body = h(
        'div',
        { class: 'stack' },
        h('div', { class: 'tiles tiles-answer cl-built' + (ok === true ? ' nm-built-ok' : ok === false ? ' nm-built-no' : '') }, run.built.map((i, pos) => h('button', { class: 'tile tile-on', type: 'button', lang: course, onclick: () => (run.unplace(pos), draw()) }, blocks[i]))),
        run.revealed ? null : h('div', { class: 'tiles tiles-bank cl-bank' }, left.map((x, k) => h('button', { class: 'tile cl-tile', type: 'button', lang: course, onclick: () => act({ kind: 'choose', n: k + 1 }) }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(k + 1)), x.w))),
      );
    } else {
      const pics = q.options[0].kind !== 'ms';
      body = h(
        'div',
        { class: 'options nm-options cl-options' + (pics ? ' kala-options-pics' : '') },
        q.options.map((o, i) => numbered(i + 1, h('span', { class: pics ? 'kala-opt-pic' : '' }, bandingShown(o, false)), 'nm-opt kala-opt ' + optClass(i, right), () => act({ kind: 'choose', n: i + 1 }))),
      );
    }
    return h(
      'div',
      { class: 'cl-two cl-nm cl-kq cl-bq nm kala banding', 'data-part': s.part, 'data-dir': q.dir },
      h(
        'div',
        { class: 'cl-main' },
        h('p', { class: 'cl-instr' }, classAction(q.dir), t(bandingPrompt(q))),
        stage,
        // As in Sudah & Selalu: the answer goes under the picture, so the options column keeps its height on R.
        run.revealed ? h('div', { class: 'stack cl-kq-answer' }, q.dir === 'build' || q.reading.variants.length ? readingBox(q.reading) : null, h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.meaning))) : null,
      ),
      h('div', { class: 'cl-side' }, body, run.revealed ? null : h('p', { class: 'cl-hint small' }, t('teach.call_out'))),
    );
  };

  const bexploreSlide = (s: Extract<Slide, { kind: 'bexplore' }>) => {
    const el =
      keep.get(s) ??
      h('div', { class: 'cl-explore nm kala banding', 'data-part': s.part, ...(s.level === 2 ? { 'data-level': '16' } : {}) }, s.level === 2 && s.part === 'ter' ? bandingTerExplorer() : bandingExplorer(s.part as BandingPart, s.level === 2));
    keep.set(s, el);
    return el;
  };

  /** Sebab & Kalau: a strip of steps, a reason, a 👍/👎 pair, a route, a fork or Malay text, as the app shows them. */
  const sambungShown = (x: SambungShown, big: boolean): HTMLElement =>
    x.kind === 'ms' ? (big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: course }, x.text)) : h('span', { lang: course }, x.text)) : h('div', { class: 'kala-pic sambung-pic' + (big ? ' kala-pic-big' : '') }, sambungPicture(x, !big));

  const sqSlide = (s: Extract<Slide, { kind: 'sq' }>) => {
    const q = s.q;
    const right = rightOption(s);
    const lang = getLang();
    const meaning = (m: { en: string; ja: string }) => (lang === 'ja' ? m.ja : m.en);
    const stage = h('div', { class: 'nm-q-stage cl-nm-stage kala-q-stage' }, sambungShown(q.shown, true));
    if (q.questionMeaning && transShown(true)) stage.append(h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.questionMeaning)));
    if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue sambung-pic' }, sambungPicture(q.cue, false)));
    let body: HTMLElement;
    if (q.dir === 'build') {
      const blocks = q.blocks ?? [];
      const left = blocks.map((w, i) => ({ w, i })).filter((x) => !run.built.includes(x.i));
      const ok = run.revealed && run.built.length ? sambungBuildMatches(q, run.built.map((i) => blocks[i])) : null;
      body = h(
        'div',
        { class: 'stack' },
        h('div', { class: 'tiles tiles-answer cl-built' + (ok === true ? ' nm-built-ok' : ok === false ? ' nm-built-no' : '') }, run.built.map((i, pos) => h('button', { class: 'tile tile-on', type: 'button', lang: course, onclick: () => (run.unplace(pos), draw()) }, blocks[i]))),
        run.revealed ? null : h('div', { class: 'tiles tiles-bank cl-bank' }, left.map((x, k) => h('button', { class: 'tile cl-tile', type: 'button', lang: course, onclick: () => act({ kind: 'choose', n: k + 1 }) }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(k + 1)), x.w))),
      );
    } else {
      const pics = q.options[0].kind !== 'ms';
      body = h(
        'div',
        { class: 'options nm-options cl-options' + (pics ? ' kala-options-pics' : '') },
        q.options.map((o, i) => numbered(i + 1, h('span', { class: pics ? 'kala-opt-pic' : '' }, sambungShown(o, false)), 'nm-opt kala-opt ' + optClass(i, right), () => act({ kind: 'choose', n: i + 1 }))),
      );
    }
    return h(
      'div',
      { class: 'cl-two cl-nm cl-kq cl-sq nm kala sambung', 'data-part': s.part, 'data-dir': q.dir, ...(q.ch ? { 'data-ch': String(q.ch) } : {}) },
      h(
        'div',
        { class: 'cl-main' },
        h('p', { class: 'cl-instr' }, classAction(q.dir), t(sambungPrompt(q)), q.ch ? [' ', kalaBab(q.ch)] : null),
        stage,
        // As in Sudah & Selalu: the answer goes under the picture, so the options column keeps its height on R.
        run.revealed ? h('div', { class: 'stack cl-kq-answer' }, q.dir === 'build' || q.reading.variants.length ? readingBox(q.reading) : null, h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.meaning))) : null,
      ),
      h('div', { class: 'cl-side' }, body, run.revealed ? null : h('p', { class: 'cl-hint small' }, t('teach.call_out'))),
    );
  };

  const sexploreSlide = (s: Extract<Slide, { kind: 'sexplore' }>) => {
    const el = keep.get(s) ?? h('div', { class: 'cl-explore nm kala sambung', 'data-part': s.part, ...(s.level === 2 ? { 'data-level': '14' } : {}) }, s.level === 2 ? sambungExplorer2(s.part) : sambungExplorer(s.part));
    keep.set(s, el);
    return el;
  };

  /** Warna & Saiz: a picture or Malay text, as the app shows it; once revealed, the picture carries its Malay words. */
  const sifatShown = (x: SifatShown, big: boolean, words = false): HTMLElement =>
    x.kind === 'ms' ? (big ? h('div', { class: 'nm-ms-prompt' }, h('b', { lang: course }, x.text)) : h('span', { lang: course }, x.text)) : h('div', { class: 'kala-pic sifat-pic' + (big ? ' kala-pic-big' : '') }, sifatPicture(x, { small: !big, words, names: words }));

  const fqSlide = (s: Extract<Slide, { kind: 'fq' }>) => {
    const q = s.q;
    const right = rightOption(s);
    const lang = getLang();
    const meaning = (m: { en: string; ja: string }) => (lang === 'ja' ? m.ja : m.en);
    const stage = h('div', { class: 'nm-q-stage cl-nm-stage kala-q-stage' }, sifatShown(q.shown, true, run.revealed));
    if (q.questionMeaning && transShown(true)) stage.append(h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.questionMeaning)));
    if (q.cue) stage.append(h('div', { class: 'kala-pic kala-cue sifat-pic' }, sifatPicture(q.cue, { words: run.revealed, names: run.revealed })));
    let body: HTMLElement;
    if (q.dir === 'build') {
      const blocks = q.blocks ?? [];
      const left = blocks.map((w, i) => ({ w, i })).filter((x) => !run.built.includes(x.i));
      const ok = run.revealed && run.built.length ? sifatBuildMatches(q, run.built.map((i) => blocks[i])) : null;
      body = h(
        'div',
        { class: 'stack' },
        h('div', { class: 'tiles tiles-answer cl-built' + (ok === true ? ' nm-built-ok' : ok === false ? ' nm-built-no' : '') }, run.built.map((i, pos) => h('button', { class: 'tile tile-on', type: 'button', lang: course, onclick: () => (run.unplace(pos), draw()) }, blocks[i]))),
        run.revealed ? null : h('div', { class: 'tiles tiles-bank cl-bank' }, left.map((x, k) => h('button', { class: 'tile cl-tile', type: 'button', lang: course, onclick: () => act({ kind: 'choose', n: k + 1 }) }, h('span', { class: 'cl-num', 'aria-hidden': 'true' }, String(k + 1)), x.w))),
      );
    } else {
      const pics = q.options[0].kind !== 'ms';
      body = h(
        'div',
        { class: 'options nm-options cl-options' + (pics ? ' kala-options-pics' : '') },
        q.options.map((o, i) => numbered(i + 1, h('span', { class: pics ? 'kala-opt-pic' : '' }, sifatShown(o, false, run.revealed && i === q.answer)), 'nm-opt kala-opt ' + optClass(i, right), () => act({ kind: 'choose', n: i + 1 }))),
      );
    }
    return h(
      'div',
      { class: 'cl-two cl-nm cl-kq cl-fq nm kala sifat', 'data-part': s.part, 'data-dir': q.dir },
      h(
        'div',
        { class: 'cl-main' },
        h('p', { class: 'cl-instr' }, classAction(q.dir), t(sifatPrompt(q)), q.ch ? [' ', h('span', { class: 'sifat-bab', lang: course, 'data-ch': String(q.ch) }, q.ch === 6 ? t('sifat.bab6') : t('sifat.babn', { n: q.ch }))] : null),
        stage,
        run.revealed ? h('div', { class: 'stack cl-kq-answer' }, q.dir === 'build' || q.reading.variants.length ? readingBox(q.reading) : null, h('p', { class: 'small muted kala-meaning' }, '= ', meaning(q.meaning))) : null,
      ),
      h('div', { class: 'cl-side' }, body, run.revealed ? null : h('p', { class: 'cl-hint small' }, t('teach.call_out'))),
    );
  };

  const fexploreSlide = (s: Extract<Slide, { kind: 'fexplore' }>) => {
    const el = keep.get(s) ?? h('div', { class: 'cl-explore nm kala sifat', 'data-part': s.part, ...(s.level === 2 ? { 'data-level': '15' } : {}) }, s.level === 2 ? sifatExplorer2(s.part, 15) : sifatExplorer(s.part, 6));
    keep.set(s, el);
    return el;
  };

  const exploreSlide = (s: Extract<Slide, { kind: 'explore' }>) => {
    const el = keep.get(s) ?? h('div', { class: 'cl-explore nm', 'data-part': s.part }, explorer(s.part));
    keep.set(s, el);
    return el;
  };

  const doneSlide = () =>
    h(
      'div',
      { class: 'cl-done center stack' },
      h('h2', null, '🎉 ', t('teach.done')),
      activity === 'laju' ? h('p', { class: 'cl-score' }, t('teach.laju_right', { n: run.right })) : null,
      h('p', null, t('teach.done_body', { n: run.slides.length })),
      h(
        'div',
        { class: 'row' },
        button(t('teach.again'), () => {
          run = new ClassRun(slides());
          if (clock) clearInterval(clock);
          clock = null;
          timeUp = false;
          startClock();
          draw();
        }, 'btn btn-primary'),
        button(backLabel, () => finish(handlers.exit), opts.lesson ? 'btn btn-primary cl-to-lesson' : 'btn'),
      ),
    );

  const slideBody = (s: Slide | undefined): HTMLElement => {
    if (!s) return doneSlide();
    switch (s.kind) {
      case 'word': return wordSlide(s);
      case 'frame': return frameSlide(s);
      case 'line':
      case 'reply': return dialogueSlide(s);
      case 'cari': return cariSlide(s);
      case 'laju': return lajuSlide(s);
      case 'say': return saySlide(s);
      case 'nm': return nmSlide(s);
      case 'explore': return exploreSlide(s);
      case 'kq': return kqSlide(s);
      case 'kexplore': return kexploreSlide(s);
      case 'bq': return bqSlide(s);
      case 'bexplore': return bexploreSlide(s);
      case 'sq': return sqSlide(s);
      case 'sexplore': return sexploreSlide(s);
      case 'fq': return fqSlide(s);
      case 'fexplore': return fexploreSlide(s);
    }
  };

  function draw(): void {
    const s = run.slide;
    classSlide(s);
    if (s && run.revealed && !noted.has(s)) {
      noted.add(s);
      classRevealed(run);
    }
    const hasAnswer = run.hasAnswer();
    timerEl.textContent = activity === 'laju' && teacher.lajuTimer ? `⏱️ ${remaining}` : '';
    const stage = h('div', { class: 'cl-stage', 'data-kind': s?.kind ?? 'done' }, h('p', { class: 'rotate-hint', role: 'note' }, '📱↻ ', t('teach.rotate')), slideBody(s));
    if (timeUp) stage.append(h('div', { class: 'cl-timeup', role: 'status' }, h('b', null, '⏱️ ', t('teach.time_up')), h('span', null, t('teach.laju_right', { n: run.right })), button(backLabel, () => finish(handlers.exit), 'btn btn-primary')));
    const n = run.slides.length;
    mount(
      root,
      h(
        'div',
        { class: 'class-run', 'data-kind': s?.kind ?? 'done', 'data-revealed': run.revealed ? '1' : '0' },
        h(
          'header',
          { class: 'class-top' },
          h('button', { class: 'teacher-badge', type: 'button', title: t('teach.badge_off'), 'aria-label': t('teach.badge_off'), onclick: () => finish(handlers.turnOff) }, '🎓 ', t('teach.mode'), h('span', { class: 'badge-x', 'aria-hidden': 'true' }, ' ✕')),
          h('h1', { class: 'cl-title' }, title),
          h('span', { class: 'cl-pos' }, s ? `${run.index + 1} / ${n}` : `${n} / ${n}`),
          timerEl,
          h('button', { class: 'btn btn-small cl-trans' + (showTrans ? ' on' : ''), type: 'button', 'aria-pressed': String(showTrans), title: 'H', onclick: () => act({ kind: 'translations' }) }, showTrans ? t('teach.trans_on') : t('teach.trans_off'), h('kbd', null, 'H')),
          fullscreenSupported() ? h('button', { class: 'icon-btn cl-fs', type: 'button', 'aria-label': t('teach.fullscreen'), title: t('teach.fullscreen'), onclick: () => void toggleFullscreen() }, '⛶') : null,
          h('button', { class: 'icon-btn cl-exit', type: 'button', 'aria-label': t('teach.exit'), title: t('teach.exit'), onclick: () => finish(handlers.exit) }, '✕'),
        ),
        stage,
        h(
          'footer',
          { class: 'class-controls' },
          button(['‹ ', t('common.back'), h('kbd', null, '←')], () => act({ kind: 'back' }), 'btn cl-back'),
          s && slideAudio(s, run.revealed) ? button(['🔊 ', t('teach.play'), h('kbd', null, 'P')], () => act({ kind: 'audio' }), 'btn cl-audio-btn') : null,
          s && hasAnswer ? button([t('teach.reveal'), h('kbd', null, 'R')], () => act({ kind: 'reveal' }), 'btn cl-reveal' + (run.revealed ? ' done' : '')) : null,
          s ? button([t('common.next'), ' ›', h('kbd', null, '→')], () => act({ kind: 'next' }), 'btn btn-primary cl-next') : null,
        ),
      ),
    );
    if (run.revealed) root.querySelector<HTMLButtonElement>('.cl-reveal')?.setAttribute('disabled', '');
    const convo = root.querySelector('.cl-convo');
    if (convo) convo.scrollTop = convo.scrollHeight;
  }

  startClock();
  draw();
  if (teacher.autoplay && run.slide && run.slide.kind !== 'reply' && run.slide.kind !== 'frame' && run.slide.kind !== 'nm' && run.slide.kind !== 'kq' && run.slide.kind !== 'bq' && run.slide.kind !== 'sq' && run.slide.kind !== 'fq') play();
}

/** Turn teacher mode off from the badge (also used by the strip on other screens). */
export async function turnTeacherOff(): Promise<void> {
  await setTeacher({ on: false });
}

/** For tests and the key card: how many options the number keys reach on the current slide. */
export { optionCount };
