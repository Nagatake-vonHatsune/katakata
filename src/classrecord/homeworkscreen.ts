// A homework set on the student's own device: one question at a time, then the score and what to go over, with the missed ones once more. Drawn
// with the browser's own elements, so both apps use it as it is. Nothing is kept or sent: the student may share their result as a line of text.
import type { ClassRecord, Lang } from './format';
import { homeworkDoc, homeworkMistakes, homeworkOf, packHomework, type HomeworkSet, type HwQuestion } from './homework';
import { fmtDay } from './report';
import { reportFile } from './screen';
import { tr, type StringKey } from './strings';

export interface HomeworkOptions {
  /** Read something aloud in the language learnt. */
  say?: (text: string) => void;
  /** Share a line of text (the result), or copy it. */
  share?: (text: string) => void;
}

function el(tag: string, cls: string | null, ...kids: Array<Node | string | null>): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => k !== null));
  return e;
}
function btn(text: string, on: () => void, cls = 'btn'): HTMLButtonElement {
  const b = el('button', cls, text) as HTMLButtonElement;
  b.type = 'button';
  b.addEventListener('click', on);
  return b;
}
const MAIN = 'btn btn-primary primary';

export function homeworkEl(set: HomeworkSet, opts: HomeworkOptions = {}): HTMLElement {
  const T = (k: StringKey, p: Record<string, string | number> = {}): string => tr(set.ui, k, p);
  const root = el('section', 'hw');
  root.lang = set.ui;
  const learnt = (tag: string, cls: string | null, ...kids: Array<Node | string | null>): HTMLElement => {
    const e = el(tag, cls, ...kids);
    e.lang = set.lang;
    return e;
  };
  const answer = (q: HwQuestion): string => (q.k === 'choose' ? (q.whole ?? q.options[q.right]) : q.right);

  const play = (qs: HwQuestion[], total: { right: number; missed: HwQuestion[] } | null): void => {
    let i = 0;
    let right = 0;
    const missed: HwQuestion[] = [];
    const next = (): void => {
      i++;
      if (i < qs.length) draw();
      else finish();
    };
    const finish = (): void => {
      const first = total ?? { right, missed }; // the score is of the first time through
      const again = missed;
      const line = [T('h.result', { date: fmtDay(set.made, set.ui), a: first.right, b: set.qs.length }), first.missed.length ? T('h.go_over', { x: [...new Set(first.missed.map(answer))].join('; ') }) : ''].filter(Boolean).join(' ');
      const head = el('h2', 'hw-score', T('h.done', { a: first.right, b: set.qs.length }));
      head.tabIndex = -1;
      root.replaceChildren(
        head,
        first.missed.length ? el('div', 'hw-over', el('p', null, T('h.over')), learnt('ul', null, ...[...new Set(first.missed.map(answer))].map((x) => el('li', null, x)))) : '',
        el('div', 'hw-row', again.length ? btn(T('h.again', { n: again.length }), () => play(again, first), `${MAIN} hw-again`) : null, opts.share ? btn(T('h.tell'), () => opts.share!(line), 'btn hw-tell') : null),
      );
      head.focus();
    };
    const draw = (): void => {
      const q = qs[i];
      const after = el('div', 'hw-after');
      after.setAttribute('aria-live', 'polite');
      const done = (ok: boolean): void => {
        if (ok) right++;
        else missed.push(q);
      };
      /** The answer, the rule behind it, and Next. `ok` null: the student marks it. */
      const reveal = (ok: boolean | null): void => {
        const say = opts.say ? btn(`🔊 ${T('h.listen')}`, () => opts.say!(answer(q)), 'btn hw-say') : null;
        const go = (k: boolean) => () => (done(k), next());
        const marks = ok === null ? [btn(T('h.not_yet'), go(false), 'btn hw-no'), btn(T('h.knew'), go(true), `${MAIN} hw-yes`)] : [btn(T('h.next'), next, `${MAIN} hw-next`)];
        if (ok !== null) done(ok);
        after.replaceChildren(
          el('p', `hw-verdict ${ok === false ? 'no' : 'yes'}`, ok === null ? '' : ok ? `✓ ${T('h.right')}` : `✗ ${T('h.wrong')}`),
          learnt('p', 'hw-answer', answer(q)),
          q.hint ? el('p', 'hw-hint', q.hint) : '',
          el('div', 'hw-row', say, ...marks),
        );
        marks[marks.length - 1].focus();
      };
      const ask = el('h2', 'hw-ask', '');
      ask.tabIndex = -1;
      let body: HTMLElement;
      let label: string;
      if (q.k === 'choose') {
        label = T('h.choose');
        ask.textContent = q.ask;
        body = learnt('div', 'hw-options');
        q.options.forEach((o, n) => {
          const b = btn(o, () => {
            body.querySelectorAll('button').forEach((x, k) => {
              (x as HTMLButtonElement).disabled = true;
              if (k === q.right) x.classList.add('yes');
              else if (k === n) x.classList.add('no');
            });
            reveal(n === q.right);
          }, 'hw-option');
          if (n === q.right) b.dataset.right = '1';
          body.append(b);
        });
      } else if (q.k === 'order') {
        label = T('h.order');
        ask.textContent = q.ask ?? '';
        const placed: number[] = [];
        const line = learnt('div', 'hw-line');
        const bank = learnt('div', 'hw-bank');
        const check = btn(T('h.check'), () => {
          const ok = placed.map((n) => q.tiles[n]).join(' ') === q.right;
          body.querySelectorAll('button').forEach((x) => ((x as HTMLButtonElement).disabled = true));
          reveal(ok);
        }, `${MAIN} hw-check`);
        const tiles = (): void => {
          line.replaceChildren(...placed.map((n, at) => btn(q.tiles[n], () => (placed.splice(at, 1), tiles(), (bank.querySelector('button') ?? check).focus()), 'hw-tile')));
          bank.replaceChildren(...q.tiles.map((w, n) => ({ w, n })).filter(({ n }) => !placed.includes(n)).map(({ w, n }) => btn(w, () => (placed.push(n), tiles(), (bank.querySelector('button') ?? check).focus()), 'hw-tile')));
          check.disabled = placed.length !== q.tiles.length;
        };
        tiles();
        body = el('div', 'hw-order', line, bank, check);
      } else {
        label = T(q.how === 'fix' ? 'h.fix_say' : 'h.write_say', { lang: T(`l.${set.lang}` as StringKey) });
        ask.textContent = q.ask;
        body = el('div', 'hw-row', btn(T('h.show'), () => (body.replaceChildren(), reveal(null)), `${MAIN} hw-show`));
      }
      root.replaceChildren(el('p', 'hw-count', `${i + 1} / ${qs.length}`), el('p', 'hw-label', label), ask, body, after);
      ask.hidden = !ask.textContent;
      if (i) (ask.hidden ? (body.querySelector('button') as HTMLElement) : ask).focus();
    };
    draw();
  };
  play(set.qs, null);
  return root;
}

