// Lesson booklets on A4 (Sam, 22 Dec 2026: «print out the lesson ala Cikgu Sensai»): #/pelajaran/N/print/student and
// #/pelajaran/N/print/teacher, with -b or -c for another version. The booklet is src/core/booklet.ts (pure, seeded); this file draws
// it in the Guru print look (src/views/guru.ts: the same paper preview, name, class and date lines, A4 portrait through the
// browser's own print sheet). Learner copies have no answers; the teacher copy marks the answers in place and ends with the key.
// Nothing is saved and no learner data is read.
import type { BandingShown } from '../core/banding';
import type { Shown2 } from '../core/banding2';
import { letter, type Booklet, type BookletBlock, type BookletKind } from '../core/booklet';
import type { ShownPassage } from '../core/bacaan';
import type { Slide } from '../core/classroom';
import { content, gloss } from '../core/content';
import { course } from '../core/course';
import { getLang, t } from '../core/i18n';
import { IMB_PART_MS, type ImbQuestion } from '../core/imbuhan';
import type { KalaShown } from '../core/kala';
import type { Shown } from '../core/nombor';
import { hasCourseGuru, loadCourseGuru } from '../core/course-guru';
import { loadChapter } from '../core/guru';
import type { SambungShown } from '../core/sambung';
import type { SifatShown } from '../core/sifat';
import { exampleItem, SILAP_PACK_ICON, SILAP_PACK_MS, type SilapPackId, type SilapQuestion, type SilapStep } from '../core/silap';
import { h } from '../core/ui';
import { promptKey as bandingPrompt } from './banding';
import { shownPicture as bandingPicture } from './banding-charts';
import { courseGrammarForPaper } from './course-guru';
import { blankLines, grammarForPaper } from './guru';
import { shownPicture as kalaPicture } from './kala-charts';
import { imbOptionText, imbPrompt } from './lanjut-imbuhan';
import { trainer as drillTrainer } from './latihan';
import { promptFor, shownEl } from './nombor';
import { promptKey as sambungPrompt } from './sambung';
import { shownPicture as sambungPicture } from './sambung-charts';
import { promptKey as sifatPrompt } from './sifat';
import { sifatPicture } from './sifat-pictures';

type Meaning = { en: string; ja: string; my?: string };
const two = (m: Meaning | undefined): string => (m ? (getLang() === 'ja' ? m.ja || m.en : (getLang() === 'ms' && m.my) || m.en) : '');
const ms = (s: string, cls = 'bk-ms') => h('span', { lang: course, class: cls }, s);

/** One numbered answer of the key. */
interface KeyLine {
  n: number;
  text: string;
}

/** What a section collects while it is drawn: its numbering and its key. */
class Paper {
  n = 0;
  key: KeyLine[] = [];
  constructor(readonly answers: boolean) {}
  next(): number {
    return ++this.n;
  }
  note(n: number, text: string): void {
    this.key.push({ n, text });
  }
}

/** A numbered item. */
const item = (n: number, ...kids: Array<Node | string | null | false | Array<Node | null>>) =>
  h('li', { class: 'bk-item', value: String(n) }, h('span', { class: 'bk-num' }, `${n}.`), h('div', { class: 'bk-body' }, kids));

/** Lettered options, the right one marked on a teacher copy. */
function opts(p: Paper, list: Array<Node | string>, right: number | null, pics = false): HTMLElement {
  return h(
    'ol',
    { class: 'bk-opts' + (pics ? ' bk-opts-pics' : '') },
    list.map((o, i) => h('li', { class: 'bk-opt' + (p.answers && i === right ? ' bk-right' : '') }, h('span', { class: 'bk-letter' }, letter(i)), h('span', { class: 'bk-opt-body' }, o))),
  );
}

