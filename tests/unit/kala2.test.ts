// Sudah & Selalu Level 2 (src/core/kala.ts, chapters 9 to 11, A2): the guard (every Malay string a Level 2 part can show passes
// the stage checker at its own chapter, 9, 10 or 11, and at chapter 11, malaysian-form included, plus Nombor & Masa's Indonesian
// list and the Kelas-core-rows-only rule), the chapter gates, curated wrong options (PR #17's tests, extended), the rounds, the
// Level 2 records and the report. Level 1 is covered by kala.test.ts; this file also checks Level 1 did not change.
import { describe, expect, it } from 'vitest';
import { Checker, loadLedger } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import hsIndex from '../../content/concepts/hanashishou-index.json';
import { accepted, indonesianForms } from '../../src/core/nombor';
import {
  ACTIVITIES, ACTIVITIES2, activitiesFor, activity, AKAN_WHEN, allExchanges, allSentences, approxSentence, DAILY, DAY_PART, DECOY_WORDS, DECOY_WORDS2, HS_EPISODES2, hsEpisodes2, hsEpisodeUrl2,
  isLevel2, KALA_L2_CHAPTER, KALA_PART_MS, KALA_PARTS, kalaItem, kalaLevel2, kerapLines, L2_PART_CHAPTER, L2_PARTS, l2Open, listed, partSentences, questionStrings,
  REPLY_PARTS2, round, sentenceChapter, sentenceQuestion, subjectsFor, TADI_ACTS, THINGS, WORDS2, type KalaLevel2, type KalaPart, type Rng,
} from '../../src/core/kala';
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

const LEVELS: KalaLevel2[] = [9, 10, 11];
const ledger = loadLedger() as Array<Record<string, string>>;
const byId = new Map(ledger.map((r) => [r.ID, r]));
const NOTE = /(?:moved from|reviewed in|reused|was|waits for)\s+Ch\s*\d+/gi;
/** The Kelas chapter that places a row: Dunia, Jambatan and «(extension)» places do not count (as in sifat2.test.ts). */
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
/** The Kelas core rows whose Malay is this word (any of its «/» forms). */
const rowsOf = (w: string) => ledger.filter((r) => r['Review status'] !== 'Retired' && r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));
/** The earliest Kelas core chapter of a word, or null (no core row). */
const coreChapter = (w: string): number | null => {
  const chs = rowsOf(w).map((r) => kelasPlaced(r.ID)).filter((c): c is number => c !== null);
  return chs.length ? Math.min(...chs) : null;
};

interface Shown { text: string; label?: string; ch: number }

/** Every Malay string a Level 2 part can show or speak at a level, each with the chapter it belongs to. */
function everyString2(part: KalaPart, level: KalaLevel2): Shown[] {
  const out: Shown[] = [];
  const reading = (r: { text: string; variants: Array<{ text: string; label: string }> }, ch: number) => {
    out.push({ text: r.text, ch });
    for (const v of r.variants) out.push({ text: v.text, label: v.label, ch });
  };
  for (const s of partSentences(part, level)) reading(s.reading, sentenceChapter(s));
  for (const e of allExchanges(level).filter((x) => x.part === part)) {
    out.push({ text: e.question.ms, ch: e.ch! });
    for (const o of e.options) out.push({ text: o, ch: e.ch! });
    reading(e.answer, e.ch!);
  }
  // The explorer's rough words for a count (≈ «selalu», «biasanya», «kadang-kadang») with the Level 2 verbs.
  if (part === 'kali')
    for (const a of activitiesFor('kali', 'kali-2', level).filter((x) => x.ch))
      for (const s of subjectsFor(a))
        for (let n = 0; n <= 7; n++) {
          const x = approxSentence(n, s.id, a.id);
          if (x) out.push({ text: x.text, ch: a.ch! });
        }
  for (const w of DECOY_WORDS2) out.push({ text: w, ch: 9 });
  out.push({ text: KALA_PART_MS[part], ch: 4 });
  // «kerap» (S2b): the rough word beside the ladder, with its curated lines open at the level (chapter 4, and chapter 10).
  if (part === 'kali') for (const k of kerapLines(level)) out.push({ text: k.text, ch: k.ch });
  // The explorer's chips: subjects, things and activities open at the level, and the day parts and hours of «Setiap pagi».
  for (const a of ACTIVITIES2) if ((a.ch ?? 4) <= level) out.push({ text: a.ms, ch: a.ch! });
  for (const x of THINGS) out.push({ text: x.ms, ch: 9 });
  out.push({ text: 'pagi tadi', ch: 9 });
  if (level >= 10) for (const dp of Object.keys(DAY_PART)) out.push({ text: `setiap ${dp}`, ch: 10 });
  // The «Berapa kali?» explorer's two modes and the charts' Level 2 rows.
  if (level >= 10) out.push({ text: 'kali seminggu', ch: 10 }, { text: 'setiap pagi … pukul …', ch: 10 }, { text: 'setiap pagi … pukul tujuh', ch: 10 });
  return out;
}
/** Every part open at a level, and every listed sentence at the level (a wrong option may come from a part not yet open). */
const allStrings2 = (level: KalaLevel2): Shown[] => [
  ...KALA_PARTS.filter((p) => l2Open(p, level)).flatMap((p) => everyString2(p, level)),
  ...allSentences(level).filter(isLevel2).flatMap((s) => accepted(s.reading).map((text) => ({ text, ch: sentenceChapter(s) }))),
];

