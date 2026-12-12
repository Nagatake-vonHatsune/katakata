// Sebab & Kalau Level 2 (src/core/sambung2.ts, chapter 14, A2): the word lists against the ledger, the guard (every Malay string a
// Level 2 part can show passes the stage checker at chapter 14, malaysian-form included, Kelas core rows only, and fails at
// chapter 13), the truth rule (an option is right exactly when its claim holds for the picture), curated wrong options, the
// rounds, the Level 2 records and the report. Level 1 is covered by sambung.test.ts (its review file shows it did not change).
import { describe, expect, it } from 'vitest';
import { Checker, loadLedger } from '../../tools/stage-rules.mjs';
import guruC14 from '../../content/guru/ms/c14.json';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';
import { loadKataKata } from '../../tools/concepts-check.mjs';
import { resolvePointer } from '../../src/core/pointers.mjs';
import packC14 from '../../content/ms/kelas/c14.json';
import { accepted, indonesianForms } from '../../src/core/nombor';
import { ACTS, actOf, PART_CHAPTER, SAMBUNG_PARTS, tilesOf, type Rng, type SambungPart, type SambungShown } from '../../src/core/sambung';
import {
  allExchanges2, allForms2, claimPool2, allSentences2, CAUSES2, chipStrings2, claimReading2, curatedPicture2, decoyWords2, explorerItems2, explorerSays2, explorerStrings2, holds2,
  L2_PART_CHAPTER, L2_PARTS, l2Open, PART_SOURCES2, partClaims2, partSentences2, pictureFor2, PURPOSES, round2, SAMBUNG_L2_CHAPTER, SAMBUNG_PART_MS2, sambungItem2,
  sambungLevel2, sentenceQuestion2, type Claim2, questionStrings2, TRIPLES2, tripleOk, trueForms2, WHILE_PAIRS, WORDS2,
} from '../../src/core/sambung2';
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

const ledger = loadLedger() as Array<Record<string, string>>;
const byId = new Map(ledger.map((r) => [r.ID, r]));
const NOTE = /(?:moved from|reviewed in|reused|was|waits for)\s+Ch\s*\d+/gi;
/** The Kelas chapter that places a row: Dunia, Jambatan and «(extension)» places do not count (as in kala2.test.ts). */
const kelasPlaced = (id: string): number | null => {
  const place = byId.get(id)?.['Kata-Kata place'] ?? '';
  if (/^retired/i.test(place.trim())) return null;
  const found = place
    .replace(NOTE, '')
    .split(';')
    .filter((part) => !/^\s*(Dunia|Jambatan)/i.test(part))
    .flatMap((part) => [...part.matchAll(/Ch\s*(\d+)(\s*\(extension\))?/gi)].filter((m) => !m[2]).map((m) => Number(m[1])));
  return found.length ? Math.min(...found) : null;
};
const rowsOf = (w: string) => ledger.filter((r) => r['Review status'] !== 'Retired' && r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));
const coreChapter = (w: string): number | null => {
  const chs = rowsOf(w).map((r) => kelasPlaced(r.ID)).filter((c): c is number => c !== null);
  return chs.length ? Math.min(...chs) : null;
};

interface Shown { text: string; label?: string }

/** Every Malay string one Level 2 part can show or speak: sentences, wrong options, build forms, replies, tiles and the explorer. */
function everyString2(part: SambungPart): Shown[] {
  const out: Shown[] = [];
  const reading = (r: { text: string; variants: Array<{ text: string; label: string }> }) => {
    out.push({ text: r.text });
    for (const v of r.variants) out.push({ text: v.text, label: v.label });
  };
  const pictures = new Map(partClaims2(part).map((c) => [JSON.stringify(pictureFor2(c)), pictureFor2(c)]));
  const pool = new Map<string, Claim2>();
  for (const shown of pictures.values()) for (const d of claimPool2(part, shown)) pool.set(JSON.stringify(d), d);
  {
    for (const d of pool.values()) {
      reading(claimReading2(d));
      for (const f of allForms2(d)) out.push({ text: f });
    }
  }
  for (const e of allExchanges2().filter((x) => x.part === part)) {
    out.push({ text: e.question.ms });
    for (const o of e.options) out.push({ text: o });
    reading(e.answer);
  }
  for (const w of decoyWords2(part)) out.push({ text: w });
  for (const s of explorerStrings2(part)) out.push({ text: s });
  return out;
}
const allStrings2 = (): Shown[] => [...L2_PARTS.flatMap(everyString2), ...chipStrings2().map((text) => ({ text }))];

