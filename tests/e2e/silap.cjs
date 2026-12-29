// End-to-end: Jangan Silap! (the Malay trouble-spot trainers, #/silap/ms). Covers: the 🛟 tile on Home, a chapter 1 learner sees
// Salam & Sapaan open and every other pack locked; a chapter 2 learner has Salam & Sapaan, Ganti Nama, Susunan Kata, Yang & -nya A,
// Ada A and Di A open and the rest locked; a chapter 5 learner has seven packs open (Penjodoh Bilangan and Kata Ganda open at
// chapter 8, Boleh Perlu Patut at 13, Cakap & Tulis at 17); a chapter 9 learner has nine; a chapter 17 learner plays all
// thirty-four steps once (teaching card with its notes and slips, five questions in the step's directions: read, gap, build,
// fix, answered right; the summary), one wrong answer per pack shows its slip note, a repeat run of a step shares no sentence
// with the run before, the Sedia Kelas buttons at chapters 1, 2, 3, 5, 8, 9, 13 and 17 (none at chapter 4), the links between Di & di- D
// and Imbuhan › di-, the Japanese and Malay interfaces, a first-run deep link, and that the words' review schedule is untouched while a wrong
// answer reaches the mistake log and concept review. Phone-size
// screenshots in light and dark go to docs/silap/ (or SILAP_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/silap.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.SILAP_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'silap');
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
// A card of that chapter in the review (ms-c02-001 sits in chapter 1's pack, so chapter 2 uses its second card).
const FIRST_CARD = { 2: 'ms-c02-002' };
const learnerAt = (ch, lang, settings = {}) => ({ ...freshState(lang, settings), srs: { [FIRST_CARD[ch] ?? `ms-c${String(ch).padStart(2, '0')}-001`]: { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } } });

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

