// End-to-end: the action line and the gentle nudge (src/views/action.ts, src/core/nudge.ts; Sam, 22 Dec 2026). Covers: every
// trainer's round opens with its action line, above the question, in the three interface languages; a learner who pauses gets one
// tip and an outline round the whole set of options (never the right one), the tip covers neither, focus stays where it was and
// the live region holds the words; answering, ✕ and Escape take it away and no other comes in the rest that follows; after an
// answer it points at Next; the word tiles, then Check; none in Ujian, in teacher mode, with the setting off, or behind a
// dialog; with reduced motion the outline never pulses. The page's clock is Playwright's, so nothing here really waits.
// Screenshots go to docs/nudge/ (or NUDGE_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/nudge.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.NUDGE_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'nudge');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

const learner = (lang, settings = {}) => ({
  schemaVersion: 1,
  createdAt: new Date().toISOString(),
  profile: { name: 'Tanaka', onboarded: true, voice: 'none' },
  settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, ...settings },
  srs: { 'ms-c17-001': { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } },
  kanaSeen: {}, frames: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {}, howToSeen: { kad: true, cari: true, susun: true, reply: true },
});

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
          else tx.objectStore('kv').delete('teacher');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    [state, teacher],
  );
  await page.reload();
}

const tipShown = (page) => page.locator('.nudge-tip:not([hidden])').count().then((n) => n > 0);
const outlined = (page) => page.$$eval('.nudge-target', (els) => els.map((e) => e.className));
const wait = (page, s) => page.clock.runFor(s * 1000);
/** The first thing under the top bar of a round is its action line, in bold, with the question after it. */
const opening = (page) =>
  page.evaluate(() => {
    const line = document.querySelector('[data-action]');
    if (!line) return null;
    const box = line.getBoundingClientRect();
    const work = document.querySelector('.options, .tiles-bank, .cari-board, .nm-q-stage');
    return { kind: line.dataset.action, text: line.innerText.trim(), above: !work || box.bottom <= work.getBoundingClientRect().top + 1, bold: Number(getComputedStyle(line).fontWeight) >= 700, wide: document.documentElement.scrollWidth <= innerWidth };
  });

