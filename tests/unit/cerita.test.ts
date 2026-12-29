// Cerita (src/core/cerita.ts, content/cerita/<course>/cNN.json): the format and the words check (tools/cerita-check.mjs), that a story grows with
// its chapter and has questions that can be answered one way, the words list, and the saved record.
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { checkStories, malayProblems, storyTexts } from '../../tools/cerita-check.mjs';
import { seeded } from '../../src/core/bacaan';
import { mergeStates } from '../../src/core/savefile';
import { contentFor } from '../../src/core/content';
import { COURSES } from '../../src/core/course';
import { againQuestions, nextStory, recordStory, shownText, STORIES, storiesFor, storyFor, storyKey, storyOfChapter, storyQuestions, storyRecord, storyWords } from '../../src/core/cerita';
import { defaultState, migrate } from '../../src/core/state';
import type { AppState } from '../../src/core/types';
import { setTeacher } from '../../src/core/teacher';
// These tests cover every chapter, whether or not one is ever closed to students again (course.ts, `openTo`).
void setTeacher({ on: true });


const id = (s: (typeof STORIES)[number]) => `${s.lang} ${s.id}`;

describe('cerita content', () => {
  it('passes the content check: format, words taught by the chapter, meanings', () => {
    expect(checkStories().errors).toEqual([]);
  });

  it('has one story for every chapter from 1 on, in order, with none left out', () => {
    for (const { id: c } of COURSES) {
      const chapters = [...new Set(storiesFor(c).map((s) => s.chapter))];
      expect(chapters, c).toEqual(chapters.map((_, i) => i + 1));
      for (const n of chapters) expect(contentFor(c).chapters.some((ch) => ch.chapter === n), `${c} ${n}`).toBe(true);
    }
    expect(storiesFor('ms').length).toBeGreaterThanOrEqual(18);
    expect(storiesFor('en').length).toBeGreaterThanOrEqual(18);
    expect(storiesFor('ja').length).toBeGreaterThanOrEqual(18);
  });

  it('is long enough to be a story', () => {
    for (const s of STORIES) expect(s.parts.flatMap((p) => p.lines).length, id(s)).toBeGreaterThanOrEqual(s.chapter < 10 ? 10 : 18);
  });

  it('the check catches a word from a later chapter and a word with no row', () => {
    const at = (chapter: number, text: string) => malayProblems([{ at: 'x', chapter, text }]).join('\n');
    expect(at(3, 'Saya mahu kopi.')).toContain('mahu');
    expect(at(5, 'Saya mahu kopi.')).toBe('');
    expect(at(18, 'Saya bisa datang.')).not.toBe('');
  });

  it('the check catches a broken story', () => {
    const good = STORIES[0];
    const bad = { ...good, questions: [{ ...good.questions[0], answer: 9 }, ...good.questions.slice(1)] };
    expect(checkStories(undefined, [{ file: 'x', dir: good.lang, name: good.id, story: bad }]).errors.join()).toContain('no answer 9');
    expect(checkStories(undefined, [{ file: 'x', dir: good.lang, name: 'c44', story: good }]).errors.join()).toContain('do not agree');
    expect(storyTexts(good).length).toBeGreaterThan(20);
  });
});

