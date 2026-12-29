// Variety check (Sam, 22 Dec 2026: «so that it never presents itself as the same one»; concept review, src/core/review.ts).
// A missed question comes back as a different question on the same concept, so every concept needs enough questions:
// VARIETY_MIN distinct questions per concept (a trainer part at a level, a Jangan Silap! step, a Lanjutan set or part (Kata Majmuk too), an A·B·C
// step, a Tahap 3 unit's words or register pairs), drawn from VARIETY_SAMPLES seeded rounds. Susun Ayat frames need SUSUN_MIN sentences, Bacaan passages BACAAN_MIN
// questions in their bank. A concept below its floor fails unless THIN lists it with a reason.
// `npm run variety:doc` (VARIETY_WRITE=1) rewrites docs/variety.md, the table of every concept and its count; the test fails
// when that file is stale.
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { BANDING_PARTS, bandingItem, round as bandingRound } from '../../src/core/banding';
import { L2_PARTS as BANDING_L2, bandingItem2, round2 as bandingRound2 } from '../../src/core/banding2';
import { EN_PARTS, enKalaItem, enRound } from '../../src/core/kala-en';
import { KALA_PARTS, kalaItem, l2Open as kalaL2Open, round as kalaRound, type KalaLevel2 } from '../../src/core/kala';
import { PARTS as NOMBOR_PARTS, round as nomborRound } from '../../src/core/nombor';
import { nomborItem } from '../../src/core/mistakes';
import { SAMBUNG_PARTS, round as sambungRound, sambungItem } from '../../src/core/sambung';
import { L2_PARTS as SAMBUNG_L2, round2 as sambungRound2, sambungItem2 } from '../../src/core/sambung2';
import { SIFAT_PARTS, round as sifatRound, round2 as sifatRound2, sifatItem, l2Open as sifatL2Open, type SifatLevel2 } from '../../src/core/sifat';
import { ABC_STEPS, abcRound } from '../../src/core/sifat-abc';
import { SILAP_STEPS, itemId as silapItemId, silapRound } from '../../src/core/silap';
import { IMB_PARTS, imbRound } from '../../src/core/imbuhan';
import { SIMPULAN_SETS, simpulanRound } from '../../src/core/simpulan';
import { MAJMUK_SETS, majmukRound } from '../../src/core/majmuk';
import { variants } from '../../src/core/susun';
import { UNITS as TAHAP3_UNITS, larasRound, wordRound } from '../../src/core/tahap3';
import type { Frame } from '../../src/core/types';

/** Distinct questions a concept needs. */
export const VARIETY_MIN = 6;
/** Sentences a Susun Ayat frame needs (its example and its alternatives). */
export const SUSUN_MIN = 5;
/** Questions a Bacaan passage needs in its bank. */
export const BACAAN_MIN = 9;
/** Sentences a ⚡ pattern needs. */
export const STRETCH_MIN = 3;
/** Items a step of the English and Japanese drills needs. */
export const LATIHAN_MIN = 12;
/** Questions a story needs. */
export const CERITA_MIN = 3;
/** Seeded rounds drawn per concept. */
export const VARIETY_SAMPLES = 160;

/** Concepts allowed below the floor, each with its reason. Keep this empty where you can: add questions instead. */
export const THIN: Record<string, string> = {};

