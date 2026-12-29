// End-to-end: Revision (#/kaji): finished chapters turned into revision (Sam, 24 Dec 2026: «new game plus … so that the app can still serve
// as a revision tool and the concept refining»). A new learner is told what opens it; a learner with chapters 1 to 4 finished gets the block
// 1 to 3 from Home and from a chapter page, plays the mixed practice and comes back to the block, fails and then passes the level 1 test,
// which opens level 2 with «Play again, one level up»; what was learnt before is still there. The English course and the Japanese and Malay
// interfaces open too. Screenshots go to docs/kaji/ (or KAJI_SHOT_DIR). Run against a preview server on 4173: node tests/e2e/kaji.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.KAJI_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'kaji');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const NOW = Date.now();
const DAY = 86400000;
const pack = (lang, n) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', lang, 'kelas', `c${String(n).padStart(2, '0')}.json`), 'utf8'));

/** A learner whose class prep is done for these chapters: an old saved copy, from before Revision (no `kaji`, no `ideas`). */
function learner(lang, chapters, course) {
  const srs = {};
  for (const n of chapters) for (const c of pack(course || 'ms', n).cards) srs[c.id] = { ease: 2.5, interval: 10, reps: 3, due: NOW + 5 * DAY, lapses: 0, last: NOW - DAY };
  return {
    schemaVersion: 1,
    createdAt: new Date(NOW - 30 * DAY).toISOString(),
    profile: { name: 'Test Learner', onboarded: true, voice: 'none', ...(course ? { course } : {}) },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, nudge: false },
    srs,
    kanaSeen: {},
    frames: Object.fromEntries(chapters.flatMap((n) => (pack(course || 'ms', n).frames ?? pack(course || 'ms', n).patterns).map((f) => [f.id, { tries: 1, correct: 1 }]))),
    myHooks: {},
    questions: [],
    reports: [],
    stamps: chapters.map((n) => ({ id: `st-ready-${n}`, kind: 'ready', date: '2026-12-01', chapter: n, ...(course ? { course } : {}) })),
    studySeconds: {},
    howToSeen: { kad: true, cari: true, susun: true, reply: true },
    scores: { bestSession: 0, bestCombo: 0, fastestMs: 0, total: 0, lajuBest: 0, lajuPlays: 0 },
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
          tx.objectStore('kv').delete('teacher');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    state,
  );
  await page.reload();
}
const readState = async (page) => {
  await page.waitForTimeout(600); // the app saves a moment after a change
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get('state');
          g.onsuccess = () => resolve(g.result);
        };
      }),
  );
};

/** Play a practice session to its summary, taking whatever answer comes first. */
async function play(page) {
  for (let turn = 0; turn < 90; turn++) {
    await page.waitForSelector('.summary, .opt:enabled, .tiles-bank .tile, .kad-show, .rate-row, .btn-next');
    if (await page.locator('.summary').count()) return turn;
    if (await page.locator('.tiles-bank .tile').count()) {
      while (await page.locator('.tiles-bank .tile').count()) await page.locator('.tiles-bank .tile').first().click();
      await page.locator('.susun-check, .step-body .btn-primary').first().click();
    } else if (await page.locator('.kad-show').count()) {
      await page.locator('.kad-show').click();
    } else if (await page.locator('.opt:enabled').count()) {
      await page.locator('.opt:enabled').first().click();
    }
    if (await page.locator('.rate-row').count()) await page.locator('.rate-good').click();
    else await page.locator('.btn-next:visible').first().click();
    await page.waitForTimeout(40);
  }
  throw new Error('FAILED: the practice never ended');
}

