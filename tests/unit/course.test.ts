// More than one course (src/core/course.ts): a Malay learner's saved copy opens as it was; the same chapter number in two courses is
// two chapters; a class run in the English course saves nothing; every address opens the right course; the English course's strings.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { packs } from 'virtual:katakata-content';
import { build, COURSE_PASSAGES, passageFor, seeded, shapeProblems } from '../../src/core/bacaan';
import { activities, buildSlides } from '../../src/core/classroom';
import { firstStepsUrl, levelCheckUrl, SCENES, sceneUrl } from '../../src/core/bridge';
import hsIndex from '../../content/concepts/hanashishou-index.json';
import { content, contentFor, courseContent, setCourse, withCourse } from '../../src/core/content';
import { course, COURSES, courseAvailable, readRoute, routeIn, savedCourse, stampCourse } from '../../src/core/course';
import { setLang, t } from '../../src/core/i18n';
import { awardStamps, chapterProgress, dialogueDone, dialogueKey, dialogueScore, isReady, knownCount, nextChapter, recordDialogue } from '../../src/core/progress';
import { mergeStates } from '../../src/core/savefile';
import { buildDialogue, buildSedia, buildToday, distractors, dueIds, replyOptions } from '../../src/core/session';
import { metaOf } from '../../src/core/slots';
import { beginClassRun, defaultState, endClassRun, migrate, replaceState, state, update } from '../../src/core/state';
import type { SrsState } from '../../src/core/types';
import en from '../../i18n/en.json';
import ja from '../../i18n/ja.json';
import ms from '../../i18n/ms.json';

const DAY = 86400000;
const known = (): SrsState => ({ ease: 2.5, interval: 20, reps: 4, due: Date.now() - DAY, lapses: 0, last: Date.now() - 21 * DAY }) as unknown as SrsState;
const english = contentFor('en');
const malay = courseContent('ms');

beforeEach(async () => {
  setCourse('ms');
  await replaceState(defaultState());
});
afterEach(() => setCourse('ms'));

describe('a saved copy from before there were courses', () => {
  const old = () => {
    const s = defaultState();
    s.profile.name = 'Sato';
    s.srs = Object.fromEntries(malay.chapters[0].cards.map((c) => [c.id, known()]));
    s.stamps = [
      { id: 'a', kind: 'day', date: '2026-12-01' },
      { id: 'b', kind: 'ready', date: '2026-12-01', chapter: 1 },
      { id: 'c', kind: 'dialogue', date: '2026-12-02', chapter: 1 },
    ];
    s.dialogues = { c01: { best: 4, total: 5, plays: 1, last: '2026-12-02T00:00:00.000Z' } };
    return s;
  };

  it('opens on Malay with every word, stamp and score where it was', async () => {
    const raw = JSON.parse(JSON.stringify(old()));
    const back = migrate(JSON.parse(JSON.stringify(raw)));
    expect(JSON.parse(JSON.stringify(back))).toEqual(raw);
    expect('course' in back.profile).toBe(false);
    expect(savedCourse(back, true)).toBe('ms');
    await replaceState(back);
    expect(knownCount()).toBe(malay.chapters[0].cards.length);
    expect(dialogueScore('c01', 5).best).toBe(4);
  });

  it('knows nothing of the English chapter 1, and learning that one leaves it alone', async () => {
    await replaceState(old());
    const before = JSON.stringify(state.stamps);
    setCourse('en');
    expect(knownCount()).toBe(0);
    expect(isReady(1)).toBe(false);
    expect(nextChapter()).toBe(1);
    expect(dueIds()).toEqual([]);
    expect(dialogueKey(1)).toBe('en:c01');
    update((s) => {
      for (const c of english.chapters[0].cards) s.srs[c.id] = known();
      for (const f of english.chapters[0].frames) s.frames[f.id] = { tries: 1, correct: 1 };
      recordDialogue(s, dialogueKey(1), 8, 8);
    });
    expect(dialogueDone(1)).toBe(true);
    expect(awardStamps(false).map((x) => [x.kind, x.chapter, x.course])).toEqual(expect.arrayContaining([['ready', 1, 'en'], ['dialogue', 1, 'en'], ['chapter', 1, 'en']]));
    setCourse('ms');
    expect(JSON.stringify(state.stamps.filter((x) => stampCourse(x) === 'ms'))).toBe(before);
    expect(knownCount()).toBe(malay.chapters[0].cards.length);
    expect(state.dialogues.c01.best).toBe(4);
  });

  it('merges with a copy that has the same chapter in the other course: both stamps stay', () => {
    const a = old();
    const b = old();
    b.stamps = [{ id: 'z', kind: 'ready', date: '2026-12-20', chapter: 1, course: 'en' }];
    const m = mergeStates(a, b);
    expect(m.stamps.filter((x) => x.kind === 'ready').map((x) => x.course ?? 'ms').sort()).toEqual(['en', 'ms']);
  });

  it('a learner slot counts the course the learner is on', () => {
    const s = old();
    expect(metaOf('x', s).name).toBe('Sato');
    expect(course).toBe('ms');
  });
});