function seeded(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

interface Row {
  concept: string;
  trainer: string;
  count: number;
  min: number;
}

function sample<Q>(make: (rng: () => number) => Q[], id: (q: Q) => string): number {
  const seen = new Set<string>();
  for (let i = 0; i < VARIETY_SAMPLES; i++) for (const q of make(seeded(1000 + i * 7919))) seen.add(id(q));
  return seen.size;
}

function rows(): Row[] {
  const out: Row[] = [];
  const add = (trainer: string, concept: string, count: number, min = VARIETY_MIN) => out.push({ trainer, concept, count, min });
  for (const p of KALA_PARTS) add('Sudah & Selalu', `kala:ms:${p}`, sample((r) => kalaRound(p, r, 8), kalaItem));
  for (const lv of [9, 10, 11] as KalaLevel2[]) for (const p of KALA_PARTS.filter((x) => kalaL2Open(x, lv))) add('Sudah & Selalu L2', `kala:ms2:${p}@${lv}`, sample((r) => kalaRound(p, r, 8, lv), kalaItem));
  for (const p of EN_PARTS) add('Tenses & Frequency', `kala:en:${p}`, sample((r) => enRound(p, r, 8), enKalaItem));
  for (const p of BANDING_PARTS) add('Lebih & Paling', `banding:ms:${p}`, sample((r) => bandingRound(p, r), bandingItem));
  for (const p of BANDING_L2) add('Lebih & Paling L2', `banding:ms2:${p}`, sample((r) => bandingRound2(p, r), bandingItem2));
  for (const p of SAMBUNG_PARTS) add('Sebab & Kalau', `sambung:ms:${p}`, sample((r) => sambungRound(p, r), sambungItem));
  for (const p of SAMBUNG_L2) add('Sebab & Kalau L2', `sambung:ms2:${p}`, sample((r) => sambungRound2(p, r), sambungItem2));
  for (const lv of [5, 6] as const) for (const p of SIFAT_PARTS) {
    const n = sample((r) => sifatRound(p, r, 8, lv), sifatItem);
    if (n) add('Warna & Saiz', `sifat:ms:${p}@${lv}`, n);
  }
  for (const lv of [8, 15] as SifatLevel2[]) for (const p of SIFAT_PARTS.filter((x) => sifatL2Open(x, lv))) add('Warna & Saiz L2', `sifat:ms2:${p}@${lv}`, sample((r) => sifatRound2(p, r, 8, lv), sifatItem));
  for (const s of ABC_STEPS) add('Warna & Saiz A·B·C', `sifat:abc:${s}`, sample((r) => abcRound(s, r), (q) => q.reading.text));
  for (const p of NOMBOR_PARTS) add('Nombor & Masa', `nombor:${p}`, sample((r) => nomborRound(p, r, 'n10'), nomborItem));
  for (const st of SILAP_STEPS) add('Jangan Silap!', `silap:${st.pack}:${st.id}`, sample((r) => silapRound(st, r), (q) => silapItemId(q.item)));
  for (const p of IMB_PARTS) add('Lanjutan · Imbuhan', `imbuhan:${p}`, sample((r) => imbRound(p, r), (q) => q.item.form));
  for (const s of SIMPULAN_SETS) add('Lanjutan · Simpulan Bahasa', `simpulan:${s}`, sample((r) => simpulanRound(s, r), (q) => q.idiom.id));
  for (const s of MAJMUK_SETS) add('Lanjutan · Kata Majmuk', `majmuk:${s}`, sample((r) => majmukRound(s, r), (q) => (q.eja ? q.eja.ms : q.word.id)));
  for (const u of TAHAP3_UNITS) {
    add('Tahap 3 · Kata', `tahap3:${u.unit}:kata`, sample((r) => wordRound(u, r), (q) => q.word.ms));
    add('Tahap 3 · Laras', `tahap3:${u.unit}:laras`, sample((r) => larasRound(u, r), (q) => q.item.casual));
  }
  // Susun Ayat: every Kelas frame (⚡ frames keep their one sentence with its decoys).
  for (const f of readdirSync('content/ms/kelas').filter((x) => /^c\d\d\.json$/.test(x)).sort()) {
    const pack = JSON.parse(readFileSync(`content/ms/kelas/${f}`, 'utf8')) as { frames?: Frame[] };
    for (const fr of pack.frames ?? []) add('Susun Ayat', `susun:${fr.id}`, variants(fr).length, SUSUN_MIN);
  }
  // The ⚡ stages' patterns, and the English and Japanese courses' patterns, drills and stories.
  const packs = (dir: string) => readdirSync(dir).filter((x) => x.endsWith('.json')).sort().map((f) => ({ f: f.replace('.json', ''), d: JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) }));
  for (const { d } of packs('content/ms/stretch')) for (const fr of (d.frames ?? []) as Frame[]) add('Susun Ayat ⚡', `susun:${fr.id}`, variants(fr).length, STRETCH_MIN);
  for (const [lang, name] of [['en', 'English'], ['ja', 'Japanese']] as const) {
    for (const [dir, label, min] of [['kelas', '', SUSUN_MIN], ['stretch', ' ⚡', STRETCH_MIN]] as const)
      for (const { d } of packs(`content/${lang}/${dir}`)) for (const p of (d.patterns ?? []) as Array<{ id: string; sentences: unknown[] }>) add(`Sentences${label} (${name})`, `susun:${p.id}`, p.sentences.length, min);
    for (const { f, d } of packs(`content/${lang}/latihan`)) for (const st of (d.steps ?? []) as Array<{ id: string; items: unknown[] }>) add(`Drills (${name})`, `${lang}:latihan:${f}:${st.id}`, st.items.length, LATIHAN_MIN);
  }
  for (const [lang, name] of [['ms', 'Malay'], ['en', 'English'], ['ja', 'Japanese']] as const)
    for (const { d } of packs(`content/cerita/${lang}`)) add(`Stories (${name})`, `${lang}:cerita:${d.id}`, d.questions.length, CERITA_MIN);
  // Bacaan: each passage's question bank.
  for (const f of readdirSync('content/bacaan').filter((x) => x.endsWith('.json')).sort()) {
    const p = JSON.parse(readFileSync(`content/bacaan/${f}`, 'utf8')) as { chapter: number; part?: number; questions: unknown[] };
    add('Bacaan', `bacaan:${p.chapter}${p.part === 2 ? ':2' : ''}`, p.questions.length, BACAAN_MIN);
  }
  for (const f of readdirSync('content/en/bacaan').filter((x) => x.endsWith('.json')).sort()) {
    const p = JSON.parse(readFileSync(`content/en/bacaan/${f}`, 'utf8')) as { chapter: number; part?: number; questions: unknown[] };
    add('Reading (English)', `en:bacaan:${p.chapter}${p.part === 2 ? ':2' : ''}`, p.questions.length, BACAAN_MIN);
  }
  for (const f of readdirSync('content/ja/bacaan').filter((x) => x.endsWith('.json')).sort()) {
    const p = JSON.parse(readFileSync(`content/ja/bacaan/${f}`, 'utf8')) as { chapter: number; part?: number; questions: unknown[] };
    add('Reading (Japanese)', `ja:bacaan:${p.chapter}${p.part === 2 ? ':2' : ''}`, p.questions.length, BACAAN_MIN);
  }
  return out;
}

