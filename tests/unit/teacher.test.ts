// Teacher mode (Sam, 17 Nov 2026): class runs never change the learner, the unlock bypass is teacher-mode only, the keys,
// and the class slides.
import 'fake-indexeddb/auto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as db from '../../src/core/db';
import { activities, buildSlides, ClassRun, optionCount, rightOption, type Slide } from '../../src/core/classroom';
import { content } from '../../src/core/content';
import { replyOptions } from '../../src/core/session';
import { keyAction } from '../../src/core/keys';
import { addStudySeconds, awardStamps, checkpoints, recordDialogue, stretchOpen, stretchUnlocked } from '../../src/core/progress';
import { foldRecords, Scorer } from '../../src/core/score';
import { newSrs, Rating, review } from '../../src/core/srs';
import * as st from '../../src/core/state';
import { defaultPrefs, loadTeacher, setTeacher, teacher } from '../../src/core/teacher';

const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

describe('teacher-mode keys', () => {
  it('→ / Space / PageDown = next, ← / PageUp = back, 1 to 4 choose, R reveal, H translations, P play', () => {
    for (const key of ['ArrowRight', ' ', 'PageDown']) expect(keyAction({ key })).toEqual({ kind: 'next' });
    for (const key of ['ArrowLeft', 'PageUp']) expect(keyAction({ key })).toEqual({ kind: 'back' });
    for (const n of [1, 2, 3, 4]) expect(keyAction({ key: String(n) })).toEqual({ kind: 'choose', n });
    expect(keyAction({ key: 'r' })).toEqual({ kind: 'reveal' });
    expect(keyAction({ key: 'R' })).toEqual({ kind: 'reveal' });
    expect(keyAction({ key: 'h' })).toEqual({ kind: 'translations' });
    expect(keyAction({ key: 'P' })).toEqual({ kind: 'audio' });
  });
  it('ignores other keys, shortcuts with Ctrl / Cmd / Alt, and typing in a text field', () => {
    expect(keyAction({ key: 'x' })).toBeNull();
    expect(keyAction({ key: 'Enter' })).toBeNull();
    expect(keyAction({ key: '0' })).toBeNull();
    expect(keyAction({ key: 'r', ctrlKey: true })).toBeNull();
    expect(keyAction({ key: 'ArrowRight', metaKey: true })).toBeNull();
    expect(keyAction({ key: '1', target: { tagName: 'input' } })).toBeNull();
    expect(keyAction({ key: 'p', target: { tagName: 'TEXTAREA' } })).toBeNull();
  });
});

describe('teacher mode is a device setting', () => {
  it('is off by default, saved under its own key, never in the learner state', async () => {
    expect(defaultPrefs().on).toBe(false);
    await loadTeacher();
    expect(teacher.on).toBe(false);
    await setTeacher({ on: true });
    expect(await db.get('teacher')).toMatchObject({ on: true });
    expect(JSON.stringify(st.state)).not.toMatch(/"teacher"|lajuTimer/);
    await setTeacher({ on: false });
  });
});

describe('the unlock bypass applies only in teacher mode', () => {
  it('⚡ is locked for a new learner, open in teacher mode; the learner\'s own progress (stretchOpen) is unchanged', () => {
    const s = st.defaultState();
    for (const x of content.stretch) {
      expect(stretchOpen(x.chapter, s)).toBe(false);
      expect(stretchUnlocked(x.chapter, s, false)).toBe(false);
      expect(stretchUnlocked(x.chapter, s, true)).toBe(true);
    }
    expect(stretchUnlocked(99, s, true)).toBe(false); // no pack, nothing to open
  });
  it('class activities are offered for every chapter whatever the learner has done', () => {
    for (const ch of content.chapters) {
      const ids = activities({ kind: 'chapter', chapter: ch.chapter }).map((a) => a.id);
      expect(ids).toEqual(expect.arrayContaining(['words', 'frames', 'dialogue']));
      const x = content.stretch.find((s) => s.chapter === ch.chapter);
      // Chapter 19, a trial (24 Dec 2026), has no ⚡ stage yet.
      if (ch.chapter <= 18) expect(ids).toEqual(expect.arrayContaining(['xframes', 'xdialogue']));
      if (x?.cards.length) expect(ids).toContain('xwords');
    }
  });
});

