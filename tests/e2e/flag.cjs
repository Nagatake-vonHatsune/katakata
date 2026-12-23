// End-to-end: ⚑ flag (Sam, 22 Dec 2026). The flag is on every screen; one tap captures the screen and opens the sheet, which
// says what is sent; Send posts the six fields to the teacher's Google Form (intercepted here, nothing leaves the test), with
// the learner's name replaced by [name]; offline the report waits on the device and goes out when the browser is back online;
// ⚑ Report in a session sends the card in hand; the flag is labelled in Japanese and Malay. Screenshots to docs/flag/
// (or FLAG_SHOT_DIR). Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/flag.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.FLAG_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'flag');
fs.mkdirSync(OUT, { recursive: true });
const form = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'feedback-form.json'), 'utf8'));
const E = form.entries;
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

const freshState = (lang) => ({
  schemaVersion: 1,
  createdAt: new Date().toISOString(),
  profile: { name: 'Tanaka Aiko', onboarded: true, voice: 'none' },
  settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true },
  srs: {}, kanaSeen: {}, frames: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {}, howToSeen: { kad: true, cari: true, susun: true, reply: true },
});

async function seed(page, state) {
  await page.goto(BASE);
  await page.evaluate(
    (s) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(s, 'state');
          tx.objectStore('kv').delete('teacher');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    state,
  );
  await page.reload();
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // The form's address is answered inside the page (Playwright's routing does not see a no-cors POST): each post is
  // recorded in window.__flagPosts; window.__flagOffline makes it fail as an offline fetch does.
  await ctx.addInitScript(() => {
    const real = window.fetch.bind(window);
    window.__flagPosts = [];
    window.__flagOffline = false;
    window.fetch = (input, init) => {
      const url = String(input && input.url ? input.url : input);
      if (!url.startsWith('https://docs.google.com/')) return real(input, init);
      if (window.__flagOffline) return Promise.reject(new TypeError('Failed to fetch'));
      window.__flagPosts.push({ url, body: String(init && init.body), mode: init && init.mode });
      return Promise.resolve(new Response(null, { status: 200 }));
    };
  });
  const readPosts = async () => (await page.evaluate(() => window.__flagPosts || [])).map((x) => ({ ...x, body: new URLSearchParams(x.body) }));
  const setOffline = (v) => page.evaluate((v) => (window.__flagOffline = v), v);
  const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });
  const closeSheet = () => page.locator('.sheet-backdrop').click({ position: { x: 5, y: 5 } }).catch(() => {});
  try {
    await seed(page, freshState('en'));
    await page.waitForSelector('.today');
    const flag = page.getByTestId('flag-button');
    assert(await flag.isVisible(), 'the flag is on Home');
    assert((await flag.getAttribute('aria-label')) === 'Flag a problem on this screen', 'it has a label');
    await shot('01-home');

    await flag.click();
    const sheet = page.locator('.sheet');
    await sheet.waitFor();
    assert((await sheet.innerText()).includes('No name'), 'the sheet says what is sent, and that no name is');
    assert((await page.getByTestId('flag-who-Student').getAttribute('aria-checked')) === 'true', 'a learner starts as Student');
    await page.getByTestId('flag-who-Teacher').click();
    await page.getByTestId('flag-note').fill('The tile colours look off');
    await shot('02-sheet');
    await page.getByTestId('flag-send').click();
    await page.waitForFunction(() => document.querySelector('[data-testid=flag-status]')?.textContent);
    let posts = await readPosts();
    assert(posts.length === 1, `Send posts one report (status «${await page.getByTestId('flag-status').textContent()}»)`);
    assert(posts[0].mode === 'no-cors', 'as a no-cors form post');
    const b = posts[0].body;
    assert(posts[0].url === form.action, "it goes to the teacher's form only");
    assert(b.get(E.who) === 'Teacher', 'Who: Teacher');
    assert(/^Kata-Kata v\d/.test(b.get(E.app)), 'App: name and version');
    assert(b.get(E.where).startsWith('KK·#/'), 'Where: the route');
    const screen = b.get(E.screen);
    assert(screen.length > 10, 'On screen: the text of the screen');
    assert(!screen.includes('Tanaka') && !screen.includes('Who is sending'), "On screen leaves out the learner's name and the sheet");
    assert(b.get(E.note).endsWith('The tile colours look off'), 'Note: the note after its kind');
    assert([...b.keys()].length === 6, 'nothing else is sent');
    await page.waitForSelector('.sheet', { state: 'detached' });

    await setOffline(true);
    await flag.click();
    await sheet.waitFor();
    assert((await page.getByTestId('flag-who-Teacher').getAttribute('aria-checked')) === 'true', 'the device remembers Teacher');
    await page.getByTestId('flag-send').click();
    await page.waitForFunction(() => /online/.test(document.querySelector('[data-testid=flag-status]')?.textContent || ''));
    assert((await page.evaluate(() => JSON.parse(localStorage.getItem('katakata-flag-outbox') || '[]').length)) === 1, 'offline, one report waits on the device');
    await setOffline(false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await page.waitForFunction(() => !localStorage.getItem('katakata-flag-outbox'), null, { timeout: 5000 });
    posts = await readPosts();
    assert(posts.length === 2, 'back online, the waiting report goes out');
    await page.waitForSelector('.sheet', { state: 'detached' });

    await page.click('.today');
    for (let i = 0; i < 30 && !(await page.locator('.footer-aux').count()); i++) {
      const body = page.locator('.step-body');
      await body.waitFor();
      if (await body.locator('.opt').count()) await body.locator('.opt').first().click();
      else if (await page.getByRole('button', { name: /show answer/i }).count()) await page.getByRole('button', { name: /show answer/i }).click();
      else if (await body.locator('.tiles-bank').count()) while (await body.locator('.tiles-bank .tile').count()) await body.locator('.tiles-bank .tile').first().click();
      else if (await body.locator('.cari-obj').count()) await body.locator('.cari-obj').first().click();
      await page.waitForTimeout(150);
    }
    await page.locator('.footer-aux').getByRole('button', { name: /Report/ }).click();
    await sheet.waitFor();
    await shot('03-session-report');
    await page.getByTestId('flag-send').click();
    await page.waitForSelector('.sheet', { state: 'detached' });
    posts = await readPosts();
    assert(/·(card|frame|line):/.test(posts.at(-1).body.get(E.where)), '⚑ Report in a session names the item');
    assert(await flag.isVisible(), 'the flag stays on screen during a session');

    for (const [lang, label] of [['ja', 'この画面の問題を報告する'], ['ms', 'Laporkan masalah pada skrin ini']]) {
      await seed(page, freshState(lang));
      await page.waitForSelector('.today');
      assert((await flag.getAttribute('aria-label')) === label, `the flag is labelled in ${lang}`);
    }
    assert(errors.length === 0, `no page errors ${errors.join(' | ')}`);
    console.log('flag: all passed');
  } catch (e) {
    console.error(e);
    await shot('failure').catch(() => {});
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
})();
