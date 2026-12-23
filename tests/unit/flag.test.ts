// ⚑ reports to the teacher's sheet (src/core/flag.ts, flag-report.ts, tools/flag-form.mjs).
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanReport, FORM, flushOutbox, formBody, outboxCount, readOutbox, REPORT_FIELDS, sendReport, validForm, type FormConfig, type Report } from '../../src/core/flag';
import { buildFlagReport, flagWhere, redactNames } from '../../src/core/flag-report';
import { formId, parseFormPage } from '../../tools/flag-form.mjs';

class MemStorage {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
  removeItem(k: string) { this.m.delete(k); }
}

const form: FormConfig = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSabc_DEF-123/formResponse',
  entries: { who: 'entry.1', app: 'entry.2', where: 'entry.3', screen: 'entry.4', typed: 'entry.5', note: 'entry.6' },
};
const report: Report = { who: 'Student', app: 'Kata-Kata v0.10.0', where: 'KK·#/sedia/7', screen: 'Bab 7', typed: 'saya pergi', note: '[Something is wrong] x' };

beforeEach(() => {
  (globalThis as unknown as { localStorage: MemStorage }).localStorage = new MemStorage();
});

describe('⚑ report', () => {
  it('names the route and the card, one fact per column', () => {
    const place = { route: '#/sedia/7', lang: 'ja', version: '0.10.0', item: { kind: 'card' as const, id: 'ms-c07-012', text: 'di atas', chapter: 7 } };
    expect(flagWhere(place)).toBe('KK·#/sedia/7·card:ms-c07-012 ch7 · interface ja');
    const r = buildFlagReport(place, 'Teacher', 'better_example', '  try «di atas meja»  ', { screen: 'Screen', typed: '' });
    expect(Object.keys(r).sort()).toEqual([...REPORT_FIELDS].sort());
    expect(r.app).toBe('Kata-Kata v0.10.0');
    expect(r.screen).toBe('Card: «di atas»\nScreen');
    expect(r.note).toBe('[Better example] try «di atas meja»');
    expect(buildFlagReport({ route: '', lang: 'en', version: '1' }, 'Student', 'error', '', { screen: '', typed: '' }).note).toBe('[Something is wrong] (no note)');
  });

  it('replaces learner and student names in the capture', () => {
    expect(redactNames('👤 Playing as Aiko Tanaka\nAiko Tanaka: 12 words', ['Aiko Tanaka', 'Ai', ''])).toBe('👤 Playing as [name]\n[name]: 12 words');
  });

  it('posts only to a Google Forms formResponse address; the shipped config is the teacher\'s form', () => {
    expect(validForm(form)).toBe(true);
    expect(validForm({ ...form, action: 'https://docs.google.com.evil.example/forms/d/e/x/formResponse' })).toBe(false);
    expect(validForm(FORM)).toBe(true);
    expect([...formBody(cleanReport(report), form).keys()]).toEqual(['entry.1', 'entry.2', 'entry.3', 'entry.4', 'entry.5', 'entry.6']);
  });
});

describe('⚑ outbox', () => {

  it('an empty flush at start-up does not hold back later sends', async () => {
    expect(await flushOutbox(form, async () => {})).toBe(0);
    const posts: string[] = [];
    expect(await sendReport(report, form, async (u) => void posts.push(u))).toBe('sent');
    expect(posts).toEqual([form.action]);
  });
  it('sends at once, keeps reports while offline and sends them later in order', async () => {
    expect(await sendReport(report, form, async () => {})).toBe('sent');
    const fail = async () => { throw new TypeError('offline'); };
    expect(await sendReport({ ...report, note: 'a' }, form, fail)).toBe('queued');
    expect(await sendReport({ ...report, note: 'b' }, form, fail)).toBe('queued');
    expect(outboxCount()).toBe(2);
    const notes: string[] = [];
    expect(await flushOutbox(form, async (_u, b) => void notes.push(b.get('entry.6')!))).toBe(2);
    expect(notes).toEqual(['a', 'b']);
    expect(readOutbox()).toEqual([]);
    expect(await sendReport(report, null, async () => {})).toBe('saved');
    expect(outboxCount()).toBe(1);
  });
});

describe('form page (tools/flag-form.mjs)', () => {
  const page = (titles: string[]) =>
    `<script>var FB_PUBLIC_LOAD_DATA_ = [null,[null,[${titles.map((t, i) => `[${900 + i},${JSON.stringify(t)},null,1,[[${100 + i},null,0]]]`).join(',')}]]];</script>`;
  it('reads each question\'s entry number by its title', () => {
    const f = parseFormPage(page(['Who', 'App', 'Where', 'On screen', 'Typed', 'Note']), 'https://docs.google.com/forms/d/e/1FAIpQLSabc/viewform');
    expect(f.action).toBe('https://docs.google.com/forms/d/e/1FAIpQLSabc/formResponse');
    expect((f.entries as Record<string, string>).screen).toBe('entry.103');
    expect(() => parseFormPage(page(['Who']), 'https://docs.google.com/forms/d/e/x/viewform')).toThrow(/app, where/);
    expect(formId('https://example.com/')).toBeNull();
  });
});