function guard(strings: Shown[], chapter: number): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({
    unit: 'sambung-ms2', chapter, source: `sambung2|${i}`, text: s.text,
    source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text, kind: 'model',
  }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text)) found.push(`indonesian: ${s.text}: ${f}`);
  return found;
}
function coreOnly(strings: Shown[], chapter: number): string[] {
  const bad = new Set<string>();
  for (const s of strings)
    for (const w of s.text.toLowerCase().replace(/[.?!,/…]/g, ' ').replace(/surat khabar/g, 'surat').replace(/kereta api/g, 'kereta_api').replace(/walau bagaimanapun/g, 'walau_bagaimanapun').split(/\s+/).filter(Boolean)) {
      const c = coreChapter(w.replace('_', ' '));
      if (c === null || c > chapter) bad.add(`${w} (${c ?? 'no core row'}) in «${s.text}»`);
    }
  return [...bad];
}
const norm = (t: string) => t.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');

describe('Level 2 levels and word lists', () => {
  it('Level 2 opens at chapter 14 for every part', () => {
    expect(sambungLevel2(13)).toBeNull();
    expect([14, 15, 30].map(sambungLevel2)).toEqual([14, 14, 14]);
    expect(SAMBUNG_L2_CHAPTER).toBe(14);
    expect(L2_PARTS).toEqual(SAMBUNG_PARTS);
    for (const p of SAMBUNG_PARTS) {
      expect(L2_PART_CHAPTER[p]).toBe(14);
      expect(l2Open(p, 13)).toBe(false);
      expect(l2Open(p, 14)).toBe(true);
      expect(partSentences2(p).length, p).toBeGreaterThan(10);
      expect(SAMBUNG_PART_MS2[p]).toBeTruthy();
    }
  });

  it('every grammar word and Level 2 phrase is its ledger rows, Kelas core, placed at chapter 14 or earlier', () => {
    for (const [w, ids] of Object.entries(WORDS2))
      for (const id of ids) {
        const r = byId.get(id);
        expect(r, `${w} ${id}`).toBeTruthy();
        expect(r!.Malay.toLowerCase().split('/').map((x) => x.trim()), id).toContain(w);
        expect(kelasPlaced(id), `${w} ${id}`).not.toBeNull();
        expect(kelasPlaced(id)!, `${w} ${id}`).toBeLessThanOrEqual(14);
      }
    // The linkers themselves are chapter 14 rows (not earlier): the level is where Kelas teaches them.
    for (const w of ['sambil', 'supaya', 'walaupun', 'mula-mula', 'akhirnya', 'jika', 'jadi', 'namun', 'seterusnya', 'oleh itu']) expect(coreChapter(w), w).toBe(14);
    const phrase = (ms: string, ids: string[], label: string) => {
      const parts = ids.map((id) => byId.get(id)!.Malay.toLowerCase().split('/').map((x) => x.trim()).find((m) => ms.toLowerCase().includes(m)) ?? `? ${id}`);
      expect(parts.join(' '), label).toBe(ms.toLowerCase());
      for (const id of ids) expect(kelasPlaced(id)!, `${label} ${id}`).toBeLessThanOrEqual(14);
    };
    for (const a of ACTS.filter((x) => x.chapter > 7)) phrase(a.clause, a.ledger, a.id);
    for (const P of PURPOSES) {
      phrase(P.act.ms, P.act.ledger, P.id);
      phrase(P.goal.ms, P.goal.ledger, `${P.id} goal`);
    }
  });

  it('the Level 2 activities stay out of Level 1 (their chapter is past every Level 1 part)', () => {
    const maxL1 = Math.max(...Object.values(PART_CHAPTER));
    for (const id of new Set(WHILE_PAIRS.flatMap((p) => [p.a, p.b]))) if (!['makan'].includes(id)) expect(actOf(id).chapter, id).toBeGreaterThan(maxL1);
  });

  it('words left out really are Dunia-only, later or missing (the report lists them)', () => {
    // The frames' own «hujan» and «cuaca» (f01, f04) are no Kelas core rows: Level 2 keeps to the reasons it has.
    expect(coreChapter('hujan')).toBeNull();
    expect(coreChapter('cuaca')).toBeNull();
  });

  it('each part drills the Guru points and frames it names, and they exist in chapter 14', () => {
    const points = new Set((guruC14 as { grammar: { points: Array<{ id: string }> } }).grammar.points.map((p) => p.id));
    const frames = new Set(JSON.stringify(packC14).match(/ms-c14-f\d+/g) ?? []);
    for (const p of SAMBUNG_PARTS) {
      for (const id of PART_SOURCES2[p].points) expect(points.has(id), id).toBe(true);
      for (const id of PART_SOURCES2[p].frames) expect(frames.has(id), id).toBe(true);
    }
  });

  it('the chapter 14 examples come out of the generators word for word', () => {
    const texts = new Set(allSentences2().flatMap((s) => accepted(s.reading)));
    for (const t of [
      'Dia makan sambil membaca surat khabar.', 'Saya bangun awal supaya saya tidak lambat.', 'Mula-mula saya bangun, kemudian saya mandi, akhirnya saya makan.',
      'Saya lambat, jadi saya naik teksi.', 'Kalau penat, saya berehat.', 'Jika penat, saya berehat.', 'Walaupun pedas, mi ini sedap.',
    ]) expect(texts.has(t), t).toBe(true);
  });
});