describe('the English course', () => {
  it('has its own chapters, cards, patterns and lines, none shared with Malay', () => {
    expect(english.chapters.length).toBeGreaterThanOrEqual(1);
    for (const id of english.cards.keys()) expect(malay.cards.has(id), id).toBe(false);
    for (const id of [...english.frames.keys(), ...english.lines.keys()]) expect(id.startsWith('en-'), id).toBe(true);
    expect([...malay.cards.keys()].every((id) => id.startsWith('ms-'))).toBe(true);
    expect(packs.length).toBe(malay.chapters.length + malay.scenes.length + malay.stretch.length + english.chapters.length + english.stretch.length + contentFor('ja').chapters.length + contentFor('ja').stretch.length);
  });

  it('builds class prep, today, the dialogue and the class activities', () => {
    setCourse('en');
    for (const ch of content.chapters) {
      expect(buildSedia(ch.chapter).steps.length).toBeGreaterThan(10);
      expect(buildToday().steps.length).toBeGreaterThan(5);
      expect(buildDialogue(ch.chapter).steps.length).toBe(ch.scenario.lines.length - 1);
      for (const a of activities({ kind: 'chapter', chapter: ch.chapter })) if (a.count) expect(buildSlides({ kind: 'chapter', chapter: ch.chapter }, a.id).length, a.id).toBeGreaterThan(0);
    }
  });

  it('asks each reply with two wrong ones, each with a reason in the three languages', () => {
    setCourse('en');
    for (const ch of content.chapters)
      for (const l of ch.scenario.lines.slice(1)) {
        const o = replyOptions(l.id);
        expect(o.options.length, l.id).toBe(3);
        for (const w of o.options.filter((x) => x.why)) expect([w.en, w.ja, w.my].every(Boolean), l.id).toBe(true);
        expect(o.options.filter((x) => x.why).length, l.id).toBe(2);
      }
  });

  it('never offers a word that means nearly the same as a wrong answer', () => {
    setCourse('en');
    const by = (x: string) => [...content.cards.values()].find((c) => c.term === x)!;
    for (let i = 0; i < 60; i++) {
      expect(distractors(by('hello')).map((c) => c.term)).not.toContain('hi');
      expect(distractors(by('hi')).map((c) => c.term)).not.toContain('hello');
    }
  });

  it('a class run saves nothing', () => {
    setCourse('en');
    const before = JSON.stringify(state);
    beginClassRun();
    update((s) => {
      s.srs['en-c01-001'] = known();
      recordDialogue(s, dialogueKey(1), 8, 8);
    });
    awardStamps(true);
    endClassRun();
    expect(JSON.stringify(state)).toBe(before);
  });

  it('has a reading for each chapter, in the three support languages', () => {
    expect(COURSE_PASSAGES.flatMap(shapeProblems)).toEqual([]);
    for (const ch of english.chapters) {
      const p = passageFor(ch.chapter, 'en')!;
      for (let seed = 1; seed <= 30; seed++) {
        const v = build(p, seeded(seed));
        for (const l of v.lines) expect([l.ms, l.ja, l.my].every((x) => x && !x.includes('{'))).toBe(true);
        for (const q of v.questions) expect(q.kind === 'truefalse' || q.answer < q.options.length).toBe(true);
      }
    }
    expect(passageFor(1, 'ms')!.lang).toBeUndefined();
  });

  it('has Malay for every label of the class lessons, booklets and «Practise again», for a teacher with a Malay screen', () => {
    const shared = Object.keys(en).filter((k) => /^(lesson|booklet|semak|teach|ujian|latihan)\./.test(k));
    expect(shared.filter((k) => !(k in ms))).toEqual([]);
  });

  it('has a second reading for each chapter, of its own, with questions that need the whole text', () => {
    for (const ch of english.chapters) {
      const p = passageFor(ch.chapter, 'en', 2)!;
      expect(p?.part, `c${ch.chapter}b`).toBe(2);
      expect(p.title.ms).not.toBe(passageFor(ch.chapter, 'en')!.title.ms);
      expect(p.ask! < p.questions.length, `c${ch.chapter}b: a repeat visit can ask others`).toBe(true);
      expect(p.questions.filter((q) => q.kind === 'choice').length, `c${ch.chapter}b`).toBeGreaterThanOrEqual(2);
      for (let seed = 1; seed <= 30; seed++) {
        const v = build(p, seeded(seed));
        for (const l of [...v.lines, ...v.questions.map((q) => q.q)]) expect([l.ja, l.my].every((x) => x && !x.includes('{')), `c${ch.chapter}b «${l.ms}»`).toBe(true);
      }
    }
  });

  it('a sentence that opens with a drawn value opens with a capital, inside a line too', () => {
    const p = passageFor(3, 'en')!;
    for (let seed = 1; seed <= 20; seed++) {
      const texts = build(p, seeded(seed)).lines.map((l) => l.ms);
      expect(texts.some((x) => /^Good evening\. [A-Z][a-z]+ tickets, please\.$/.test(x)), texts.join(' / ')).toBe(true);
    }
  });

  it('withCourse gives the course back after it', () => {
    expect(withCourse('en', () => chapterProgress(1).total)).toBe(english.chapters[0].cards.length);
    expect(course).toBe('ms');
    expect(content).toBe(contentFor('ms'));
  });
});

