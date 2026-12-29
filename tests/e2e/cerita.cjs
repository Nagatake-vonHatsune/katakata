// End-to-end: the stories (#/cerita, src/views/cerita.ts), from the Home tile and from a chapter page.
// Covers: the list with every story, a story's lines and their meanings (one, then all), the chapter's words, the listen view, a wrong and
// the right answers with the page staying where it is, the finished story saved with its best score and nothing else in the saved state
// changed, the next story, the three interface languages, every story of every open course opening whole, and an unknown story.
// Phone-size screenshots go to docs/cerita/ (or CERITA_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/cerita.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.CERITA_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'cerita');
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

const STORIES = (lang) => {
  const dir = path.join(__dirname, '..', '..', 'content', 'cerita', lang);
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) : [];
};
const SAY = { en: { tile: 'Stories', next: 'Next story' }, ja: { tile: 'ストーリー', next: '次のお話' }, ms: { tile: 'Cerita', next: 'Cerita seterusnya' } };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = (name, opts = {}) => page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
  const ms = STORIES('ms');
  const s4 = ms.find((s) => s.chapter === 4);
  const lineCount = s4.parts.reduce((n, p) => n + p.lines.length, 0);

  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, freshState(lang));
    await page.waitForSelector('.today');
    if (lang === 'en') await shot('home-en', { fullPage: true });

    // Home tile, the list, and the first story marked as the one to read next
    const tile = page.locator('.mode', { hasText: SAY[lang].tile }).first();
    await tile.click();
    await page.waitForSelector('.screen.cerita-list');
    assert(page.url().endsWith('#/cerita'), `(${lang}) the Home tile opens the stories`);
    assert((await page.locator('.cerita-item').count()) === ms.length, `(${lang}) the list has all ${ms.length} stories`);
    assert((await page.locator('.cerita-next').getAttribute('data-story')) === 'c01', `(${lang}) a new learner starts at the first story`);
    await shot(`list-${lang}`, { fullPage: true });

    // from the chapter page
    await page.goto(BASE + '#/sedia/4');
    await page.waitForSelector('.cerita-btn');
    if (lang === 'en') await page.locator('.cerita-btn').scrollIntoViewIfNeeded().then(() => shot('chapter-en'));
    await page.locator('.cerita-btn').click();
    await page.waitForSelector('.screen.cerita[data-story="c04"]');
    assert((await page.locator('.cerita-line').count()) === lineCount, `story 4 (${lang}): all ${lineCount} lines`);
    assert((await page.locator('.cerita-line .bacaan-line-play').count()) === lineCount, `story 4 (${lang}): every line has 🔊`);

    // meanings: one line at a time, then all; none to show with a Malay interface
    if (lang === 'ms') {
      assert((await page.locator('.cerita-meaning, .cerita-meanings').count()) === 0, 'story 4 (ms): no meanings with a Malay interface');
    } else {
      assert((await page.locator('.cerita-meaning:visible').count()) === 0, `story 4 (${lang}): meanings start hidden`);
      await page.locator('.cerita-say').first().click();
      assert((await page.locator('.cerita-meaning:visible').count()) === 1, `story 4 (${lang}): tapping a line shows its own meaning`);
      assert((await page.locator('.cerita-say').first().getAttribute('aria-expanded')) === 'true', `story 4 (${lang}): and says so to a screen reader`);
      await page.locator('.cerita-meanings').click();
      assert((await page.locator('.cerita-meaning:visible').count()) === lineCount, `story 4 (${lang}): «Show meanings» shows them all`);
      await page.locator('.cerita-meanings').click();
      assert((await page.locator('.cerita-meaning:visible').count()) === 0, `story 4 (${lang}): and hides them again`);
    }
    await page.locator('.cerita-words summary').click();
    assert((await page.locator('.cerita-words li').count()) > 5, `story 4 (${lang}): the chapter's words are listed`);
    await shot(`story-${lang}`, { fullPage: true });

    // listen: the text is hidden until asked for
    await page.locator('.bacaan-tab[data-mode="listen"]').click();
    assert((await page.locator('.cerita-line').count()) === 0 && (await page.locator('.bacaan-hidden').count()) === 1, `story 4 (${lang}): listening hides the text`);
    await page.locator('.cerita-reveal').click();
    assert((await page.locator('.cerita-line').count()) === lineCount, `story 4 (${lang}): «Show text» brings it back`);

    // questions: the first one wrong, then right; the page doesn't jump
    const before = await readState(page);
    const qs = page.locator('.bacaan-q');
    const n = await qs.count();
    for (let i = 0; i < n; i++) {
      const right = Number(await qs.nth(i).getAttribute('data-answer'));
      const pick = i === 0 ? (right + 1) % 3 : right;
      const option = qs.nth(i).locator(`.bacaan-option[data-i="${pick}"]`);
      await option.scrollIntoViewIfNeeded();
      const y = await page.evaluate(() => scrollY);
      await option.click();
      await qs.nth(i).locator('.bacaan-feedback').waitFor();
      assert(Math.abs((await page.evaluate(() => scrollY)) - y) < 200, `story 4 (${lang}): question ${i + 1}, the page stays where it is`);
    }
    assert((await page.locator('.cerita-finished').count()) === 1, `story 4 (${lang}): the end of the story`);
    assert((await page.locator('.cerita-after').innerText()).includes(SAY[lang].next), `story 4 (${lang}): on to the next one`);
    await page.locator('.cerita-after').scrollIntoViewIfNeeded();
    await shot(`end-${lang}`);
    await page.waitForTimeout(700);
    const after = await readState(page);
    assert(after.cerita?.c04?.best === n - 1 && after.cerita.c04.total === n, `story 4 (${lang}): saved as ${n - 1} of ${n}`);
    assert(JSON.stringify(after.srs) === JSON.stringify(before.srs), `story 4 (${lang}): the review schedule is unchanged`);
    await page.locator('.cerita-after').click();
    await page.waitForSelector('.screen.cerita[data-story="c05"]');
    await page.goto(BASE + '#/cerita');
    await page.waitForSelector('.cerita-done');
    assert((await page.locator('.cerita-item[data-story="c04"] .cerita-done').innerText()).includes(`${n - 1}`), `(${lang}) the list shows it as read, with the score`);
    if (lang === 'ja') await shot('list-read-ja', { fullPage: true });
  }

  // every story of the open courses opens whole
  await seed(page, freshState('en'));
  await page.waitForSelector('.today');
  for (const [lang, at] of [['ms', ''], ['en', 'en/']]) {
    for (const s of STORIES(lang)) {
      await page.goto(`${BASE}#/${at}cerita/${s.id}`);
      await page.waitForSelector(`.screen.cerita[data-story="${s.id}"] .cerita-line`);
      const text = await page.locator('.screen.cerita').innerText();
      assert(text.includes(s.title.text) && !/undefined|[{}]/.test(text), `${lang} ${s.id}: «${s.title.text}»`);
    }
    if (STORIES(lang).length) await shot(`last-${lang}`, { fullPage: true });
  }

  await page.goto(BASE + '#/cerita/c99');
  await page.waitForSelector('.screen.cerita-list');
  assert(true, 'an unknown story opens the list');

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
