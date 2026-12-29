// Sudah & Selalu (src/core/kala.ts): the word lists against the ledger, the guard (every Malay string the generators can
// produce runs the stage checker at chapter 4, malaysian-form included, and must come out clean), the rounds, the
// frequency rule (rounds grade exact counts only), the learner record, and the review file docs/review/kala-ms-lines.csv.
//
// Remake the review file after a change to the generators: KALA_REVIEW_WRITE=1 npx vitest run tests/unit/kala.test.ts
// (Level 1 rows first, then the Level 2 rows, each marked «<part> L2 (chN)»; Level 2 itself is tested in kala2.test.ts.)
import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Checker, isExtensionPlace, loadLedger, placedChapter } from '../../tools/stage-rules.mjs';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import msUi from '../../i18n/ms.json';
import hsIndex from '../../content/concepts/hanashishou-index.json';
import conceptsJson from '../../content/concepts/concepts.json';
import { accepted, indonesianForms } from '../../src/core/nombor';
import {
  ACTIVITIES, activitiesFor, AKAN_WHEN, allExchanges, allSentences, APPROX, approxSentence, AWAK, buildMatches, DECOY_WORDS, HS_CONCEPT, hsEpisodeUrl, HS_EPISODES, KALA_CHAPTER,
  isLevel2, KALA_L2_CHAPTER, KERAP, KERAP_LINES, kerapLines, kerapSentence, sentenceChapter, KALA_JA_REVIEW, KALA_PART_MS, KALA_PARTS, LADDER, listed, PART_FORMS, partSentences, questionStrings, round, rungOf, sentenceQuestion, SUBJECTS, subjectsFor, WHEN, WORDS,
  type Rng,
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

const ledger = loadLedger() as Array<Record<string, string>>;
const byId = new Map(ledger.map((r) => [r.ID, r]));
const corePlaced = (id: string) => {
  const r = byId.get(id)!;
  return isExtensionPlace(r['Kata-Kata place']) ? null : placedChapter(r['Kata-Kata place']);
};

/** A Malay string as the drill shows it: the text, and the label it carries on screen (spoken forms are labelled). */
interface Shown { text: string; label?: string }

/** Every Malay string the drill can show or speak, in teaching order (a standard form before its labelled spoken form). */
function everyString(): Shown[] {
  const out: Shown[] = [];
  const reading = (r: { text: string; variants: Array<{ text: string; label: string }> }) => {
    out.push({ text: r.text });
    for (const v of r.variants) out.push({ text: v.text, label: v.label });
  };
  for (const s of allSentences()) reading(s.reading);
  for (const e of allExchanges()) {
    out.push({ text: e.question.ms });
    for (const o of e.options) out.push({ text: o });
    reading(e.answer);
  }
  for (const a of activitiesFor('kali'))
    for (const s of subjectsFor(a))
      for (let n = 0; n <= 7; n++) {
        const x = approxSentence(n, s.id, a.id);
        if (x) out.push({ text: x.text });
      }
  for (const w of DECOY_WORDS) out.push({ text: w });
  // «kerap» (S2b, 10 Dec 2026): the chapter 4 line beside the ladder (the explorer and the chart; never asked).
  for (const k of kerapLines()) out.push({ text: k.text });
  out.push({ text: 'kerap' });
  // The ladder's five words, shown as the rungs of the % ladder (explorer and chart).
  for (const r of LADDER) out.push({ text: r.word });
  for (const p of KALA_PARTS) out.push({ text: KALA_PART_MS[p] });
  // The explorer's form buttons («akan … esok», «belum pernah»): the words of the forms and time words.
  for (const w of ['sudah', 'belum', 'sedang', 'masih', 'akan', 'pernah', 'belum pernah', 'baru', ...Object.keys(WHEN)]) out.push({ text: w });
  return out;
}

/** The guard: the stage checker at chapter 4 (every check, malaysian-form included) plus Nombor & Masa's own Indonesian list. */
function guard(strings: Shown[]): string[] {
  const checker = new Checker();
  const segments = strings.map((s, i) => ({
    unit: 'kala-ms',
    chapter: KALA_CHAPTER,
    source: `kala|${i}`,
    text: s.text,
    // On screen a spoken form carries its label («Spoken» / 話し言葉), as the chapter 4 card «sudah / dah» does.
    source_text: s.label === 'spoken' ? `Spoken: ${s.text}` : s.text,
    kind: 'model',
  }));
  const r = checker.inspect(segments);
  const found = [
    ...Object.values(r.violations as Record<string, { check: string; term: string; reasons: string[] }>).map((v) => `${v.check}: ${v.term} (${v.reasons.join(' ')})`),
    ...Object.values(r.ledger_gaps as Record<string, { term: string }>).map((v) => `ledger gap: ${v.term}`),
  ];
  // Nombor & Masa's list reads «minggu» as the Indonesian name for Sunday (Malaysian: Ahad). Here «minggu depan» is
  // "next week", standard Malaysian (L-0167 + L-0173), so only that phrase is set aside; «hari Minggu» is still caught.
  for (const s of strings) for (const f of indonesianForms(s.text.replace(/\bminggu depan\b/gi, ''))) found.push(`indonesian: ${s.text}: ${f}`);
  return found;
}

describe('word lists', () => {
  it('every ledger ID exists, its Malay is the word, and it is placed at chapter 4 or earlier (core, not extension)', () => {
    const ids: Array<[string, string]> = [
      ...SUBJECTS.map((s) => [s.ledger, s.ms] as [string, string]),
      [AWAK.ledger, AWAK.ms],
      ...ACTIVITIES.flatMap((a) => a.ledger.map((id) => [id, ''] as [string, string])),
      ...Object.entries(WHEN).flatMap(([w, x]) => x.ledger.map((id) => [id, x.ledger.length === 1 ? w : ''] as [string, string])),
      ...Object.entries(WORDS).flatMap(([w, list]) => list.map((id) => [id, w] as [string, string])),
    ];
    for (const [id, word] of ids) {
      const row = byId.get(id);
      expect(row, id).toBeTruthy();
      expect(row!['Review status']).not.toBe('Retired');
      if (word) expect(row!.Malay.toLowerCase().split('/').map((x) => x.trim()), id).toContain(word.toLowerCase());
      const ch = corePlaced(id);
      expect(ch, `${id} ${row!.Malay} ${row!['Kata-Kata place']}`).not.toBeNull();
      expect(ch!).toBeLessThanOrEqual(KALA_CHAPTER);
    }
    // Every word of every activity phrase has its row listed.
    for (const a of ACTIVITIES) {
      const words = a.ledger.flatMap((id) => byId.get(id)!.Malay.toLowerCase().split('/').map((x) => x.trim()));
      for (const w of a.ms.toLowerCase().split(' ')) expect(words, `${a.id}: ${w}`).toContain(w);
    }
  });

  it('«seminggu» and «sebulan» are whole words placed from Ch4 (Sam, 10 Dec 2026, Journal 341); the rules teach no se- + time noun', () => {
    // L-1275 «Ch4; Ch10 (unit 10A)» and L-1063 «Ch4; Ch7»: a «ChA; ChB» cell is placed at its earliest chapter (as L-0359 kotak «Ch8; Ch15»).
    expect(placedChapter(byId.get('L-1275')!['Kata-Kata place'])).toBe(4);
    expect(placedChapter(byId.get('L-1063')!['Kata-Kata place'])).toBe(4);
    expect(placedChapter(byId.get('L-0359')!['Kata-Kata place'])).toBe(8);
    expect(corePlaced('L-1275')).toBe(4);
    expect(corePlaced('L-0167')).toBe(4);
    const rules = JSON.parse(readFileSync(new URL('../../content/rules/stage-rules.json', import.meta.url), 'utf8'));
    const time = rules.affix_senses.find((x: any) => x.sense === 'se- + time noun');
    expect(time.chapter).toBeNull();
    expect(rules.format.ledger_rows_and_chapters).toContain('Sam, 10 Dec 2026, Journal 342');
  });

  it('words left out of Level 1 really are later or missing in the ledger (the report lists them)', () => {
    const forms = (w: string) => ledger.filter((r) => r.Malay.toLowerCase().split('/').map((x) => x.trim()).includes(w));
    // tadi: Ch9 (the plan puts it at Level 2); kala: no row.
    // telah: L-2048 since 12 Dec 2026 (Sam: «Add them to the sheet»), taught from Kelas c17 (ms-c17-026, formal register), so later than Level 1.
    expect(forms('tadi').map((r) => placedChapter(r['Kata-Kata place']))).toEqual([9]);
    for (const w of ['kala']) expect(forms(w), w).toEqual([]);
    // kekerapan: taught from Kelas c33 since 29 Dec 2026, so later than Level 1.
    expect(forms('kekerapan').map((r) => placedChapter(r['Kata-Kata place']))).toEqual([33]);
    // sering: L-2346 since 22 Dec 2026 (Hanashishou Level Check word, Sam: «develop everything»), taught from Kelas c25 since 29 Dec 2026 (ms-c25-110), so later than Level 1.
    expect(forms('sering').map((r) => placedChapter(r['Kata-Kata place']))).toEqual([25]);
    expect(forms('telah').map((r) => [r.ID, r['Kata-Kata place']])).toEqual([['L-2048', 'Ch17']]);
    // kerap was a «Ch4 (extension)» row (the ⚡ 4 word); since 10 Dec 2026 (Sam, Journal 343 to 345) it is core Ch4 with a Kelas card (ms-c04-076).
    expect(forms('kerap').map((r) => [r.ID, r['Kata-Kata place'], corePlaced(r.ID)])).toEqual([['L-1498', 'Ch4', 4]]);
  });
});

describe('the guard', () => {
  const strings = everyString();

  it('every generated Malay string passes the stage checker at chapter 4 and the Malaysian-form checks', () => {
    const unique = new Set(strings.map((s) => s.text));
    console.log(`kala guard: ${unique.size} distinct Malay strings (${strings.length} in teaching order)`);
    expect(unique.size).toBeGreaterThan(700);
    expect(guard(strings)).toEqual([]);
  });

  it('fails on a blocked word: a later chapter, an affix, no ledger row, an Indonesian form, an unlabelled spoken form', () => {
    const blocked: Array<[string, RegExp]> = [
      ['Saya minum kopi setiap hari.', /ledger: kopi/],
      ['Saya pergi ke pejabat.', /ledger: ke\b/],
      ['Dia bekerja dua kali seminggu.', /affix: bekerja/],
      ['Saya makan durian.', /ledger gap: durian/],
      ['Saya telah makan.', /ledger: telah/],
      ['Dia sering main golf.', /ledger: sering/],
      ['Saya tadi makan.', /ledger: tadi/],
      ['Dia main golf hari Minggu.', /malaysian-form|indonesian/],
    ];
    for (const [text, re] of blocked) expect(guard([{ text }]).join('\n'), text).toMatch(re);
    // «dah» with no standard form before it and no Spoken label: the register check stops it.
    expect(guard([{ text: 'Saya dah makan.' }]).join('\n')).toMatch(/register: dah/);
    // The same line after «sudah» and with its label passes, as the drill shows it.
    expect(guard([{ text: 'Saya sudah makan.' }, { text: 'Saya dah makan.', label: 'spoken' }])).toEqual([]);
  });

  it('the guard is complete: every string a round shows is in the enumerated set', () => {
    const known = new Set(strings.map((s) => s.text));
    // Build tiles are single words: each must be a word of an enumerated string (so the guard has read it).
    const knownWords = new Set(strings.flatMap((s) => s.text.toLowerCase().replace(/[.?!,]/g, '').split(/\s+/)));
    const rng = seeded(42);
    for (const p of KALA_PARTS)
      for (let k = 0; k < 150; k++)
        for (const q of round(p, rng)) {
          for (const t of q.blocks ?? []) expect(knownWords.has(t.toLowerCase()), `${p} tile: ${t}`).toBe(true);
          for (const s of questionStrings(q)) if (!q.blocks || s !== q.blocks.join(' ')) expect(known.has(s), `${p}: ${s}`).toBe(true);
        }
  });
});

describe('sentences', () => {
  it('standard forms first: «dah» and «tengah» are only ever a labelled spoken variant, never required', () => {
    for (const s of allSentences()) {
      expect(s.reading.text).not.toMatch(/\b(dah|tengah)\b/);
      for (const v of s.reading.variants) if (/\b(dah|tengah)\b/.test(v.text)) expect(v.label).toBe('spoken');
    }
    for (const e of allExchanges()) expect(e.answer.text).not.toMatch(/\bdah\b/i);
  });

  it('the verb never changes: the same activity phrase appears in every form', () => {
    for (const s of allSentences()) expect(s.reading.text).toContain(ACTIVITIES.find((a) => a.id === s.act)!.ms);
  });

  it('every sentence has an English and a Japanese meaning (Japanese is a draft)', () => {
    expect(KALA_JA_REVIEW).toBe('pending');
    for (const s of allSentences()) {
      expect(s.en).toMatch(/^[A-Z].*\.$/);
      expect(s.ja).toMatch(/。$/);
      expect(`${s.en} ${s.ja}`).not.toMatch(/undefined|\{/);
    }
  });

  it('counts per part', () => {
    const n = Object.fromEntries(KALA_PARTS.map((p) => [p, partSentences(p).length]));
    expect(Object.values(n).every((x) => x > 30)).toBe(true);
    expect(allSentences().length).toBe(Object.values(n).reduce((a, b) => a + b, 0));
  });
});

describe('wrong options are plausible', () => {
  // A wrong sentence is the same person and the same activity in another aspect or time form the drill lists for that activity
  // («Saya masih makan» for «Saya sudah makan»); a wrong reply is something one can say about the question asked. Never a past
  // word as the answer to a question about the future.
  const norm = (t: string) => t.replace(/[.?!,]/g, '').toLowerCase().split(/\s+/).join(' ');
  const byText = new Map<string, ReturnType<typeof allSentences>>();
  for (const x of allSentences()) for (const t of accepted(x.reading)) byText.set(norm(t), [...(byText.get(norm(t)) ?? []), x]);

  it('read and pick: every wrong option is a listed sentence of the same subject and activity, in a form that activity takes', () => {
    const rng = seeded(31);
    for (const part of KALA_PARTS)
      for (const s of partSentences(part))
        for (const dir of ['read', 'pick'] as const) {
          const q = sentenceQuestion(s, dir, rng);
          q.options.forEach((o, i) => {
            if (i === q.answer) return;
            const label = `${part}: «${s.reading.text}» (${dir})`;
            if (dir === 'read') {
              expect(o.kind).toBe('ms');
              const cs = byText.get(norm((o as { text: string }).text));
              expect(cs, `${label} offered ${JSON.stringify(o)}`).toBeTruthy();
              expect(cs!.some((c) => c.subject === s.subject && c.act === s.act && listed(c.form, c.subject, c.act, c.when)), `${label} offered ${JSON.stringify(o)}`).toBe(true);
            } else {
              // A wrong picture is another timeline or week strip of the same activity.
              expect(o.kind === 'line' || o.kind === 'week', label).toBe(true);
              expect((o as { act: string }).act, label).toBe(s.act);
            }
          });
        }
  });

  it('reply: «akan» questions are answered with a time ahead («Esok», «Lusa», «Minggu depan», «Hari ini»), never «Semalam»; the others offer only counts, days and «Sudah / Belum / Tidak»', () => {
    for (const e of allExchanges()) {
      expect(e.options.filter((o) => o !== e.answer.text).length, e.question.ms).toBeGreaterThanOrEqual(2);
      for (const o of e.options) {
        const label = `${e.part}: «${e.question.ms}» offered «${o}»`;
        if (e.part === 'akan') expect([...AKAN_WHEN.map((w) => `${w[0].toUpperCase()}${w.slice(1)}.`), 'Hari ini.'], label).toContain(o);
        if (e.part === 'sudah') expect(['Sudah.', 'Belum.', 'Tidak.'], label).toContain(o);
        if (e.part === 'bila') expect(['Semalam.', 'Hari ini.', 'Esok.', 'Lusa.'], label).toContain(o);
        if (e.part === 'kali') expect(o === 'Tidak pernah.' || o === 'Setiap hari.' || /^(Sekali|Dua kali|Tiga kali|Empat kali|Lima kali|Enam kali) seminggu\.$/.test(o), label).toBe(true);
      }
    }
  });
});

describe('rounds', () => {
  it('8 questions per part; the answer is right; options differ; build tiles hold the sentence; replies where a part has them', () => {
    const rng = seeded(7);
    for (const p of KALA_PARTS)
      for (let k = 0; k < 60; k++) {
        const qs = round(p, rng);
        expect(qs).toHaveLength(8);
        for (const q of qs) {
          if (q.dir === 'build') {
            expect(buildMatches(q, q.tilesAnswer!)).toBe(true);
            for (const w of q.tilesAnswer!) expect(q.blocks).toContain(w);
            expect(q.blocks!.length).toBe(q.tilesAnswer!.length + 2);
            continue;
          }
          expect(q.options.length).toBeGreaterThanOrEqual(3);
          expect(new Set(q.options.map((o) => JSON.stringify(o))).size).toBe(q.options.length);
          const right = q.options[q.answer];
          if (q.dir === 'pick') expect(right).toEqual(q.shown.kind === 'ms' ? expect.anything() : q.shown);
          else expect(right).toEqual({ kind: 'ms', text: q.reading.text });
          // No wrong option is also an accepted form of the answer.
          const ok = new Set(accepted(q.reading));
          q.options.forEach((o, i) => i !== q.answer && o.kind === 'ms' && expect(ok.has(o.text)).toBe(false));
        }
        if (['sudah', 'akan', 'kali', 'bila'].includes(p)) expect(qs.some((q) => q.dir === 'reply')).toBe(true);
      }
  });

  it('frequency rounds grade exact counts only: setiap hari, tidak pernah, sekali / X kali seminggu (Sam, 3 Dec 2026)', () => {
    const rng = seeded(11);
    const approxWords = /\b(selalu|biasanya|kadang-kadang|jarang|kerap)\b/;
    const exact = /((^|\s)tidak pernah[ .]|(setiap hari|sekali seminggu|seminggu sekali|(dua|tiga|empat|lima|enam) kali seminggu)\.$)/i;
    for (let k = 0; k < 200; k++)
      for (const q of round('kali', rng)) {
        for (const s of questionStrings(q)) expect(s).not.toMatch(approxWords);
        expect(q.reading.text).toMatch(exact);
      }
    // The approximate words appear only in the explorer's label, never as an accepted answer.
    for (const s of partSentences('kali')) for (const a of accepted(s.reading)) expect(a).not.toMatch(approxWords);
    expect(Object.values(APPROX).filter(Boolean).sort()).toEqual(['biasanya', 'biasanya', 'kadang-kadang', 'kadang-kadang', 'kadang-kadang', 'selalu', 'selalu']);
  });

  it('no week count maps to «jarang»: it means about once a month or once in two months (Sam, 4 Dec 2026)', () => {
    for (let n = 0; n <= 7; n++) {
      expect(APPROX[n]).not.toBe('jarang');
      expect(rungOf(n)).not.toBe('jarang');
      for (const a of activitiesFor('kali'))
        for (const s of subjectsFor(a)) {
          const x = approxSentence(n, s.id, a.id);
          if (x) {
            expect(x.word).not.toBe('jarang');
            expect(x.text).not.toMatch(/\bjarang\b/);
            expect(x.en).not.toMatch(/rarely/);
          }
        }
    }
  });

  it('«kerap» (L-1498, core Ch4 since 10 Dec 2026) is a rough word beside the ladder: curated lines only, no rung, no count, never asked or offered (Sam, Journal 343 to 345)', () => {
    expect(corePlaced('L-1498')).toBe(4);
    expect(byId.get('L-1498')!.Malay).toBe(KERAP.word);
    expect(KERAP.ledger).toEqual(['L-1498']);
    // Not on the ladder or the strip's mapping: no percentage, no count of days.
    expect(LADDER.map((r) => r.word)).not.toContain('kerap');
    expect(Object.values(APPROX)).not.toContain('kerap');
    for (let n = 0; n <= 7; n++) {
      expect(rungOf(n)).not.toBe('kerap');
      for (const a of activitiesFor('kali')) for (const s of subjectsFor(a)) expect(approxSentence(n, s.id, a.id)?.text ?? '').not.toMatch(/\bkerap\b/);
    }
    // The lines of the S2b proposals: one at chapter 4 (Level 1), two at chapter 10 (Level 2).
    expect(KERAP_LINES.map((l) => [l.subject, l.act, l.ch])).toEqual([['saya', 'golf', 4], ['saya', 'bersenam', 10], ['dia', 'berenang', 10]]);
    expect(kerapLines().map((k) => k.text)).toEqual(['Saya kerap main golf.']);
    expect(kerapLines(9).map((k) => k.text)).toEqual(['Saya kerap main golf.']);
    expect(kerapLines(10).map((k) => k.text)).toEqual(['Saya kerap main golf.', 'Saya kerap bersenam.', 'Dia kerap berenang.']);
    expect(kerapSentence('saya', 'golf')).toMatchObject({ text: 'Saya kerap main golf.', en: 'I often play golf.', ja: '私はよくゴルフをします。', ch: 4 });
    expect(kerapSentence('dia', 'berenang', 10)).toMatchObject({ text: 'Dia kerap berenang.', en: 'He/She often swims.', ch: 10 });
    expect(kerapSentence('dia', 'golf')).toBeNull();
    expect(kerapSentence('saya', 'bersenam')).toBeNull(); // chapter 10: not at Level 1
    // No round, answer or option, in any part, ever shows it.
    const rng = seeded(21);
    for (const p of KALA_PARTS)
      for (let k = 0; k < 120; k++) for (const q of round(p, rng)) for (const str of questionStrings(q)) expect(str, `${p}: ${str}`).not.toMatch(/\bkerap\b/);
    for (const e of allExchanges()) for (const o of [e.question.ms, ...e.options, ...accepted(e.answer)]) expect(o).not.toMatch(/\bkerap\b/);
    for (const x of allSentences()) for (const a of accepted(x.reading)) expect(a).not.toMatch(/\bkerap\b/);
  });

  it('every count 0 to 7 maps to its word: 7 and 6 selalu, 5 and 4 biasanya, 3 to 1 kadang-kadang, 0 none («tidak pernah» is exact)', () => {
    expect(APPROX).toEqual({ 0: null, 1: 'kadang-kadang', 2: 'kadang-kadang', 3: 'kadang-kadang', 4: 'biasanya', 5: 'biasanya', 6: 'selalu', 7: 'selalu' });
    expect([7, 6, 5, 4, 3, 2, 1, 0].map((n) => rungOf(n))).toEqual(['selalu', 'selalu', 'biasanya', 'biasanya', 'kadang-kadang', 'kadang-kadang', 'kadang-kadang', 'tidak pernah']);
    // The explorer's approximate sentence follows the mapping («Saya kadang-kadang main golf.») and none exists for 0.
    expect(approxSentence(1, 'saya', 'golf')!.text).toBe('Saya kadang-kadang main golf.');
    expect(approxSentence(3, 'saya', 'golf')!.text).toBe('Saya kadang-kadang main golf.');
    expect(approxSentence(4, 'dia', 'masak')!.text).toBe('Dia biasanya masak.');
    expect(approxSentence(6, 'kami', 'badminton')!.text).toBe('Kami selalu main badminton.');
    expect(approxSentence(0, 'saya', 'golf')).toBeNull();
  });

  it('the % ladder: five rungs with Sam\'s approximate shares and Japanese anchors; «jarang» is explained in English and Japanese only (Sam, 4 Dec 2026)', () => {
    expect(LADDER.map((r) => [r.word, r.pct, r.ja])).toEqual([
      ['selalu', '~90–100%', 'いつも'],
      ['biasanya', '~70–80%', 'たいてい・ふだん'],
      ['kadang-kadang', '~30–50%', 'ときどき'],
      ['jarang', '~10% or less', 'めったに〜ない'],
      ['tidak pernah', '0%', '全然〜ない'],
    ]);
    const jarang = LADDER.find((r) => r.word === 'jarang')!;
    expect(jarang.explain).toEqual({ en: 'about once a month or less', ja: '月に1回以下' });
    expect(jarang.explain!.en + jarang.explain!.ja).not.toMatch(/\b(jarang|sebulan|sekali|kali)\b/i);
    expect(LADDER.filter((r) => r.explain).map((r) => r.word)).toEqual(['jarang']);
    // No rung is computed from a week strip: no "X/7 = Y%" figure anywhere in the ladder's text.
    for (const r of LADDER) expect(JSON.stringify(r)).not.toMatch(/\d\s*\/\s*7/);
    // Every ladder word is a chapter 4 ledger row.
    for (const r of LADDER) for (const w of r.word.split(' ')) expect(WORDS[r.word] ?? WORDS[w]).toBeTruthy();
  });

  it('pictures never repeat between the right option and a wrong one, and confusable forms are never rivals', () => {
    const rng = seeded(3);
    for (const p of KALA_PARTS)
      for (let k = 0; k < 80; k++)
        for (const q of round(p, rng)) {
          if (q.dir !== 'read') continue;
          const texts = q.options.map((o) => (o.kind === 'ms' ? o.text : ''));
          const has = (re: RegExp) => texts.some((x) => re.test(x));
          if (has(/ baru /) ) expect(has(/ sudah /)).toBe(false);
          if (has(/ masih /)) expect(has(/ sedang /)).toBe(false);
        }
  });

  it('every sentence of every part can be asked as read, pick and build, with at least two fair wrong options', () => {
    const rng = seeded(5);
    for (const p of KALA_PARTS)
      for (const s of partSentences(p))
        for (let k = 0; k < 3; k++)
          for (const dir of ['read', 'pick', 'build'] as const) {
            const q = sentenceQuestion(s, dir, rng);
            if (dir !== 'build') expect(q.options.length, `${dir} ${s.reading.text}`).toBeGreaterThanOrEqual(3);
          }
  });

  it('distractor sentences are listed (so the guard has read them)', () => {
    for (const p of KALA_PARTS) for (const f of PART_FORMS[p]) for (const s of partSentences(p).filter((x) => x.form === f)) expect(listed(s.form, s.subject, s.act, s.when)).toBe(true);
  });
});

describe('Hanashishou links (B.5)', () => {
  it('every episode is in the pinned index, Malay chapter as given; frequency has none; no Focus links', () => {
    const eps = hsIndex.episodes as Record<string, Record<string, { ms_chapter: number }>>;
    for (const p of KALA_PARTS)
      for (const e of HS_EPISODES[p]) {
        expect(eps[e.pack]?.[e.episode], `${e.pack}/${e.episode}`).toBeTruthy();
        expect(eps[e.pack][e.episode].ms_chapter).toBe(e.chapter);
        expect((en as Record<string, string>)[`kala.hs.ep.${e.episode}`]).toBeTruthy();
        expect((ja as Record<string, string>)[`kala.hs.ep.${e.episode}`]).toBeTruthy();
      }
    expect(HS_EPISODES.kali).toEqual([]);
    expect(HS_EPISODES.sudah.some((e) => e.episode === 'standup_update')).toBe(true);
  });

  // Hanashishou's own allowlist for `back` (SPEC 8.2, src/app/links.ts), copied.
  const BACK_OK = /^#\/(kala|banding|nombor)(\/[A-Za-z0-9_-]+)*$|^#\/sedia\/[0-9]+(\/[A-Za-z0-9_-]+)?$|^#\/konsep\/[A-Za-z0-9_-]+$|^#\/main(\/[A-Za-z0-9_-]+)?$|^#\/jambatan$/;

  it('episode links carry target=ms, from, concept and back; the concept lists the part in concepts.json', () => {
    const base = 'https://hanashishou.example/';
    expect(hsEpisodeUrl(base, 'office', 'standup_update', 'sudah')).toBe(
      `${base}#/play/office/standup_update?target=ms&from=katakata&concept=tense-aspect&back=%23%2Fkala%2Fms%2Fsudah`,
    );
    const concepts = (conceptsJson as { concepts: Array<{ id: string; rungs: { ms?: Record<string, string[]> } }> }).concepts;
    for (const p of KALA_PARTS) {
      const c = concepts.find((x) => x.id === HS_CONCEPT[p]);
      expect(c, p).toBeTruthy();
      expect(Object.values(c!.rungs.ms ?? {}).flat(), p).toContain(`#/kala/ms/${p}`);
      for (const e of HS_EPISODES[p]) {
        const u = new URL(hsEpisodeUrl(base, e.pack, e.episode, p));
        const [path, query] = u.hash.slice(1).split('?');
        expect(path).toBe(`/play/${e.pack}/${e.episode}`);
        const q = new URLSearchParams(query);
        expect([...q.keys()].sort()).toEqual(['back', 'concept', 'from', 'target']);
        expect(q.get('target')).toBe('ms');
        expect(q.get('from')).toBe('katakata');
        expect(q.get('concept')).toBe(HS_CONCEPT[p]);
        expect(q.get('back')).toBe(`#/kala/ms/${p}`);
        expect(BACK_OK.test(q.get('back')!), q.get('back')!).toBe(true);
      }
    }
  });
});

describe('learner record and report', () => {
  it('migrate() fills state.kala; old saves load; merge keeps the best of both', () => {
    const old = st.defaultState() as Partial<AppState> & Record<string, unknown>;
    delete old.kala;
    expect(st.migrate(old).kala).toEqual({});
    const a = st.migrate({ ...st.defaultState(), kala: { ms: { sudah: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } } } as AppState & Record<string, unknown>);
    const b = st.migrate({ ...st.defaultState(), kala: { ms: { sudah: { plays: 1, best: 8, total: 8, last: '2026-12-03T00:00:00Z' }, kali: { plays: 1, best: 5, total: 8 } } } } as AppState & Record<string, unknown>);
    const m = mergeStates(a, b);
    expect(m.kala.ms.sudah).toEqual({ plays: 2, best: 8, total: 8, last: '2026-12-03T00:00:00Z' });
    expect(m.kala.ms.kali.best).toBe(5);
  });

  it('the progress report has one Sudah & Selalu line', () => {
    const s = st.migrate({ ...st.defaultState(), kala: { ms: { akan: { plays: 3, best: 7, total: 8 } } } } as AppState & Record<string, unknown>);
    for (const lang of ['en', 'ja'] as const) {
      const { html, report } = buildReportHtml(s, lang, new Date('2026-12-03T09:00:00Z'));
      expect(html.match(/<b>Sudah &amp; Selalu<\/b>/g)).toHaveLength(1);
      expect(html).toContain('<span lang="ms" class="ms">Akan</span>');
      expect(report.kala).toEqual({ ms: { akan: { plays: 3, best: 7, total: 8 } } });
    }
  });
});

describe('interface text', () => {
  it('every kala.* key exists in en and ja; the Malay interface text passes the Malaysian-form check', () => {
    const e = Object.keys(en).filter((k) => k.startsWith('kala.') || k === 'mode.kala');
    const j = new Set(Object.keys(ja));
    expect(e.filter((k) => !j.has(k))).toEqual([]);
    const m = Object.keys(msUi).filter((k) => k.startsWith('kala.') || k === 'mode.kala');
    expect(m.length).toBeGreaterThan(15);
    const texts = m.map((k) => (msUi as Record<string, string>)[k]);
    const r = new Checker().inspect(texts.map((text, i) => ({ unit: 'kala-ui', chapter: null, source: `ui|${i}`, text, kind: 'model' })));
    expect(Object.values(r.violations as Record<string, { check: string }>).filter((v) => v.check === 'malaysian-form')).toEqual([]);
  });
});

// ---------------------------------------------------------------- review file

const csv = (x: string) => (/[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x);

/** One row per distinct Malay string, in part and form order: what Sam reads (G = OK, H = Fix, as the ⚡ review sheet). */
function reviewCsv(): string {
  const rows: string[][] = [];
  const seen = new Set<string>();
  const add = (part: string, type: string, ms: string, en: string, ja: string) => {
    if (seen.has(ms)) return;
    seen.add(ms);
    rows.push([part, type, ms, en, ja, KALA_JA_REVIEW, '', '']);
  };
  for (const p of KALA_PARTS) {
    for (const s of partSentences(p)) {
      add(p, `sentence (${s.form}${s.when && s.form === 'akan' ? ' ' + s.when : ''})`, s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(p, `variant: ${v.label}`, v.text, s.en, s.ja);
    }
    for (const e of allExchanges().filter((x) => x.part === p)) {
      add(p, 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(p, 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(p, `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(p, 'reply option (wrong here)', o, '', '');
    }
    if (p === 'kali')
      for (const a of activitiesFor('kali'))
        for (const s of subjectsFor(a))
          for (let n = 1; n <= 7; n++) {
            const x = approxSentence(n, s.id, a.id);
            if (x) add(p, `explorer approximate label (${n} days a week, not graded)`, x.text, x.en, x.ja);
          }
    if (p === 'kali')
      for (const k of kerapLines()) add(p, 'explorer rough word «kerap» (not on the ladder, not graded)', k.text, k.en, k.ja);
    if (p === 'kali') {
      // Sam, 4 Dec 2026: the % ladder. The Japanese anchors are drafts (ja_review pending) for Sam's native read.
      for (const r of LADDER) add(p, `frequency ladder rung (${r.pct}, approximate, not graded)`, r.word, r.en, r.ja);
      for (const r of LADDER) if (r.explain) rows.push([p, `frequency ladder: ${r.word} explained (English and Japanese only, no Malay)`, '', r.explain.en, r.explain.ja, KALA_JA_REVIEW, '', '']);
    }
  }
  // Level 2 (chapters 9 to 11): the new lines only, each part marked with its level and the chapter of the line («sudah L2 (ch9)»).
  for (const p of KALA_PARTS) {
    const tag = (ch: number) => `${p} L2 (ch${ch})`;
    for (const s of partSentences(p, KALA_L2_CHAPTER).filter(isLevel2)) {
      const when = s.form === 'akan' ? ' ' + s.when : s.form === 'harian' ? ` ${s.at!.dp} ${s.at!.hour}` : '';
      add(tag(sentenceChapter(s)), `sentence (${s.form}${when})`, s.reading.text, s.en, s.ja);
      for (const v of s.reading.variants) add(tag(sentenceChapter(s)), `variant: ${v.label}`, v.text, s.en, s.ja);
    }
    for (const e of allExchanges(KALA_L2_CHAPTER).filter((x) => x.part === p)) {
      add(tag(e.ch!), 'reply question', e.question.ms, e.question.en, e.question.ja);
      add(tag(e.ch!), 'reply answer', e.answer.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const v of e.answer.variants) add(tag(e.ch!), `reply answer variant: ${v.label}`, v.text, e.answerMeaning.en, e.answerMeaning.ja);
      for (const o of e.options) add(tag(e.ch!), 'reply option (wrong here)', o, '', '');
    }
    if (p === 'kali')
      for (const a of activitiesFor('kali', 'kali-2', KALA_L2_CHAPTER).filter((x) => x.ch))
        for (const s of subjectsFor(a))
          for (let n = 1; n <= 7; n++) {
            const x = approxSentence(n, s.id, a.id);
            if (x) add(tag(a.ch!), `explorer approximate label (${n} days a week, not graded)`, x.text, x.en, x.ja);
          }
    if (p === 'kali')
      for (const k of kerapLines(KALA_L2_CHAPTER).filter((x) => x.ch === 10)) add(tag(k.ch), 'explorer rough word «kerap» (not on the ladder, not graded)', k.text, k.en, k.ja);
  }
  const head = ['part', 'type', 'Malay', 'English', 'Japanese (draft)', 'ja_review', 'OK', 'Fix'];
  return '﻿' + [head, ...rows].map((r) => r.map(csv).join(',')).join('\n') + '\n';
}

describe('review file', () => {
  it('docs/review/kala-ms-lines.csv lists every generated sentence (remake: KALA_REVIEW_WRITE=1)', () => {
    const file = new URL('../../docs/review/kala-ms-lines.csv', import.meta.url);
    const want = reviewCsv();
    if (process.env.KALA_REVIEW_WRITE) writeFileSync(file, want);
    expect(readFileSync(file, 'utf8')).toBe(want);
    console.log(`kala review file: ${want.split('\n').length - 2} rows`);
  });
});