describe('a class run never changes the learner', () => {
  it('state, flames, records and the saved copy are identical after a class run that "plays" everything', async () => {
    // A learner with some progress.
    const s = st.defaultState();
    s.profile = { name: 'Test Learner', onboarded: true };
    const c4 = content.chapters.find((c) => c.chapter === 4)!;
    for (const id of c4.sedia_kelas.cards.slice(0, 5)) s.srs[id] = review(newSrs(), Rating.Good);
    s.stamps.push({ id: 'st-1', kind: 'ready', date: '2026-11-10', chapter: 2 });
    await st.replaceState(s);
    const before = clone(st.state);
    const flamesBefore = content.chapters.map((c) => checkpoints(c.chapter).map((x) => x.lit));
    const savedBefore = clone(await db.get('state'));

    st.beginClassRun();
    expect(st.inClassRun()).toBe(true);
    // Everything a game or the session runner could write during play:
    st.update((x) => {
      for (const c of c4.cards) x.srs[c.id] = review(x.srs[c.id], Rating.Good);
      for (const f of c4.frames) x.frames[f.id] = { tries: 1, correct: 1 };
      for (const l of c4.scenario.lines) x.lines[l.id] = { tries: 1, correct: 1 };
      recordDialogue(x, 'c04', 9, 9);
      x.kanaSeen['ms-c04-001'] = 3;
      x.howToSeen.kad = true;
      const sc = new Scorer();
      sc.hit('kad', true, 500);
      foldRecords(x.scores, sc, 'session');
    });
    addStudySeconds(600);
    awardStamps(true);
    // A whole class run through the ⚡ 4 dialogue and frames, answering every step.
    for (const act of ['xdialogue', 'xframes', 'words', 'allwords', 'dialogue', 'frames', 'laju'] as const) {
      const run = new ClassRun(buildSlides({ kind: 'chapter', chapter: 4 }, act));
      while (!run.done) {
        run.choose(1);
        run.next();
      }
    }
    expect(st.state.stamps.length).toBeGreaterThan(before.stamps.length); // the copy did change …
    await st.saveNow(); // … but is never saved
    st.endClassRun();

    expect(st.inClassRun()).toBe(false);
    expect(st.state).toEqual(before);
    expect(content.chapters.map((c) => checkpoints(c.chapter).map((x) => x.lit))).toEqual(flamesBefore);
    await new Promise((r) => setTimeout(r, 20));
    expect(await db.get('state')).toEqual(savedBefore);
  });
  it('a language change during a class run is kept (display settings are not learner data)', () => {
    const before = clone(st.state);
    st.beginClassRun();
    st.update((x) => {
      x.settings.lang = 'en';
      x.srs['ms-c01-001'] = review(undefined, Rating.Easy);
    });
    st.endClassRun();
    expect(st.state.settings.lang).toBe('en');
    expect(st.state.srs).toEqual(before.srs);
  });
});

