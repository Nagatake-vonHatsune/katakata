// End-to-end: what comes next (Sam, 29 Dec 2026: «say the user me or student finishes chapter the end screen will prompt them to continue with
// another related exercise»). The end screen of a session, a trainer round, a story and a reading has one clear button to a related exercise,
// with Home beside it; pressing it opens that exercise. Nothing goes round in a circle, a complete chapter says so and leads on, and a class
// lesson stays quiet. Screenshots go to docs/next/ (or NEXT_SHOT_DIR). Run against a preview server on 4173: node tests/e2e/next.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.NEXT_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'next');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const NOW = Date.now();
const DAY = 86400000;
const pack = (lang, n) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', lang, 'kelas', `c${String(n).padStart(2, '0')}.json`), 'utf8'));

/** A learner whose class prep is done for these chapters: an old saved copy, from before Revision (no `kaji`, no `ideas`). */
function learner(lang, chapters, course) {
  const srs = {};
  for (const n of chapters) for (const c of pack(course || 'ms', n).cards) srs[c.id] = { ease: 2.5, interval: 10, reps: 3, due: NOW + 5 * DAY, lapses: 0, last: NOW - DAY };
  return {
    schemaVersion: 1,
    createdAt: new Date(NOW - 30 * DAY).toISOString(),
    profile: { name: 'Test Learner', onboarded: true, voice: 'none', ...(course ? { course } : {}) },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, nudge: false },
    srs,
    kanaSeen: {},
    frames: Object.fromEntries(chapters.flatMap((n) => (pack(course || 'ms', n).frames ?? pack(course || 'ms', n).patterns).map((f) => [f.id, { tries: 1, correct: 1 }]))),
    myHooks: {},
    questions: [],
    reports: [],
    stamps: chapters.map((n) => ({ id: `st-ready-${n}`, kind: 'ready', date: '2026-12-01', chapter: n, ...(course ? { course } : {}) })),
    studySeconds: {},
    howToSeen: { kad: true, cari: true, susun: true, reply: true },
    scores: { bestSession: 0, bestCombo: 0, fastestMs: 0, total: 0, lajuBest: 0, lajuPlays: 0 },
  };
}

async function seed(page, state, teacher) {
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
    [state, teacher],
  );
  await page.reload();
}
/** Play a practice session to its summary, taking whatever answer comes first. */
async function play(page) {
  for (let turn = 0; turn < 90; turn++) {
    await page.waitForSelector('.summary, .opt:enabled, .cari-obj:enabled, .tiles-bank .tile, .kad-show, .rate-row, .btn-next');
    if (await page.locator('.summary').count()) return turn;
    if (await page.locator('.tiles-bank .tile').count()) {
      while (await page.locator('.tiles-bank .tile').count()) await page.locator('.tiles-bank .tile').first().click();
      await page.locator('.susun-check, .step-body .btn-primary').first().click();
    } else if (await page.locator('.kad-show').count()) {
      await page.locator('.kad-show').click();
    } else if (await page.locator('.cari-obj:enabled').count()) {
      await page.locator('.cari-obj:enabled').first().click();
    } else if (await page.locator('.opt:enabled').count()) {
      await page.locator('.opt:enabled').first().click();
    }
    if (await page.locator('.rate-row').count()) await page.locator('.rate-good').click();
    else await page.locator('.btn-next:visible').first().click();
    await page.waitForTimeout(40);
  }
  throw new Error('FAILED: the practice never ended');
}

