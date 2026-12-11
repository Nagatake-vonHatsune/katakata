// Warna & Saiz Level 2 (src/core/sifat.ts, chapters 8 and 15; Sam, 8 Dec 2026, Journal 313–320): the guard (every Malay string
// a Level 2 part can show passes the stage checker at its own chapter, 8 or 15, malaysian-form included, plus the Indonesian list
// and the Kelas-core-rows-only rule), the chapter gates, the truth rule on the new pictures, curated wrong options, «gemuk» kept
// to pictures, the Kelas cards of the approved rows, and the Level 2 records. Level 1 is covered by sifat.test.ts, whose
// fingerprints show it is unchanged.
import { describe, expect, it } from 'vitest';
import { Checker, loadLedger } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import packC15 from '../../content/ms/kelas/c15.json';
import { indonesianForms } from '../../src/core/nombor';
import {
  allExchanges, allForms, ATTR2, claimChapter, claimPool, claimsFor, COLOURS, COMBO_SETS, curatedPicture, decoyWords, explorerPicks, explorerPicture,
  explorerSays, explorerStart, explorerStrings, FEATURES, formsOf, holds, L2_PART_CHAPTER, L2_PARTS, l2Open, LOST, NOUN_COLOURS2, NOUNS2, normal, PAIRS2,
  PART_SOURCES_L2, partClaims, partSentences, pictureFor, questionStrings, readFirstRows, readFirstStrings, round, round2, sentenceQuestion,
  SIFAT_PART_MS, SIFAT_PARTS, sifatItem, sifatLevel2, TONES, tilesOf, trueForms, WORDS2, YANG2_SETS, type Rng, type SifatLevel2, type SifatPart,
} from '../../src/core/sifat';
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
/** The Kelas chapter that places a row: Dunia, Jambatan and «(extension)» places do not count (as in sifat.test.ts). */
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
const forms = (w: string) => ledger.filter((r) => r['Review status'] !== 'Retired' && r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));

interface Shown { text: string; label?: string }
const reading = (out: Shown[], r: { text: string; variants: Array<{ text: string; label: string }> }) => {
  out.push({ text: r.text });
  for (const v of r.variants) out.push({ text: v.text, label: v.label });
};

/** Every Malay string a Level 2 part can show or speak at a level (8 or 15), the explorer's chips included. */
function everyString2(part: SifatPart, level: SifatLevel2): Shown[] {
  const out: Shown[] = [];
  for (const c of partClaims(part, level))
    for (const d of claimPool(part, pictureFor(c), level)) {
      const f = formsOf(d);
      reading(out, f.reading);
      for (const s of f.silent) out.push({ text: s });
    }
  for (const s of partSentences(part, level)) reading(out, s.reading);
  for (const e of allExchanges(level).filter((x) => x.part === part)) {
    out.push({ text: e.question.ms });
    reading(out, e.answer);
    for (const o of e.options) out.push({ text: o });
  }
  for (const s of explorerStrings(part, level)) out.push(s);
  for (const s of readFirstStrings(part, level)) out.push(s);
  for (const r of readFirstRows(part, level)) if (r.wrong) out.push({ text: r.wrong });
  for (const w of decoyWords(part, level)) out.push({ text: w });
  out.push({ text: SIFAT_PART_MS[part].replace('/', ' ') });
  // The Level 2 explorer's chips at this level.
  for (const n of NOUNS2) if (n.ch <= level) out.push({ text: n.ms });
  for (const n of Object.keys(NOUN_COLOURS2)) if (NOUNS2.find((x) => x.id === n)!.ch <= level) for (const c of NOUN_COLOURS2[n]) {
    const C = COLOURS.find((x) => x.id === c)!;
    out.push({ text: C.ms });
    if (C.variant) out.push({ text: C.variant.ms, label: C.variant.label });
  }
  for (const P of PAIRS2) if (P.ch! <= level) for (const a of P.poles) out.push({ text: a.ms });
  if (level >= 15) {
    for (const t of Object.values(TONES)) out.push({ text: `biru ${t.ms}` }, { text: `hijau ${t.ms}` });
    for (const f of Object.values(FEATURES)) out.push({ text: f.ms });
    for (const a of Object.values(ATTR2)) out.push({ text: a.ms });
    out.push({ text: 'berjalur' }, { text: 'lelaki' }, { text: 'perempuan' });
  }
  return out;
}

const chunksAt = (chapter: number) =>
  ledger
    .flatMap((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).filter((m) => m.includes(' ') && (kelasPlaced(r.ID) ?? 99) <= chapter))
    .sort((a, b) => b.length - a.length);
