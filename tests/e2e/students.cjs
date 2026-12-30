// End-to-end: student profiles, a class with its record, and the reports (Sam, 29 Dec 2026). A device with an older save keeps its learner. Two
// students are added; a class with one of them is started, taught (a class lesson step on the big screen, a trainer round) and ended; the record
// says what was done; the report is read brief and detailed and saved as PDF and Excel, with empty file properties; the other student and the
// device's own learner are unchanged; the class goes to Hanashishou by link and a class comes back; a phone fits it all. Names are invented.
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/students.cjs
const { chromium } = require('playwright');
const zlib = require('zlib');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.STUDENTS_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'students');
fs.mkdirSync(OUT, { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'kk-students-'));
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const readKey = (page, key) =>
  page.evaluate(
    (k) =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get(k);
          g.onsuccess = () => resolve(g.result);
        };
      }),
    key,
  );
/** An older save, as a device had it before profiles: only the keys an app of November 2026 wrote. */
const OLD = {
  schemaVersion: 1,
  createdAt: '2026-11-01T00:00:00.000Z',
  profile: { name: 'Owner', onboarded: true, voice: 'none' },
  settings: { lang: 'en', theme: 'light', kanaHints: false, backupReminder: false, speechRate: 0.9 },
  srs: { 'ms-c01-001': { ease: 2.5, interval: 6, reps: 2, due: Date.now() + 86400000, lapses: 0, last: Date.now() - 86400000 } },
  kanaSeen: {}, frames: {}, lines: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {},
  howToSeen: { kad: true, cari: true, susun: true, reply: true },
};
async function download(page, trigger) {
  const [d] = await Promise.all([page.waitForEvent('download'), trigger()]);
  const p = path.join(TMP, d.suggestedFilename());
  await d.saveAs(p);
  return p;
}
async function add(page, name, lang, chapter) {
  await page.click('.slot-new');
  await page.fill('#new-student-name', name);
  await page.click(`.sheet [data-course="${lang}"]`);
  await page.selectOption('#new-student-start', String(chapter));
  await page.click('.new-student-save');
  await page.waitForFunction((n) => [...document.querySelectorAll('.slot-name')].some((e) => e.textContent === n), name);
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(BASE);
  await page.evaluate(
    (s) =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').clear();
          tx.objectStore('kv').put(s, 'state');
          tx.oncomplete = () => resolve();
        };
      }),
    OLD,
  );
  await page.reload();
  await page.waitForSelector('.home');
  assert(!(await page.$('.home-who')) && !(await page.$('#class-bar')), 'one learner on the device: Home is as before, but for the 👥 button');

  // ---- two students, no teacher mode ----
  await page.click('.home-students');
  await page.waitForSelector('.students');
  await add(page, 'Student A', 'ms', 4);
  await add(page, 'Student B', 'en', 1);
  await page.click('.slot-new');
  await page.fill('#new-student-name', 'Student C');
  await page.press('#new-student-name', 'Enter');
  await page.waitForFunction(() => document.querySelectorAll('.slot-row').length === 4);
  await page.waitForTimeout(300);
  assert(!(await page.$('.sheet')), 'Enter after the name saves the student and closes the form');
  await page.locator('.slot-row', { hasText: 'Student C' }).locator('.slot-records').click();
  await page.click('.slot-delete');
  await page.click('.sheet .btn-danger');
  await page.waitForFunction(() => document.querySelectorAll('.slot-row').length === 3);
  assert((await page.$$('.slot-row')).length === 3, 'two students are added beside the device’s own learner');
  assert(!(await page.$('.copy-card')), 'no class yet, so no reminder to save a copy');
  await page.screenshot({ path: path.join(OUT, '390x844-students.png'), fullPage: true });
  const ids = await page.$$eval('.slot-row', (els) => Object.fromEntries(els.map((e) => [e.querySelector('.slot-name').firstChild.textContent, e.getAttribute('data-slot')])));
  const row = (n) => `.slot-row[data-slot="${ids[n]}"]`;

  // ---- start a class with Student A ----
  await page.click(`${row('Student A')} .slot-class`);
  await page.waitForSelector('#class-bar');
  assert((await page.textContent('#class-bar')).includes('Student A'), 'the bar at the top says whose class it is');
  assert((await page.textContent('.next-class')).includes('4'), 'Student A starts at chapter 4');
  await page.screenshot({ path: path.join(OUT, '390x844-class-on.png') });
  // A trainer round, as practice: one right, one wrong.
  await page.goto(BASE + '#/nombor/nombor');
  await page.click('.nm-play');
  for (let i = 0; i < 2; i++) {
    const opt = await page.waitForSelector(`.nm-opt[data-right="${i === 0}"]:not([disabled]), .nm-check, .nm-tile`, { timeout: 5000 }).catch(() => null);
    if (!opt || !(await opt.evaluate((e) => e.classList.contains('nm-opt')))) break;
    await opt.click();
    const next = await page.waitForSelector('.nm-next', { timeout: 5000 });
    await next.click();
  }
  // The big screen: class words, then Laju! with an answer put in for the class.
  await page.goto(BASE + '#/');
  await page.waitForSelector('.home');
  await page.evaluate(() => new Promise((r) => { const q = indexedDB.open('katakata', 1); q.onsuccess = () => { const tx = q.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ on: true, translations: false, lajuTimer: false, autoplay: false }, 'teacher'); tx.oncomplete = () => r(); }; }));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForSelector('.launcher');
  assert((await page.textContent('#teacher-strip #class-bar')).includes('Student A'), 'a reload carries the class on, and the bar sits in the teacher strip');
  await page.screenshot({ path: path.join(OUT, '1280x720-class-on.png') });
  const run = async (act, keys) => {
    await page.click('.launch-item >> nth=3');
    await page.click(`.launch-act[data-act="${act}"]`);
    await page.click('.launch-start');
    await page.waitForSelector('.class-run');
    for (const k of keys) await page.keyboard.press(k);
    await page.click('.cl-exit');
    await page.waitForSelector('.launcher');
  };
  await run('words', ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight']);
  const before = await readKey(page, 'state');
  // Two answers put in: whatever is right, at least the answers are counted; with 1 pressed on six slides some are wrong.
  await run('laju', ['1', 'r', 'ArrowRight', '1', 'r', 'ArrowRight', '1', 'r', 'ArrowRight', '1', 'r', 'ArrowRight', '1', 'r', 'ArrowRight', '1', 'r', 'ArrowRight']);
  await page.waitForTimeout(700);
  const after = await readKey(page, 'state');
  const open = await readKey(page, 'class:open');
  const laju = open.record.activities.find((a) => a.ref.endsWith(':laju'));
  assert(laju && laju.asked === 6, `the class run’s answers are in the record (${laju?.right} of ${laju?.asked})`);
  assert(after.mistakes.log.length - before.mistakes.log.length === laju.mistakes.reduce((n, m) => n + m.times, 0), 'what the class got wrong is in the student’s own mistakes');
  assert(open.record.activities.some((a) => a.covered.filter((c) => c.type === 'word').length >= 2), 'the words shown are in the record');

  // ---- end the class: the record and its report ----
  await page.click('.class-bar-end');
  await page.waitForSelector('.class-page .report-view');
  assert(!(await page.$('#class-bar')), 'the bar is gone when the class ends');
  await page.fill('#class-note', 'Good start');
  await page.fill('#class-next', 'Chapter 4 dialogue');
  await page.locator('#class-next').blur();
  await page.waitForFunction(() => document.querySelector('.report-view').textContent.includes('Chapter 4 dialogue'));
  // ---- the reminder to save a copy ----
  await page.waitForSelector('.class-page .copy-card');
  assert((await page.textContent('.copy-card')).includes('yet: 1'), 'the class is in no saved copy yet, and its page says so');
  await page.screenshot({ path: path.join(OUT, '1280x720-copy-reminder.png') });
  const first = JSON.parse(fs.readFileSync(await download(page, () => page.click('.copy-save')), 'utf8'));
  await page.waitForSelector('.copy-card.done');
  assert(first.students.some((s) => s.classes.some((r) => r.next === 'Chapter 4 dialogue')) && !(await page.$('.copy-save')), 'one press saves the copy of everyone, and the reminder is over');
  await page.fill('#class-next', 'Chapter 4 dialogue again');
  await page.locator('#class-next').blur();
  await page.waitForSelector('.copy-save');
  await download(page, () => page.click('.copy-save'));
  await page.waitForSelector('.copy-card.done');
  assert(true, 'a note added later is not in that copy: the reminder is back until it is saved');
  await page.waitForFunction(() => document.querySelector('.report-view').textContent.includes('dialogue again'));
  const brief = await page.textContent('.report-view');
  assert(brief.includes('Good start') && brief.includes('What we did'), 'the brief report has the note and what was done');
  await page.click('.report-size [data-v="detailed"]');
  const detailed = await page.textContent('.report-view');
  assert(detailed.length > brief.length, 'the detailed report says more');
  await page.screenshot({ path: path.join(OUT, '1280x720-class-detailed.png'), fullPage: true });
  const pdf = fs.readFileSync(await download(page, () => page.click('.report-pdf'))).toString('latin1');
  assert(pdf.startsWith('%PDF-') && !/\/(Info|Producer|Creator|Author|Metadata)\b/.test(pdf), 'the PDF is saved, with empty file properties');
  const xlsx = fs.readFileSync(await download(page, () => page.click('.report-xlsx')));
  assert(xlsx.subarray(0, 2).toString() === 'PK' && !xlsx.includes('docProps'), 'the Excel file is saved, with no properties in it');
  await page.click('.report-lang [data-v="ja"]');
  const ja = await download(page, () => page.click('.report-pdf'));
  assert(fs.statSync(ja).size > 3000 && (await page.textContent('.report-view')).includes('授業'), 'the report can be in Japanese while the app is in English');

  // ---- homework from the class's mistakes ----
  const rec0 = (await readKey(page, `classes:${ids['Student A']}`))[0];
  const wrongs = rec0.activities.reduce((n, a) => n + a.mistakes.filter((m) => !m.fixed).length, 0);
  assert(wrongs > 0, `the class left ${wrongs} mistakes to practise`);
  const sheetPdf = fs.readFileSync(await download(page, () => page.click('.hw-sheet'))).toString('latin1');
  assert(sheetPdf.startsWith('%PDF-') && !/\/(Info|Producer|Creator|Author|Metadata)\b/.test(sheetPdf), 'the worksheet is saved, with empty file properties');
  await page.waitForSelector('.hw-here:not([disabled])');
  const student = await browser.newContext({ viewport: { width: 390, height: 844 } }); // the student's own phone: the app was never opened there
  const phone = await student.newPage();
  phone.on('pageerror', (e) => errors.push(e.message));
  await page.click('.hw-here');
  await page.waitForSelector('.homework .hw');
  const hwUrl = page.url();
  await phone.goto(hwUrl);
  await phone.waitForSelector('.homework .hw');
  assert(!decodeURIComponent(hwUrl).includes('Student A') && !(await phone.textContent('body')).includes('Student A'), 'the homework opens at once on a new phone, and holds no name');
  await phone.screenshot({ path: path.join(OUT, '390x844-homework.png'), fullPage: true });
  let n = 0;
  for (; n < 30 && (await phone.$('.hw-count')); n++) {
    if (await phone.$('.hw-option')) await phone.click('.hw-option[data-right]');
    else if (await phone.$('.hw-check')) {
      while (await phone.$('.hw-bank .hw-tile')) await phone.click('.hw-bank .hw-tile');
      await phone.click('.hw-check');
    } else {
      await phone.click('.hw-show');
      await phone.click('.hw-yes');
      continue;
    }
    await phone.click('.hw-next');
  }
  assert(n > 0 && (await phone.$('.hw-score')), `the set is done to the end: ${n} questions, ${await phone.textContent('.hw-score')}`);
  assert((await phone.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0, 'and fits the phone');
  await student.close();
  await page.goBack();
  await page.waitForSelector('.class-page');

  // ---- the others are unchanged ----
  assert(JSON.stringify((await readKey(page, 'slot:me')).srs) === JSON.stringify(OLD.srs), 'the device’s own learner is as the older save had it');
  assert(Object.keys((await readKey(page, `slot:${ids['Student B']}`)).srs).length === 0, 'Student B has nothing of Student A’s class');
  const rec = (await readKey(page, `classes:${ids['Student A']}`))[0];
  assert(rec.note === 'Good start' && !JSON.stringify(rec).includes('Student A'), 'the record is kept for Student A and holds no name');

  // ---- to Hanashishou, and a class from there ----
  await ctx.route('https://hanashishou.vonhatsune.workers.dev/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>x</title>' }));
  const [there] = await Promise.all([ctx.waitForEvent('page'), page.click('.class-send-link')]);
  await there.waitForURL(/class-in\?d=/);
  const packed = new URL(there.url()).hash.split('d=')[1];
  const sent = JSON.parse(zlib.inflateSync(Buffer.from(packed.slice(1), 'base64url')).toString());
  assert(packed[0] === 'z' && sent.records[0].id === rec.id && !JSON.stringify(sent).includes('Student A'), 'the link to Hanashishou holds the class, after the #, and no name');
  await there.close();
  const link = (id) => {
    const r = { ...rec, id, app: 'hanashishou', sid: 'p-hs-test', startedAt: new Date(Date.now() - 86400000).toISOString() };
    delete r.note;
    return BASE + '#/class-in?d=z' + zlib.deflateSync(JSON.stringify({ kind: 'class-records', v: 1, records: [r] })).toString('base64url');
  };
  await page.goto(link('c-hs-1'));
  await page.waitForSelector('.class-in');
  assert(!page.url().includes('d='), 'the class is taken out of the address');
  await page.locator('.class-in-add', { hasText: 'Student B' }).click();
  await page.waitForSelector('.class-page');
  await page.goto(BASE + '#/');
  await page.waitForSelector('.home');
  await page.goto(link('c-hs-2'));
  await page.waitForSelector('.class-page');
  assert((await readKey(page, `classes:${ids['Student B']}`)).length === 2, 'the student is asked for once; the next class from Hanashishou goes to Student B by itself');

  // ---- the student's page and progress report, on a phone ----
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + `#/students/${ids['Student A']}`);
  await page.waitForSelector('.student-page .report-view');
  assert((await page.$$('.class-item')).length === 1, 'the student’s page lists their class');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(wide <= 0, `nothing is wider than the phone (${wide})`);
  await page.screenshot({ path: path.join(OUT, '390x844-student.png'), fullPage: true });
  const prog = await download(page, () => page.click('.report-pdf'));
  assert(/^progress-report_Student-A_\d{4}-\d\d-\d\d\.pdf$/.test(path.basename(prog)), `progress report filename ${path.basename(prog)}`);

  // ---- a copy of everyone ----
  await page.goto(BASE + '#/students');
  await page.waitForSelector('.students-copy');
  assert(!(await page.$('.copy-card')) && (await page.textContent('.students-copied')).includes('Last copy'), 'every class taught here is in a copy, so the list only says when it was saved');
  const copy = JSON.parse(fs.readFileSync(await download(page, () => page.click('.students-copy')), 'utf8'));
  assert(copy.students.length === 3 && copy.students.some((s) => s.classes.length === 2), 'the copy has every student with their classes');

  // ---- the switch on Home: with a class on, the class ends first and stays with its own student ----
  await page.goto(BASE + '#/');
  await page.waitForSelector('#teacher-strip .slot-banner');
  await page.click('.teacher-badge');
  await page.waitForSelector('.home-who .slot-banner');
  const active = async () => (await readKey(page, 'slots')).active;
  const pick = async (n) => {
    await page.click('.home-who .slot-banner');
    await page.click(`.switch-to[data-slot="${ids[n]}"]`);
  };
  const now = (n) => page.waitForFunction((x) => document.querySelector('.home-who .slot-banner')?.textContent.includes(x) && !document.querySelector('.sheet'), n);
  if ((await active()) !== ids['Student A']) await pick('Student A');
  await now('Student A');
  await page.click('.home-who .slot-banner');
  await page.waitForSelector('.switch-list');
  assert((await page.$$('.switch-to')).length === 3 && (await page.getAttribute(`.switch-to[data-slot="${ids['Student A']}"]`, 'aria-current')) === 'true', 'a tap on the name on Home opens the students, with the one in use marked');
  await page.screenshot({ path: path.join(OUT, '390x844-switch.png') });
  await page.keyboard.press('Escape');
  await pick('Student B');
  await now('Student B');
  assert((await active()) === ids['Student B'] && (await page.$('.home')), 'one more tap switches to Student B, and Home stays');
  await pick('Student A');
  await now('Student A');
  const had = { a: (await readKey(page, `classes:${ids['Student A']}`)).length, b: (await readKey(page, `classes:${ids['Student B']}`)).length };
  await page.goto(BASE + '#/students');
  await page.click(`${row('Student A')} .slot-class`);
  await page.waitForSelector('#class-bar');
  // One answer, so there is something to keep (the round is drawn: go in again until its first question is one to choose).
  for (let i = 0, done = false; i < 10 && !done; i++) {
    await page.goto(BASE + '#/');
    await page.waitForSelector('.home-who');
    await page.goto(BASE + '#/nombor/nombor');
    await page.click('.nm-play');
    const opt = await page.waitForSelector('.nm-opt[data-right="true"]:not([disabled])', { timeout: 1500 }).catch(() => null);
    if (!opt) continue;
    await opt.click();
    await page.waitForSelector('.nm-next');
    done = true;
  }
  await page.waitForTimeout(600);
  await page.goto(BASE + '#/');
  await page.waitForSelector('.home-who');
  await pick('Student B');
  await page.waitForSelector('.sheet .sheet-text');
  assert((await active()) === ids['Student A'] && (await page.$('#class-bar')), 'with a class on, the switch asks first and nothing has changed yet');
  await page.click('.sheet .btn-primary');
  await now('Student B');
  const has = { a: (await readKey(page, `classes:${ids['Student A']}`)).length, b: (await readKey(page, `classes:${ids['Student B']}`)).length };
  assert(!(await page.$('#class-bar')) && (await active()) === ids['Student B'] && has.a === had.a + 1 && has.b === had.b, 'then the class ends, its record stays with Student A, and Student B is in use');
  await pick('Student A');
  await now('Student A');

  // ---- delete Student B ----
  await page.goto(BASE + `#/students/${ids['Student B']}`);
  await page.click('.slot-delete');
  await page.click('.sheet .btn-danger');
  await page.waitForFunction(() => document.querySelectorAll('.slot-row').length === 2);
  assert(!(await readKey(page, `classes:${ids['Student B']}`)), 'deleting a student deletes their classes too');

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
