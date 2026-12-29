// Revision (src/core/kaji.ts): which stretches open, what a session and a test hold in every course and level, how a level is passed, and what
// a learner's saved copy keeps.
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { content, setCourse, srsKey } from '../../src/core/content';
import { forgetRecent } from '../../src/core/fresh';
import { setLang } from '../../src/core/i18n';
import {
  blockOf, buildKaji, buildKajiTest, conceptChapter, finishedChapters, ideaSources, ideasOf, KAJI_LEVELS, KAJI_PASS, kajiRecord, levelOpen, levelsPassed, neededFor, pickWords, recordKaji, sourceLabel,
  sourceRoute, STAGES, stageStretches, stretchOf, TEST_SIZE, wordStats, type Stretch,
} from '../../src/core/kaji';
import { ideaLevel, IDEA_KEEP, mergeIdeas, noteIdea, noteMiss, noteRight, recordAnswer } from '../../src/core/review';
import { mergeStates } from '../../src/core/savefile';
import { defaultState, migrate, replaceState, state } from '../../src/core/state';
import { setTeacher } from '../../src/core/teacher';
import type { AppState, SrsState } from '../../src/core/types';
import { conceptLabel, conceptRoute } from '../../src/views/semak';

const DAY = 86_400_000;
const NOW = new Date('2026-12-29T04:00:00Z');
const word = (interval: number, due: number, lapses = 0): SrsState => ({ ease: 2.5, interval, reps: 3, due: NOW.getTime() + due * DAY, lapses });

/** A learner with the class prep of these chapters of the course on screen done. */
function finished(...chapters: number[]): AppState {
  const s = defaultState();
  for (const ch of content.chapters.filter((c) => chapters.includes(c.chapter))) {
    for (const id of [...ch.sedia_kelas.cards, ...ch.cards.map((c) => c.id)]) s.srs[srsKey(id)] = word(10, 5);
    for (const f of ch.sedia_kelas.frames) s.frames[f] = { tries: 1, correct: 1 };
  }
  return s;
}
const span = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

beforeEach(async () => {
  (globalThis as { document?: unknown }).document ??= { documentElement: {} };
  setLang('en');
  setCourse('ms');
  forgetRecent();
  await replaceState(defaultState());
});
afterEach(async () => {
  await setTeacher({ on: false });
  setCourse('ms');
});

describe('revision: the stretches', () => {
  it('blocks of three and whole stages, of the chapters the course has', () => {
    const groups = stageStretches();
    expect(groups[0].list.map((x) => x.id)).toEqual(['1-3', '4-6', '7-9', '1-9']);
    expect(groups[1].list.map((x) => x.id)).toEqual(['10-12', '13-15', '16-18', '10-18']);
    // every stage whose chapters are open to the learner, and no other (which are open: src/core/course.ts)
    const open = new Set(content.chapters.map((c) => c.chapter));
    expect(groups.map((g) => [g.from, g.to])).toEqual(STAGES.ms.filter(([a]) => open.has(a) && open.has(a + 2)));
    for (const c of ['ms', 'en', 'ja'] as const) {
      const all = STAGES[c].flatMap(([a, b]) => span(a, b));
      expect(all).toEqual(span(1, all.length));
      expect(STAGES[c].every(([a, b]) => (b - a + 1) % 3 === 0)).toBe(true);
    }
  });

  it('open when the class prep of every chapter in them is done, not only after the last chapter', () => {
    const none = defaultState();
    expect(finishedChapters(none)).toEqual([]);
    expect(stretchOf('all', none)).toBeNull();
    expect(stretchOf('1-3', none)).toBeNull();
    const two = finished(1, 2);
    expect(stretchOf('all', two)!.chapters).toEqual([1, 2]);
    expect(stretchOf('1-3', two)).toBeNull();
    expect(blockOf(2, two)).toBeNull();
    const three = finished(1, 2, 3);
    expect(stretchOf('1-3', three)!.chapters).toEqual([1, 2, 3]);
    expect(blockOf(2, three)!.id).toBe('1-3');
    for (const bad of [undefined, '', '2-5', 'x', '1-99', '19-21']) expect(stretchOf(bad, three)).toBeNull();
  });

  it('stay open when a word is forgotten later: the 🔥 stamp keeps the chapter finished', () => {
    const s = finished(1, 2, 3);
    s.stamps = [1, 2, 3].map((n) => ({ id: `r${n}`, kind: 'ready', date: '2026-12-01', chapter: n }));
    s.srs[srsKey('ms-c01-001')] = { ...word(0, -1, 2), reps: 0 };
    expect(stretchOf('1-3', s)).not.toBeNull();
  });
});

