// The English side of Sudah & Selalu (src/core/kala-en.ts): the sentences (grammar sanity over every generated line), the
// one-word gaps (the answer rebuilds the sentence, a wrong word never makes an accepted line), the rounds, the frequency rule
// (rounds grade exact counts only), the Hanashishou links, the learner record and report line, the interface text, and the
// review file docs/review/kala-en-lines.csv.
//
// Remake the review file after a change to the generators: KALA_EN_REVIEW_WRITE=1 npx vitest run tests/unit/kala-en.test.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import conceptsJson from '../../content/concepts/concepts.json';
import { accepted } from '../../src/core/nombor';
import { activity } from '../../src/core/kala';
import {
  allEnSentences, EN_HS, EN_HS_CONCEPT, EN_LADDER, EN_PART_FORMS, EN_PART_LEVEL, EN_PART_TITLE, EN_PARTS, enApproxSentence, enBuildMatches, enHsUrl, enKalaItem,
  enPartSentences, enQuestionStrings, enRound, enSentenceQuestion, enSubjectsFor, enActivitiesFor, KALA_EN_JA_REVIEW, KALA_EN_LEVEL_CHECK, type EnSentence, type Rng,
} from '../../src/core/kala-en';
import * as st from '../../src/core/state';
import { mergeStates } from '../../src/core/savefile';
import { buildReportHtml } from '../../src/core/progressreport';
import type { AppState } from '../../src/core/types';

function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const norm = (x: string) => x.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
const all = allEnSentences();
/** Every accepted line of every sentence, normalised: a wrong word or option must never make one of these for the same picture. */
const acceptedOf = (s: EnSentence) => accepted(s.reading).map(norm);

