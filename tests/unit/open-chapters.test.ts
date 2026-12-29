// Malay chapters from 19 on show in teacher mode only until a native reader has checked them (Sam, 24 and 29 Dec 2026): a learner reaches
// none of them, a learner who had opened one loses nothing, and teacher mode opens them all. English chapters are open.
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { passageFor } from '../../src/core/bacaan';
import { storiesFor } from '../../src/core/cerita';
import { content, contentFor, courseContent, srsKey } from '../../src/core/content';
import { chapterOpen, courseInfo, routeChapter } from '../../src/core/course';
import { conceptView, CONCEPTS } from '../../src/core/konsep';
import { conceptDrill, drillPacks } from '../../src/core/latihan';
import { currentChapter, nextChapter } from '../../src/core/progress';
import { buildToday, dueIds } from '../../src/core/session';
import { defaultState, migrate, SHARED_CARDS } from '../../src/core/state';
import { setTeacher } from '../../src/core/teacher';
import type { SrsState } from '../../src/core/types';

const LAST = courseContent('ms').chapters.length;
const known = (due = Date.now() - 1000): SrsState => ({ ease: 2.5, interval: 10, reps: 3, due, lapses: 0 }) as unknown as SrsState;
const links = () => CONCEPTS.flatMap((c) => conceptView(c, 'en', 'https://example.org/').blocks.flatMap((b) => b.rungs.flatMap((r) => r.lines.flatMap((l) => (l.app ? [l.app] : [])))));
const late = (route: string) => (routeChapter(route) ?? 0) > 18;

afterEach(() => setTeacher({ on: false }));

describe('Malay chapters from 19 on', () => {
  it('are out of every list a learner sees, and English ones are not', () => {
    expect(courseInfo('ms').openTo).toBe(18);
    expect(LAST).toBeGreaterThanOrEqual(19);
    expect(content.chapters.map((c) => c.chapter)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect([...content.cards.values()].every((c) => c.chapter <= 18)).toBe(true);
    expect([...content.frames.values(), ...content.lines.values()].every((x) => x.chapter <= 18)).toBe(true);
    expect(drillPacks('ms')).toEqual([]);
    expect(conceptDrill('latihan:ms:c19a')).toBeNull();
    expect(passageFor(18, 'ms')).toBeTruthy();
    expect(passageFor(19, 'ms')).toBeUndefined();
    expect(passageFor(19, 'ms', 2)).toBeUndefined();
    expect(storiesFor('ms').every((s) => s.chapter <= 18)).toBe(true);
    expect(links().some(late)).toBe(true); // English ones
    expect(links().filter(late).every((x) => x.startsWith('en/'))).toBe(true);
    expect(contentFor('en')).toBe(courseContent('en'));
    expect(passageFor(19, 'en')).toBeTruthy();
    expect(chapterOpen(19, 'en')).toBe(true);
  });

  it('are all there in teacher mode, and gone again when it is switched off', async () => {
    await setTeacher({ on: true });
    expect(content).toBe(courseContent('ms'));
    expect(content.chapters).toHaveLength(LAST);
    expect(drillPacks('ms').map((p) => p.chapter)).toContain(LAST);
    expect(conceptDrill('latihan:ms:c19a')).not.toBeNull();
    expect(passageFor(LAST, 'ms')).toBeTruthy();
    await setTeacher({ on: false });
    expect(content.chapters).toHaveLength(18);
  });

  it('a learner who had opened one keeps every record, and goes on where chapters 1 to 18 stand', async () => {
    const s = defaultState();
    s.srs = { 'ms-c01-001': known(), 'ms-c19-001': known() };
    s.dialogues = { c19: { best: 5, total: 8, plays: 1, last: '2026-12-29T00:00:00.000Z' } };
    const back = migrate(JSON.parse(JSON.stringify(s)));
    expect(back.srs['ms-c19-001']).toEqual(s.srs['ms-c19-001']);
    expect(back.dialogues).toEqual(s.dialogues);
    expect(dueIds(back)).toEqual(['ms-c01-001']);
    expect(currentChapter(back)).toBe(1);
    expect(nextChapter(back)).toBe(1);
    await setTeacher({ on: true });
    expect(dueIds(back).sort()).toEqual(['ms-c01-001', 'ms-c19-001']);
  });

  it('a scene word that such a chapter teaches keeps its place, its meaning and its schedule for a learner', () => {
    const all = courseContent('ms');
    for (const [scene, card] of Object.entries(SHARED_CARDS)) {
      expect(srsKey(scene), scene).toBe(card);
      const shown = content.cards.get(card)!;
      expect(shown.id, scene).toBe(card);
      expect(shown.chapter, scene).toBeLessThanOrEqual(18);
      expect(shown.term.toLowerCase(), scene).toBe([...all.cards.values()].find((c) => c.scene === shown.scene && all.alias.get(c.id) === card)!.term.toLowerCase());
      expect(content.path, scene).toContain(card);
    }
    const [scene, card] = Object.entries(SHARED_CARDS)[0];
    const s = migrate({ ...defaultState(), srs: { [scene]: known() } } as never);
    expect(s.srs[card]).toBeTruthy();
    expect(dueIds(s)).toEqual([card]);
    expect(buildToday(s).steps.length).toBeGreaterThan(3);
  });

  it('an address of a chapter says which one it is', () => {
    expect(['sedia/19', 'sedia/19/x', 'bacaan/19/2', 'latihan/c19/a', 'cerita/c19b', 'guru/19/test', 'pelajaran/19'].map(routeChapter)).toEqual(Array(7).fill(19));
    for (const r of ['', 'sedia', 'latihan', 'guru/stage3', 'kala/ms', 'nombor/19']) expect(routeChapter(r), r).toBeNull();
  });
});
