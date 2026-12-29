// The checks on a Malay chapter in the course format (tools/ms-course-check.mjs; content/ms/latihan and content/ms/guru, chapter 19 on):
// the files as they are pass, and a word the chapter does not teach, an unexplained slip or a chapter below 19 is caught.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { malayCourse } from '../../tools/ms-course-check.mjs';

const json = (p: string) => JSON.parse(readFileSync(p, 'utf8'));
const packs = readdirSync('content/ms/kelas').map((f) => json(`content/ms/kelas/${f}`));
const drill = () => ({ ...json('content/ms/latihan/c19.json'), _file: 'content/ms/latihan/c19.json' });

describe('Malay chapters in the course format', () => {
  it('every drill and teacher page passes, with every Malay string at its chapter', () => {
    const r = malayCourse(packs);
    expect(r.errors).toEqual([]);
    const from19 = packs.filter((p) => p.chapter >= 19).length;
    expect(r.drills.length).toBe(from19);
    expect(r.pages.length).toBe(from19);
    expect(r.segments).toBeGreaterThan(300);
  });
  it('a word the chapter does not teach is caught', () => {
    const d = drill();
    d.steps[0].items[0].gap[2] = ' rumah ini setelah hujan.';
    expect(malayCourse(packs, { drills: [d], pages: [] }).errors.some((e: string) => e.includes('setelah'))).toBe(true);
  });
  it('a slip with no words, and a chapter that has trainers of its own, are caught', () => {
    const d = drill();
    d.steps[0].items[0].wrong[0][1] = 'nothing_here';
    expect(malayCourse(packs, { drills: [d], pages: [] }).errors.some((e: string) => e.includes('nothing_here'))).toBe(true);
    expect(malayCourse(packs, { drills: [{ ...drill(), chapter: 18 }], pages: [] }).errors.some((e: string) => e.includes('chapters before 19'))).toBe(true);
  });
});