describe('sentences', () => {
  it('every part has sentences; each is one capitalised line ending in a full stop, with a Japanese draft', () => {
    for (const p of EN_PARTS) expect(enPartSentences(p).length, p).toBeGreaterThan(20);
    for (const s of all)
      for (const r of accepted(s.reading)) {
        expect(r, r).toMatch(/^[A-Z][^.]*\.$/);
        expect(r, r).not.toMatch(/ {2}|\s\./);
        expect(s.ja.length, r).toBeGreaterThan(3);
      }
  });

  it('only the parts\' own forms; every sentence of a part is distinct', () => {
    for (const p of EN_PARTS) {
      const xs = enPartSentences(p);
      for (const s of xs) expect(EN_PART_FORMS[p]).toContain(s.form);
      expect(new Set(xs.map((s) => s.reading.text)).size, p).toBe(xs.length);
    }
  });

  it('she and he take -s in the present (every day, counts, never); I, we and they never do', () => {
    for (const s of all.filter((x) => x.form === 'simple' || x.form.startsWith('f-'))) {
      const a = activity(s.act).en;
      const third = s.subject === 'she' || s.subject === 'he';
      const words = s.reading.text.replace(/\.$/, '').split(' ');
      const at = words[1] === 'never' ? 2 : 1;
      expect(words[at], s.reading.text).toBe((third ? a.s : a.base).split(' ')[0]);
    }
  });

  it('helpers agree with the subject: I am / she is / we are; I have / she has; didn\'t + the plain verb', () => {
    for (const s of all) {
      const t = s.reading.text;
      if (/ (am|is|are) /.test(t)) expect(t.split(' ')[1], t).toBe(s.subject === 'i' ? 'am' : s.subject === 'she' || s.subject === 'he' ? 'is' : 'are');
      if (/ (have|has)(n't)? /.test(t)) expect(t.split(' ')[1].replace("n't", ''), t).toBe(s.subject === 'she' || s.subject === 'he' ? 'has' : 'have');
      if (/didn't /.test(t)) expect(t, t).toContain(`didn't ${activity(s.act).en.base}`);
      expect(t, t).not.toMatch(/ will /);
    }
  });

  it('«will» is only ever an «Also said» variant of going to; contractions are labelled spoken', () => {
    for (const s of all) {
      for (const v of s.reading.variants) {
        if (/ will /.test(v.text)) {
          expect(v.label).toBe('also');
          expect(s.form).toBe('going');
        }
        if (/^(I'm|She's|He's|We're|They're|I've|We've|They've) /.test(v.text)) expect(v.label, v.text).toBe('spoken');
      }
    }
  });

  it('frequency sentences are exact: never, once, twice, three to six times a week, every day; no rough word', () => {
    for (const s of enPartSentences('often')) {
      expect(s.reading.text).toMatch(/(never|once a week|twice a week|(three|four|five|six) times a week|every day)/);
      expect(s.reading.text).not.toMatch(/\b(always|usually|sometimes|rarely|often)\b/);
    }
  });

  it('subjects follow the Malay drill (dia gives she and he)', () => {
    for (const p of EN_PARTS)
      for (const a of enActivitiesFor(p)) {
        const subs = enSubjectsFor(a).map((x) => x.id);
        expect(subs.length).toBeGreaterThan(0);
        if (!a.subjects || a.subjects.includes('dia' as never)) expect(subs).toEqual(expect.arrayContaining(['she', 'he']));
      }
  });

  it('levels: estimates only, marked unverified until the English Grammar Profile check (concept ladder plan F0)', () => {
    expect(KALA_EN_LEVEL_CHECK).toBe('unverified_egp');
    expect(Object.values(EN_PART_LEVEL).every((l) => l === 'A1' || l === 'A2')).toBe(true);
    expect(KALA_EN_JA_REVIEW).toBe('pending');
  });
});

describe('one-word gaps', () => {
  it('the answer rebuilds the sentence; every wrong word gives a line no sentence with that picture accepts', () => {
    const byPicture = new Map<string, Set<string>>();
    for (const s of all) {
      const k = `${s.subject}|${s.act}|${JSON.stringify(s.shown)}`;
      if (!byPicture.has(k)) byPicture.set(k, new Set());
      for (const r of acceptedOf(s)) byPicture.get(k)!.add(r);
    }
    for (const s of all) {
      expect(s.gaps.length, s.reading.text).toBeGreaterThan(0);
      const ok = byPicture.get(`${s.subject}|${s.act}|${JSON.stringify(s.shown)}`)!;
      for (const g of s.gaps) {
        expect(g.text.split('___').length, g.text).toBe(2);
        expect(g.text.replace('___', g.answer), g.text).toBe(s.reading.text);
        expect(g.wrong.length, g.text).toBeGreaterThanOrEqual(2);
        expect(new Set([g.answer, ...g.wrong]).size, g.text).toBe(g.wrong.length + 1);
        for (const w of g.wrong) {
          expect(w, g.text).not.toBe('will');
          expect(ok.has(norm(g.text.replace('___', w))), `${g.text} ← ${w}`).toBe(false);
        }
      }
    }
  });
});

describe('rounds', () => {
  it('8 questions per part; the answer is right; options differ; build tiles hold the sentence; never «will» among tiles', () => {
    const byText = new Map(all.map((s) => [s.reading.text, s]));
    for (const p of EN_PARTS)
      for (let seed = 1; seed <= 60; seed++) {
        const qs = enRound(p, seeded(seed * 31 + p.length));
        expect(qs.length, p).toBe(8);
        expect(new Set(qs.map((q) => q.dir))).toEqual(new Set(['read', 'pick', 'build', 'form']));
        for (const q of qs) {
          const s = byText.get(q.reading.text)!;
          expect(s, q.reading.text).toBeTruthy();
          expect(q.part).toBe(p);
          expect(enKalaItem(q)).toBe(`kala:en:${p}:${q.reading.text}`);
          for (const x of enQuestionStrings(q)) expect(x).not.toMatch(/undefined|NaN/);
          if (q.dir === 'build') {
            expect(enBuildMatches(q, q.tilesAnswer!)).toBe(true);
            const bag = [...q.blocks!];
            for (const w of q.tilesAnswer!) {
              const i = bag.indexOf(w);
              expect(i, w).toBeGreaterThanOrEqual(0);
              bag.splice(i, 1);
            }
            expect(bag.length, q.reading.text).toBeGreaterThan(0);
            expect(q.blocks).not.toContain('will');
            continue;
          }
          expect(q.options.length).toBeGreaterThanOrEqual(3);
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size, q.reading.text).toBe(q.options.length);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          const right = q.options[q.answer];
          if (q.dir === 'read') {
            expect(right).toEqual({ kind: 'en', text: q.reading.text });
            const ok = acceptedOf(s);
            q.options.forEach((o, i) => i !== q.answer && o.kind === 'en' && expect(ok.includes(norm(o.text)), o.text).toBe(false));
          } else if (q.dir === 'pick') {
            expect(right).toEqual(s.shown);
          } else {
            expect(right.kind).toBe('en');
            expect(q.gapText!.replace('___', (right as { text: string }).text)).toBe(q.reading.text);
          }
        }
      }
  });

  it('frequency rounds grade exact counts only; no rough word is ever asked or offered', () => {
    for (let seed = 1; seed <= 80; seed++)
      for (const q of enRound('often', seeded(seed))) for (const x of enQuestionStrings(q)) expect(x, x).not.toMatch(/\b(always|usually|sometimes|rarely)\b/);
  });

  it('every sentence can be asked as read, pick, build and form', () => {
    for (const s of all)
      for (const dir of ['read', 'pick', 'build', 'form'] as const) {
        const q = enSentenceQuestion(s, dir, seeded(7));
        if (dir !== 'build') expect(q.options.length, `${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
      }
  });

  it('the rough words sit beside the count, never graded: always, usually, sometimes, never; rarely only on the ladder', () => {
    expect(EN_LADDER.map((r) => r.word)).toEqual(['always', 'usually', 'sometimes', 'rarely', 'never']);
    expect(enApproxSentence(7, 'she', 'golf')?.text).toBe('She always plays golf.');
    expect(enApproxSentence(2, 'i', 'masak')?.word).toBe('sometimes');
    expect(enApproxSentence(0, 'i', 'masak')).toBeNull();
  });
});

describe('Hanashishou links', () => {
  // Hanashishou's own allowlist for `back` (src/app/links.ts BACK_PATTERNS, the kala line), copied.
  const BACK_OK = /^#\/kala(\/[A-Za-z0-9_-]{1,40}){0,3}$/;
  it('links carry from, concept and back; Focus links carry mode and topic, lessons target=en; the concept exists', () => {
    const base = 'https://hanashishou.example/';
    expect(enHsUrl(base, EN_HS.future[0], 'future')).toBe(`${base}#/focus/tenses?mode=2&topic=plans&from=katakata&concept=tense-aspect&back=%23%2Fkala%2Fen%2Ffuture`);
    const ids = new Set((conceptsJson as { concepts: Array<{ id: string }> }).concepts.map((c) => c.id));
    expect(EN_HS.often).toEqual([]);
    for (const p of EN_PARTS) {
      expect(ids.has(EN_HS_CONCEPT[p]), p).toBe(true);
      for (const l of EN_HS[p]) {
        const u = new URL(enHsUrl(base, l, p));
        const [path, query] = u.hash.slice(1).split('?');
        const q = new URLSearchParams(query);
        expect(q.get('from')).toBe('katakata');
        expect(q.get('concept')).toBe(EN_HS_CONCEPT[p]);
        expect(q.get('back')).toBe(`#/kala/en/${p}`);
        expect(BACK_OK.test(q.get('back')!)).toBe(true);
        if (l.kind === 'focus') {
          expect(path).toBe(`/focus/${l.pack}`);
          expect(q.get('topic')).toBe(l.topic);
          expect(q.get('mode')).toBe(String(l.band));
          expect((en as Record<string, string>)[`kala.en.hs.focus.${l.topic}`]).toBeTruthy();
        } else if (l.kind === 'lesson') {
          expect(path).toBe(`/focus/lesson/${l.id}`);
          expect(q.get('target')).toBe('en');
        } else {
          expect(path).toBe(`/focus/talk/${l.id}`);
          expect((en as Record<string, string>)[`kala.en.hs.talk.${l.id}`]).toBeTruthy();
        }
      }
    }
  });
});

describe('learner record and report', () => {
  it('state.kala.en loads and merges like the Malay record', () => {
    const a = st.migrate({ ...st.defaultState(), kala: { en: { past: { plays: 2, best: 6, total: 8 } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), kala: { ms: { sudah: { plays: 1, best: 8, total: 8 } }, en: { past: { plays: 1, best: 8, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.kala.en.past.best).toBe(8);
    expect(m.kala.ms.sudah.best).toBe(8);
  });

  it('the report keeps one Sudah & Selalu line and adds the English parts played to it', () => {
    const s = st.migrate({ ...st.defaultState(), kala: { ms: { akan: { plays: 3, best: 7, total: 8 } }, en: { perfect: { plays: 2, best: 6, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html } = buildReportHtml(s, lang, new Date('2026-12-11T09:00:00Z'));
      expect(html.match(/<b>Sudah &amp; Selalu<\/b>/g)).toHaveLength(1);
      expect(html).toContain(`<span lang="en">${EN_PART_TITLE.perfect.replace(/&/g, '&amp;')}</span>`);
      expect(html).toContain(lang === 'ja' ? '英語' : 'English');
    }
    const only = st.migrate({ ...st.defaultState(), kala: { ms: { akan: { plays: 1, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    expect(buildReportHtml(only, 'en', new Date('2026-12-11T09:00:00Z')).html).not.toContain(EN_PART_TITLE.past);
  });
});

describe('interface text', () => {
  it('every kala.en.* key the screens use exists in en and ja', () => {
    const src = readFileSync(new URL('../../src/views/kala-en.ts', import.meta.url), 'utf8');
    const keys = new Set<string>([...src.matchAll(/t\('(kala\.en\.[a-z_.-]+[a-z_-])'/g)].map((m) => m[1]));
    for (const p of EN_PARTS) {
      keys.add(`kala.en.part.${p}`);
      keys.add(`kala.en.hook.${p}.1`);
      keys.add(`kala.en.hook.${p}.2`);
    }
    for (const d of ['read', 'pick', 'build', 'form']) keys.add(`kala.en.q.${d}`);
    keys.add('kala.mark.dayno');
    expect(keys.size).toBeGreaterThan(30);
    for (const k of keys) {
      expect((en as Record<string, string>)[k], k).toBeTruthy();
      expect((ja as Record<string, string>)[k], k).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------- review file

const csv = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);

/** One row per distinct English line, in part and form order: what Sam (and a native reader) checks, Japanese drafts beside. */
function reviewCsv(): string {
  const rows: string[][] = [];
  const seen = new Set<string>();
  const add = (part: string, type: string, line: string, jaText: string) => {
    if (seen.has(line)) return;
    seen.add(line);
    rows.push([part, EN_PART_LEVEL[part as keyof typeof EN_PART_LEVEL] ?? '', type, line, jaText, KALA_EN_JA_REVIEW, '', '']);
  };
  for (const p of EN_PARTS) {
    for (const s of enPartSentences(p)) {
      add(p, `sentence (${s.form}${s.when ? ' ' + s.when : ''})`, s.reading.text, s.ja);
      for (const v of s.reading.variants) add(p, `variant: ${v.label}`, v.text, s.ja);
    }
    if (p === 'often') {
      for (const s of enPartSentences(p)) {
        for (let n = 1; n <= 7; n++) {
          const x = enApproxSentence(n, s.subject, s.act);
          if (x) add(p, `explorer rough word (${n} days a week, not graded)`, x.text, x.ja);
        }
      }
      for (const r of EN_LADDER) add(p, `frequency ladder rung (${r.pct}, approximate, not graded)`, r.word, r.ja);
    }
  }
  const head = ['part', 'level (estimate)', 'type', 'English', 'Japanese (draft)', 'ja_review', 'OK', 'Fix'];
  return '﻿' + [head, ...rows].map((r) => r.map(csv).join(',')).join('\n') + '\n';
}

describe('review file', () => {
  it('docs/review/kala-en-lines.csv lists every generated line (remake: KALA_EN_REVIEW_WRITE=1)', () => {
    const file = new URL('../../docs/review/kala-en-lines.csv', import.meta.url);
    const want = reviewCsv();
    if (process.env.KALA_EN_REVIEW_WRITE) writeFileSync(file, want);
    expect(readFileSync(file, 'utf8')).toBe(want);
  });
});