describe('class slides', () => {
  // Every chapter, the ones that show in teacher mode only included.
  beforeAll(() => setTeacher({ on: true }));
  afterAll(() => setTeacher({ on: false }));
  const all = (act: Parameters<typeof buildSlides>[1]) => content.chapters.flatMap((c) => buildSlides({ kind: 'chapter', chapter: c.chapter }, act));
  it('dialogues: one slide per line, in order; a ⚡ reply step has three options and exactly one right', () => {
    for (const ch of content.chapters) {
      const slides = buildSlides({ kind: 'chapter', chapter: ch.chapter }, 'dialogue');
      expect(slides.map((s) => (s as { lineId: string }).lineId)).toEqual(ch.scenario.lines.map((l) => l.id));
      // Since 18 Nov 2026 a chapter dialogue has reply steps too (every line after the first); see the next describe block.
      expect(slides[0].kind).toBe('line');
    }
    const replies = all('xdialogue').filter((s): s is Extract<Slide, { kind: 'reply' }> => s.kind === 'reply');
    expect(replies.length).toBeGreaterThan(50);
    for (const r of replies) {
      expect(r.options).toHaveLength(3);
      expect(r.options.filter((o) => o.correct)).toHaveLength(1);
      expect(r.options[rightOption(r)!].ms).toBe(content.lines.get(r.lineId)!.line.ms);
    }
  });
  it('frames: the bank holds the sentence\'s tiles plus the ⚡ decoys, never in sentence order', () => {
    for (const s of [...all('frames'), ...all('xframes')]) {
      if (s.kind !== 'frame') throw new Error('not a frame');
      const f = content.frames.get(s.frameId)!;
      const words = f.example.split(/\s+/);
      expect(s.bank.slice().sort()).toEqual([...words, ...(f.decoys ?? [])].sort());
      if (words.length > 1) expect(s.bank.filter((w) => !(f.decoys ?? []).includes(w)).join(' ')).not.toBe(f.example);
    }
  });
  it('Next reveals first where a slide has an answer, then moves on; a dialogue line just moves on; Back goes back unrevealed', () => {
    const run = new ClassRun(buildSlides({ kind: 'chapter', chapter: 4 }, 'xdialogue'));
    expect(run.slide!.kind).toBe('line');
    expect(run.next()).toBe('moved');
    expect(run.slide!.kind).toBe('reply');
    expect(run.choose(2)).toBe(true);
    expect(run.chosen).toBe(1);
    expect(run.next()).toBe('revealed');
    expect(run.choose(1)).toBe(false); // no change after the reveal
    expect(run.next()).toBe('moved');
    expect(run.back()).toBe(true);
    expect(run.revealed).toBe(false);
    expect(run.chosen).toBeNull();
    expect(run.choose(9)).toBe(false); // only three options
  });
  it('number keys place frame tiles in order; Laju! marks at once and counts the right answers', () => {
    const fr = new ClassRun(buildSlides({ kind: 'chapter', chapter: 4 }, 'xframes'));
    const s = fr.slide as Extract<Slide, { kind: 'frame' }>;
    fr.choose(1);
    fr.choose(1);
    expect(fr.built).toEqual([0, 1]);
    expect(optionCount(s)).toBe(s.bank.length);
    const lj = new ClassRun(buildSlides({ kind: 'chapter', chapter: 4 }, 'laju'));
    const right = rightOption(lj.slide!)!;
    lj.choose(right + 1);
    expect(lj.revealed).toBe(true);
    expect(lj.right).toBe(1);
  });
  it('Jambatan scenes, Cari Benda boards and Nombor & Masa parts all make slides', () => {
    for (const sc of content.scenes.filter((x) => x.world.id === 'jambatan')) expect(buildSlides({ kind: 'scene', sceneId: sc.id }, 'words').length).toBe(sc.cards.length);
    const board = activities({ kind: 'chapter', chapter: 4 }).find((a) => a.id === 'cari');
    expect(board?.count).toBeGreaterThan(0);
    for (const part of ['nombor', 'hari', 'bulan', 'pecahan', 'wang', 'masa'] as const) {
      expect(buildSlides({ kind: 'nombor', part }, 'nombor')).toHaveLength(8);
      expect(buildSlides({ kind: 'nombor', part }, 'explore')).toEqual([{ kind: 'explore', part }]);
    }
  });
});

