// The reminder after a class to save a copy of all students (Sam, 30 Dec 2026: «Add the backup reminder»). The records live in one browser, and
// clearing its data clears them. What the last saved copy held is remembered on the device, class by class; a class that is new or changed since
// (a note added) is not in a saved copy yet. The same in both apps: each app reminds of the classes taught in it, not of those that came over
// from the other one, which has them in its own copy.
import type { ClassRecord, Lang } from './format';
import { fmtDay } from './report';
import { tr } from './strings';

export interface CopyMark {
  /** When a copy was last saved. */
  at?: string;
  /** The classes in it, each with a fingerprint of what it held. */
  seen: Record<string, string>;
}
export type StudentClasses = Array<{ id: string; classes: ClassRecord[] }>;

/** The same for the same content, whatever the order of its fields. */
const plain = (x: unknown): string =>
  Array.isArray(x)
    ? `[${x.map(plain).join()}]`
    : x && typeof x === 'object'
      ? `{${Object.entries(x)
          .filter(([, v]) => v !== undefined)
          .sort(([a], [b]) => (a < b ? -1 : 1))
          .map(([k, v]) => `${k}:${plain(v)}`)
          .join()}}`
      : JSON.stringify(x) ?? '';
export function fingerprint(r: ClassRecord): string {
  let a = 5381;
  let b = 52711;
  for (const c of plain(r)) {
    const n = c.codePointAt(0)!;
    a = (a * 33) ^ n;
    b = (b * 31) ^ n;
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
const key = (student: string, r: ClassRecord): string => `${student}/${r.id}`;

/** What to remember of a copy just saved: exactly what is in the file, so a note typed while it was being saved still counts as new. */
export function markOf(all: StudentClasses, at: string): CopyMark {
  return { at, seen: Object.fromEntries(all.flatMap((s) => s.classes.map((r) => [key(s.id, r), fingerprint(r)]))) };
}
/** Classes that came in from a copy are in a file already. */
export function withLoaded(mark: CopyMark | undefined, all: StudentClasses): CopyMark {
  return { ...mark, seen: { ...mark?.seen, ...markOf(all, '').seen } };
}
/** The classes taught in this app that no saved copy holds as they are now. */
export function notCopied(mark: CopyMark | undefined, all: StudentClasses, app: ClassRecord['app']): number {
  return all.reduce((n, s) => n + s.classes.filter((r) => r.app === app && mark?.seen[key(s.id, r)] !== fingerprint(r)).length, 0);
}

/** The card on a class's page and on the list of students. `save` says whether the copy was saved; closing the share sheet leaves the card as it was. */
export function copyCard(o: { n: number; ui: Lang; save: () => Promise<boolean> }): HTMLElement {
  const el = (tag: string, cls: string, text = ''): HTMLElement => Object.assign(document.createElement(tag), { className: cls, textContent: text });
  const card = el('section', 'copy-card');
  const go = el('button', 'btn btn-small small copy-save', `⬇️ ${tr(o.ui, 's.backup')}`) as HTMLButtonElement;
  go.type = 'button';
  go.addEventListener('click', () => {
    go.disabled = true;
    o.save().then(
      (ok) => {
        go.disabled = false;
        if (!ok) return;
        card.classList.add('done');
        card.replaceChildren(el('p', '', `✓ ${tr(o.ui, 'b.done')}`));
        card.tabIndex = -1; // the button is gone: the message takes its place, also for a screen reader
        card.focus();
      },
      () => {
        go.disabled = false;
        card.append(el('p', 'copy-why', tr(o.ui, 'c.failed')));
      },
    );
  });
  const words = el('div', 'copy-words');
  words.append(el('p', '', tr(o.ui, 'b.unsaved', { n: o.n })), el('p', 'copy-why', tr(o.ui, 'b.why')));
  card.append(words, go);
  return card;
}
export const lastCopy = (mark: CopyMark | undefined, ui: Lang): string => (mark?.at ? tr(ui, 'b.last', { date: fmtDay(mark.at, ui) }) : '');
