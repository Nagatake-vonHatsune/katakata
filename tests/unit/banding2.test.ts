// Lebih & Paling Level 2 (src/core/banding2.ts, chapter 16, A2): the word lists against the ledger, the guard (every Malay
// string a Level 2 part can show passes the stage checker at chapter 16, malaysian-form included, Kelas core rows only), the
// negative controls (the accident lines fail at chapter 15, the age lines at chapter 14, the distance lines at chapter 6), the
// truth rule (an option is right exactly when its claim holds for the picture), the two ter-, the rounds, the explorer, the
// Level 2 records and the report. Level 1 is covered by banding.test.ts (its review file shows it did not change).
import { describe, expect, it } from 'vitest';
import { Checker, isExtensionPlace, loadLedger, placedChapter } from '../../tools/stage-rules.mjs';
import guruC16 from '../../content/guru/ms/c16.json';
import packC16 from '../../content/ms/kelas/c16.json';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';
import { loadKataKata } from '../../tools/concepts-check.mjs';
import { resolvePointer } from '../../src/core/pointers.mjs';
import { accepted, indonesianForms } from '../../src/core/nombor';
import {
  ADJS, ADJS2, buildMatches, claimReading, explorerStrings, SCENES, SCENES_ORDER, trueClaims, type BandingQuestion, type BandingShown, type Rng,
} from '../../src/core/banding';
import {
  allExchanges2, allOops, allSentences2, BANDING_L2_CHAPTER, BANDING_PART_MS2, bandingItem2, bandingLevel2, claimPool2, DECOY_WORDS2,
  explorerItems2, explorerSays2, explorerStart2, explorerStrings2, holds2, L2_PART_CHAPTER, L2_PARTS, L2_SCENES, l2Open, oopsReading, PART_SOURCES2,
  partClaims2, partSentences2, pictureFor2, questionStrings2, round2, sentenceQuestion2, siapa, terExamplePicture, terExamples, terKind, TILES2, WORDS2,
  type BandingPart2, type Shown2,
} from '../../src/core/banding2';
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

const CH = BANDING_L2_CHAPTER;
const ledger = loadLedger() as Array<Record<string, string>>;
const byId = new Map(ledger.map((r) => [r.ID, r]));
const corePlaced = (id: string) => {
  const r = byId.get(id)!;
  return isExtensionPlace(r['Kata-Kata place']) ? null : placedChapter(r['Kata-Kata place']);
};
const rowsOf = (w: string) => ledger.filter((r) => r['Review status'] !== 'Retired' && r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));
const coreChapter = (w: string): number | null => {
  const chs = rowsOf(w).map((r) => corePlaced(r.ID)).filter((c): c is number => c !== null);
  return chs.length ? Math.min(...chs) : null;
};

interface Shown { text: string; label?: string }

/** Every Malay string Level 2 can show or speak: sentences, wrong options, replies, tiles, the explorer and its chips. */
function everyString2(): Shown[] {
  const out: Shown[] = [];
  const reading = (r: { text: string; variants: Array<{ text: string; label: string }> }) => {
    out.push({ text: r.text });
    for (const v of r.variants) out.push({ text: v.text, label: v.label });
  };
  for (const s of allSentences2()) reading(s.reading);
  for (const t of claimPool2()) out.push({ text: t });
  for (const e of allExchanges2()) {
    out.push({ text: e.question.ms });
    for (const o of e.options) out.push({ text: o });
    reading(e.answer);
  }
  for (const s of explorerStrings2()) out.push({ text: s });
  for (const w of DECOY_WORDS2) out.push({ text: w });
  for (const w of TILES2.names ?? []) out.push({ text: w });
  for (const p of L2_PARTS) out.push({ text: BANDING_PART_MS2[p] });
  // The explorer's chips: the adjectives, the ter- words, the item names.
  for (const a of Object.values(ADJS2)) out.push({ text: a.ms }, ...(a.eq ? [{ text: a.eq.ms }] : []));
  for (const w of ['termurah', 'terbesar', 'terbaik', 'terdekat', 'terjauh', 'tertua', 'termuda', 'tertinggal', 'terlupa', 'terlepas', 'tertumpah', 'siapa']) out.push({ text: w });
  for (const sc of L2_SCENES) for (const i of SCENES[sc].items) out.push({ text: i.ms });
  return out;
}