describe('revision: levels', () => {
  const block = (s: AppState): Stretch => stretchOf('1-3', s)!;

  it('80 % passes a level and opens the next; a lower result later takes nothing away', () => {
    const s = finished(1, 2, 3);
    expect(levelOpen(block(s), s, false)).toBe(1);
    expect(neededFor(15)).toBe(12);
    expect(recordKaji(s, block(s), 1, 11, 15, NOW)).toEqual({ pct: 73, passed: false, opened: null });
    expect(levelOpen(block(s), s, false)).toBe(1);
    expect(recordKaji(s, block(s), 1, 12, 15, NOW)).toEqual({ pct: 80, passed: true, opened: 2 });
    expect(recordKaji(s, block(s), 1, 3, 15, NOW)).toMatchObject({ passed: false, opened: null });
    expect(levelsPassed(block(s), s)).toBe(1);
    expect(levelOpen(block(s), s, false)).toBe(2);
    expect(recordKaji(s, block(s), 2, 15, 15, NOW)).toEqual({ pct: 100, passed: true, opened: 3 });
    expect(recordKaji(s, block(s), 3, 14, 15, NOW)).toMatchObject({ passed: true, opened: null });
    expect(levelsPassed(block(s), s)).toBe(3);
    expect(levelOpen(block(s), s, false)).toBe(3);
    expect(kajiRecord(block(s), s)).toEqual({ best: { 1: 80, 2: 100, 3: 93 }, plays: 5, last: NOW.toISOString() });
  });

  it('a result never reads as a pass when it is not one, nor the other way round', () => {
    for (let total = 5; total <= 40; total++)
      for (let right = 0; right <= total; right++) {
        const r = recordKaji(defaultState(), { id: '1-3', kind: 'block', chapters: [1, 2, 3] }, 1, right, total, NOW);
        expect(r.passed).toBe(right / total >= KAJI_PASS / 100);
        expect(r.pct >= KAJI_PASS).toBe(r.passed);
      }
  });

  it('«everything so far» keeps no levels, and each course has its own', () => {
    const s = finished(1, 2, 3);
    recordKaji(s, stretchOf('all', s)!, 1, 20, 20, NOW);
    expect(s.kaji).toBeUndefined();
    expect(levelOpen(stretchOf('all', s)!, s, false)).toBe(3);
    setCourse('en');
    const e = finished(1, 2, 3);
    recordKaji(e, stretchOf('1-3', e)!, 1, 15, 15, NOW);
    expect(Object.keys(e.kaji!)).toEqual(['en:1-3']);
  });
});

describe('revision: mixed practice', () => {
  it('asks met words of these chapters only, builds sentences and chooses replies, and goes back to its page', () => {
    for (const c of ['ms', 'en'] as const) {
      setCourse(c);
      for (const chapters of [[1, 2, 3], [16, 17, 18]]) {
        const s = finished(...span(1, chapters[2]));
        const x = stretchOf(`${chapters[0]}-${chapters[2]}`, s)!;
        for (const level of KAJI_LEVELS) {
          const run = buildKaji(x, level, s, NOW, true);
          expect(run.back).toBe(`kaji/${x.id}`);
          const words = run.steps.filter((p) => p.kind === 'mc' || p.kind === 'recall');
          expect(words).toHaveLength(8);
          expect(new Set(words.map((p) => (p as { cardId: string }).cardId)).size).toBe(8);
          for (const p of run.steps) {
            if (p.kind === 'mc' || p.kind === 'recall') expect(chapters).toContain(content.cards.get(p.cardId)!.chapter);
            else if (p.kind === 'susun') expect(chapters).toContain(content.frames.get(p.frameId)!.chapter);
            else if (p.kind === 'reply') expect(chapters).toContain(content.lines.get(p.lineId)!.chapter);
          }
          expect(run.steps.filter((p) => p.kind === 'susun')).toHaveLength(3);
          expect(run.steps.filter((p) => p.kind === 'reply')).toHaveLength(3);
          const kinds = new Set(words.map((p) => (p.kind === 'mc' ? p.dir : 'recall')));
          if (level === 1) expect([...kinds]).toEqual(['ms2x']);
          if (level === 2) expect(kinds.has('x2ms') || kinds.has('recall')).toBe(true);
          if (level === 3) expect(kinds.has('hear')).toBe(true);
        }
        // no voice on the device: nothing is asked by ear
        expect(buildKaji(x, 3, s, NOW, false).steps.some((p) => p.kind === 'mc' && p.dir === 'hear')).toBe(false);
      }
    }
  });

  it('a word that is due counts for its date, one that is not due is only kept warm; due and weak words come first', () => {
    const s = finished(1, 2, 3);
    const due = content.chapters[1].cards.slice(0, 4).map((c) => srsKey(c.id));
    for (const id of due) s.srs[id] = word(1, -1, 2);
    const x = stretchOf('1-3', s)!;
    const picked = pickWords(x, 8, s, NOW);
    for (const id of due) expect(picked).toContain(id);
    for (const p of buildKaji(x, 1, s, NOW, true).steps) if (p.kind === 'mc') expect(!!p.keep).toBe(!due.includes(p.cardId));
    expect(new Set([1, 2, 3, 4, 5].map(() => pickWords(x, 8, s, NOW).join())).size).toBeGreaterThan(1);
  });

  it('a chapter with no words of its own (Malay 18) gives sentences and replies', () => {
    const s = finished(...span(1, 18));
    const run = buildKaji({ id: 'x', kind: 'block', chapters: [18] }, 1, s, NOW, true);
    expect(run.steps.length).toBeGreaterThanOrEqual(5);
  });
});