/** The guard at a chapter: the stage checker (every check, malaysian-form included) plus Nombor & Masa's Indonesian list. */
function guard(strings: Array<{ text: string; label?: string }>, chapter: number): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({
    unit: 'kala-ms2',
    chapter,
    source: `kala2|${i}`,
    text: s.text,
    source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text,
    kind: 'model',
  }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  for (const s of strings) for (const f of indonesianForms(s.text.replace(/\bminggu depan\b/gi, ''))) found.push(`indonesian: ${s.text}: ${f}`);
  return found;
}
/** The core-ledger-only rule: every word of every string is a Kelas core row placed at or before the chapter. */
function coreOnly(strings: Shown[], chapter: number): string[] {
  const bad = new Set<string>();
  for (const s of strings)
    for (const w of s.text.toLowerCase().replace(/[.?!,/…]/g, ' ').replace(/surat khabar/g, 'surat').split(/\s+/).filter(Boolean)) {
      const c = coreChapter(w);
      if (c === null || c > chapter) bad.add(`${w} (${c ?? 'no core row'}) in «${s.text}»`);
    }
  return [...bad];
}

describe('Level 2 levels and word lists', () => {
  it('Level 2 opens at chapter 9 (sudah, bila) and 10 (the others); every part has something new; the teacher level is 11', () => {
    expect(kalaLevel2(8)).toBeNull();
    expect([9, 10, 11, 12, 30].map(kalaLevel2)).toEqual([9, 10, 11, 11, 11]);
    expect(KALA_L2_CHAPTER).toBe(11);
    expect(L2_PART_CHAPTER).toEqual({ sudah: 9, sedang: 10, akan: 10, pernah: 10, kali: 10, bila: 9 });
    expect(L2_PARTS).toEqual(KALA_PARTS);
    expect(KALA_PARTS.filter((p) => l2Open(p, 9))).toEqual(['sudah', 'bila']);
    for (const p of KALA_PARTS) expect(l2Open(p, 11)).toBe(true);
    for (const p of KALA_PARTS)
      for (const l of LEVELS) if (l2Open(p, l)) expect(partSentences(p, l).filter(isLevel2).length, `${p} at ${l}`).toBeGreaterThan(3);
  });

  it('every Level 2 ledger row exists, its Malay is the word, and it is a Kelas core row placed at the activity\'s chapter or earlier', () => {
    const rows: Array<[string, string, number]> = [];
    for (const a of ACTIVITIES2) {
      // The phrase is exactly its rows' words, in order («membaca surat khabar» = L-1124 + L-0369 «surat khabar»).
      const parts = a.ledger.map((id) => byId.get(id)!.Malay.toLowerCase().split('/').map((x) => x.trim()).find((m) => a.ms.toLowerCase().includes(m)) ?? `? ${id}`);
      expect(parts.join(' '), a.id).toBe(a.ms.toLowerCase());
      a.ledger.forEach((id, i) => rows.push([id, parts[i], a.ch!]));
    }
    // «Emel itu», «Borang itu», «Fail itu» (S2b): the thing and its «itu» (L-0986, in WORDS2).
    for (const x of THINGS) rows.push([x.ledger, x.ms.toLowerCase().replace(/ itu$/, ''), 9]);
    for (const [w, ids] of Object.entries(WORDS2)) for (const id of ids) rows.push([id, w, 11]);
    for (const [id, w, ch] of rows) {
      const r = byId.get(id);
      expect(r, id).toBeTruthy();
      expect(r!.Malay.toLowerCase().split('/').map((x) => x.trim()), id).toContain(w);
      const c = kelasPlaced(id);
      expect(c, `${id} ${w}: ${r!['Kata-Kata place']}`).not.toBeNull();
      expect(c!, `${id} ${w}: ${r!['Kata-Kata place']}`).toBeLessThanOrEqual(ch);
    }
  });

  it('words left out really are later, extension-only, Dunia-only or missing in the ledger (the report lists them)', () => {
    // Taught later: belum against tidak (chapter 13 point), semasa and sejak (chapter 14).
    expect(coreChapter('semasa') ?? 99).toBeGreaterThan(11);
    expect(coreChapter('sejak') ?? 99).toBeGreaterThan(11);
    // S2b (10 Dec 2026, Journal 343 to 345): kerap (Ch4), emel and fail (Ch2), borang, buah and pasar (Ch3), teh tarik (Ch5), pintu (Ch7), laut, pantai and kaki (Ch4),
    // bil (Ch11) and Malaysia (L-2041, Ch2) are Kelas core rows now. «berjalan kaki» is still no row, and «Kaki saya masih sakit.» fits no part (below).
    const core: Record<string, number> = { kerap: 4, emel: 2, fail: 2, borang: 3, buah: 3, pasar: 3, 'teh tarik': 5, pintu: 7, laut: 4, pantai: 4, kaki: 4, bil: 11, malaysia: 2 };
    for (const [w, ch] of Object.entries(core)) expect(coreChapter(w), w).toBe(ch);
    expect(rowsOf('berjalan kaki')).toEqual([]);
  });
});

