// Class records, their reports and files, the way between the two apps, and student profiles (Sam, 29 Dec 2026). Names here are invented.
import 'fake-indexeddb/auto';
import { inflateRawSync } from 'node:zlib';
import { beforeEach, describe, expect, it } from 'vitest';
import * as db from '../../src/core/db';
import { addAnswer, addCovered, cleanRecords, closeRecord, isEmptyRecord, mergeRecords, newRecord, setResult, startActivity, totals, type ClassRecord } from '../../src/classrecord/format';
import { fingerprint, markOf, notCopied, withLoaded } from '../../src/classrecord/copied';
import { bundle, packRecords, readBundle, unpackRecords } from '../../src/classrecord/link';
import { classDoc, progressDoc, reportFilename } from '../../src/classrecord/report';
import { STRINGS } from '../../src/classrecord/strings';
import { toXlsx } from '../../src/classrecord/xlsx';
import { toPdf } from '../../src/classrecord/pdf';
import { buildSlides, ClassRun, optionCount, rightOption } from '../../src/core/classroom';
import { itemsOf } from '../../src/core/classitems';
import { classActivity, classAnswer, classAutoStart, classCover, classEnd, classesOf, classNow, classOn, classOnlyAnswer, classStart, coverItem, flushClassMistakes, loadClass, resetClass } from '../../src/core/classlog';
import { content } from '../../src/core/content';
import { logAnswer } from '../../src/core/mistakes';
import { currentChapter } from '../../src/core/progress';
import { buildToday } from '../../src/core/session';
import { addSlot, createSlot, loadSlots, ME, renameSlot, resetSlotsCache, setSid, sidOf, slots, slotState, switchSlot } from '../../src/core/slots';
import * as st from '../../src/core/state';
import { classesNotCopied, copyMark, loadCopy, loadCopyMark, makeCopy, noteCopied, readCopy } from '../../src/core/studentscopy';
import { studentProgress } from '../../src/core/studentreport';

const MIN = 60_000;
const T0 = Date.UTC(2026, 11, 26, 2, 0);
function sample(): ClassRecord {
  const r = newRecord({ app: 'katakata', lang: 'ms', sid: 'p1' }, T0);
  startActivity(r, { kind: 'words', ref: 'ms:1:words', title: { en: 'Words', ja: '単語', ms: 'Perkataan' }, chapter: 1, topic: { en: 'Greetings', ja: 'あいさつ', ms: 'Sapaan' } }, T0);
  addCovered(r, { id: 'a', type: 'word', text: 'buku', meaning: { en: 'book', ja: '本' } }, T0 + MIN);
  addAnswer(r, { id: 'a', ok: false, text: 'buku', meaning: { en: 'book', ja: '本' }, answer: 'meja' }, T0 + 2 * MIN);
  addAnswer(r, { id: 'b', ok: true, text: 'pen' }, T0 + 3 * MIN);
  startActivity(r, { kind: 'exam', ref: 'ujian', title: 'Test' }, T0 + 5 * MIN);
  setResult(r, { right: 7, total: 10 }, T0 + 9 * MIN);
  closeRecord(r, T0 + 10 * MIN);
  return r;
}

describe('a class record', () => {
  it('adds up what was asked, right, covered and missed', () => {
    const r = sample();
    const t = totals([r]);
    expect([t.asked, t.right, t.words.length, t.mistakes.length]).toEqual([2, 1, 1, 1]);
    expect(t.mistakes[0]).toMatchObject({ id: 'a', right: 'buku', answers: ['meja'], times: 1 });
    expect(r.minutes).toBe(10);
  });
  it('a mistake put right later in the class is marked so', () => {
    const r = newRecord({ app: 'katakata', lang: 'ms', sid: 'p' }, T0);
    startActivity(r, { kind: 'drill', ref: 'x', title: 'x' }, T0);
    addAnswer(r, { id: 'a', ok: false, text: 'a', answer: null }, T0 + 1000);
    addAnswer(r, { id: 'a', ok: true, text: 'a' }, T0 + 2000);
    expect(r.activities[0].mistakes[0].fixed).toBe(true);
  });
  it('a page only looked at for a moment is left out, and a class with nothing in it is empty', () => {
    const r = newRecord({ app: 'katakata', lang: 'ms', sid: 'p' }, T0);
    startActivity(r, { kind: 'drill', ref: 'x', title: 'x' }, T0);
    addCovered(r, { id: 'x', type: 'point', text: 'x' }, T0);
    startActivity(r, { kind: 'drill', ref: 'y', title: 'y' }, T0 + 3000);
    closeRecord(r, T0 + 6000);
    expect(isEmptyRecord(r)).toBe(true);
  });
  it('records from outside are checked, and the same class twice is one', () => {
    const r = sample();
    expect(cleanRecords([r, { nonsense: 1 }, null, 'x'])).toHaveLength(1);
    expect(mergeRecords([r], [JSON.parse(JSON.stringify(r))])).toHaveLength(1);
  });
});