export interface HomeworkPanelOptions {
  /** The classes whose mistakes it is made from. */
  records: ClassRecord[];
  student: string;
  ui: Lang;
  /** The address of the app a student opens a set in, up to the #. */
  base: string;
  /** The file name of the worksheet. */
  file: string;
  deliver: (name: string, body: Uint8Array, mime: string) => void;
  /** Open an address in this app. */
  open: (hash: string) => void;
}

/** The teacher's side, on a class or a student: the worksheet, the link, and the set itself here. */
export function homeworkPanel(o: HomeworkPanelOptions): HTMLElement {
  const box = el('section', 'hw-panel');
  let ui = o.ui;
  const draw = (): void => {
    const T = (k: StringKey, p: Record<string, string | number> = {}): string => tr(o.ui, k, p);
    const set = homeworkOf(o.records, ui);
    const head = el('h2', 'hw-title', T('h.make'));
    if (!set) return box.replaceChildren(head, el('p', 'hw-hint', T('h.none')));
    const said = el('p', 'hw-hint');
    said.setAttribute('role', 'status');
    // Packed before any press: a browser lets a page share only straight from one.
    let url = '';
    let hash = '';
    const send = btn(`↗ ${T('h.send')}`, () => {
      const text = tr(ui, 'h.message');
      const shown = (): void => {
        const line = el('input', 'hw-url') as HTMLInputElement;
        line.readOnly = true;
        line.value = url;
        line.setAttribute('aria-label', T('h.send'));
        said.replaceChildren(line);
        line.select();
      };
      const copy = (): void => void (navigator.clipboard ? navigator.clipboard.writeText(url).then(() => (said.textContent = T('h.copied')), shown) : shown());
      if (navigator.share) navigator.share({ text, url }).catch((e: DOMException) => e.name !== 'AbortError' && copy());
      else copy();
    }, 'btn hw-send');
    const here = btn(T('h.try'), () => o.open(hash), 'btn hw-here');
    send.disabled = here.disabled = true;
    void packHomework(set).then((d) => {
      hash = `#/homework?d=${d}`;
      url = o.base + hash;
      send.disabled = here.disabled = false;
    });
    const sheet = btn(`📄 ${T('h.sheet')} (PDF)`, () => {
      said.textContent = T('c.making');
      reportFile(homeworkDoc(set, o.student), false, 'pdf').then(
        (f) => (o.deliver(o.file, f.bytes, f.mime), (said.textContent = '')),
        () => (said.textContent = T('c.failed')),
      );
    }, `${MAIN} hw-sheet`);
    const langs = el('div', 'hw-row hw-langs');
    langs.setAttribute('role', 'group');
    langs.setAttribute('aria-label', T('c.report_lang'));
    for (const l of ['en', 'ja', 'ms'] as const) {
      const b = btn(T(`l.${l}`), () => ((ui = l), draw(), box.querySelector<HTMLElement>(`[data-l="${l}"]`)?.focus()), 'btn btn-small small');
      b.dataset.l = l;
      b.setAttribute('aria-pressed', String(l === ui));
      langs.append(b);
    }
    box.replaceChildren(head, el('p', 'hw-hint', T('h.about', { n: homeworkMistakes(o.records) })), langs, el('div', 'hw-row', sheet, send, here), said);
  };
  draw();
  return box;
}
