// Teacher pages of the English course (Sam, 22 Dec 2026: «English, chapters 1 to 9»; chapters 10 to 18, 24 Dec 2026): one a chapter, with its key.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gapKey, gapParts, hasCourseGuru, loadCourseGuru, plainLine, testFull } from '../../src/core/course-guru';

/** The last chapter of the English course. */
const LAST = readdirSync('content/en/kelas').length;

describe('course teacher pages', () => {
  it('every English chapter has one, and no other chapter or course does', async () => {
    for (let n = 1; n <= LAST; n++) {
      expect(hasCourseGuru(n, 'en')).toBe(true);
      const g = (await loadCourseGuru(n, 'en'))!;
      expect(g.chapter).toBe(n);
      expect(gapKey(g).length).toBeGreaterThanOrEqual(5);
      for (const x of g.test) expect(testFull(x)).not.toContain('_');
    }
    expect(hasCourseGuru(LAST + 1, 'en')).toBe(false);
    expect(hasCourseGuru(1, 'ms')).toBe(false);
    // Malay chapters 1 to 18 have the Guru files of content/guru/ms; from 19 on, a page in this format.
    expect(hasCourseGuru(18, 'ms')).toBe(false);
    expect(hasCourseGuru(19, 'ms')).toBe(true);
    expect(await loadCourseGuru(LAST + 1, 'en')).toBeUndefined();
  });
  it('splits a line into what is said and what is a gap', () => {
    expect(gapParts("I'm [[fine]], thank you.")).toEqual([{ text: "I'm ", gap: false }, { text: 'fine', gap: true }, { text: ', thank you.', gap: false }]);
    expect(gapParts('[[Are]] you new here?')[0]).toEqual({ text: 'Are', gap: true });
    expect(plainLine("I'[[ll]] send you some.")).toBe("I'll send you some.");
  });
});
