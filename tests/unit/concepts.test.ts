import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkConcepts, conceptStats, expandRange, loadKataKata, resolvePointer } from '../../tools/concepts-check.mjs';
import { docProblems } from '../../tools/concepts-doc.mjs';

const root = join(__dirname, '../..');
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
});
const packs = walk(join(root, 'content', 'ms')).filter((f) => !/\/(latihan|guru)\/c\d\d/.test(f)).map((f) => JSON.parse(readFileSync(f, 'utf8')));
const doc = JSON.parse(readFileSync(join(root, 'content', 'concepts', 'concepts.json'), 'utf8'));
const hs = JSON.parse(readFileSync(join(root, 'content', 'concepts', 'hanashishou-index.json'), 'utf8'));
const kk = loadKataKata(packs);

describe('concept ladders (content/concepts/)', () => {
  it('holds the 21 concepts (17 of the plan, four of 24 Dec 2026), ms-affixes Malay only, every other concept in Malay and English, twenty in Japanese too', () => {
    expect(doc.concepts).toHaveLength(21);
    expect(doc.concepts.slice(17).map((c: any) => c.id)).toEqual(['word-building', 'giving-lending', 'say-tell', 'reported-speech']);
    expect(doc.concepts.filter((c: any) => c.langs.join() === 'ms').map((c: any) => c.id)).toEqual(['ms-affixes']);
    expect(doc.concepts.filter((c: any) => c.langs.includes('ja'))).toHaveLength(20);
    for (const c of doc.concepts) expect(c.ja_review, c.id).toBe('pending');
  });
  it('resolves every pointer (schema, Kata-Kata content, the pinned Hanashishou index) and keeps docs/concepts.md current', () => {
    expect(checkConcepts(packs)).toEqual([]);
    expect(docProblems()).toEqual([]);
  });
  it('marks every English rung unverified against the English Grammar Profile', () => {
    for (const c of doc.concepts.filter((c: any) => c.langs.includes('en'))) {
      expect(Object.keys(c.level_check.en), c.id).toEqual(['A1', 'A2', 'B1', 'B2', 'C1']);
      for (const v of Object.values(c.level_check.en)) expect(v).toBe('unverified_egp');
      if (c.langs.includes('ja')) expect(Object.values(c.level_check.ja), c.id).toEqual(Array(5).fill('unverified_jfs'));
    }
  });
  it('pins Hanashishou to a full commit, the way the Jambatan importer does', () => {
    expect(hs.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(hs.source).toBe(`hanashishou@${hs.commit}`);
  });
  it('expands ranges member by member', () => {
    expect(expandRange('f:c04-f03..f06')?.ids).toEqual(['ms-c04-f03', 'ms-c04-f04', 'ms-c04-f05', 'ms-c04-f06']);
    expect(expandRange('g:c03-g02..g04')?.ids).toEqual(['ms-c03-g02', 'ms-c03-g03', 'ms-c03-g04']);
    expect(expandRange('g:c03')).toBeNull();
    expect(expandRange('f:c04-g03')).toBeNull();
  });
  it('rejects pointers that do not exist or sit on the wrong language', () => {
    const bad = (p: string, lang = 'ms') => resolvePointer(p, lang, kk, hs).length > 0;
    expect(bad('f:c04-f99')).toBe(true);
    expect(bad('g:c04-g99')).toBe(true);
    expect(bad('f:c04-f03..f09')).toBe(true);
    expect(bad('x19')).toBe(true);
    expect(bad('#/nombor/jam')).toBe(true);
    expect(bad('#/kala/en')).toBe(true);
    // Tenses & Frequency (kala/en/<part>): English parts, on en rungs only; no hub pointer, no Level 2.
    for (const part of ['past', 'now', 'future', 'perfect', 'often', 'when']) {
      expect(bad(`#/kala/en/${part}`, 'en')).toBe(false);
      expect(bad(`#/kala/en/${part}`)).toBe(true);
    }
    expect(bad('#/kala/en/sudah', 'en')).toBe(true);
    expect(bad('#/kala/en/past/2', 'en')).toBe(true);
    expect(bad('#/kala/ms/sudah', 'en')).toBe(true);
    expect(bad('#/kala/ms/nope')).toBe(true);
    expect(bad('#/kala')).toBe(true);
    expect(bad('#/banding/en')).toBe(true);
    expect(bad('#/banding/ms/ter')).toBe(true);
    expect(bad('#/banding')).toBe(true);
    expect(bad('#/sambung/en')).toBe(true);
    expect(bad('#/sambung/ms/jika')).toBe(true);
    expect(bad('#/sambung')).toBe(true);
    expect(bad('#/sifat/en')).toBe(true);
    expect(bad('#/sifat/ms/bentuk')).toBe(true);
    expect(bad('#/sifat')).toBe(true);
    expect(bad('ep:office/nope', 'en')).toBe(true);
    expect(bad('fw:nope', 'en')).toBe(true);
    expect(bad('lf:affixed_verbs@2')).toBe(true);
    expect(bad('focus:tenses/future@2', 'en')).toBe(true);
    expect(bad('talk:small-talk@3', 'en')).toBe(true);
    expect(bad('focus:tenses@3', 'ms')).toBe(true);
    // Hanashishou's Malay and Japanese question sets, each on its own language's rungs (Sam, 24 Dec 2026)
    expect(bad('focus:ms-change/pairs@2')).toBe(false);
    expect(bad('focus:ms-change/pairs@2', 'en')).toBe(true);
    expect(bad('focus:ja-passive@4', 'ja')).toBe(false);
    expect(bad('focus:ja-passive@1', 'ja')).toBe(true);
    expect(bad('focus:ja-passive/nope@2', 'ja')).toBe(true);
    expect(bad('focus:constructor', 'en')).toBe(true);
    expect(bad('f:c04-f01', 'en')).toBe(true);
    expect(bad('f:c04-f01')).toBe(false);
    expect(bad('#/nombor/masa')).toBe(false);
    expect(bad('#/kala/ms')).toBe(false);
    expect(bad('#/kala/ms/kali')).toBe(false);
    // Sudah & Selalu Level 2 (kala/ms/<part>/2): every part has one; no Level 3, no Level 2 hub.
    for (const part of ['sudah', 'sedang', 'akan', 'pernah', 'kali', 'bila']) expect(bad(`#/kala/ms/${part}/2`)).toBe(false);
    expect(kk.kalaL2Parts.get('sudah')).toBe(9);
    expect(kk.kalaL2Parts.get('kali')).toBe(10);
    expect(bad('#/kala/ms/jarang/2')).toBe(true);
    expect(bad('#/kala/ms/sudah/3')).toBe(true);
    expect(bad('#/kala/ms/sudah/2/x')).toBe(true);
    // Lebih & Paling Level 2 (chapter 16): lebih, sama, paling, mana and the Level 2 only «ter»; kurang and sangat have none.
    for (const part of ['lebih', 'sama', 'paling', 'mana', 'ter']) expect(bad(`#/banding/ms/${part}/2`)).toBe(false);
    expect(kk.bandingL2Parts.get('ter')).toBe(16);
    expect(bad('#/banding/ms/kurang/2')).toBe(true);
    expect(bad('#/banding/ms/sangat/2')).toBe(true);
    expect(bad('#/banding/ms/lebih/3')).toBe(true);
    expect(bad('#/banding/ms')).toBe(false);
    for (const part of ['lebih', 'kurang', 'sama', 'paling', 'sangat', 'mana']) expect(bad(`#/banding/ms/${part}`)).toBe(false);
    expect(bad('#/sambung/ms')).toBe(false);
    for (const part of ['sebelum', 'sebab', 'tetapi', 'kemudian', 'kalau']) expect(bad(`#/sambung/ms/${part}`)).toBe(false);
    expect(bad('#/sifat/ms')).toBe(false);
    for (const part of ['warna', 'saiz', 'susunan', 'tidak', 'yang', 'rasa', 'perasaan']) expect(bad(`#/sifat/ms/${part}`)).toBe(false);
    expect(bad('x04')).toBe(false);
    expect(bad('lf:affixed_verbs@3')).toBe(false);
  });
  it('counts pointers and GAPs per language', () => {
    const t = conceptStats(doc).find((s: any) => s.id === 'frequency');
    // en A1 holds Tenses & Frequency «How often?» (#/kala/en/often, Sam, 12 Dec 2026) and the English course's «now or every day» (23 Dec); B1 to C1 Hanashishou's «Per, each, every other» (24 Dec); B1 also chapter 30's «tend to» drill (29 Dec)
    expect(t.langs.en).toEqual({ pointers: 7, gaps: 1 });
    expect(t.langs.ms.gaps).toBe(0);
  });
});
