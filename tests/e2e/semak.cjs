// End-to-end: spaced review on «Practise again» (Sam, 22 Dec 2026: «what students missed comes back days later»). A learner with
// one idea still to fix and one fixed idea whose spaced check is days away: Home's button counts only the one due now; #/semak lists
// it to practise and shows the other under «Coming back later» with its days; Practise opens the trainer part. Nothing is written.
// Screenshots go to docs/semak/ (or SEMAK_SHOT_DIR). Run against a preview server on 4173: node tests/e2e/semak.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.SEMAK_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'semak');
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
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => {
      throw e;
    });
    const s = learner();
    s.review = {
      'kala:ms:sudah': { game: 'kala', need: 2, missed: ['kala:ms:sudah:Saya sudah makan.'], misses: 1, last: new Date(NOW - DAY).toISOString() },
      'banding:ms:lebih': { game: 'banding', need: 1, missed: ['banding:ms:lebih:A'], misses: 1, last: new Date(NOW - 3 * DAY).toISOString(), step: 1, due: new Date(NOW + 2 * DAY - 60000).toISOString(), at: new Date(NOW - DAY).toISOString() },
    };
    await seed(page, s, null);
    await page.waitForSelector('.home');
    await page.waitForTimeout(600);
    const before = JSON.stringify(await readState(page));
    const cta = await page.textContent('.semak-cta');
    assert(/1/.test(cta) && !/2/.test(cta), `Home counts only the idea due now (${cta})`);
    await page.click('.semak-cta');
    await page.waitForSelector('.screen.semak');
    assert((await page.$$('.semak-list .semak-item')).length === 1, 'one idea to practise now');
    assert(!!(await page.$('.semak-list [data-concept="kala:ms:sudah"]')), 'the idea still being fixed is listed to practise');
    const later = await page.textContent('.semak-later-list [data-concept="banding:ms:lebih"]');
    assert(/2 days/.test(later), `the fixed idea is under «Coming back later», in 2 days (${later.trim()})`);
    assert(!(await page.$('.semak-later-list .semak-go')), 'an idea not yet due has no Practise button');
    await page.screenshot({ path: path.join(OUT, 'semak-spaced-390x844.png'), fullPage: true });
    await page.click('.semak-list .semak-go');
    await page.waitForFunction(() => location.hash === '#/kala/ms/sudah');
    assert(true, 'Practise opens the trainer part');
    await page.goto(BASE + '#/');
    await page.waitForTimeout(400);
    assert(JSON.stringify(await readState(page)) === before, 'looking at the list writes nothing');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
