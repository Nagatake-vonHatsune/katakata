// Guru for a course other than Malay (src/core/course-guru.ts): #/<course>/guru lists the chapters, #/<course>/guru/N is the chapter's
// teacher page (N/grammar opens at the grammar), #/<course>/guru/N/print/student and /teacher print it on A4 in the Guru look.
// Teacher mode only. The answers stay hidden until «Show answers» (or R). Nothing is saved.
import { content, support } from '../core/content';
import { course } from '../core/course';
import { CG_PRINTS, gapKey, gapParts, hasCourseGuru, loadCourseGuru, plainLine, testFull, type CGNote, type CGPrint, type CourseGuru } from '../core/course-guru';
import { getLang, t } from '../core/i18n';
import type { LText } from '../core/latihan';
import { teacher } from '../core/teacher';
import { speak, stopSpeech } from '../core/tts';
import { button, h, mount } from '../core/ui';
import { topBar } from './widgets';

interface Nav {
  go(route: string): void;
}

let answers = false;
let redraw: (() => void) | null = null;
let installed = false;

const target = (s: string, cls = 'gm') => h('span', { lang: course, class: cls }, s);
/** A note: «…» round the language being learnt, ‹…› round a slip or a word named. */
function prose(x: LText, tag: 'p' | 'span' | 'li' = 'p', cls = ''): HTMLElement {
  const parts = x[getLang()].split(/(«[^«»]+»|‹[^‹›]+›)/).filter(Boolean);
  return h(tag, cls ? { class: cls } : null, parts.map((p) => (p[0] === '«' ? target(p.slice(1, -1)) : p[0] === '‹' ? h('i', { lang: course, class: 'gm-mention' }, `“${p.slice(1, -1)}”`) : p)));
}
const listen = (text: string) =>
  typeof speechSynthesis === 'undefined' ? null : h('button', { class: 'btn btn-audio btn-small cg-listen', type: 'button', 'aria-label': `${t('sess.listen')}: ${text}`, onclick: () => void speak(text) }, '🔊');
const card = (id: string, title: string, ...body: Array<Node | null | Array<Node | null>>) =>
  h('article', { class: 'guru-item card-box', id: `cg-${id}`, 'data-id': id }, h('header', { class: 'guru-item-head' }, h('h3', null, title)), body);

/** How a page is drawn: on screen (answers behind the key), the learner's paper or the teacher's paper. */
interface Look {
  paper: boolean;
  answers: boolean;
}
const line = () => h('span', { class: 'gp-line' });

function noteCard(g: CourseGuru, n: CGNote, look: Look): HTMLElement {
  const frames = n.patterns.map((p) => content.frames.get(`${course}-c${String(g.chapter).padStart(2, '0')}-${p}`)).filter((f) => !!f);
  return card(
    `note-${n.id}`,
    `${n.id.toUpperCase()} · ${n.title}`,
    frames.map((f) => h('p', { class: 'guru-frame' }, target(f!.frame, 'gm guru-frame-ms'))),
    h('table', { class: 'guru-qa' }, h('tbody', null, n.qa.map((x) => h('tr', null, h('th', null, 'A'), h('td', null, target(x.a), look.paper ? null : listen(x.a)), h('th', null, 'B'), h('td', null, target(x.b), look.paper ? null : listen(x.b)))))),
    prose(n.note),
    look.paper && !look.answers ? null : h('p', { class: 'guru-contrast' }, '🧑‍🏫 ', t('cguru.watch'), ' ', prose(n.watch, 'span')),
    n.drill && !look.paper ? h('p', null, h('a', { class: 'guru-drill', href: `#/${course}/latihan/c${String(g.chapter).padStart(2, '0')}/${n.drill}` }, '🎯 ', t('guru.drill'))) : null,
  );
}

/** The grammar notes on their own (the lesson booklet's grammar part prints them, src/views/booklet.ts). */
export function courseGrammarForPaper(g: CourseGuru, withAnswers: boolean): HTMLElement[] {
  return g.grammar.map((n) => noteCard(g, n, { paper: true, answers: withAnswers }));
}