const stripChunks = (text: string, chunks: string[]) => chunks.reduce((t, c) => t.replace(new RegExp(`(^|\\s)${c}(?=\\s|$)`, 'g'), ' '), ` ${text} `).trim();

/** The guard at a chapter: the stage checker (malaysian-form included), the Indonesian list, Kelas core rows only. */
function guard(strings: Shown[], chapter: number): string[] {
  const r = new Checker().inspect(strings.map((s, i) => ({
    unit: 'sifat-ms', chapter, source: `sifat2|${i}`, text: s.text, source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text, kind: 'model',
  })));
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text)) found.push(`indonesian: ${s.text}: ${f}`);
  const chunks = chunksAt(chapter);
  const seen = new Set<string>();
  for (const s of strings)
    for (const w of stripChunks(s.text.toLowerCase().replace(/[.?!,]/g, ''), chunks).split(/\s+/)) {
      if (!w || seen.has(w) || /^\d/.test(w)) continue;
      seen.add(w);
      const rows = forms(w);
      if (rows.length && rows.every((x) => { const ch = kelasPlaced(x.ID); return ch === null || ch > chapter; })) found.push(`not a Kelas row at chapter ${chapter}: ${w}`);
    }
  return found;
}

// ---------------------------------------------------------------- word lists and Kelas cards

describe('Level 2 word lists', () => {
  it('the approved rows have Kelas cards in chapter 15, with their card IDs in the ledger snapshot', () => {
    const want: Record<string, [string, string]> = {
      'L-2035': ['ms-c15-024', 'tua'], 'L-2036': ['ms-c15-025', 'muda'], 'L-2037': ['ms-c15-026', 'gemuk'], 'L-2038': ['ms-c15-027', 'kurus'],
      'L-2039': ['ms-c15-028', 'gelap'], 'L-0504': ['ms-c15-029', 'beg'], 'L-0567': ['ms-c15-030', 'meja'],
    };
    const cards = (packC15 as { cards: Array<{ id: string; term: string; chapter: number; note: string; note_ja?: string }> }).cards;
    for (const [lid, [cid, term]] of Object.entries(want)) {
      const c = cards.find((x) => x.id === cid)!;
      expect(c?.term, cid).toBe(term);
      expect(c.chapter).toBe(15);
      expect(byId.get(lid)!['Kata-Kata (card IDs)'].split(',').map((x) => x.trim())).toContain(cid);
      expect(kelasPlaced(lid), lid).toBeLessThanOrEqual(15);
    }
    const gemuk = cards.find((x) => x.id === 'ms-c15-026')!;
    expect(gemuk.note).toMatch(/never say it to or about someone who is there/);
    expect(gemuk.note_ja).toBeTruthy();
    expect((packC15 as { ja_review: string }).ja_review).toBe('pending');
  });

  it('every Level 2 noun, pair word and extra word is a Kelas row placed at its chapter or earlier', () => {
    for (const n of NOUNS2) for (const id of n.ledger) {
      expect(kelasPlaced(id), `${n.id} ${id}`).not.toBeNull();
      expect(kelasPlaced(id)!, `${n.id} ${id}`).toBeLessThanOrEqual(n.ch);
    }
    for (const P of PAIRS2) for (const a of P.poles) {
      expect(kelasPlaced(a.ledger), `${a.ms} ${a.ledger}`).not.toBeNull();
      expect(kelasPlaced(a.ledger)!, `${a.ms}`).toBeLessThanOrEqual(P.ch!);
    }
    for (const [w, x] of Object.entries(WORDS2)) for (const id of x.ledger) expect(kelasPlaced(id) ?? 99, `${w} ${id}`).toBeLessThanOrEqual(x.ch);
    for (const t of Object.values(TONES)) expect(kelasPlaced(t.ledger), t.ms).toBe(15);
    for (const f of Object.values(FEATURES)) for (const id of f.ledger) expect(kelasPlaced(id) ?? 99, `${f.ms} ${id}`).toBeLessThanOrEqual(15);
    // «pakai» (L-0563) is placed at chapter 15 since Sam's decision of 9 Dec (Journal 326), beside «memakai» (L-1271).
    expect(forms('pakai').some((r) => kelasPlaced(r.ID) === 15)).toBe(true);
  });

  it('four parts, warna, saiz and susunan from chapter 8 and «yang» from chapter 15; each names Guru points that exist', async () => {
    expect(L2_PARTS).toEqual(['warna', 'saiz', 'susunan', 'yang']);
    expect(L2_PART_CHAPTER).toEqual({ warna: 8, saiz: 8, susunan: 8, yang: 15 });
    expect([sifatLevel2(5), sifatLevel2(7), sifatLevel2(8), sifatLevel2(14), sifatLevel2(15), sifatLevel2(30)]).toEqual([null, null, 8, 8, 15, 15]);
    expect(l2Open('yang', 8)).toBe(false);
    expect(l2Open('rasa', 15)).toBe(false);
    const guru = { 8: (await import('../../content/guru/ms/c08.json')).default, 15: (await import('../../content/guru/ms/c15.json')).default } as Record<number, { grammar: { points: Array<{ id: string }> } }>;
    const frames = new Set((packC15 as { frames: Array<{ id: string }> }).frames.map((f) => f.id));
    for (const [p, byLevel] of Object.entries(PART_SOURCES_L2))
      for (const [lv, src] of Object.entries(byLevel!)) {
        for (const id of src.points) expect(guru[Number(lv)].grammar.points.some((x) => x.id === id), `${p}@${lv} ${id}`).toBe(true);
        for (const f of src.frames) expect(frames.has(f), `${p}@${lv} ${f}`).toBe(true);
      }
  });
});