describe('the Level 2 guard', () => {
  it('every Level 2 Malay string passes the stage checker at chapter 11 and the Malaysian-form checks, Kelas core rows only', () => {
    const all = allStrings2(11);
    const unique = new Set(all.map((s) => s.text));
    console.log(`kala Level 2 guard: ${unique.size} distinct Malay strings at chapter 11`);
    expect(unique.size).toBeGreaterThan(400);
    expect(guard(all, 11)).toEqual([]);
    expect(coreOnly(all, 11)).toEqual([]);
  });

  it('each string also passes at its own chapter (9, 10 or 11), and at levels 9 and 10 no string is later than the level', () => {
    for (const l of LEVELS) {
      const all = allStrings2(l);
      expect(all.every((s) => s.ch <= l), `level ${l}`).toBe(true);
      for (const ch of [7, 9, 10, 11].filter((c) => c <= l)) {
        const at = all.filter((s) => s.ch <= ch);
        expect(guard(at, ch), `level ${l}, chapter ${ch}`).toEqual([]);
        expect(coreOnly(at, ch), `level ${l}, chapter ${ch}`).toEqual([]);
      }
    }
  }, 120_000);

  it('negative control: the chapter 10 and 11 strings fail at chapter 9 and 10 (affixed verbs placed later)', () => {
    const all = allStrings2(11);
    const ch11 = all.filter((s) => s.ch === 11);
    const ch10 = all.filter((s) => s.ch === 10);
    expect(ch11.length).toBeGreaterThan(50);
    expect(ch10.length).toBeGreaterThan(50);
    expect(guard(ch11, 10).join('\n')).toMatch(/menulis|membaca|menghantar/);
    expect(guard(ch10, 9).join('\n')).toMatch(/bersenam|berenang|bertolak/);
    // Blocked words the drill leaves out.
    const blocked: Array<[string, RegExp]> = [
      ['Saya sering berenang.', /ledger gap: sering/],
      ['Dia telah bertolak.', /ledger: telah/], // Ch17 (formal), ms-c17-026
    ];
    for (const [text, re] of blocked) expect(guard([{ text }], 11).join('\n'), text).toMatch(re);
    // «semasa» (Ch14) is no longer read as se- + «masa» at chapter 11 (Sam, 10 Dec 2026: se- + a time noun is taught in no chapter), so the
    // stage checker stops it as a ledger finding, and the core-ledger-only rule says «semasa» is Ch14.
    expect(guard([{ text: 'Saya berenang semasa cuti.' }], 11).join('\n')).toMatch(/semasa/);
    expect(coreOnly([{ text: 'Saya berenang semasa cuti.', ch: 11 }], 11).join('\n')).toMatch(/semasa \(14\)/);
    // «kerap» is a core Ch4 row since 10 Dec 2026: «Saya kerap bersenam.» passes both checks at chapter 10, and fails at 9 only through «bersenam».
    expect(coreOnly([{ text: 'Saya kerap bersenam.', ch: 10 }], 10)).toEqual([]);
    expect(guard([{ text: 'Saya kerap bersenam.' }], 10)).toEqual([]);
    expect(guard([{ text: 'Saya kerap bersenam.' }], 9).join('\n')).toMatch(/bersenam/);
  });

  it('the guard is complete: every string a Level 2 round shows is in the enumerated set, at its level', () => {
    for (const l of LEVELS) {
      const strings = allStrings2(l);
      const known = new Set(strings.map((s) => s.text));
      const knownWords = new Set(strings.flatMap((s) => s.text.toLowerCase().replace(/[.?!,]/g, '').split(/\s+/)));
      // Level 1 lines of the «Bila?» activities are wrong options at Level 2: they passed Level 1's chapter 4 guard.
      const l1 = new Set(allSentences().flatMap((s) => accepted(s.reading)));
      const rng = seeded(42 + l);
      for (const p of KALA_PARTS.filter((x) => l2Open(x, l)))
        for (let k = 0; k < 80; k++)
          for (const q of round(p, rng, 8, l)) {
            for (const t of q.blocks ?? []) expect(knownWords.has(t.toLowerCase()), `${p} ${l} tile: ${t}`).toBe(true);
            for (const s of questionStrings(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s) || l1.has(s), `${p} ${l}: ${s}`).toBe(true);
          }
    }
  });
});