describe('from one app to the other', () => {
  it('a class goes in a link and comes out the same, without a name', async () => {
    const r = sample();
    const packed = await packRecords([r]);
    expect(packed).toMatch(/^[\w-]+$/);
    expect(await unpackRecords(packed)).toEqual(cleanRecords([r]));
    expect(JSON.stringify(r)).not.toMatch(/student|name/i);
    expect(readBundle(JSON.stringify(bundle([r])))).toHaveLength(1);
  });
  it('anything else gives nothing', async () => {
    for (const x of ['', 'zzzz', 'j', 'q123', 'z' + 'A'.repeat(50)]) expect(await unpackRecords(x)).toEqual([]);
    expect(readBundle('{"kind":"other","records":[]}')).toEqual([]);
  });
});

/** The files of a stored or deflated zip, by name. */
function unzip(u: Uint8Array): Record<string, string> {
  const v = new DataView(u.buffer, u.byteOffset, u.byteLength);
  const out: Record<string, string> = {};
  let at = 0;
  while (v.getUint32(at, true) === 0x04034b50) {
    const [how, size, n, x] = [v.getUint16(at + 8, true), v.getUint32(at + 18, true), v.getUint16(at + 26, true), v.getUint16(at + 28, true)];
    const name = new TextDecoder().decode(u.subarray(at + 30, at + 30 + n));
    const body = u.subarray(at + 30 + n + x, at + 30 + n + x + size);
    out[name] = new TextDecoder().decode(how === 8 ? inflateRawSync(body) : body);
    at += 30 + n + x + size;
  }
  return out;
}

describe('the reports', () => {
  const doc = (detail: boolean, lang: 'en' | 'ja' | 'ms' = 'en') => classDoc({ record: { ...sample(), note: 'Good work', next: 'Chapter 2' }, student: 'Test Student', lang, detail });
  it('brief and detailed say the same totals; detailed lists more', () => {
    const b = JSON.stringify(doc(false));
    const d = JSON.stringify(doc(true));
    for (const s of [b, d]) for (const x of ['Good work', 'Chapter 2', '1 of 2 (50%)', 'buku', 'meja', '7/10']) expect(s).toContain(x);
    expect(d.length).toBeGreaterThan(b.length);
  });
  it('every string is there in the three languages, with the same blanks', () => {
    for (const [k, row] of Object.entries(STRINGS)) {
      const blanks = row.map((x) => (x.match(/\{\w+\}/g) ?? []).sort().join());
      expect(row.every((x) => x.length > 0), k).toBe(true);
      expect(new Set(blanks).size, k).toBe(1);
    }
  });
  it('Excel: a sheet a table in the detailed file, no document properties, and no formula from what a student typed', () => {
    const r = sample();
    r.activities[0].mistakes[0].answers = ['=1+1'];
    const files = unzip(toXlsx(classDoc({ record: r, student: '=cmd()', lang: 'en', detail: true }), true));
    expect(Object.keys(files).some((f) => f.startsWith('docProps'))).toBe(false);
    const all = Object.values(files).join('');
    expect(all).not.toMatch(/<f>|creator|lastModifiedBy|<Application/i);
    expect(all).toContain('=1+1');
    expect(Object.keys(files).filter((f) => f.startsWith('xl/worksheets/')).length).toBeGreaterThan(1);
  });
  it('PDF: starts and ends as one, with no document information', async () => {
    const raster = (() => ({ w: 8, h: 8, bits: new Uint8Array(8), width: 1 })) as unknown as Parameters<typeof toPdf>[1];
    const pdf = new TextDecoder('latin1').decode(await toPdf(doc(true), raster, async () => null));
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdf).not.toMatch(/\/Info|\/Producer|\/Creator|\/Author|\/Metadata/);
  });
  it('a progress report with no class yet says so', () => {
    expect(JSON.stringify(progressDoc({ student: 'X', lang: 'en', detail: false, now: T0, facts: [], levels: [], mistakes: [], next: [], classes: [] }))).toContain('No class recorded yet');
    expect(reportFilename('class-report', 'Ana', new Date(2026, 11, 5).toISOString(), 'pdf')).toBe('class-report_Ana_2026-12-05.pdf');
  });
});