describe('addresses', () => {
  it('open the course they name; a Malay trainer does not move the learner', () => {
    expect(readRoute('en/sedia/1', 'ms')).toEqual({ course: 'en', route: 'sedia/1', keep: false });
    expect(readRoute('en', 'ms')).toEqual({ course: 'en', route: '', keep: false });
    expect(readRoute('ms', 'en')).toEqual({ course: 'ms', route: '', keep: false });
    expect(readRoute('sedia/1', 'en')).toEqual({ course: 'ms', route: 'sedia/1', keep: false });
    // The timed test is one per course since the English course has its own (23 Dec 2026).
    expect(readRoute('ujian/20', 'en')).toEqual({ course: 'ms', route: 'ujian/20', keep: false });
    expect(readRoute('en/guru/3/grammar', 'ms')).toEqual({ course: 'en', route: 'guru/3/grammar', keep: false });
    expect(routeIn('en', 'guru/3')).toBe('en/guru/3');
    expect(readRoute('en/ujian/20', 'ms')).toEqual({ course: 'en', route: 'ujian/20', keep: false });
    expect(readRoute('', 'en')).toEqual({ course: 'en', route: '', keep: true });
    expect(readRoute('settings', 'en')).toEqual({ course: 'en', route: 'settings', keep: true });
    for (const r of ['kala/en/now', 'banding/ms', 'silap/ms', 'jambatan']) expect(readRoute(r, 'en')).toEqual({ course: 'ms', route: r, keep: true });
  });

  it('are written for the course on screen', () => {
    for (const r of ['', 'sedia/1', 'laju', 'kala/en/now', 'settings', 'en']) expect(routeIn('ms', r)).toBe(r);
    expect(routeIn('en', '')).toBe('en');
    expect(routeIn('en', 'sedia/1')).toBe('en/sedia/1');
    expect(routeIn('en', 'ms')).toBe('ms');
    expect(routeIn('en', 'settings')).toBe('settings');
    for (const r of ['', 'sedia/1', 'rekod', 'settings']) expect(readRoute(routeIn('en', r), 'en').course).toBe('en');
  });

  it('every course is open to every learner, and Malay stays the course a new learner starts on', () => {
    // Sam, 23 Dec 2026: «Open it to students» (English); 29 Dec: «no need teacher mode lock let it be open keep this as a standing rule».
    for (const c of COURSES) expect(c.open, c.id).toBe(true);
    expect(savedCourse(defaultState(), false)).toBe('ms');
  });

  it('a learner stays on the course they were on, with teacher mode on or off', () => {
    const s = defaultState();
    for (const c of ['en', 'ja'] as const) {
      s.profile.course = c;
      for (const on of [false, true]) {
        expect(courseAvailable(c, on)).toBe(true);
        expect(savedCourse(s, on)).toBe(c);
      }
    }
  });
});

