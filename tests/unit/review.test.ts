import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { defaultState, migrate } from '../../src/core/state';
import { forgetRecent, freshRound, recentRuns } from '../../src/core/fresh';
import { conceptOf, followUp, isConceptItem, isFollowUp, mergeReview, noteMiss, noteRight, REVIEW_NEEDED } from '../../src/core/review';
import { conceptLabel, conceptRoute } from '../../src/views/semak';
import { round as kalaRound, kalaItem } from '../../src/core/kala';
import { round2 as sifatRound2 } from '../../src/core/sifat';
import { mergeStates } from '../../src/core/savefile';

describe('concept review: concepts', () => {
  it('reads the concept from an item ID', () => {
    expect(conceptOf('kala:ms2:sudah:Kek itu sudah dimakan.')).toBe('kala:ms2:sudah');
    expect(conceptOf('banding:ms:lebih:Siapa lebih tinggi? → Ali.')).toBe('banding:ms:lebih');
    expect(conceptOf('nombor:masa:pukul tiga')).toBe('nombor:masa');
    expect(conceptOf('kala:en:past:I went home.')).toBe('kala:en:past');
    // a sentence with colons keeps its concept
    expect(conceptOf('sifat:ms:warna:Baju: merah')).toBe('sifat:ms:warna');
    // cards, frames and lines are their own concept and stay out of concept review
    expect(isConceptItem('ms-c05-001')).toBe(false);
    expect(isConceptItem('ms-c05-f01')).toBe(false);
  });

  it('routes and names every trainer concept', () => {
    expect(conceptRoute('kala:ms:sudah')).toBe('kala/ms/sudah');
    expect(conceptRoute('kala:ms2:sudah')).toBe('kala/ms/sudah/2');
    expect(conceptRoute('kala:en:past')).toBe('kala/en/past');
    expect(conceptRoute('banding:ms2:ter')).toBe('banding/ms/ter/2');
    expect(conceptRoute('sambung:ms:kalau')).toBe('sambung/ms/kalau');
    expect(conceptRoute('sifat:ms2:yang')).toBe('sifat/ms/yang/2');
    expect(conceptRoute('nombor:masa')).toBe('nombor/masa');
    expect(conceptRoute('ms-c05-001')).toBeNull();
    expect(conceptLabel('kala:ms2:sudah')).toMatch(/^⏳ .+ · .+ · .+/);
  });
});