/** Multi-word core rows placed at chapter 16 or earlier («beg tangan», «kereta api»): a word inside one is that row's. */
const CHUNKS = ledger
  .flatMap((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).filter((m) => m.includes(' ') && (corePlaced(r.ID) ?? 99) <= CH))
  .sort((a, b) => b.length - a.length);
const stripChunks = (text: string) => CHUNKS.reduce((t, c) => t.replace(new RegExp(`(^|\\s)${c}(?=\\s|$)`, 'g'), ' '), ` ${text} `).trim();

/** The guard: the stage checker at a chapter (every check, malaysian-form included), the Indonesian list, and core rows only. */
function guard(strings: Shown[], chapter: number): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({
    unit: 'banding-ms2', chapter, source: `banding2|${i}`, text: s.text, source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text, kind: 'model',
  }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text)) found.push(`indonesian: ${s.text}: ${f}`);
  const seen = new Set<string>();
  for (const s of strings)
    for (const w of stripChunks(s.text.toLowerCase().replace(/[.?!,]/g, '')).split(/\s+/)) {
      if (!w || seen.has(w)) continue;
      seen.add(w);
      const rows = rowsOf(w);
      if (rows.length && rows.every((x) => { const ch = corePlaced(x.ID); return ch === null || ch > chapter; })) found.push(`not core at chapter ${chapter}: ${w}`);
    }
  return found;
}

const norm = (t: string) => t.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
/** Every wording true of a picture (bars: every true comparison; an accident: its own sentence). */
function trueTexts(shown: Shown2): Set<string> {
  if (shown.kind === 'oops') return new Set(accepted(oopsReading(shown.oops)).map(norm));
  if (shown.kind !== 'bars') return new Set();
  return new Set(trueClaims(shown).flatMap((c) => accepted(claimReading(c))).map(norm));
}

describe('Level 2 levels and word lists', () => {
  it('Level 2 opens at chapter 16 for its five parts; kurang and sangat have none', () => {
    expect(bandingLevel2(15)).toBeNull();
    expect([16, 17, 30].map(bandingLevel2)).toEqual([16, 16, 16]);
    expect(L2_PARTS).toEqual(['lebih', 'sama', 'paling', 'mana', 'ter']);
    for (const p of L2_PARTS) {
      expect(L2_PART_CHAPTER[p]).toBe(16);
      expect(l2Open(p, null)).toBe(false);
      expect(l2Open(p, 16)).toBe(true);
      expect(partSentences2(p).length, p).toBeGreaterThan(10);
    }
    expect(l2Open('kurang', 16)).toBe(false);
    expect(l2Open('sangat', 16)).toBe(false);
  });

  it('Level 1 is untouched: its scenes and adjectives have none of the Level 2 words', () => {
    for (const sc of L2_SCENES) expect(SCENES_ORDER).not.toContain(sc);
    for (const a of Object.keys(ADJS2)) expect(Object.keys(ADJS)).not.toContain(a);
    const l1 = new Set(explorerStrings().flatMap((s) => norm(s).split(' ')));
    for (const w of ['dekat', 'jauh', 'tua', 'muda', 'umur', 'siapa', 'tertinggal']) expect(l1.has(w), w).toBe(false);
  });

  it('every grammar word, adjective and item is its ledger row, Kelas core, placed at chapter 16 or earlier', () => {
    const ids: Array<[string, string]> = [
      ...Object.entries(WORDS2).flatMap(([w, list]) => list.map((id) => [id, w] as [string, string])),
      ...Object.values(ADJS2).flatMap((a) => [[a.ledger, a.ms] as [string, string], ...(a.eq ? [[a.eq.ledger, a.eq.ms] as [string, string]] : [])]),
      ...L2_SCENES.flatMap((sc) => SCENES[sc].items.flatMap((i) => i.ledger.map((id) => [id, sc === 'jarak' ? i.ms : ''] as [string, string]))),
    ];
    for (const [id, word] of ids) {
      const row = byId.get(id);
      expect(row, id).toBeTruthy();
      expect(row!['Review status']).not.toBe('Retired');
      if (word) expect(row!.Malay.toLowerCase().split('/').map((x) => x.trim()), `${word} ${id}`).toContain(word.toLowerCase());
      const ch = corePlaced(id);
      expect(ch, `${id} ${row!.Malay} ${row!['Kata-Kata place']}`).not.toBeNull();
      expect(ch!, `${word} ${id}`).toBeLessThanOrEqual(CH);
    }
    // The accident verbs are chapter 16 rows (not earlier): the level is where Kelas teaches them; tua and muda are chapter 15's.
    for (const w of ['tertinggal', 'terlupa', 'terlepas', 'tertumpah']) expect(coreChapter(w), w).toBe(16);
    for (const w of ['tua', 'muda']) expect(coreChapter(w), w).toBe(15);
  });

  it('the eight words Sam added on 12 Dec 2026 are core rows by chapter 16 (bas through «bas / teksi»; telefon and lupa were already primed by Dunia scenes)', () => {
    for (const w of ['terdekat', 'terjauh', 'tertua', 'termuda', 'sebaya']) expect(coreChapter(w), w).toBe(16);
    expect(coreChapter('bas')).toBe(7);
    expect(coreChapter('telefon')).toBe(7);
    expect(coreChapter('lupa')).toBe(4);
  });

  it('each part drills the Guru points and frames it names, and they exist', () => {
    const points = new Set<string>();
    for (const c of ['06', '07', '16']) for (const p of (require(`../../content/guru/ms/c${c}.json`) as { grammar: { points: Array<{ id: string }> } }).grammar.points) points.add(p.id);
    const frames = new Set([...JSON.stringify(packC16).matchAll(/ms-c16-f\d+/g)].map((m) => m[0]));
    for (const p of L2_PARTS) {
      for (const id of PART_SOURCES2[p].points) expect(points.has(id), id).toBe(true);
      for (const id of PART_SOURCES2[p].frames.filter((f) => f.startsWith('ms-c16'))) expect(frames.has(id), id).toBe(true);
    }
  });
});

