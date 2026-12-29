/**
 * Bacaan: the chapter's reading passage (Sam, 12 Dec 2026). A few sentences built from that chapter's words and frames,
 * with details that change on every visit, read three ways: 📖 read it (meanings on tap), 🎧 listen with the text hidden,
 * 🗣️ read it aloud and compare with the voice. Questions below check the meanings. Practice only: nothing is saved and the
 * review schedule doesn't change. The passages live in content/bacaan/cNN.json (src/core/bacaan.ts has the format).
 */
import { getLang, t } from '../core/i18n';
import { course, coursePrefix } from '../core/course';
import { support } from '../core/content';
import { squash } from '../core/ja';
import { build, passageFor, seeded, visitQuestions, type BPassage, type ShownLine, type ShownPassage } from '../core/bacaan';
import { freshPick } from '../core/fresh';
import { speak, stopSpeech } from '../core/tts';
import { classAnswer, classOn } from '../core/classlog';
import { button, h, mount } from '../core/ui';
import { homeButton, nextCard } from './next';
import { topBar } from './widgets';
import { VISUAL_SIZE, bacaanVisual, visualAlt, visualSrc, visualSrcSet } from '../core/visuals';
import { actionLine } from './action';

type Mode = 'read' | 'listen';

interface View {
  /** The passage, where the back arrow goes, and the memory key that keeps repeat visits fresh. */
  p: BPassage;
  back: string;
  key: string;
  /** The Kelas chapter whose reading picture to show (none for a Tahap 3 passage or a chapter's second text). */
  chapter?: number;
  /** The chapter's texts, when it has more than one: a button for each. */
  texts?: Array<{ route: string; on: boolean }>;
  /** What to go on with, once every question is answered. */
  after?: () => HTMLElement | null;
  /** The passage's questions this visit asks, in order. */
  asked: number[];
  seed: number;
  mode: Mode;
  meanings: boolean;
  textShown: boolean;
  picked: Array<number | null>;
}

const newSeed = (): number => Math.floor(Math.random() * 2 ** 31);
/** The questions a new visit asks: a set from the passage's bank that leaves out the last visits' where it can, in a new order. */
const newAsked = (p: BPassage, key: string): number[] => visitQuestions(p, (kind, n, count) => freshPick(kind === 'deep' ? `${key}:deep` : key, n, count));

/** The meaning of a line in the interface language (Malay interface: the Malay itself, so no meaning row;
 *  an English passage has no English meaning, and a Malay one for the Malay interface). */
export function meaning(l: ShownLine): string {
  const ui = getLang();
  return ui === 'ja' ? l.ja : ui === 'en' ? l.en : l.my ?? '';
}

/** A line as one string for the voice, with the speaker's name first. */
const spoken = (l: ShownLine): string => (l.who ? `${l.who}: ${l.ms}` : l.ms);

/** #/bacaan/<chapter> (the chapter's first text) and #/bacaan/<chapter>/2 (its second). */
export function renderBacaan(root: HTMLElement, go: (r: string) => void, arg?: string, sub?: string): void {
  stopSpeech();
  const chapter = Number(arg);
  const second = passageFor(chapter, course, 2);
  const part = sub === '2' && second ? 2 : 1;
  const p = part === 2 ? second : passageFor(chapter);
  if (!p) return go('sedia');
  const texts = second ? [1, 2].map((n) => ({ route: n === 1 ? `bacaan/${chapter}` : `bacaan/${chapter}/2`, on: n === part })) : undefined;
  renderPassage(root, go, p, `sedia/${chapter}`, `${coursePrefix()}bacaan:${chapter}${part === 2 ? ':2' : ''}`, part === 1 ? chapter : undefined, texts, () =>
    nextCard(go, { kind: 'read', id: `read:${chapter}${part === 2 ? ':2' : ''}`, chapter }),
  );
}

/** A passage screen for any passage in the Bacaan format (Tahap 3 uses it too): `back` is the route of the back arrow, `key`
 *  the memory key that keeps a repeat visit's questions fresh, `chapter` the Kelas chapter whose reading picture shows. */
export function renderPassage(root: HTMLElement, go: (r: string) => void, p: BPassage, back: string, key: string, chapter?: number, texts?: View['texts'], after?: View['after']): void {
  stopSpeech();
  const v: View = { p, back, key, chapter, texts, after, seed: newSeed(), asked: newAsked(p, key), mode: 'read', meanings: false, textShown: false, picked: [] };
  draw(root, go, v);
}