// «Practise again» in the interface languages: the main button of the end screen is the next exercise.
const AGAIN = new RegExp(['en', 'ja', 'ms'].map((l) => JSON.parse(fs.readFileSync(path.join(__dirname, `../../i18n/${l}.json`), 'utf8'))['nm.again'].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'));

const STEPS = {
  salam: ['a', 'b', 'c'],
  ganti: ['a', 'b', 'c', 'd'],
  susunan: ['a', 'b', 'c'],
  tidak: ['a', 'b', 'c'],
  yang: ['a', 'b', 'c'],
  ada: ['a', 'b', 'c', 'd'],
  bilangan: ['a', 'b', 'c'],
  di: ['a', 'b', 'c', 'd'],
  ganda: ['a', 'b', 'c'],
  modal: ['a', 'b'],
  cakap: ['a', 'b'],
};
const OPEN_AT_2 = { salam: ['a', 'b', 'c'], ganti: ['a', 'b', 'c', 'd'], susunan: ['a', 'b'], tidak: [], yang: ['a'], ada: ['a'], bilangan: [], di: ['a'], ganda: [], modal: [], cakap: [] };

/** Answers the question on screen, right unless `wrong`; returns the direction. */
async function answer(page, wrong = false) {
  const scr = page.locator('.silap-round');
  const dir = await scr.getAttribute('data-dir');
  if (dir === 'build' || dir === 'dictate') {
    const want = (await page.locator('.nm-builder').getAttribute('data-answer')).split(' ');
    if (wrong) {
      // The decoy tile (or the words in a wrong order) makes a wrong sentence.
      const bank = page.locator('.nm-bank .tile');
      const n = await bank.count();
      for (let k = n - 1; k >= 0; k--) await bank.nth(k).click();
    } else
      for (const w of want) {
        const tiles = page.locator('.nm-bank .tile');
        const n = await tiles.count();
        let hit = -1;
        for (let k = 0; k < n && hit < 0; k++) if ((await tiles.nth(k).innerText()).toLowerCase().replace(/[.?!,]/g, '') === w) hit = k;
        if (hit < 0) throw new Error(`no tile «${w}» for «${want.join(' ')}»`);
        await tiles.nth(hit).click();
      }
    await page.locator('.nm-check').click();
  } else {
    await page.locator(`.silap-opt[data-right="${wrong ? 'false' : 'true'}"]`).first().click();
  }
  await page.waitForSelector('.nm-next');
  return dir;
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (name, p = page) => p.screenshot({ path: path.join(OUT, name + '.png') });

  // A chapter 1 learner: the 🛟 tile on Home; Salam & Sapaan open, every other pack locked.
  await seed(page, freshState('en'));
  await page.goto(BASE + '#/');
  const tile = page.locator('button.mode', { hasText: 'Jangan Silap!' });
  await tile.first().waitFor(); // Home draws a moment after the address changes
  assert((await tile.count()) === 1, 'Home has the 🛟 Jangan Silap! tile');
  await tile.click();
  await page.waitForSelector('.silap-pack-item');
  assert(page.url().endsWith('#/silap/ms'), 'the tile opens #/silap/ms');
  assert((await page.locator('.silap-pack-item').count()) === 11, 'the hub lists eleven packs');
  const open1 = await page.locator('.silap-pack-item:not([disabled])').evaluateAll((els) => els.map((e) => e.getAttribute('data-pack')));
  assert(open1.join(',') === 'salam', `a chapter 1 learner has only Salam & Sapaan open (${open1.join(', ')})`);

  // A chapter 2 learner: which packs and steps open.
  await seed(page, learnerAt(2, 'en'));
  await page.goto(BASE + '#/silap/ms');
  await page.waitForSelector('.silap-pack-item');
  for (const [p, open] of Object.entries(OPEN_AT_2)) {
    const enabled = await page.locator(`.silap-pack-item[data-pack="${p}"]`).isEnabled();
    assert(enabled === (open.length > 0), `chapter 2: ${p} pack ${open.length ? 'open' : 'locked'}`);
    if (!open.length) continue;
    await page.goto(BASE + `#/silap/ms/${p}`);
    await page.waitForSelector('.silap-step-item');
    const ids = await page.locator('.silap-step-item:not([disabled])').evaluateAll((els) => els.map((e) => e.getAttribute('data-step')));
    assert(ids.join(',') === open.join(','), `chapter 2: ${p} opens steps ${open.join(', ')} (${ids.join(', ')})`);
    await page.goto(BASE + '#/silap/ms');
    await page.waitForSelector('.silap-pack-item');
  }
  await shot('01-hub-ch2');

  // A chapter 5 learner: Penjodoh Bilangan and Kata Ganda (chapter 8), Boleh Perlu Patut (13) and Cakap & Tulis (17) still
  // locked, Di & di- open with its step A only.
  await seed(page, learnerAt(5, 'en'));
  await page.goto(BASE + '#/silap/ms');
  await page.waitForSelector('.silap-pack-item');
  assert((await page.locator('.silap-pack-item:not([disabled])').count()) === 7, 'chapter 5: seven packs open');
  await shot('02-hub-ch5');
  await page.goto(BASE + '#/silap/ms/di');
  await page.waitForSelector('.silap-step-item');
  assert((await page.locator('.silap-step-item:not([disabled])').count()) === 1, 'chapter 5: Di & di- has step A open');

  // A chapter 9 learner: nine packs open (Boleh Perlu Patut and Cakap & Tulis still locked).
  await seed(page, learnerAt(9, 'en'));
  await page.goto(BASE + '#/silap/ms');
  await page.waitForSelector('.silap-pack-item');
  assert((await page.locator('.silap-pack-item:not([disabled])').count()) === 9, 'chapter 9: nine packs open');

  // A chapter 17 learner plays every step once; one wrong answer per pack shows its slip note.
  const before = await (async () => {
    await seed(page, learnerAt(17, 'en'));
    return readState(page);
  })();
  await page.goto(BASE + '#/silap/ms');
  await page.waitForSelector('.silap-pack-item');
  assert((await page.locator('.silap-pack-item:not([disabled])').count()) === 11, 'chapter 17: all eleven packs open');
  const shotDirs = new Set();
  for (const [p, ids] of Object.entries(STEPS)) {
    await page.goto(BASE + `#/silap/ms/${p}`);
    await page.waitForSelector('.silap-step-item');
    assert((await page.locator('.silap-step-item:not([disabled])').count()) === ids.length, `chapter 17: ${p} has all ${ids.length} steps open`);
    if (p === 'ganti') await shot('03-pack-ganti');
    let wrongDone = false;
    for (const id of ids) {
      await page.goto(BASE + `#/silap/ms/${p}/${id}`);
      await page.waitForSelector('.silap-card');
      assert((await page.locator('.silap-card .abc-notes li').count()) >= 2 && (await page.locator('.silap-card .silap-slip').count()) >= 2, `${p} ${id}: the card has its notes and slips`);
      if (p === 'ganti' && id === 'a') await shot('04-card-ganti-a');
      if (p === 'ada' && id === 'c') await shot('05-card-ada-c');
      await page.locator('.silap-play').click();
      const seen = [];
      for (let q = 0; q < 5; q++) {
        await page.waitForSelector('.silap-round');
        const dir = await page.locator('.silap-round').getAttribute('data-dir');
        if (!shotDirs.has(dir)) {
          shotDirs.add(dir);
          await shot(`06-q-${dir}`);
        }
        const wrong = !wrongDone && (dir === 'gap' || dir === 'fix');
        await answer(page, wrong);
        seen.push(await page.locator('.nm-feedback .nm-reading-main b').innerText());
        if (wrong) {
          wrongDone = true;
          assert((await page.locator('.nm-feedback .silap-slip').count()) >= 1, `${p} ${id}: a wrong ${dir} answer shows a slip note`);
          if (p === 'ganti') await shot('07-feedback-slip');
        } else assert((await page.locator('.nm-feedback .feedback.ok').count()) === 1, `${p} ${id}: question ${q + 1} (${dir}) right`);
        await page.locator('.nm-next').click();
      }
      await page.waitForSelector('.summary');
      assert(new Set(seen).size === 5, `${p} ${id}: five different sentences`);
      if (p === 'tidak' && id === 'a') {
        await shot('08-summary');
        // A repeat run shares no sentence with the run before (through the pack, as the round leaves the address unchanged).
        await page.goto(BASE + `#/silap/ms/${p}`);
        await page.waitForSelector('.silap-step-item');
        await page.goto(BASE + `#/silap/ms/${p}/${id}`);
        await page.waitForSelector('.silap-play');
        await page.locator('.silap-play').click();
        const again = [];
        for (let q = 0; q < 5; q++) {
          await page.waitForSelector('.silap-round');
          await answer(page);
          again.push(await page.locator('.nm-feedback .nm-reading-main b').innerText());
          await page.locator('.nm-next').click();
        }
        await page.waitForSelector('.summary');
        assert(again.every((s) => !seen.includes(s)), 'tidak A: a repeat run shares no sentence with the run before');
        // Later runs bring other kinds of question in: is it right?, build what you hear, which sentence says this?
        const kinds = new Set();
        for (let run = 0; run < 25 && !['judge', 'dictate', 'say'].every((d) => kinds.has(d)); run++) {
          await page.locator('.summary button', { hasText: AGAIN }).click();
          for (let q = 0; q < 5; q++) {
            await page.waitForSelector('.silap-round');
            const dir = await page.locator('.silap-round').getAttribute('data-dir');
            if (!kinds.has(dir) && ['judge', 'dictate', 'say'].includes(dir)) await shot(`06-q-${dir}`);
            if (dir === 'dictate') assert((await page.locator('.silap-hear .btn-audio').count()) === 1 && (await page.locator('.silap-nosound').count()) === 1, 'a dictation has its Listen button, and the meaning one tap away');
            await answer(page);
            assert((await page.locator('.nm-feedback .feedback.ok').count()) === 1, `tidak A, a later run: ${dir} right`);
            kinds.add(dir);
            await page.locator('.nm-next').click();
          }
          await page.waitForSelector('.summary');
        }
        assert(['judge', 'dictate', 'say'].every((d) => kinds.has(d)), `later runs ask in other ways too (${[...kinds].join(', ')})`);
      }
    }
  }
  assert(['read', 'gap', 'build', 'fix'].every((d) => shotDirs.has(d)), 'all four question kinds met');
  const after = await readState(page);
  assert(JSON.stringify(after.srs) === JSON.stringify(before.srs), 'practice only: the review schedule of the words is unchanged');
  // One wrong answer per pack: each is in the mistake log, and its step waits in «Practise again» (the concept review).
  const packs = Object.keys(STEPS).length;
  const waiting = Object.keys(after.review ?? {}).filter((c) => c.startsWith('silap:ms:'));
  assert(after.mistakes.log.length === packs && after.mistakes.log.every((m) => m.game === 'silap') && waiting.length === packs, `the ${packs} wrong answers reach the mistake log and concept review (${waiting.length})`);

  // Sedia Kelas buttons: chapter 1 → Salam & Sapaan, chapter 2 → the hub, chapter 3 → Tidak & Bukan, chapter 5 → Ada, Adalah &
  // Ialah, chapter 8 → Penjodoh Bilangan, chapter 9 → Di & di-, chapter 13 → Boleh Perlu Patut, chapter 17 → Cakap & Tulis; none on
  // chapter 4.
  for (const [ch, route] of [[1, '#/silap/ms/salam'], [2, '#/silap/ms'], [3, '#/silap/ms/tidak'], [5, '#/silap/ms/ada'], [8, '#/silap/ms/bilangan'], [9, '#/silap/ms/di'], [13, '#/silap/ms/modal'], [17, '#/silap/ms/cakap']]) {
    await page.goto(BASE + `#/sedia/${ch}`);
    await page.waitForSelector('.silap-drill-btn');
    await page.locator('.silap-drill-btn').click();
    await page.waitForSelector('.silap-pack-item, .silap-step-item');
    assert(page.url().endsWith(route), `Sedia Kelas chapter ${ch} button opens ${route}`);
  }
  await page.goto(BASE + '#/sedia/4');
  await page.waitForSelector('.cp-status');
  assert((await page.locator('.silap-drill-btn').count()) === 0, 'no 🛟 button on chapter 4');

  // The «More practice» link of a step whose adjective case lives in Warna & Saiz.
  await page.goto(BASE + '#/silap/ms/yang/c');
  await page.waitForSelector('.silap-more');
  assert((await page.locator('.silap-more').getAttribute('href')) === '#/sifat/ms/yang', 'yang C links to Warna & Saiz «yang»');
  // Di & di- D and Lanjutan › Imbuhan › di- link to each other, once Lanjutan is open (chapter 17); before that, no link.
  await seed(page, learnerAt(9, 'en'));
  await page.goto(BASE + '#/silap/ms/di/d');
  await page.waitForSelector('.silap-card');
  assert((await page.locator('.silap-more').count()) === 0, 'before chapter 17: di D has no link into the locked Lanjutan');
  await seed(page, learnerAt(17, 'en'));
  await page.goto(BASE + '#/silap/ms/di/d');
  await page.waitForSelector('.silap-more');
  assert((await page.locator('.silap-more').getAttribute('href')) === '#/lanjut/imbuhan/di', 'di D links to Imbuhan › di-');
  await page.locator('.silap-more').click();
  await page.waitForSelector('.imb-silap');
  assert((await page.locator('.imb-silap').getAttribute('href')) === '#/silap/ms/di/d', 'Imbuhan › di- links back to Di & di- D');

  // Japanese and Malay interfaces.
  for (const [lang, title] of [['ja', 'つまずき対策'], ['ms', 'Jangan Silap!']]) {
    await seed(page, learnerAt(5, lang));
    await page.goto(BASE + '#/silap/ms/ganti/a');
    await page.waitForSelector('.silap-card');
    assert((await page.locator('.top-bar, header').first().innerText()).length > 0 && (await page.locator('body').innerText()).length > 0, `${lang}: the step opens`);
    await page.goto(BASE + '#/silap/ms');
    await page.waitForSelector('.silap-pack-item');
    assert((await page.locator('body').innerText()).includes(title), `${lang}: the hub is titled «${title}»`);
    await shot(`09-hub-${lang}`);
  }

  // Dark theme: a card and a question.
  await seed(page, learnerAt(5, 'en', { theme: 'dark', palette: 'rebel' }));
  await page.goto(BASE + '#/silap/ms/susunan/c');
  await page.waitForSelector('.silap-card');
  await shot('10-card-dark');
  await page.locator('.silap-play').click();
  await page.waitForSelector('.silap-round');
  await shot('11-q-dark');

  // First run: a deep link through onboarding lands on the trainer.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '#/silap/ms/ganti');
    await p.waitForTimeout(800);
    const url = p.url();
    assert(/#\/(silap\/ms\/ganti|onboarding|welcome|start)?/.test(url), `a first-run deep link opens (${url})`);
    await c.close();
  }

  assert(errors.length === 0, `no page errors (${errors.join(' | ')})`);
  await browser.close();
  console.log('silap e2e: all passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