describe('Level 2 sentences', () => {
  it('standard forms first: «dah» and «tengah» only as a labelled spoken variant; the verb never changes', () => {
    for (const s of allSentences(11)) {
      expect(s.reading.text).not.toMatch(/\b(dah|tengah)\b/);
      for (const v of s.reading.variants) if (/\b(dah|tengah)\b/.test(v.text)) expect(v.label).toBe('spoken');
      expect(s.reading.text).toContain(activity(s.act).ms);
    }
    for (const e of allExchanges(11)) expect(e.answer.text).not.toMatch(/\bdah\b/i);
  });

  it('every sentence has an English and a Japanese meaning (Japanese is a draft); the overrides say what the picture means', () => {
    for (const s of allSentences(11)) {
      expect(s.en, s.reading.text).toMatch(/^[A-Z].*\.$/);
      expect(s.ja, s.reading.text).toMatch(/。$/);
      expect(`${s.en} ${s.ja}`).not.toMatch(/undefined|\{/);
    }
    const said = (t: string) => allSentences(11).find((s) => s.reading.text === t)!;
    expect(said('Saya sudah berkahwin.').en).toBe('I am married.');
    expect(said('Kedai sudah dibuka.').en).toBe('The shop is already open.');
    expect(said('Kek sudah dibeli.').en).toBe('The cake has already been bought.');
    expect(said('Pagi tadi saya bersenam.').en).toBe('I exercised this morning.');
    expect(said('Setiap pagi saya bersarapan pukul tujuh.').en).toBe('Every morning I have breakfast at 7.');
  });

  it('«di-» lines name a thing, never a person; ber- and meN- lines take people; things only in their own forms', () => {
    for (const s of allSentences(11)) {
      const a = activity(s.act);
      const thing = THINGS.some((x) => x.id === s.subject);
      expect(thing, s.reading.text).toBe(/^di/.test(a.ms));
      if (a.forms) expect(a.forms, s.reading.text).toContain(s.form);
    }
    // «Dia masih bersekolah», never «Dia sedang bersekolah»; a shop is never «sedang dibuka».
    const texts = new Set(allSentences(11).map((s) => s.reading.text));
    expect(texts.has('Dia masih bersekolah.')).toBe(true);
    expect([...texts].some((t) => /sedang bersekolah|sedang dibuka/.test(t))).toBe(false);
  });

  it('chapter 9 is «di-» and «pagi tadi» only; chapter 10 is the ber- verbs and «Setiap pagi … pukul …»; chapter 11 the meN- verbs (the S2b lines aside: chapter 7 «ke», and Level 1 verbs with a core noun at 9)', () => {
    const s2b9 = ['minum-teh-tarik']; // «minum» is a chapter 4 verb; the line is chapter 9 because of «teh tarik … diminum» and «pagi tadi» (a Level 1 verb with a core noun)
    for (const s of allSentences(11).filter(isLevel2)) {
      const ch = sentenceChapter(s);
      const a = activity(s.act);
      if (ch === 7) expect(['pergi-pantai', 'ke-malaysia'], s.reading.text).toContain(s.act);
      if (ch === 9) expect(/^di/.test(a.ms) || s.form === 'tadi' || s2b9.includes(s.act), s.reading.text).toBe(true);
      if (ch === 10) expect(/^be/.test(a.ms) || s.form === 'harian', s.reading.text).toBe(true);
      if (ch === 11) expect(/^me/.test(a.ms), s.reading.text).toBe(true);
    }
    // «Setiap … pukul …» only at the times an activity really happens (breakfast in the morning, a book at night).
    for (const s of allSentences(11).filter((x) => x.form === 'harian')) expect(DAILY[s.act]).toContainEqual(s.at);
    expect(DAILY.bersarapan.every((d) => d.dp === 'pagi')).toBe(true);
    expect(DAILY['membaca-buku'].every((d) => d.dp === 'malam')).toBe(true);
  });
});

describe('S2b: the lines of docs/review/s2b-ledger-proposals.csv (10 Dec 2026, Journal 343 to 345)', () => {
  /** Every line that fits a part's pattern, with its chapter and the part it sits in. The proposals' lines that fit no part are in the HANDOFF. */
  const WANT: Array<[string, number, KalaPart]> = [
    ['Kami sudah pergi ke pantai.', 7, 'sudah'], ['Saya pernah ke Malaysia.', 7, 'pernah'],
    ['Emel itu sudah dihantar.', 9, 'sudah'], ['Borang itu belum dihantar.', 9, 'sudah'], ['Borang itu sudah dihantar.', 9, 'sudah'], ['Fail itu sudah dihantar.', 9, 'sudah'],
    ['Teh tarik sudah diminum.', 9, 'sudah'], ['Pintu sudah ditutup.', 9, 'sudah'], ['Pintu akan dibuka esok.', 9, 'akan'], ['Pasar akan dibuka esok.', 9, 'akan'],
    ['Saya sudah minum teh tarik.', 9, 'sudah'], ['Pagi tadi saya minum teh tarik.', 9, 'bila'],
    ['Kami sudah berenang di laut.', 10, 'sudah'], ['Kami sudah berenang di pantai.', 10, 'sudah'],
    ['Saya sudah membaca emel itu.', 11, 'sudah'], ['Pagi tadi saya membaca emel itu.', 11, 'bila'], ['Saya sudah menghantar fail itu.', 11, 'sudah'],
    ['Saya sudah membayar bil.', 11, 'sudah'], ['Saya sudah membeli buah di pasar.', 11, 'sudah'], ['Saya sedang membeli buah di pasar.', 11, 'sedang'],
  ];
  const at11 = allSentences(11);

  it('every listed line exists in its part, at its own chapter, and is asked at Level 2 (not a wrong option only)', () => {
    for (const [text, ch, part] of WANT) {
      const s = at11.find((x) => x.reading.text === text);
      expect(s, text).toBeTruthy();
      expect(s!.part, text).toBe(part);
      expect(sentenceChapter(s!), text).toBe(ch);
      expect(isLevel2(s!), text).toBe(true);
    }
  });

  it('each line passes the stage checker and the Kelas-core-rows rule at its own chapter, and fails one chapter earlier', () => {
    for (const [text, ch] of WANT) {
      expect(guard([{ text }], ch), text).toEqual([]);
      expect(coreOnly([{ text, ch }], ch), text).toEqual([]);
      // One chapter earlier: the word the chapter adds is not taught yet (ke Ch7; di- verbs Ch9; ber- verbs Ch10; meN- verbs Ch11).
      const before = ch === 7 ? 6 : ch === 9 ? 8 : ch - 1;
      const blocked = guard([{ text }], before).length + coreOnly([{ text, ch }], before).length;
      expect(blocked, `${text} at ${before}`).toBeGreaterThan(0);
    }
  });

  it('a Level 2 level lists only the lines up to its chapter (the chapter 7 lines from the first Level 2 level, 9)', () => {
    for (const l of LEVELS) {
      const known = new Set(allSentences(l).flatMap((x) => accepted(x.reading)));
      for (const [text, ch] of WANT) expect(known.has(text), `${text} at ${l}`).toBe(ch <= l);
    }
    // A part's Level 2 still opens at its own chapter (pernah at 10): a learner at chapter 9 sees no «pernah» round.
    expect(l2Open('pernah', 9)).toBe(false);
  });

  it('the sentences of the new activities carry English and Japanese meanings, and the English reads naturally', () => {
    const said = (t: string) => at11.find((x) => x.reading.text === t)!;
    expect(said('Emel itu sudah dihantar.').en).toBe('The email has already been sent.');
    expect(said('Borang itu belum dihantar.').en).toBe("The form hasn't been sent yet.");
    expect(said('Pintu sudah ditutup.').en).toBe('The door has already been closed.');
    expect(said('Pintu akan dibuka esok.').en).toBe('The door will open tomorrow.');
    expect(said('Pasar akan dibuka esok.').ja).toBe('市場は明日開きます。');
    expect(said('Kami sudah pergi ke pantai.').en).toBe('We have already gone to the beach.');
    expect(said('Saya pernah ke Malaysia.').en).toBe('I have been to Malaysia before.');
    expect(said('Saya sudah membayar bil.').en).toBe('I have already paid the bill.');
    for (const [text] of WANT) expect(said(text).ja, text).toMatch(/。$/);
  });

  it('three or more forms for every line, so a read or pick question has two wrong options; «kerap» and the lines that fit no part are not here', () => {
    for (const [text] of WANT) {
      const s = at11.find((x) => x.reading.text === text)!;
      const forms = new Set(at11.filter((x) => x.act === s.act && x.subject === s.subject).map((x) => x.form));
      expect(forms.size, text).toBeGreaterThanOrEqual(3);
    }
    const texts = new Set(at11.flatMap((x) => accepted(x.reading)));
    for (const t of ['Kaki saya masih sakit.', 'Saya berjalan kaki ke stesen setiap pagi.', 'Awak pernah ke Malaysia?', 'Saya sudah membaca emel itu pagi tadi.']) expect(texts.has(t), t).toBe(false);
    expect([...texts].some((t) => /\bkerap\b/.test(t))).toBe(false);
  });
});

describe('Level 2 wrong options are plausible (PR #17, extended)', () => {
  const norm = (t: string) => t.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' ');

  it('read and pick: every wrong option is a listed sentence of the same subject and activity, in a form that activity takes', () => {
    for (const l of LEVELS) {
      const byText = new Map<string, ReturnType<typeof allSentences>>();
      for (const x of allSentences(l)) for (const t of accepted(x.reading)) byText.set(norm(t), [...(byText.get(norm(t)) ?? []), x]);
      const rng = seeded(31 + l);
      for (const part of KALA_PARTS.filter((p) => l2Open(p, l)))
        for (const s of partSentences(part, l).filter(isLevel2))
          for (const dir of ['read', 'pick'] as const) {
            const q = sentenceQuestion(s, dir, rng, l);
            expect(q.options.length, s.reading.text).toBeGreaterThanOrEqual(3);
            q.options.forEach((o, i) => {
              if (i === q.answer) return;
              const label = `${part} ${l}: «${s.reading.text}» (${dir})`;
              if (dir === 'read') {
                expect(o.kind).toBe('ms');
                const cs = byText.get(norm((o as { text: string }).text));
                expect(cs, `${label} offered ${JSON.stringify(o)}`).toBeTruthy();
                expect(cs!.some((c) => c.subject === s.subject && c.act === s.act && listed(c.form, c.subject, c.act, c.when, l, c.at)), `${label} offered ${JSON.stringify(o)}`).toBe(true);
              } else {
                expect(['line', 'week', 'daily'], label).toContain(o.kind);
                expect((o as { act: string }).act, label).toBe(s.act);
              }
            });
          }
    }
  });

  it('«Setiap pagi … pukul …»: the wrong times are the same activity at its own other times, never breakfast at night', () => {
    const rng = seeded(5);
    for (const s of allSentences(11).filter((x) => x.form === 'harian'))
      for (const dir of ['read', 'pick'] as const) {
        const q = sentenceQuestion(s, dir, rng, 11);
        for (const o of q.options) {
          if (o.kind === 'daily') expect(DAILY[s.act]).toContainEqual({ dp: o.dp, hour: o.hour });
          if (o.kind === 'ms') expect(o.text).toMatch(new RegExp(`^Setiap (${DAILY[s.act].map((d) => d.dp).join('|')}) `));
        }
      }
  });

  it('confusable forms are never rivals: «pagi tadi» is never beside «sudah», «baru», «pernah» or «hari ini» (all true of this morning)', () => {
    const rng = seeded(9);
    for (const s of allSentences(11).filter((x) => x.form === 'tadi')) {
      const q = sentenceQuestion(s, 'read', rng, 11);
      for (const o of q.options) if (o.kind === 'ms' && o.text !== s.reading.text) expect(o.text, s.reading.text).not.toMatch(/\b(sudah|baru|pernah|hari ini)\b/i);
    }
  });

  it('replies: «Sudah / Belum / Tidak» with the chapter 13 note on «Belum»; «Pagi tadi / Semalam / Esok / Lusa» (never «Hari ini»); times only from the activity', () => {
    for (const e of allExchanges(11)) {
      expect(e.options.filter((o) => o !== e.answer.text).length, e.question.ms).toBeGreaterThanOrEqual(2);
      expect(new Set(e.options).size, e.question.ms).toBe(e.options.length);
      expect(e.options, e.question.ms).toContain(e.answer.text);
      for (const o of e.options) {
        const label = `${e.part}: «${e.question.ms}» offered «${o}»`;
        if (e.part === 'sudah') expect(['Sudah.', 'Belum.', 'Tidak.'], label).toContain(o);
        if (e.part === 'akan') expect([...AKAN_WHEN.map((w) => `${w[0].toUpperCase()}${w.slice(1)}.`), 'Hari ini.'], label).toContain(o);
        if (e.part === 'bila') expect(['Pagi tadi.', 'Semalam.', 'Esok.', 'Lusa.'], label).toContain(o);
        if (e.part === 'kali' && e.cue.kind === 'daily') expect(DAILY[e.act].map((d) => `Pukul ${['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan', 'sepuluh', 'sebelas', 'dua belas'][d.hour]} ${d.dp}.`), label).toContain(o);
        if (e.part === 'sedang') expect(o, label).toMatch(new RegExp(`^Saya sedang ${e.question.ms.split(' ')[2]} `));
      }
      if (e.part === 'sudah' && e.answer.text === 'Belum.') expect(e.note).toBe('kala.note.belum');
    }
    expect(REPLY_PARTS2).toEqual(['sudah', 'sedang', 'akan', 'kali', 'bila']);
  });
});