describe('revision: tests', () => {
  const check = (x: Stretch, s: AppState) => {
    for (const level of KAJI_LEVELS) {
      const { questions: qs, seconds } = buildKajiTest(x, level, s);
      expect(qs, `${x.id} level ${level}`).toHaveLength(TEST_SIZE[x.kind]);
      expect(new Set(qs.map((q) => q.item)).size).toBe(qs.length);
      expect(seconds).toBeGreaterThan(qs.length * 24);
      for (const q of qs) {
        expect(q.options[q.answer], q.item).toBeTruthy();
        expect(new Set(q.options).size, q.item).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        const label = sourceLabel(q.concept) ?? conceptLabel(q.concept);
        expect(label, q.concept).toMatch(/\S ?[·・] ?\S/);
        const at = sourceRoute(q.concept) ?? conceptRoute(q.concept);
        expect(at, q.concept).toBeTruthy();
        const n = sourceLabel(q.concept) ? Number(q.concept.split(':')[2]) : conceptChapter(q.concept);
        expect(x.chapters, q.concept).toContain(n);
        if (q.kind === 'word') expect(level).toBeGreaterThan(1);
      }
      // the text comes last, its questions together
      const read = qs.findIndex((q) => q.kind === 'baca');
      expect(read).toBeGreaterThan(0);
      expect(qs.slice(read).every((q) => q.kind === 'baca' && q.prompt.text!.length > 1)).toBe(true);
      expect(qs.some((q) => q.kind === 'reply')).toBe(true);
    }
  };

  it('every stretch of every course gives a full test at every level, on its own chapters', async () => {
    for (const c of ['ms', 'en'] as const) {
      setCourse(c);
      const s = finished(...content.chapters.map((x) => x.chapter));
      for (const x of stageStretches().flatMap((g) => g.list)) check(x, s);
      check(stretchOf('all', s)!, s);
    }
    await setTeacher({ on: true });
    for (const c of ['ms', 'ja'] as const) {
      setCourse(c);
      // a teacher's device with nothing practised on it
      for (const x of stageStretches().flatMap((g) => g.list)) check(x, defaultState());
    }
  });

  it('two finished chapters are enough for a test of everything so far', () => {
    const s = finished(1, 2);
    check(stretchOf('all', s)!, s);
  });

  it('works on a Japanese and a Malay screen', () => {
    setCourse('en');
    const s = finished(1, 2, 3);
    for (const lang of ['ja', 'ms'] as const) {
      setLang(lang);
      check(stretchOf('1-3', s)!, s);
    }
  });
});

