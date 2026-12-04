// End-to-end: Sebab & Kalau (つなぎ言葉, #/sambung/ms). Opens the drill from the home screen of a brand-new learner, plays
// each of the five parts once (explorer, 8 questions, the chart from feedback, the summary with its Hanashishou links), checks the
// record (state.sambung.ms) and the mistake log, that the chapter 4 part shows no word of chapters 5 or 7, the Sedia Kelas
// chapter 7 button, the Malay interface, kancil dark, and a first-run deep link (#/sambung/ms/kalau: onboarding first, then the drill).
// Phone-size screenshots of the new screens go to docs/sebab-kalau/ (or SAMBUNG_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/sambung.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.SAMBUNG_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'sebab-kalau');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

// A learner who has just finished onboarding: no words known, chapter 1 not started.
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
  let a = 0x2545f491;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};


const PARTS = ['sebelum', 'sebab', 'tetapi', 'kemudian', 'kalau'];
const CHAPTER = { sebelum: 4, sebab: 5, tetapi: 5, kemudian: 7, kalau: 7 };
// Indonesian forms, and words this drill must never show: later linkers (jika, apabila, supaya, walaupun), Dunia-only or later
// words from the Guru examples (hujan, baca, buku, bos), no ledger row (gosok), Indonesian (enak, nol, persen).
const BANNED = /\b(nol|persen|enak|jika|apabila|supaya|walaupun|hujan|baca|buku|bos|gosok)\b/i;
// The chapter 4 part never says a word of chapter 5 or 7.
const LATER_FOR_4 = /\b(kemudian|kalau|sebab|kerana|tetapi|tapi|naik|jalan|lapar|sedap)\b/i;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  await ctx.addInitScript(seededRandom);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (n, p = page) => p.screenshot({ path: path.join(OUT, n + '.png') });
  const seenMalay = new Set();
  const collect = async (p = page) => {
    const texts = await p.locator('[lang="ms"]').allInnerTexts();
    for (const t of texts) seenMalay.add(t);
    return texts;
  };

  await seed(page, freshState('ja'));
  await page.waitForSelector('.today');
  // Open from day one: the tile is on the home screen of a learner who has not started chapter 1.
  await page.getByRole('button', { name: /つなぎ言葉/ }).click();
  await page.waitForSelector('.sambung-part-item');
  assert(page.url().endsWith('#/sambung/ms'), 'the Home tile opens #/sambung/ms');
  assert((await page.locator('.sambung-part-item').count()) === 5, 'five parts on the Sebab & Kalau screen');
  const hubText = await page.locator('.screen').innerText();
  assert(/第7課/.test(hubText) && /A1/.test(hubText), 'the hub shows chapter 7 and Level 1 (A1)');
  for (const p of PARTS) assert((await page.locator(`.sambung-part-item[data-part="${p}"] .sambung-part-ch`).innerText()).includes(String(CHAPTER[p])), `${p}: the part shows its chapter (${CHAPTER[p]})`);
  assert(!/⚡|🔥/.test(hubText), 'no ⚡ or 🔥 in the mode');
  await collect();
  await shot('00-hub');

  const chartsShot = new Set();
  const reading = () => page.locator('.sambung-explore .nm-reading-main b').first().innerText();
  for (const [idx, part] of PARTS.entries()) {
    await page.goto(BASE + '#/sambung/ms');
    await page.locator(`.sambung-part-item[data-part="${part}"]`).click();
    await page.waitForSelector(`.screen[data-part="${part}"] .sambung-explore`);
    const n = String(idx + 1).padStart(2, '0');
    const first = await reading();
    assert((await page.locator('.sambung-stage .sb-pic').count()) === 1, `${part}: the picture is drawn`);
    if (part === 'sebelum') {
      assert(first === 'Saya makan sebelum tidur.', `sebelum: the explorer starts on «Saya makan sebelum tidur.» (${first})`);
      const also = await page.locator('.sambung-also li').allInnerTexts();
      const alt = await page.locator('.sambung-explore .nm-reading-alt').allInnerTexts();
      assert(alt.some((t) => t.includes('Saya tidur selepas makan.')) && also.length === 2 && also.some((t) => t.startsWith('Selepas makan, saya tidur.')), `sebelum: the same day said three other ways (${alt.length} + ${also.length})`);
      await page.locator('.sambung-subj').nth(1).click();
      await page.locator('.sambung-act-b', { hasText: 'mesyuarat' }).click();
      assert((await reading()) === 'Dia makan sebelum mesyuarat.', `sebelum: Dia and a noun after sebelum (${await reading()})`);
      await page.locator('.sambung-subj').nth(0).click();
      await page.locator('.sambung-act-b', { hasText: 'tidur' }).click();
    } else if (part === 'sebab') {
      assert(first === 'Saya tidur sebab saya penat.', `sebab: starts on «Saya tidur sebab saya penat.» (${first})`);
      assert((await page.locator('.sambung-ask b').innerText()) === 'Kenapa awak tidur?', 'sebab: the question «Kenapa awak tidur?» is shown');
      await page.locator('.sambung-reason').nth(4).click();
      assert((await reading()) === 'Saya tidak pergi kerja sebab saya sakit.', `sebab: another reason (${await reading()})`);
      assert((await page.locator('.sambung-stage .sb-not').count()) === 1, 'sebab: what did not happen is crossed out');
      await page.locator('.sambung-reason').nth(0).click();
    } else if (part === 'tetapi') {
      assert(first === 'Mi ini sedap, tetapi pedas.', `tetapi: starts on «Mi ini sedap, tetapi pedas.» (${first})`);
      assert((await page.locator('.sambung-ask b').innerText()) === 'Bagaimana rasa mi ini?', 'tetapi: the question «Bagaimana rasa mi ini?» is shown');
      assert((await page.locator('.sambung-explore .nm-reading-alt').allInnerTexts()).some((t) => /tapi pedas/.test(t)), 'tetapi: spoken «tapi» is a labelled variant');
      await page.locator('.sambung-bad-first').click();
      assert((await reading()) === 'Mi ini pedas, tetapi sedap.', `tetapi: the other order (${await reading()})`);
      await page.locator('.sambung-prop-good', { hasText: 'murah' }).click();
      assert(/murah/.test(await reading()) && (await page.locator('.sambung-stage .sb-price').count()) === 1, `tetapi: a price point (${await reading()})`);
      await page.locator('.sambung-good-first').click();
    } else if (part === 'kemudian') {
      assert(first === 'Jalan terus, kemudian belok kanan di lampu isyarat.', `kemudian: starts on the chapter 7 dialogue line (${first})`);
      await page.locator('.sambung-mode-day').click();
      assert((await reading()) === 'Saya naik kereta api, kemudian jalan kaki.', `kemudian: a day (${await reading()})`);
      assert((await page.locator('.sambung-explore .nm-reading-alt').allInnerTexts()).some((t) => t.includes('Saya naik kereta api sebelum jalan kaki.')), 'kemudian: «sebelum» says the same day');
      assert((await page.locator('.sambung-also li').allInnerTexts()).some((t) => t.startsWith('Saya jalan kaki selepas naik kereta api.')), 'kemudian: and «selepas» too');
      await page.locator('.sambung-mode-route').click();
    } else if (part === 'kalau') {
      assert(first === 'Kalau jauh, naik teksi.', `kalau: starts on «Kalau jauh, naik teksi.» (${first})`);
      await page.locator('.sambung-branch').nth(1).click();
      assert((await reading()) === 'Kalau dekat, jalan kaki.', `kalau: the other branch (${await reading()})`);
      assert((await page.locator('.sambung-also li').allInnerTexts()).some((t) => t.startsWith('Kalau tidak jauh, jalan kaki.')), 'kalau: «tidak jauh» says the same as «dekat»');
      await page.locator('.sambung-rule').nth(1).click();
      assert((await reading()) === 'Kalau sesak, lebih kurang empat puluh minit.', `kalau: the traffic fork (${await reading()})`);
      await page.locator('.sambung-rule').nth(0).click();
    }
    const explorerTexts = await collect();
    if (part === 'sebelum') assert(!explorerTexts.some((t) => LATER_FOR_4.test(t)), 'sebelum: the chapter 4 explorer shows no word from chapters 5 or 7');
    await shot(`${n}-${part}`);

    // Play one round of 8.
    await page.locator('.sambung-play').click();
    let right = 0;
    const dirs = [];
    for (let q = 0; q < 8; q++) {
      await page.waitForSelector('.sambung-round');
      const dir = await page.locator('.sambung-round').getAttribute('data-dir');
      dirs.push(dir);
      if (q === 0) {
        await page.waitForTimeout(300);
        await shot(`${n}-${part}-q`);
      }
      const opts = await page.locator('.sambung-opt').count();
      if (dir !== 'build') assert(opts >= 3 && opts <= 4, `${part} q${q + 1} (${dir}): 3 or 4 options (${opts})`);
      if (dir !== 'build') assert((await page.locator('.sambung-opt[data-right="true"]').count()) === 1, `${part} q${q + 1}: exactly one right option`);
      if (dir === 'build') {
        const answer = await page.locator('.nm-builder').getAttribute('data-answer');
        const bank = await page.locator('.nm-bank .tile').allInnerTexts();
        const tiles = [];
        let rest = answer;
        while (rest.length) {
          const t = bank.filter((b) => rest === b || rest.startsWith(b + ' ')).sort((a, b) => b.length - a.length)[0];
          assert(!!t, `${part}: a tile starts «${rest}»`);
          tiles.push(t);
          rest = rest.slice(t.length).trimStart();
        }
        for (const w of tiles) await page.locator('.nm-bank .tile', { hasText: new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
        if (!fs.existsSync(path.join(OUT, `${n}-${part}-build.png`))) await shot(`${n}-${part}-build`);
        await page.locator('.nm-check').click();
      } else {
        if (dir === 'reply' && !fs.existsSync(path.join(OUT, `${n}-${part}-reply.png`))) await shot(`${n}-${part}-reply`);
        if (dir === 'pick' && !fs.existsSync(path.join(OUT, `${n}-${part}-pick.png`))) await shot(`${n}-${part}-pick`);
        // Answer wrong on the second question (the calm "here is the answer" path), right otherwise.
        await page.locator(`.sambung-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await page.waitForSelector('.nm-feedback .feedback');
      if ((await page.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      const texts = await collect();
      if (part === 'sebelum') assert(!texts.some((t) => LATER_FOR_4.test(t)), `sebelum q${q + 1}: no word from chapters 5 or 7 (${texts.filter((t) => LATER_FOR_4.test(t)).join(' | ')})`);
      if (q === 1 && part === 'sebelum') {
        await page.waitForTimeout(300);
        await shot(`${n}-${part}-feedback`);
      }
      const chartBtn = page.locator('.nm-fb-chart');
      const chartName = (await chartBtn.innerText()).trim();
      if (!chartsShot.has(chartName)) {
        chartsShot.add(chartName);
        await chartBtn.click();
        await page.waitForSelector('.sheet .nm-chart');
        await page.waitForTimeout(200);
        const id = await page.locator('.sheet .nm-chart').getAttribute('data-chart');
        await collect();
        await shot(`chart-${id}`);
        await page.locator('.sheet').evaluate((el) => (el.scrollTop = el.scrollHeight));
        await shot(`chart-${id}-2`);
        await page.locator('.sheet').getByRole('button', { name: '閉じる' }).click();
      }
      await page.locator('.nm-next').click();
    }
    await page.waitForSelector('.nm-score');
    const score = await page.locator('.nm-score').innerText();
    assert(score.includes(`${right}問正解`) && right === 7, `${part}: round of 8 played (${dirs.join(' ')}), ${score}`);
    assert(dirs.includes('reply'), `${part}: the round has a reply question`);
    assert(dirs.includes('build'), `${part}: the round has a build question`);
    const links = page.locator('.sambung-hs-link');
    assert((await links.count()) >= 1, `${part}: the summary links Hanashishou episodes`);
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) assert(new RegExp(`#/play/[a-z-]+/[a-z_]+\\?target=ms&from=katakata&concept=linking&back=%23%2Fsambung%2Fms%2F${part}$`).test(href), `${part}: #/play link with target, concept and back (${href})`);
    if (part === 'kalau') await shot(`${n}-${part}-summary`);
  }
  assert(chartsShot.size === 2, 'both charts were opened from feedback');

  // The record and the mistake log.
  let st = await readState(page);
  for (let k = 0; k < 20 && !st.sambung?.ms?.kalau; k++) {
    await page.waitForTimeout(150);
    st = await readState(page);
  }
  for (const p of PARTS) assert(st.sambung?.ms?.[p]?.plays === 1 && st.sambung.ms[p].best === 7 && st.sambung.ms[p].total === 8, `state.sambung.ms.${p} recorded`);
  const sbMistakes = (st.mistakes?.log ?? []).filter((e) => e.game === 'sambung');
  assert(sbMistakes.length === 5 && sbMistakes.every((e) => /^sambung:ms:[a-z]+:/.test(e.id)), `five mistakes logged with game 'sambung' (${sbMistakes.map((e) => e.id).join(' | ')})`);

  // Sedia Kelas chapter 7 has the drill button; chapter 6 does not.
  await page.goto(BASE + '#/sedia/6');
  await page.waitForSelector('.cp-status');
  assert((await page.locator('.sambung-drill-btn').count()) === 0, 'no 🔗 drill button on chapter 6');
  await page.goto(BASE + '#/sedia/7');
  await page.waitForSelector('.sambung-drill-btn');
  await page.locator('.sambung-drill-btn').scrollIntoViewIfNeeded();
  await shot('06-sedia-c07-button');
  await page.locator('.sambung-drill-btn').click();
  await page.waitForSelector('.sambung-part-item');
  assert(page.url().endsWith('#/sambung/ms'), 'the chapter 7 button opens #/sambung/ms');

  // The Malay interface; any other language in the route falls back to Malay.
  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  await ctx2.addInitScript(seededRandom);
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errors.push(e.message));
  await seed(p2, freshState('ms'));
  await p2.goto(BASE + '#/sambung/en');
  await p2.waitForSelector('.sambung-part-item');
  assert(p2.url().endsWith('#/sambung/ms'), '#/sambung/en falls back to #/sambung/ms (Malay only)');
  await p2.goto(BASE + '#/sambung/ms/sebab');
  await p2.waitForSelector('.sambung-explore');
  await collect(p2);
  await shot('07-sebab-ms-ui', p2);
  await ctx2.close();

  // Kancil dark: the fork and the 👍/👎 pair.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'], colorScheme: 'dark' });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, freshState('en', { palette: 'kancil', theme: 'dark' }));
    await p.goto(BASE + '#/sambung/ms/kalau');
    await p.waitForSelector('.sambung-explore .sb-fork');
    await shot('theme-kancil-dark-kalau', p);
    await p.goto(BASE + '#/sambung/ms/tetapi');
    await p.waitForSelector('.sambung-explore .sb-eval');
    await shot('theme-kancil-dark-tetapi', p);
    await c.close();
  }

  // A first-run deep link: a new device opens #/sambung/ms/kalau; onboarding runs first, then the link opens (not Home).
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '#/sambung/ms/kalau');
    await p.waitForSelector('.onboarding');
    await p.locator('.lang-pick .btn', { hasText: 'English' }).click();
    for (let k = 0; k < 2; k++) await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "I can't hear it" }).click();
    await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "Let's start" }).click();
    await p.waitForSelector('.screen[data-part="kalau"] .sambung-explore');
    assert(p.url().endsWith('#/sambung/ms/kalau'), 'after onboarding a first-run deep link opens its route (#/sambung/ms/kalau), not Home');
    const saved = await readState(p);
    assert(saved?.profile?.onboarded === true, 'onboarding is saved as done');
    await c.close();
  }
  const bad = [...seenMalay].filter((t) => BANNED.test(t));
  assert(bad.length === 0, `no Indonesian or blocked forms in ${seenMalay.size} Malay strings on screen${bad.length ? ': ' + bad.join(' | ') : ''}`);
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