describe('Level 2 rounds', () => {
  it('8 questions; only new items asked (chapter 9 or later, or 7 for the S2b «ke» lines; never later than the level); one right answer; replies where a part has them', () => {
    for (const l of LEVELS) {
      const rng = seeded(7 + l);
      for (const p of KALA_PARTS.filter((x) => l2Open(x, l)))
        for (let k = 0; k < 40; k++) {
          const qs = round(p, rng, 8, l);
          expect(qs.length, `${p} ${l}`).toBe(8);
          for (const q of qs) {
            expect(q.level).toBe(l);
            expect(q.ch!, `${p} ${l}: ${q.reading.text}`).toBeGreaterThanOrEqual(7);
            expect(q.ch!, `${p} ${l}: ${q.reading.text}`).toBeLessThanOrEqual(l);
            expect(kalaItem(q).startsWith(`kala:ms2:${p}:`)).toBe(true);
            if (q.dir !== 'build') {
              expect(q.answer).toBeGreaterThanOrEqual(0);
              expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
            } else expect(q.blocks!.length).toBeGreaterThan(q.tilesAnswer!.length);
          }
          if (REPLY_PARTS2.includes(p) && (p !== 'sudah' || l >= 9) && (p !== 'sedang' || l >= 11)) expect(qs.some((q) => q.dir === 'reply'), `${p} ${l}`).toBe(true);
        }
    }
  });

  it('a part with two chapters open asks half of each round from the learner\'s own chapter', () => {
    const rng = seeded(3);
    for (const [p, l] of [['sudah', 10], ['sudah', 11], ['bila', 11], ['sedang', 11], ['akan', 11]] as Array<[KalaPart, KalaLevel2]>) {
      let own = 0;
      for (let k = 0; k < 40; k++) own += round(p, rng, 8, l).filter((q) => q.ch === l).length;
      expect(own / 40, `${p} ${l}`).toBeGreaterThanOrEqual(4);
    }
  });

  it('Level 1 is unchanged: no level, no Level 2 item; the Level 1 lists and decoys are the chapter 4 ones', () => {
    const rng = seeded(1);
    for (const p of KALA_PARTS) for (const q of round(p, rng)) {
      expect(q.level).toBeUndefined();
      expect(kalaItem(q).startsWith('kala:ms:')).toBe(true);
    }
    expect(allSentences().every((s) => ACTIVITIES.some((a) => a.id === s.act))).toBe(true);
    expect(DECOY_WORDS2).toEqual(expect.arrayContaining(DECOY_WORDS));
    for (const id of TADI_ACTS) expect(ACTIVITIES.some((a) => a.id === id)).toBe(true);
  });
});

