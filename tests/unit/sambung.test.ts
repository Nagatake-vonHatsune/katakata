// Sebab & Kalau (src/core/sambung.ts): the word lists against the ledger, the guard (every Malay string the generators can
// produce runs the stage checker at its part's own chapter, 4, 5 or 7, malaysian-form included, and must come out clean), the
// truth rule (an option is right exactly when its claim holds for the picture), the rounds, the learner record, and the review
// file docs/review/sambung-ms-lines.csv.
//
// Remake the review file after a change to the generators: npm run sambung:review
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Checker, loadLedger } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';
import {
  allExchanges2, claimMeaning2, claimPool2, claimReading2, explorerStrings2, L2_PARTS, partClaims2, partSentences2, pictureFor2, SAMBUNG_L2_CHAPTER, sentenceChapter2, type Claim2,
} from '../../src/core/sambung2';
import guruC04 from '../../content/guru/ms/c04.json';
import guruC05 from '../../content/guru/ms/c05.json';
import guruC07 from '../../content/guru/ms/c07.json';
import packC05 from '../../content/ms/kelas/c05.json';
import packC07 from '../../content/ms/kelas/c07.json';
import { indonesianForms } from '../../src/core/nombor';
import {
  ACTS, allExchanges, allForms, allSentences, CAUSE_ALSO, CAUSE_PAIRS, claimMeaning, evalPairs, KEMUDIAN_PAIRS, ORDER_NO_FLIP, ORDER_PAIRS, ROUTES, claimPool, claimReading, decoyWords, explorerPicks, explorerPicture, explorerSays,
  explorerStart, explorerStrings, holds, HS_EPISODES, LANDMARKS, OUTCOMES, PART_CHAPTER, PART_SOURCES, partClaims, partSentences, pictureFor,
  PLACES, PROPS, questionStrings, REASONS, round, RULES, SAMBUNG_CHAPTER, SAMBUNG_JA_REVIEW, SAMBUNG_PART_MS, SAMBUNG_PARTS, sambungItem,
  sentenceQuestion, STEPS, THINGS, tilesOf, trueForms, WORDS, buildMatches, type Claim, type Rng, type SambungPart, type SambungQuestion,
  type SambungShown,
} from '../../src/core/sambung';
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
/**
 * The Kelas chapter that places a row: the lowest «ChN» outside a Dunia or Jambatan place and not marked «(extension)».
 * Stricter than the checker's placedChapter, which counts «Dunia … (primes ChN)»: Level 1 keeps to the Kelas chapters' own rows.
 */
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

/** A Malay string as the drill shows it, with the label it carries on screen. */
interface Shown { text: string; label?: string }

/** Every Malay string one part can show or speak (a standard form before its labelled spoken form). */
function everyString(part: SambungPart): Shown[] {
  const out: Shown[] = [];
  const reading = (r: { text: string; variants: Array<{ text: string; label: string }> }) => {
    out.push({ text: r.text });
    for (const v of r.variants) out.push({ text: v.text, label: v.label });
  };
  // Every claim the part's pictures can be asked about (its sentences and every wrong option a read question can offer), and
  // every wording a build accepts.
  for (const c of partClaims(part)) {
    for (const d of claimPool(part, pictureFor(c))) reading(claimReading(d, part));
    for (const f of trueForms(part, pictureFor(c))) out.push({ text: f });
  }
  for (const s of partSentences(part)) reading(s.reading);
  for (const e of allExchanges().filter((x) => x.part === part)) {
    out.push({ text: e.question.ms });
    reading(e.answer);
    for (const o of e.options) out.push({ text: o });
  }
  for (const s of explorerStrings(part)) out.push({ text: s, label: /\btapi\b/.test(s) ? 'spoken' : undefined });
  for (const w of decoyWords(part)) out.push({ text: w });
  out.push({ text: SAMBUNG_PART_MS[part] });
  // The explorer's chips.
  switch (part) {
    case 'sebelum':
    case 'kemudian':
      for (const a of ACTS.filter((x) => x.chapter <= PART_CHAPTER[part])) out.push({ text: a.clause }, { text: a.after });
      if (part === 'kemudian') for (const s of STEPS) out.push({ text: s.ms });
      out.push({ text: 'saya' }, { text: 'dia' });
      break;
    case 'sebab':
      for (const r of REASONS) out.push({ text: r.ms });
      for (const o of OUTCOMES) out.push({ text: o.ms });
      break;
    case 'tetapi':
      for (const t of THINGS) out.push({ text: t.ms });
      for (const p of PROPS) out.push({ text: p.ms });
      break;
    case 'kalau':
      for (const r of RULES) for (const k of [...r.conds, ...r.outs]) out.push({ text: k.ms });
      break;
  }
  return out;
}

/** Multi-word Kelas rows placed at the chapter or earlier («lampu isyarat», «lebih kurang»): a word inside one is that row's. */
const chunksAt = (chapter: number) =>
  ledger
    .flatMap((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).filter((m) => m.includes(' ') && (kelasPlaced(r.ID) ?? 99) <= chapter))
    .sort((a, b) => b.length - a.length);
const stripChunks = (text: string, chunks: string[]) => chunks.reduce((t, c) => t.replace(new RegExp(`(^|\\s)${c}(?=\\s|$)`, 'g'), ' '), ` ${text} `).trim();

