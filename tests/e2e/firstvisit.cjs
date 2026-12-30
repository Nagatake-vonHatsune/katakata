// End-to-end: the first visit, with nobody there to help (Sam, 30 Dec 2026). A new device goes from the language of the screens to the first
// three words, or straight to something fun, in any course; the short Home opens up with one button; «#/cuba» works as a shared link; and
// a learner who had the app before sees Home as it was. Screenshots go to docs/firstvisit/ (or FIRST_SHOT_DIR).
// Run against a preview server on 4173: node tests/e2e/firstvisit.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.FIRST_SHOT_DIR || path.join(__dirname, '..', '..', 'test-results', 'firstvisit');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

const saved = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const get = req.result.transaction('kv').objectStore('kv').get('state');
          get.onsuccess = () => resolve(get.result);
        };
      }),
  );

/** Take the first answer of every step until the summary; returns the steps seen. */
async function play(page, shot) {
  const seen = [];
  for (let i = 0; i < 40; i++) {
    await page.waitForSelector('.summary, .step-body');
    if (await page.locator('.summary').count()) return seen;
    const tip = await page.locator('.first-tip').count();
    seen.push({ tip: !!tip, cari: (await page.locator('.cari-board').count()) > 0 });
    if (tip) await shot(`tip-${seen.filter((x) => x.tip).length}`);
    if (await page.locator('.cari-obj:enabled').count()) {
      if (seen.filter((x) => x.cari).length === 1) await shot('picture');
      await page.locator('.cari-obj:enabled').first().click();
    } else if (await page.locator('.opt:enabled').count()) await page.locator('.opt:enabled').first().click();
    await page.locator('.btn-next').click();
    await page.waitForTimeout(60);
  }
  throw new Error('FAILED: the session did not end');
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const visitor = async (opts = {}) => {
    const c = await browser.newContext({ ...devices['Pixel 7'], ...opts });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    return p;
  };
  const to = async (p, lang, course) => {
    await p.locator('.lang-pick .btn', { hasText: lang }).click();
    if (course) await p.locator(`.course-${course}`).click();
    await p.locator('.onboarding .btn-audio').waitFor();
  };

  // 1. A Japanese phone, learning Malay: the device's language is the coloured one, then three words with a guide.
  for (const [ui, label, course] of [['ja', '日本語', 'ms'], ['en', 'English', 'ja'], ['ms', 'Bahasa Melayu', 'en']]) {
    const p = await visitor({ locale: { ja: 'ja-JP', en: 'en-GB', ms: 'ms-MY' }[ui] });
    const shot = (n) => p.screenshot({ path: path.join(OUT, `${ui}-${course}-${n}.png`), fullPage: true });
    await p.goto(BASE);
    await p.waitForSelector('.onboarding');
    assert((await p.locator('.lang-pick .btn-primary').innerText()) === label, `[${ui}] the language of the device is suggested`);
    await shot('1-language');
    await p.locator('.lang-pick .btn', { hasText: label }).click();
    await p.waitForSelector('.course-pick');
    assert((await p.locator('.course-pick .onb-choice').last().getAttribute('class')).includes(`course-${ui}`), `[${ui}] the language of the screens is the last to be offered`);
    await shot('2-course');
    await p.locator(`.course-${course}`).click();
    await shot('3-voice');
    await p.locator('.onboarding .row .btn-primary').click();
    await p.waitForSelector('.start-first');
    await shot('4-start');
    await p.locator('.start-first').click();
    const seen = await play(p, shot);
    assert(seen.length >= 7 && seen.filter((x) => x.tip).length === 3, `[${ui}] the first practice: ${seen.length} steps, three tips`);
    await shot('5-done');
    await p.waitForTimeout(400);
    const s = await saved(p);
    assert((s.profile.course ?? 'ms') === course && Object.keys(s.srs).length === 3, `[${ui}] three words of the ${course} course are learnt`);
    await p.locator('.sum-home').click();
    await p.waitForSelector('.home-first');
    assert((await p.locator('.modes .mode').count()) === 3, `[${ui}] a short Home: three activities`);
    assert(await p.locator('.fun-card').count(), `[${ui}] with something for fun`);
    await shot('6-home');
    const first = await p.locator('.fun-card').getAttribute('data-pick');
    await p.locator('.fun-another').click();
    assert((await p.locator('.fun-card').getAttribute('data-pick')) !== first, `[${ui}] «Something else» suggests another`);
    await p.locator('.home-all').click();
    const tiles = await p.locator('.modes .mode').count();
    assert(tiles > 10, `[${ui}] «Show all activities» opens all ${tiles}`);
    const subs = await p.locator('.mode-sub').allInnerTexts();
    assert(subs.length === tiles && subs.every((x) => x && !x.startsWith('mode.')), `[${ui}] and each says what it is`);
    const wide = await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    assert(wide, `[${ui}] nothing sticks out sideways`);
    await shot('7-home-all');
    await p.waitForTimeout(400);
    await p.reload();
    await p.waitForSelector('.home');
    assert((await p.locator('.modes .mode').count()) === tiles, `[${ui}] and stays open`);
    await p.context().close();
  }

  // 2. Only here for fun: one tap from the last page, and three words to look for.
  {
    const p = await visitor({ locale: 'en-GB' });
    const shot = (n) => p.screenshot({ path: path.join(OUT, `fun-${n}.png`), fullPage: true });
    await p.goto(BASE);
    await to(p, 'English', 'ms');
    await p.locator('.onboarding .row .btn-primary').click();
    await p.locator('.start-fun').click();
    await p.waitForSelector('.step-body, .cerita');
    assert(true, '«Just try something fun» opens today\'s suggestion');
    await p.goto(BASE + '#/cuba/pasar');
    await p.reload();
    const seen = await play(p, shot);
    assert(seen.filter((x) => x.cari).length >= 3, 'three words, then three to find in the picture');
    assert(await p.locator('.more-fun').count(), 'the end offers another short one');
    await shot('end');
    await p.locator('.more-fun').click();
    await p.waitForSelector('.step-body, .cerita');
    assert(true, 'and it opens');
    await p.context().close();
  }

  // 3. «#/en/cuba» as a shared link: the link says the course, so only the language and the sound are asked.
  {
    const p = await visitor({ locale: 'ja-JP' });
    await p.goto(BASE + '#/en/cuba');
    await to(p, '日本語');
    assert((await p.locator('.sentence').innerText()).startsWith('Good morning'), 'a shared English link checks an English voice');
    await p.locator('.onboarding .row .btn-primary').click();
    await p.waitForSelector('.kedai, .cerita, .jaring-game, .screen:not(.onboarding)');
    assert(!(await p.locator('.onboarding').count()) && !(await p.locator('.home').count()), `and opens something to try (${p.url()})`);
    await p.context().close();
  }

  // 4. A learner who had the app before: Home is whole, with no words learnt yet.
  {
    const p = await visitor();
    await p.goto(BASE);
    await p.waitForSelector('.onboarding');
    await p.evaluate(
      () =>
        new Promise((resolve) => {
          const req = indexedDB.open('katakata', 1);
          req.onsuccess = () => {
            const tx = req.result.transaction('kv', 'readwrite');
            tx.objectStore('kv').put({ schemaVersion: 1, createdAt: new Date().toISOString(), profile: { name: 'Before', onboarded: true }, settings: { lang: 'en' }, srs: {} }, 'state');
            tx.oncomplete = () => resolve();
          };
        }),
    );
    await p.reload();
    await p.waitForSelector('.home');
    assert(!(await p.locator('.home-first').count()) && (await p.locator('.modes .mode').count()) > 15, 'a learner from before sees every activity, as always');
    assert(await p.locator('.home-help').count(), 'with «How Kata-Kata works» under them');
    await p.locator('.home-help').click();
    assert((await p.locator('.sheet li').count()) === 5, 'which opens in place');
    await p.context().close();
  }

  assert(!errors.length, 'no page errors: ' + errors.join(' | '));
  await browser.close();
  console.log('first visit: all passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