describe('strings that name the language being learnt', () => {
  const dicts: Record<string, Record<string, string>> = { en, ja, ms };
  const own = Object.keys(en).filter((k) => k.includes('@'));

  it('have a version per course in every screen language, beside the Malay one', () => {
    for (const [l, d] of Object.entries(dicts)) {
      expect(Object.keys(d).filter((k) => k.includes('@')).sort(), l).toEqual([...own].sort());
      for (const k of own) expect(d[k.split('@')[0]], `${l} ${k}`).toBeTruthy();
    }
  });

  it('show in that course only', () => {
    (globalThis as { document?: unknown }).document ??= { documentElement: {} };
    for (const l of ['en', 'ja', 'ms'] as const) {
      setLang(l);
      expect(t('app.subtitle')).toBe(dicts[l]['app.subtitle']);
      setCourse('en');
      expect(t('app.subtitle')).toBe(dicts[l]['app.subtitle@en']);
      expect([t('bacaan.true'), t('bacaan.false')]).toEqual(['True', 'False']);
      setCourse('ja');
      expect(t('app.subtitle')).toBe(dicts[l]['app.subtitle@ja']);
      setCourse('ms');
    }
    setLang('en');
  });
});

describe('links from the English course to Hanashishou', () => {
  it('«My record» opens Hanashishou\'s Level Check in the course\'s language, with the way back', () => {
    expect(levelCheckUrl('ms')).toBe('https://hanashishou.vonhatsune.workers.dev/#/check?target=ms&from=katakata&back=%23%2Frekod');
    expect(levelCheckUrl('ja')).toBe('https://hanashishou.vonhatsune.workers.dev/#/check?target=ja&from=katakata&back=%23%2Fja%2Frekod');
  });
  it('every chapter but comparing has a First steps chapter, and the way back is that chapter', () => {
    for (let n = 1; n <= 9; n++) {
      const url = firstStepsUrl(n);
      if (n === 6) expect(url).toBeNull();
      else expect(new URLSearchParams(url!.split('?')[1]).get('back')).toBe(`#/en/sedia/${n}`);
    }
    expect(firstStepsUrl(10)).toBeNull();
  });
  it('every chapter from 10 on leads to a scene that Hanashishou has, and the way back is that chapter', () => {
    const packs = hsIndex.episodes as Record<string, Record<string, unknown>>;
    expect(Object.keys(SCENES).map(Number)).toEqual(expect.arrayContaining(contentFor('en').chapters.map((c) => c.chapter).filter((n) => n >= 10)));
    for (const n of Object.keys(SCENES).map(Number)) {
      const [pack, episode] = SCENES[n].split('/');
      expect(packs[pack]?.[episode], SCENES[n]).toBeTruthy();
      const url = sceneUrl(n)!;
      expect(url).toContain(`#/play/${SCENES[n]}?target=en&`);
      expect(new URLSearchParams(url.split('?')[1]).get('back')).toBe(`#/en/sedia/${n}`);
      const ja = new URLSearchParams(sceneUrl(n, 'ja')!.split('?')[1]);
      expect([ja.get('target'), ja.get('back')]).toEqual(['ja', `#/ja/sedia/${n}`]);
    }
    expect(sceneUrl(9)).toBeNull();
    expect(sceneUrl(9, 'ja')).toBeNull();
  });
});
