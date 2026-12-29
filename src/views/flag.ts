// ⚑ Flag: a slim tab on every screen. One tap captures the screen (visible text, typed answers), then a sheet asks who is
// sending, what kind of problem and an optional note; Send posts it to the teacher's sheet (src/core/flag.ts). The same
// sheet answers ⚑ Report in a session, where it also knows the card or line.
import { buildFlagReport, FLAG_KINDS, redactNames, type FlagKind } from '../core/flag-report';
import { lastWho, rememberWho, screenText, sendReport, startOutbox, typedText, type Who } from '../core/flag';
import { getLang, t } from '../core/i18n';
import { inClassRun, state } from '../core/state';
import { isTeacherMode } from '../core/teacher';
import { slots } from '../core/slots';
import type { ItemContext } from '../core/types';
import { button, h, sheet, toast } from '../core/ui';
import { LANG_EVENT } from './langswitch';

declare const __APP_VERSION__: string;
let current: ItemContext | null = null;

/** The card, frame or line on screen now (set by a session step, cleared when it ends). */
export function setFlagItem(ctx: ItemContext | null): void {
  current = ctx;
}

function names(): string[] {
  try {
    return [state.profile?.name ?? '', ...slots().list.map((x) => x.name)];
  } catch {
    return [state.profile?.name ?? ''];
  }
}

function seg<T extends string>(label: string, values: readonly T[], value: T, text: (v: T) => string, onPick: (v: T) => void, testid: string): HTMLElement {
  const row = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label });
  for (const v of values) {
    const b = h('button', { class: 'seg-btn' + (v === value ? ' on' : ''), type: 'button', role: 'radio', 'aria-checked': String(v === value), 'data-testid': `${testid}-${v}` }, text(v));
    b.addEventListener('click', () => {
      onPick(v);
      row.querySelectorAll('.seg-btn').forEach((x) => {
        x.classList.toggle('on', x === b);
        x.setAttribute('aria-checked', String(x === b));
      });
    });
    row.appendChild(b);
  }
  return row;
}

let open = false;

export async function openFlag(opts: { item?: ItemContext; kind?: FlagKind } = {}): Promise<void> {
  if (open) return;
  open = true;
  const nm = names();
  // A screen of student records never goes to the form, not even in part: only that it was one.
  const records = !!document.querySelector('.screen.students');
  const snap = records ? { screen: '(students)', typed: '' } : { screen: redactNames(screenText(), nm), typed: redactNames(typedText(), nm) };
  const item = opts.item ?? current ?? undefined;
  let who: Who = lastWho() ?? (isTeacherMode() || inClassRun() ? 'Teacher' : 'Student');
  let kind: FlagKind = opts.kind ?? 'error';
  const ta = h('textarea', { class: 'input', rows: 3, placeholder: t('flag.note_ph'), maxlength: 1000, 'data-testid': 'flag-note' }) as HTMLTextAreaElement;
  try {
    await sheet(
      (close) => {
        const status = h('p', { class: 'small', role: 'status', 'data-testid': 'flag-status' });
        const send = button(
          `⚑ ${t('flag.send')}`,
          () => {
            send.disabled = true;
            rememberWho(who);
            const place = { route: location.hash || '#/', lang: getLang(), version: __APP_VERSION__, item };
            void sendReport(buildFlagReport(place, who, kind, ta.value, snap)).then((r) => {
              status.textContent = t(`flag.sent.${r}`);
              toast(t(`flag.sent.${r}`));
              setTimeout(() => close(true), 900);
            });
          },
          'btn btn-primary',
        );
        send.setAttribute('data-testid', 'flag-send');
        return [
          h('h2', { class: 'h3' }, `⚑ ${t('flag.title')}`),
          h('p', { class: 'small muted' }, t('flag.intro')),
          item?.text ? h('p', { class: 'about' }, h('b', { lang: 'ms' }, item.text)) : null,
          seg(t('flag.who'), ['Student', 'Teacher'] as const, who, (v) => t(`flag.who.${v.toLowerCase()}`), (v) => (who = v), 'flag-who'),
          seg(t('flag.kind'), FLAG_KINDS, kind, (v) => t(`flag.kind.${v}`), (v) => (kind = v), 'flag-kind'),
          ta,
          h('div', { class: 'row' }, button(t('common.cancel'), () => close(false), 'btn btn-ghost'), send),
          status,
        ];
      },
      { label: t('flag.title') },
    );
  } finally {
    open = false;
  }
}

/** Put the ⚑ tab on the page (outside #app, so screens can redraw freely) and start the outbox. Call once. */
export function installFlag(): void {
  const b = h('button', { class: 'flag-fab', type: 'button', 'data-flag-skip': '', 'data-testid': 'flag-button' }, h('span', { 'aria-hidden': 'true' }, '⚑'));
  const corner = h('aside', null, b);
  const label = () => {
    b.setAttribute('aria-label', t('flag.aria'));
    b.title = t('flag.aria');
    corner.setAttribute('aria-label', t('flag.title'));
  };
  label();
  window.addEventListener(LANG_EVENT, label);
  b.addEventListener('click', () => {
    label();
    void openFlag();
  });
  document.body.appendChild(corner);
  startOutbox();
}