function draw(root: HTMLElement, go: (r: string) => void, v: View): void {
  const p = v.p;
  const shown = build(p, seeded(v.seed), v.asked);
  if (v.picked.length !== shown.questions.length) v.picked = shown.questions.map(() => null);
  const ui = getLang();
  const redraw = (): void => draw(root, go, v);
  const all = shown.lines.map(spoken).join(' ');
  const tab = (m: Mode, label: string): HTMLElement =>
    h(
      'button',
      { class: 'btn btn-small bacaan-tab' + (v.mode === m ? ' btn-primary' : ' btn-ghost'), type: 'button', 'aria-pressed': String(v.mode === m), 'data-mode': m, onclick: () => ((v.mode = m), (v.textShown = false), stopSpeech(), redraw()) },
      label,
    );
  const textVisible = v.mode === 'read' || v.textShown;
  // An answer redraws the questions alone, so the page stays where the learner is reading.
  const quiz = h('div', null);
  const onward = h('div', { class: 'stack bacaan-onward' });
  const finish = (): void => {
    if (onward.childElementCount || v.picked.some((x) => x === null)) return;
    const next = v.after?.();
    if (next) onward.replaceChildren(next, homeButton((r) => (stopSpeech(), go(r))));
  };
  const drawQuiz = (): void => quiz.replaceChildren(questionsSection(shown, v, (i) => (drawQuiz(), finish(), quiz.querySelectorAll<HTMLElement>('.bacaan-q')[i]?.querySelector<HTMLElement>('.bacaan-feedback')?.focus({ preventScroll: true }))));
  drawQuiz();
  finish();
  mount(
    root,
    h(
      'div',
      { class: 'screen bacaan', 'data-chapter': String(p.chapter), 'data-part': String(p.part ?? 1), 'data-mode': v.mode },
      topBar('📖 ' + t('bacaan.title'), () => (stopSpeech(), go(v.back))),
      v.texts
        ? h(
            'div',
            { class: 'row bacaan-texts', role: 'group', 'aria-label': t('bacaan.texts') },
            v.texts.map((x, i) =>
              h('button', { class: 'btn btn-small bacaan-text' + (x.on ? ' btn-primary' : ' btn-ghost'), type: 'button', 'aria-pressed': String(x.on), 'data-text': String(i + 1), onclick: () => (stopSpeech(), go(x.route)) }, t('bacaan.text_n', { n: i + 1 })),
            ),
          )
        : null,
      h('h2', { lang: course }, shown.title.ms),
      meaning(shown.title) ? h('p', { class: 'muted' }, meaning(shown.title)) : null,
      h('p', { class: 'muted small' }, support(shown.setting, ui)),
      v.chapter === undefined || p.lang ? null : readingPicture(v.chapter, ui),
      actionLine('read'),
      h('div', { class: 'row bacaan-tabs', role: 'group', 'aria-label': t('bacaan.title') }, tab('read', '📖 ' + t('bacaan.read')), tab('listen', '🎧 ' + t('bacaan.listen'))),
      h('p', { class: 'small bacaan-tip' }, v.mode === 'read' ? t('bacaan.tip_read') : t('bacaan.tip_listen')),
      h(
        'section',
        { class: 'card-box bacaan-passage' },
        h(
          'div',
          { class: 'row' },
          button('🔊 ' + t('bacaan.play_all'), () => void speak(all), 'btn btn-small bacaan-play'),
          button('🐢 ' + t('bacaan.play_slow'), () => void speak(all, { slow: true }), 'btn btn-small btn-ghost bacaan-slow'),
          v.mode === 'listen'
            ? button((v.textShown ? '🙈 ' : '👁 ') + t(v.textShown ? 'bacaan.hide_text' : 'bacaan.show_text'), () => ((v.textShown = !v.textShown), redraw()), 'btn btn-small btn-ghost bacaan-reveal')
            : !meaning(shown.lines[0])
              ? null
              : button(t(v.meanings ? 'bacaan.hide_meanings' : 'bacaan.show_meanings'), () => ((v.meanings = !v.meanings), redraw()), 'btn btn-small btn-ghost bacaan-meanings'),
        ),
        textVisible ? passageText(shown, v.meanings || v.mode === 'listen') : h('p', { class: 'muted bacaan-hidden' }, t('bacaan.hidden')),
      ),
      quiz,
      onward,
      h('div', { class: 'stack' }, button('🔀 ' + t('bacaan.again'), () => ((v.seed = newSeed()), (v.asked = newAsked(p, v.key)), (v.picked = []), (v.textShown = false), stopSpeech(), redraw()), 'btn btn-wide bacaan-again')),
      h('p', { class: 'muted small' }, t('bacaan.practice_only'), ui === 'ja' && p.ja_review === 'pending' ? ' ' + t('guru.ja_draft') : ''),
    ),
  );
}