/** A writing line, or the answer in its place on a teacher copy. */
const writeOn = (p: Paper, answer: string, lines = 1): HTMLElement => (p.answers ? h('p', { class: 'bk-ans' }, '→ ', ms(answer, 'bk-ms')) : blankLines(lines));

/** Tiles to put in order. */
const tiles = (words: string[]) => h('p', { class: 'bk-tiles' }, words.map((w) => h('span', { class: 'bk-tile', lang: course }, w)));

const instr = (key: string) => h('p', { class: 'bk-instr' }, t(key));

// ---------------------------------------------------------------- slides

function wordTable(p: Paper, slides: Array<Extract<Slide, { kind: 'word' }>>): HTMLElement {
  const lang = getLang();
  return h(
    'div',
    null,
    instr('booklet.do.words'),
    h(
      'table',
      { class: 'bk-words' },
      h('tbody', null, slides.map((s) => {
        const c = content.cards.get(s.cardId);
        if (!c) return null;
        return h('tr', null, h('td', { class: 'bk-w-ms' }, c.image ? h('span', { class: 'bk-emoji', 'aria-hidden': 'true' }, c.image, ' ') : null, ms(c.term)), h('td', null, gloss(c, lang)), p.answers ? null : h('td', { class: 'bk-w-blank' }));
      })),
    ),
  );
}

function lajuItem(p: Paper, s: Extract<Slide, { kind: 'laju' }>): HTMLElement {
  const lang = getLang();
  const c = content.cards.get(s.cardId)!;
  const n = p.next();
  const right = s.options.indexOf(s.cardId);
  p.note(n, `${letter(right)} · ${gloss(c, lang)}`);
  return item(n, h('p', { class: 'bk-q' }, ms(c.term, 'bk-ms bk-big')), opts(p, s.options.map((id) => gloss(content.cards.get(id)!, lang)), right));
}

function frameItem(p: Paper, s: Extract<Slide, { kind: 'frame' }>): HTMLElement {
  const f = content.frames.get(s.frameId)!;
  const n = p.next();
  const meaning = getLang() === 'ja' && f.meaning_ja ? f.meaning_ja : f.meaning_en;
  p.note(n, f.example);
  return item(n, h('p', { class: 'bk-q' }, '“', meaning, '”'), tiles(s.bank), f.decoys?.length ? h('p', { class: 'bk-small' }, '⚡ ', t('stretch.decoy')) : null, writeOn(p, f.example));
}

/** "Puan Aini: …" inside a line (a phone call in chapter 4) is shown as the speaker, as on screen. */
function split(speaker: string, text: string): { who: string; text: string } {
  const m = /^\(.*\)$/.test(speaker) ? text.match(/^([A-Z][\w ]{1,30}):\s+(.*)$/) : null;
  return m ? { who: m[1], text: m[2] } : { who: speaker, text };
}

/** A dialogue on paper: its lines in order, each reply step a numbered choice. A reply step on its own (the exit check) shows the line
 *  before it for context. */
function dialogue(p: Paper, slides: Array<Extract<Slide, { kind: 'line' | 'reply' }>>): HTMLElement {
  const rows: HTMLElement[] = [];
  let last = -2;
  let lastScene = '';
  for (const s of slides) {
    const ref = content.lines.get(s.lineId);
    if (!ref) continue;
    const scene = s.lines.join('|');
    if (s.kind === 'reply' && (scene !== lastScene || s.index !== last + 1) && s.index > 0) {
      const prev = ref.lines[s.index - 1];
      const sp = split(prev.speaker, prev.ms);
      rows.push(h('li', { class: 'bk-line bk-context' }, h('b', null, sp.who, ': '), ms(sp.text)));
    }
    last = s.index;
    lastScene = scene;
    const sp = split(ref.line.speaker, ref.line.ms);
    if (s.kind === 'line') {
      rows.push(h('li', { class: 'bk-line' }, h('b', null, sp.who, ': '), ms(sp.text)));
      continue;
    }
    const n = p.next();
    const right = s.options.findIndex((o) => o.correct);
    p.note(n, `${letter(right)} · ${s.options[right]?.ms ?? ''}`);
    rows.push(
      h(
        'li',
        { class: 'bk-line bk-reply' },
        h('span', { class: 'bk-num' }, `${n}.`),
        h('b', null, sp.who, ': '),
        p.answers ? ms(sp.text, 'bk-ms bk-ans-inline') : h('span', { class: 'bk-gap' }),
        opts(p, s.options.map((o) => ms(o.ms)), right),
      ),
    );
  }
  return h('div', null, instr('booklet.do.dialogue'), h('ol', { class: 'bk-script' }, rows));
}

