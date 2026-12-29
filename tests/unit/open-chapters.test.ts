// Every chapter of every course is open to students as soon as it is merged, with no teacher mode lock (Sam, 29 Dec 2026: «no need teacher
// mode lock let it be open keep this as a standing rule»). A learner's saved record stands as it was, and a word met early in a Dunia
// scene that a later chapter also teaches does not move the learner to that chapter.
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { passageFor } from '../../src/core/bacaan';
import { storiesFor } from '../../src/core/cerita';
import { content, contentFor, courseContent, setCourse, srsKey } from '../../src/core/content';
import { chapterOpen, COURSES, courseAvailable, routeChapter, savedCourse } from '../../src/core/course';
import { conceptView, CONCEPTS } from '../../src/core/konsep';
import { conceptDrill, drillPacks } from '../../src/core/latihan';
import { currentChapter, nextChapter } from '../../src/core/progress';
import { buildToday, distractors, dueIds } from '../../src/core/session';
import { defaultState, migrate, SHARED_CARDS } from '../../src/core/state';
import { isTeacherMode, setTeacher } from '../../src/core/teacher';
import type { SrsState } from '../../src/core/types';

const known = (due = Date.now() - 1000): SrsState => ({ ease: 2.5, interval: 10, reps: 3, due, lapses: 0 }) as unknown as SrsState;
const links = () => CONCEPTS.flatMap((c) => conceptView(c, 'en', 'https://example.org/').blocks.flatMap((b) => b.rungs.flatMap((r) => r.lines.flatMap((l) => (l.app ? [l.app] : [])))));

afterEach(() => {
  void setTeacher({ on: false });
  setCourse('ms');
});

describe('every chapter is open to a student', () => {
  it('in every course: no course is closed and none stops at a chapter', () => {
    expect(isTeacherMode()).toBe(false);
    for (const c of COURSES) {
      expect(c.open, c.id).toBe(true);
      expect(c.openTo, c.id).toBeUndefined();
      expect(courseAvailable(c.id, false), c.id).toBe(true);
      const all = courseContent(c.id);
      expect(contentFor(c.id), c.id).toBe(all);
      for (const ch of all.chapters) {
        expect(chapterOpen(ch.chapter, c.id, false), `${c.id} ${ch.chapter}`).toBe(true);
        expect(passageFor(ch.chapter, c.id), `${c.id} ${ch.chapter}`).toBeTruthy();
      }
      // The stories of the Japanese chapters from 31 on come after their chapters.
      expect(storiesFor(c.id).map((s) => s.chapter), c.id).toContain(c.id === 'ja' ? 42 : all.chapters.length);
    }
    expect(content.chapters.length).toBeGreaterThanOrEqual(36);
    expect(drillPacks('ms').map((p) => p.chapter)).toContain(content.chapters.length);
    expect(conceptDrill('latihan:ms:c19a')).not.toBeNull();
    // The concept ladders link into each course, the late chapters included.
    const at = (c: string, n: number) => links().some((x) => (c ? x.startsWith(c + '/') : !/^(en|ja)\//.test(x)) && (routeChapter(x.replace(/^(en|ja)\//, '')) ?? 0) >= n);
    expect([at('', 30), at('en', 30), at('ja', 30)]).toEqual([true, true, true]);
  });

  it('teacher mode shows the same chapters', async () => {
    const before = content;
    await setTeacher({ on: true });
    expect(content).toBe(before);
  });

  it('a new learner still starts on Malay, at chapter 1', () => {
    const s = defaultState();
    expect(savedCourse(s, false)).toBe('ms');
    expect(currentChapter(s)).toBe(1);
    expect(nextChapter(s)).toBe(1);
  });

  it('a learner who had opened a late chapter keeps every record, and its words come back for review', () => {
    const s = defaultState();
    s.srs = { 'ms-c01-001': known(), 'ms-c19-001': known() };
    s.dialogues = { c19: { best: 5, total: 8, plays: 1, last: '2026-12-29T00:00:00.000Z' } };
    const back = migrate(JSON.parse(JSON.stringify(s)));
    expect(back.srs).toEqual(expect.objectContaining(s.srs));
    expect(back.dialogues).toEqual(s.dialogues);
    expect(dueIds(back).sort()).toEqual(['ms-c01-001', 'ms-c19-001']);
    expect(currentChapter(back)).toBe(19);
    expect(nextChapter(back)).toBe(1);
  });

  it('a scene word that a later chapter teaches keeps its place and its schedule, and does not move a beginner to that chapter', () => {
    for (const [scene, card] of Object.entries(SHARED_CARDS)) {
      expect(srsKey(scene), scene).toBe(card);
      expect(content.sceneHome.get(card), scene).toMatch(/^dunia-/);
      expect(content.path, scene).toContain(card);
    }
    const first = content.chapters[0].cards[0].id;
    for (const [scene, card] of Object.entries(SHARED_CARDS).slice(0, 20)) {
      const s = migrate({ ...defaultState(), srs: { [first]: known(), [scene]: known() } } as never);
      expect(s.srs[card], scene).toBeTruthy();
      expect(dueIds(s)).toContain(card);
      expect(currentChapter(s), scene).toBeLessThanOrEqual(2);
      const today = buildToday(s).steps;
      expect(today.length).toBeGreaterThan(3);
      for (const x of today) if (x.kind === 'susun') expect(content.frames.get(x.frameId)!.chapter, scene).toBeLessThanOrEqual(2);
      // Its wrong answers come from the scene it is met in.
      const home = content.sceneHome.get(card);
      expect(distractors(content.cards.get(card)!, 3, s).filter((c) => (content.sceneHome.get(c.id) ?? c.scene) === home).length, scene).toBeGreaterThan(0);
    }
  });

  it('an address of a chapter says which one it is', () => {
    expect(['sedia/19', 'sedia/19/x', 'bacaan/19/2', 'latihan/c19/a', 'cerita/c19b', 'guru/19/test', 'pelajaran/19'].map(routeChapter)).toEqual(Array(7).fill(19));
    for (const r of ['', 'sedia', 'latihan', 'guru/stage3', 'kala/ms', 'nombor/19']) expect(routeChapter(r), r).toBeNull();
  });
});
