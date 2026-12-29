// End-to-end: Jaring! (#/jaring/main), Kedai Tanaka (#/kedai) and Cakap (#/cakap), from Mini-games, in the three courses.
// Covers: each opens from Mini-games, a wrong answer and a right one, a whole round to its end, the money put down and taken back, recording with a
// (pretend) microphone and playing it back, a refused microphone, playing a role to the end, and that nothing is written to learner data.
// Phone-size screenshots go to docs/games/ (or GAMES_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/games.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.GAMES_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'games');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

function freshState(lang) {
  return {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    profile: { name: 'Tanaka', onboarded: true, voice: 'none' },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true },
    srs: {}, kanaSeen: {}, frames: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {}, howToSeen: {},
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
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    [state, teacher],
  );
  await page.reload();
}

const readState = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get('state');
          g.onsuccess = () => resolve(g.result);
          g.onerror = () => reject(g.error);
        };
      }),
  );

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'reduce', permissions: ['microphone'] });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = (name, opts = {}) => page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
  const fits = async (what) => assert((await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0, `${what}: nothing runs off the side`);

  for (const [course, at, lang] of [['ms', '', 'en'], ['ms', '', 'ja'], ['en', 'en/', 'ms'], ['en', 'en/', 'en'], ['ja', 'ja/', 'en'], ['ja', 'ja/', 'ms']]) {
    const tag = `${course}-${lang}`;
    const say = (m) => `(${tag}) ${m}`;
    await seed(page, freshState(lang), course === 'ja' ? { on: true } : null); // the Japanese course is in teacher mode only
    await page.waitForSelector('.home, .today');
    await page.goto(BASE + `#/${at}main`);
    await page.waitForSelector('.list-item');
    assert((await page.locator('.list-item').count()) >= 5, say('Mini-games lists them'));
    await shot(`main-${tag}`, { fullPage: true });
    const learner = async () => JSON.stringify({ ...(await readState(page)), profile: null }); // the profile keeps which course is open
    await page.waitForTimeout(700); // opening a course saves which one is open, a moment later, with the whole state
    const before = await learner();

    // Jaring!
    await page.locator('.list-item', { hasText: '🕸️' }).click();
    await page.waitForSelector('.jaring-game .list-item');
    await page.locator('.list-item[data-chapter="5"]').click();
    await page.waitForSelector('.jaring-play');
    for (let i = 0; i < 6; i++) {
      assert((await page.locator('.jaring-node').count()) === 6, say(`Jaring, web ${i + 1}: six words`));
      if (!i) {
        await page.locator('.jaring-node[data-right="false"]').first().click();
        assert((await page.locator('.jaring-node.is-far').count()) === 1 && (await page.locator('.jaring-note').innerText()).length > 3, say('Jaring: a wrong word says so'));
      }
      for (let k = 0; k < 3; k++) await page.locator('.jaring-node[data-right="true"]:enabled').first().click();
      assert((await page.locator('.jaring-node.is-linked').count()) === 3, say(`Jaring, web ${i + 1}: three threads`));
      assert(await page.locator('.jaring-note .chip-add').isVisible(), say(`Jaring, web ${i + 1}: a hook can be written`));
      await fits(say(`Jaring, web ${i + 1}`));
      if (!i) await shot(`jaring-${tag}`, { fullPage: true });
      await page.locator('.jaring-next').click();
    }
    assert((await page.locator('.jaring-end .nm-score').innerText()).includes('5'), say('Jaring: five of six with no slip'));

    // Kedai Tanaka
    await page.goto(BASE + `#/${at}kedai`);
    await page.locator('.kedai-start').click();
    for (let i = 0; i < 5; i++) {
      await page.waitForSelector(`.kedai-play[data-n="${i + 1}"]`);
      if (!i) {
        await page.locator('.opt[data-right="false"]').first().click();
        assert(await page.locator('.opt.opt-chosen').isDisabled(), say('Kedai: a wrong counter is set aside'));
        await shot(`kedai-counter-${tag}`, { fullPage: true });
      }
      await page.locator('.opt[data-right="true"]').click();
      assert(!(await page.locator('.kedai-order').innerText()).includes('＿'), say(`Kedai ${i + 1}: the order is whole`));
      await page.locator('.kedai-next').click();
      await page.waitForSelector('.kedai-purse');
      if (!i) {
        assert(!/\d/.test(await page.locator('.kedai-price').innerText()), say('Kedai: the price is in words, not figures'));
        await page.locator('.kedai-purse :is(.m10, .y10)').click();
        await page.locator('.kedai-pay').click();
        assert((await page.locator('.kedai-next').count()) === 0, say('Kedai: ten sen (or yen) is not enough'));
        await page.locator('.kedai-tray :is(.m10, .y10)').click();
        assert((await page.locator('.kedai-tray .kedai-money').count()) === 0, say('Kedai: money can be taken back'));
        assert(!/[{}]/.test(await page.locator('.kedai-play').innerText()), say('Kedai: every slot of the wording is filled'));
      }
      await page.locator('.kedai-help').click();
      await fits(say(`Kedai ${i + 1}, the money`));
      if (!i) await shot(`kedai-money-${tag}`, { fullPage: true });
      await page.locator('.kedai-pay').click();
      await page.locator('.kedai-next').click();
    }
    await page.waitForSelector('.kedai-end');
    assert((await page.locator('.kedai-receipt li').count()) === 5, say('Kedai: a receipt with five things'));
    await shot(`kedai-end-${tag}`, { fullPage: true });

    // Cakap: sentences
    await page.goto(BASE + `#/${at}cakap/3`);
    await page.locator('.cakap-ayat').click();
    await page.waitForSelector('.cakap-play');
    const total = Number((await page.locator('.cakap-play .pill').innerText()).split('/')[1]);
    for (let i = 0; i < total; i++) {
      if (!i) {
        await page.locator('.cakap-hide').click();
        assert((await page.locator('.cakap-line').getAttribute('aria-hidden')) === 'true', say('Cakap: the words can be hidden'));
        await page.locator('.cakap-hide').click();
        await page.locator('.cakap-record').click();
        await page.waitForSelector('.cakap-stop');
        await page.waitForTimeout(500);
        await page.locator('.cakap-stop').click();
        await page.waitForSelector('.cakap-mine');
        assert(await page.locator('.cakap-both').isVisible(), say('Cakap: a recording can be compared with the model'));
        await shot(`cakap-${tag}`, { fullPage: true });
      } else await page.locator('.cakap-said').click();
      await page.locator('.cakap-next').click();
    }
    await page.waitForSelector('.cakap-end');
    assert(true, say(`Cakap: ${total} sentences to the end`));

    // Cakap: a role
    await page.goto(BASE + `#/${at}cakap/3/bual`);
    await page.locator('.cakap-as').first().click();
    await page.waitForSelector('.cakap-role');
    let turns = 0;
    for (let i = 0; i < 40 && !(await page.locator('.cakap-end').count()); i++) {
      if (await page.locator('.cakap-said').count()) {
        turns++;
        if (turns === 1) {
          const words = await page.locator('.cakap-words').innerText();
          if (course === lang) assert(words.length > 1, say('Cakap: with no meaning to show in this language, the words are there from the start'));
          else assert(words === '', say('Cakap: the learner sees the meaning before the words'));
        }
        if (turns === 2) await shot(`cakap-role-${tag}`, { fullPage: true });
        await page.locator('.cakap-said').click();
        assert((await page.locator('.cakap-words').innerText()).length > 1, say(`Cakap, turn ${turns}: then the words`));
      }
      await fits(say(`Cakap, line ${i + 1}`));
      await page.locator('.cakap-next').click();
    }
    assert(turns >= 2 && (await page.locator('.cakap-whole').count()) === 1, say(`Cakap: a role with ${turns} turns to the end`));

    await page.waitForTimeout(700);
    assert((await learner()) === before, say('nothing is written to learner data'));
  }

  // no microphone: the screen says so and the line can still be practised
  await ctx.close();
  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errors.push(String(e)));
  await p2.addInitScript(() => { navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError')); });
  await seed(p2, freshState('en'));
  await p2.waitForSelector('.today');
  await p2.goto(BASE + '#/cakap/1/ayat');
  await p2.locator('.cakap-record').click();
  await p2.waitForFunction(() => /microphone/i.test(document.querySelector('.cakap-say p')?.textContent ?? ''));
  await p2.locator('.cakap-said').click();
  assert(await p2.locator('.cakap-next').isVisible(), 'a refused microphone: the line can still be practised');

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