function cariGrid(p: Paper, slides: Array<Extract<Slide, { kind: 'cari' }>>): HTMLElement {
  return h(
    'div',
    null,
    instr('booklet.do.cari'),
    h('ol', { class: 'bk-pics' }, slides.map((s) => {
      const c = content.cards.get(s.cardId);
      if (!c) return null;
      const n = p.next();
      p.note(n, c.term);
      return h('li', { class: 'bk-pic' }, h('span', { class: 'bk-num' }, `${n}.`), h('span', { class: 'bk-pic-emoji', 'aria-hidden': 'true' }, c.image ?? '❓'), p.answers ? ms(c.term) : h('span', { class: 'bk-pic-line' }));
    })),
  );
}

type Shownish = { kind: string; text?: string };
/** A picture or a Malay text, as the trainers show them. */
function shown(x: Shownish, big: boolean, pic: (x: never, small: boolean) => Node): Node {
  return x.kind === 'ms' ? (big ? h('p', { class: 'bk-q' }, ms(x.text ?? '', 'bk-ms bk-big')) : ms(x.text ?? '')) : h('span', { class: 'bk-chart' + (big ? ' bk-chart-big' : '') }, pic(x as never, !big));
}

interface TrainerQ {
  dir: string;
  shown: Shownish;
  cue?: Shownish;
  options: Shownish[];
  answer: number;
  reading: { text: string };
  meaning?: Meaning;
  questionMeaning?: Meaning;
  blocks?: string[];
  tilesAnswer?: string[];
}

function trainerItem(p: Paper, q: TrainerQ, prompt: string, pic: (x: never, small: boolean) => Node): HTMLElement {
  const n = p.next();
  const build = q.dir === 'build';
  const answer = build ? (q.tilesAnswer?.join(' ') ?? q.reading.text) : q.reading.text;
  p.note(n, build ? answer : `${letter(q.answer)} · ${q.options[q.answer]?.kind === 'ms' ? q.options[q.answer].text : answer}`);
  const pics = !build && q.options.length > 0 && q.options[0].kind !== 'ms';
  return item(
    n,
    h('p', { class: 'bk-instr-q' }, prompt),
    shown(q.shown, true, pic),
    q.dir === 'reply' && q.questionMeaning && p.answers ? h('p', { class: 'bk-small' }, '= ', two(q.questionMeaning)) : null,
    q.cue ? h('span', { class: 'bk-chart' }, pic(q.cue as never, false)) : null,
    build ? [tiles(q.blocks ?? []), writeOn(p, answer)] : opts(p, q.options.map((o) => shown(o, false, pic)), q.answer, pics),
    p.answers && q.meaning ? h('p', { class: 'bk-small' }, '= ', two(q.meaning)) : null,
  );
}