const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const FLAMES = ['ready', 'dialogue', 'chapter'];
/** A learner who has lit every 🔥 of these chapters. */
function complete(lang, chapters, course) {
  const s = learner(lang, chapters, course);
  s.stamps = chapters.flatMap((n) => FLAMES.map((kind) => ({ id: `st-${kind}-${n}`, kind, date: '2026-12-01', chapter: n, ...(course ? { course } : {}) })));
  return s;
}
/** The card on screen: its kind and step, and the checks every end screen has to pass. */
async function card(page, where) {
  await page.waitForSelector('.next-step');
  assert((await page.locator('.next-step').count()) === 1, `${where}: one «What's next»`);
  // The tabs of a reading use the same colour to say which one is on: they are not buttons to go on with.
  assert((await page.locator('.screen .btn-wide.btn-primary').count()) === 1, `${where}: one main button`);
  assert((await page.locator('.sum-home').count()) === 1, `${where}: Home is still there`);
  assert(!/next\.|undefined|NaN|\{/.test(await page.locator('.next-step').innerText()), `${where}: no missing text`);
  assert(await fits(page), `${where}: fits the phone`);
  return page.locator('.next-step').evaluate((el) => ({ ...el.dataset }));
}
/** Play a round of a number trainer. */
async function round(page, right) {
  await page.click('.nm-play');
  for (let q = 0; q < 8; q++) {
    await page.waitForSelector('.nm-round');
    if (await page.locator('.nm-builder').count()) {
      const answer = await page.locator('.nm-builder').getAttribute('data-answer');
      for (const w of answer.split(' ')) await page.locator('.nm-bank .tile', { hasText: new RegExp(`^${w}$`) }).first().click();
      await page.locator('.nm-check').click();
    } else await page.locator(`.nm-opt[data-right="${right}"]`).first().click();
    await page.waitForSelector('.nm-feedback .feedback');
    await page.click('.nm-next');
  }
  await page.waitForSelector('.nm-score');
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}-390x844.png`), fullPage: true });
    // Start afresh first: an address typed over a session is ignored.
    const open = async (route) => {
      await page.reload();
      await page.waitForSelector('.screen');
      await page.goto(BASE + '#/' + route);
    };

    // A new learner after the first class prep: words are left, so more of them; the button starts it at once.
    await seed(page, learner('en', []));
    await page.waitForSelector('.home');
    await open('sedia/1/mula');
    await play(page);
    let at = await card(page, 'class prep');
    assert(at.next === 'prep' && at.complete === 'no', `class prep of chapter 1 goes on with its words (${at.id})`);
    await shot('01-prep-en');
    await page.click('.next-go');
    await page.waitForSelector('.step-body');
    assert(!(await page.locator('.summary').count()) && page.url().endsWith('#/sedia/1'), 'the button starts the next session, on the chapter page');

    // The dialogue: missed twice at most, then something else of the chapter.
    await seed(page, learner('ja', [1]));
    await page.waitForSelector('.home');
    await open('sedia/1/bual');
    const seen = [];
    for (let i = 0; i < 4; i++) {
      await play(page);
      at = await card(page, `chapter 1, session ${i + 1}`);
      seen.push(at.next);
      if (i === 0) await shot('02-dialogue-ja');
      if (i === 3 || !['prep', 'dialogue', 'words'].includes(at.next)) break;
      await page.click('.next-go');
      await page.waitForSelector('.step-body');
    }
    assert(seen.filter((k) => k === 'dialogue').length <= 1, `the dialogue is not asked for round and round: ${seen.join(', ')}`);

    // Home still goes home.
    await page.click('.sum-home');
    await page.waitForSelector('.home');
    assert(true, 'Home goes home');

    // A trainer round: well done leads on; a bad round keeps «Play again» as the main button.
    await seed(page, learner('ms', [1, 2, 3]));
    await page.waitForSelector('.home');
    await open('nombor/wang');
    await page.waitForSelector('.nm-play');
    await round(page, true);
    at = await card(page, 'trainer round, all right');
    assert((await page.locator('.next-go.btn-primary').count()) === 1, 'after a good round the next step is the main button');
    await shot('03-trainer-ms');
    await page.click('.next-go');
    await page.waitForFunction(() => !document.querySelector('.nm-score'));
    assert(!/nombor\/wang$/.test(page.url()), `the button leaves the trainer (${page.url().split('#')[1]})`);
    await open('nombor/hari');
    await page.waitForSelector('.nm-play');
    await round(page, false);
    await card(page, 'trainer round, badly done');
    if (Number((await page.locator('.nm-score').innerText()).match(/\d+/)[0]) < 5) assert((await page.locator('.next-go.btn-primary').count()) === 0, 'after a bad round «Play again» stays the main button');

    // A chapter with every 🔥 lit: it says so, offers its Hanashishou scene or phrases, and never sends the learner back to its words.
    await seed(page, complete('en', [1, 2]));
    await page.waitForSelector('.home');
    await open('sedia/2/bual');
    await play(page);
    at = await card(page, 'a complete chapter');
    assert(at.complete === 'yes' && (await page.locator('.next-complete').innerText()).includes('2'), 'a complete chapter says so');
    assert(!['prep', 'dialogue', 'words'].includes(at.next), `and leads on (${at.id})`);
    await shot('04-complete-en');

    // A story, and a reading once its questions are answered.
    await seed(page, learner('en', [1, 2, 3, 4]));
    await page.waitForSelector('.home');
    await open('bacaan/4');
    await page.waitForSelector('.bacaan-q');
    assert(!(await page.locator('.next-step').count()), 'a reading shows nothing before its questions are answered');
    const qs = page.locator('.bacaan-q');
    for (let i = 0; i < (await qs.count()); i++) await qs.nth(i).locator(`.bacaan-option[data-i="${await qs.nth(i).getAttribute('data-answer')}"]`).click();
    at = await card(page, 'reading');
    assert(at.next !== 'read', `the reading leads on (${at.id})`);
    await page.locator('.next-step').scrollIntoViewIfNeeded();
    await shot('06-reading-en');

    // The English course stays in the English course.
    await seed(page, learner('ja', [1], 'en'));
    await page.waitForSelector('.home');
    await open('en/sedia/1/bual');
    await play(page);
    await card(page, 'English course');
    await shot('05-english-ja');
    await page.click('.next-go');
    await page.waitForFunction(() => !document.querySelector('.summary'));
    assert(/#\/en\//.test(page.url()), `the English course leads on in English (${page.url().split('#')[1]})`);

    // A class lesson: the teacher sets the pace.
    await seed(page, learner('en', [1, 2, 3]), { on: true, translations: false, lajuTimer: false, autoplay: false });
    await page.evaluate(() => sessionStorage.setItem('katakata.lesson', JSON.stringify({ chapter: 3, stage: 0, done: [], since: Date.now() })));
    await page.reload();
    await open('nombor/wang');
    await page.waitForSelector('.nm-play');
    await round(page, true);
    assert(!(await page.locator('.next-step').count()), 'while a class lesson is open, no next exercise is pushed');
    assert((await page.locator('.summary .btn-primary').count()) === 1, 'and «Play again» is the main button');

    assert(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
    console.log('next.cjs passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