describe('the Level 2 guard', () => {
  it('every Level 2 Malay string passes the stage checker at chapter 14 and the Malaysian-form checks, Kelas core rows only', () => {
    const all = allStrings2();
    const unique = new Set(all.map((s) => s.text));
    console.log(`sambung Level 2 guard: ${unique.size} distinct Malay strings at chapter 14`);
    expect(unique.size).toBeGreaterThan(300);
    expect(guard(all, 14)).toEqual([]);
    expect(coreOnly(all, 14)).toEqual([]);
  }, 120_000);

  it('negative control: every chapter 14 sentence fails at chapter 13; the order lines beside «sambil» fail a chapter before their verb', () => {
    for (const s of allSentences2()) {
      const t = accepted(s.reading).map((text) => ({ text }));
      const label = s.reading.text;
      expect(guard(t, s.ch - 1).length + coreOnly(t, s.ch - 1).length, label).toBeGreaterThan(0);
      // A chapter 14 line shows a chapter 14 linker (in the line or its labelled wording); the others are its wrong options.
      if (s.ch === 14) expect(/\b(sambil|supaya|walaupun|mula-mula|jika|jadi|oleh itu|namun|seterusnya|akhirnya)\b/i.test(t.map((x) => x.text).join(' ')), label).toBe(true);
      else expect(['order', 'cause'], label).toContain(s.claim.rel);
    }
  }, 120_000);

  it('the guard is complete: every string a Level 2 round shows is in the enumerated set', () => {
    const strings = allStrings2();
    const known = new Set(strings.map((s) => s.text));
    const knownWords = new Set(strings.flatMap((s) => s.text.toLowerCase().replace(/[.?!,]/g, '').split(/\s+/)));
    const rng = seeded(42);
    for (const p of L2_PARTS)
      for (let k = 0; k < 60; k++)
        for (const q of round2(p, rng)) {
          for (const t of q.blocks ?? []) for (const w of t.toLowerCase().split(/\s+/)) expect(knownWords.has(w), `${p} tile: ${t}`).toBe(true);
          for (const s of questionStrings2(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}: ${s}`).toBe(true);
        }
  });
});

describe('the truth rule', () => {
  it('a claim holds on its own picture; «sambil» never holds on steps in order, nor «kemudian» on two things at once', () => {
    for (const p of L2_PARTS)
      for (const c of partClaims2(p)) {
        expect(holds2(c, pictureFor2(c)), JSON.stringify(c)).toBe(true);
        expect(curatedPicture2(p, pictureFor2(c)), JSON.stringify(c)).toBe(true);
      }
    expect(holds2({ rel: 'while', subj: 'saya', a: 'makan', b: 'baca' }, { kind: 'seq', acts: ['makan', 'baca'] })).toBe(false);
    expect(holds2({ rel: 'order', subj: 'saya', a: 'makan', b: 'baca', form: 'kemudian' }, { kind: 'both', acts: ['makan', 'baca'] })).toBe(false);
    // A goal is not a reason: «supaya» holds on the 🎯 picture only, «kerana» on the 💡 picture only.
    expect(holds2({ rel: 'purpose', subj: 'saya', id: 'teksi' }, { kind: 'cause', reason: 'lambat', out: 'teksi' })).toBe(false);
    expect(holds2({ rel: 'cause', subj: 'saya', reason: 'lambat', out: 'teksi' }, { kind: 'purpose', id: 'teksi' })).toBe(false);
  });

  it('every three-step day is a day someone has; a wrong order is never drawn', () => {
    for (const t of TRIPLES2) expect(tripleOk(t), t.join(' ')).toBe(true);
    expect(tripleOk(['mandi', 'bangun', 'makan'])).toBe(false);
    expect(tripleOk(['turun', 'keretaapi', 'kaki'])).toBe(false);
  });
});

describe('Level 2 rounds', () => {
  it('8 questions per part; exactly one option is true; build tiles hold the sentence; replies where the part has one', () => {
    const rng = seeded(7);
    for (const p of L2_PARTS)
      for (let k = 0; k < 40; k++) {
        const qs = round2(p, rng);
        expect(qs.length, p).toBe(8);
        for (const q of qs) {
          expect(q.level).toBe(14);
          expect(q.ch).toBe(14);
          if (q.dir === 'build') {
            expect(q.blocks!.length).toBe(q.tilesAnswer!.length + 2);
            for (const t of q.tilesAnswer!) expect(q.blocks).toContain(t);
            expect(q.accept).toContain(norm(q.reading.text));
            continue;
          }
          const truth = (o: SambungShown) => {
            if (q.dir === 'read') return trueForms2(p, q.shown).has(norm((o as { text: string }).text));
            if (q.dir === 'pick') return accepted(q.reading).some((t) => trueForms2(p, o).has(norm(t)));
            return o.kind === 'ms' && o.text === q.reading.text;
          };
          const trues = q.options.filter(truth);
          expect(trues.length, `${p} ${q.dir} ${q.reading.text}: ${JSON.stringify(q.options)}`).toBe(1);
          expect(q.options[q.answer]).toEqual(trues[0]);
          expect(q.options.length).toBeGreaterThanOrEqual(3);
        }
        expect(qs.some((q) => q.dir === 'reply')).toBe(['sebelum', 'sebab', 'kalau'].includes(p));
      }
  });

  it('every claim of every part can be asked as read, pick and build', () => {
    const rng = seeded(3);
    for (const p of L2_PARTS)
      for (const s of partSentences2(p))
        for (const dir of ['read', 'pick', 'build'] as const) {
          const q = sentenceQuestion2(s, dir, rng);
          if (dir !== 'build') expect(q.options.length, `${p} ${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
          // Wrong options are curated pictures of the part (pick) and false of the picture (read).
          if (dir === 'pick') q.options.forEach((o) => expect(curatedPicture2(p, o), JSON.stringify(o)).toBe(true));
          if (dir === 'read') q.options.forEach((o, i) => i !== q.answer && expect(trueForms2(p, q.shown).has(norm((o as { text: string }).text))).toBe(false));
        }
  });

  it('a build is right when it says anything true of the picture: «walaupun» front or back, «tetapi», «jadi» or «kerana», «kalau» or «jika»', () => {
    const accept = (p: SambungPart, shown: SambungShown) => trueForms2(p, shown, 'saya');
    const t = (p: SambungPart, shown: SambungShown, s: string) => expect(accept(p, shown).has(norm(s)), s).toBe(true);
    t('tetapi', { kind: 'eval', thing: 'mi', props: ['sedap', 'pedas'] }, 'Mi ini sedap walaupun pedas.');
    t('tetapi', { kind: 'eval', thing: 'mi', props: ['sedap', 'pedas'] }, 'Walaupun pedas, mi ini sedap.');
    t('tetapi', { kind: 'eval', thing: 'mi', props: ['sedap', 'pedas'] }, 'Mi ini pedas, tetapi sedap.');
    t('sebab', { kind: 'cause', reason: 'lambat', out: 'teksi' }, 'Saya naik teksi kerana saya lambat.');
    t('sebab', { kind: 'cause', reason: 'lambat', out: 'teksi' }, 'Saya lambat. Oleh itu, saya naik teksi.');
    t('kalau', { kind: 'fork', rule: 'penat', map: [0, 1] }, 'Saya berehat kalau penat.');
    t('sebelum', { kind: 'both', acts: ['makan', 'baca'] }, 'Saya membaca surat khabar sambil makan.');
    expect(accept('sebab', { kind: 'purpose', id: 'teksi' }).has(norm('Saya naik teksi kerana saya lambat.'))).toBe(false);
  });

  it('«tetapi» is the decoy beside «walaupun» (no «tetapi» in the second half)', () => {
    const rng = seeded(11);
    for (const s of partSentences2('tetapi').filter((x) => /walaupun/i.test(x.reading.text)).slice(0, 10)) {
      const q = sentenceQuestion2(s, 'build', rng);
      expect(q.blocks).toContain('tetapi');
    }
  });

  it('replies: exactly one option is right, and the right one says what the cue picture shows (a goal 🎯 or a reason 💡)', () => {
    for (const e of allExchanges2()) {
      expect(new Set(e.options).size, e.question.ms).toBe(e.options.length);
      expect(e.options.length).toBeGreaterThanOrEqual(3);
      expect(e.options).toContain(e.answer.text);
      if (e.cue.kind === 'purpose') expect(e.answer.text).toMatch(/^Supaya /);
      if (e.cue.kind === 'cause') expect(e.answer.text).toMatch(/^Sebab /);
    }
  });

  it('every sentence has an English and a Japanese meaning (Japanese is a draft)', () => {
    for (const s of allSentences2()) {
      expect(s.en, s.reading.text).toMatch(/^[A-Z].*\.$/);
      expect(s.ja, s.reading.text).toMatch(/。$/);
      expect(`${s.en} ${s.ja}`).not.toMatch(/undefined|\{/);
    }
    for (const e of allExchanges2()) expect(`${e.question.en} ${e.question.ja} ${e.answerMeaning.en} ${e.answerMeaning.ja}`).not.toMatch(/undefined/);
    const said = (t: string) => allSentences2().find((s) => s.reading.text === t)!;
    expect(said('Dia makan sambil membaca surat khabar.').en).toBe('He/she eats while reading the newspaper.');
    expect(said('Saya bangun awal supaya saya tidak lambat.').en).toBe("I get up early so that I'm not late.");
    expect(said('Walaupun pedas, mi ini sedap.').en).toBe("Although these noodles are spicy, they're tasty.");
  });

  it('the mistake-log item ID is kept apart from Level 1 (sambung:ms2:)', () => {
    const q = round2('sebelum', seeded(1))[0];
    expect(sambungItem2(q)).toMatch(/^sambung:ms2:sebelum:/);
  });

  it('every build tile is a word of its sentence', () => {
    for (const s of allSentences2()) expect(tilesOf(s.reading.text).join(' ').toLowerCase().replace(/[.?!,]/g, ''), s.reading.text).toBe(norm(s.reading.text));
  });
});

describe('the Level 2 explorer', () => {
  it('every item has its sentence true of its picture, and everything it lists beside it is true too', () => {
    for (const p of L2_PARTS) {
      const items = explorerItems2(p);
      expect(items.length, p).toBeGreaterThan(3);
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
      for (const it2 of items) {
        const e = explorerSays2(p, it2.id);
        const shown = pictureFor2(it2.claim);
        expect(holds2(e.main.claim, shown)).toBe(true);
        for (const a of e.also) expect(holds2(a.claim, shown), a.reading.text).toBe(true);
      }
    }
  });

  it('the reason pictures and the goal pictures are all there', () => {
    expect(explorerItems2('sebab').length).toBe(CAUSES2.length + PURPOSES.length);
  });
});

describe('Level 2 records and report', () => {
  it('migrate() fills state.sambung2 apart from state.sambung; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.sambung2;
    expect(st.migrate(old).sambung2).toEqual({});
    const a = st.migrate({ ...st.defaultState(), sambung: { ms: { sebab: { plays: 5, best: 7, total: 8 } } }, sambung2: { ms: { sebab: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), sambung2: { ms: { sebab: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, kalau: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.sambung2.ms.sebab).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.sambung2.ms.kalau.best).toBe(5);
    expect(m.sambung.ms.sebab).toEqual({ plays: 5, best: 7, total: 8 });
  });

  it('the progress report keeps one Sebab & Kalau line, naming both levels once a Level 2 round was played', () => {
    const one = st.migrate({ ...st.defaultState(), sambung: { ms: { sebab: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    expect(buildReportHtml(one, 'en', new Date('2026-12-11T09:00:00Z')).html).not.toContain('Level 2');
    const both = st.migrate({ ...st.defaultState(), sambung: { ms: { sebab: { plays: 3, best: 7, total: 8 } } }, sambung2: { ms: { kalau: { plays: 2, best: 6, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(both, lang, new Date('2026-12-11T09:00:00Z'));
      expect(html.match(/<b>Sebab &amp; Kalau<\/b>/g)).toHaveLength(1);
      const line = html.split('\n').find((l) => l.includes('<b>Sebab &amp; Kalau</b>'))!;
      expect(line).toContain(lang === 'en' ? 'Level 1' : 'レベル1');
      expect(line).toContain(lang === 'en' ? 'Level 2' : 'レベル2');
      expect(line).toContain(`<span lang="ms" class="ms">${SAMBUNG_PART_MS2.kalau}</span>`);
      expect(report.sambung2).toEqual({ ms: { kalau: { plays: 2, best: 6, total: 8 } } });
    }
  });
});

describe('interface text and links', () => {
  it('every sambung2.* key exists in en and ja; the Malay interface text passes the Malaysian-form check', () => {
    const e = Object.keys(en).filter((k) => k.startsWith('sambung2.'));
    expect(e.length).toBeGreaterThan(20);
    const j = new Set(Object.keys(ja));
    expect(e.filter((k) => !j.has(k))).toEqual([]);
    const m = Object.keys(msUi).filter((k) => k.startsWith('sambung2.'));
    const r = new Checker().inspect(m.map((k, i) => ({ unit: 'sambung2-ui', chapter: null, source: `ui|${i}`, text: (msUi as Record<string, string>)[k], kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
  });

  it('every Malay example in the Level 2 interface text and the Guru drill links is a sentence the drill accepts', () => {
    const all = new Set<string>();
    for (const s of allSentences2()) for (const t of accepted(s.reading)) all.add(t);
    const quoted = (txt: string) => [...txt.matchAll(/«([^»]+[.?!])»/g)].map((x) => x[1]);
    const said = [
      ...Object.entries(en).filter(([k]) => k.startsWith('sambung2.hook.')).flatMap(([, v]) => [...v.matchAll(/(?:Saya|Dia|Mi|Walaupun|Jika|Mula-mula)[^=()]*?[.](?=\s|$)/g)].map((x) => x[0].trim())),
      ...guruC14.grammar.points.flatMap((p) => ((p as { drills?: Array<{ label: { en: string; ms: string } }> }).drills ?? []).flatMap((d) => [...quoted(d.label.en), d.label.ms + '.'])),
    ];
    expect(said.length).toBeGreaterThan(8);
    expect(said.filter((x) => !all.has(x))).toEqual([]);
  });

  it('#/sambung/ms/<part>/2 resolves for every part; the Guru links sit at chapter 14', () => {
    const kk = loadKataKata([]);
    for (const p of L2_PARTS) {
      expect(kk.sambungL2Parts.get(p)).toBe(14);
      expect(resolvePointer(`#/sambung/ms/${p}/2`, 'ms', kk, null)).toEqual([]);
    }
    expect(resolvePointer('#/sambung/ms/sebab/3', 'ms', kk, null)).not.toEqual([]);
  });
});