function slideItems(p: Paper, slides: Slide[]): HTMLElement[] {
  const out: HTMLElement[] = [];
  const list: HTMLElement[] = [];
  // The kind of the numbered items in hand: a Laju! run, Susun Ayat tiles or trainer questions each get their instruction line.
  let group = '';
  const flush = () => {
    if (list.length) out.push(...(group === 'laju' || group === 'frame' ? [instr(`booklet.do.${group}`)] : []), h('ol', { class: 'bk-items' }, list.splice(0)));
    group = '';
  };
  const start = (g: string) => {
    if (g !== group) flush();
    group = g;
  };
  for (let i = 0; i < slides.length; ) {
    const s = slides[i];
    // Runs of one kind are drawn together: a word table, a dialogue, a picture grid.
    const run = <K extends Slide['kind']>(kinds: K[]) => {
      const xs: Array<Extract<Slide, { kind: K }>> = [];
      while (i < slides.length && (kinds as string[]).includes(slides[i].kind)) xs.push(slides[i++] as Extract<Slide, { kind: K }>);
      return xs;
    };
    if (s.kind === 'word') {
      flush();
      out.push(wordTable(p, run(['word'])));
      continue;
    }
    if (s.kind === 'line' || s.kind === 'reply') {
      flush();
      out.push(dialogue(p, run(['line', 'reply'])));
      continue;
    }
    if (s.kind === 'cari') {
      flush();
      out.push(cariGrid(p, run(['cari'])));
      continue;
    }
    i++;
    start(s.kind === 'laju' || s.kind === 'frame' ? s.kind : 'trainer');
    switch (s.kind) {
      case 'laju':
        list.push(lajuItem(p, s));
        break;
      case 'frame':
        list.push(frameItem(p, s));
        break;
      case 'nm':
        list.push(trainerItem(p, s.q as unknown as TrainerQ, promptFor(s.q), (x, small) => shownEl(x as Shown, !small)));
        break;
      case 'kq':
        list.push(trainerItem(p, s.q as unknown as TrainerQ, t('kala.q.' + s.q.dir), (x, small) => kalaPicture(x as KalaShown, small)));
        break;
      case 'bq':
        list.push(trainerItem(p, s.q as unknown as TrainerQ, t(bandingPrompt(s.q)), (x, small) => bandingPicture(x as BandingShown | Shown2, small)));
        break;
      case 'sq':
        list.push(trainerItem(p, s.q as unknown as TrainerQ, t(sambungPrompt(s.q)), (x, small) => sambungPicture(x as SambungShown, small)));
        break;
      case 'fq':
        list.push(trainerItem(p, s.q as unknown as TrainerQ, t(sifatPrompt(s.q)), (x, small) => sifatPicture(x as SifatShown, { small, words: p.answers, names: p.answers })));
        break;
      default:
        break;
    }
  }
  flush();
  return out;
}

// ---------------------------------------------------------------- the other blocks

function passage(p: Paper, sp: ShownPassage): HTMLElement[] {
  const lang = getLang() === 'ja' ? 'ja' : 'en';
  const qs = sp.questions.map((q) => {
    const n = p.next();
    if (q.kind === 'truefalse') {
      p.note(n, q.answer === 0 ? t('bacaan.true') : t('bacaan.false'));
      return item(n, h('p', { class: 'bk-q' }, q.q.ms ? ms(q.q.ms) : q.q[lang]), opts(p, [t('bacaan.true'), t('bacaan.false')], q.answer));
    }
    p.note(n, `${letter(q.answer)} · ${q.options[q.answer]?.ms || q.options[q.answer]?.[lang]}`);
    return item(n, h('p', { class: 'bk-q' }, q.q.ms ? ms(q.q.ms) : q.q[lang]), q.q.ms && p.answers ? h('p', { class: 'bk-small' }, '= ', q.q[lang]) : null, opts(p, q.options.map((o) => (o.ms ? ms(o.ms) : o[lang])), q.answer));
  });
  return [
    instr('booklet.do.bacaan'),
    h(
      'div',
      { class: 'bk-passage' },
      h('h3', null, ms(sp.title.ms)),
      h('p', { class: 'bk-small' }, sp.setting[lang]),
      sp.lines.map((l) => h('p', null, l.who ? h('b', null, l.who, ': ') : null, ms(l.ms), p.answers ? h('span', { class: 'bk-small' }, ' = ', l[lang]) : null)),
    ),
    h('h4', null, t('bacaan.questions')),
    h('ol', { class: 'bk-items' }, qs),
  ];
}