/** The guard at a chapter: the stage checker (every check, malaysian-form included), the Indonesian list, Kelas rows only. */
function guard(strings: Shown[], chapter: number): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({
    unit: 'sambung-ms', chapter, source: `sambung|${i}`, text: s.text,
    // On screen a spoken form carries its label («Spoken» / 話し言葉), as the chapter 5 card «tetapi / tapi» does.
    source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text, kind: 'model',
  }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text)) found.push(`indonesian: ${s.text}: ${f}`);
  // The drill's own rule on top of the checker: a word must have a Kelas row placed at the chapter or earlier (the checker
  // lets «Dunia … (primes ChN)» rows and «ChN (extension)» rows through; Level 1 uses Kelas core rows only).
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

describe('word lists', () => {
  it('every ledger ID exists and is a Kelas row placed at the chapter of the part that uses it, or earlier', () => {
    const at = (ids: string[], chapter: number, word = ''): Array<[string, number, string]> => ids.map((id) => [id, chapter, word]);
    const ids: Array<[string, number, string]> = [
      ...ACTS.flatMap((a) => at(a.ledger, a.chapter)),
      ...STEPS.flatMap((s) => at(s.ledger, 7)),
      ...Object.values(LANDMARKS).flatMap((l) => at(l.ledger, 7, l.ms)),
      ...PLACES.flatMap((p) => at(p.ledger, 7, p.ms)),
      ...REASONS.flatMap((r) => at([r.ledger], 5, r.ms)),
      ...OUTCOMES.flatMap((o) => at(o.ledger, 5)),
      ...PROPS.flatMap((p) => at(p.ledger, 5)),
      ...THINGS.flatMap((t) => at(t.ledger, 5)),
      ...RULES.flatMap((r) => [...r.conds.flatMap((c) => [...at(c.ledger, 7), ...(c.alt ? at(c.alt.ledger, 7) : [])]), ...r.outs.flatMap((o) => at(o.ledger, 7))]),
      ...Object.entries(WORDS).flatMap(([w, list]) => at(list, 7, w)),
    ];
    for (const [id, chapter, word] of ids) {
      const row = byId.get(id);
      expect(row, id).toBeTruthy();
      expect(row!['Review status']).not.toBe('Retired');
      if (word && !word.includes(' ')) expect(row!.Malay.toLowerCase().split('/').map((x) => x.trim()), id).toContain(word.toLowerCase());
      const ch = kelasPlaced(id);
      expect(ch, `${id} ${row!.Malay} ${row!['Kata-Kata place']}`).not.toBeNull();
      expect(ch!, `${id} ${row!.Malay}`).toBeLessThanOrEqual(chapter);
    }
    // The linkers sit at the chapter their part is checked at.
    expect(kelasPlaced('L-1002')).toBeLessThanOrEqual(4); // sebelum
    expect(kelasPlaced('L-1001')).toBeLessThanOrEqual(4); // selepas
    expect(kelasPlaced('L-0688')).toBe(5); // sebab
    expect(kelasPlaced('L-1050')).toBe(5); // kerana
    expect(kelasPlaced('L-0215')).toBe(5); // tetapi / tapi
    expect(kelasPlaced('L-0320')).toBe(7); // kemudian
    expect(kelasPlaced('L-0341')).toBe(7); // kalau
  });

  it('words left out really are later, Dunia-only or missing in the ledger (the report lists them)', () => {
    // Dunia scene words, no Kelas row: the Guru examples «Saya baca buku sebelum tidur», «Kerana hujan», «bos».
    // «sibuk» has a Kelas card since chapter 28 (ms-c28-065, 29 Dec 2026), so it is a later word now.
    expect(forms('sibuk').map((r) => kelasPlaced(r.ID))).toEqual([28]);
    for (const w of ['hujan', 'baca', 'bos', 'rehat', 'segar'])
      expect(forms(w).length > 0 && forms(w).every((r) => kelasPlaced(r.ID) === null), w).toBe(true);
    // «buku» is a Kelas row from chapter 8 (and a Dunia word before that).
    expect(forms('buku').map((r) => kelasPlaced(r.ID))).toEqual([8]);
    // Later linkers (chapter 14): «jika», «apabila», «supaya», «walaupun».
    for (const w of ['jika', 'apabila', 'supaya', 'walaupun']) expect(forms(w).every((r) => (kelasPlaced(r.ID) ?? 99) > SAMBUNG_CHAPTER), w).toBe(true);
    // No row: the route word and the phrases the Guru notes use.
    for (const w of ['sambung', 'penghubung', 'gosok gigi', 'selepas itu', 'sebelum itu']) expect(forms(w), w).toEqual([]);
  });

  it('each part drills the Guru point and frames it names, and they exist in its chapter', () => {
    const points = new Set([guruC04, guruC05, guruC07].flatMap((g: any) => g.grammar.points.map((p: any) => p.id)));
    const frames = new Set([packC05, packC07].flatMap((p: any) => p.frames.map((f: any) => f.id)));
    for (const p of SAMBUNG_PARTS) {
      for (const id of PART_SOURCES[p].points) {
        expect(points.has(id), id).toBe(true);
        expect(id).toMatch(new RegExp(`^ms-c0${PART_CHAPTER[p]}-`));
      }
      for (const id of PART_SOURCES[p].frames) expect(frames.has(id), id).toBe(true);
    }
  });

  it('the Guru and frame examples come out of the generators word for word', () => {
    const all = new Set(SAMBUNG_PARTS.flatMap((p) => everyString(p).map((s) => s.text)));
    for (const t of [
      'Sebelum tidur, saya mandi.', 'Selepas mesyuarat, saya makan.', // c04 g08
      'Sedap, tetapi pedas.', 'Bagaimana rasa mi ini?', // c05 g03, f02
      'Kenapa awak tidur?', 'Sebab saya penat.', // c05 f06 (its example asks «Kenapa awak marah?»: «marah» has no picture here)
      'Jalan terus, kemudian belok kanan di lampu isyarat.', 'Naik tangga ke tingkat dua, kemudian belok kiri.', 'Saya naik kereta api, kemudian jalan kaki.', // c07 g04, g06
      'Kalau jauh, naik teksi.', 'Lebih kurang dua puluh minit, kalau tidak sesak.', 'Berapa lama ke pejabat?', 'Stesen di mana?', // c07 g05, s01, s10, s11
    ])
      expect(all.has(t), t).toBe(true);
  });
});