async function fresh(): Promise<void> {
  resetClass();
  resetSlotsCache();
  await Promise.all(['slots', 'autosaves', 'class:open', `classes:${ME}`].map((k) => db.del(k)));
  await st.replaceState(st.defaultState());
  st.state.profile.onboarded = true;
  await st.saveNow();
  await loadSlots();
}
const card = content.chapters[0].cards[0];

describe('recording a class (Kata-Kata)', () => {
  beforeEach(fresh);

  it('with no class on, the calls do nothing', async () => {
    classActivity({ kind: 'words', ref: 'x', title: 'x' });
    classAnswer({ id: 'a', ok: false, text: 'a' });
    classCover({ id: 'a', type: 'word', text: 'a' });
    classOnlyAnswer(false, { id: card.id, game: 'laju', answer: 'x', right: 'y' });
    expect(classOn()).toBe(false);
    expect(st.state.mistakes.log).toHaveLength(0);
    expect(await classEnd()).toBeNull();
  });

  it('a lesson records itself only when a student is in use', async () => {
    classAutoStart();
    expect(classOn()).toBe(false);
    const a = await createSlot('Student A', 'ms', 3);
    await switchSlot(a.id);
    classAutoStart();
    expect(classNow()?.slot).toBe(a.id);
  });

  it('keeps what was covered, asked and missed, and a miss joins the student’s own review', async () => {
    const a = await createSlot('Student A', 'ms');
    await switchSlot(a.id);
    classStart();
    classActivity({ kind: 'words', ref: 'w', title: 'w' });
    coverItem(card.id);
    classOnlyAnswer(false, { id: card.id, game: 'laju', answer: 'x', right: 'y' });
    classOnlyAnswer(true, { id: content.chapters[0].cards[1].id, game: 'laju', answer: 'y', right: 'y' });
    expect(Object.keys(st.state.srs)).toHaveLength(1);
    expect(st.state.mistakes.log).toHaveLength(1);
    // Ordinary practice in the class is noted once, by the mistake log.
    logAnswer(false, { id: card.id, game: 'kad-mc', answer: 'z', right: 'y' });
    const done = await classEnd();
    expect(done?.slot).toBe(a.id);
    const t = totals(await classesOf(a.id));
    expect([t.asked, t.right, t.words.length]).toEqual([3, 1, 1]);
    expect(await classesOf(ME)).toHaveLength(0);
  });

  it('a class run plays on a copy: its misses reach the student when it ends', async () => {
    const a = await createSlot('Student A', 'ms');
    await switchSlot(a.id);
    classStart();
    st.beginClassRun();
    classOnlyAnswer(false, { id: card.id, game: 'laju', answer: 'x', right: 'y' });
    st.endClassRun();
    expect(st.state.mistakes.log).toHaveLength(0);
    flushClassMistakes();
    expect(st.state.mistakes.log).toHaveLength(1);
  });

  it('on the device’s own profile a class is kept, and the learner is left alone', async () => {
    classStart();
    classActivity({ kind: 'words', ref: 'w', title: 'w' });
    classOnlyAnswer(false, { id: card.id, game: 'laju', answer: 'x', right: 'y' });
    await classEnd();
    expect(await classesOf(ME)).toHaveLength(1);
    expect(st.state.mistakes.log).toHaveLength(0);
  });

  it('a reload carries the class on; one nobody ended closes where it stopped', async () => {
    classStart(T0);
    classActivity({ kind: 'words', ref: 'w', title: 'w' });
    classAnswer({ id: 'a', ok: true, text: 'a' });
    await new Promise((r) => setTimeout(r, 450));
    resetClass();
    await loadClass(Date.now() + MIN);
    expect(classOn()).toBe(true);
    resetClass();
    await loadClass(Date.now() + 100 * MIN);
    expect(classOn()).toBe(false);
    expect(await classesOf(ME)).toHaveLength(1);
  });

  it('every kind of slide with an answer gives an item', () => {
    const runs = [
      buildSlides({ kind: 'chapter', chapter: 4 }, 'laju', 'n10'),
      buildSlides({ kind: 'chapter', chapter: 4 }, 'dialogue', 'n10'),
      buildSlides({ kind: 'chapter', chapter: 4 }, 'frames', 'n10'),
      buildSlides({ kind: 'nombor', part: 'masa' }, 'nombor', 'n10'),
      buildSlides({ kind: 'kala', lang: 'ms', part: 'sudah' }, 'kala', 'n10'),
      buildSlides({ kind: 'sifat', lang: 'ms', part: 'warna' }, 'sifat', 'n10'),
    ];
    for (const slides of runs) {
      expect(slides.length).toBeGreaterThan(0);
      const run = new ClassRun(slides);
      for (; !run.done; run.index++) {
        const s = run.slide!;
        if (!optionCount(s)) continue;
        expect(itemsOf(s, null, [])).toBeNull();
        const right = rightOption(s);
        if (right === null || right === undefined) continue;
        const it = itemsOf(s, right, []);
        if (it) expect(it.ok && it.entry.id.length > 3 && it.entry.right.length > 0, s.kind).toBe(true);
      }
    }
  });
});