describe('cerita on screen', () => {
  it('shuffles the answers and keeps the right one', () => {
    for (const s of STORIES) {
      const places = new Set<number>();
      for (let seed = 1; seed <= 12; seed++)
        storyQuestions(s, seeded(seed)).forEach((q, i) => {
          expect(q.options[q.answer], id(s)).toEqual(shownText(s.questions[i].options[s.questions[i].answer]));
          expect(q.options.length).toBe(s.questions[i].options.length);
          places.add(q.answer);
        });
      expect(places.size, id(s)).toBeGreaterThan(1);
    }
  });

  it('lists the chapter words a story uses, whole words only', () => {
    for (const s of STORIES) {
      const words = storyWords(s, contentFor(s.lang).cards.values());
      // Malay chapter 18 looks back: it teaches no words of its own.
      if (id(s) !== 'ms c18') expect(words.length, id(s)).toBeGreaterThan(2);
      expect(words.every((c) => c.chapter === s.chapter), id(s)).toBe(true);
    }
    const s4 = storyOfChapter(4, 'ms')!;
    const terms = storyWords(s4, contentFor('ms').cards.values()).map((c) => c.term);
    expect(terms).toContain('bangun');
    expect(terms).toContain('pukul');
    expect(terms).not.toContain('minit');
  });

  it('goes on to the next story of the same course', () => {
    const ms = storiesFor('ms');
    expect(nextStory(ms[0])).toBe(ms[1]);
    expect(nextStory(ms.at(-1)!)).toBeUndefined();
    expect(storyFor('c01', 'ms')).toBe(ms[0]);
    expect(storyFor('c99', 'ms')).toBeUndefined();
  });
});

describe('cerita record', () => {
  const s = storyFor('c02', 'ms')!;
  it('is absent until a story is finished, then keeps the best score', () => {
    const st = defaultState();
    expect('cerita' in st).toBe(false);
    expect('cerita' in migrate({})).toBe(false);
    recordStory(st, s, 2, new Date('2026-12-29T01:00:00Z'));
    recordStory(st, s, 1, new Date('2026-12-30T01:00:00Z'));
    expect(storyRecord(st, s)).toEqual({ best: 2, total: s.questions.length, plays: 2, last: '2026-12-30T01:00:00.000Z' });
    expect(migrate(JSON.parse(JSON.stringify(st)) as AppState & Record<string, unknown>).cerita).toEqual(st.cerita);
  });

  it('merges two copies of a learner by the better score, and adds nothing when neither has a story', () => {
    const a = defaultState();
    const b = defaultState();
    expect('cerita' in mergeStates(a, b)).toBe(false);
    recordStory(a, s, 1, new Date('2026-12-29T01:00:00Z'));
    recordStory(b, s, 3, new Date('2026-12-28T01:00:00Z'));
    expect(mergeStates(a, b).cerita).toEqual({ [storyKey(s)]: { best: 3, total: s.questions.length, plays: 1, last: '2026-12-29T01:00:00.000Z' } });
    expect(mergeStates(defaultState(), b).cerita).toEqual(b.cerita);
  });

  it('keeps the courses apart', () => {
    expect(storyKey({ ...s, lang: 'en' })).toBe('en:c02');
    expect(storyKey(s)).toBe('c02');
  });
});

describe('a story read again', () => {
  it('asks two more questions about its own lines, each with one right answer', () => {
    let who = 0;
    for (const s of STORIES) {
      const lines = s.parts.flatMap((p) => p.lines);
      for (let seed = 1; seed <= 12; seed++) {
        const qs = againQuestions(s, seeded(seed));
        expect(qs.some((q) => q.lead === 'cerita.what_next'), id(s)).toBe(true);
        for (const q of qs) {
          expect(q.options.length, `${id(s)} ${q.lead}`).toBe(3);
          expect(new Set(q.options.map((o) => o.ms)).size, `${id(s)} ${q.lead}`).toBe(3);
          const at = lines.findIndex((l) => l.text === q.q.ms);
          expect(lines.filter((l) => l.text === q.q.ms).length, `${id(s)}: ${q.q.ms}`).toBe(1);
          const right = q.lead === 'cerita.who_says' ? lines[at].who : lines[at + 1].text;
          expect(q.options[q.answer].ms, `${id(s)}: ${q.q.ms}`).toBe(right);
          if (q.lead === 'cerita.who_says') who++;
        }
      }
    }
    expect(who / 12).toBeGreaterThan(80);
  });

  it('picks another line another time', () => {
    const s = STORIES.find((x) => x.lang === 'en' && x.id === 'c30')!;
    expect(new Set(Array.from({ length: 12 }, (_, i) => againQuestions(s, seeded(i + 1)).map((q) => q.q.ms).join())).size).toBeGreaterThan(4);
  });
});
