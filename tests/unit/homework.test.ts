// A homework set from what went wrong in class (src/classrecord/homework.ts, the same files in Kata-Kata and Hanashishou).
import { describe, expect, it } from 'vitest';
import type { ClassMistake, ClassRecord, Covered, Lang } from '../../src/classrecord/format';
import { homeworkDoc, homeworkOf, HOMEWORK_MAX, packHomework, readHomework, unpackHomework, type HwQuestion } from '../../src/classrecord/homework';
import { toPdf, type Raster } from '../../src/classrecord/pdf';

const w = (id: string, text: string, en: string): Covered => ({ id, type: 'word', text, meaning: { en, ja: `${en}（日）`, ms: `${en} (ms)` } });
const WORDS = [w('w1', 'makan', 'eat'), w('w2', 'minum', 'drink'), w('w3', 'tidur', 'sleep'), w('w4', 'pergi', 'go'), w('w5', 'santap', 'eat')];
const miss = (m: Partial<ClassMistake> & { id: string; text: string }): ClassMistake => ({ answers: [], right: m.text, times: 1, ...m });
function record(mistakes: ClassMistake[], lang: Lang = 'ms', covered = WORDS): ClassRecord {
  return {
    v: 1, id: 'k1', app: 'katakata', lang, sid: 'p-secret', startedAt: '2026-12-28T02:00:00.000Z', minutes: 50,
    activities: [{ kind: 'words', ref: 'x', title: 'X', at: '2026-12-28T02:00:00.000Z', seconds: 600, asked: 9, right: 1, covered, mistakes }],
  };
}
const qs = (m: ClassMistake, ui: Lang = 'en'): HwQuestion[] => homeworkOf([record([m])], ui)!.qs;

describe('what a mistake is asked as', () => {
  it('a word: its meaning asks for it, beside the word it was mixed up with, and never beside another word of the same meaning', () => {
    const [a, b] = qs(miss({ id: 'w1', text: 'makan', meaning: WORDS[0].meaning, answers: ['drink'] }));
    if (a.k !== 'choose') throw new Error(a.k);
    expect(a.ask).toBe('eat');
    expect(a.options[a.right]).toBe('makan');
    expect(a.options).toContain('minum');
    expect(a.options).not.toContain('santap');
    expect(b).toEqual({ k: 'recall', how: 'write', ask: 'eat', right: 'makan' });
  });
  it('a word with too few others is written only', () => {
    const set = homeworkOf([record([miss({ id: 'w1', text: 'makan', meaning: WORDS[0].meaning })], 'ms', [])], 'en')!;
    expect(set.qs.map((q) => q.k)).toEqual(['recall']);
  });
  it('a sentence with a gap: the options are what was said and the answer; then the mistake is put right', () => {
    const [a, b] = qs(miss({ id: 'focus:past/q1', text: 'I went home.', right: 'went', answers: ['goed', null], meaning: { en: 'go, went' } }));
    expect(a).toMatchObject({ k: 'choose', ask: 'I ____ home.', whole: 'I went home.', hint: 'go, went' });
    expect((a as { options: string[] }).options.slice().sort()).toEqual(['goed', 'went']);
    expect(b).toEqual({ k: 'recall', how: 'fix', ask: 'I goed home.', right: 'I went home.', hint: 'go, went' });
  });
  it('a gap shows the meaning, which decides between two sentences that are both right as they stand', () => {
    const [a, b] = qs(miss({ id: 'kala:1', text: 'Dia sudah makan.', right: 'sudah', answers: ['akan'], meaning: { en: 'They have eaten.' } }));
    expect(a).toMatchObject({ ask: 'Dia ____ makan. (They have eaten.)' });
    expect(b).toMatchObject({ how: 'fix', ask: 'Dia akan makan. (They have eaten.)' });
  });
  it('the gap is the word itself, not the same letters inside another word', () => {
    const [a] = qs(miss({ id: 'focus:x/1', text: 'This is it.', right: 'is', answers: ['are'] }));
    expect(a).toMatchObject({ ask: 'This ____ it.' });
  });
  it('a whole sentence: its words in order, then from its meaning', () => {
    const [a, b] = qs(miss({ id: 's1', text: 'Saya minum kopi setiap pagi.', meaning: { en: 'I drink coffee every morning.' } }));
    if (a.k !== 'order') throw new Error(a.k);
    expect(a.ask).toBe('I drink coffee every morning.');
    expect([...a.tiles].sort()).toEqual('Saya minum kopi setiap pagi.'.split(' ').sort());
    expect(a.tiles.join(' ')).not.toBe(a.right);
    expect(b).toMatchObject({ k: 'recall', ask: 'I drink coffee every morning.' });
  });
  it('a rule is never the question', () => {
    for (const q of qs(miss({ id: 'focus:x/2', text: 'Let’s go now, shall we?', answers: ['Go now.'], meaning: { en: 'Soften it.' } }))) {
      expect(q.ask).not.toBe('Soften it.');
      expect(q.hint).toBe('Soften it.');
    }
  });
  it('a question about a text and its answer', () => {
    const [a, b] = qs(miss({ id: 'text:q', text: 'Siapa datang?', right: 'Encik Tan', answers: ['Puan Siti'] }));
    expect(a).toMatchObject({ k: 'choose', ask: 'Siapa datang?' });
    expect(b).toMatchObject({ k: 'recall', ask: 'Siapa datang?', right: 'Encik Tan' });
  });
});