describe('Sudah & Selalu in class (4 Dec 2026): ClassSource kala, activities kala and explore', () => {
  const parts = ['sudah', 'sedang', 'akan', 'pernah', 'kali', 'bila'] as const;
  const src = (part: (typeof parts)[number]) => ({ kind: 'kala', lang: 'ms', part }) as const;

  it('a part offers its explorer (1 slide) and a round of 8, and nothing else', () => {
    for (const part of parts) expect(activities(src(part))).toEqual([{ id: 'explore', count: 1 }, { id: 'kala', count: 8 }]);
  });

  it('the round has 8 question slides of the part; the explorer is one slide with nothing to reveal', () => {
    for (const part of parts) {
      const slides = buildSlides(src(part), 'kala');
      expect(slides).toHaveLength(8);
      for (const s of slides) {
        expect(s.kind).toBe('kq');
        if (s.kind === 'kq') {
          expect(s.part).toBe(part);
          expect(['read', 'pick', 'build', 'reply']).toContain(s.q.dir);
        }
      }
      expect(buildSlides(src(part), 'explore')).toEqual([{ kind: 'kexplore', part }]);
      expect(new ClassRun(buildSlides(src(part), 'explore')).hasAnswer()).toBe(false);
      // Activities that belong to other sources make no slides here.
      expect(buildSlides(src(part), 'nombor')).toEqual([]);
      expect(buildSlides(src(part), 'words')).toEqual([]);
    }
  });

  it('the keys work on a round: 1 to 4 choose, Next reveals first, a build question takes tiles', () => {
    for (const part of parts) {
      const run = new ClassRun(buildSlides(src(part), 'kala'));
      let built = 0;
      for (let i = 0; i < 8; i++) {
        const s = run.slide as Extract<Slide, { kind: 'kq' }>;
        expect(run.hasAnswer()).toBe(true);
        if (s.q.dir === 'build') {
          expect(optionCount(s)).toBe(s.q.blocks!.length);
          expect(rightOption(s)).toBeNull();
          expect(run.choose(1)).toBe(true);
          expect(run.built).toEqual([0]);
          built++;
        } else {
          expect(optionCount(s)).toBe(s.q.options.length);
          expect(rightOption(s)).toBe(s.q.answer);
          expect(run.choose(s.q.answer + 1)).toBe(true);
          expect(run.chosen).toBe(s.q.answer);
        }
        expect(run.next()).toBe('revealed');
        expect(run.choose(1)).toBe(false);
        expect(run.next()).toBe(i === 7 ? 'end' : 'moved');
      }
      expect(run.done).toBe(true);
      expect(built).toBeGreaterThan(0);
    }
  });

  it('a kala class run writes nothing to the learner (rule 9): the saved state, the record state.kala and the mistake log are as before', async () => {
    const s = st.defaultState();
    s.kala = { ms: { sudah: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } };
    s.mistakes = { log: [{ id: 'kala:ms:sudah:Saya sudah makan.', game: 'kala', answer: 'x', right: 'y', date: '2026-12-01T00:00:00Z' }], counts: { 'kala:ms:sudah:Saya sudah makan.': 1 } };
    await st.replaceState(s);
    const before = clone(st.state);
    const savedBefore = clone(await db.get('state'));
    st.beginClassRun();
    for (const part of parts) {
      for (const act of ['kala', 'explore'] as const) {
        const run = new ClassRun(buildSlides(src(part), act));
        for (let i = 0; i < 20 && !run.done; i++) {
          run.choose(1);
          run.next();
          run.next();
        }
        expect(run.done).toBe(act === 'kala' || run.index >= 1);
      }
    }
    await st.saveNow(); // a class run never saves
    st.endClassRun();
    expect(clone(st.state)).toEqual(before);
    expect(st.state.kala).toEqual(before.kala);
    expect(st.state.mistakes).toEqual(before.mistakes);
    await new Promise((r) => setTimeout(r, 20));
    expect(await db.get('state')).toEqual(savedBefore);
  });

  it('the class code has no path to the round\'s record or the mistake log', () => {
    for (const f of ['src/core/classroom.ts', 'src/views/classroom.ts']) {
      const code = readFileSync(join(__dirname, '../..', f), 'utf8');
      expect(code, f).not.toMatch(/logMistake|\bstate\.kala|\bkala\?\?=|\bupdate\(|from '\.\.?\/(core\/)?(mistakes|savefile|slots)'/);
    }
  });
});

describe('Lebih & Paling in class: ClassSource banding, activities banding and explore', () => {
  const parts = ['lebih', 'kurang', 'sama', 'paling', 'sangat', 'mana'] as const;
  const src = (part: (typeof parts)[number]) => ({ kind: 'banding', lang: 'ms', part }) as const;

  it('a part offers its explorer (1 slide) and a round of 8, and nothing else', () => {
    for (const part of parts) expect(activities(src(part))).toEqual([{ id: 'explore', count: 1 }, { id: 'banding', count: 8 }]);
  });

  it('the round has 8 question slides of the part; the explorer is one slide with nothing to reveal', () => {
    for (const part of parts) {
      const slides = buildSlides(src(part), 'banding');
      expect(slides).toHaveLength(8);
      for (const s of slides) {
        expect(s.kind).toBe('bq');
        if (s.kind === 'bq') {
          expect(s.part).toBe(part);
          expect(['read', 'pick', 'build', 'reply']).toContain(s.q.dir);
        }
      }
      expect(buildSlides(src(part), 'explore')).toEqual([{ kind: 'bexplore', part }]);
      expect(new ClassRun(buildSlides(src(part), 'explore')).hasAnswer()).toBe(false);
      expect(buildSlides(src(part), 'kala')).toEqual([]);
      expect(buildSlides(src(part), 'words')).toEqual([]);
    }
  });

  it('the keys work on a round: 1 to 4 choose, Next reveals first, a build question takes tiles', () => {
    for (const part of parts) {
      const run = new ClassRun(buildSlides(src(part), 'banding'));
      let built = 0;
      for (let i = 0; i < 8; i++) {
        const s = run.slide as Extract<Slide, { kind: 'bq' }>;
        expect(run.hasAnswer()).toBe(true);
        if (s.q.dir === 'build') {
          expect(optionCount(s)).toBe(s.q.blocks!.length);
          expect(rightOption(s)).toBeNull();
          expect(run.choose(1)).toBe(true);
          expect(run.built).toEqual([0]);
          built++;
        } else {
          expect(optionCount(s)).toBe(s.q.options.length);
          expect(optionCount(s)).toBeLessThanOrEqual(4);
          expect(rightOption(s)).toBe(s.q.answer);
          expect(run.choose(s.q.answer + 1)).toBe(true);
          expect(run.chosen).toBe(s.q.answer);
        }
        expect(run.next()).toBe('revealed');
        expect(run.choose(1)).toBe(false);
        expect(run.next()).toBe(i === 7 ? 'end' : 'moved');
      }
      expect(run.done).toBe(true);
      expect(built).toBeGreaterThan(0);
    }
  });

  it('a banding class run writes nothing to the learner (rule 9): the saved state, the record state.banding and the mistake log are as before', async () => {
    const s = st.defaultState();
    s.banding = { ms: { paling: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } };
    s.mistakes = { log: [{ id: 'banding:ms:paling:Kondo C paling murah.', game: 'banding', answer: 'x', right: 'y', date: '2026-12-01T00:00:00Z' }], counts: { 'banding:ms:paling:Kondo C paling murah.': 1 } };
    await st.replaceState(s);
    const before = clone(st.state);
    const savedBefore = clone(await db.get('state'));
    st.beginClassRun();
    for (const part of parts) {
      for (const act of ['banding', 'explore'] as const) {
        const run = new ClassRun(buildSlides(src(part), act));
        for (let i = 0; i < 20 && !run.done; i++) {
          run.choose(1);
          run.next();
          run.next();
        }
        expect(run.done).toBe(act === 'banding' || run.index >= 1);
      }
    }
    await st.saveNow(); // a class run never saves
    st.endClassRun();
    expect(clone(st.state)).toEqual(before);
    expect(st.state.banding).toEqual(before.banding);
    expect(st.state.mistakes).toEqual(before.mistakes);
    await new Promise((r) => setTimeout(r, 20));
    expect(await db.get('state')).toEqual(savedBefore);
  });

  it('the class code has no path to the round\'s record or the mistake log', () => {
    for (const f of ['src/core/classroom.ts', 'src/views/classroom.ts']) {
      const code = readFileSync(join(__dirname, '../..', f), 'utf8');
      expect(code, f).not.toMatch(/logMistake|\bstate\.banding|\bbanding\?\?=|\bupdate\(|from '\.\.?\/(core\/)?(mistakes|savefile|slots)'/);
    }
  });
});

describe('Sebab & Kalau in class: ClassSource sambung, activities sambung and explore', () => {
  const parts = ['sebelum', 'sebab', 'tetapi', 'kemudian', 'kalau'] as const;
  const src = (part: (typeof parts)[number]) => ({ kind: 'sambung', lang: 'ms', part }) as const;

  it('a part offers its explorer (1 slide) and a round of 8, and nothing else', () => {
    for (const part of parts) expect(activities(src(part))).toEqual([{ id: 'explore', count: 1 }, { id: 'sambung', count: 8 }]);
  });

  it('the round has 8 question slides of the part; the explorer is one slide with nothing to reveal', () => {
    for (const part of parts) {
      const slides = buildSlides(src(part), 'sambung');
      expect(slides).toHaveLength(8);
      for (const s of slides) {
        expect(s.kind).toBe('sq');
        if (s.kind === 'sq') {
          expect(s.part).toBe(part);
          expect(['read', 'pick', 'build', 'reply']).toContain(s.q.dir);
        }
      }
      expect(buildSlides(src(part), 'explore')).toEqual([{ kind: 'sexplore', part }]);
      expect(new ClassRun(buildSlides(src(part), 'explore')).hasAnswer()).toBe(false);
      expect(buildSlides(src(part), 'banding')).toEqual([]);
      expect(buildSlides(src(part), 'words')).toEqual([]);
    }
  });

  it('the keys work on a round: 1 to 4 choose, Next reveals first, a build question takes tiles', () => {
    for (const part of parts) {
      const run = new ClassRun(buildSlides(src(part), 'sambung'));
      let built = 0;
      for (let i = 0; i < 8; i++) {
        const s = run.slide as Extract<Slide, { kind: 'sq' }>;
        expect(run.hasAnswer()).toBe(true);
        if (s.q.dir === 'build') {
          expect(optionCount(s)).toBe(s.q.blocks!.length);
          expect(rightOption(s)).toBeNull();
          expect(run.choose(1)).toBe(true);
          expect(run.built).toEqual([0]);
          built++;
        } else {
          expect(optionCount(s)).toBe(s.q.options.length);
          expect(optionCount(s)).toBeLessThanOrEqual(4);
          expect(rightOption(s)).toBe(s.q.answer);
          expect(run.choose(s.q.answer + 1)).toBe(true);
          expect(run.chosen).toBe(s.q.answer);
        }
        expect(run.next()).toBe('revealed');
        expect(run.choose(1)).toBe(false);
        expect(run.next()).toBe(i === 7 ? 'end' : 'moved');
      }
      expect(run.done).toBe(true);
      expect(built).toBeGreaterThan(0);
    }
  });

  it('a sambung class run writes nothing to the learner (rule 9): the saved state, the record state.sambung and the mistake log are as before', async () => {
    const s = st.defaultState();
    s.sambung = { ms: { kalau: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } };
    s.mistakes = { log: [{ id: 'sambung:ms:kalau:Kalau jauh, naik teksi.', game: 'sambung', answer: 'x', right: 'y', date: '2026-12-01T00:00:00Z' }], counts: { 'sambung:ms:kalau:Kalau jauh, naik teksi.': 1 } };
    await st.replaceState(s);
    const before = clone(st.state);
    const savedBefore = clone(await db.get('state'));
    st.beginClassRun();
    for (const part of parts) {
      for (const act of ['sambung', 'explore'] as const) {
        const run = new ClassRun(buildSlides(src(part), act));
        for (let i = 0; i < 20 && !run.done; i++) {
          run.choose(1);
          run.next();
          run.next();
        }
        expect(run.done).toBe(act === 'sambung' || run.index >= 1);
      }
    }
    await st.saveNow(); // a class run never saves
    st.endClassRun();
    expect(clone(st.state)).toEqual(before);
    expect(st.state.sambung).toEqual(before.sambung);
    expect(st.state.mistakes).toEqual(before.mistakes);
    await new Promise((r) => setTimeout(r, 20));
    expect(await db.get('state')).toEqual(savedBefore);
  });

  it('the class code has no path to the round\'s record or the mistake log', () => {
    for (const f of ['src/core/classroom.ts', 'src/views/classroom.ts']) {
      const code = readFileSync(join(__dirname, '../..', f), 'utf8');
      expect(code, f).not.toMatch(/logMistake|\bstate\.sambung|\bsambung\?\?=|\bupdate\(|from '\.\.?\/(core\/)?(mistakes|savefile|slots)'/);
    }
  });
});

describe('Warna & Saiz in class: ClassSource sifat, activities sifat and explore', () => {
  const parts = ['warna', 'saiz', 'susunan', 'tidak', 'yang', 'rasa', 'perasaan'] as const;
  const src = (part: (typeof parts)[number]) => ({ kind: 'sifat', lang: 'ms', part }) as const;

  it('a part offers its explorer (1 slide) and a round of 8, and nothing else', () => {
    for (const part of parts) expect(activities(src(part))).toEqual([{ id: 'explore', count: 1 }, { id: 'sifat', count: 8 }]);
  });

  it('the round has 8 question slides of the part; the explorer is one slide with nothing to reveal', () => {
    for (const part of parts) {
      const slides = buildSlides(src(part), 'sifat');
      expect(slides).toHaveLength(8);
      for (const s of slides) {
        expect(s.kind).toBe('fq');
        if (s.kind === 'fq') {
          expect(s.part).toBe(part);
          expect(['read', 'pick', 'build', 'reply']).toContain(s.q.dir);
        }
      }
      expect(buildSlides(src(part), 'explore')).toEqual([{ kind: 'fexplore', part }]);
      expect(new ClassRun(buildSlides(src(part), 'explore')).hasAnswer()).toBe(false);
      expect(buildSlides(src(part), 'sambung')).toEqual([]);
      expect(buildSlides(src(part), 'words')).toEqual([]);
    }
  });

  it('a class round of «yang» carries the chapter 6 «Yang mana?» items, each marked ch 6 («Bab 6»); no other part has any', () => {
    for (let k = 0; k < 20; k++) {
      const slides = buildSlides(src('yang'), 'sifat') as Array<Extract<Slide, { kind: 'fq' }>>;
      expect(slides.filter((x) => x.q.ch === 6)).toHaveLength(3);
      for (const x of slides.filter((y) => y.q.ch === 6)) expect(`${x.q.shown.kind === 'ms' ? x.q.shown.text : ''} ${x.q.reading.text}`.trim()).toMatch(/mana|^Yang /);
    }
    for (const part of parts.filter((x) => x !== 'yang')) for (const x of buildSlides(src(part), 'sifat') as Array<Extract<Slide, { kind: 'fq' }>>) expect(x.q.ch, part).toBeUndefined();
  });

  it('the keys work on a round: 1 to 4 choose, Next reveals first, a build question takes tiles', () => {
    for (const part of parts) {
      const run = new ClassRun(buildSlides(src(part), 'sifat'));
      let built = 0;
      for (let i = 0; i < 8; i++) {
        const s = run.slide as Extract<Slide, { kind: 'fq' }>;
        expect(run.hasAnswer()).toBe(true);
        if (s.q.dir === 'build') {
          expect(optionCount(s)).toBe(s.q.blocks!.length);
          expect(rightOption(s)).toBeNull();
          expect(run.choose(1)).toBe(true);
          expect(run.built).toEqual([0]);
          built++;
        } else {
          expect(optionCount(s)).toBe(s.q.options.length);
          expect(optionCount(s)).toBeLessThanOrEqual(4);
          expect(rightOption(s)).toBe(s.q.answer);
          expect(run.choose(s.q.answer + 1)).toBe(true);
          expect(run.chosen).toBe(s.q.answer);
        }
        expect(run.next()).toBe('revealed');
        expect(run.choose(1)).toBe(false);
        expect(run.next()).toBe(i === 7 ? 'end' : 'moved');
      }
      expect(run.done).toBe(true);
      expect(built).toBeGreaterThan(0);
    }
  });

  it('a sifat class run writes nothing to the learner (rule 9): the saved state, the record state.sifat and the mistake log are as before', async () => {
    const s = st.defaultState();
    s.sifat = { ms: { warna: { plays: 2, best: 6, total: 8, last: '2026-12-01T00:00:00Z' } } };
    s.mistakes = { log: [{ id: 'sifat:ms:warna:Rumah ini merah.', game: 'sifat', answer: 'x', right: 'y', date: '2026-12-01T00:00:00Z' }], counts: { 'sifat:ms:warna:Rumah ini merah.': 1 } };
    await st.replaceState(s);
    const before = clone(st.state);
    const savedBefore = clone(await db.get('state'));
    st.beginClassRun();
    for (const part of parts) {
      for (const act of ['sifat', 'explore'] as const) {
        const run = new ClassRun(buildSlides(src(part), act));
        for (let i = 0; i < 20 && !run.done; i++) {
          run.choose(1);
          run.next();
          run.next();
        }
        expect(run.done).toBe(act === 'sifat' || run.index >= 1);
      }
    }
    await st.saveNow(); // a class run never saves
    st.endClassRun();
    expect(clone(st.state)).toEqual(before);
    expect(st.state.sifat).toEqual(before.sifat);
    expect(st.state.mistakes).toEqual(before.mistakes);
    await new Promise((r) => setTimeout(r, 20));
    expect(await db.get('state')).toEqual(savedBefore);
  });

  it('the class code has no path to the round\'s record or the mistake log', () => {
    for (const f of ['src/core/classroom.ts', 'src/views/classroom.ts']) {
      const code = readFileSync(join(__dirname, '../..', f), 'utf8');
      expect(code, f).not.toMatch(/logMistake|\bstate\.sifat|\bsifat\?\?=|\bupdate\(|from '\.\.?\/(core\/)?(mistakes|savefile|slots)'/);
    }
  });
});

describe('chapter dialogues have reply steps in class (Sam, 18 Nov 2026)', () => {
  // Every chapter, the ones that show in teacher mode only included.
  beforeAll(() => setTeacher({ on: true }));
  afterAll(() => setTeacher({ on: false }));
  const dialogue = (n: number) => buildSlides({ kind: 'chapter', chapter: n }, 'dialogue');
  it('every line after the first is a reply step; the first stays a plain line; the slide count is the line count', () => {
    for (const ch of content.chapters) {
      const slides = dialogue(ch.chapter);
      const lines = ch.scenario.lines;
      expect(slides, `chapter ${ch.chapter}`).toHaveLength(lines.length);
      expect(activities({ kind: 'chapter', chapter: ch.chapter }).find((a) => a.id === 'dialogue')?.count).toBe(lines.length);
      slides.forEach((sl, i) => {
        expect(sl.kind, `chapter ${ch.chapter} slide ${i}`).toBe(i === 0 ? 'line' : 'reply');
        expect((sl as { lineId: string }).lineId).toBe(lines[i].id);
      });
    }
  });
  it('a reply step offers the right line and two other lines of the same dialogue, as the learner\'s reply step does', () => {
    for (const ch of content.chapters) {
      const lines = ch.scenario.lines;
      for (const sl of dialogue(ch.chapter)) {
        if (sl.kind !== 'reply') continue;
        const line = lines[sl.index];
        const prompt = lines[sl.index - 1];
        expect(sl.options.filter((o) => o.correct)).toHaveLength(1);
        expect(sl.options.find((o) => o.correct)!.ms).toBe(line.ms);
        const wrong = sl.options.filter((o) => !o.correct);
        expect(wrong.length).toBeGreaterThanOrEqual(1);
        expect(wrong.length).toBeLessThanOrEqual(2);
        for (const w of wrong) {
          expect(lines.some((l) => l.id === w.lineId && l.ms === w.ms), `${line.id}: «${w.ms}» is a line of its own dialogue`).toBe(true);
          expect(w.lineId).not.toBe(line.id);
          expect(w.lineId).not.toBe(prompt.id);
          expect(w.ms).not.toBe(line.ms);
          expect(w.ms).not.toBe(prompt.ms);
        }
        expect(new Set(sl.options.map((o) => o.ms)).size).toBe(sl.options.length);
        // The same number of wrong replies as the app gives this line.
        expect(wrong.length).toBe(replyOptions(line.id).options.filter((o) => !o.correct).length);
      }
    }
  });
  it('Next reveals the right reply first, then adds the line to the scene and moves on; nothing is recorded', () => {
    const run = new ClassRun(dialogue(4));
    expect(run.slide!.kind).toBe('line');
    expect(run.next()).toBe('moved');
    expect(run.slide!.kind).toBe('reply');
    expect(run.hasAnswer()).toBe(true);
    expect(run.choose(1)).toBe(true);
    expect(run.revealed).toBe(false);
    expect(run.next()).toBe('revealed');
    expect(run.revealed).toBe(true);
    expect(rightOption(run.slide!)).toBe((run.slide as Extract<Slide, { kind: 'reply' }>).options.findIndex((o) => o.correct));
    expect(run.next()).toBe('moved');
    expect(run.index).toBe(2);
    expect(run.back()).toBe(true);
    expect(run.revealed).toBe(false);
  });
  it('option order is fixed when the slides are built, so Back shows the same options', () => {
    const slides = dialogue(2);
    const first = JSON.stringify(slides);
    const run = new ClassRun(slides);
    run.next();
    run.next();
    run.next();
    run.back();
    expect(JSON.stringify(run.slides)).toBe(first);
  });
  it('⚡ dialogues are unchanged: reply steps only where a line carries wrong replies of its own', () => {
    for (const x of content.stretch) {
      const slides = buildSlides({ kind: 'chapter', chapter: x.chapter }, 'xdialogue');
      slides.forEach((sl, i) => {
        const l = x.scenario.lines[i];
        expect(sl.kind).toBe(i > 0 && l.choices?.length ? 'reply' : 'line');
        if (sl.kind === 'reply') expect(sl.options.filter((o) => !o.correct).map((o) => o.ms).sort()).toEqual([...l.choices!.slice(0, 2)].sort());
      });
    }
  });
});

describe('"All chapter words" is a class activity next to the Sedia Kelas words (Sam, 18 Nov 2026)', () => {
  // Every chapter, the ones that show in teacher mode only included.
  beforeAll(() => setTeacher({ on: true }));
  afterAll(() => setTeacher({ on: false }));
  it('is offered right after Words for every chapter that has words of its own, with one slide per word', () => {
    for (const ch of content.chapters) {
      const acts = activities({ kind: 'chapter', chapter: ch.chapter });
      const ids = acts.map((a) => a.id);
      if (!ch.cards.length) {
        expect(ids, `chapter ${ch.chapter} has no words of its own`).not.toContain('allwords');
        continue;
      }
      expect(ids.indexOf('allwords'), `chapter ${ch.chapter}`).toBe(ids.indexOf('words') + 1);
      expect(acts.find((a) => a.id === 'allwords')!.count).toBe(ch.cards.length);
      const slides = buildSlides({ kind: 'chapter', chapter: ch.chapter }, 'allwords');
      expect(slides.map((s) => (s as { cardId: string }).cardId)).toEqual(ch.cards.map((c) => c.id));
      expect(slides.every((s) => s.kind === 'word')).toBe(true);
    }
  });
  it('the Sedia Kelas words activity is unchanged, and all chapter words is the larger set in chapter 1', () => {
    const ch = content.chapters.find((c) => c.chapter === 1)!;
    expect(buildSlides({ kind: 'chapter', chapter: 1 }, 'words').map((s) => (s as { cardId: string }).cardId)).toEqual(ch.sedia_kelas.cards);
    expect(ch.cards.length).toBeGreaterThan(ch.sedia_kelas.cards.length);
    // Every Sedia Kelas word of chapter 1 is also one of its own words.
    const own = new Set(ch.cards.map((c) => c.id));
    expect(ch.sedia_kelas.cards.every((id) => own.has(id))).toBe(true);
  });
  it('is walked like any word slide: Next reveals, then moves on; nothing is written', () => {
    const run = new ClassRun(buildSlides({ kind: 'chapter', chapter: 3 }, 'allwords'));
    expect(run.slide!.kind).toBe('word');
    expect(run.next()).toBe('revealed');
    expect(run.next()).toBe('moved');
  });
  it('has a label in every language', async () => {
    for (const lang of ['en', 'ja', 'ms']) {
      const t = (await import(`../../i18n/${lang}.json`)).default as Record<string, string>;
      expect(t['teach.act.allwords'], lang).toBeTruthy();
    }
    const en = (await import('../../i18n/en.json')).default as Record<string, string>;
    expect(en['teach.act.allwords']).toBe('All chapter words');
  });
});