describe('concept review: misses and clearing', () => {
  it('a miss waits until REVIEW_NEEDED right answers on OTHER questions of the concept', () => {
    const s = defaultState();
    expect(s.review).toBeUndefined();
    noteMiss(s, 'kala:ms:sudah:Saya sudah makan.', 'kala');
    expect(s.review!['kala:ms:sudah']).toMatchObject({ need: REVIEW_NEEDED, misses: 1, missed: ['kala:ms:sudah:Saya sudah makan.'] });
    // the same question right again does not count: that is memorising, not the idea
    expect(noteRight(s, 'kala:ms:sudah:Saya sudah makan.')).toBe(false);
    expect(s.review!['kala:ms:sudah'].need).toBe(REVIEW_NEEDED);
    // another concept does not count either
    expect(noteRight(s, 'kala:ms:akan:Saya akan makan.')).toBe(false);
    for (let k = 1; k < REVIEW_NEEDED; k++) expect(noteRight(s, `kala:ms:sudah:Dia sudah minum ${k}.`)).toBe(false);
    expect(noteRight(s, 'kala:ms:sudah:Kami sudah tidur.')).toBe(true);
    // the last concept cleared removes the field, so the state looks as it did before
    expect(s.review).toBeUndefined();
    expect(JSON.stringify(s)).toBe(JSON.stringify({ ...defaultState(), createdAt: s.createdAt }));
  });

  it('a second miss resets the count and keeps both missed questions', () => {
    const s = defaultState();
    noteMiss(s, 'sambung:ms:sebab:A', 'sambung', '2026-12-22T01:00:00Z');
    noteRight(s, 'sambung:ms:sebab:B');
    noteMiss(s, 'sambung:ms:sebab:C', 'sambung', '2026-12-22T02:00:00Z');
    expect(s.review!['sambung:ms:sebab']).toMatchObject({ need: REVIEW_NEEDED, misses: 2, missed: ['sambung:ms:sebab:A', 'sambung:ms:sebab:C'] });
  });

  it('ignores cards, frames and lines', () => {
    const s = defaultState();
    noteMiss(s, 'ms-c05-001', 'kad-mc');
    expect(s.review).toBeUndefined();
  });

  it('survives migrate() and merges by the later miss', () => {
    const s = defaultState();
    noteMiss(s, 'kala:ms:sudah:A', 'kala', '2026-12-22T01:00:00Z');
    expect(migrate(JSON.parse(JSON.stringify(s))).review).toEqual(s.review);
    const t = defaultState();
    noteMiss(t, 'kala:ms:sudah:B', 'kala', '2026-12-22T03:00:00Z');
    noteMiss(t, 'banding:ms:lebih:C', 'banding', '2026-12-22T00:00:00Z');
    const m = mergeReview(s.review, t.review)!;
    expect(m['kala:ms:sudah'].missed).toEqual(['kala:ms:sudah:B']);
    expect(Object.keys(m).sort()).toEqual(['banding:ms:lebih', 'kala:ms:sudah']);
    expect(mergeReview(undefined, undefined)).toBeUndefined();
    // a savefile merge of two learners without concept review adds no key
    expect('review' in mergeStates(defaultState(), defaultState())).toBe(false);
    expect(mergeStates(s, t).review).toEqual(m);
  });
});

describe('concept review: the follow-up question', () => {
  beforeEach(() => forgetRecent());

  it('puts a different question of the same part and kind a few places later, keeping the round length', () => {
    for (let n = 0; n < 40; n++) {
      const make = () => kalaRound('sudah', Math.random, 8);
      const qs = freshRound('t:kala', make, (q) => q.reading.text);
      const before = qs.map((q) => q.reading.text);
      const missed = qs[1];
      const kinds = qs.map((q) => q.dir).sort().join();
      const f = followUp(qs, 1, make, { idOf: (q) => q.reading.text, kindOf: (q) => q.dir, key: 't:kala' });
      expect(qs.length).toBe(8);
      if (!f) continue;
      expect(isFollowUp(f)).toBe(true);
      expect(qs.indexOf(f)).toBeGreaterThan(1);
      expect(f.dir).toBe(missed.dir);
      expect(kalaItem(f)).not.toBe(kalaItem(missed));
      expect(before).not.toContain(f.reading.text);
      // the round keeps its mix of question kinds (a reply stays a reply)
      expect(qs.map((q) => q.dir).sort().join()).toBe(kinds);
      // the fresh-rounds memory notes the round as played, with the follow-up
      expect(recentRuns('t:kala')[0]).toContain(f.reading.text);
      // a missed follow-up is not followed up again
      expect(followUp(qs, qs.indexOf(f), make, { idOf: (q) => q.reading.text })).toBeNull();
    }
  });

  it('keeps a Level 2 round\'s mix of chapters when the kind names the chapter', () => {
    const kindOf = (q: { dir: string; ch?: number }) => `${q.dir}:${q.ch ?? ''}`;
    for (let n = 0; n < 40; n++) {
      const make = () => sifatRound2('warna', Math.random, 8, 15);
      const qs = make();
      const mix = qs.map((q) => q.ch).sort().join();
      for (let k = 0; k < qs.length - 1; k++) followUp(qs, k, make, { idOf: (q) => q.reading.text, kindOf });
      expect(qs.map((q) => q.ch).sort().join()).toBe(mix);
    }
  });

  it('adds nothing after the last question', () => {
    const make = () => kalaRound('akan', Math.random, 8);
    const qs = make();
    expect(followUp(qs, qs.length - 1, make, { idOf: (q) => q.reading.text })).toBeNull();
  });
});
