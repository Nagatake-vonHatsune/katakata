// End-to-end: the English side of Sudah & Selalu (Tenses & Frequency, #/kala/en). Opens the drill from the Malay hub's
// language tab, plays each of the six parts once (explorer, 8 questions with a «form» gap and a build, the verb chart from
// feedback, the summary with its Hanashishou links), checks the record (state.kala.en) and the mistake log (kala:en:…),
// that frequency rounds ask exact counts only, no sideways scroll on a phone, and the hub on an English interface.
// Phone-size screenshots go to docs/sudah-selalu/en/.
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/kala-en.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.KALA_EN_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'sudah-selalu', 'en');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

function freshState(lang, settings = {}) {
  return {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    profile: { name: 'Tanaka', onboarded: true, voice: 'none' },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, ...settings },
    srs: {}, kanaSeen: {}, frames: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {}, howToSeen: {},
  };
}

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
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    state,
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

const seededRandom = () => {
  let a = 0x1b873593;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const PARTS = ['past', 'now', 'future', 'perfect', 'often', 'when'];
const ROUGH = /\b(always|usually|sometimes|rarely)\b/i;
const noSideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  await ctx.addInitScript(seededRandom);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (n, p = page) => p.screenshot({ path: path.join(OUT, n + '.png') });

  await seed(page, freshState('ja'));
  await page.waitForSelector('.today');
  await page.goto(BASE + '#/kala/ms');
  await page.waitForSelector('.kala-lang-tabs');
  assert((await page.locator('.kala-lang-tab[data-lang="ms"]').getAttribute('aria-selected')) === 'true', 'the Malay hub shows the language tabs, Bahasa Melayu on');
  await page.locator('.kala-lang-tab[data-lang="en"]').click();
  await page.waitForSelector('.kala-en .kala-part-item');
  assert(page.url().endsWith('#/kala/en'), 'the English tab opens #/kala/en');
  assert((await page.locator('.kala-part-item').count()) === 6, 'six parts on the English hub');
  const hub = await page.locator('.screen').innerText();
  assert(/Tenses & Frequency/.test(hub) && /時制と頻度/.test(hub), 'the hub is titled Tenses & Frequency, with the Japanese beside it');
  assert((await page.locator('.kala-chip-unverified').count()) === 1, 'the hub says the levels are not yet verified');
  assert(await noSideways(page), 'hub: no sideways scroll');
  await shot('00-hub');

  // The verb chart from the hub.
  await page.locator('.kala-chart-open').first().click();
  await page.waitForSelector('.sheet .kala-en-verbs');
  assert((await page.locator('.sheet .kala-en-verbs tbody tr').count()) >= 8, 'the verb chart lists every activity');
  await shot('chart-verbs');
  await page.locator('.sheet').getByRole('button', { name: '閉じる' }).click();

  for (const [idx, part] of PARTS.entries()) {
    await page.goto(BASE + '#/kala/en');
    await page.locator(`.kala-part-item[data-part="${part}"]`).click();
    await page.waitForSelector(`.screen[data-part="${part}"] .kala-explore`);
    const n = String(idx + 1).padStart(2, '0');
    const reading = () => page.locator('.kala-explore .nm-reading-main b').innerText();
    const before = await reading();
    if (part === 'often') {
      assert(before.endsWith('twice a week.'), `often explorer starts at two: ${before}`);
      assert((await page.locator('.kala-approx').getAttribute('data-word')) === 'sometimes', 'two a week: rough word «sometimes»');
      await page.locator('.kala-explore .nm-week-day').nth(0).click();
      assert((await reading()).endsWith('three times a week.'), `tick a day: ${await reading()}`);
      assert(!ROUGH.test(await reading()), 'the main reading is the exact count');
    } else {
      await page.locator('.kala-form').last().click();
      const after = await reading();
      assert(after !== before, `${part}: a form chip changes the sentence (${before} → ${after})`);
      assert((await page.locator('.kala-stage > *').count()) >= 1, `${part}: the picture is drawn`);
      assert((await page.locator('.kala-en-forms .kala-en-form-on').count()) === 1, `${part}: the verb form in use is lit`);
    }
    assert((await page.locator('.kala-explore .kala-meaning').count()) === 1, `${part}: the Japanese meaning shows on a Japanese interface`);
    assert(await noSideways(page), `${part}: no sideways scroll`);
    await shot(`${n}-${part}`);

    await page.locator('.kala-play').click();
    let right = 0;
    const dirs = [];
    for (let q = 0; q < 8; q++) {
      await page.waitForSelector('.kala-round');
      const dir = await page.locator('.kala-round').getAttribute('data-dir');
      dirs.push(dir);
      if (part === 'often') for (const t of await page.locator('.kala-round').allInnerTexts()) assert(!ROUGH.test(t), `often: exact counts only (${t.replace(/\s+/g, ' ').slice(0, 80)})`);
      if (dir === 'form') assert((await page.locator('.kala-en-gap').innerText()).includes('___'), `${part}: the gapped sentence shows`);
      if (dir === 'build') {
        const answer = await page.locator('.nm-builder').getAttribute('data-answer');
        for (const w of answer.split(' ')) {
          const tiles = page.locator('.nm-bank .tile');
          const k = (await tiles.allInnerTexts()).findIndex((x) => x.trim() === w);
          assert(k >= 0, `${part}: tile «${w}» is in the bank`);
          await tiles.nth(k).click();
        }
        if (!fs.existsSync(path.join(OUT, `${n}-${part}-build.png`))) await shot(`${n}-${part}-build`);
        await page.locator('.nm-check').click();
      } else {
        if (!fs.existsSync(path.join(OUT, `${n}-${part}-${dir}.png`))) await shot(`${n}-${part}-${dir}`);
        await page.locator(`.kala-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await page.waitForSelector('.nm-feedback .feedback');
      if ((await page.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      assert(await noSideways(page), `${part} q${q + 1} (${dir}): no sideways scroll`);
      await page.locator('.nm-next').click();
    }
    await page.waitForSelector('.nm-score');
    const score = await page.locator('.nm-score').innerText();
    assert(right === 7, `${part}: round of 8 played (${dirs.join(' ')}), ${score}`);
    assert(dirs.includes('form') && dirs.includes('build'), `${part}: the round has a gap and a build`);
    const links = await page.locator('.kala-en-hs .kala-hs-link').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    if (part === 'often') assert(links.length === 0, 'often: no Hanashishou link yet');
    else {
      assert(links.length >= 1, `${part}: Hanashishou links (${links.length})`);
      for (const href of links) {
        const u = new URL(href);
        const q = new URLSearchParams(u.hash.split('?')[1]);
        assert(q.get('from') === 'katakata' && q.get('back') === `#/kala/en/${part}`, `${part}: link comes back here (${u.hash})`);
      }
    }
    await shot(`${n}-${part}-summary`);
  }

  let st = await readState(page);
  for (let k = 0; k < 20 && !st.kala?.en?.when; k++) {
    await page.waitForTimeout(150);
    st = await readState(page);
  }
  for (const p of PARTS) assert(st.kala?.en?.[p]?.plays === 1 && st.kala.en[p].best === 7, `state.kala.en.${p} recorded`);
  const enMistakes = (st.mistakes?.log ?? []).filter((e) => e.game === 'kala' && /^kala:en:/.test(e.id));
  assert(enMistakes.length === 6, `six English mistakes logged (${enMistakes.map((e) => e.id).join(' | ')})`);

  // A part screen opened straight from its address, and the hub on an English interface.
  const c2 = await browser.newContext({ ...devices['Pixel 7'] });
  const p2 = await c2.newPage();
  p2.on('pageerror', (e) => errors.push(e.message));
  await seed(p2, freshState('en', { theme: 'dark', palette: 'rebel' }));
  await p2.goto(BASE + '#/kala/en/perfect');
  await p2.waitForSelector('.screen[data-part="perfect"] .kala-explore');
  assert((await p2.locator('.kala-explore .kala-meaning').count()) === 0, 'English interface: no Japanese meaning line');
  await shot('10-perfect-en-dark', p2);
  await p2.goto(BASE + '#/kala/en');
  await p2.waitForSelector('.kala-en .kala-part-item');
  assert(!/時制と頻度/.test(await p2.locator('.screen').innerText()), 'English interface: the hub title is English only');
  await shot('11-hub-en-dark', p2);
  await c2.close();

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
