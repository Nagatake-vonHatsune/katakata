// End-to-end: Lanjutan (#/lanjut), the advanced trainers after Level 2. Covers: the home tile; a chapter 1 learner sees the hub
// locked (no way in, and a deep link to a set falls back to the hub); a chapter 17 learner (and a teacher's device) gets in;
// Simpulan Bahasa: the seven sets, a set's cards (idiom, meaning, example, note), a full eight-question round answered right
// (feedback card each time, the summary 8 / 8, «Next set»), one wrong answer (the right option marked, the literal trap noted),
// the three interface languages, and that nothing is written to learner data. Imbuhan: the twelve parts, each part's card (notes,
// words or word families, the meN- table), full rounds on meN- (wrong spellings crossed out once answered) and di- (meN- or di-
// in a sentence), a wrong answer on ter-, and nothing written. Phone-size screenshots go to docs/lanjut/ (or
// LANJUT_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/lanjut.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.LANJUT_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'lanjut');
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

const IMB_PARTS = ['ber', 'meN', 'di', 'ter', 'kan', 'i', 'peN', 'an', 'keAn', 'peNan', 'perAn', 'akar'];
const SETS = ['hati', 'tangan', 'kaki', 'mata', 'mulut', 'kepala', 'lain'];
const BANNED = /\b(fon|lupakan|set|minggu|sepeda|kantor|bisa)\b/i;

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
  const tile = page.locator('.modes .mode:has-text("Lanjutan")');
  assert((await tile.count()) === 1, 'home: the Lanjutan tile is there');
  await tile.click();
  await page.waitForSelector('.screen.lanjut');
  assert((await page.locator('.lanjut-locked').count()) === 1, 'chapter 1: the hub says it opens at chapter 17');
  assert(await page.locator('.lanjut-item[data-part="simpulan"]').isDisabled(), 'chapter 1: Simpulan bahasa is locked');
  await shot('01-hub-locked-en');
  await page.goto(BASE + '#/lanjut/simpulan/hati');
  await page.waitForSelector('.screen.lanjut .lanjut-locked');
  assert((await page.locator('.simp-card').count()) === 0, 'chapter 1: a deep link to a set shows the locked hub');
  assert(await page.locator('.lanjut-item[data-part="imbuhan"]').isDisabled(), 'chapter 1: Imbuhan is locked');
  await page.goto(BASE + '#/lanjut/imbuhan/meN');
  await page.waitForSelector('.screen.lanjut .lanjut-locked');
  assert((await page.locator('.imb-card').count()) === 0, 'chapter 1: a deep link to an affix shows the locked hub');

  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, learnerAt(17, lang));
    await page.waitForSelector('.today');
    const before = JSON.stringify(await readState(page));
    await page.goto(BASE + '#/lanjut');
    await page.waitForSelector('.lanjut-item[data-part="simpulan"]');
    assert((await page.locator('.lanjut-locked').count()) === 0, `chapter 17 (${lang}): the hub is open`);
    await page.locator('.lanjut-item[data-part="simpulan"]').click();
    await page.waitForSelector('.simp-set-item');
    assert((await page.locator('.simp-set-item').count()) === 7, `simpulan (${lang}): seven sets`);
    // the concept ladders that point here (Sam, 12 Dec 2026, «Add the links»)
    const simpLadder = await page.locator('.konsep-hub-link[data-hub="simpulan"] a').evaluateAll((as) => as.map((a) => a.getAttribute('data-concept')));
    assert(simpLadder.join() === 'describing', `simpulan (${lang}): «See the whole ladder» links describing (${simpLadder.join()})`);
    if (lang === 'en') await shot('02-sets-en', { fullPage: true });

    // every set: its cards
    for (const s of SETS) {
      await page.goto(BASE + '#/lanjut/simpulan/' + s);
      await page.waitForSelector(`.screen.simpulan[data-set="${s}"] .simp-card`);
      const n = await page.locator('.simp-card').count();
      assert(n >= 4, `${s} (${lang}): ${n} idiom cards`);
      assert((await page.locator('.simp-card .simp-meaning').count()) === n && (await page.locator('.simp-card .simp-example').count()) === n, `${s} (${lang}): every card has a meaning and an example`);
      assert(!BANNED.test(await msTexts()), `${s} (${lang}): no retired or Indonesian forms`);
      if (lang === 'en' && (s === 'hati' || s === 'mulut')) await shot(`03-cards-${s}-en`, { fullPage: true });
      if (lang === 'ja' && s === 'tangan') await shot('03-cards-tangan-ja', { fullPage: true });
    }

    // a full round on «hati», every answer right
    await page.goto(BASE + '#/lanjut/simpulan/hati');
    await page.waitForSelector('.simp-play');
    await page.locator('.simp-play').first().click();
    const dirs = new Set();
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.simp-round .simp-opt:not([disabled])');
      dirs.add(await page.locator('.simp-round').getAttribute('data-dir'));
      if (lang === 'en' && i < 4) await shot(`04-round-${i + 1}-en`);
      await page.locator('.simp-opt[data-right="true"]').click();
      await page.waitForSelector('.nm-feedback .feedback.ok');
      assert((await page.locator('.nm-feedback .simp-card').count()) === 1, `round (${lang}) ${i + 1}: the feedback shows the idiom's card`);
      if (lang === 'en' && i === 0) await shot('05-feedback-en');
      await page.locator('.nm-next').click();
    }
    await page.waitForSelector('.screen.summary.simpulan');
    assert((await page.locator('.nm-score').innerText()).includes('8'), `round (${lang}): the summary shows 8 of 8`);
    assert(dirs.size >= 3, `round (${lang}): mixed question kinds (${[...dirs].join(', ')})`);
    assert((await page.locator('.simp-next-set').count()) === 1, `round (${lang}): «Next set» is offered`);
    if (lang === 'en') await shot('06-summary-en');

    // one wrong answer: the right option is marked
    await page.goto(BASE + '#/lanjut/simpulan/mulut');
    await page.waitForSelector('.simp-play');
    await page.locator('.simp-play').first().click();
    await page.waitForSelector('.simp-round .simp-opt');
    await page.locator('.simp-opt[data-right="false"]').first().click();
    await page.waitForSelector('.nm-feedback .feedback.neutral');
    assert((await page.locator('.simp-opt.opt-answer').count()) === 1 && (await page.locator('.simp-opt.opt-chosen').count()) === 1, `wrong answer (${lang}): the right option is marked`);
    if (lang === 'ja') await shot('07-wrong-ja');

    assert(JSON.stringify(await readState(page)) === before, `(${lang}): nothing is written to learner data`);
  }

  // Imbuhan: the parts, every part's card, full rounds on meN- and di-, a wrong answer on ter-
  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, learnerAt(17, lang));
    await page.waitForSelector('.today');
    const before = JSON.stringify(await readState(page));
    await page.goto(BASE + '#/lanjut');
    await page.waitForSelector('.lanjut-item[data-part="imbuhan"]');
    await page.locator('.lanjut-item[data-part="imbuhan"]').click();
    await page.waitForSelector('.imb-part-item');
    assert((await page.locator('.imb-part-item').count()) === IMB_PARTS.length, `imbuhan (${lang}): ${IMB_PARTS.length} parts`);
    const imbLadder = await page.locator('.konsep-hub-link[data-hub="imbuhan"] a').evaluateAll((as) => as.map((a) => a.getAttribute('data-concept')));
    assert(imbLadder.join() === 'comparison,passive,mishaps-apology,ms-affixes,word-building,giving-lending', `imbuhan (${lang}): «See the whole ladder» links six concepts (${imbLadder.join()})`);
    if (lang === 'en') await shot('10-imbuhan-parts-en', { fullPage: true });
    for (const p of IMB_PARTS) {
      await page.goto(BASE + '#/lanjut/imbuhan/' + p);
      await page.waitForSelector(`.screen.imbuhan[data-imb="${p}"] .imb-card`);
      const notes = await page.locator('.imb-note').count();
      const words = await page.locator(p === 'akar' ? '.imb-family' : '.imb-word').count();
      assert(notes >= 2 && words >= 6, `${p} (${lang}): ${notes} notes, ${words} ${p === 'akar' ? 'families' : 'words'}`);
      if (p === 'meN') assert((await page.locator('.imb-rules li').count()) === 9, `meN- (${lang}): the sound-change table`);
      assert(!BANNED.test(await msTexts()), `${p} (${lang}): no retired or Indonesian forms`);
      if (lang === 'en' && ['meN', 'ter', 'akar'].includes(p)) await shot(`11-imbuhan-${p}-en`, { fullPage: true });
      if (lang === 'ja' && p === 'di') await shot('11-imbuhan-di-ja', { fullPage: true });
    }

    for (const p of ['meN', 'di']) {
      await page.goto(BASE + '#/lanjut/imbuhan/' + p);
      await page.waitForSelector('.imb-play');
      await page.locator('.imb-play').first().click();
      const dirs = new Set();
      for (let i = 0; i < 8; i++) {
        await page.waitForSelector('.imb-round .imb-opt:not([disabled])');
        const dir = await page.locator('.imb-round').getAttribute('data-dir');
        dirs.add(dir);
        if (lang === 'en' && p === 'meN' && i < 2) await shot(`12-imbuhan-round-${i + 1}-en`);
        await page.locator('.imb-opt[data-right="true"]').click();
        await page.waitForSelector('.nm-feedback .feedback.ok');
        assert((await page.locator('.nm-feedback .imb-answer').count()) === 1, `${p} round (${lang}) ${i + 1}: the feedback shows the answer card`);
        if (dir === 'form') {
          assert((await page.locator('.imb-opt.imb-struck').count()) === 3 && (await page.locator('.imb-not-words').count()) === 1, `${p} round (${lang}) ${i + 1}: the three wrong spellings are crossed out`);
          if (lang === 'en' && !dirs.has('shot')) {
            await shot('13-imbuhan-spelling-feedback-en');
            dirs.add('shot');
          }
        }
        await page.locator('.nm-next').click();
      }
      dirs.delete('shot');
      await page.waitForSelector('.screen.summary.imbuhan');
      assert((await page.locator('.nm-score').innerText()).includes('8'), `${p} round (${lang}): the summary shows 8 of 8`);
      assert(dirs.has(p === 'meN' ? 'form' : 'cloze'), `${p} round (${lang}): ${p === 'meN' ? 'spelling' : 'sentence'} questions (${[...dirs].join(', ')})`);
      assert((await page.locator('.imb-next-part').count()) === 1, `${p} round (${lang}): «Next part» is offered`);
    }

    await page.goto(BASE + '#/lanjut/imbuhan/ter');
    await page.waitForSelector('.imb-play');
    await page.locator('.imb-play').first().click();
    await page.waitForSelector('.imb-round .imb-opt');
    await page.locator('.imb-opt[data-right="false"]').first().click();
    await page.waitForSelector('.nm-feedback .feedback.neutral');
    assert((await page.locator('.imb-opt.opt-answer').count()) === 1 && (await page.locator('.imb-opt.opt-chosen').count()) === 1, `ter- wrong answer (${lang}): the right option is marked`);
    if (lang === 'ja') await shot('14-imbuhan-wrong-ja');

    assert(JSON.stringify(await readState(page)) === before, `imbuhan (${lang}): nothing is written to learner data`);
  }

  // a meaning question answered with the word-for-word trap says so
  await seed(page, learnerAt(17, 'en'));
  await page.waitForSelector('.today');
  let trapSeen = false;
  for (let tries = 0; tries < 6 && !trapSeen; tries++) {
    await page.goto(BASE + '#/lanjut/simpulan/kepala');
    await page.waitForSelector('.simp-play');
    await page.locator('.simp-play').first().click();
    for (let i = 0; i < 8 && !trapSeen; i++) {
      await page.waitForSelector('.simp-round .simp-opt:not([disabled])');
      const dir = await page.locator('.simp-round').getAttribute('data-dir');
      if (dir === 'meaning') {
        const lit = await page.evaluate(() => [...document.querySelectorAll('.simp-opt')].findIndex((b) => b.getAttribute('data-right') === 'false' && b.dataset.trap === 'true'));
        if (lit >= 0) {
          await page.locator('.simp-opt').nth(lit).click();
          await page.waitForSelector('.simp-trap');
          trapSeen = true;
          await shot('08-trap-en');
          break;
        }
      }
      await page.locator('.simp-opt[data-right="true"]').click();
      await page.locator('.nm-next').click();
    }
  }
  assert(trapSeen, 'the word-for-word trap explains itself');

  // a teacher's device sees Lanjutan at chapter 1
  await seed(page, freshState('en'), { on: true, translations: false, lajuTimer: false, autoplay: false });
  await page.goto(BASE + '#/lanjut');
  await page.waitForSelector('.screen.lanjut');
  assert((await page.locator('.lanjut-locked').count()) === 0, 'teacher: Lanjutan is open at chapter 1');

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