function silapItems(p: Paper, title: string, qs: SilapQuestion[]): HTMLElement[] {
  const items = qs.map((q) => {
    const it = q.item;
    const n = p.next();
    const head = [
      h('p', { class: 'bk-instr-q' }, t(q.dir === 'hear' ? 'latihan.q.hear' : 'silap.q.' + q.dir)),
      it.ctx ? h('p', { class: 'bk-small' }, '📍 ', two(it.ctx)) : null,
      it.ask ? h('p', null, '💬 ', ms(it.ask)) : null,
    ];
    if (q.dir === 'build') {
      p.note(n, it.ms);
      return item(n, head, h('p', { class: 'bk-q' }, '“', two(it), '”'), tiles(q.tiles ?? []), writeOn(p, it.ms));
    }
    // hear: the teacher reads the sentence out from the teacher copy; the student copy has the choices only.
    const heard = q.dir === 'hear';
    const label = (o: SilapQuestion['options'][number]): Node | string =>
      q.dir === 'read' || heard ? two(o.meaning) : q.dir === 'gap' ? (o.w ? ms(it.gap.pre ? o.w : o.w[0].toUpperCase() + o.w.slice(1)) : t('silap.none')) : ms(o.ms ?? '');
    const right = q.options[q.answer];
    p.note(n, `${letter(q.answer)} · ${heard ? `🎧 ${it.ms} · ` : ''}${q.dir === 'read' || heard ? two(right?.meaning) : q.dir === 'gap' ? right?.w || t('silap.none') : right?.ms ?? ''}`);
    const stem = heard
      ? h('p', { class: 'bk-q' }, '🎧 ', p.answers ? ms(it.ms, 'bk-ms bk-big') : t('booklet.hear'))
      : q.dir === 'read'
        ? h('p', { class: 'bk-q' }, ms(it.ms, 'bk-ms bk-big'))
        : q.dir === 'gap'
          ? h('p', { class: 'bk-q' }, '“', two(it), '”', h('br'), ms(it.gap.pre), h('span', { class: 'bk-gap' }), ms(it.gap.post))
          : h('p', { class: 'bk-q' }, '“', two(it), '”');
    return item(n, head, stem, opts(p, q.options.map(label), q.answer));
  });
  return [h('h3', { class: 'bk-block-title' }, title), h('ol', { class: 'bk-items' }, items)];
}

function imbuhanItems(p: Paper, part: string, qs: ImbQuestion[]): HTMLElement[] {
  const items = qs.map((q) => {
    const n = p.next();
    const instruction = q.dir === 'form' ? t('imb.q.form', { p: IMB_PART_MS[q.part] }) : q.dir === 'pick' && q.part === 'akar' ? t('imb.q.family') : t('imb.q.' + q.dir);
    const stem = imbPrompt(q);
    stem.querySelectorAll('button').forEach((b) => b.remove());
    const isMs = q.dir !== 'meaning' && q.dir !== 'sort';
    p.note(n, `${letter(q.answer)} · ${imbOptionText(q, q.options[q.answer])}`);
    return item(n, h('p', { class: 'bk-instr-q' }, instruction), stem, opts(p, q.options.map((o) => (isMs ? ms(imbOptionText(q, o)) : imbOptionText(q, o))), q.answer));
  });
  return [h('h3', { class: 'bk-block-title' }, `🔧 Imbuhan · ${part}`), h('ol', { class: 'bk-items' }, items)];
}

