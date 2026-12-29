// End-to-end: Pelajaran, the class lessons (Sam, 22 Dec 2026). Teacher mode off: #/pelajaran offers to turn it on. Teacher mode on:
// the list has every chapter; chapter 4's lesson shows nine timed parts and a clock; a warm-up step runs as a class run and its ✕
// comes back to the lesson; the Bacaan step opens the passage with a chip back to the lesson; the exit check runs to its end with
// the keyboard and «Back to the lesson»; the printed plan has nine rows; the student and teacher booklets match and version B differs. The learner's saved state is the same at the end.
// Screenshots at 1280×720 and 844×390 go to docs/lesson/ (or LESSON_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/lesson.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
/** The last chapter of the course (one file a chapter, none left out). */
const LAST = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'ms', 'kelas')).filter((f) => /^c\d\d\.json$/.test(f)).length;
const OUT = process.env.LESSON_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'lesson');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const NOW = Date.now();
const DAY = 86400000;

function learner() {
  return {
    schemaVersion: 1,
    createdAt: new Date(NOW - 30 * DAY).toISOString(),
    profile: { name: 'Test Learner', onboarded: true, voice: 'none' },
    settings: { lang: 'en', theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true },
    srs: {},
    kanaSeen: {},
    frames: {},
    lines: {},
    dialogues: {},
    myHooks: {},
    questions: [],
    reports: [],
    stamps: [],
    studySeconds: {},
    howToSeen: { kad: true, cari: true, susun: true, reply: true },
    scores: { bestSession: 0, bestCombo: 0, fastestMs: 0, total: 0, lajuBest: 0, lajuPlays: 0 },
    // The sections migrate() fills in, so the saved copy already has the shape the app writes back.
    mistakes: { log: [], counts: {} },
    nombor: {},
    kala: {},
    banding: {},
    sambung: {},
    sifat: {},
    sifat2: {},
    kala2: {},
    sambung2: {},
    banding2: {},
  };
}

async function seed(page, state, teacherPrefs) {
  await page.goto(BASE);
  await page.evaluate(
    ([s, tp]) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(s, 'state');
          if (tp) tx.objectStore('kv').put(tp, 'teacher');
          else tx.objectStore('kv').delete('teacher');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    [state, teacherPrefs],
  );
  await page.reload();
}
const readState = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get('state');
          g.onsuccess = () => resolve(g.result);
        };
      }),
  );