function sections(g: CourseGuru, look: Look): HTMLElement[] {
  const key = gapKey(g);
  const teacherOnly = !look.paper || look.answers;
  return [
    card('aims', t('cguru.aims'), h('ul', null, g.aims.map((a) => prose(a, 'li')))),
    ...g.grammar.map((n) => noteCard(g, n, look)),
    teacherOnly
      ? card('sounds', t('guru.sec.skills'), g.sounds.map((s) => h('div', { class: 'cg-sound' }, h('p', null, h('b', { lang: course }, s.focus), ' · ', s.lines.map((x) => [target(x), look.paper ? null : listen(x), ' '])), prose(s.note))))
      : null,
    card(
      'conversation',
      t('guru.sec.conversation'),
      prose(g.conversation.setting, 'p', 'guru-setting'),
      h(
        'ol',
        { class: 'guru-lines' },
        g.conversation.lines.map((l) =>
          h(
            'li',
            null,
            h('b', { class: 'guru-sp' }, l.who, ': '),
            gapParts(l.text).map((x) => (x.gap && !look.answers ? h('span', { class: 'bk-gap cg-gap' }) : target(x.text, x.gap ? 'gm cg-filled' : 'gm'))),
            look.paper ? null : listen(plainLine(l.text)),
          ),
        ),
      ),
      // The learner fills the gaps from this box; the order is by letter, so it gives nothing away.
      look.answers ? null : h('p', { class: 'cg-bank' }, t('cguru.bank'), ' ', target([...new Set(key)].sort((a, b) => a.localeCompare(b)).join(' · '))),
      h('p', { class: 'guru-then' }, '🔁 ', prose(g.conversation.change, 'span')),
    ),
    card('roleplay', t('cguru.roleplay'), h('p', null, h('b', null, 'A '), prose(g.roleplay.a, 'span')), h('p', null, h('b', null, 'B '), prose(g.roleplay.b, 'span')), h('p', { class: 'guru-then' }, prose(g.roleplay.after, 'span'))),
    card(
      'writing',
      t('guru.write'),
      prose(g.writing.task),
      look.answers ? h('p', { class: 'cg-model' }, h('b', null, t('guru.model'), ': '), target(g.writing.model)) : look.paper ? h('div', { class: 'gp-lines', 'aria-hidden': 'true' }, Array.from({ length: 5 }, line)) : null,
    ),
    teacherOnly ? card('culture', t('guru.sec.culture'), prose(g.culture)) : null,
    card(
      'test',
      t('guru.sec.test'),
      h(
        'ol',
        { class: 'cg-test' },
        g.test.map((x) => {
          const [pre, post] = x.prompt.split('___');
          return h('li', { 'data-full': testFull(x) }, target(pre), look.answers ? h('b', { lang: course, class: 'cg-filled' }, x.answer) : h('span', { class: 'bk-gap cg-gap' }), target(post), x.cue ? h('span', { class: 'muted small' }, ' (', x.cue[getLang()], ')') : null);
        }),
      ),
    ),
  ].filter((x) => !!x);
}

const chapterTitle = (n: number) => content.chapters.find((c) => c.chapter === n);
const draftLine = (g: CourseGuru) => (getLang() !== 'en' && (getLang() === 'ja' ? g.ja_review : g.ms_review) === 'pending' ? h('p', { class: 'muted small' }, t('cguru.draft')) : null);

function listScreen(root: HTMLElement, nav: Nav): void {
  mount(
    root,
    h(
      'div',
      { class: 'screen guru cguru' },
      topBar('📘 ' + t('guru.title'), () => nav.go('')),
      h('p', { class: 'lead' }, t('cguru.lead')),
      h(
        'div',
        { class: 'list' },
        content.chapters.filter((c) => hasCourseGuru(c.chapter)).map((c) =>
          h(
            'button',
            { class: 'list-item cguru-item', type: 'button', 'data-chapter': String(c.chapter), onclick: () => nav.go(`guru/${c.chapter}`) },
            h('span', { class: 'li-title' }, h('b', { class: 'ln-num' }, String(c.chapter)), ' ', h('span', { lang: course }, c.title.ms)),
            h('span', { class: 'li-sub muted small' }, support(c.title, getLang())),
          ),
        ),
      ),
    ),
  );
}