function doc(all: Row[]): string {
  const thin = all.filter((r) => r.count < r.min);
  const lines = [
    '# Variety: questions per concept',
    '',
    'Generated by `npm run variety:doc` from `tests/unit/variety.test.ts` (do not edit). A missed question comes back as a different',
    `question on the same concept (src/core/review.ts), so each concept needs ${VARIETY_MIN} or more distinct questions (Susun Ayat frames`,
    `${SUSUN_MIN} sentences, Bacaan passages ${BACAAN_MIN} questions). Counts are distinct questions in ${VARIETY_SAMPLES} seeded rounds.`,
    '',
    `Concepts: ${all.length}. Below the floor: ${thin.length}${thin.length ? ' (' + thin.map((r) => r.concept).join(', ') + ')' : ''}.`,
    '',
    '## By kind',
    '',
    '| Trainer | Concepts | Questions | Fewest in one |',
    '| --- | ---: | ---: | ---: |',
    ...[...new Set(all.map((r) => r.trainer))].map((tr) => {
      const of = all.filter((r) => r.trainer === tr);
      return `| ${tr} | ${of.length} | ${of.reduce((n, r) => n + r.count, 0)} | ${Math.min(...of.map((r) => r.count))} |`;
    }),
    '',
    '## By concept',
    '',
    '| Trainer | Concept | Questions | Floor |',
    '| --- | --- | ---: | ---: |',
    ...all.map((r) => `| ${r.trainer} | \`${r.concept}\` | ${r.count} | ${r.min} |`),
    '',
  ];
  return lines.join('\n');
}

describe('variety: enough questions per concept', () => {
  const all = rows();

  it('every concept reaches its floor (or THIN gives a reason)', () => {
    const thin = all.filter((r) => r.count < r.min && !THIN[r.concept]).map((r) => `${r.concept}: ${r.count} < ${r.min}`);
    expect(thin).toEqual([]);
  });

  it('THIN lists only concepts that are still thin', () => {
    const stale = Object.keys(THIN).filter((c) => !all.some((r) => r.concept === c && r.count < r.min));
    expect(stale).toEqual([]);
  });

  it('docs/variety.md is current (npm run variety:doc)', () => {
    const want = doc(all);
    if (process.env.VARIETY_WRITE) writeFileSync('docs/variety.md', want);
    expect(existsSync('docs/variety.md') ? readFileSync('docs/variety.md', 'utf8') : '').toBe(want);
  });
}, 240_000);
