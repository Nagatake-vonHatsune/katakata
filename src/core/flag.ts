// ⚑ Flag: send a feedback report to the teacher's Google Sheet through a Google Form (Sam, 22 Dec 2026).
// This is the one network call the app makes, and only when someone presses Send. It posts the six fields
// below to the form's formResponse address and nothing else: no name, no device details, no learner record.
// The same file lives in Hanashishou (src/feedback/sheet.ts); keep the two in step.
//
// Reports wait in a small outbox on the device (localStorage) when the app is offline, or before the form is set
// up (FORM below is null until then), and go out the next time the app is online.

import formJson from '../../content/feedback-form.json';
import { plain } from './ja';

export const REPORT_FIELDS = ['who', 'app', 'where', 'screen', 'typed', 'note'] as const;
export type ReportField = (typeof REPORT_FIELDS)[number];
export type Report = Record<ReportField, string>;
export type Who = 'Teacher' | 'Student';

export interface FormConfig {
  /** https://docs.google.com/forms/d/e/<id>/formResponse */
  action: string;
  /** entry.<number> for each field, read from the form's public page. */
  entries: Record<ReportField, string>;
}

/**
 * The teacher's form, "Teaching apps feedback" (linked to the sheet "Teaching apps feedback ledger"). The address and
 * entry numbers live in content/feedback-form.json, filled in by `npm run flag:form <the form's link>` (tools/flag-form.mjs); until then
 * `action` is empty and reports wait on the device.
 */
export const FORM: FormConfig | null = validForm(formJson as FormConfig) ? (formJson as FormConfig) : null;

/** Longest text kept per field, so a report stays small. */
export const LIMITS: Record<ReportField, number> = { who: 10, app: 60, where: 300, screen: 1500, typed: 400, note: 1000 };

const OUTBOX_KEY = 'katakata-flag-outbox';
const WHO_KEY = 'katakata-flag-who';
const OUTBOX_MAX = 50;

/** Collapse whitespace and cut to the field's limit. */
export function clip(s: string, max: number): string {
  const one = s.replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  return one.length > max ? one.slice(0, max - 1) + '…' : one;
}

export function cleanReport(r: Report): Report {
  const out = {} as Report;
  for (const k of REPORT_FIELDS) out[k] = clip(plain(r[k] ?? ''), LIMITS[k]);
  return out;
}

/** The form body: entry.N=value for each field. */
export function formBody(r: Report, form: FormConfig): URLSearchParams {
  const body = new URLSearchParams();
  for (const k of REPORT_FIELDS) body.append(form.entries[k], r[k]);
  return body;
}

/** The form's address must be a Google Forms formResponse URL; anything else is never posted to. */
export function validForm(form: FormConfig | null): form is FormConfig {
  if (!form) return false;
  if (!/^https:\/\/docs\.google\.com\/forms\/d\/e\/[A-Za-z0-9_-]+\/formResponse$/.test(form.action)) return false;
  return REPORT_FIELDS.every((k) => /^entry\.\d+$/.test(form.entries[k] ?? ''));
}

