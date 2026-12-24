// Tiny DOM helpers. No framework: the app is small and must load fast on a train.

import { hasMarks, plain, rubyParts } from './ja';

type Child = Node | string | number | null | undefined | false | Child[];
type Attrs = Record<string, unknown> & {
  class?: string;
  style?: string;
  onclick?: (e: MouseEvent) => void;
};

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs | null = null, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
      else if (k === 'class') el.className = String(v);
      else if (k === 'html') el.innerHTML = String(v);
      else if (k in el && typeof v !== 'string') (el as unknown as Record<string, unknown>)[k] = v;
      else el.setAttribute(k, v === true ? '' : plain(String(v)));
    }
  }
  append(el, children);
  return el;
}

/** Kanji with their reading in small kana above (the Japanese course). */
function ruby(base: string, kana: string): HTMLElement {
  const r = document.createElement('ruby');
  const rt = document.createElement('rt');
  rt.textContent = kana;
  r.append(base, rt);
  return r;
}

/** A text with kanji readings, phrase by phrase: a short phrase («お元気ですか») stays on one line, where a browser would break at the kanji. */
function marked(s: string): Array<Node | string> {
  return s.split(/(\s+)|(?<=[、。？！])/).filter(Boolean).flatMap((phrase) => {
    const parts = rubyParts(phrase).map((p) => (typeof p === 'string' ? p : ruby(p.base, p.kana)));
    if (parts.length < 2 || plain(phrase).length > 10) return parts;
    const span = document.createElement('span');
    span.className = 'ja-phrase';
    span.append(...parts);
    return [span];
  });
}

function append(el: Element, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else if (typeof c === 'string' && hasMarks(c)) el.append(...marked(c));
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
}

/** Append children, skipping null/false. */
export function add(el: HTMLElement, ...children: Child[]): void {
  append(el, children);
}

export function mount(root: HTMLElement, ...children: Child[]): void {
  root.replaceChildren();
  append(root, children);
  root.scrollTop = 0;
  window.scrollTo(0, 0);
}

export function button(label: Child, onclick: () => void, cls = 'btn'): HTMLButtonElement {
  return h('button', { class: cls, type: 'button', onclick: () => onclick() }, label);
}

/** Bottom-sheet style dialog. Resolves when closed. */
export function sheet(build: (close: (v?: unknown) => void) => Child, opts: { label?: string } = {}): Promise<unknown> {
  return new Promise((resolve) => {
    const prev = document.activeElement as HTMLElement | null;
    const backdrop = h('div', { class: 'sheet-backdrop' });
    const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.label });
    // While it is open, the page behind is out of reach for the keyboard and a screen reader, as it is for a tap.
    const behind = [...document.body.children].filter((el): el is HTMLElement => el instanceof HTMLElement && !el.inert && !el.matches('script, [role="status"]'));
    const close = (v?: unknown) => {
      backdrop.remove();
      behind.forEach((el) => (el.inert = false));
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
      resolve(v);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(undefined);
    };
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close(undefined);
    });
    append(panel, [build(close)]);
    const title = opts.label ? null : panel.querySelector('h1, h2, h3, .sheet-text');
    if (title) {
      title.id ||= 'sheet-title';
      panel.setAttribute('aria-labelledby', title.id);
    }
    backdrop.appendChild(panel);
    behind.forEach((el) => (el.inert = true));
    document.body.appendChild(backdrop);
    document.addEventListener('keydown', onKey);
    (panel.querySelector('textarea, input, button') as HTMLElement | null)?.focus();
  });
}

/** Confirmation that says exactly what will happen (spec 7: destructive actions). */
export async function confirmDialog(message: string, okLabel: string, cancelLabel: string, danger = false): Promise<boolean> {
  const v = await sheet((close) => [
    h('p', { class: 'sheet-text' }, message),
    h(
      'div',
      { class: 'row' },
      button(cancelLabel, () => close(false), 'btn btn-ghost'),
      button(okLabel, () => close(true), danger ? 'btn btn-danger' : 'btn btn-primary'),
    ),
  ]);
  return v === true;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;
export function toast(message: string): void {
  document.querySelector('.toast')?.remove();
  const el = h('div', { class: 'toast', role: 'status' }, message);
  document.body.appendChild(el);
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 3200);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function progressBar(value: number, max: number, label: string): HTMLElement {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return h(
    'div',
    { class: 'progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(max), 'aria-valuenow': String(value), 'aria-label': plain(label) },
    h('div', { class: 'progress-fill', style: `width:${pct}%` }),
  );
}