describe('the set', () => {
  it('leaves out what was put right in class, one language to a set, and stops at the limit', () => {
    const fixed = miss({ id: 'w1', text: 'makan', meaning: WORDS[0].meaning, fixed: true });
    expect(homeworkOf([record([fixed])], 'en')).toBeNull();
    expect(homeworkOf([], 'en')).toBeNull();
    const many = Array.from({ length: 30 }, (_, i) => miss({ id: `m${i}`, text: `kata${i} dua tiga empat`, meaning: { en: `meaning ${i}` } }));
    expect(homeworkOf([record(many)], 'en')!.qs.length).toBe(2 * HOMEWORK_MAX);
    const later = { ...record([miss({ id: 'e1', text: 'I like it a lot.', meaning: { en: 'x' } })], 'en'), id: 'k2', startedAt: '2026-12-29T02:00:00.000Z' };
    expect(homeworkOf([record(many), later], 'ja')).toMatchObject({ lang: 'en', ui: 'ja' });
  });
  it('is the same set each time it is made', () => {
    const m = [miss({ id: 's1', text: 'Saya minum kopi setiap pagi.', meaning: { en: 'x' } })];
    expect(homeworkOf([record(m)], 'en', 0)).toEqual(homeworkOf([record(m)], 'en', 0));
  });
  it('goes by link and comes back the same, with no name and no student id in it', async () => {
    const set = homeworkOf([record([miss({ id: 'w1', text: 'makan', meaning: WORDS[0].meaning, answers: ['drink'] }), miss({ id: 's1', text: 'Saya minum kopi pagi ini.', meaning: { en: 'x' } })])], 'ja')!;
    expect(JSON.stringify(set)).not.toContain('p-secret');
    const packed = await packHomework(set);
    expect(packed).toMatch(/^[\w-]+$/);
    expect(await unpackHomework(packed)).toEqual(set);
  });
  it('anything else is refused', async () => {
    expect(await unpackHomework('zzzz')).toBeNull();
    expect(readHomework('{"kind":"homework","v":1,"lang":"ms","ui":"en","qs":[{"k":"choose","ask":"x","options":["a"],"right":0}]}')).toBeNull();
    expect(readHomework('{"kind":"homework","v":1,"lang":"ms","ui":"en","qs":[{"k":"order","tiles":["a","b"],"right":"c d"}]}')).toBeNull();
  });
  it('the worksheet: numbered straight through, the answers on a page of their own, empty file properties', async () => {
    const set = homeworkOf([record([miss({ id: 'w1', text: 'makan', meaning: WORDS[0].meaning, answers: ['drink'] }), miss({ id: 's1', text: 'Saya minum kopi pagi ini.', meaning: { en: 'I drink coffee this morning.' } })])], 'en')!;
    const doc = homeworkDoc(set, 'Student A');
    const lists = doc.blocks.filter((b) => b.k === 'list');
    expect(lists.map((l) => [l.start ?? 1, l.items.length])).toEqual([[1, 2], [3, 2], [1, 4]]);
    const at = doc.blocks.findIndex((b) => b.k === 'page');
    expect(JSON.stringify(doc.blocks.slice(at))).toContain('makan');
    const ra: Raster = { width: (t, s) => t.length * s * 0.5, draw: (t, s) => ({ w: t.length * s * 0.5, h: s, base: s, px: 8, py: 1, bits: new Uint8Array(1) }) };
    const pdf = new TextDecoder('latin1').decode(await toPdf(doc, ra, async () => null));
    expect(pdf.match(/\/Type\/Page\//g)?.length ?? pdf.match(/\/Type\/Page\b(?!s)/g)!.length).toBe(2);
    expect(pdf).not.toMatch(/\/(Info|Producer|Creator|Author|Metadata)\b/);
  });
});
