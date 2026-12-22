// Lesson booklets (Sam, 22 Dec 2026: «print out the lesson ala Cikgu Sensai»): every chapter's class lesson prints as a booklet;
// a version is the same paper every time (so a student copy and the teacher key match), another version is a fresh paper, nothing
// screen-only goes on paper, and the class runs' random draws are left as they were.
import { describe, expect, it } from 'vitest';
import { bookletFor, bookletRoute, bookletSeed, BOOKLET_VERSIONS, onPaper, parseBookletArg, withSeed, type Booklet } from '../../src/core/booklet';
import { content } from '../../src/core/content';
import { lessonPlan } from '../../src/core/lesson';

const all = (b: Booklet) => JSON.stringify(b);

describe('lesson booklets', () => {
  it('every chapter prints a booklet with a section for most lesson parts, and every block has something on it', () => {
    for (const c of content.chapters) {
      const b = bookletFor(lessonPlan(c.chapter)!, 'A');
      expect(b.sections.length, `chapter ${c.chapter}`).toBeGreaterThanOrEqual(7);
      for (const s of b.sections)
        for (const x of s.blocks) {
          if (x.kind === 'slides') expect(x.slides.length, `chapter ${c.chapter} ${s.id}`).toBeGreaterThan(0);
          if (x.kind === 'silap' || x.kind === 'imbuhan') expect(x.questions.length, `chapter ${c.chapter} ${s.id}`).toBeGreaterThan(0);
          if (x.kind === 'bacaan') expect(x.passage.questions.length, `chapter ${c.chapter}`).toBeGreaterThan(0);
        }
    }
  });
  it('a version is the same paper every time; versions differ', () => {
    for (const n of [1, 4, 9, 13, 18]) {
      const l = lessonPlan(n)!;
      expect(all(bookletFor(l, 'A'))).toBe(all(bookletFor(l, 'A')));
      expect(all(bookletFor(l, 'B'))).not.toBe(all(bookletFor(l, 'A')));
      expect(new Set(BOOKLET_VERSIONS.map((v) => bookletSeed(n, v))).size).toBe(3);
    }
  });
  it('leaves the hands-on explorers off paper', () => {
    for (const c of content.chapters)
      for (const s of bookletFor(lessonPlan(c.chapter)!, 'A').sections)
        for (const x of s.blocks) if (x.kind === 'slides') expect(x.slides.every(onPaper), `chapter ${c.chapter} ${s.id}`).toBe(true);
  });
  it('restores Math.random after a seeded build, even when the build throws', () => {
    const keep = Math.random;
    withSeed(1, () => Math.random());
    expect(Math.random).toBe(keep);
    expect(() => withSeed(2, () => {
      throw new Error('x');
    })).toThrow('x');
    expect(Math.random).toBe(keep);
  });
  it('parses the print routes', () => {
    expect(parseBookletArg(undefined)).toEqual({ kind: 'plan', version: 'A' });
    expect(parseBookletArg('student')).toEqual({ kind: 'student', version: 'A' });
    expect(parseBookletArg('teacher-c')).toEqual({ kind: 'teacher', version: 'C' });
    expect(parseBookletArg('student-z')).toBeNull();
    expect(parseBookletArg('../x')).toBeNull();
    expect(bookletRoute(4, 'student', 'B')).toBe('pelajaran/4/print/student-b');
    expect(bookletRoute(4, 'teacher', 'A')).toBe('pelajaran/4/print/teacher');
    expect(bookletRoute(4, 'plan', 'C')).toBe('pelajaran/4/print/plan');
  });
});
