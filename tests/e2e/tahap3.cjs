// End-to-end: Tahap 3 (#/tahap3), Stage 3 after the chapters and Lanjutan. Covers: the home tile; a chapter 1 learner sees the hub
// locked (a deep link falls back to it); a chapter 17 learner gets in, in three interface languages; for every unit: the three
// parts, the ten word cards and a full word round (one wrong answer in Bab 3), the spoken / formal pairs and a full register
// round (one wrong answer in Bab 6), the passage (eight lines or more, five questions answered, listen hides the text); nothing
// written to learner data; a teacher's device sees it at once. Phone-size screenshots go to docs/tahap3/ (or TAHAP3_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/tahap3.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.TAHAP3_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'tahap3');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

function freshState(lang, srs = {}) {
  return {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    profile: { name: 'Tanaka', onboarded: true, voice: 'none' },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true },
    srs, kanaSeen: {}, frames: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {}, howToSeen: {},
  };
}
const learnerAt = (ch, lang) => freshState(lang, { [`ms-c${String(ch).padStart(2, '0')}-001`]: { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } });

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


const BANNED = /\b(fon|lupakan|set|hari minggu|sepeda|kantor|bisa)\b/i;

async function answerRound(page, kind, n, wrongAt = -1) {
  for (let i = 0; i < n; i++) {
    await page.waitForSelector('.tahap3-round .tahap3-opt');
    const right = page.locator('.tahap3-opt[data-right="true"]');
    assert((await right.count()) === 1, `${kind} question ${i + 1}: one right option`);
    if (i === wrongAt) {
      await page.locator('.tahap3-opt[data-right="false"]').first().click();
      assert((await page.locator('.tahap3-opt.opt-answer').count()) === 1, `${kind}: a wrong answer marks the right option`);
    } else await right.click();
    await page.waitForSelector('.nm-feedback .feedback');
    await page.locator('.nm-next').click();
  }
  await page.waitForSelector('.tahap3-summary');
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  await ctx.addInitScript(seededRandom);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = (name, opts = {}) => page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
  const msTexts = async () => (await page.locator('[lang="ms"]').allInnerTexts()).join(' \n ');

  // a chapter 1 learner: the tile is there, the hub is locked, a deep link falls back to the hub
  await seed(page, freshState('en'));
  await page.waitForSelector('.today');
  const tile = page.locator('.modes .mode:has-text("Tahap 3")');
  assert((await tile.count()) === 1, 'home: the Tahap 3 tile is there');
  await tile.click();
  await page.waitForSelector('.screen.tahap3');
  assert((await page.locator('.tahap3-locked').count()) === 1, 'chapter 1: the hub says it opens at chapter 17');
  assert((await page.locator('.tahap3-unit').count()) === 6, 'six units listed');
  assert(await page.locator('.tahap3-unit[data-unit="1"]').isDisabled(), 'chapter 1: the units are locked');
  assert((await page.locator('.konsep-hub-link').count()) === 0, 'chapter 1: no ladder line on the locked hub');
  await page.goto(BASE + '#/tahap3/2/laras');
  await page.waitForSelector('.screen.tahap3 .tahap3-locked');
  assert((await page.locator('.tahap3-round, .tahap3-laras').count()) === 0, 'chapter 1: a deep link falls back to the locked hub');

  // a chapter 17 learner, in each interface language
  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, learnerAt(17, lang));
    await page.goto(BASE + '#/tahap3');
    await page.waitForSelector('.tahap3-unit[data-unit="1"]');
    assert((await page.locator('.tahap3-locked').count()) === 0, `chapter 17 (${lang}): the hub is open`);
    assert(!(await page.locator('.tahap3-unit[data-unit="6"]').isDisabled()), `chapter 17 (${lang}): unit 6 is open`);
    // the concept ladders that list Tahap 3 at B1 (Sam, 22 Dec 2026, «Add to ladders»)
    const ladders = await page.locator('.konsep-hub-link a').evaluateAll((as) => as.map((a) => a.getAttribute('data-concept')));
    assert(ladders.join() === 'time-dates,requests-politeness,linking,passive,register', `chapter 17 (${lang}): the ladder line links the five concepts («${ladders.join()}»)`);
    await shot(`hub-${lang}`, { fullPage: true });
  }
  // the register ladder: B1 is Tahap 3 Laras bahasa, six units, each opening its unit's register round
  await page.goto(BASE + '#/konsep/register');
  await page.waitForSelector('.konsep-block');
  const laras = page.locator('a[data-kind="app"][href^="#/tahap3/"]');
  assert((await laras.count()) === 6, `the register ladder links six Tahap 3 Laras pages (${await laras.count()})`);
  assert((await laras.first().innerText()).startsWith('🎓 Tahap 3 · Bab 1'), `a Tahap 3 line names the stage and the unit («${await laras.first().innerText()}»)`);
  await laras.nth(1).click();
  await page.waitForSelector('.screen.tahap3-laras[data-unit="2"]');
  assert(page.url().endsWith('#/tahap3/2/laras'), 'the second line opens #/tahap3/2/laras');

  const before = await readState(page);
  await seed(page, learnerAt(17, 'en'));
  const start = await readState(page);
  for (const unit of [1, 2, 3, 4, 5, 6]) {
    await page.goto(BASE + `#/tahap3/${unit}`);
    await page.waitForSelector(`.tahap3-unit-screen[data-unit="${unit}"]`);
    assert((await page.locator('.tahap3-part').count()) === 3, `Bab ${unit}: three parts`);
    if (unit === 1) await shot('unit-1', { fullPage: true });

    // Kata baharu: ten cards, a full round
    await page.locator('.tahap3-part[data-part="kata"]').click();
    await page.waitForSelector('.tahap3-kata');
    assert((await page.locator('.tahap3-card').count()) === 10, `Bab ${unit}: ten word cards`);
    const ms = await msTexts();
    assert(!BANNED.test(ms), `Bab ${unit}: no retired or Indonesian words on the cards`);
    if (unit === 2) await shot('kata-2', { fullPage: true });
    await page.locator('.tahap3-play').first().click();
    await answerRound(page, `Bab ${unit} kata`, 8, unit === 3 ? 2 : -1);
    const score = await page.locator('.nm-score').innerText();
    assert(score.includes(unit === 3 ? '7' : '8') && score.includes('8'), `Bab ${unit} kata: the summary scores the round (${score})`);
    if (unit === 1) await shot('kata-summary', { fullPage: true });

    // Laras bahasa: pairs, a full round
    await page.goto(BASE + `#/tahap3/${unit}/laras`);
    await page.waitForSelector('.tahap3-laras');
    const pairs = await page.locator('.tahap3-pair').count();
    assert(pairs >= 5, `Bab ${unit}: ${pairs} spoken / formal pairs`);
    if (unit === 4) await shot('laras-4', { fullPage: true });
    await page.locator('.tahap3-play').first().click();
    if (unit === 5) {
      await page.waitForSelector('.tahap3-round');
      await shot('laras-round');
    }
    await answerRound(page, `Bab ${unit} laras`, pairs, unit === 6 ? 0 : -1);

    // Bacaan & dengar: the passage, read and listen, five questions
    await page.goto(BASE + `#/tahap3/${unit}/bacaan`);
    await page.waitForSelector('.screen.bacaan .bacaan-line');
    assert((await page.locator('.bacaan-line').count()) >= 8, `Bab ${unit}: the passage has eight lines or more`);
    assert((await page.locator('.bacaan-q').count()) === 5, `Bab ${unit}: five questions`);
    assert(!/\{|\}/.test(await page.locator('.bacaan-passage').innerText()), `Bab ${unit}: every slot is filled`);
    for (const q of await page.locator('.bacaan-q').all()) {
      const answer = Number(await q.getAttribute('data-answer'));
      await q.locator('.bacaan-option').nth(answer).click();
    }
    await page.waitForSelector('.bacaan-score');
    assert((await page.locator('.bacaan-score').innerText()).includes('5'), `Bab ${unit}: five of five right`);
    if (unit === 2) await shot('bacaan-2', { fullPage: true });
    await page.locator('.bacaan-tab[data-mode="listen"]').click();
    await page.waitForSelector('.bacaan-hidden');
    assert((await page.locator('.bacaan-line').count()) === 0, `Bab ${unit}: listen hides the text`);
    await page.locator('.topbar .icon-btn').first().click();
    await page.waitForSelector(`.tahap3-unit-screen[data-unit="${unit}"]`);
  }
  const after = await readState(page);
  assert(JSON.stringify(after.srs) === JSON.stringify(start.srs), 'practice only: the review schedule is unchanged');
  assert(JSON.stringify(after.mistakes ?? []) === JSON.stringify(start.mistakes ?? []), 'practice only: no mistakes logged');
  void before;

  // a teacher's device sees it at once
  await seed(page, freshState('en'), { on: true, translations: false, lajuTimer: false, autoplay: false });
  await page.goto(BASE + '#/tahap3');
  await page.waitForSelector('.tahap3-unit[data-unit="1"]');
  assert(!(await page.locator('.tahap3-unit[data-unit="1"]').isDisabled()), "a teacher's device: the units are open");

  assert(errors.length === 0, 'no page errors: ' + errors.join(' | '));
  await browser.close();
  console.log('tahap3 e2e passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