describe('the guard', () => {
  for (const part of SAMBUNG_PARTS)
    it(`every Malay string of «${SAMBUNG_PART_MS[part]}» passes the stage checker at chapter ${PART_CHAPTER[part]} and the Malaysian-form checks`, () => {
      const strings = everyString(part);
      const unique = new Set(strings.map((s) => s.text));
      console.log(`sambung guard ${part} (chapter ${PART_CHAPTER[part]}): ${unique.size} distinct Malay strings`);
      expect(unique.size).toBeGreaterThan(30);
      expect(guard(strings, PART_CHAPTER[part])).toEqual([]);
    }, 120_000);

  it('the chapter 4 part never says a chapter 5 or 7 word', () => {
    const words = new Set(everyString('sebelum').flatMap((s) => s.text.toLowerCase().replace(/[.?!,]/g, '').split(/\s+/)));
    for (const w of ['kemudian', 'kalau', 'sebab', 'kerana', 'tetapi', 'tapi', 'naik', 'jalan', 'lapar', 'sedap']) expect(words.has(w), w).toBe(false);
  });

  it('fails on a blocked word: a later chapter, no Kelas row, an Indonesian form, an unlabelled spoken form', () => {
    const blocked: Array<[string, number, RegExp]> = [
      ['Saya makan, kemudian tidur.', 4, /kemudian/],
      ['Kalau lapar, saya makan.', 5, /kalau/],
      ['Saya baca buku sebelum tidur.', 4, /(baca|buku)/],
      ['Saya tidak pergi kerja kerana hujan.', 5, /hujan/],
      ['Jika jauh, naik teksi.', 7, /jika/],
      ['Saya makan sebelum gosok gigi.', 4, /gosok/],
      ['Mi ini enak, tetapi pedas.', 5, /enak/],
      ['Sedap, tapi pedas.', 5, /register: tapi/],
    ];
    for (const [text, chapter, re] of blocked) expect(guard([{ text }], chapter).join('\n'), text).toMatch(re);
    expect(guard([{ text: 'Sedap, tetapi pedas.' }, { text: 'Sedap, tapi pedas.', label: 'spoken' }], 5)).toEqual([]);
  });

  it('the guard is complete: every string a round shows is in the enumerated set', () => {
    const rng = seeded(42);
    for (const p of SAMBUNG_PARTS) {
      const strings = everyString(p);
      const known = new Set(strings.map((s) => s.text));
      const tiles = new Set(strings.flatMap((s) => tilesOf(s.text).map((x) => x.toLowerCase())));
      for (let k = 0; k < 150; k++)
        for (const q of round(p, rng)) {
          for (const t of q.blocks ?? []) expect(tiles.has(t.toLowerCase()), `${p} tile: ${t}`).toBe(true);
          for (const s of questionStrings(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}: ${s}`).toBe(true);
        }
    }
  });
});

describe('the explorer', () => {
  it('every sentence it says is true of the picture the learner made; it starts on the Guru example', () => {
    for (const p of SAMBUNG_PARTS) {
      for (const pick of explorerPicks(p)) {
        const pic = explorerPicture(pick);
        const e = explorerSays(p, pick);
        for (const s of [e.main, ...e.also]) expect(holds(s.claim, pic), `${p} ${s.reading.text}`).toBe(true);
      }
      expect(explorerStrings(p).length).toBeGreaterThan(10);
    }
    expect(explorerSays('sebelum', explorerStart('sebelum')).main.reading.text).toBe('Saya makan sebelum tidur.');
    expect(explorerSays('kemudian', explorerStart('kemudian')).main.reading.text).toBe('Jalan terus, kemudian belok kanan di lampu isyarat.');
    expect(explorerSays('sebab', explorerStart('sebab')).ask?.answer).toBe('Sebab saya penat.');
    expect(explorerSays('tetapi', explorerStart('tetapi')).ask?.answer).toBe('Sedap, tetapi pedas.');
    expect(explorerSays('kalau', explorerStart('kalau')).main.reading.text).toBe('Kalau jauh, naik teksi.');
  });
});

describe('the truth rule', () => {
  it('a claim holds on its own picture, and the steps the other way round never do', () => {
    for (const p of SAMBUNG_PARTS)
      for (const c of partClaims(p)) {
        const pic = pictureFor(c);
        expect(holds(c, pic), JSON.stringify(c)).toBe(true);
        if (c.rel === 'order' || c.rel === 'route') expect(holds({ ...c, a: c.b, b: c.a }, pic)).toBe(false);
        if (c.rel === 'cause') expect(holds({ ...c, reason: REASONS.find((r) => r.id !== c.reason)!.id }, pic)).toBe(false);
      }
  });

  it('equivalent sentences are true together: «sebelum» and «selepas», «sebab» and «kerana», either order of «tetapi»', () => {
    const order: SambungShown = { kind: 'seq', acts: ['makan', 'tidur'] };
    const said = (c: Claim, p: SambungPart) => allForms(c, p);
    const truths = [...trueForms('sebelum', order)];
    for (const t of ['saya makan sebelum tidur', 'saya tidur selepas makan', 'sebelum tidur saya makan', 'selepas makan saya tidur']) expect(truths, t).toContain(t);
    expect(truths).not.toContain('saya tidur sebelum makan');
    expect(said({ rel: 'order', subj: 'saya', a: 'makan', b: 'tidur', form: 'sebelum' }, 'sebelum').some((x) => /kemudian/.test(x))).toBe(false);
    expect([...trueForms('kemudian', order)]).toContain('saya makan kemudian tidur');
    const cause: SambungShown = { kind: 'cause', reason: 'penat', out: 'tidur' };
    expect([...trueForms('sebab', cause)]).toEqual(expect.arrayContaining(['saya tidur sebab saya penat', 'saya tidur kerana saya penat']));
    const ev: SambungShown = { kind: 'eval', thing: 'mi', props: ['sedap', 'pedas'] };
    expect([...trueForms('tetapi', ev)]).toEqual(expect.arrayContaining(['mi ini sedap tetapi pedas', 'mi ini pedas tetapi sedap', 'sedap tetapi pedas', 'sedap tapi pedas']));
    expect([...trueForms('tetapi', ev)]).not.toContain('mi ini sedap tetapi tidak pedas');
    // Two points that do not pull against each other take no «tetapi».
    expect(holds({ rel: 'contrast', thing: 'mi', x: 'sedap', y: 'murah' }, { kind: 'eval', thing: 'mi', props: ['sedap', 'murah'] })).toBe(false);
    // A fork: both branches are true at once; «tidak jauh» says the same as «dekat».
    const fork: SambungShown = { kind: 'fork', rule: 'jarak', map: [0, 1] };
    expect([...trueForms('kalau', fork)]).toEqual(expect.arrayContaining(['kalau jauh naik teksi', 'kalau dekat jalan kaki', 'kalau tidak jauh jalan kaki', 'naik teksi kalau jauh']));
    expect([...trueForms('kalau', fork)]).not.toContain('kalau jauh jalan kaki');
    // A route: «belok kanan» with no landmark is still true of a right turn at the lights.
    const route: SambungShown = { kind: 'route', steps: ['terus', 'kanan-lampu'] };
    expect([...trueForms('kemudian', route)]).toEqual(expect.arrayContaining(['jalan terus kemudian belok kanan di lampu isyarat', 'jalan terus kemudian belok kanan']));
    expect([...trueForms('kemudian', route)]).not.toContain('jalan terus kemudian belok kiri');
  });
});

describe('rounds', () => {
  /** A read option is a sentence: true when it says something true of the picture. */
  const trueOf = (q: SambungQuestion, o: SambungShown, subj?: string): boolean =>
    o.kind === 'ms' && trueForms(q.part, q.shown, subj as any).has(o.text.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' '));

  it('8 questions per part; exactly one option is true; build tiles hold the sentence; every part has a reply step', () => {
    const rng = seeded(7);
    for (const p of SAMBUNG_PARTS)
      for (let k = 0; k < 60; k++) {
        const qs = round(p, rng);
        expect(qs).toHaveLength(8);
        for (const q of qs) {
          if (q.dir === 'build') {
            expect(buildMatches(q, q.tilesAnswer!)).toBe(true);
            for (const w of q.tilesAnswer!) expect(q.blocks).toContain(w);
            expect(q.blocks!.length).toBe(q.tilesAnswer!.length + 2);
            expect(tilesOf(q.reading.text)).toEqual(q.tilesAnswer);
            // A decoy swapped in for its word makes a sentence that is false of the picture (or another true one).
            continue;
          }
          expect(q.options.length, `${p} ${q.dir}`).toBeGreaterThanOrEqual(3);
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
          if (q.dir === 'read') {
            const subj = q.reading.text.split(' ')[0].toLowerCase();
            const truths = q.options.map((o) => trueOf(q, o, ['saya', 'dia'].includes(subj) ? subj : undefined));
            expect(truths.filter(Boolean), `${p}: ${q.options.map((o) => (o as any).text).join(' / ')}`).toHaveLength(1);
            expect(truths[q.answer]).toBe(true);
          }
          if (q.dir === 'pick') {
            const claim = SAMBUNG_PARTS.flatMap((x) => partClaims(x)).find((c) => claimReading(c, p).text === q.reading.text)!;
            expect(claim, q.reading.text).toBeTruthy();
            const truths = q.options.map((o) => holds(claim, o));
            expect(truths.filter(Boolean), q.reading.text).toHaveLength(1);
            expect(truths[q.answer]).toBe(true);
          }
          if (q.dir === 'reply') {
            expect(q.cue).toBeTruthy();
            expect(q.options[q.answer]).toEqual({ kind: 'ms', text: q.reading.text });
          }
        }
        expect(qs.some((q) => q.dir === 'reply'), p).toBe(true);
        expect(qs.some((q) => q.dir === 'build'), p).toBe(true);
      }
  });

  it('a build is right when it says anything true of the picture: «Saya tidur selepas makan» for «Saya makan sebelum tidur»', () => {
    const s = partSentences('sebelum').find((x) => x.reading.text === 'Saya makan sebelum tidur.')!;
    const q = sentenceQuestion(s, 'build', seeded(1));
    expect(q.blocks).toContain('selepas');
    expect(buildMatches(q, ['Saya', 'tidur', 'selepas', 'makan'])).toBe(true);
    expect(buildMatches(q, ['Sebelum', 'tidur', 'saya', 'makan'])).toBe(true);
    expect(buildMatches(q, ['Saya', 'makan', 'selepas', 'tidur'])).toBe(false);
    expect(buildMatches(q, ['Saya', 'tidur', 'sebelum', 'makan'])).toBe(false);
  });

  it('replies: exactly one option is true of the picture', () => {
    for (const e of allExchanges()) {
      expect(e.options[0]).toBe(e.answer.text);
      expect(new Set(e.options).size, e.question.ms).toBe(e.options.length);
    }
    // «Bila awak mandi?» on bangun → mandi → makan: «Selepas bangun.» or «Sebelum makan.», never «Selepas makan.».
    const bila = allExchanges().filter((e) => e.question.ms === 'Bila awak mandi?' && (e.cue as any).acts.join() === 'bangun,mandi,makan');
    expect(bila.map((e) => e.answer.text).sort()).toEqual(['Sebelum makan.', 'Selepas bangun.']);
    // The other true answer is never offered beside it. «Sebelum bangun.» is not a day anyone has, so it is never a wrong answer:
    // the wrong ones are the other side's linker swapped («Selepas makan.»), then an activity a curated day puts beside «mandi».
    for (const e of bila) {
      expect(e.options.filter((o) => ['Sebelum makan.', 'Selepas bangun.'].includes(o))).toEqual([e.answer.text]);
      expect(e.options.slice(1)).toEqual(['Selepas makan.', 'Sebelum pergi kerja.']);
    }
  });

  it('every claim of every part can be asked as read, pick and build, with at least two fair wrong options', () => {
    const rng = seeded(5);
    for (const p of SAMBUNG_PARTS)
      for (const s of partSentences(p))
        for (const dir of ['read', 'pick', 'build'] as const) {
          const q = sentenceQuestion(s, dir, rng);
          if (dir !== 'build') expect(q.options.length, `${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
        }
  });

  it('standard forms first: spoken «tapi» is only ever a labelled spoken variant, never required', () => {
    for (const s of allSentences()) {
      expect(s.reading.text).not.toMatch(/\btapi\b/);
      for (const v of s.reading.variants) if (/\btapi\b/.test(v.text)) expect(v.label).toBe('spoken');
    }
    for (const e of allExchanges()) for (const o of e.options) expect(o).not.toMatch(/\btapi\b/);
  });

  it('every sentence has an English and a Japanese meaning (Japanese is a draft)', () => {
    expect(SAMBUNG_JA_REVIEW).toBe('pending');
    for (const s of allSentences()) {
      expect(s.en).toMatch(/^[A-Z].*\.$/);
      expect(s.ja).toMatch(/。$/);
      expect(`${s.en} ${s.ja}`).not.toMatch(/undefined|\{/);
    }
    for (const e of allExchanges()) expect(`${e.question.en} ${e.question.ja} ${e.answerMeaning.en} ${e.answerMeaning.ja}`).not.toMatch(/undefined|\{/);
  });

  it('the mistake-log item ID names the part and the answer', () => {
    const q = round('kalau', seeded(3))[0];
    expect(sambungItem(q)).toMatch(/^sambung:ms:kalau:/);
  });

  it('every reason has an outcome picture', () => {
    expect(new Set(CAUSE_PAIRS.map(([r]) => r))).toEqual(new Set(REASONS.map((r) => r.id)));
  });
});

describe('Hanashishou links', () => {
  it('each part names episodes that use its linker (checked in the story files at the pinned commit); all after this level', () => {
    const index = JSON.parse(readFileSync(new URL('../../content/concepts/hanashishou-index.json', import.meta.url), 'utf8'));
    const text = JSON.stringify(index);
    for (const p of SAMBUNG_PARTS) {
      expect(HS_EPISODES[p].length, p).toBeGreaterThan(0);
      for (const e of HS_EPISODES[p]) {
        expect(text, `${e.pack}/${e.episode}`).toContain(e.episode);
        expect(e.chapter).toBeGreaterThan(SAMBUNG_CHAPTER);
      }
    }
  });
});

describe('learner record and report', () => {
  it('migrate() fills state.sambung; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.sambung;
    expect(st.migrate(old).sambung).toEqual({});
    const a = st.migrate({ ...st.defaultState(), sambung: { ms: { sebab: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), sambung: { ms: { sebab: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, kalau: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.sambung.ms.sebab).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.sambung.ms.kalau.best).toBe(5);
  });

  it('the progress report has one Sebab & Kalau line', () => {
    const s = st.migrate({ ...st.defaultState(), sambung: { ms: { kalau: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(s, lang, new Date('2026-12-04T09:00:00Z'));
      expect(html.match(/<b>Sebab &amp; Kalau<\/b>/g)).toHaveLength(1);
      expect(html).toContain('<span lang="ms" class="ms">Kalau</span>');
      expect(report.sambung).toEqual({ ms: { kalau: { plays: 3, best: 7, total: 8 } } });
    }
  });
});

describe('interface text', () => {
  it('every sambung.* key exists in en and ja; the Malay interface text passes the Malaysian-form check', () => {
    const e = Object.keys(en).filter((k) => k.startsWith('sambung.') || k === 'mode.sambung');
    const j = new Set(Object.keys(ja));
    expect(e.filter((k) => !j.has(k))).toEqual([]);
    const m = Object.keys(msUi).filter((k) => k.startsWith('sambung.') || k === 'mode.sambung');
    expect(m.length).toBeGreaterThan(10);
    const texts = m.map((k) => (msUi as Record<string, string>)[k]);
    const r = new Checker().inspect(texts.map((text, i) => ({ unit: 'sambung-ui', chapter: null, source: `ui|${i}`, text, kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
  });
});

// ---------------------------------------------------------------- wrong options

describe('wrong options are curated', () => {
  // Written out here from the curated lists, not taken from the generators: a wrong option is a sentence or picture that makes
  // sense in daily life and is false of the picture, built from a curated pair or from the right pair transformed.
  const noFlip = (a: string, b: string) => ORDER_NO_FLIP.some(([x, y]) => x === a && y === b);
  /** A curated day, or a curated day the other way round (the linker swapped or the clauses reversed) that still reads as a day. */
  const dayOk = (part: SambungPart, a: string, b: string) => {
    const base = part === 'kemudian' ? KEMUDIAN_PAIRS : ORDER_PAIRS;
    return base.some(([x, y]) => x === a && y === b) || (base.some(([x, y]) => x === b && y === a) && !noFlip(b, a));
  };
  const routeOk = (a: string, b: string) => ROUTES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const forkOk = (rule: string, map: [number, number]) => {
    const R = RULES.find((r) => r.id === rule)!;
    return (map[0] === 0 && map[1] === 1) || (map[0] === 1 && map[1] === 0 && [[0, 1], [1, 0]].every(([c, o]) => R.alsoOk?.some(([cc, oo]) => cc === c && oo === o)));
  };
  const evalOk = (thing: string, x: string, y: string) => evalPairs(thing).some(([g, b]) => (g === x && b === y) || (g === y && b === x));
  const norm = (t: string) => t.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' ');

  /** Every sentence a wrong read option may be, written from the curated lists. */
  function curatedTexts(part: SambungPart): Set<string> {
    const out = new Set<string>();
    const put = (c: Claim) => { const r = claimReading(c, part); out.add(norm(r.text)); for (const v of r.variants) out.add(norm(v.text)); };
    const layouts = part === 'kemudian' ? ['kemudian', 'sebelum', 'selepas', 'sebelum-front', 'selepas-front'] : ['sebelum', 'selepas', 'sebelum-front', 'selepas-front'];
    switch (part) {
      case 'sebelum':
      case 'kemudian': {
        const base = part === 'kemudian' ? KEMUDIAN_PAIRS : ORDER_PAIRS;
        for (const [a, b] of base) for (const [x, y] of noFlip(a, b) ? [[a, b]] : [[a, b], [b, a]]) for (const subj of ['saya', 'dia'] as const) for (const form of layouts) put({ rel: 'order', subj, a: x, b: y, form });
        if (part === 'kemudian') for (const [a, b] of ROUTES) { put({ rel: 'route', a, b }); put({ rel: 'route', a: b, b: a }); }
        break;
      }
      case 'sebab':
        for (const [reason, o] of CAUSE_PAIRS) for (const subj of ['saya', 'dia'] as const) for (const form of ['sebab', 'kerana']) put({ rel: 'cause', subj, reason, out: o, form });
        break;
      case 'tetapi':
        for (const T of THINGS) for (const [g, b] of evalPairs(T.id)) { put({ rel: 'contrast', thing: T.id, x: g, y: b }); put({ rel: 'contrast', thing: T.id, x: b, y: g }); }
        break;
      case 'kalau':
        for (const R of RULES) for (const c of [0, 1]) for (const o of [0, 1]) {
          if (c !== o && !R.alsoOk?.some(([cc, oo]) => cc === c && oo === o)) continue;
          for (const form of ['front', 'back']) put({ rel: 'cond', rule: R.id, c, o, form });
        }
        break;
    }
    return out;
  }

  it('never offers the nonsense sentences that were reported, and lists no implausible day, cause, point pair or rule', () => {
    // The options (the pool of wrong sentences and the reply answers). The explorer says what the learner built, so it is not in it.
    const all = SAMBUNG_PARTS.flatMap((p) => [
      ...partClaims(p).flatMap((c) => claimPool(p, pictureFor(c)).flatMap((d) => allForms(d, p))),
      ...allExchanges().filter((e) => e.part === p).flatMap((e) => e.options),
    ]).map(norm);
    for (const bad of ['sebelum balik rumah saya bangun', 'sebelum pergi kerja saya tidur', 'saya tidak makan sebab saya sejuk', 'saya tidur sebab saya lapar', 'saya makan sebab saya penat', 'tidak sedap tetapi pedas', 'sedap tetapi tidak pedas', 'kalau lapar saya tidak makan', 'kalau lambat saya jalan kaki', 'sebelum bangun saya mandi'])
      expect(all, bad).not.toContain(bad);
  });

  it('read: every wrong sentence is a curated pair or the right pair the other way round, and false of the picture', () => {
    const rng = seeded(11);
    for (const p of SAMBUNG_PARTS) {
      const ok = curatedTexts(p);
      for (const s of partSentences(p))
        for (let k = 0; k < 2; k++) {
          const q = sentenceQuestion(s, 'read', rng);
          q.options.forEach((o, i) => {
            if (i === q.answer || o.kind !== 'ms') return;
            expect(ok.has(norm(o.text)), `${p}: «${s.reading.text}» offered «${o.text}»`).toBe(true);
            expect(trueForms(p, q.shown, 'subj' in s.claim ? s.claim.subj : undefined).has(norm(o.text)), `${p}: «${o.text}» is true of the picture`).toBe(false);
          });
        }
    }
  });

  it('pick: every wrong picture is a curated sequence, route, cause, point pair or rule, and false of the sentence', () => {
    const rng = seeded(12);
    for (const p of SAMBUNG_PARTS)
      for (const s of partSentences(p))
        for (let k = 0; k < 2; k++) {
          const q = sentenceQuestion(s, 'pick', rng);
          q.options.forEach((o, i) => {
            if (i === q.answer) return;
            const label = `${p}: «${s.reading.text}» offered ${JSON.stringify(o)}`;
            expect(holds(s.claim, o), label).toBe(false);
            switch (o.kind) {
              case 'seq': expect(o.acts.length === 2 && dayOk(p, o.acts[0], o.acts[1]), label).toBe(true); break;
              case 'route': expect(o.steps.length === 2 && routeOk(o.steps[0], o.steps[1]), label).toBe(true); break;
              case 'cause': expect(CAUSE_PAIRS.some(([r, x]) => r === o.reason && x === o.out), label).toBe(true); break;
              case 'eval': expect(evalOk(o.thing, o.props[0], o.props[1]), label).toBe(true); break;
              case 'fork': expect(forkOk(o.rule, o.map), label).toBe(true); break;
              default: throw new Error(label);
            }
          });
        }
  });

  it('reply: every wrong answer is a curated pair for the question asked, and false of the picture', () => {
    const okTexts = new Map(SAMBUNG_PARTS.map((p) => [p, curatedTexts(p)]));
    const bySay = (ms: string) => ACTS.find((a) => a.after === ms)!;
    for (const e of allExchanges()) {
      const wrong = e.options.filter((o) => o !== e.answer.text);
      expect(wrong.length, e.question.ms).toBeGreaterThanOrEqual(2);
      for (const o of wrong) {
        const label = `${e.part}: «${e.question.ms}» offered «${o}»`;
        switch (e.part) {
          case 'sebelum': {
            // «Bila awak mandi?»: «Sebelum X.» puts X after the asked step, «Selepas X.» before it; X is a curated neighbour.
            const acts = (e.cue as { acts: string[] }).acts;
            const y = ACTS.find((a) => `Bila awak ${a.clause}?` === e.question.ms)!.id;
            const m = o.match(/^(Sebelum|Selepas) (.+)\.$/)!;
            const x = bySay(m[2]).id;
            expect(m && x, label).toBeTruthy();
            if (m[1] === 'Sebelum') { expect(dayOk('sebelum', y, x), label).toBe(true); expect(acts.indexOf(x) > acts.indexOf(y) && acts.indexOf(x) >= 0, label).toBe(false); }
            else { expect(dayOk('sebelum', x, y), label).toBe(true); expect(acts.indexOf(x) >= 0 && acts.indexOf(x) < acts.indexOf(y), label).toBe(false); }
            break;
          }
          case 'sebab': {
            const cue = e.cue as { reason: string; out: string };
            const reason = REASONS.find((r) => o.endsWith(` ${r.ms}.`))!.id;
            expect(CAUSE_ALSO[cue.out], label).toContain(reason);
            expect(reason, label).not.toBe(cue.reason);
            break;
          }
          case 'tetapi': {
            const cue = e.cue as { thing: string; props: [string, string] };
            const m = o.match(/^(.+), tetapi (.+)\.$/)!;
            const id = (t: string) => PROPS.find((x) => cap(x.ms) === t || x.ms === t)!.id;
            const [x, y] = [id(m[1]), id(m[2])];
            expect(evalOk(cue.thing, x, y), label).toBe(true);
            expect(new Set([x, y]).size === 2 && [x, y].every((v) => cue.props.includes(v)), label).toBe(false);
            break;
          }
          case 'kemudian':
          case 'kalau': expect(okTexts.get(e.part)!.has(norm(o)), label).toBe(true); break;
        }
      }
    }
  });
});
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

// ---------------------------------------------------------------- review file

const csv = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);
const claimType = (c: Claim) => `sentence (${c.rel}${c.form ? ', ' + c.form : ''})`;

/** One row per distinct Malay string, in part order: what Sam reads (G = OK, H = Fix, as the ⚡ review sheet). */
function reviewCsv(): string {
  const rows: string[][] = [];
  const seen = new Set<string>();
  const add = (part: string, type: string, ms: string, enText: string, jaText: string) => {
    if (seen.has(ms)) return;
    seen.add(ms);
    rows.push([part, type, ms, enText, jaText, SAMBUNG_JA_REVIEW, '', '']);
  };
  for (const p of SAMBUNG_PARTS) {
    for (const s of partSentences(p)) {
      add(`${p} (ch${PART_CHAPTER[p]})`, claimType(s.claim), s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(`${p} (ch${PART_CHAPTER[p]})`, `variant: ${v.label}`, v.text, s.en, s.ja);
    }
    for (const e of allExchanges().filter((x) => x.part === p)) {
      add(`${p} (ch${PART_CHAPTER[p]})`, 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(`${p} (ch${PART_CHAPTER[p]})`, 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(`${p} (ch${PART_CHAPTER[p]})`, `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(`${p} (ch${PART_CHAPTER[p]})`, 'reply option (wrong for that picture)', o, '', '');
    }
    // Every other sentence a read question can offer (true of some picture, wrong for the one shown), then the explorer's.
    for (const c of partClaims(p))
      for (const d of claimPool(p, pictureFor(c))) {
        const r = claimReading(d, p);
        const m = claimMeaning(d);
        add(`${p} (ch${PART_CHAPTER[p]})`, `${claimType(d)}: option`, r.text, m.en, m.ja);
        for (const v of r.variants) add(`${p} (ch${PART_CHAPTER[p]})`, `${claimType(d)}: option variant: ${v.label}`, v.text, m.en, m.ja);
      }
    for (const s of explorerStrings(p)) add(`${p} (ch${PART_CHAPTER[p]})`, 'explorer', s, '', '');
  }
  // Level 2 (chapter 14): the new lines only, each part marked with its level and the chapter of the line («sebab L2 (ch14)»);
  // Level 2 itself is tested in sambung2.test.ts.
  const type2 = (c: Claim2) => `sentence (${c.rel}${'form' in c && c.form ? ', ' + c.form : ''})`;
  for (const p of L2_PARTS) {
    const tag = (ch: number) => `${p} L2 (ch${ch})`;
    for (const s of partSentences2(p)) {
      add(tag(s.ch), type2(s.claim), s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(tag(s.ch), `variant: ${v.label}`, v.text, s.en, s.ja);
    }
    for (const e of allExchanges2().filter((x) => x.part === p)) {
      add(tag(e.ch), 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(tag(e.ch), 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(tag(e.ch), `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(tag(e.ch), 'reply option (wrong for that picture)', o, '', '');
    }
    for (const c of partClaims2(p))
      for (const d of claimPool2(p, pictureFor2(c))) {
        const r = claimReading2(d);
        const m = claimMeaning2(d);
        add(tag(sentenceChapter2(d)), `${type2(d)}: option`, r.text, m.en, m.ja);
        for (const v of r.variants) add(tag(sentenceChapter2(d)), `${type2(d)}: option variant: ${v.label}`, v.text, m.en, m.ja);
      }
    for (const s of explorerStrings2(p)) add(tag(SAMBUNG_L2_CHAPTER), 'explorer', s, '', '');
  }
  const head = ['part', 'type', 'Malay', 'English', 'Japanese (draft)', 'ja_review', 'OK', 'Fix'];
  return '﻿' + [head, ...rows].map((r) => r.map(csv).join(',')).join('\n') + '\n';
}

describe('review file', () => {
  it('docs/review/sambung-ms-lines.csv lists every generated sentence (remake: npm run sambung:review)', () => {
    const file = new URL('../../docs/review/sambung-ms-lines.csv', import.meta.url);
    const want = reviewCsv();
    if (process.env.SAMBUNG_REVIEW_WRITE) writeFileSync(file, want);
    expect(readFileSync(file, 'utf8')).toBe(want);
    console.log(`sambung review file: ${want.split('\n').length - 2} rows`);
  });
});

describe('Sebab & Kalau Hanashishou links (hsPlayUrl)', () => {
  it('carry target=ms, from, concept=linking and an allowed back route', async () => {
    const { hsPlayUrl } = await import('../../src/core/kala');
    const { HS_EPISODES, SAMBUNG_PARTS } = await import('../../src/core/sambung');
    const BACK = /^#\/sambung(\/[A-Za-z0-9_-]{1,40}){0,3}$/;
    for (const part of SAMBUNG_PARTS) for (const e of HS_EPISODES[part]) {
      const u = new URL(hsPlayUrl('https://hanashishou.vonhatsune.workers.dev/', e.pack, e.episode, 'linking', `#/sambung/ms/${part}`));
      const q = new URLSearchParams(u.hash.slice(u.hash.indexOf('?') + 1));
      expect(q.get('target')).toBe('ms');
      expect(q.get('from')).toBe('katakata');
      expect(q.get('concept')).toBe('linking');
      expect(q.get('back')).toBe(`#/sambung/ms/${part}`);
      expect(BACK.test(q.get('back')!)).toBe(true);
    }
  });
});