describe('Level 2 Guru links', () => {
  it('the chapter 9 to 11 points that link here name a Level 2 page open at their chapter, with a listed Malay line as the label', async () => {
    const { readFileSync } = await import('node:fs');
    const texts = new Set(allSentences(11).flatMap((s) => accepted(s.reading)).map((x) => x.replace(/\.$/, '')));
    let n = 0;
    for (const ch of [9, 10, 11]) {
      const g = JSON.parse(readFileSync(`content/guru/ms/c${String(ch).padStart(2, '0')}.json`, 'utf8'));
      for (const p of g.grammar.points)
        for (const d of p.drills ?? []) {
          const m = /^#\/kala\/ms\/([a-z]+)\/2$/.exec(d.route);
          if (!m) continue;
          n++;
          expect(L2_PART_CHAPTER[m[1] as KalaPart]!, d.route).toBeLessThanOrEqual(ch);
          expect(texts.has(d.label.ms), `${p.id}: ${d.label.ms}`).toBe(true);
          expect(guard([{ text: d.label.ms }], ch), d.label.ms).toEqual([]);
        }
    }
    expect(n).toBe(9);
  });
});

describe('Level 2 Hanashishou links', () => {
  it('every episode is in the pinned index with its Malay chapter; links go back to the part\'s Level 2 screen', () => {
    const eps = hsIndex.episodes as Record<string, Record<string, { ms_chapter: number }>>;
    for (const p of KALA_PARTS) {
      for (const e of HS_EPISODES2[p]) {
        expect(eps[e.pack]?.[e.episode], `${e.pack}/${e.episode}`).toBeTruthy();
        expect(eps[e.pack][e.episode].ms_chapter, `${e.pack}/${e.episode}`).toBe(e.chapter);
        expect((en as Record<string, string>)[`kala.hs.ep.${e.episode}`], e.episode).toBeTruthy();
        expect((ja as Record<string, string>)[`kala.hs.ep.${e.episode}`], e.episode).toBeTruthy();
      }
      const all = hsEpisodes2(p);
      expect(new Set(all.map((e) => `${e.pack}/${e.episode}`)).size).toBe(all.length);
    }
    expect(HS_EPISODES2.bila.map((e) => e.episode)).toContain('lost_wallet');
    const url = hsEpisodeUrl2('https://hs.example/', 'daily-life', 'lost_wallet', 'bila');
    expect(url).toContain('target=ms');
    expect(decodeURIComponent(url)).toContain('#/kala/ms/bila/2');
  });
});