describe('the Level 2 guard', () => {
  it('every Level 2 Malay string passes the stage checker at chapter 16 and the Malaysian-form checks, Kelas core rows only', () => {
    const all = everyString2();
    const unique = new Set(all.map((s) => s.text));
    console.log(`banding Level 2 guard: ${unique.size} distinct Malay strings at chapter ${CH}`);
    expect(unique.size).toBeGreaterThan(300);
    expect(guard(all, CH)).toEqual([]);
  }, 120_000);

  it('negative control: accident lines fail at chapter 15, age lines at chapter 14, distance lines at chapter 6', () => {
    for (const s of allSentences2()) {
      const t = accepted(s.reading).map((text) => ({ text }));
      const label = s.reading.text;
      if (s.claim.rel === 'oops') expect(guard(t, 15).length, label).toBeGreaterThan(0);
      else if ('scene' in s.claim && s.claim.scene === 'umur' && /\b(tua|muda)\b/.test(label)) expect(guard(t, 14).length, label).toBeGreaterThan(0);
      else if ('scene' in s.claim && s.claim.scene === 'jarak') expect(guard(t, 6).length, label).toBeGreaterThan(0);
    }
  }, 120_000);

  it('the only ter- words are the «most» words (chapter 6, and terdekat, terjauh, tertua, termuda of chapter 16) and the four accidents', () => {
    const words = new Set(everyString2().flatMap((s) => norm(s.text).split(' ')));
    expect([...words].filter((w) => /^ter[a-z]{3,}$/.test(w)).sort()).toEqual(['terbaik', 'terbesar', 'terdekat', 'terjauh', 'terlepas', 'terlupa', 'termuda', 'termurah', 'tertinggal', 'tertua', 'tertumpah']);
  });

  it('the guard is complete: every string a Level 2 round shows is in the enumerated set', () => {
    const strings = everyString2();
    const known = new Set(strings.map((s) => s.text));
    const knownWords = new Set(strings.flatMap((s) => norm(s.text).split(' ')));
    const rng = seeded(42);
    for (const p of L2_PARTS)
      for (let k = 0; k < 60; k++)
        for (const q of round2(p, rng)) {
          for (const t of q.blocks ?? []) for (const w of norm(t).split(' ')) expect(knownWords.has(w), `${p} tile: ${t}`).toBe(true);
          for (const s of questionStrings2(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}: ${s}`).toBe(true);
        }
  });
});

describe('the truth rule and the two ter-', () => {
  it('a claim holds on its own picture; an accident never holds on bars, nor a comparison on an accident', () => {
    const rng = seeded(5);
    for (const p of L2_PARTS)
      for (const c of partClaims2(p)) {
        const shown = pictureFor2(c, rng);
        expect(holds2(c, shown), JSON.stringify(c)).toBe(true);
        if (c.rel === 'oops') expect(holds2(c, { kind: 'bars', scene: 'sewa', items: ['kondo-A', 'kondo-B'], values: [1400, 2000] })).toBe(false);
        else expect(holds2(c, { kind: 'oops', oops: { what: 'lupa' } })).toBe(false);
      }
    // Every accident is its own picture: «tertinggal kunci di rumah» is false of the key left at the office.
    for (const a of allOops()) for (const b of allOops()) expect(holds2({ rel: 'oops', oops: a }, { kind: 'oops', oops: b })).toBe(JSON.stringify(a) === JSON.stringify(b));
  });

  it('the «ter» part sorts the two kinds: every claim is a whole «most» word or an accident', () => {
    for (const c of partClaims2('ter')) expect(terKind(c), JSON.stringify(c)).not.toBeNull();
    const kinds = partClaims2('ter').map(terKind);
    expect(kinds.filter((k) => k === 'most').length).toBeGreaterThan(5);
    expect(kinds.filter((k) => k === 'oops').length).toBe(allOops().length);
    const texts = new Set(allSentences2().flatMap((s) => accepted(s.reading)));
    for (const t of ['Saya tertinggal dompet di rumah.', 'Saya terlepas kereta api.', 'Maaf, saya terlupa nama awak.', 'Kopi tertumpah di meja.', 'Kondo C termurah.',
      'Saya tertinggal telefon di rumah.', 'Saya terlepas bas.', 'Maaf, saya lupa nama awak.', 'Encik Rahman tertua.', 'Hospital terjauh.'])
      expect(texts.has(t), t).toBe(true);
  });

  it('the ter examples are true of their pictures and interleave the two kinds', () => {
    const exs = terExamples();
    expect(exs.length).toBeGreaterThanOrEqual(6);
    for (const ex of exs) expect(holds2(ex.claim, terExamplePicture(ex)), ex.id).toBe(true);
    expect(exs.map((e) => e.kind).slice(0, 4)).toEqual(['most', 'oops', 'most', 'oops']);
  });

  it('people are asked with «Siapa», places and things with «Yang mana»', () => {
    expect(siapa('Yang mana lebih tua?')).toBe('Siapa lebih tua?');
    expect(siapa('Encik Rahman atau Puan Aini, yang mana lebih tua?')).toBe('Siapa lebih tua, Encik Rahman atau Puan Aini?');
    for (const e of allExchanges2()) {
      const people = /Encik|Cik|Puan/.test(e.question.ms) || /\b(tua|muda|umur)\b/.test(e.question.ms);
      if (e.part === 'mana' && /\?$/.test(e.question.ms) && !/sama/.test(e.question.ms)) {
        if (people) expect(e.question.ms, e.question.ms).not.toMatch(/[Yy]ang mana/);
        else expect(e.question.ms, e.question.ms).not.toMatch(/^Siapa/);
      }
    }
  });

  it('the same age is «sama umur», never «sama tua» or «sama muda»', () => {
    const all = everyString2().map((s) => s.text);
    expect(all.filter((t) => /sama (tua|muda)/.test(t))).toEqual([]);
    expect(all.some((t) => /sama umur dengan/.test(t))).toBe(true);
  });
});

describe('Level 2 rounds', () => {
  it('8 questions per part; exactly one option is true; build tiles hold the sentence; «ter» has no reply step', () => {
    const rng = seeded(7);
    for (const p of L2_PARTS)
      for (let k = 0; k < 40; k++) {
        const qs = round2(p, rng);
        expect(qs.length, p).toBe(8);
        for (const q of qs) {
          expect(q.level).toBe(16);
          if (q.dir === 'build') {
            expect(q.blocks!.length).toBeGreaterThan(q.tilesAnswer!.length);
            for (const t of q.tilesAnswer!) expect(q.blocks).toContain(t);
            expect(buildMatches(q as unknown as BandingQuestion, q.tilesAnswer!), q.reading.text).toBe(true);
            continue;
          }
          const truth = (o: Shown2) => {
            if (q.dir === 'read') return o.kind === 'ms' && trueTexts(q.shown).has(norm(o.text));
            if (q.dir === 'pick') return accepted(q.reading).some((t) => trueTexts(o).has(norm(t)));
            return o.kind === 'ms' && o.text === q.reading.text;
          };
          const trues = q.options.filter(truth);
          expect(trues.length, `${p} ${q.dir} ${q.reading.text}: ${JSON.stringify(q.options)} on ${JSON.stringify(q.shown)}`).toBe(1);
          expect(q.options[q.answer]).toEqual(trues[0]);
          expect(q.options.length).toBeGreaterThanOrEqual(3);
        }
        expect(qs.some((q) => q.dir === 'reply')).toBe(p !== 'ter');
      }
  });

  it('every claim of every part can be asked as read, pick and build', () => {
    const rng = seeded(3);
    for (const p of L2_PARTS)
      for (const s of partSentences2(p))
        for (const dir of ['read', 'pick', 'build'] as const) {
          const q = sentenceQuestion2(s, dir, rng);
          if (dir !== 'build') expect(q.options.length, `${p} ${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
        }
  });

  it('in the «ter» part, a wrong option is the other kind of ter- or another accident, never a second true one', () => {
    const rng = seeded(11);
    let mixed = 0;
    for (let k = 0; k < 200; k++)
      for (const q of round2('ter', rng)) {
        if (q.dir === 'build') continue;
        const kinds = new Set(q.options.map((o) => (o.kind === 'oops' ? 'oops' : o.kind === 'ms' && /^(Saya|Maaf|Kopi|Teh)/.test(o.text) ? 'oops' : 'most')));
        if (kinds.size === 2) mixed++;
      }
    expect(mixed).toBeGreaterThan(500);
  });

  it('replies: exactly one option is right, and the right one is the answer', () => {
    for (const e of allExchanges2()) {
      expect(new Set(e.options).size, e.question.ms).toBe(e.options.length);
      expect(e.options.length).toBeGreaterThanOrEqual(2);
      expect(e.options).toContain(e.answer.text);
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
    expect(said('Saya tertinggal dompet di rumah.').en).toBe('I left my wallet at home by accident.');
    expect(said('Encik Tanaka sama umur dengan Puan Aini.').en).toBe('Mr Tanaka is the same age as Mrs Aini.');
  });

  it('the mistake-log item ID is kept apart from Level 1 (banding:ms2:)', () => {
    const q = round2('ter', seeded(1))[0];
    expect(bandingItem2(q)).toMatch(/^banding:ms2:ter:/);
  });
});

describe('the Level 2 explorer', () => {
  it('its sentence and everything listed beside it are true of the bars, for every order of the bars', () => {
    for (const p of L2_PARTS.filter((x) => x !== 'ter'))
      for (const sc of L2_SCENES) {
        const ids = explorerItems2(p, sc);
        const start = explorerStart2(p, sc);
        expect(start.length).toBe(ids.length);
        for (const v of [start, [...start].reverse()]) {
          const shown: BandingShown = { kind: 'bars', scene: sc, items: ids, values: v };
          for (const a of SCENES[sc].adjs) {
            const e = explorerSays2(p, shown, a.ms);
            for (const x of [...(e.main ? [e.main] : []), ...e.also]) expect(holds2(x.claim, shown), `${p} ${x.reading.text} ${v}`).toBe(true);
            if (e.ask && sc === 'umur') expect(e.ask.ms).toMatch(/^Siapa/);
          }
        }
      }
  });
});

describe('Level 2 records and report', () => {
  it('migrate() fills state.banding2 apart from state.banding; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.banding2;
    expect(st.migrate(old).banding2).toEqual({});
    const a = st.migrate({ ...st.defaultState(), banding: { ms: { lebih: { plays: 5, best: 7, total: 8 } } }, banding2: { ms: { ter: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), banding2: { ms: { ter: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, sama: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.banding2.ms.ter).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.banding2.ms.sama.best).toBe(5);
    expect(m.banding.ms.lebih).toEqual({ plays: 5, best: 7, total: 8 });
  });

  it('the progress report keeps one Lebih & Paling line, naming both levels once a Level 2 round was played', () => {
    const one = st.migrate({ ...st.defaultState(), banding: { ms: { lebih: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    const line1 = buildReportHtml(one, 'en', new Date('2026-12-11T09:00:00Z')).html.split('\n').find((l) => l.includes('<b>Lebih &amp; Paling</b>'))!;
    expect(line1).not.toContain('Level 2');
    const both = st.migrate({ ...st.defaultState(), banding: { ms: { lebih: { plays: 3, best: 7, total: 8 } } }, banding2: { ms: { ter: { plays: 2, best: 6, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(both, lang, new Date('2026-12-11T09:00:00Z'));
      expect(html.match(/<b>Lebih &amp; Paling<\/b>/g)).toHaveLength(1);
      const line = html.split('\n').find((l) => l.includes('<b>Lebih &amp; Paling</b>'))!;
      expect(line).toContain(lang === 'en' ? 'Level 2' : 'レベル2');
      expect(line).toContain(`<span lang="ms" class="ms">${BANDING_PART_MS2.ter}</span>`);
      expect(report.banding2).toEqual({ ms: { ter: { plays: 2, best: 6, total: 8 } } });
    }
  });
});

describe('interface text and links', () => {
  it('every banding2.* key exists in en and ja; the Malay interface text passes the Malaysian-form check', () => {
    const e = Object.keys(en).filter((k) => k.startsWith('banding2.'));
    expect(e.length).toBeGreaterThan(15);
    const j = new Set(Object.keys(ja));
    expect(e.filter((k) => !j.has(k))).toEqual([]);
    for (const k of ['banding.scene.jarak', 'banding.scene.umur']) for (const d of [en, ja, msUi]) expect((d as Record<string, string>)[k], k).toBeTruthy();
    const m = Object.keys(msUi).filter((k) => k.startsWith('banding2.'));
    const r = new Checker().inspect(m.map((k, i) => ({ unit: 'banding2-ui', chapter: null, source: `ui|${i}`, text: (msUi as Record<string, string>)[k], kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
  });

  it('every Malay example in the Level 2 hooks and the Guru drill links is a sentence or question the drill shows', () => {
    const all = new Set<string>();
    for (const s of allSentences2()) for (const t of accepted(s.reading)) all.add(t);
    for (const e of allExchanges2()) all.add(e.question.ms);
    // The hooks quote these (en and ja); the Guru chapter 16 drill labels are checked the same way.
    const hooks = ['Bank lebih dekat daripada sekolah.', 'Encik Tanaka sama umur dengan Puan Aini.', 'Cik Mei Ling paling muda.', 'Siapa lebih tua, Encik Rahman atau Puan Aini?', 'Saya tertinggal dompet di rumah.'];
    for (const h of hooks) for (const d of [en, ja]) expect(Object.entries(d).some(([k, v]) => k.startsWith('banding2.hook.') && v.includes(h.replace(/\.$/, ''))), h).toBe(true);
    const said = [...hooks, ...guruC16.grammar.points.flatMap((p) => ((p as { drills?: Array<{ label: { ms: string } }> }).drills ?? []).map((d) => d.label.ms + '.'))];
    expect(said.length).toBeGreaterThanOrEqual(6);
    expect(said.filter((x) => !all.has(x))).toEqual([]);
  });

  it('#/banding/ms/<part>/2 resolves for every Level 2 part, and only those; the Guru links sit at chapter 16', () => {
    const kk = loadKataKata([]);
    for (const p of L2_PARTS) {
      expect(kk.bandingL2Parts.get(p)).toBe(16);
      expect(resolvePointer(`#/banding/ms/${p}/2`, 'ms', kk, null)).toEqual([]);
    }
    for (const bad of ['#/banding/ms/kurang/2', '#/banding/ms/sangat/2', '#/banding/ms/ter', '#/banding/ms/lebih/3']) expect(resolvePointer(bad, 'ms', kk, null), bad).not.toEqual([]);
    const routes = guruC16.grammar.points.flatMap((p) => ((p as { drills?: Array<{ route: string }> }).drills ?? []).map((d) => d.route));
    expect(routes).toContain('#/banding/ms/ter/2');
  });
});

// Keep the type import used (the part list's type is part of the module's surface).
export type { BandingPart2 };