function pageScreen(root: HTMLElement, nav: Nav, g: CourseGuru, section?: string): void {
  const n = g.chapter;
  mount(
    root,
    h(
      'div',
      { class: 'screen guru cguru', 'data-chapter': String(n) },
      topBar(`📘 ${t('common.chapter', { n })} · ${chapterTitle(n)?.title.ms ?? ''}`, () => nav.go('guru'), h('button', { class: 'icon-btn cguru-print', type: 'button', 'aria-label': t('guru.print'), title: t('guru.print'), onclick: () => nav.go(`guru/${n}/print/student`) }, '🖨')),
      draftLine(g),
      h(
        'div',
        { class: 'row cguru-row' },
        button(t(answers ? 'guru.answers_hide' : 'guru.answers_show'), toggle, 'btn btn-primary cguru-answers'),
        button('📋 ' + t('cguru.lesson'), () => nav.go(`pelajaran/${n}`), 'btn cguru-lesson'),
      ),
      h('h2', { class: 'visually-hidden' }, t('guru.title')),
      sections(g, { paper: false, answers }),
    ),
  );
  const at = section === 'grammar' ? 'note-a' : section;
  const el = at ? document.getElementById(`cg-${at}`) : null;
  if (el) el.scrollIntoView({ block: 'start' });
  else window.scrollTo(0, 0);
}

function printScreen(root: HTMLElement, nav: Nav, g: CourseGuru, kind: CGPrint): void {
  const n = g.chapter;
  const learner = kind === 'student';
  const where = `${t('common.chapter', { n })} · ${chapterTitle(n)?.title.ms ?? ''}`;
  mount(
    root,
    h(
      'div',
      { class: 'screen guru guru-print-screen cguru-print-screen' },
      h(
        'div',
        { class: 'guru-print-bar' },
        topBar(`🖨 ${t('guru.title')} · ${t('common.chapter', { n })}`, () => nav.go(`guru/${n}`)),
        h(
          'section',
          { class: 'guru-print-controls card-box' },
          h(
            'div',
            { class: 'seg guru-seg gp-kinds', role: 'radiogroup', 'aria-label': t('guru.print_what') },
            CG_PRINTS.map((k) => h('button', { class: 'seg-btn' + (k === kind ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(k === kind), 'data-kind': k, onclick: () => nav.go(`guru/${n}/print/${k}`) }, t(`cguru.print.${k}`))),
          ),
          h('p', { class: 'muted small gp-hint' }, t(`cguru.hint.${kind}`)),
          h('div', { class: 'row gp-go' }, button(t('guru.print_go'), () => window.print(), 'btn btn-primary gp-print'), h('span', { class: 'muted small' }, t('guru.print_help'))),
        ),
      ),
      h(
        'article',
        { class: 'guru-print-doc cguru-print-doc', 'data-chapter': String(n), 'data-kind': kind },
        h(
          'header',
          { class: 'gp-head' },
          h('p', { class: 'gp-brand' }, 'Kata-Kata · ', t(`cguru.print.${kind}`)),
          h('h1', { class: 'gp-title' }, where),
          learner ? h('div', { class: 'gp-name' }, ['guru.print_name', 'guru.print_class', 'guru.print_date'].map((k) => h('span', { class: 'gp-field' }, t(k), h('span', { class: 'gp-fill' })))) : null,
        ),
        h('h2', { class: 'visually-hidden' }, t(`cguru.print.${kind}`)),
        sections(g, { paper: true, answers: !learner }),
        h('footer', { class: 'gp-foot muted small' }, where, ' · ', t(`cguru.print.${kind}`)),
      ),
    ),
  );
  window.scrollTo(0, 0);
}

function toggle(): void {
  answers = !answers;
  const y = window.scrollY;
  redraw?.();
  window.scrollTo(0, y);
}

function onKey(e: KeyboardEvent): void {
  if (e.key.toLowerCase() !== 'r' || e.ctrlKey || e.metaKey || e.altKey || !document.querySelector('.cguru[data-chapter]')) return;
  e.preventDefault();
  toggle();
}

export function renderCourseGuru(root: HTMLElement, nav: Nav, arg?: string, section?: string, kind?: string): void {
  if (!teacher.on) return nav.go('');
  stopSpeech();
  if (!installed) {
    document.addEventListener('keydown', onKey);
    installed = true;
  }
  const n = Number(arg);
  if (!arg || !hasCourseGuru(n)) return listScreen(root, nav);
  const hash = location.hash;
  mount(root, h('div', { class: 'screen guru' }, h('p', { class: 'muted' }, t('guru.loading'))));
  answers = false;
  void loadCourseGuru(n).then((g) => {
    if (location.hash !== hash) return;
    if (!g) return nav.go('guru');
    if (section === 'print') return printScreen(root, nav, g, kind === 'teacher' ? 'teacher' : 'student');
    let first = true;
    redraw = () => {
      pageScreen(root, nav, g, first ? section : undefined);
      first = false;
    };
    redraw();
  });
}