/** A course drill's card: the pattern, an example, the notes and the usual slips. */
function cardEls(step: SilapStep): HTMLElement[] {
  const tr = drillTrainer();
  const ex = exampleItem(step);
  return [
    instr('booklet.do.card'),
    h('h3', { class: 'bk-block-title' }, `${tr.icon(step.pack)} ${step.ms}`),
    h('p', { class: 'bk-q' }, ms(step.pattern)),
    h('p', null, '✓ ', ms(ex.ms), ' ', h('span', { class: 'bk-small' }, '= ', two(ex))),
    h('ul', null, Array.from({ length: step.notes }, (_, i) => h('li', null, tr.note(step, i + 1)))),
    h('ul', { class: 'bk-slips' }, ex.slips.map((s) => h('li', null, '✗ ', h('s', { lang: course }, s.w), ' → ', tr.slip(step, s.note, s.w)))),
  ];
}

/** One block on paper. The Guru grammar notes arrive later (the chapter file loads), into the placeholder returned here. */
function blockEls(p: Paper, b: BookletBlock): HTMLElement[] {
  switch (b.kind) {
    case 'slides':
      return slideItems(p, b.slides);
    case 'bacaan':
      return passage(p, b.passage);
    case 'silap':
      if (b.step.lang) return silapItems(p, `${drillTrainer().icon(b.step.pack)} ${b.step.id.toUpperCase()} · ${b.step.ms}`, b.questions);
      return silapItems(p, `${SILAP_PACK_ICON[b.step.pack as SilapPackId]} ${SILAP_PACK_MS[b.step.pack as SilapPackId]} · ${b.step.id.toUpperCase()} · ${b.step.ms}`, b.questions);
    case 'card':
      return cardEls(b.step);
    case 'imbuhan':
      return imbuhanItems(p, IMB_PART_MS[b.part] ?? b.part, b.questions);
    case 'guru': {
      const slot = h('div', { class: 'bk-guru', 'data-chapter': String(b.chapter) }, h('p', { class: 'bk-small' }, t('common.loading')));
      const notes = course === 'ms' && !hasCourseGuru(b.chapter) ? loadChapter(b.chapter).then((g) => (g ? grammarForPaper(g, p.answers) : [])) : loadCourseGuru(b.chapter).then((g) => (g ? courseGrammarForPaper(g, p.answers) : []));
      void notes
        .then((els) => {
          slot.replaceChildren(...(els.length ? els : [h('p', { class: 'bk-small' }, t('booklet.no_grammar'))]));
        })
        .catch(() => slot.replaceChildren(h('p', { class: 'bk-small' }, t('booklet.no_grammar'))));
      return [instr('booklet.do.grammar'), slot];
    }
  }
}

// ---------------------------------------------------------------- the booklet

/** The booklet's pages: one section per lesson part, then (teacher copy) the key on a page of its own. */
export function bookletPaper(b: Booklet, kind: Exclude<BookletKind, 'plan'>): HTMLElement[] {
  const answers = kind === 'teacher';
  const keys: Array<{ title: string; lines: KeyLine[] }> = [];
  const sections = b.sections.map((s, i) => {
    const p = new Paper(answers);
    const title = `${i + 1} · ${t(`lesson.stage.${s.id}`)} · ${t('lesson.min', { n: s.minutes })}`;
    const body = s.blocks.flatMap((x) => blockEls(p, x));
    if (p.key.length) keys.push({ title, lines: p.key });
    return h('section', { class: 'bk-section', 'data-stage': s.id }, h('h2', { class: 'gp-sec-title bk-sec-title' }, title), body);
  });
  const key = answers
    ? h(
        'section',
        { class: 'bk-key gp-newpage', 'data-testid': 'booklet-key' },
        h('h2', { class: 'gp-sec-title' }, '🔑 ', t('booklet.key', { v: b.version })),
        keys.map((k) => h('div', { class: 'bk-key-part' }, h('h3', null, k.title), h('ol', { class: 'bk-key-list' }, k.lines.map((l) => h('li', { value: String(l.n) }, l.text))))),
      )
    : null;
  return [...sections, ...(key ? [key] : [])];
}