/** Take the test on screen: the first `wrong` questions wrong, the rest right. Returns how many questions it had. */
async function takeTest(page, wrong) {
  // The title alone: the clock stands right after it.
  const total = Number((await page.textContent('.ujian-run .topbar-title')).match(/1 \/ (\d+)$/)[1]);
  for (let q = 0; q < total; q++) {
    await page.waitForFunction(([n, all]) => document.querySelector('.ujian-run .topbar-title')?.textContent.trim().endsWith(` ${n} / ${all}`), [q + 1, total]);
    await page.locator(`.ujian-opt[data-right="${q >= wrong}"]`).first().click();
  }
  await page.waitForSelector('.ujian-results');
  return total;
}
const fits = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}-390x844.png`), fullPage: true });

    // A new learner: what opens it, and the way there.
    await seed(page, learner('en', []));
    await page.waitForSelector('.home');
    assert(!(await page.$('.kaji-cta')), 'a new learner has no revision prompt on Home');
    await page.click('.modes .mode:has-text("Revision")');
    await page.waitForSelector('.kaji-none');
    assert(page.url().endsWith('#/kaji'), 'the 🏅 tile opens #/kaji');
    await page.click('.kaji-none .btn');
    await page.waitForSelector('.cp-status');
    assert(page.url().endsWith('#/sedia/1'), 'it leads to chapter 1');

    // Chapters 1 to 4 finished, in a copy saved before Revision existed.
    const old = learner('en', [1, 2, 3, 4]);
    await seed(page, old);
    await page.waitForSelector('.kaji-cta');
    await page.click('.kaji-cta');
    await page.waitForSelector('.screen.kaji[data-stretch="1-3"]');
    assert(true, 'Home offers the block just finished, chapters 1 to 3');
    await page.goto(BASE + '#/sedia/2');
    await page.waitForSelector('.kaji-btn');
    await page.click('.kaji-btn');
    await page.waitForSelector('.screen.kaji[data-stretch="1-3"]');
    assert(true, 'the page of chapter 2 has the button for its block');
    await page.goto(BASE + '#/kaji');
    await page.waitForSelector('.kaji-all');
    const open = await page.$$eval('.kaji-item[data-open="yes"]', (els) => els.map((e) => e.dataset.stretch));
    assert(open.join() === '1-3', `only the finished block is open (${open.join()})`);
    assert(/5, 6/.test(await page.textContent('.kaji-item[data-stretch="4-6"]')), 'the next block names the chapters still to finish');
    assert(await fits(page), 'the list is no wider than the phone');
    await shot('kaji-list');
    await page.click('.kaji-item[data-stretch="1-3"]');
    await page.waitForSelector('.screen.kaji[data-level="1"]');
    assert(await page.locator('.kaji-level[data-level="2"]').isDisabled(), 'level 2 waits for level 1');
    assert(/0 of \d+ are strong/.test(await page.textContent('.kaji-ideas')), 'no idea is counted as strong before it was tried');
    assert(await fits(page), 'the block is no wider than the phone');
    await shot('kaji-block');

    // Mixed practice, and back to the block.
    await page.click('.kaji-start');
    const turns = await play(page);
    assert(turns >= 10, `mixed practice has ${turns} steps`);
    await page.locator('.summary .btn-primary').last().click();
    await page.waitForSelector('.screen.kaji[data-stretch="1-3"]');
    assert(page.url().endsWith('#/kaji/1-3'), 'the practice ends back on the block');
    const mid = await readState(page);
    assert(Object.keys(old.srs).every((id) => mid.srs[id]), 'every word learnt before is still there');
    assert(old.stamps.every((x) => mid.stamps.some((y) => y.id === x.id)), 'every stamp is still there');

    // The test: not enough right, then a pass.
    await page.click('.kaji-test');
    await page.waitForSelector('.ujian-run');
    await shot('kaji-test');
    let total = await takeTest(page, 5);
    assert(total === 15, 'the test of a block has 15 questions');
    assert((await page.getAttribute('.kaji-verdict', 'data-passed')) === 'no' && !(await page.$('.kaji-up')), '10 of 15 does not pass');
    assert((await page.$$('.ujian-practise')).length > 0, 'each idea that went wrong has its way to practise');
    await shot('kaji-not-yet');
    await page.reload(); // the test leaves the address as it was
    await page.waitForSelector('.kaji-test');
    await page.click('.kaji-test');
    await page.waitForSelector('.ujian-run');
    total = await takeTest(page, 1);
    assert((await page.getAttribute('.kaji-verdict', 'data-passed')) === 'yes', `${total - 1} of ${total} passes`);
    await shot('kaji-passed');
    await page.click('.kaji-up');
    await page.waitForSelector('.screen.kaji[data-level="2"]');
    assert(await page.locator('.kaji-level[data-level="2"]').isEnabled(), '«Play again, one level up» opens level 2');
    const st = await readState(page);
    assert(st.kaji['1-3'].plays === 2 && st.kaji['1-3'].best[1] >= 80, 'the medal is saved with the learner');
    assert(st.mistakes.log.length >= 6 && Object.keys(st.ideas).length > 0, 'the answers reach the mistake log and the ideas');
    await page.reload();
    await page.waitForSelector('.screen.kaji[data-level="2"]');
    assert(true, 'level 2 is still open after a reload');
    await page.click('.kaji-test');
    await page.waitForSelector('.ujian-run');
    await takeTest(page, 0);
    assert((await page.getAttribute('.kaji-verdict', 'data-passed')) === 'yes', 'level 2 can be passed too');

    // Everything so far: every level open, no medal.
    await page.goto(BASE + '#/kaji/all');
    await page.waitForSelector('.screen.kaji[data-stretch="all"]');
    assert(await page.locator('.kaji-level[data-level="3"]').isEnabled(), 'everything so far has all levels open');
    // An address that is not open shows the list.
    await page.goto(BASE + '#/kaji/4-6');
    await page.waitForSelector('.kaji-all');
    assert(true, 'a block that is not finished shows the list');

    // The concept ladders show how it is going.
    await page.goto(BASE + '#/konsep/greetings-self');
    await page.waitForSelector('.konsep-block');
    assert((await page.$$('.konsep-how')).length > 0 && (await page.$$('.konsep-block[data-lang="ms"] .konsep-progress')).length === 1, 'the ladder marks the lines that were begun and has a bar');
    assert(await fits(page), 'the ladder is no wider than the phone');
    await shot('ladder');
    await page.goto(BASE + '#/konsep');
    await page.waitForSelector('.konsep-strong');
    assert(/\d+ of \d+ are strong/.test(await page.locator('.konsep-strong').first().textContent()), 'the list counts the strong lines');
    await shot('ladder-list');

    // One list of weak ideas: Hanashishou's link puts what waits there on «Practise again», drops what it does not know, and can be taken off.
    await page.goto(BASE + '#/semak');
    await page.waitForSelector('.semak-hs-how');
    await page.goto(BASE + '#/semak?hs=en.tenses.pp_ps,ms.ms-change.pairs,en.nope.x&more=2');
    await page.waitForSelector('.semak-hs');
    assert(page.url().endsWith('#/semak'), 'the address is plain again');
    assert((await page.$$('.semak-hs [data-hs]')).length === 2 && /3 more/.test(await page.textContent('.semak-hs')), 'two ideas have their names, the rest are counted');
    assert((await page.getAttribute('.semak-hs [data-hs="ms.ms-change.pairs"] a', 'href')).startsWith('https://hanashishou.vonhatsune.workers.dev/#/focus/ms-change?mode=mix&topic=pairs&target=ms&from=katakata&back='), 'each opens a round on its topic');
    // Missed here: due now, or coming up when the same idea was answered right again in the tests above.
    assert(!(await page.$('.semak-hs-how')) && (await page.$$('.semak-item[data-concept]')).length > 0, 'the ideas missed here are on the same page');
    assert(await fits(page), 'the list is no wider than the phone');
    await shot('one-list');
    assert((await readState(page)).hs.ideas.length === 2, 'the list is kept with the learner');
    await page.reload();
    await page.waitForSelector('.semak-hs');
    await page.click('.semak-hs-off');
    await page.waitForSelector('.semak-hs-how');
    assert(!(await readState(page)).hs, 'the list can be taken off');

    // The other interfaces and the English course.
    for (const [lang, course] of [['ja'], ['ms'], ['ja', 'en'], ['en', 'en']]) {
      await seed(page, learner(lang, [1, 2, 3], course));
      const at = course ? `${course}/` : '';
      await page.goto(BASE + `#/${at}kaji/1-3`);
      await page.waitForSelector('.screen.kaji[data-stretch="1-3"]');
      const text = await page.innerText('.screen.kaji');
      assert(!/kaji\.|undefined|\{[a-z]\}/.test(text), `${course || 'ms'} course in ${lang}: every text is there`);
      assert(await fits(page), `${course || 'ms'} course in ${lang}: no wider than the phone`);
      await shot(`kaji-${course || 'ms'}-${lang}`);
      await page.click('.kaji-test');
      await page.waitForSelector('.ujian-run');
      const n = await takeTest(page, 0);
      assert((await page.getAttribute('.kaji-verdict', 'data-passed')) === 'yes', `${course || 'ms'} course in ${lang}: ${n} questions, all with a right answer`);
      const saved = await readState(page);
      assert(!!saved.kaji[course ? `${course}:1-3` : '1-3'], `${course || 'ms'} course: the medal is kept under its own course`);
    }
    assert(!errors.length, `no page errors (${errors.join(' | ')})`);
  } finally {
    await browser.close();
  }
  console.log('kaji e2e: all passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