describe('revision: how the ideas are going', () => {
  it('every idea of a stretch has a name, a chapter in it and a way to practise it', async () => {
    await setTeacher({ on: true });
    for (const c of ['ms', 'en', 'ja'] as const) {
      setCourse(c);
      for (const ch of content.chapters.map((x) => x.chapter)) {
        const ideas = ideaSources([ch]).map((x) => x.concept);
        for (const id of ideas) {
          expect(conceptChapter(id)).toBe(ch);
          expect(conceptRoute(id)).toBeTruthy();
          expect(conceptLabel(id)).toMatch(/\S · \S/);
        }
        // Malay 10 to 12 lean on the affix pages, which keep no ideas; every other chapter has some of its own.
        if (c !== 'ms') expect(ideas.length, `${c} ${ch}`).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('strong after four right of the last five, weak while a miss waits, and older records count', () => {
    const s = defaultState();
    const id = (k: number) => `silap:ms:ganti-a:Ayat ${k}.`;
    const c = 'silap:ms:ganti-a';
    expect(ideaLevel(c, s)).toBe('new');
    for (let k = 0; k < 4; k++) noteIdea(s, id(k), true);
    expect(ideaLevel(c, s)).toBe('learning');
    noteIdea(s, id(4), true);
    expect(ideaLevel(c, s)).toBe('solid');
    noteIdea(s, id(5), false);
    noteMiss(s, id(5), 'silap');
    expect(ideaLevel(c, s)).toBe('weak');
    for (const k of [6, 7]) (noteIdea(s, id(k), true), noteRight(s, id(k), NOW.getTime()));
    expect(ideaLevel(c, s)).toBe('solid');
    for (let k = 0; k < 20; k++) noteIdea(s, id(k), k % 2 === 0);
    expect(s.ideas![c]).toHaveLength(IDEA_KEEP);
    expect(ideaLevel(c, s)).toBe('learning');
    // cards and lines are no ideas
    noteIdea(s, 'ms-c01-001', true);
    expect(Object.keys(s.ideas!)).toEqual([c]);
    // a learner from before the trails, with good rounds
    s.kala = { ms: { sudah: { plays: 3, best: 8, total: 8 }, akan: { plays: 1, best: 4, total: 8 } } };
    s.kala2 = { ms: { sudah: { plays: 1, best: 7, total: 8 } } };
    s.nombor = { masa: { plays: 1, best: 8, total: 8 } };
    expect(['kala:ms:sudah', 'kala:ms:akan', 'kala:ms2:sudah', 'nombor:masa', 'kala:ms:bila'].map((x) => ideaLevel(x, s))).toEqual(['solid', 'learning', 'solid', 'solid', 'new']);
  });

  it('an answer in Jangan Silap! or a drill is noted, a word or a reply is not an idea', () => {
    recordAnswer(true, { id: 'silap:ms:tidak-a:Saya bukan guru.', game: 'silap', answer: 'x', right: 'x' });
    recordAnswer(false, { id: 'latihan:en:c03a:Two teas.', game: 'latihan', answer: 'x', right: 'y' });
    recordAnswer(false, { id: 'ms-c01-001', game: 'kad-mc', answer: 'x', right: 'y' });
    expect(state.ideas).toEqual({ 'silap:ms:tidak-a': '1', 'latihan:en:c03a': '0' });
    expect(Object.keys(state.review!)).toEqual(['latihan:en:c03a']);
    expect(state.mistakes.log).toHaveLength(2);
  });

  it('the weak ones stand first on the page', () => {
    const s = finished(1, 2, 3);
    noteMiss(s, 'silap:ms:tidak-a:Saya bukan guru.', 'silap');
    const ideas = ideasOf(stretchOf('1-3', s)!, s);
    expect(ideas[0]).toMatchObject({ concept: 'silap:ms:tidak-a', level: 'weak', chapter: 3 });
    expect(ideas.length).toBeGreaterThan(10);
  });

  it('strong words are those still known days later', () => {
    const s = finished(1, 2, 3);
    const x = stretchOf('1-3', s)!;
    const before = wordStats(x, s);
    expect(before.strong).toBe(before.total);
    const id = srsKey(content.chapters[0].cards[0].id);
    s.srs[id] = { ...word(1, -1, 3), ease: 1.5 };
    const after = wordStats(x, s);
    expect(after.strong).toBe(before.total - 1);
    expect(after.hard.map((c) => c.id)).toEqual([id]);
  });
});

describe('revision: the saved copy', () => {
  it('an older learner opens as before, with nothing added', () => {
    const old = JSON.parse(JSON.stringify(finished(1, 2, 3)));
    const back = migrate(JSON.parse(JSON.stringify(old)));
    expect(JSON.parse(JSON.stringify(back))).toEqual(old);
    expect('kaji' in back || 'ideas' in back).toBe(false);
  });

  it('two copies merge: the better result of each level, the longer trail of each idea', () => {
    const a = defaultState();
    const b = defaultState();
    expect('kaji' in mergeStates(a, b) || 'ideas' in mergeStates(a, b)).toBe(false);
    a.kaji = { '1-3': { best: { 1: 80 }, plays: 2, last: '2026-12-01T00:00:00Z' } };
    b.kaji = { '1-3': { best: { 1: 60, 2: 90 }, plays: 1, last: '2026-12-02T00:00:00Z' }, 'en:1-3': { best: { 1: 100 }, plays: 1 } };
    b.ideas = { 'kala:ms:sudah': '111' };
    const m = mergeStates(a, b);
    expect(m.kaji).toEqual({ '1-3': { best: { 1: 80, 2: 90 }, plays: 2, last: '2026-12-02T00:00:00Z' }, 'en:1-3': { best: { 1: 100 }, plays: 1 } });
    expect(m.ideas).toEqual({ 'kala:ms:sudah': '111' });
    expect(mergeIdeas({ x: '01', y: '1' }, { x: '1', y: '1110' })).toEqual({ x: '01', y: '1110' });
    expect(migrate(JSON.parse(JSON.stringify(m))).kaji).toEqual(m.kaji);
  });
});
