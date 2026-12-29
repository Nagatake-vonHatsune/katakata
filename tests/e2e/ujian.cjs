// End-to-end: Ujian, timed test practice scored by idea (Sam, 22 Dec 2026: the apps as pre-test drill and revision). A learner
// opens «⏱️ Test practice» from Home, starts the 20-question test, answers the first question wrong, skips the second and answers
// the rest right; the results show the score, time used, «By idea» with the weak ideas first and the two misses to review; the
// wrong answer reaches the mistake log and concept review. The 40-question test starts too. Screenshots go to docs/ujian/ (or
// UJIAN_SHOT_DIR). Run against a preview server on 4173: node tests/e2e/ujian.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.UJIAN_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'ujian');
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
const readState = async (page) => {
  await page.waitForTimeout(600); // the app saves a moment after a change
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get('state');
          g.onsuccess = () => resolve(g.result);
        };
      }),
  );
};

(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ['en', 'ja']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      page.on('pageerror', (e) => {
        throw e;
      });
      const s = learner();
      s.settings.lang = lang;
      await seed(page, s, null);
      await page.waitForSelector('.home');
      await page.click('.modes .mode:has-text("' + (lang === 'ja' ? '模擬テスト' : 'Test practice') + '")');
      await page.waitForSelector('.screen.ujian .ujian-size');
      assert((await page.$$('.ujian-size')).length === 2, `${lang}: two test sizes on offer`);
      if (lang === 'en') await page.screenshot({ path: path.join(OUT, 'ujian-start-390x844.png'), fullPage: true });
      await page.locator('.ujian-size').first().click();
      await page.waitForSelector('.ujian-run');
      assert(/1 \/ 20/.test(await page.textContent('.ujian-run')), `${lang}: question 1 of 20`);
      assert(/\d+:\d\d/.test(await page.textContent('.ujian-clock')), `${lang}: a countdown shows`);
      assert(!(await page.$('.nm-feedback')), `${lang}: no feedback during the test`);
      if (lang === 'en') await page.screenshot({ path: path.join(OUT, 'ujian-question-390x844.png'), fullPage: true });
      const concepts = [];
      for (let q = 0; q < 20; q++) {
        await page.waitForFunction((n) => document.querySelector('.ujian-run')?.textContent.includes(`${n} / 20`), q + 1);
        concepts.push(await page.getAttribute('.ujian-run', 'data-concept'));
        if (q === 0) await page.locator('.ujian-opt[data-right="false"]').first().click();
        else if (q === 1) await page.click('.ujian-skip');
        else await page.locator('.ujian-opt[data-right="true"]').first().click();
      }
      await page.waitForSelector('.ujian-results');
      assert(new Set(concepts).size >= 15, `${lang}: 20 questions over ${new Set(concepts).size} ideas`);
      const score = await page.textContent('.ujian-score');
      assert(/18/.test(score) && /20/.test(score), `${lang}: 18 of 20 right (${score.trim()})`);
      assert((await page.$$('.ujian-miss')).length === 2, `${lang}: two questions to review`);
      const firstRow = page.locator('.ujian-by-row').first();
      assert((await firstRow.getAttribute('data-weak')) === 'true', `${lang}: the weakest idea comes first`);
      const st = await readState(page);
      assert(st.mistakes.log.length === 1 && !!st.review?.[concepts[0]], `${lang}: the wrong answer is in the mistake log and concept review (${concepts[0]})`);
      assert(!!(await page.$('.ujian-semak')), `${lang}: «Practise again» is offered`);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${lang}: nothing is wider than the phone`);
      if (lang === 'en') await page.screenshot({ path: path.join(OUT, 'ujian-results-390x844.png'), fullPage: true });
      if (lang === 'en') {
        await page.goto(BASE + '#/ujian/40');
        await page.waitForSelector('.ujian-run');
        assert(/1 \/ 40/.test(await page.textContent('.ujian-run')), 'the 40-question test starts');
        await page.goto(BASE + '#/');
        await page.waitForSelector('.home');
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
