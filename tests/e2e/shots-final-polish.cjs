// Screenshots for docs/FINAL-POLISH-report.md: the ⚡ 1 reply step with «Terima kasih, Cik Mei Ling» (the line Sam's review changed).
// Usage against a preview server: SHOT_NAME=before node tests/e2e/shots-final-polish.cjs (name is the file suffix).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'final-polish');
const NAME = process.env.SHOT_NAME || 'after';
fs.mkdirSync(OUT, { recursive: true });

const stamp = (kind, chapter) => ({ id: `st-${kind}-${chapter}`, kind, date: '2026-11-10', chapter });
const state = {
  schemaVersion: 1,
  createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  profile: { name: 'Tanaka', onboarded: true, voice: 'none' },
  settings: { lang: 'en', theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true },
  srs: {}, kanaSeen: {}, frames: {}, lines: {}, dialogues: {}, myHooks: {}, questions: [], reports: [], stamps: [stamp('ready', 1), stamp('dialogue', 1), stamp('chapter', 1)],
  studySeconds: {}, howToSeen: { kad: true, cari: true, susun: true, reply: true },
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(BASE);
  await page.evaluate(
    (s) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(s, 'state');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    state,
  );
  await page.reload();
  await page.goto(BASE + '#/sedia/1/x');
  await page.waitForSelector('.btn-stretch');
  await page.locator('.btn-stretch').click();
  let got = 0;
  for (let i = 0; i < 150 && !got; i++) {
    const howto = page.getByRole('button', { name: 'Got it' });
    if (await howto.count()) await howto.click();
    const body = page.locator('.step-body');
    await body.waitFor();
    if (await body.locator('.opt-reply').count()) {
      const texts = await body.locator('.opt-reply').allInnerTexts();
      if (texts.some((t) => /Selamat datang, Cik Mei Ling\./.test(t))) {
        await page.screenshot({ path: path.join(OUT, `x01-d09-reply-${NAME}.png`) });
        console.log('shot: ⚡ 1 reply step, options:', JSON.stringify(texts));
        got = 1;
        break;
      }
      await body.locator('.opt-reply[data-right="1"]').click();
    } else if (await body.locator('.tiles-bank').count()) {
      await body.getByRole('button', { name: "I don't know" }).click();
    } else if (await body.locator('.opt').count()) {
      await body.locator('.opt').first().click();
    } else if (await body.getByRole('button', { name: 'Show answer' }).count()) {
      await body.getByRole('button', { name: 'Show answer' }).click();
      await body.locator('.rate-good').click();
      continue;
    }
    await page.locator('.btn-next').click();
  }
  if (!got) throw new Error('FAILED: never reached the d09 reply step');
  await browser.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