// ---- Outbox ----

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function readOutbox(): Report[] {
  try {
    const raw = storage()?.getItem(OUTBOX_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? (list.filter((x) => x && typeof x === 'object') as Report[]) : [];
  } catch {
    return [];
  }
}

function writeOutbox(list: Report[]): void {
  try {
    const s = storage();
    if (!s) return;
    if (list.length) s.setItem(OUTBOX_KEY, JSON.stringify(list.slice(-OUTBOX_MAX)));
    else s.removeItem(OUTBOX_KEY);
  } catch {
    /* storage full or blocked: the report is lost, nothing else breaks */
  }
}

export function outboxCount(): number {
  return readOutbox().length;
}

/** Who sent the last report from this device (remembered so the teacher picks Teacher once). */
export function lastWho(): Who | null {
  const v = storage()?.getItem(WHO_KEY);
  return v === 'Teacher' || v === 'Student' ? v : null;
}

export function rememberWho(who: Who): void {
  try {
    storage()?.setItem(WHO_KEY, who);
  } catch {
    /* ignore */
  }
}

type Post = (url: string, body: URLSearchParams) => Promise<unknown>;

const post: Post = (url, body) => fetch(url, { method: 'POST', mode: 'no-cors', body, credentials: 'omit', referrerPolicy: 'no-referrer' });

let flushing: Promise<number> | null = null;

/** Send what waits in the outbox. Resolves with how many went out; stops at the first network failure. */
export function flushOutbox(form: FormConfig | null = FORM, send: Post = post): Promise<number> {
  if (!validForm(form)) return Promise.resolve(0);
  if (flushing) return flushing;
  const run = async () => {
    let sent = 0;
    for (;;) {
      const list = readOutbox();
      if (!list.length) break;
      try {
        await send(form.action, formBody(cleanReport(list[0]), form));
      } catch {
        break; // offline: try again later
      }
      writeOutbox(readOutbox().slice(1));
      sent++;
    }
    return sent;
  };
  // Cleared once the run has settled (never inside it: a run with nothing to send ends before this line).
  flushing = run().finally(() => {
    flushing = null;
  });
  return flushing;
}

/**
 * Send one report. 'sent': it went out now. 'queued': saved on the device, it goes out when the app is next online.
 * 'saved': the form is not set up yet; the report waits on the device until an update sets it up.
 */
export async function sendReport(r: Report, form: FormConfig | null = FORM, send: Post = post): Promise<'sent' | 'queued' | 'saved'> {
  const list = readOutbox();
  list.push(cleanReport(r));
  writeOutbox(list);
  if (!validForm(form)) return 'saved';
  const before = readOutbox().length;
  await flushOutbox(form, send);
  return readOutbox().length < before ? 'sent' : 'queued';
}

/** Flush now and whenever the device comes back online. Call once at start-up. */
export function startOutbox(): void {
  if (typeof window === 'undefined') return;
  void flushOutbox();
  window.addEventListener('online', () => void flushOutbox());
}

// ---- Snapshot of the screen ----

/** Elements never copied into a report: the flag itself, open sheets, anything marked private. */
const SKIP = '[data-flag-skip], .sheet-backdrop, script, style, noscript, [aria-hidden="true"]';

const FIELDS = 'input, textarea, select, svg, canvas';

function hidden(el: Element): boolean {
  if (typeof getComputedStyle !== 'function') return false;
  const cs = getComputedStyle(el);
  return cs.display === 'none' || cs.visibility === 'hidden';
}

function isBlock(el: Element): boolean {
  if (typeof getComputedStyle !== 'function') return true;
  const d = getComputedStyle(el).display;
  return !d.startsWith('inline') && d !== 'contents';
}

function defaultRoot(): Element | null {
  return typeof document === 'undefined' ? null : document.getElementById('app') ?? document.body;
}

/** The visible text of the screen at the moment the flag was pressed, one line per block. */
export function screenText(root: Element | null = defaultRoot()): string {
  if (!root) return '';
  const lines: string[] = [];
  let line = '';
  const breakLine = () => {
    if (line.trim()) lines.push(line.trim());
    line = '';
  };
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      line += node.nodeValue ?? '';
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (el !== root && (el.matches(SKIP) || el.matches(FIELDS) || hidden(el))) return;
    const block = el.tagName === 'BR' || isBlock(el);
    if (block) breakLine();
    else line += ' ';
    el.childNodes.forEach(walk);
    if (block) breakLine();
  };
  walk(root);
  breakLine();
  return clip(lines.join('\n'), LIMITS.screen);
}

/** What was typed in the screen's answer boxes (not the flag sheet's own note). */
export function typedText(root: Element | null = defaultRoot()): string {
  if (!root) return '';
  const out: string[] = [];
  root.querySelectorAll('input, textarea').forEach((el) => {
    if (el.closest(SKIP)) return;
    const f = el as HTMLInputElement;
    if (f.type === 'password' || f.type === 'checkbox' || f.type === 'radio' || f.type === 'range' || f.type === 'file') return;
    if (f.value?.trim()) out.push(f.value.trim());
  });
  return clip(out.join(' | '), LIMITS.typed);
}