/** The chapter's picture (src/core/visuals.ts): lazy, sized up front, and gone if the file can't load. */
function readingPicture(chapter: number, ui: string): HTMLElement | null {
  const v = bacaanVisual(chapter);
  if (!v) return null;
  const fig = h('figure', { class: 'bacaan-picture' });
  const img = h('img', {
    src: visualSrc(v, 1280),
    srcset: visualSrcSet(v),
    sizes: '(max-width: 720px) 100vw, 680px',
    width: String(VISUAL_SIZE.width),
    height: String(VISUAL_SIZE.height),
    loading: 'lazy',
    decoding: 'async',
    alt: visualAlt(v, ui),
    lang: ui,
    onerror: () => fig.remove(),
  });
  fig.appendChild(img);
  return fig;
}

/** The passage, one line each with its own 🔊; the meaning sits under each line when shown. */
function passageText(shown: ShownPassage, withMeaning: boolean): HTMLElement {
  return h(
    'ol',
    { class: 'bacaan-lines' },
    shown.lines.map((l) => {
      const m = withMeaning ? meaning(l) : '';
      return h(
        'li',
        { class: 'bacaan-line' },
        h('button', { class: 'icon-btn bacaan-line-play', type: 'button', 'aria-label': t('bacaan.play_line'), onclick: () => void speak(l.ms) }, '🔊'),
        h('span', null, l.who ? h('b', { lang: course }, l.who + ': ') : null, h('span', { lang: course, class: 'bacaan-ms' }, l.ms), m ? h('br') : null, m ? h('span', { class: 'muted small bacaan-meaning' }, m) : null),
      );
    }),
  );
}

/** A question or option label: the Malay, with its meaning in the interface language (Malay interface: Malay only; the same
 *  sentence twice, as in the Japanese course on a Japanese screen, is shown once). */
function label(l: ShownLine): HTMLElement {
  const m = meaning(l);
  if (!l.ms) return h('span', null, m || l.en);
  return h('span', null, h('span', { lang: course }, l.ms), m && squash(m) !== squash(l.ms) ? h('span', { class: 'muted small' }, ' · ' + m) : null);
}

/** An answer to a question on a text, for the class record (it counts nowhere else). */
function noteTextAnswer(q: ShownPassage['questions'][number], opts: ShownLine[], j: number): void {
  if (!classOn()) return;
  classAnswer({ id: `text:${q.q.ms}`, ok: j === q.answer, text: q.lead ? `${t(q.lead)} ${q.q.ms}` : q.q.ms, ...(q.q.en ? { meaning: { en: q.q.en, ...(q.q.ja ? { ja: q.q.ja } : {}) } } : {}), answer: opts[j].ms, right: opts[q.answer].ms });
}

/** The questions under a text (Cerita uses them too). `onPick` runs after an answer, with the question's place in the list. */
export function questionsSection(shown: Pick<ShownPassage, 'questions'>, v: Pick<View, 'picked'>, onPick: (i: number) => void): HTMLElement {
  const done = v.picked.filter((x) => x !== null).length;
  const right = shown.questions.filter((q, i) => v.picked[i] === q.answer).length;
  return h(
    'section',
    { class: 'card-box bacaan-questions' },
    h('h3', null, t('bacaan.questions')),
    h(
      'ol',
      { class: 'bacaan-qlist' },
      shown.questions.map((q, i) => {
        const pickedNow = v.picked[i];
        const opts: ShownLine[] = q.kind === 'truefalse' ? [{ ms: t('bacaan.true'), en: '', ja: '' }, { ms: t('bacaan.false'), en: '', ja: '' }] : q.options;
        return h(
          'li',
          { class: 'bacaan-q', 'data-kind': q.kind, 'data-answer': String(q.answer) },
          h('p', null, q.kind === 'truefalse' ? h('span', { class: 'muted small' }, t('bacaan.tf_lead') + ' ') : q.lead ? h('span', { class: 'cerita-lead' }, t(q.lead) + ' ') : null, label(q.q)),
          h(
            'div',
            { class: 'row bacaan-options' },
            opts.map((o, j) => {
              const state = pickedNow === null ? '' : j === q.answer ? ' correct' : j === pickedNow ? ' wrong' : '';
              return h(
                'button',
                { class: 'btn btn-small bacaan-option' + state, type: 'button', disabled: pickedNow !== null, 'data-i': String(j), onclick: () => ((v.picked[i] = j), noteTextAnswer(q, opts, j), onPick(i)) },
                q.kind === 'truefalse' ? o.ms : label(o),
              );
            }),
          ),
          pickedNow === null ? null : h('p', { class: 'small bacaan-feedback', role: 'status', tabindex: '-1' }, pickedNow === q.answer ? '✅ ' + t('bacaan.right') : '↩️ ' + t('bacaan.wrong')),
        );
      }),
    ),
    done === shown.questions.length ? h('p', { class: 'bacaan-score', role: 'status' }, t('bacaan.score', { a: right, b: shown.questions.length })) : null,
  );
}
