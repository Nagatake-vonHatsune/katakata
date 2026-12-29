// End-to-end: the quick class (Sam, 29 Dec 2026), #/kilat. From Home with teacher mode off: length, pace, chapters, «Make the class»; the plan's
// minutes add up; a part is drawn again and one is changed to another kind; Start turns teacher mode on; a word round runs as a class run and
// comes back; a reading comes back by its chip; a speaking card is marked; a reload keeps the place; the end lists what was covered and
// what to go over; closing turns teacher mode off again. The next class differs. The learner's saved state is the same at the end. Then a
// class in English and in Japanese, on a phone, in the three interface languages.
// Screenshots go to docs/kilat/ (or KILAT_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/kilat.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.KILAT_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'kilat');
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


const minutesOf = (page) => page.$$eval('.kilat-part .pill', (els) => els.reduce((a, e) => a + parseInt(e.textContent, 10), 0));
const kindsOf = (page) => page.$$eval('.kilat-part', (els) => els.map((e) => e.dataset.kind));
const shot = (page, name, fullPage = false) => page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage });
const choose = (page, name, value) => page.click(`[data-choice="${name}"] [data-value="${value}"]`);
/** No screen of the class is wider than the window. */
const fits = async (page, what) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert(over <= 1, `${what}: nothing runs off the side`);
};
/** Go to the first part of a kind on the timeline. */
const toPart = async (page, kind) => {
  await page.click(`.lesson-stage-btn[data-kind="${kind}"]`);
  await page.waitForSelector(`.kilat-run[data-kind="${kind}"]`);
};

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => {
      throw e;
    });
    await seed(page, learner(), null);
    await page.waitForSelector('.home');
    await page.waitForTimeout(600);
    const before = JSON.stringify(await readState(page));

    // Home, then two taps and Start.
    await page.click('.mode:has-text("Quick class")');
    await hashIs(page, '#/kilat');
    await page.waitForSelector('.kilat-setup');
    assert((await page.$$eval('.kilat-setup [aria-checked="true"]', (x) => x.map((e) => e.dataset.value))).join() === '60,steady,last9,balanced', 'the setup starts on 60 minutes, steady, the last nine chapters, a bit of everything');
    await choose(page, 'minutes', 45);
    await choose(page, 'pace', 'brisk');
    await page.selectOption('.kilat-upto', '12');
    assert((await page.inputValue('.kilat-upto')) === '12' && (await page.getAttribute('[data-choice="minutes"] .on', 'data-value')) === '45', 'the choices stay as they are made');
    await shot(page, 'setup-1280x720');
    await page.click('.kilat-make');
    await hashIs(page, '#/kilat/plan');
    await page.waitForSelector('.kilat-plan');
    assert((await minutesOf(page)) === 45, 'the minutes of the parts add up to 45');
    const kinds = await kindsOf(page);
    assert(kinds[0] === 'warmup' && kinds.at(-1) === 'check' && kinds.includes('speak'), `a warm-up, a check and speaking are in it (${kinds.join(', ')})`);
    await shot(page, 'plan-1280x720', true);

    // Draw a part again, and change what another one is.
    const partText = (i) => page.textContent(`.kilat-part:nth-child(${i + 1}) .kilat-part-steps`);
    const read = kinds.indexOf('read');
    const was = await partText(read);
    await page.click(`[data-part="${read}"] .kilat-again`);
    await page.waitForFunction(([i, t]) => document.querySelector(`.kilat-part:nth-child(${i + 1}) .kilat-part-steps`).textContent !== t, [read, was]);
    assert((await kindsOf(page))[read] === 'read' && (await minutesOf(page)) === 45, '«Another one» gives another text and keeps the minutes');
    assert(await page.evaluate((i) => document.activeElement?.closest('[data-part]')?.dataset.part === String(i), read), 'the focus stays on the part');
    const drill = kinds.indexOf('drill');
    await page.selectOption(`[data-part="${drill}"] .kilat-kind`, 'game');
    await page.waitForFunction((i) => document.querySelectorAll('.kilat-part')[i].dataset.kind === 'game', drill);
    assert(true, 'a drill can become a game');

    // Start: teacher mode comes on, the first part has its clock.
    await page.click('.kilat-start');
    await hashIs(page, '#/kilat/now');
    await page.waitForSelector('.kilat-run[data-kind="warmup"]');
    assert((await page.getAttribute('html', 'data-teacher')) !== null, 'starting the class turns teacher mode on');
    assert(/⏱️ 0:0\d \/ 5:00/.test(await page.textContent('.lesson-clock')), 'the clock counts the warm-up against its 5 minutes');
    await shot(page, 'run-warmup-1280x720');

    // A word round: a class run, there and back.
    await toPart(page, 'recall');
    await page.keyboard.press('1');
    await page.waitForSelector('.class-run');
    await shot(page, 'words-1280x720');
    await page.keyboard.press('r');
    await page.waitForSelector('.class-run[data-revealed="1"]');
    await page.click('.cl-exit');
    await hashIs(page, '#/kilat/now');
    await page.waitForSelector('.kilat-run[data-kind="recall"]');
    assert(true, '✕ on a word round returns to the same part of the class');

    // A reading or a story: the chip comes back.
    await toPart(page, 'read');
    await page.click('.lesson-step[data-step="0"]');
    await page.waitForSelector('#lesson-chip');
    assert(/#\/(bacaan|cerita)\//.test(page.url()), 'the reading opens on its own screen');
    await page.click('#lesson-chip');
    await page.waitForSelector('.kilat-run[data-kind="read"]');
    assert(true, 'the chip on a reading returns to the class');

    // The speaking cards: help on and off, then a mark on each.
    await toPart(page, 'speak');
    await page.click('.lesson-step[data-kind="talk"]');
    await page.waitForSelector('.kilat-talk');
    await shot(page, 'talk-1280x720');
    if (await page.$('.kilat-show')) await page.click('.kilat-show');
    const text = await page.textContent('.kilat-card');
    await page.click('.kilat-help');
    await page.waitForFunction((t) => document.querySelector('.kilat-card').textContent.length > t.length, text);
    assert(true, '«Show help» opens the meanings');
    let cards = 0;
    while (await page.$('.kilat-talk')) {
      const at = await page.getAttribute('.kilat-talk', 'data-card');
      await page.click(`.kilat-mark[data-ok="${cards > 0}"]`);
      cards++;
      await page.waitForFunction((n) => document.querySelector('.kilat-talk')?.dataset.card !== n, at);
    }
    await page.waitForSelector('.kilat-run[data-kind="speak"]');
    assert(new RegExp(`✓ ${cards} / ${cards}`).test(await page.textContent('.lesson-step[data-kind="talk"]')), `the part shows its ${cards} card(s) as marked`);

    // A reload keeps the place; any part can still be swapped.
    await page.reload();
    await page.waitForSelector('.kilat-run[data-kind="speak"]');
    assert(true, 'a reload keeps the class and its place');
    const label = await page.textContent('.lesson-steps');
    await page.click('.kilat-again');
    await page.waitForFunction((x) => document.querySelector('.lesson-steps').textContent !== x || !document.querySelector('.toast'), label);
    assert((await page.getAttribute('.kilat-run', 'data-kind')) === 'speak', 'a part can be drawn again during the class');

    // The break-free end: the check, then what was covered.
    await toPart(page, 'check');
    await page.keyboard.press('1');
    await page.waitForSelector('.class-run');
    const total = Number((await page.textContent('.cl-pos')).split('/')[1]);
    assert(total >= 4, `the check has ${total} questions`);
    for (let i = 0; i < total * 2 + 2 && !(await page.$('.cl-to-lesson')); i++) await page.keyboard.press('ArrowRight');
    await page.click('.cl-to-lesson');
    await page.waitForSelector('.kilat-run[data-kind="check"]');
    await page.click('.kilat-finish');
    await hashIs(page, '#/kilat/done');
    await page.waitForSelector('.kilat-covered');
    assert((await page.$$('.kilat-covered li')).length >= 4, 'the end lists the parts that were done');
    await shot(page, 'done-1280x720');
    await page.click('.kilat-close');
    await page.waitForSelector('.home');
    assert((await page.getAttribute('html', 'data-teacher')) === null, 'closing the class turns teacher mode off again');
    await page.waitForTimeout(600);
    assert(JSON.stringify(await readState(page)) === before, 'the learner’s saved state is as it was before the class');

    // The next class: same settings, other texts.
    await page.goto(BASE + '#/kilat');
    await page.waitForSelector('.kilat-setup');
    assert((await page.getAttribute('[data-choice="pace"] .on', 'data-value')) === 'brisk' && (await page.inputValue('.kilat-upto')) === '12', 'the next class starts from the settings of the last');
    await page.click('.kilat-make');
    await page.waitForSelector('.kilat-plan');
    const second = await page.textContent('.kilat-parts');
    await page.click('.kilat-other');
    await page.waitForFunction((x) => document.querySelector('.kilat-parts').textContent !== x, second);
    assert(true, '«Make a different class» makes another one');

    // On a phone, in each course and interface language.
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
    phone.on('pageerror', (e) => {
      throw e;
    });
    for (const [course, lang, upto] of [['', 'ja', '19'], ['en/', 'ja', '14'], ['ja/', 'ms', '30'], ['en/', 'ms', '3']]) {
      const l = learner();
      l.settings.lang = lang;
      if (course) l.profile.course = course.slice(0, 2);
      await seed(phone, l, null);
      await phone.goto(BASE + `#/${course}kilat`);
      await phone.waitForSelector('.kilat-setup');
      await choose(phone, 'minutes', 120);
      await phone.selectOption('.kilat-upto', upto);
      await fits(phone, `${course || 'ms/'} setup in ${lang}`);
      await phone.click('.kilat-make');
      await phone.waitForSelector('.kilat-plan');
      assert((await minutesOf(phone)) === 120 && (await kindsOf(phone)).includes('break'), `${course || 'ms/'}: a two-hour class with a break`);
      await fits(phone, `${course || 'ms/'} plan in ${lang}`);
      assert(!/kilat\.|teach\.act|undefined|\{\w+\}/.test(await phone.textContent('.kilat-plan')), `${course || 'ms/'} plan in ${lang}: no text is missing`);
      await shot(phone, `plan-${course.slice(0, 2) || 'ms'}-${lang}-390x844`, true);
      await phone.click('.kilat-start');
      await phone.waitForSelector('.kilat-run');
      const n = (await phone.$$('.lesson-stage-btn')).length;
      for (let i = 0; i < n; i++) {
        await phone.locator('.lesson-stage-btn').nth(i).click();
        await phone.waitForSelector(`.kilat-run[data-part-index="${i}"]`);
        const kind = await phone.getAttribute('.kilat-run', 'data-kind');
        await fits(phone, `${course || 'ms/'} part ${i + 1} (${kind})`);
        const steps = (await phone.$$('.lesson-step')).length;
        assert(kind === 'break' ? steps === 0 : steps > 0, `${course || 'ms/'} part ${i + 1} (${kind}) has ${steps} step(s)`);
        for (let k = 0; k < steps; k++) {
          await phone.locator('.lesson-step').nth(k).click();
          await phone.waitForFunction(() => !document.querySelector('.kilat-run'));
          if (await phone.$('.class-run')) await phone.click('.cl-exit');
          else if (await phone.$('.kilat-talk')) {
            if (await phone.$('.kilat-show')) await phone.click('.kilat-show');
            await fits(phone, `${course || 'ms/'} card «${await phone.getAttribute('.kilat-talk', 'data-task')}»`);
            await phone.click('.topbar .icon-btn');
          } else {
            await phone.waitForSelector('#lesson-chip');
            await phone.click('#lesson-chip');
          }
          await phone.waitForSelector(`.kilat-run[data-part-index="${i}"]`);
        }
      }
    }
    console.log('kilat.cjs: all checks passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