const hashIs = (page, h) => page.waitForFunction((x) => location.hash === x, h);

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => {
      throw e;
    });

    // Teacher mode off: an offer to turn it on.
    await seed(page, learner(), null);
    await page.goto(BASE + '#/pelajaran');
    await page.waitForSelector('.lesson-turn-on');
    assert(true, 'teacher mode off: the lesson screen offers to turn it on');

    // Teacher mode on.
    await seed(page, learner(), { on: true, translations: false, lajuTimer: false, autoplay: false });
    // The app fills in a new learner's missing sections on first load and saves them: compare from after that save.
    await page.waitForSelector('.home');
    await page.waitForTimeout(600);
    const beforeState = await readState(page);
    const before = JSON.stringify(beforeState);
    await page.goto(BASE + '#/pelajaran');
    await page.waitForSelector('.lesson-item');
    assert((await page.$$('.lesson-item')).length === LAST, 'the list has a lesson for each chapter');
    await page.screenshot({ path: path.join(OUT, 'lesson-list-1280x720.png') });

    await page.click('.lesson-item[data-chapter="4"]');
    await hashIs(page, '#/pelajaran/4');
    await page.waitForSelector('.lesson-run');
    assert((await page.$$('.lesson-stage-btn')).length === 9, 'chapter 4: nine parts on the timeline');
    assert(/⏱️ 0:0\d \/ 10:00/.test(await page.textContent('.lesson-clock')), 'the clock counts the warm-up against its 10 minutes');
    assert((await page.getAttribute('.lesson-run', 'data-stage')) === 'warmup', 'the lesson opens on the warm-up');
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-warmup-1280x720.png') });

    // The warm-up step is a class run (Laju! on chapter 3); ✕ comes back to the lesson.
    await page.keyboard.press('1');
    await page.waitForSelector('.class-run');
    assert((await page.textContent('.cl-title')).includes('3'), 'the warm-up races chapter 3');
    assert((await page.textContent('.cl-pos')).endsWith('/ 12'), 'the warm-up is capped at 12 slides');
    await page.click('.cl-exit');
    await hashIs(page, '#/pelajaran/4');
    await page.waitForSelector('.lesson-run[data-stage="warmup"]');
    assert(true, '✕ on a lesson step returns to the same part of the lesson');

    // → moves to the next part (Bacaan); its step opens the passage, and the chip comes back.
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.lesson-run[data-stage="bacaan"]');
    assert((await page.$$('.lesson-timeline li.past')).length === 1, 'the warm-up is marked done');
    await page.click('.lesson-step[data-step="0"]');
    await hashIs(page, '#/bacaan/4');
    await page.waitForSelector('.screen.bacaan');
    await page.waitForSelector('#lesson-chip');
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-bacaan-chip-1280x720.png') });
    await page.click('#lesson-chip');
    await hashIs(page, '#/pelajaran/4');
    await page.waitForSelector('.lesson-run[data-stage="bacaan"]');
    assert(true, 'the chip on the Bacaan screen returns to the Bacaan part');

    // The exit check: run it to the end with the keyboard, then «Back to the lesson».
    await page.click('.lesson-stage-btn[data-stage="check"]');
    await page.waitForSelector('.lesson-run[data-stage="check"]');
    assert(await page.$('.lesson-finish'), 'the last part offers to finish the lesson');
    await page.keyboard.press('1');
    await page.waitForSelector('.class-run');
    const total = Number((await page.textContent('.cl-pos')).split('/')[1]);
    assert(total >= 4 && total <= 8, `the exit check has ${total} slides`);
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-check-1280x720.png') });
    for (let i = 0; i < total * 2 + 2 && !(await page.$('.cl-to-lesson')); i++) await page.keyboard.press('ArrowRight');
    await page.click('.cl-to-lesson');
    await hashIs(page, '#/pelajaran/4');
    await page.waitForSelector('.lesson-run[data-stage="check"]');
    assert(true, 'the exit check ends with «Back to the lesson»');

    // A drill step that is a trainer explorer, on chapter 6.
    await page.goto(BASE + '#/pelajaran/6');
    await page.waitForSelector('.lesson-run');
    await page.click('.lesson-stage-btn[data-stage="drill"]');
    await page.waitForSelector('.lesson-run[data-stage="drill"]');
    const drillLabels = await page.$$eval('.lesson-step-label', (els) => els.map((e) => e.textContent));
    assert(drillLabels.some((l) => /Lebih|lebih/.test(l)), 'chapter 6 drills Lebih & Paling');

    // The printed plan.
    await page.goto(BASE + '#/pelajaran/4/print');
    await page.waitForSelector('.lesson-print-doc');
    assert((await page.$$('.lesson-plan-table tbody tr')).length === 9, 'the printed plan lists nine parts');
    assert((await page.$$('.lesson-print-words li')).length > 0, 'the printed plan lists the words');
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-print-1280x720.png'), fullPage: true });

    // The booklets (Sam, 22 Dec 2026: «print out the lesson ala Cikgu Sensai»): a student copy without answers and a teacher copy of
    // the same version with the answers marked and the key; version B is another paper.
    await page.goto(BASE + '#/pelajaran/4/print/student');
    await page.waitForSelector('.lesson-print-doc[data-kind="student"] .bk-section');
    await page.waitForFunction(() => !document.querySelector('.bk-guru p.bk-small') || document.querySelector('.bk-guru .guru-item'), null, { timeout: 10000 }).catch(() => undefined);
    const student = await page.$$eval('.bk-section', (els) => els.map((e) => e.getAttribute('data-stage')));
    assert(student.length >= 7, `the student booklet has a section for most parts (${student.join(', ')})`);
    assert((await page.$$('.bk-right')).length === 0 && (await page.$$('[data-testid="booklet-key"]')).length === 0, 'the student booklet has no answers and no key');
    assert((await page.$$('.gp-name .gp-field')).length === 3, 'the student booklet has name, class and date lines');
    assert((await page.$$('.lesson-print-doc button')).length === 0, 'nothing on the paper is a button');
    const studentItems = await page.$$eval('.bk-item .bk-q', (els) => els.map((e) => e.textContent));
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-booklet-student-1280x720.png'), fullPage: true });
    await page.click('.bk-kinds .seg-btn[data-kind="teacher"]');
    await page.waitForSelector('.lesson-print-doc[data-kind="teacher"] [data-testid="booklet-key"]');
    assert((await page.$$('.bk-right')).length > 0, 'the teacher booklet marks the answers');
    assert((await page.$$('.lesson-plan-table tbody tr')).length === 9, 'the teacher booklet starts with the plan');
    const teacherItems = await page.$$eval('.bk-item .bk-q', (els) => els.map((e) => e.textContent));
    assert(JSON.stringify(teacherItems) === JSON.stringify(studentItems), 'the teacher booklet asks the same questions as the student copy of its version');
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-booklet-teacher-1280x720.png'), fullPage: true });
    await page.click('.bk-versions .seg-btn[data-kind="B"]');
    await page.waitForSelector('.lesson-print-doc[data-version="B"]');
    const versionB = await page.$$eval('.bk-item .bk-q', (els) => els.map((e) => e.textContent));
    assert(JSON.stringify(versionB) !== JSON.stringify(teacherItems), 'version B is another paper');
    assert(/#\/pelajaran\/4\/print\/teacher-b$/.test(page.url()), 'version B has its own address');
    for (const n of [1, 9, 13, 18, 19, LAST]) {
      await page.goto(BASE + `#/pelajaran/${n}/print/teacher`);
      await page.waitForSelector(`.lesson-print-doc[data-chapter="${n}"] [data-testid="booklet-key"]`);
    }
    assert(true, 'chapters 1, 9, 13, 18, 19 and the last print a teacher booklet');

    // Phone held sideways.
    await page.setViewportSize({ width: 844, height: 390 });
    await page.goto(BASE + '#/pelajaran/4');
    await page.waitForSelector('.lesson-run');
    await page.screenshot({ path: path.join(OUT, 'lesson-c04-844x390.png') });

    // Nothing the lesson did changed the learner.
    await page.goto(BASE + '#/');
    await page.waitForTimeout(600);
    const after = await readState(page);
    const changed = Object.keys({ ...beforeState, ...after }).filter((k) => JSON.stringify(beforeState[k]) !== JSON.stringify(after[k]));
    assert(JSON.stringify(after) === before, `the learner’s saved state is the same after the lesson (changed: ${changed.join(', ') || 'none'})`);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
