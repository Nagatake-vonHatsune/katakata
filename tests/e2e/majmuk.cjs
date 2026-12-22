// End-to-end: Lanjutan › Kata Majmuk (#/lanjut/majmuk), the compound-word trainer. Covers: the hub item (locked for a chapter 1
// learner, and a deep link falls back to the hub); for a chapter 17 learner in en, ja and ms: the eight sets, every word set's
// cards (compound, parts, meaning, example), the spelling set's three rule cards, a full round on «rumah» and on «eja» answered
// right (feedback each time, the summary 8 / 8, «Next set»), one wrong spelling (crossed out, the right one marked), and that
// nothing is written to learner data. Phone-size screenshots go to docs/majmuk/ (or MAJMUK_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/majmuk.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.MAJMUK_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'majmuk');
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

const WORD_SETS = ['rumah', 'bandar', 'barang', 'orang', 'alam', 'kerja', 'rapat'];
const BANNED = /\b(fon|lupakan|set|sepeda|kantor|bisa)\b/i;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  await ctx.addInitScript(seededRandom);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const shot = (name, opts = {}) => page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
  const msTexts = async () => (await page.locator('[lang="ms"]').allInnerTexts()).join(' \n ');

  // a chapter 1 learner: the item is locked and a deep link falls back to the hub
  await seed(page, freshState('en'));
  await page.waitForSelector('.today');
  await page.goto(BASE + '#/lanjut');
  await page.waitForSelector('.lanjut-item[data-part="majmuk"]');
  assert(await page.locator('.lanjut-item[data-part="majmuk"]').isDisabled(), 'chapter 1: Kata majmuk is locked');
  await page.goto(BASE + '#/lanjut/majmuk/rumah');
  await page.waitForSelector('.screen.lanjut .lanjut-locked');
  assert((await page.locator('.majmuk-card').count()) === 0, 'chapter 1: a deep link to a set shows the locked hub');

  for (const lang of ['en', 'ja', 'ms']) {
    await seed(page, learnerAt(17, lang));
    await page.waitForSelector('.today');
    const before = JSON.stringify(await readState(page));
    await page.goto(BASE + '#/lanjut');
    await page.waitForSelector('.lanjut-item[data-part="majmuk"]');
    await page.locator('.lanjut-item[data-part="majmuk"]').click();
    await page.waitForSelector('.majmuk-set-item');
    assert((await page.locator('.majmuk-set-item').count()) === 8, `majmuk (${lang}): eight sets`);
    if (lang === 'en') await shot('01-sets-en', { fullPage: true });

    for (const s of WORD_SETS) {
      await page.goto(BASE + '#/lanjut/majmuk/' + s);
      await page.waitForSelector(`.screen.majmuk[data-set="${s}"] .majmuk-card`);
      const n = await page.locator('.majmuk-card').count();
      assert(n >= 8, `${s} (${lang}): ${n} cards`);
      assert((await page.locator('.majmuk-card .majmuk-meaning').count()) === n && (await page.locator('.majmuk-card .majmuk-example').count()) === n, `${s} (${lang}): every card has a meaning and an example`);
      if (s === 'rapat') assert((await page.locator('.majmuk-card .majmuk-joined').count()) === n, `rapat (${lang}): every card is marked as written as one word`);
      assert(!BANNED.test(await msTexts()), `${s} (${lang}): no retired or Indonesian forms`);
      if (lang === 'en' && (s === 'rumah' || s === 'rapat')) await shot(`02-cards-${s}-en`, { fullPage: true });
      if (lang === 'ja' && s === 'alam') await shot('02-cards-alam-ja', { fullPage: true });
    }
    await page.goto(BASE + '#/lanjut/majmuk/eja');
    await page.waitForSelector('.majmuk-rule');
    assert((await page.locator('.majmuk-rule').count()) === 3, `eja (${lang}): three rule cards`);
    if (lang === 'en') await shot('03-rules-en', { fullPage: true });

    for (const s of ['rumah', 'eja']) {
      await page.goto(BASE + '#/lanjut/majmuk/' + s);
      await page.waitForSelector('.majmuk-play');
      await page.locator('.majmuk-play').first().click();
      const dirs = new Set();
      for (let i = 0; i < 8; i++) {
        await page.waitForSelector('.majmuk-round .majmuk-opt:not([disabled])');
        dirs.add(await page.locator('.majmuk-round').getAttribute('data-dir'));
        if (lang === 'en' && i < 4) await shot(`04-round-${s}-${i + 1}-en`);
        await page.locator('.majmuk-opt[data-right="true"]').click();
        await page.waitForSelector('.nm-feedback .feedback.ok');
        await page.locator('.nm-next').click();
      }
      await page.waitForSelector('.screen.summary.majmuk');
      assert((await page.locator('.nm-score').innerText()).includes('8'), `${s} round (${lang}): the summary shows 8 of 8`);
      assert(dirs.size >= 3, `${s} round (${lang}): mixed question kinds (${[...dirs].join(', ')})`);
      if (s === 'rumah') assert((await page.locator('.majmuk-next-set').count()) === 1, `rumah round (${lang}): «Next set» is offered`);
      if (lang === 'en') await shot(`05-summary-${s}-en`);
    }

    // one wrong spelling: crossed out, the right one marked, the rule shown
    await page.goto(BASE + '#/lanjut/majmuk/eja');
    await page.waitForSelector('.majmuk-play');
    await page.locator('.majmuk-play').first().click();
    await page.waitForSelector('.majmuk-round .majmuk-opt');
    await page.locator('.majmuk-opt[data-right="false"]').first().click();
    await page.waitForSelector('.nm-feedback .feedback.neutral');
    assert((await page.locator('.majmuk-opt.opt-answer').count()) === 1 && (await page.locator('.majmuk-opt.opt-chosen s').count()) === 1, `wrong spelling (${lang}): crossed out, the right one marked`);
    assert((await page.locator('.nm-feedback .majmuk-why').count()) === 1, `wrong spelling (${lang}): the rule is shown`);
    if (lang === 'ja') await shot('06-wrong-ja');

    assert(JSON.stringify(await readState(page)) === before, `(${lang}): nothing is written to learner data`);
  }

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join('; ') : ''));
  await browser.close();
  console.log('majmuk e2e passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