describe('student profiles', () => {
  beforeEach(fresh);

  it('a device with an old save keeps its learner as it was, and it is «me»', async () => {
    const old = JSON.parse(JSON.stringify(st.defaultState()));
    old.profile = { name: 'Owner', onboarded: true };
    old.srs[card.id] = { ease: 2.5, interval: 6, reps: 2, due: 1, lapses: 0, last: 1 };
    await db.set('state', old);
    await db.del('slots');
    resetSlotsCache();
    await st.loadState();
    await loadSlots();
    expect(slots().active).toBe(ME);
    expect(st.state.srs[card.id]).toEqual(old.srs[card.id]);
    expect(st.state.profile.name).toBe('Owner');
  });

  it('a new student starts at their chapter and in their language, and nobody else changes', async () => {
    st.state.srs[card.id] = { ease: 2.5, interval: 6, reps: 2, due: 1, lapses: 0, last: 1 } as never;
    await st.saveNow();
    const before = JSON.stringify(st.state.srs);
    const a = await createSlot('Student A', 'ms', 6);
    const b = await createSlot('Student B', 'en');
    await switchSlot(a.id);
    expect(currentChapter(st.state)).toBe(6);
    expect(buildToday().steps.some((x) => 'cardId' in x && content.cards.get(x.cardId)?.chapter === 6)).toBe(true);
    await switchSlot(b.id);
    expect(st.state.profile.course).toBe('en');
    expect(st.state.srs).toEqual({});
    await switchSlot(ME);
    expect(JSON.stringify(st.state.srs)).toBe(before);
  });

  it('a switch cut short is carried through at the next start', async () => {
    const a = await createSlot('Student A', 'ms');
    await switchSlot(a.id);
    st.state.srs[card.id] = { ease: 2.5, interval: 1, reps: 1, due: 1, lapses: 0, last: 1 } as never;
    await switchSlot(ME);
    // As if the tab had closed after both learners were saved and before the student was in.
    await db.set('slots', { ...JSON.parse(JSON.stringify(slots())), going: a.id });
    resetSlotsCache();
    await st.loadState();
    await loadSlots();
    expect(slots().active).toBe(a.id);
    expect(st.state.srs[card.id]).toBeTruthy();
    expect((await slotState(ME))?.srs).toEqual({});
  });

  it('a name can change, and the student id stays with one student', async () => {
    const a = await createSlot('Student A', 'ms');
    const b = await createSlot('Student B', 'ms');
    await renameSlot(a.id, 'Student C');
    expect((await slotState(a.id))?.profile.name).toBe('Student C');
    const sid = await sidOf(a.id);
    expect(await sidOf(a.id)).toBe(sid);
    await setSid(b.id, sid);
    expect(slots().list.filter((x) => x.sid === sid).map((x) => x.id)).toEqual([b.id]);
  });

  it('a copy of all students comes back on an empty device, and twice changes nothing', async () => {
    const a = await createSlot('Student A', 'ms', 4);
    await switchSlot(a.id);
    classStart();
    classActivity({ kind: 'words', ref: 'w', title: 'w' });
    classOnlyAnswer(false, { id: card.id, game: 'laju', answer: 'x', right: 'y' });
    await classEnd();
    const text = JSON.stringify(await makeCopy());
    await fresh();
    await db.del(`classes:${a.id}`);
    const c = readCopy(text)!;
    expect(await loadCopy(c)).toBe(2);
    expect(await loadCopy(readCopy(text)!)).toBe(2);
    expect(slots().list.map((x) => x.name)).toContain('Student A');
    expect(slots().list).toHaveLength(2);
    expect(await classesOf(a.id)).toHaveLength(1);
    expect((await slotState(a.id))?.srs[card.id]).toBeTruthy();
    expect(readCopy('{"kind":"x"}')).toBeNull();
  });

  it('the progress report is made of the student’s own progress', async () => {
    const s = st.defaultState();
    s.srs[card.id] = { ease: 2.5, interval: 30, reps: 4, due: 1, lapses: 0, last: 1 } as never;
    const m = await addSlot({ ...s, profile: { name: 'Student A', onboarded: true } });
    for (const lang of ['en', 'ja', 'ms'] as const) {
      const d = JSON.stringify(studentProgress({ state: (await slotState(m.id))!, name: m.name, lang, detail: true, classes: [sample()] }));
      expect(d).toContain('buku');
      expect(d).not.toMatch(/undefined|\{\w\}|🔥|⚡/u);
    }
  });
});