// ---------------------------------------------------------------- the guard

describe('the Level 2 guard', () => {
  for (const part of L2_PARTS)
    for (const level of [8, 15] as SifatLevel2[]) {
      if (!l2Open(part, level)) continue;
      it(`every Malay string of «${SIFAT_PART_MS[part]}» Level 2 at chapter ${level} passes the stage checker at chapter ${level}`, () => {
        const strings = everyString2(part, level);
        const unique = new Set(strings.map((s) => s.text));
        console.log(`sifat L2 guard ${part} (chapter ${level}): ${unique.size} distinct Malay strings`);
        expect(unique.size).toBeGreaterThan(20);
        expect(guard(strings, level)).toEqual([]);
      }, 180_000);
    }

  it('the chapter 15 strings are exactly what chapter 8 does not allow; chapter 8 strings never use a chapter 15 word', () => {
    for (const part of L2_PARTS.filter((p) => l2Open(p, 8))) {
      const eight = new Set(everyString2(part, 8).map((x) => x.text));
      const late = everyString2(part, 15).filter((x) => !eight.has(x.text));
      expect(late.length, part).toBeGreaterThan(5);
      expect(guard(late, 8).length, part).toBeGreaterThan(0);
    }
    for (const text of ['Lelaki ini tua.', 'Baju ini biru gelap.', 'Beg ini berwarna hitam.', 'Dia memakai kasut putih.', 'Beg yang ada zip.'])
      expect(guard([{ text }], 8).length, text).toBeGreaterThan(0);
  }, 180_000);

  it('the guard is complete: every string a Level 2 round shows is in the enumerated set', () => {
    const rng = seeded(52);
    for (const level of [8, 15] as SifatLevel2[])
      for (const p of L2_PARTS.filter((x) => l2Open(x, level))) {
        const strings = everyString2(p, level);
        const known = new Set(strings.map((s) => s.text));
        const tiles = new Set(strings.flatMap((s) => tilesOf(s.text).map((x) => x.toLowerCase())));
        for (let k = 0; k < 80; k++)
          for (const q of round2(p, rng, 8, level)) {
            for (const t of q.blocks ?? []) expect(tiles.has(t.toLowerCase()), `${p}@${level} tile: ${t}`).toBe(true);
            for (const s of questionStrings(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}@${level}: ${s}`).toBe(true);
          }
      }
  }, 180_000);

  it('«oren» and «jingga» are always shown together; «gemuk» is only ever said of a picture, never to «awak», never asked, never a «yang» choice', () => {
    for (const p of L2_PARTS) {
      const all = everyString2(p, 15);
      for (const s of all) expect(/\bawak\b/i.test(s.text) && /\bgemuk\b/i.test(s.text), s.text).toBe(false);
      for (const e of allExchanges(15).filter((x) => x.part === p)) {
        expect(/gemuk|kurus/.test(e.question.ms), e.question.ms).toBe(false);
        expect([e.answer.text, ...e.options].some((x) => /gemuk|kurus/.test(x)), e.question.ms).toBe(false);
      }
      for (const s of partSentences(p, 15)) if (/\b(oren|jingga)\b/.test(s.reading.text)) {
        const all2 = [s.reading.text, ...s.reading.variants.map((v) => v.text)].join(' ');
        expect(/\boren\b/.test(all2) && /\bjingga\b/.test(all2), s.reading.text).toBe(true);
      }
    }
    for (const S of YANG2_SETS) for (const a of S.items) expect(['gemuk', 'kurus']).not.toContain(a);
  }, 180_000);
});

// ---------------------------------------------------------------- truth, rounds and wrong options

describe('Level 2 truth and rounds', () => {
  it('every sentence the explorer says is true of the picture; it starts on the chapter 8 (or 15) example', () => {
    for (const level of [8, 15] as SifatLevel2[])
      for (const p of L2_PARTS.filter((x) => l2Open(x, level))) {
        const picks = explorerPicks(p, level);
        expect(picks.length, `${p}@${level}`).toBeGreaterThan(3);
        for (const pick of picks) {
          const pic = explorerPicture(pick);
          const e = explorerSays(p, pick, level);
          for (const s of [e.main, ...e.also]) {
            expect(holds(s.claim, pic), `${p} ${s.reading.text}`).toBe(true);
            expect(claimChapter(s.claim), `${p}@${level} ${s.reading.text}`).toBeLessThanOrEqual(level);
          }
        }
        expect(explorerPicks(p, level).map((x) => JSON.stringify(x))).toContain(JSON.stringify(explorerStart(p, level)));
      }
  });

  it('a claim holds on its own picture; the other colour, the other tone, the other feature and the other tick never do', () => {
    for (const level of [8, 15] as SifatLevel2[])
      for (const p of L2_PARTS) for (const c of partClaims(p, level)) expect(holds(c, pictureFor(c)), JSON.stringify(c)).toBe(true);
    expect(holds({ rel: 'shade', noun: 'baju', base: 'biru', tone: 'gelap', ref: 'ini' }, { kind: 'shade', noun: 'baju', base: 'biru', dark: 0, mark: 1 })).toBe(false);
    expect(holds({ rel: 'lost', noun: 'beg', colour: 'hitam', feature: 'zip' }, { kind: 'lost', noun: 'beg', colour: 'hitam', feature: 'tali' })).toBe(false);
    expect(holds({ rel: 'yang2', noun: 'beg', items: ['zip', 'nozip'], attr: 'zip' }, { kind: 'pick2', noun: 'beg', items: ['zip', 'nozip'], pick: 1 })).toBe(false);
    expect(holds({ rel: 'wear', item: 'cermin', neg: true }, { kind: 'person', sex: 'lelaki', shirt: 'biru', shoes: 'hitam', glasses: true })).toBe(false);
    expect(holds({ rel: 'wear', item: 'baju', colour: 'biru' }, { kind: 'person', sex: 'lelaki', shirt: 'biru', stripes: true, shoes: 'hitam' })).toBe(false);
    const S = COMBO_SETS[0];
    expect(holds({ rel: 'combo', noun: S.noun, pair: S.pair, colours: S.colours, colour: S.colours[0], pole: 0, ref: 'ini' }, { kind: 'combo', noun: S.noun, pair: S.pair, colours: S.colours, mark: 0 })).toBe(true);
    expect(holds({ rel: 'combo', noun: S.noun, pair: S.pair, colours: S.colours, colour: S.colours[1], pole: 0, ref: 'ini' }, { kind: 'combo', noun: S.noun, pair: S.pair, colours: S.colours, mark: 0 })).toBe(false);
  });

  it('rounds of 8 with exactly one true option; level 8 has no chapter 15 item; level 15 gives half of each round (all of «yang») to chapter 15', () => {
    const rng = seeded(31);
    for (let k = 0; k < 40; k++)
      for (const level of [8, 15] as SifatLevel2[])
        for (const p of SIFAT_PARTS) {
          const qs = round2(p, rng, 8, level);
          if (!l2Open(p, level)) { expect(qs, `${p}@${level}`).toEqual([]); continue; }
          expect(qs.length, `${p}@${level}`).toBe(8);
          expect(round(p, rng, 8, level).length).toBe(8);
          for (const q of qs) {
            expect([8, 15]).toContain(q.ch);
            if (level === 8) expect(q.ch, `${p}@8 ${q.reading.text}`).toBe(8);
            expect(sifatItem(q), q.reading.text).toMatch(new RegExp(`^sifat:ms2:${p}:`));
            if (q.dir === 'read' || q.dir === 'pick') expect(q.options.filter((o) => (o.kind === 'ms' ? trueForms(p, q.shown, level).has(normal(o.text)) : holds(sentenceClaim(q), o))).length, `${p} ${q.reading.text}`).toBe(1);
          }
          if (level === 15) expect(qs.filter((q) => q.ch === 15).length, p).toBe(p === 'yang' ? 8 : 4);
        }
  });

  it('read: every wrong sentence comes from the curated pool and is false of the picture; pick: every wrong picture is curated and false', () => {
    const rng = seeded(13);
    for (const level of [8, 15] as SifatLevel2[])
      for (const p of L2_PARTS.filter((x) => l2Open(x, level))) {
        for (const c of claimsFor(p, 'read', level)) {
          const s = partSentences(p, level).find((x) => JSON.stringify(x.claim) === JSON.stringify(c))!;
          const q = sentenceQuestion(s, 'read', rng, level);
          const pool = new Set(claimPool(p, q.shown, level).flatMap(allForms).map(normal));
          q.options.forEach((o, i) => {
            if (i === q.answer || o.kind !== 'ms') return;
            expect(pool.has(normal(o.text)), `${p}@${level}: «${s.reading.text}» offered «${o.text}»`).toBe(true);
            expect(trueForms(p, q.shown, level).has(normal(o.text)), `${p}: «${o.text}» is true of the picture`).toBe(false);
          });
        }
        for (const c of claimsFor(p, 'pick', level)) {
          const s = partSentences(p, level).find((x) => JSON.stringify(x.claim) === JSON.stringify(c))!;
          const q = sentenceQuestion(s, 'pick', rng, level);
          q.options.forEach((o, i) => {
            if (i === q.answer) return;
            const label = `${p}@${level}: «${s.reading.text}» offered ${JSON.stringify(o)}`;
            expect(curatedPicture(o), label).toBe(true);
            expect(holds(s.claim, o), label).toBe(false);
            // A chapter 8 sentence never gets a chapter 15 picture.
            if (claimChapter(s.claim) === 8) expect(['shade', 'person', 'lost', 'pick2'].includes(o.kind), label).toBe(false);
          });
        }
      }
  }, 180_000);

  it('no implausible thing is offered: things only in colours they come in; a lost thing only with its own features', () => {
    for (const p of L2_PARTS)
      for (const c of partClaims(p, 15))
        for (const d of claimPool(p, pictureFor(c), 15)) {
          if ((d.rel === 'colour' || d.rel === 'phrase') && d.colour && NOUN_COLOURS2[d.noun]) expect(NOUN_COLOURS2[d.noun], JSON.stringify(d)).toContain(d.colour);
          if (d.rel === 'lost') expect(LOST[d.noun].features, JSON.stringify(d)).toContain(d.feature);
        }
  });

  it('Read-first rows: every example is true of its own picture; chapter 15 rows only at 15, each marked with its chapter', () => {
    for (const level of [8, 15] as SifatLevel2[])
      for (const p of L2_PARTS) {
        const rows = readFirstRows(p, level);
        if (!l2Open(p, level)) { expect(rows).toEqual([]); continue; }
        expect(rows.length, `${p}@${level}`).toBeGreaterThan(1);
        for (const r of rows) {
          expect(holds(r.example, pictureFor(r.example)), r.form).toBe(true);
          expect(r.ch, r.form).toBe(claimChapter(r.example));
          expect(r.ch!, r.form).toBeLessThanOrEqual(level);
          if (r.versus) expect(holds(r.versus.example, pictureFor(r.versus.example))).toBe(true);
          if (typeof r.use === 'string') { expect((en as Record<string, string>)[r.use], r.use).toBeTruthy(); expect((ja as Record<string, string>)[r.use], r.use).toBeTruthy(); }
        }
      }
  });
});

/** The claim a pick question's sentence states (its right picture's claim). */
function sentenceClaim(q: ReturnType<typeof round2>[number]) {
  return partSentences(q.part, 15).find((s) => s.reading.text === q.reading.text)!.claim;
}

// ---------------------------------------------------------------- records, report, interface

describe('Level 2 records and interface', () => {
  it('migrate() fills state.sifat2 apart from state.sifat; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.sifat2;
    expect(st.migrate(old).sifat2).toEqual({});
    const a = st.migrate({ ...st.defaultState(), sifat: { ms: { warna: { plays: 5, best: 7, total: 8 } } }, sifat2: { ms: { warna: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), sifat2: { ms: { warna: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, yang: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.sifat2.ms.warna).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.sifat2.ms.yang.best).toBe(5);
    expect(m.sifat.ms.warna).toEqual({ plays: 5, best: 7, total: 8 });
  });

  it('the progress report keeps one Warna & Saiz line, naming both levels once a Level 2 round was played', () => {
    const one = st.migrate({ ...st.defaultState(), sifat: { ms: { warna: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    expect(buildReportHtml(one, 'en', new Date('2026-12-09T09:00:00Z')).html).not.toContain('Level 2');
    const both = st.migrate({ ...st.defaultState(), sifat: { ms: { warna: { plays: 3, best: 7, total: 8 } } }, sifat2: { ms: { yang: { plays: 2, best: 6, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(both, lang, new Date('2026-12-09T09:00:00Z'));
      expect(html.match(/<b>Warna &amp; Saiz<\/b>/g)).toHaveLength(1);
      const line = html.split('\n').find((l) => l.includes('<b>Warna &amp; Saiz</b>'))!;
      expect(line).toContain(lang === 'en' ? 'Level 1' : 'レベル1');
      expect(line).toContain(lang === 'en' ? 'Level 2' : 'レベル2');
      expect(line).toContain('<span lang="ms" class="ms">Warna</span>');
      expect(line).toContain('<span lang="ms" class="ms">Yang / Atau</span>');
      expect(report.sifat2).toEqual({ ms: { yang: { plays: 2, best: 6, total: 8 } } });
    }
  });

  it('every Level 2 key the screens ask for exists in en and ja', () => {
    const need = [
      'sifat.level', 'sifat.level2', 'sifat.lead2', 'sifat.babn', 'sifat.locked', 'sifat.drill_button2', 'rep.level',
      ...L2_PARTS.flatMap((p) => [`sifat.part2.${p}`, `sifat.explore_hint2.${p}`, `sifat.hook2.${p}.1`, `sifat.hook2.${p}.2`, `sifat.rf2.note.${p}`]),
      ...PAIRS2.map((P) => `sifat.rf.saiz2.${P.id}`),
      'sifat.note.combo', 'sifat.note.shade', 'sifat.note.memakai', 'sifat.note.lost', 'sifat.note.yang2', 'sifat.note.yang2person', 'sifat.note.gemuk',
      'sifat.mode.shade', 'sifat.mode.lost', 'sifat.mode.combo', 'sifat.mode.wear', 'sifat.feature', 'sifat.base', 'sifat.sex', 'sifat.shirt', 'sifat.shoes',
      'sifat.glasses', 'sifat.glasses.yes', 'sifat.glasses.no', 'sifat.slot.feature', 'sifat.slot.person',
    ];
    for (const k of need) {
      expect((en as Record<string, string>)[k], k).toBeTruthy();
      expect((ja as Record<string, string>)[k], k).toBeTruthy();
    }
    // Every note key a Level 2 explorer picture names exists.
    for (const p of L2_PARTS) for (const pick of explorerPicks(p, 15)) {
      const n = explorerSays(p, pick, 15).note;
      if (n) expect((en as Record<string, string>)[n], n).toBeTruthy();
    }
  });
});

// ---------------------------------------------------------------- the follow-up of 9 Dec 2026 (Sam, Journal 325 to 333)

describe('Level 2 follow-up: pakai, seluar, topi, rambut, cerah, kotak, «biru tua»', () => {
  const cards = (packC15 as { cards: Array<{ id: string; term: string; chapter: number; pos: string; gloss_en: string; gloss_ja: string; note: string; note_ja?: string }> }).cards;
  const card = (id: string) => cards.find((x) => x.id === id)!;

  it('six new Kelas cards (ms-c15-031 to 036) in the ledger snapshot, each with a Japanese draft; tua and gelap carry «biru tua»', () => {
    const want: Record<string, [string, string]> = {
      'L-0563': ['ms-c15-031', 'pakai'], 'L-0501': ['ms-c15-032', 'seluar'], 'L-0503': ['ms-c15-033', 'topi'],
      'L-0927': ['ms-c15-034', 'rambut'], 'L-0432': ['ms-c15-035', 'cerah'], 'L-0359': ['ms-c15-036', 'kotak'],
    };
    for (const [lid, [cid, term]] of Object.entries(want)) {
      const c = card(cid);
      expect(c?.term, cid).toBe(term);
      expect(c.chapter).toBe(15);
      expect(c.note_ja, cid).toBeTruthy();
      const row = byId.get(lid)!;
      expect(row['Kata-Kata (card IDs)'].split(',').map((x) => x.trim()), lid).toContain(cid);
      expect(row['Action (open)'], lid).toBe(''); // cleared 10 Dec 2026 (Journal 344, 345): the cards exist
      expect(kelasPlaced(lid), lid).toBeLessThanOrEqual(15);
    }
    // The card of a word that has two uses teaches only the new one; the Dunia and counter cards stay where they were.
    expect(byId.get('L-0359')!['Kata-Kata (card IDs)']).toContain('ms-c08-020');
    expect(card('ms-c15-036')).toMatchObject({ pos: 'noun', gloss_en: 'box (noun)' });
    expect(card('ms-c15-035').gloss_en).toBe('bright (of colours: biru cerah)');
    expect(card('ms-c15-031').note).toMatch(/everyday form of «memakai»[^.]*both are correct/);
    expect(card('ms-c15-020').note).not.toMatch(/not a class card/);
    expect(card('ms-c15-024').gloss_en).toBe(byId.get('L-2035')!['Meaning (EN)']);
    expect(card('ms-c15-024').note).toMatch(/biru tua = dark blue, the same as biru gelap/);
    expect(card('ms-c15-024').note_ja).toMatch(/biru tua = 濃い青/);
    expect(card('ms-c15-028').note).toMatch(/also biru tua/);
    // The weather sense of cerah stays its Dunia card; the card here is the colour sense and says «biru cerah» is not «muda».
    expect(card('ms-c15-035').note).toMatch(/biru muda, above, is light blue/);
    expect((packC15 as { ja_review: string }).ja_review).toBe('pending');
  });

  it('«biru gelap» and «biru tua» are two equal forms of a dark shade, always shown together; «muda» has no equal form and «cerah» is never a variant', () => {
    expect(TONES.gelap.alt).toEqual({ ms: 'tua', ledger: 'L-2035' });
    expect(TONES.muda.alt).toBeUndefined();
    let dark = 0;
    for (const p of L2_PARTS) {
      for (const s of partSentences(p, 15)) {
        const r = s.reading;
        if (/\b(biru|hijau) gelap\b/.test(r.text)) {
          dark++;
          expect(r.variants.map((v) => v.text), r.text).toEqual([r.text.replace(' gelap.', ' tua.')]);
          expect(r.variants[0].label).toBe('also');
        }
        expect(/\b(biru|hijau) tua\b/.test(r.text), `the model is «gelap»: ${r.text}`).toBe(false);
        if (/\bmuda\b/.test(r.text)) expect(r.variants.length, r.text).toBe(0);
      }
      for (const e of allExchanges(15).filter((x) => x.part === p)) {
        if (/^(Biru|Hijau) gelap\.$/.test(e.answer.text)) expect(e.answer.variants.map((v) => v.text)).toEqual([e.answer.text.replace('gelap', 'tua')]);
        expect([e.answer.text, ...e.options].some((x) => /\b(biru|hijau) tua\b/i.test(x)), `«tua» is a right form, never an option: ${e.answer.text}`).toBe(false);
      }
    }
    expect(dark).toBeGreaterThanOrEqual(8);
    // «cerah» only as an «also said» line (the shade note and the «muda» Read-first row), never in a sentence the drill generates.
    for (const p of L2_PARTS) for (const s of everyString2(p, 15)) expect(/\bcerah\b/.test(s.text), s.text).toBe(false);
    for (const L of [en, ja] as Array<Record<string, string>>) {
      expect(L['sifat.rf.warna2.muda']).toMatch(/biru cerah/);
      expect(L['sifat.note.shade']).toMatch(/biru cerah/);
      expect(L['sifat.rf.warna2.shade']).toMatch(/tua/);
    }
    // A build accepts «tua» for a dark picture and never for a light one.
    const dk = { rel: 'shade', noun: 'baju', base: 'biru', tone: 'gelap', ref: 'ini' } as const;
    const lt = { rel: 'shade', noun: 'baju', base: 'biru', tone: 'muda', ref: 'ini' } as const;
    expect([...trueForms('warna', pictureFor(dk), 15)]).toEqual(expect.arrayContaining(['baju ini biru gelap', 'baju ini biru tua']));
    expect([...trueForms('warna', pictureFor(lt), 15)]).not.toContain('baju ini biru tua');
    // The Read-first card shows both dark forms on one row.
    const rows = readFirstRows('warna', 15);
    expect(rows.some((r) => /gelap.*tua/.test(r.form))).toBe(true);
  });

  it('«memakai» is the model answer and «pakai» its everyday form: both shown, both accepted, never an option', () => {
    for (const c of readWear()) {
      const r = formsOf(c).reading;
      expect(r.text).toMatch(/memakai/);
      expect(r.variants).toEqual([{ text: r.text.replace('memakai', 'pakai'), label: 'everyday' }]);
      expect(allForms(c)).toEqual(expect.arrayContaining([r.text, r.text.replace('memakai', 'pakai')]));
      expect(trueForms('susunan', pictureFor(c), 15).has(normal(r.text.replace('memakai', 'pakai'))), r.text).toBe(true);
    }
    for (const e of allExchanges(15)) if (e.question.ms === 'Dia memakai apa?') {
      expect(e.answer.text).toMatch(/memakai/);
      expect([e.answer.text, ...e.options].some((x) => /\bpakai\b/.test(x)), e.answer.text).toBe(false);
    }
    expect(guard([{ text: 'Dia pakai topi merah.' }, { text: 'Dia tidak pakai cermin mata.' }], 15)).toEqual([]);
  });

  it('topi, seluar and rambut: people with a hat, trousers and long or short hair; each sentence is true of its picture and only of it', () => {
    const all = new Set(everyString2('susunan', 15).map((s) => s.text));
    for (const text of ['Dia memakai topi merah.', 'Dia pakai topi merah.', 'Dia memakai seluar hitam.', 'Dia pakai seluar hitam.', 'Rambut dia panjang.', 'Rambut dia pendek.']) expect(all.has(text), text).toBe(true);
    for (const colour of ['merah', 'biru', 'putih', 'hitam']) expect(holds({ rel: 'wear', item: 'topi', colour }, pictureFor({ rel: 'wear', item: 'topi', colour }))).toBe(true);
    expect(holds({ rel: 'wear', item: 'topi', colour: 'merah' }, pictureFor({ rel: 'wear', item: 'topi', colour: 'biru' }))).toBe(false);
    expect(holds({ rel: 'wear', item: 'seluar', colour: 'hitam' }, pictureFor({ rel: 'wear', item: 'baju', colour: 'biru' }))).toBe(false);
    // A person drawn with no hat or trousers is never said to wear one.
    expect(holds({ rel: 'wear', item: 'topi', colour: 'merah' }, { kind: 'person', sex: 'lelaki', shirt: 'biru', shoes: 'hitam' })).toBe(false);
    // Hair follows the picture: a woman long and a man short unless the picture says otherwise; neither claim is about the other.
    expect(holds({ rel: 'hair', len: 'panjang' }, { kind: 'person', sex: 'perempuan', shirt: 'biru', shoes: 'hitam' })).toBe(true);
    expect(holds({ rel: 'hair', len: 'panjang' }, { kind: 'person', sex: 'lelaki', shirt: 'biru', shoes: 'hitam' })).toBe(false);
    expect(holds({ rel: 'hair', len: 'panjang' }, { kind: 'person', sex: 'lelaki', shirt: 'biru', shoes: 'hitam', hair: 'panjang' })).toBe(true);
    expect(holds({ rel: 'hair', len: 'pendek' }, { kind: 'person', sex: 'perempuan', shirt: 'biru', shoes: 'hitam', hair: 'pendek' })).toBe(true);
    // The explorer offers each of them, and every line it says is true (checked by the explorer test above).
    const picks = explorerPicks('susunan', 15) as Array<{ kind: string; hat?: string; trousers?: string; hair?: string; sex?: string }>;
    expect(picks.filter((x) => x.hat).length).toBe(8);
    expect(picks.filter((x) => x.trousers).length).toBe(8);
    expect(picks.filter((x) => x.hair).length).toBe(4);
    expect(picks.filter((x) => x.kind === 'person' && x.hair === 'panjang' && x.sex === 'lelaki').length).toBe(1);
    // «Rambut dia panjang.» is placed by chapter 5 («panjang»), «rambut» by chapter 15; a chapter 8 round never shows them.
    expect(everyString2('susunan', 8).some((s) => /rambut|topi|seluar/.test(s.text))).toBe(false);
    expect(readFirstRows('susunan', 15).some((r) => r.example.rel === 'hair')).toBe(true);
  });

  it('kotak (the noun, Ch15): «Kotak itu besar.» and «Saya mencari kotak yang besar.» at chapter 15 only; the counter and the Level 1 weight pair are unchanged', () => {
    const saiz = new Set(everyString2('saiz', 15).map((s) => s.text));
    for (const text of ['Kotak ini besar.', 'Kotak itu besar.', 'Kotak itu kecil.']) expect(saiz.has(text), text).toBe(true);
    expect(new Set(everyString2('yang', 15).map((s) => s.text)).has('Saya mencari kotak yang besar.')).toBe(true);
    for (const p of L2_PARTS.filter((x) => l2Open(x, 8))) expect(everyString2(p, 8).some((s) => /\bkotak\b/.test(s.text)), p).toBe(false);
    expect(NOUNS2.find((n) => n.id === 'kotak')).toMatchObject({ ledger: ['L-0359'], ch: 15 });
    expect(PAIRS2.find((P) => P.id === 'besar15')!.nouns).toContain('kotak');
    expect(YANG2_SETS.some((S) => S.noun === 'kotak')).toBe(true);
    expect(holds({ rel: 'size', pair: 'besar15', noun: 'kotak', pole: 0, ref: 'itu' }, pictureFor({ rel: 'size', pair: 'besar15', noun: 'kotak', pole: 0, ref: 'itu' }))).toBe(true);
    // A box is never given a colour or a feature it does not have in the drill.
    expect(NOUN_COLOURS2.kotak).toBeUndefined();
    expect(LOST.kotak).toBeUndefined();
  });
});

/** Every «memakai» claim of the drill (shirts, shoes, trousers, hats, glasses, stripes). */
function readWear() {
  return partClaims('susunan', 15).filter((c): c is Extract<typeof c, { rel: 'wear' }> => c.rel === 'wear');
}