// One round per trainer: the route, then the selector that starts it.
const ROUNDS = [
  ['nombor/nombor', '.nm-play'],
  ['kala/ms/sudah', '.nm-play'],
  ['kala/en/past', '.nm-play'],
  ['banding/ms/lebih', '.nm-play'],
  ['sambung/ms/sebab', '.nm-play'],
  ['sifat/ms/warna', '.nm-play'],
  ['sifat/ms/abc/a', '.nm-play'],
  ['silap/ms/ganti/a', '.nm-play'],
  ['lanjut/simpulan/hati', '.nm-play'],
  ['lanjut/imbuhan/ber', '.nm-play'],
  ['tahap3/1/kata', '.nm-play'],
  ['tahap3/1/laras', '.nm-play'],
];

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const phone = async (opts = {}) => {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], defaultBrowserType: undefined, ...opts });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.install();
    return page;
  };

  // ---- 1. Every trainer opens with its action line ----
  for (const lang of ['en', 'ja', 'ms']) {
    const page = await phone();
    await seed(page, learner(lang));
    for (const [route, start] of ROUNDS) {
      await page.goto(BASE + '#/');
      await page.goto(BASE + '#/' + route);
      await page.locator(start).first().waitFor({ timeout: 10000 }).catch(() => null); // the app may still be starting after the reload
      if (!(await page.locator(start).count())) throw new Error(`no Play on ${route}: ${await page.evaluate(() => location.hash)}`);
      await page.locator(start).first().click();
      await page.waitForSelector('.nm-round [data-action]');
      const o = await opening(page);
      assert(o && o.text && !/action\.|\{btn\}/.test(o.text) && o.above && o.bold && o.wide, `${lang} ${route}: opens with «${o && o.text}» (${o && o.kind}), above the question's work`);
    }
    await page.goto(BASE + '#/bacaan/2');
    await page.waitForSelector('.bacaan [data-action=read]');
    if (lang === 'en') await page.screenshot({ path: path.join(OUT, 'action-bacaan-en.png') });
    await page.context().close();
  }

  // ---- 2. A learner who pauses ----
  {
    const page = await phone();
    await seed(page, learner('en'));
    await page.goto(BASE + '#/silap/ms/ganti/a');
    await page.locator('.nm-play').click();
    await page.waitForSelector('.silap-round .options');
    const gap = page.locator('.silap-gap');
    if (await gap.count()) assert(await gap.evaluate((p) => {
      const range = document.createRange();
      const before = p.firstChild.nodeType === 3 && p.firstChild.data.trim() ? p.firstChild : p.lastChild;
      range.selectNodeContents(before);
      const t = range.getClientRects()[0];
      const b = p.querySelector('.silap-blank').getBoundingClientRect();
      return Math.abs((t.top + t.bottom) / 2 - (b.top + b.bottom) / 2) < 8 || t.width + b.width > p.clientWidth;
    }), 'the sentence with the gap reads on one line');
    await wait(page, 15);
    assert(!(await tipShown(page)) && !(await outlined(page)).length, 'no tip after 15 seconds');
    const focusBefore = await page.evaluate(() => document.activeElement && document.activeElement.className);
    await wait(page, 50);
    assert(await tipShown(page), 'a tip after a long pause');
    const now = await page.evaluate(() => {
      const r = (e) => e.getBoundingClientRect();
      const tip = r(document.querySelector('.nudge-tip'));
      const target = document.querySelector('.nudge-target');
      const t = r(target);
      return {
        apart: tip.top >= t.bottom || tip.bottom <= t.top,
        inView: tip.top >= 0 && tip.bottom <= innerHeight && tip.left >= 0 && tip.right <= innerWidth,
        whole: target.classList.contains('options') && target.querySelectorAll('.opt').length > 1 && !target.querySelector('.nudge-target'),
        live: document.querySelector('.nudge-live[role=status]').textContent,
        seen: document.querySelector('.nudge-text').textContent,
        active: document.activeElement && document.activeElement.className,
        x: document.querySelector('.nudge-close').getAttribute('aria-label'),
      };
    });
    assert(now.whole, 'the outline goes round all the options, not the right one');
    assert(now.apart && now.inView, 'the tip is on the screen and covers none of them');
    assert(now.live && now.seen.includes(now.live) && now.active === focusBefore, `the live region says «${now.live}» and focus has not moved`);
    assert(now.x === 'Close this tip', 'the ✕ is named');
    await page.screenshot({ path: path.join(OUT, 'nudge-options-en.png') });
    await page.locator('.options .opt[data-right=true]').first().click();
    await page.waitForSelector('.nm-next');
    assert(!(await tipShown(page)) && !(await outlined(page)).length, 'an answer takes the tip away');
    await wait(page, 70);
    assert(!(await tipShown(page)), 'then a rest: no tip in the next minute');
    await wait(page, 80);
    assert(await tipShown(page) && (await outlined(page)).join().includes('nm-next'), 'a long pause after an answer points at Next');
    assert((await page.locator('.nudge-text').innerText()).includes('"Next"'), 'and names the button');
    await page.screenshot({ path: path.join(OUT, 'nudge-next-en.png') });
    await page.keyboard.press('Tab');
    assert(await tipShown(page), 'Tab keeps the tip');
    await page.locator('.nudge-close').click();
    assert(!(await tipShown(page)), '✕ closes the tip');
    await wait(page, 300);
    assert(!(await tipShown(page)), 'and none comes back in the next five minutes');
    await page.context().close();
  }

  // ---- 3. Word tiles: the bank first, then Check; a dialog holds the clock; Escape closes ----
  {
    const page = await phone({ reducedMotion: 'reduce' });
    await seed(page, learner('en'));
    await page.goto(BASE + '#/tahap3/1/laras');
    await page.goto(BASE + '#/silap/ms/susunan/a');
    await page.locator('.nm-play').click();
    for (let k = 0; k < 8 && !(await page.locator('.nm-builder').count()); k++) {
      await page.locator('.options .opt[data-right=true]').first().click();
      await page.locator('.nm-next').click();
    }
    await page.waitForSelector('.nm-builder');
    await wait(page, 60);
    assert((await outlined(page)).join().includes('tiles-bank'), 'building: the words are outlined');
    assert((await page.evaluate(() => getComputedStyle(document.querySelector('.nudge-target')).animationName)) === 'none', 'reduced motion: the outline does not pulse');
    await page.screenshot({ path: path.join(OUT, 'nudge-build-en.png') });
    await page.keyboard.press('Escape');
    assert(!(await tipShown(page)), 'Escape closes the tip');
    while (await page.locator('.nm-bank .tile').count()) await page.locator('.nm-bank .tile').first().click();
    await wait(page, 700);
    assert((await outlined(page)).join().includes('nm-check'), 'with every word placed, Check is outlined');
    await page.context().close();
  }

  // ---- 4. Where there is none ----
  {
    const page = await phone();
    await seed(page, learner('en'));
    await page.goto(BASE + '#/ujian/20');
    await page.waitForSelector('.ujian-run [data-action]');
    await wait(page, 100);
    assert(!!(await page.locator('.ujian-run').count()) && !(await tipShown(page)), 'Ujian: an action line, but no tip in a timed test');
    await page.goto(BASE + '#/settings');
    const sw = page.locator('label.setting', { hasText: 'Show a tip when I pause for a long time' }).locator('input');
    assert(await sw.isChecked(), 'Settings: the tips are on at first, also for a learner saved before they existed');
    await sw.uncheck();
    await page.goto(BASE + '#/silap/ms/ganti/a');
    await page.locator('.nm-play').click();
    await wait(page, 100);
    assert(!(await tipShown(page)), 'switched off: no tip');
    await page.context().close();

    const tv = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    tv.on('pageerror', (e) => errors.push(e.message));
    await tv.clock.install();
    await seed(tv, learner('ja'), { on: true });
    await tv.goto(BASE + '#/silap/ms/ganti/a');
    await tv.locator('.nm-play').click();
    await tv.waitForSelector('.silap-round [data-action]');
    await wait(tv, 100);
    assert(!(await tipShown(tv)), 'teacher mode: the teacher sets the pace, no tip');
    await tv.goto(BASE + '#/');
    await tv.waitForSelector('.launcher');
    await tv.click('.launch-item >> nth=3');
    await tv.click('[data-act=dialogue]');
    await tv.click('.launch-start');
    await tv.keyboard.press('ArrowRight');
    await tv.waitForSelector('.class-run[data-kind=reply] .cl-action');
    assert((await tv.locator('.cl-action').first().innerText()).includes('番号を言おう'), 'class run: the class is told to say the number');
    await tv.screenshot({ path: path.join(OUT, 'class-reply-ja.png') });
    await wait(tv, 100);
    assert(!(await tipShown(tv)), 'class run: no tip');
    await tv.close();
  }

  // ---- 5. A chapter session: cards, choices, tiles ----
  {
    const page = await phone({ colorScheme: 'dark' });
    await seed(page, learner('ja', { theme: 'dark' }));
    await page.goto(BASE + '#/sedia/1');
    await page.locator('.btn-primary').first().click();
    const seen = new Set();
    for (let k = 0; k < 40 && seen.size < 4; k++) {
      await page.waitForSelector('.session [data-action]');
      const kind = await page.locator('.session [data-action]').first().getAttribute('data-action');
      if (!seen.has(kind)) {
        seen.add(kind);
        const o = await opening(page);
        assert(o.text && o.above && o.wide, `session: «${o.text}» (${kind})`);
        await page.screenshot({ path: path.join(OUT, `session-${kind}-ja-dark.png`) });
      }
      if (await page.locator('.btn-dontknow').count()) await page.locator('.btn-dontknow').click();
      await page.locator('.btn-next').click();
    }
    assert(seen.has('learn') && seen.has('pick'), `the session's steps name their action (${[...seen].join(', ')})`);
    await page.context().close();
  }

  await browser.close();
  assert(!errors.length, `no page errors ${errors.join(' | ')}`);
  console.log('nudge.cjs: all passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