describe('a quick class (Kelas kilat)', () => {
  beforeEach(async () => {
    resetClass();
    resetSlotsCache();
    await loadSlots();
  });
  it('its mixed sets and speaking cards are in the record, by what they are and not by the words they hold', async () => {
    const { classRunActivity, classSlide, classTalkCard, classTalkMark } = await import('../../src/views/classlog');
    const [w1, w2] = [...content.cards.keys()];
    const frame = [...content.frames.keys()][0];
    classStart(T0);
    classRunActivity({ kind: 'mix', words: [w1, w2] }, 'say');
    classSlide({ kind: 'say', cardId: w1 });
    classTalkCard('own', () => 'Say your own', { frame });
    classTalkMark({ frame }, false);
    classTalkMark({ words: [w1, w2] }, false); // says nothing of one word
    const r = (await classEnd(T0 + 5 * MIN))!.record;
    expect(r.activities.map((a) => [a.kind, a.ref])).toEqual([['words', 'ms:mix:say'], ['talk', 'ms:kilat:own']]);
    expect(r.activities[0].covered).toMatchObject([{ id: w1, type: 'word' }]);
    expect(r.activities[1]).toMatchObject({ asked: 1, right: 0, mistakes: [{ id: frame }] });
  });
});

describe('the reminder to save a copy', () => {
  const rec = (id: string, app: ClassRecord['app'] = 'katakata', note?: string): ClassRecord => ({ ...newRecord({ app, lang: 'ms', sid: 'p1' }, T0), id, ...(note ? { note } : {}) });
  it('counts the classes of this app that no copy holds as they are now', () => {
    const mark = markOf([{ id: 'a', classes: [rec('1'), rec('2')] }], '2026-12-30T00:00:00.000Z');
    expect(notCopied(undefined, [{ id: 'a', classes: [rec('1'), rec('x', 'hanashishou')] }], 'katakata')).toBe(1);
    expect(notCopied(mark, [{ id: 'a', classes: [rec('1'), rec('2')] }], 'katakata')).toBe(0);
    expect(notCopied(mark, [{ id: 'a', classes: [rec('1', 'katakata', 'A note'), rec('2'), rec('3')] }], 'katakata')).toBe(2);
  });
  it('knows a class again whatever the order of its fields, and one loaded from a file', () => {
    const r = rec('1', 'katakata', 'A note');
    const turned = Object.fromEntries(Object.entries(r).reverse()) as unknown as ClassRecord;
    expect(fingerprint(turned)).toBe(fingerprint(r));
    expect(notCopied(withLoaded(undefined, [{ id: 'a', classes: [turned] }]), [{ id: 'a', classes: [r] }], 'katakata')).toBe(0);
  });
  it('shows after a class with a student, goes with a saved copy, and comes back with a new note; without students there is none', async () => {
    await db.del('slots');
    await db.del('students-copied');
    resetSlotsCache();
    await loadSlots();
    await loadCopyMark();
    await db.set(`classes:${ME}`, [rec('me')]);
    expect(await classesNotCopied()).toBe(0);
    const a = await createSlot('Student A', 'ms', 1);
    await db.set(`classes:${ME}`, []);
    await db.set(`classes:${a.id}`, [rec('1')]);
    expect(await classesNotCopied()).toBe(1);
    const copy = await makeCopy();
    expect(await classesNotCopied()).toBe(1); // made is not saved
    await noteCopied(copy);
    expect(await classesNotCopied()).toBe(0);
    await loadCopyMark(); // a reload
    expect([await classesNotCopied(), copyMark()?.at]).toEqual([0, copy.savedAt]);
    await db.set(`classes:${a.id}`, [rec('1', 'katakata', 'More')]);
    expect(await classesNotCopied()).toBe(1);
    // Loaded on another device: what came from the file is in a file.
    await Promise.all(['slots', 'students-copied', `classes:${a.id}`].map((k) => db.del(k)));
    resetSlotsCache();
    await loadSlots();
    await loadCopyMark();
    await loadCopy(readCopy(JSON.stringify(copy))!);
    expect((await classesOf(a.id)).length).toBe(1);
    expect(await classesNotCopied()).toBe(0);
  });
});