describe('Level 2 records and interface', () => {
  it('migrate() fills state.kala2 apart from state.kala; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.kala2;
    expect(st.migrate(old).kala2).toEqual({});
    const a = st.migrate({ ...st.defaultState(), kala: { ms: { sudah: { plays: 5, best: 7, total: 8 } } }, kala2: { ms: { sudah: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), kala2: { ms: { sudah: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, bila: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.kala2.ms.sudah).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.kala2.ms.bila.best).toBe(5);
    expect(m.kala.ms.sudah).toEqual({ plays: 5, best: 7, total: 8 });
  });

  it('the progress report keeps one Sudah & Selalu line, naming both levels once a Level 2 round was played', () => {
    const one = st.migrate({ ...st.defaultState(), kala: { ms: { sudah: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    expect(buildReportHtml(one, 'en', new Date('2026-12-09T09:00:00Z')).html).not.toContain('Level 2');
    const both = st.migrate({ ...st.defaultState(), kala: { ms: { sudah: { plays: 3, best: 7, total: 8 } } }, kala2: { ms: { bila: { plays: 2, best: 6, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(both, lang, new Date('2026-12-09T09:00:00Z'));
      expect(html.match(/<b>Sudah &amp; Selalu<\/b>/g)).toHaveLength(1);
      const line = html.split('\n').find((l) => l.includes('<b>Sudah &amp; Selalu</b>'))!;
      expect(line).toContain(lang === 'en' ? 'Level 1' : 'レベル1');
      expect(line).toContain(lang === 'en' ? 'Level 2' : 'レベル2');
      expect(line).toContain(`<span lang="ms" class="ms">${KALA_PART_MS.bila}</span>`);
      expect(report.kala2).toEqual({ ms: { bila: { plays: 2, best: 6, total: 8 } } });
    }
  });

  it('every Level 2 key the screens ask for exists in en and ja', () => {
    const keys = ['kala.level2', 'kala.lead2', 'kala.locked', 'kala.day.tadi', 'kala.daily.pagi', 'kala.daily.petang', 'kala.daily.malam', 'kala.chart.l2', 'kala.chart.tadi', 'kala.chart.harian', 'kala.chart.affix'];
    for (const p of KALA_PARTS) keys.push(`kala.l2.${p}`, `kala.hook2.${p}.1`);
    const get = (o: Record<string, unknown>, k: string) => k.split('.').reduce<unknown>((x, p) => (x as Record<string, unknown> | undefined)?.[p], o);
    for (const k of keys) {
      expect(get(en as Record<string, unknown>, k) ?? (en as Record<string, unknown>)[k], `en ${k}`).toBeTruthy();
      expect(get(ja as Record<string, unknown>, k) ?? (ja as Record<string, unknown>)[k], `ja ${k}`).toBeTruthy();
    }
  });
});
