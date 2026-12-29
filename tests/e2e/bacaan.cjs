// End-to-end: the chapter reading passage (#/bacaan/<chapter>), opened from the chapter screen's «Reading & listening» button.
// Covers: the button on every chapter screen, the read view (lines with 🔊, meanings toggle), the listen view (text
// hidden, then shown), answering every question (feedback, score), «New passage», the three interface languages, an unknown
// chapter, and that the screen writes nothing to learner data. Phone-size screenshots go to docs/bacaan/ (or BACAAN_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/bacaan.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
/** The last chapter of the course (one file a chapter, none left out). */
const LAST = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'ms', 'kelas')).filter((f) => /^c\d\d\.json$/.test(f)).length;
const OUT = process.env.BACAAN_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'bacaan');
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

async function seed(page, state, teacher = false) {
  await page.goto(BASE);
  await page.evaluate(
    ([s, on]) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(s, 'state');
          tx.objectStore('kv').put({ on, translations: false, lajuTimer: false, autoplay: false }, 'teacher');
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

const SAY = {
  en: { button: 'Reading & listening', score: 'right.' },
  ja: { button: '読む・聞く', score: '正解。' },
  ms: { button: 'Bacaan & dengar', score: 'betul.' },
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = (name, opts = {}) => page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });

  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, freshState(lang));
    await page.waitForSelector('.today');
    const before = JSON.stringify((await readState(page)).srs);

    // the button on the chapter screen opens the passage
    await page.goto(BASE + '#/sedia/4');
    await page.waitForSelector('.bacaan-btn');
    assert((await page.locator('.bacaan-btn').innerText()).includes(SAY[lang].button), `chapter 4 (${lang}): the button reads «${SAY[lang].button}»`);
    await page.locator('.bacaan-btn').click();
    await page.waitForSelector('.screen.bacaan[data-chapter="4"]');
    assert(page.url().endsWith('#/bacaan/4'), `chapter 4 (${lang}): the button opens #/bacaan/4`);

    // read view: lines, each with its own play button
    const lines = await page.locator('.bacaan-line').count();
    assert(lines >= 3, `chapter 4 (${lang}): ${lines} lines shown`);
    assert((await page.locator('.bacaan-line-play').count()) === lines, `chapter 4 (${lang}): every line has 🔊`);
    if (lang !== 'ms') {
      assert((await page.locator('.bacaan-meaning').count()) === 0, `chapter 4 (${lang}): meanings start hidden`);
      await page.locator('.bacaan-meanings').click();
      assert((await page.locator('.bacaan-meaning').count()) === lines, `chapter 4 (${lang}): «Show meanings» shows one under each line`);
    } else {
      assert((await page.locator('.bacaan-meanings').count()) === 0, 'chapter 4 (ms): no meanings toggle with a Malay interface');
    }
    if (lang === 'en') await shot('read-c04-en', { fullPage: true });

    // answer every question: the right one each time, so the score is full
    const qs = page.locator('.bacaan-q');
    const n = await qs.count();
    assert(n >= 3, `chapter 4 (${lang}): ${n} questions`);
    for (let i = 0; i < n; i++) {
      const q = qs.nth(i);
      const answer = await q.getAttribute('data-answer');
      await q.locator(`.bacaan-option[data-i="${answer}"]`).click();
      await page.waitForSelector(`.bacaan-q:nth-child(${i + 1}) .bacaan-feedback`);
      assert((await qs.nth(i).locator('.bacaan-option.correct').count()) === 1, `chapter 4 (${lang}): question ${i + 1} marks the right answer`);
      assert(await qs.nth(i).locator('.bacaan-option').first().isDisabled(), `chapter 4 (${lang}): question ${i + 1} locks after an answer`);
    }
    const score = await page.locator('.bacaan-score').innerText();
    assert(score.includes(String(n)) && score.includes(SAY[lang].score), `chapter 4 (${lang}): score «${score}»`);

    // listen view: text hidden, then shown on request
    await page.locator('.bacaan-tab[data-mode="listen"]').click();
    await page.waitForSelector('.screen.bacaan[data-mode="listen"]');
    assert((await page.locator('.bacaan-line').count()) === 0 && (await page.locator('.bacaan-hidden').count()) === 1, `listen (${lang}): the text is hidden`);
    if (lang === 'ja') await shot('listen-c04-ja', { fullPage: true });
    await page.locator('.bacaan-reveal').click();
    assert((await page.locator('.bacaan-line').count()) === lines, `listen (${lang}): «Show text» brings the lines back`);

    // a new passage clears the answers
    await page.locator('.bacaan-again').click();
    assert((await page.locator('.bacaan-feedback').count()) === 0, `new passage (${lang}): the answers are cleared`);

    // nothing written to learner data
    assert(JSON.stringify((await readState(page)).srs) === before, `(${lang}): the review schedule is unchanged`);
  }

  // every chapter screen has the button, and each passage opens (teacher mode, where the Malay chapters from 19 on show too)
  await seed(page, freshState('en'), true);
  await page.waitForSelector('.today');
  for (let c = 1; c <= LAST; c++) {
    await page.goto(BASE + '#/sedia/' + c);
    await page.waitForSelector('.bacaan-btn');
    await page.goto(BASE + '#/bacaan/' + c);
    await page.waitForSelector(`.screen.bacaan[data-chapter="${c}"] .bacaan-line`);
  }
  assert(true, `chapters 1 to ${LAST}: the button is there and each passage opens`);

  // the second text of a chapter: its button, its own lines and questions, the picture only on the first, and back again
  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, freshState(lang));
    await page.waitForSelector('.today');
    await page.goto(BASE + '#/bacaan/7');
    await page.waitForSelector('.screen.bacaan[data-part="1"] .bacaan-line');
    const first = await page.locator('.bacaan h2').innerText();
    await page.locator('.bacaan-text[data-text="2"]').click();
    await page.waitForSelector('.screen.bacaan[data-part="2"] .bacaan-line');
    assert(page.url().endsWith('#/bacaan/7/2'), `chapter 7 (${lang}): «Text 2» opens #/bacaan/7/2`);
    assert((await page.locator('.bacaan h2').innerText()) !== first, `chapter 7 (${lang}): with another text`);
    assert((await page.locator('.bacaan-picture').count()) === 0, `chapter 7 (${lang}): the picture belongs to the first text`);
    const n = await page.locator('.bacaan-q').count();
    assert(n === 5, `chapter 7 (${lang}): five questions`);
    for (let i = 0; i < n; i++) await page.locator('.bacaan-q').nth(i).locator(`.bacaan-option[data-i="${await page.locator('.bacaan-q').nth(i).getAttribute('data-answer')}"]`).click();
    await page.waitForSelector('.bacaan-score');
    if (lang === 'ja') await shot('second-c07-ja', { fullPage: true });
    await page.locator('.bacaan-text[data-text="1"]').click();
    await page.waitForSelector('.screen.bacaan[data-part="1"]');
  }
  await seed(page, freshState('en'), true);
  await page.waitForSelector('.today');
  for (let c = 1; c <= LAST; c++) {
    await page.goto(BASE + `#/bacaan/${c}/2`);
    await page.waitForSelector(`.screen.bacaan[data-chapter="${c}"][data-part="2"] .bacaan-line`);
    assert(!/[{}]/.test(await page.locator('.screen.bacaan').innerText()), `chapter ${c}: the second text opens with every slot filled`);
  }

  // reading pictures (content/visuals/bacaan.json): a ready chapter shows its picture, loaded, with alt text; others show none
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'visuals', 'bacaan.json'), 'utf8')).chapters;
  for (let c = 1; c <= LAST; c++) {
    const v = manifest[String(c)];
    await page.goto(BASE + '#/bacaan/' + c);
    await page.waitForSelector(`.screen.bacaan[data-chapter="${c}"] .bacaan-line`);
    const img = page.locator('.bacaan-picture img');
    if (v && v.ready) {
      await img.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => { const i = document.querySelector('.bacaan-picture img'); return i && i.complete && i.naturalWidth > 0; });
      const alt = await img.getAttribute('alt');
      assert(alt === v.alt.en, `chapter ${c}: the picture loads, with its English alt text`);
    } else {
      assert((await img.count()) === 0, `chapter ${c}: no picture shown`);
    }
  }
  await page.goto(BASE + '#/bacaan/1');
  await page.waitForSelector('.bacaan-q');
  await shot('read-c01-en', { fullPage: true });

  // an unknown chapter goes back to the chapter list
  await page.goto(BASE + '#/bacaan/99');
  await page.waitForFunction(() => location.hash === '#/sedia');
  assert(true, 'an unknown chapter opens the chapter list');

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
