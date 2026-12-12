// End-to-end: teacher mode (Sam, 17 Nov 2026). A learner with some progress turns teacher mode on in Settings, runs the
// chapter 4 dialogue (with reply steps, 18 Nov 2026), "All chapter words" and a ⚡ 4 frame round from the class launcher with the keyboard only, turns teacher mode off from the
// badge, and the learner's saved state and 🔥 are exactly as before. At 844×390 (a phone held sideways) the launcher, a frame
// and a reply step fit without scrolling. Screenshots at 1280×720, 1920×1080, 844×390 and 1180×820 in kancil light and
// rebel dark go to docs/teacher-mode/ (or TEACHER_SHOT_DIR); the launcher with "All chapter words" and a chapter dialogue reply step
// go to docs/final-polish/ (or FINAL_SHOT_DIR). Sudah & Selalu in class (⏳ tab: explorer with the % ladder, a round of 8, keys only,
// nothing saved) is proved in part 1 and photographed in part 5, into docs/sudah-selalu/ (or KALA_TEACHER_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/teacher.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.TEACHER_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'teacher-mode');
const FINAL = process.env.FINAL_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'final-polish');
// Sudah & Selalu in class (4 Dec 2026): its screenshots live with the drill's own.
const KALA_OUT = process.env.KALA_TEACHER_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'sudah-selalu');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(KALA_OUT, { recursive: true });
fs.mkdirSync(FINAL, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const ROOT = path.join(__dirname, '..', '..');
const pack = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ms', rel), 'utf8'));
const c04 = pack('kelas/c04.json');
const c02 = pack('kelas/c02.json');
const DAY = 86400000;
const NOW = Date.now();
const known = () => ({ ease: 2.5, interval: 10, reps: 3, due: NOW + 5 * DAY, lapses: 0, last: NOW - DAY });

function learner(settings = {}) {
  const srs = {};
  for (const id of c02.sedia_kelas.cards) srs[id] = known();
  for (const id of c04.sedia_kelas.cards.slice(0, 6)) srs[id] = known();
  return {
    schemaVersion: 1,
    createdAt: new Date(NOW - 30 * DAY).toISOString(),
    profile: { name: 'Test Learner', onboarded: true, voice: 'none' },
    settings: { lang: 'ja', theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, ...settings },
    srs,
    kanaSeen: {},
    frames: Object.fromEntries(c02.sedia_kelas.frames.map((f) => [f, { tries: 1, correct: 1 }])),
    lines: {},
    dialogues: { c02: { best: 9, total: c02.scenario.lines.length - 1, plays: 1, last: '2026-11-10T00:00:00Z' } },
    myHooks: {},
    questions: [],
    reports: [],
    stamps: [{ id: 'st-ready-2', kind: 'ready', date: '2026-11-10', chapter: 2 }, { id: 'st-day', kind: 'day', date: '2026-11-16' }],
    studySeconds: { '2026-11-16': 600 },
    howToSeen: { kad: true, cari: true, susun: true, reply: true },
    scores: { bestSession: 120, bestCombo: 6, fastestMs: 900, total: 480, lajuBest: 60, lajuPlays: 1 },
    mistakes: { log: [{ id: c04.sedia_kelas.cards[0], game: 'kad-mc', answer: 'x', right: 'y', date: '2026-11-16T00:00:00Z' }], counts: { [c04.sedia_kelas.cards[0]]: 1 } },
    nombor: { masa: { plays: 1, best: 5, total: 8, last: '2026-11-16T00:00:00Z' } },
    kala: { ms: { sudah: { plays: 1, best: 6, total: 8, last: '2026-11-16T00:00:00Z' } } },
    banding: { ms: { paling: { plays: 1, best: 7, total: 8, last: '2026-12-03T00:00:00Z' } } },
    sambung: { ms: { kalau: { plays: 1, best: 6, total: 8, last: '2026-12-04T00:00:00Z' } } },
    sifat: { ms: { warna: { plays: 1, best: 7, total: 8, last: '2026-12-08T00:00:00Z' } } },
    sifat2: { ms: { saiz: { plays: 1, best: 6, total: 8, last: '2026-12-09T00:00:00Z' } } },
    kala2: { ms: { bila: { plays: 1, best: 5, total: 8, last: '2026-12-09T00:00:00Z' } } },
    sambung2: { ms: { sebab: { plays: 1, best: 6, total: 8, last: '2026-12-11T00:00:00Z' } } },
    banding2: { ms: { ter: { plays: 1, best: 6, total: 8, last: '2026-12-11T00:00:00Z' } } },
  };
}

const idb = (page, fn, arg) => page.evaluate(fn, arg);
async function seed(page, state, teacherPrefs) {
  await page.goto(BASE);
  await idb(
    page,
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
const readKey = (page, key) =>
  idb(
    page,
    (k) =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get(k);
          g.onsuccess = () => resolve(g.result);
        };
      }),
    key,
  );
const flames = async (page) => {
  await page.goto(BASE + '#/sedia');
  await page.waitForSelector('.cp');
  return page.$$eval('.cp', (els) => els.map((e) => e.getAttribute('data-flames')).join(','));
};
const fits = (page) => page.evaluate(() => {
  const s = document.querySelector('.cl-stage');
  return document.scrollingElement.scrollHeight <= innerHeight + 1 && (!s || s.scrollHeight <= s.clientHeight + 1);
});

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // ---- 1. Class runs never change the learner (keyboard only), and turning teacher mode off returns them as they were ----
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), null);
    await page.waitForSelector('.home');
    assert(!(await page.$('.launcher')) && !(await page.$('#teacher-strip')), 'teacher mode is off by default: no launcher, no strip');
    const flamesBefore = await flames(page);
    const stateBefore = await readKey(page, 'state');
    await page.goto(BASE + '#/settings');
    await page.waitForSelector('#teacher-switch');
    await page.check('#teacher-switch');
    await page.waitForSelector('#teacher-strip .teacher-badge');
    assert(await page.evaluate(() => document.documentElement.hasAttribute('data-teacher')), 'the Settings switch turns teacher mode on (projector layout)');
    assert((await page.textContent('#teacher-strip .teacher-badge')).includes('先生モード'), 'the 先生モード badge is in the top bar');
    await page.goto(BASE + '#/');
    await page.waitForSelector('.launcher');
    // The chapter 4 dialogue, keyboard only: choose chapter 4 and the activity with the mouse? No: the launcher is the one
    // place that needs a tap; from Start on, everything is keys.
    await page.click('.launch-item >> nth=3');
    await page.click('[data-act=dialogue]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run');
    const lines = c04.scenario.lines.length;
    // Slide 0 is the first line. Every line after it is a reply step (Sam, 18 Nov 2026): the class calls out one of three
    // replies (other lines of the same dialogue), Next reveals the right one and adds the line to the scene, Next moves on.
    assert((await page.$$('.cl-bubble')).length === 1, 'dialogue: the first line is on screen, as a plain line');
    for (let i = 1; i < lines; i++) {
      await page.keyboard.press(i % 3 === 0 ? 'PageDown' : i % 3 === 1 ? 'ArrowRight' : ' ');
      assert(!!(await page.$('.class-run[data-kind=reply][data-revealed="0"]')), `dialogue: line ${i + 1} of ${lines} is a reply step`);
      assert((await page.$$('.cl-bubble')).length === i, `dialogue: line ${i + 1}: the ${i} lines so far are on screen, the new line is not`);
      const options = await page.$$eval('.cl-replies .cl-opt .cl-opt-body [lang=ms]', (els) => els.map((e) => e.textContent.trim()));
      assert(options.length === 3 && options.every((o) => c04.scenario.lines.some((l) => l.ms.includes(o))) && new Set(options).size === 3, `dialogue: line ${i + 1} has three replies, all lines of this dialogue`);
      await page.keyboard.press(String((i % 3) + 1));
      assert(!!(await page.$('.cl-opt.cl-chosen')), `dialogue: line ${i + 1}: a number key marks the reply the class called out`);
      await page.keyboard.press('ArrowRight');
      assert((await page.$$('.cl-bubble')).length === i + 1 && !!(await page.$('.cl-replies .opt-correct, .cl-replies .opt-answer')), `dialogue: line ${i + 1}: Next reveals the right reply and adds the line to the scene`);
      const rightText = await page.$eval('.cl-replies .opt-correct, .cl-replies .opt-answer', (el) => el.querySelector('[lang=ms]').textContent.trim());
      assert(c04.scenario.lines[i].ms.includes(rightText), `dialogue: line ${i + 1}: the revealed reply is the dialogue's own line`);
    }
    await page.keyboard.press('h');
    assert((await page.$$('.cl-en')).length === lines, 'H shows the translations of every line');
    await page.keyboard.press('ArrowLeft');
    assert(!!(await page.$('.class-run[data-kind=reply][data-revealed="0"]')) && (await page.$$('.cl-bubble')).length === lines - 2, '← goes back a step, unrevealed');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
    assert(!!(await page.$('.cl-done')), 'the end of the run says nothing was saved');
    await page.click('.cl-done .btn:not(.btn-primary)');
    // "All chapter words" (Sam, 18 Nov 2026): next to the Sedia Kelas words in the launcher; one slide per word of the chapter's own pack.
    await page.waitForSelector('.launcher');
    const acts = await page.$$eval('.launch-act', (els) => els.map((e) => e.getAttribute('data-act')));
    assert(acts.includes('allwords') && acts.indexOf('allwords') === acts.indexOf('words') + 1, `the launcher offers "All chapter words" right after Words (${acts.join(' ')})`);
    assert((await page.textContent('[data-act=allwords]')).includes('この課の全単語'), 'the launcher label is translated (ja)');
    await page.click('[data-act=allwords]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=word]');
    assert(Number((await page.textContent('.cl-pos')).split('/')[1]) === c04.cards.length, `All chapter words: ${c04.cards.length} word slides (every word of chapter 4)`);
    for (let i = 0; i < c04.cards.length; i++) {
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('ArrowRight');
    }
    assert(!!(await page.$('.cl-done')), 'All chapter words: Next reveals, then moves on, to the end');
    await page.click('.cl-done .btn:not(.btn-primary)');
    // Sudah & Selalu in class (4 Dec 2026): the ⏳ tab beside Nombor & Masa, the explorer with the ladder, a round of 8 on the keys
    // only; the class run writes nothing (AGENTS.md rule 9): the saved state is byte for byte as before.
    await page.waitForSelector('.launcher');
    const tabs = await page.$$eval('.launch-tabs [data-tab]', (els) => els.map((e) => e.getAttribute('data-tab')));
    assert(tabs.join(' ') === 'chapters jambatan cari nombor kala banding sambung sifat', `the launcher has the ⏳ tab right after Nombor & Masa, then ⚖️, 🔗 and 🎨 (${tabs.join(' ')})`);
    assert((await page.textContent('[data-tab=kala]')).includes('⏳') && (await page.textContent('[data-tab=kala]')).includes('Sudah & Selalu'), 'the tab says ⏳ Sudah & Selalu');
    await page.click('[data-tab=kala]');
    assert((await page.$$('.launch-item')).length === 6, 'the ⏳ tab lists the six parts');
    await page.click('.launch-item >> nth=4'); // Berapa kali?
    const kalaActs = await page.$$eval('.launch-act', (els) => els.map((e) => e.getAttribute('data-act')));
    assert(kalaActs.join(' ') === 'explore kala', `a part offers the explorer and a round (${kalaActs.join(' ')})`);
    assert((await page.textContent('[data-act=kala]')).includes('8'), 'the round shows its 8 slides');
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=kexplore] .kala-ladder');
    assert((await page.$$('.cl-explore .kala-rung')).length === 5, 'the class explorer shows the five-rung ladder');
    assert(Number((await page.textContent('.cl-pos')).split('/')[1]) === 1, 'the explorer is one slide');
    const litBefore = await page.$eval('.cl-explore .kala-rung.on', (e) => e.getAttribute('data-word'));
    for (let d = 0; d < 7; d++) if (!(await page.locator('.cl-explore .nm-week-day').nth(d).evaluate((e) => e.classList.contains('ticked')))) await page.locator('.cl-explore .nm-week-day').nth(d).click();
    assert((await page.$eval('.cl-explore .kala-rung.on', (e) => e.getAttribute('data-word'))) === 'selalu' && litBefore === 'kadang-kadang', `ticking the week lights «selalu» on the ladder (was «${litBefore}»)`);
    await page.keyboard.press('ArrowRight');
    assert(!!(await page.$('.cl-done')), 'Next leaves the explorer (nothing to reveal)');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=kala]');
    await page.click('.launch-item >> nth=0'); // Sudah / Belum
    await page.click('[data-act=kala]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=kq]');
    assert(Number((await page.textContent('.cl-pos')).split('/')[1]) === 8, 'the round has 8 slides');
    const dirs = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=kq]');
      const dir = await page.getAttribute('.cl-kq', 'data-dir');
      dirs.push(dir);
      if (dir === 'build') {
        const nTiles = (await page.$$('.cl-bank .cl-tile')).length;
        for (let k = 0; k < nTiles; k++) await page.keyboard.press('1');
        assert((await page.$$('.cl-built .tile')).length === nTiles, `slide ${i + 1} (build): the number keys place every tile`);
      } else {
        await page.keyboard.press('2');
        assert(!!(await page.$('.cl-opt.cl-chosen')), `slide ${i + 1} (${dir}): a number key marks the option the class called out`);
      }
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-kq-answer .kala-meaning')) && (dir === 'build' ? !!(await page.$('.nm-reading-main')) : !!(await page.$('.cl-opt.opt-correct, .cl-opt.opt-answer'))), `slide ${i + 1} (${dir}): R reveals the right answer and its meaning`);
      await page.keyboard.press('ArrowRight');
    }
    assert(dirs.join(' ') === 'read read pick reply read build pick reply', `a round of 8 mixes read, pick, reply and build (${dirs.join(' ')})`);
    assert(!!(await page.$('.cl-done')), 'the kala round ends');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.waitForTimeout(400);
    const afterKala = await readKey(page, 'state');
    assert(JSON.stringify(afterKala) === JSON.stringify(stateBefore), 'after the Sudah & Selalu class runs the learner\'s saved state is byte for byte as before (record, mistake log and all)');
    assert(JSON.stringify(afterKala.kala) === JSON.stringify(learner().kala) && afterKala.mistakes.log.length === 1, 'state.kala and the mistake log are untouched');
    // Lebih & Paling in class: the ⚖️ tab right after ⏳, the explorer (bars), a round of 8 on the keys only; writes nothing.
    assert((await page.textContent('[data-tab=banding]')).includes('⚖️') && (await page.textContent('[data-tab=banding]')).includes('Lebih & Paling'), 'the tab says ⚖️ Lebih & Paling');
    await page.click('[data-tab=banding]');
    assert((await page.$$('.launch-item')).length === 6, 'the ⚖️ tab lists the six parts');
    await page.click('.launch-item >> nth=3'); // Paling
    const bandingActs = await page.$$eval('.launch-act', (els) => els.map((e) => e.getAttribute('data-act')));
    assert(bandingActs.join(' ') === 'explore banding', `a ⚖️ part offers the explorer and a round (${bandingActs.join(' ')})`);
    assert((await page.textContent('[data-act=banding]')).includes('8'), 'the ⚖️ round shows its 8 slides');
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=bexplore] .bd-bars');
    const said = await page.textContent('.cl-explore .nm-reading-main b');
    await page.locator('.cl-explore .banding-slider').nth(1).focus();
    for (let k = 0; k < 30; k++) await page.keyboard.press('End');
    const saidAfter = await page.textContent('.cl-explore .nm-reading-main b');
    assert(said !== saidAfter && /paling/.test(saidAfter), `moving a bar in the class explorer changes the sentence (${said} → ${saidAfter})`);
    await page.locator('.cl-explore .banding-slider').nth(1).blur();
    await page.keyboard.press('ArrowRight');
    assert(!!(await page.$('.cl-done')), 'Next leaves the ⚖️ explorer (nothing to reveal)');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=banding]');
    await page.click('.launch-item >> nth=0'); // Lebih
    await page.click('[data-act=banding]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=bq]');
    assert(Number((await page.textContent('.cl-pos')).split('/')[1]) === 8, 'the ⚖️ round has 8 slides');
    const bdirs = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=bq]');
      const dir = await page.getAttribute('.cl-bq', 'data-dir');
      bdirs.push(dir);
      if (dir === 'build') {
        const nTiles = (await page.$$('.cl-bank .cl-tile')).length;
        for (let k = 0; k < nTiles; k++) await page.keyboard.press('1');
        assert((await page.$$('.cl-built .tile')).length === nTiles, `⚖️ slide ${i + 1} (build): the number keys place every tile`);
      } else {
        await page.keyboard.press('2');
        assert(!!(await page.$('.cl-opt.cl-chosen')), `⚖️ slide ${i + 1} (${dir}): a number key marks the option`);
      }
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-kq-answer .kala-meaning')), `⚖️ slide ${i + 1} (${dir}): R reveals the answer and its meaning`);
      await page.keyboard.press('ArrowRight');
    }
    assert(bdirs.includes('reply') && bdirs.includes('build') && bdirs.includes('pick'), `the ⚖️ round mixes read, pick, reply and build (${bdirs.join(' ')})`);
    assert(!!(await page.$('.cl-done')), 'the ⚖️ round ends');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.waitForTimeout(400);
    const afterBanding = await readKey(page, 'state');
    assert(JSON.stringify(afterBanding) === JSON.stringify(stateBefore), 'after the Lebih & Paling class runs the learner\'s saved state is byte for byte as before');
    assert(JSON.stringify(afterBanding.banding) === JSON.stringify(learner().banding), 'state.banding is untouched');
    // Sebab & Kalau in class: the 🔗 tab after ⚖️, the explorer (a fork), a round of 8 on the keys only; writes nothing.
    assert((await page.textContent('[data-tab=sambung]')).includes('🔗') && (await page.textContent('[data-tab=sambung]')).includes('Sebab & Kalau'), 'the tab says 🔗 Sebab & Kalau');
    await page.click('[data-tab=sambung]');
    assert((await page.$$('.launch-item')).length === 5, 'the 🔗 tab lists the five parts');
    await page.click('.launch-item >> nth=4'); // Kalau
    const sambungActs = await page.$$eval('.launch-act', (els) => els.map((e) => e.getAttribute('data-act')));
    assert(sambungActs.join(' ') === 'explore sambung', `a 🔗 part offers the explorer and a round (${sambungActs.join(' ')})`);
    assert((await page.textContent('[data-act=sambung]')).includes('8'), 'the 🔗 round shows its 8 slides');
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=sexplore] .sb-fork');
    const sSaid = await page.textContent('.cl-explore .nm-reading-main b');
    await page.locator('.cl-explore .sambung-branch').nth(1).click();
    const sSaidAfter = await page.textContent('.cl-explore .nm-reading-main b');
    assert(sSaid !== sSaidAfter && /^Kalau /.test(sSaidAfter), `choosing the other branch in the class explorer changes the sentence (${sSaid} → ${sSaidAfter})`);
    await page.evaluate(() => document.activeElement && document.activeElement.blur());
    await page.keyboard.press('ArrowRight');
    assert(!!(await page.$('.cl-done')), 'Next leaves the 🔗 explorer (nothing to reveal)');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=sambung]');
    await page.click('.launch-item >> nth=0'); // Sebelum / Selepas
    await page.click('[data-act=sambung]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=sq]');
    assert(Number((await page.textContent('.cl-pos')).split('/')[1]) === 8, 'the 🔗 round has 8 slides');
    const sdirs = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=sq]');
      const dir = await page.getAttribute('.cl-sq', 'data-dir');
      sdirs.push(dir);
      if (dir === 'build') {
        const nTiles = (await page.$$('.cl-bank .cl-tile')).length;
        for (let k = 0; k < nTiles; k++) await page.keyboard.press('1');
        assert((await page.$$('.cl-built .tile')).length === nTiles, `🔗 slide ${i + 1} (build): the number keys place every tile`);
      } else {
        await page.keyboard.press('2');
        assert(!!(await page.$('.cl-opt.cl-chosen')), `🔗 slide ${i + 1} (${dir}): a number key marks the option`);
      }
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-kq-answer .kala-meaning')), `🔗 slide ${i + 1} (${dir}): R reveals the answer and its meaning`);
      await page.keyboard.press('ArrowRight');
    }
    assert(sdirs.includes('reply') && sdirs.includes('build') && sdirs.includes('pick'), `the 🔗 round mixes read, pick, reply and build (${sdirs.join(' ')})`);
    assert(!!(await page.$('.cl-done')), 'the 🔗 round ends');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.waitForTimeout(400);
    const afterSambung = await readKey(page, 'state');
    assert(JSON.stringify(afterSambung) === JSON.stringify(stateBefore), "after the Sebab & Kalau class runs the learner's saved state is byte for byte as before");
    assert(JSON.stringify(afterSambung.sambung) === JSON.stringify(learner().sambung), 'state.sambung is untouched');
    // Warna & Saiz Level 2 in class (9 Dec 2026): the 🎨 tab's level choice; Level 2 lists its four parts, a round of 8 labels each
    // question «Bab 8» or «Bab 15»; nothing is written (rule 9).
    await page.click('[data-tab=sifat]');
    const levels = await page.$$eval('.sifat-launch-level [data-level]', (els) => els.map((e) => `${e.getAttribute('data-level')}:${e.getAttribute('aria-checked')}`));
    assert(levels.join(' ') === '1:true 2:false', `the 🎨 tab has a level choice, Level 1 first (${levels.join(' ')})`);
    assert((await page.$$('.launch-item')).length === 7, 'Level 1 lists the seven parts');
    await page.click('.sifat-launch-level [data-level="2"]');
    assert((await page.$$('.launch-item')).length === 4, 'Level 2 lists the four Level 2 parts');
    await page.click('.launch-item >> nth=1'); // saiz
    await page.click('[data-act=sifat]');
    await page.click('.launch-start');
    const babs = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=fq]');
      babs.push(await page.textContent('.cl-fq .sifat-bab'));
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-kq-answer .kala-meaning')), `🎨 Level 2 slide ${i + 1}: R reveals the answer and its meaning`);
      await page.keyboard.press('ArrowRight');
    }
    assert(babs.filter((x) => x === 'Bab 15').length === 4 && babs.filter((x) => x === 'Bab 8').length === 4, `a Level 2 class round is half chapter 8, half chapter 15, each labelled (${babs.join(' ')})`);
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=sifat]');
    await page.click('.sifat-launch-level [data-level="1"]');
    await page.waitForTimeout(400);
    const afterSifat2 = await readKey(page, 'state');
    assert(JSON.stringify(afterSifat2) === JSON.stringify(stateBefore), "after the Warna & Saiz Level 2 class run the learner's saved state is byte for byte as before");
    // Sudah & Selalu Level 2 in class (9 Dec 2026): the ⏳ tab has the same level choice; Level 2 lists the six parts, the explorer
    // offers the chapter 9 to 11 verbs, a round of 8 labels each question «Bab 9», «Bab 10» or «Bab 11»; nothing is written (rule 9).
    await page.click('[data-tab=kala]');
    const klevels = await page.$$eval('.kala-launch-level [data-level]', (els) => els.map((e) => `${e.getAttribute('data-level')}:${e.getAttribute('aria-checked')}`));
    assert(klevels.join(' ') === '1:true 2:false', `the ⏳ tab has a level choice, Level 1 first (${klevels.join(' ')})`);
    await page.click('.kala-launch-level [data-level="2"]');
    assert((await page.$$('.launch-item')).length === 6, 'Level 2 lists the six parts');
    await page.click('.launch-item >> nth=1'); // Sedang / Masih
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=kexplore] .cl-explore[data-level="11"]');
    const kacts = await page.$$eval('.cl-explore .kala-act [lang="ms"]', (els) => els.map((e) => e.textContent));
    assert(kacts.length > 5 && kacts.every((a) => /^(ber|be|me|di)/.test(a)) && kacts.includes('menulis surat'), `the Level 2 class explorer offers the chapter 9 to 11 verbs (${kacts.slice(0, 5).join(', ')} …)`);
    await page.keyboard.press('ArrowRight');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=kala]');
    await page.click('.launch-item >> nth=0'); // Sudah / Belum, Level 2
    await page.click('[data-act=kala]');
    await page.click('.launch-start');
    const kbabs = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=kq]');
      kbabs.push(await page.textContent('.cl-kq .kala-bab'));
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-kq-answer .kala-meaning')), `⏳ Level 2 slide ${i + 1}: R reveals the answer and its meaning`);
      await page.keyboard.press('ArrowRight');
    }
    // Level 2 asks items from chapter 7 on (question2's `fit`: «pergi ke pantai», «ke Malaysia» are chapter 7 lines since the S2b sync of 10 Dec).
    assert(kbabs.every((x) => /^Bab (7|9|10|11)$/.test(x)) && kbabs.filter((x) => x === 'Bab 11').length >= 4, `a Level 2 class round is at least half chapter 11, each labelled (${kbabs.join(' ')})`);
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=kala]');
    await page.click('.kala-launch-level [data-level="1"]');
    await page.waitForTimeout(400);
    const afterKala2 = await readKey(page, 'state');
    assert(JSON.stringify(afterKala2) === JSON.stringify(stateBefore), "after the Sudah & Selalu Level 2 class run the learner's saved state is byte for byte as before");
    // Sebab & Kalau Level 2 in class: the 🔗 tab has the same level choice; Level 2 lists the five parts (chapter 14), the explorer
    // draws two things at once for «sambil», a round labels each question with its chapter; nothing is written (rule 9).
    await page.click('[data-tab=sambung]');
    await page.click('.sambung-launch-level [data-level="2"]');
    assert((await page.$$('.launch-item')).length === 5, 'the 🔗 Level 2 lists the five parts');
    await page.click('.launch-item >> nth=0'); // Sambil
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=sexplore] .cl-explore[data-level="14"] .sb-both');
    await page.keyboard.press('ArrowRight');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=sambung]');
    await page.click('.launch-item >> nth=1'); // Jadi / Supaya
    await page.click('[data-act=sambung]');
    await page.click('.launch-start');
    const sbabs = [];
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=sq]');
      sbabs.push(await page.textContent('.cl-sq .kala-bab'));
      await page.keyboard.press('r');
      await page.keyboard.press('ArrowRight');
    }
    assert(sbabs.every((x) => /^Bab (5|7|10|14)$/.test(x)) && sbabs.includes('Bab 14'), `a 🔗 Level 2 class round labels each question with its chapter (${sbabs.join(' ')})`);
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=sambung]');
    await page.click('.sambung-launch-level [data-level="1"]');
    await page.waitForTimeout(400);
    const afterSambung2 = await readKey(page, 'state');
    assert(JSON.stringify(afterSambung2) === JSON.stringify(stateBefore), "after the Sebab & Kalau Level 2 class run the learner's saved state is byte for byte as before");
    // Lebih & Paling Level 2 in class: the ⚖️ tab has the same level choice; Level 2 lists the five parts (chapter 16), the «ter»
    // explorer lists the two ter- side by side, a round of 8 on the keys only; nothing is written (rule 9).
    await page.click('[data-tab=banding]');
    await page.click('.banding-launch-level [data-level="2"]');
    assert((await page.$$('.launch-item')).length === 5, 'the ⚖️ Level 2 lists the five parts');
    await page.click('.launch-item >> nth=4'); // ter
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=bexplore] .cl-explore[data-level="16"] .banding-ter-item');
    const terKinds = await page.$$eval('.cl-explore .banding-ter-item', (els) => els.map((e) => e.getAttribute('data-kind')));
    assert(terKinds.includes('most') && terKinds.includes('oops'), `the class «ter» explorer shows both ter- (${terKinds.join(' ')})`);
    await page.keyboard.press('ArrowRight');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=banding]');
    await page.click('.launch-item >> nth=0'); // Lebih, Level 2
    await page.click('[data-act=banding]');
    await page.click('.launch-start');
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('.class-run[data-kind=bq]');
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-kq-answer .kala-meaning')), `⚖️ Level 2 slide ${i + 1}: R reveals the answer and its meaning`);
      await page.keyboard.press('ArrowRight');
    }
    assert(!!(await page.$('.cl-done')), 'the ⚖️ Level 2 round ends');
    await page.click('.cl-done .btn:not(.btn-primary)');
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=banding]');
    await page.click('.banding-launch-level [data-level="1"]');
    await page.waitForTimeout(400);
    const afterBanding2 = await readKey(page, 'state');
    assert(JSON.stringify(afterBanding2) === JSON.stringify(stateBefore), "after the Lebih & Paling Level 2 class run the learner's saved state is byte for byte as before");
    // Back to the chapter 4 source for the ⚡ round below.
    await page.click('[data-tab=chapters]');
    await page.click('.launch-item >> nth=3');
    // A ⚡ 4 frame round, keyboard only.
    await page.waitForSelector('.launcher');
    await page.click('[data-act=xframes]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=frame]');
    const n = Number((await page.textContent('.cl-pos')).split('/')[1]);
    for (let i = 0; i < n; i++) {
      await page.keyboard.press('1');
      await page.keyboard.press('2');
      assert((await page.$$('.cl-built .tile')).length === 2, `⚡ frame ${i + 1}: keys 1 and 2 place two tiles`);
      await page.keyboard.press('r');
      assert(!!(await page.$('.cl-sentence')), `⚡ frame ${i + 1}: R reveals the sentence`);
      await page.keyboard.press('PageDown');
    }
    assert(!!(await page.$('.cl-done')), 'the ⚡ frame round ends');
    // Turn teacher mode off from the badge (one tap).
    await page.click('.class-run .teacher-badge');
    await page.waitForSelector('.home');
    assert(!(await page.evaluate(() => document.documentElement.hasAttribute('data-teacher'))) && !(await page.$('#teacher-strip')), 'one tap on the badge turns teacher mode off');
    assert(!(await page.$('.launcher')), 'Home is the phone Home again');
    await page.waitForTimeout(400);
    const stateAfter = await readKey(page, 'state');
    if (JSON.stringify(stateAfter) !== JSON.stringify(stateBefore)) for (const k of Object.keys(stateAfter)) if (JSON.stringify(stateAfter[k]) !== JSON.stringify(stateBefore[k])) console.log('DIFF', k, String(JSON.stringify(stateBefore[k])).slice(0, 300), '→', JSON.stringify(stateAfter[k]).slice(0, 300));
    assert(JSON.stringify(stateAfter) === JSON.stringify(stateBefore), 'the learner\'s saved state is exactly as before');
    assert((await flames(page)) === flamesBefore, `the learner's 🔥 are unchanged (${flamesBefore})`);
    assert((await readKey(page, 'teacher')).on === false, 'teacher mode off is saved on the device');
    await page.close();
  }

  // ---- 2. The ⚡ stage is open in teacher mode only ----
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), null);
    await page.goto(BASE + '#/sedia/5/x');
    await page.waitForSelector('.stretch-screen');
    assert(!(await page.$('.btn-stretch')), 'learner mode: ⚡ 5 is locked (no 🔥 lit)');
    await seed(page, learner(), { on: true, translations: false, lajuTimer: false, autoplay: false });
    await page.goto(BASE + '#/sedia/5/x');
    await page.waitForSelector('.stretch-screen');
    assert(!!(await page.$('.btn-stretch')), 'teacher mode: ⚡ 5 is open');
    // The upright-phone hint.
    await page.goto(BASE + '#/');
    await page.waitForSelector('.launcher');
    assert(await page.isVisible('.rotate-hint'), 'a phone held upright in teacher mode shows the «turn sideways» hint');
    await page.close();
  }

  // ---- 3. Fit at 844×390, and the screenshots ----
  const sizes = [[1280, 720], [1920, 1080], [844, 390], [1180, 820]];
  const themes = [['kancil-light', { palette: 'kancil', theme: 'light' }], ['rebel-dark', { palette: 'rebel', theme: 'dark' }]];
  for (const [tname, th] of themes)
    for (const [w, hgt] of sizes) {
      const page = await browser.newPage({ viewport: { width: w, height: hgt } });
      page.on('pageerror', (e) => errors.push(e.message));
      const tag = `${w}x${hgt}-${tname}`;
      const shot = (name) => page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`) });
      const phone = w === 844;
      await seed(page, learner(th), { on: true, translations: false, lajuTimer: false, autoplay: false });
      await page.waitForSelector('.launcher');
      await page.click('.launch-item >> nth=3');
      await page.click('[data-act=xframes]');
      if (phone) assert(await page.evaluate(() => document.querySelector('.launcher').getBoundingClientRect().bottom <= innerHeight + 1), `${tag}: the launcher fits without scrolling`);
      await shot('01-launcher');
      // word card, hidden then revealed
      await page.click('[data-act=words]');
      await page.click('.launch-start');
      await page.waitForSelector('.class-run[data-kind=word]');
      assert(!!(await page.$('.cl-hidden')), `${tag}: a word card hides its translation`);
      await shot('02-word-hidden');
      await page.keyboard.press('r');
      assert(!(await page.$('.cl-hidden')) && !!(await page.$('.cl-gloss')), `${tag}: R reveals the meaning`);
      await shot('03-word-revealed');
      await page.click('.cl-exit');
      // a ⚡ frame
      await page.click('[data-act=xframes]');
      await page.click('.launch-start');
      await page.waitForSelector('.class-run[data-kind=frame]');
      await page.keyboard.press('1');
      await page.keyboard.press('1');
      if (phone) assert(await fits(page), `${tag}: a frame fits without scrolling`);
      await shot('04-frame');
      await page.keyboard.press('r');
      if (phone) assert(await fits(page), `${tag}: a revealed frame fits without scrolling`);
      await shot('05-frame-revealed');
      await page.click('.cl-exit');
      // the ⚡ dialogue mid-scene, and a reply step
      await page.click('[data-act=xdialogue]');
      await page.click('.launch-start');
      await page.waitForSelector('.class-run');
      for (let i = 0; i < 6; i++) await page.keyboard.press('PageDown');
      await page.keyboard.press('h');
      await shot('06-dialogue');
      await page.keyboard.press('h');
      for (let i = 0; i < 20 && !(await page.$('.class-run[data-kind=reply][data-revealed="0"]')); i++) await page.keyboard.press('PageDown');
      await page.keyboard.press('2');
      if (phone) assert(await fits(page), `${tag}: a reply step fits without scrolling`);
      await shot('07-reply');
      await page.keyboard.press('r');
      await shot('08-reply-revealed');
      await page.click('.cl-exit');
      // Cari Benda (chapter 4's picture scene)
      await page.click('[data-act=cari]');
      await page.click('.launch-start');
      await page.waitForSelector('.class-run[data-kind=cari]');
      await page.keyboard.press('3');
      await shot('09-cari');
      await page.click('.cl-exit');
      // Nombor & Masa: Masa round
      await page.click('[data-tab=nombor]');
      await page.click('.launch-item >> nth=5');
      await page.click('[data-act=nombor]');
      await page.click('.launch-start');
      await page.waitForSelector('.class-run[data-kind=nm]');
      await page.waitForTimeout(1100);
      await shot('10-nombor');
      await page.keyboard.press('r');
      await shot('11-nombor-revealed');
      await page.click('.cl-exit');
      // Settings with the switch
      await page.goto(BASE + '#/settings');
      await page.waitForSelector('#teacher-switch');
      await page.$eval('.teacher-setting', (el) => el.scrollIntoView({ block: 'center' }));
      await shot('12-settings');
      await page.close();
    }
  // ---- 4. Screenshots for the final-polish report (English interface) ----
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner({ lang: 'en' }), { on: true, translations: false, lajuTimer: false, autoplay: false });
    await page.waitForSelector('.launcher');
    await page.click('.launch-item >> nth=3');
    assert((await page.textContent('[data-act=allwords]')).trim().startsWith('All chapter words'), 'the English launcher says "All chapter words"');
    await page.screenshot({ path: path.join(FINAL, '1280x720-launcher-all-chapter-words.png') });
    await page.click('[data-act=dialogue]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run');
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight'); // reply step of line 4 (Next reveals, then moves): unrevealed
    assert(!!(await page.$('.class-run[data-kind=reply][data-revealed="0"]')), 'a chapter dialogue reply step is on screen');
    await page.keyboard.press('2');
    await page.screenshot({ path: path.join(FINAL, '1280x720-chapter-dialogue-reply-step.png') });
    await page.keyboard.press('r');
    await page.screenshot({ path: path.join(FINAL, '1280x720-chapter-dialogue-reply-revealed.png') });
    await page.close();
  }
  // ---- 5. Sudah & Selalu in class: the launcher tab, the explorer with the ladder, a question, its answer (4 Dec 2026) ----
  const seededRandom = () => {
    let a = 0x2545f491;
    Math.random = () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  for (const [tname, th, w, hgt] of [['kancil-light', themes[0][1], 1280, 720], ['kancil-light', themes[0][1], 844, 390], ['rebel-dark', themes[1][1], 1280, 720]]) {
    const page = await browser.newPage({ viewport: { width: w, height: hgt } });
    await page.addInitScript(seededRandom);
    page.on('pageerror', (e) => errors.push(e.message));
    const tag = `${w}x${hgt}-${tname}`;
    const shot = (name) => page.screenshot({ path: path.join(KALA_OUT, `teacher-${tag}-${name}.png`) });
    const phone = w === 844;
    await seed(page, learner(th), { on: true, translations: false, lajuTimer: false, autoplay: false });
    await page.waitForSelector('.launcher');
    await page.click('[data-tab=kala]');
    await page.click('.launch-item >> nth=4');
    if (phone) assert(await page.evaluate(() => document.querySelector('.launcher').getBoundingClientRect().bottom <= innerHeight + 1), `${tag}: the ⏳ launcher fits without scrolling`);
    await shot('01-launcher');
    await page.click('[data-act=explore]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=kexplore] .kala-ladder');
    assert(await page.evaluate(() => { const a = document.querySelector('.cl-explore .nm-week').getBoundingClientRect(); const b = document.querySelector('.cl-explore .kala-ladder').getBoundingClientRect(); return a.right <= b.left + 1; }), `${tag}: the ladder sits beside the week strip in class`);
    await page.locator('.cl-explore .nm-week-day').nth(0).click();
    await page.locator('.cl-explore .nm-week-day').nth(2).click();
    await shot('02-explore');
    await page.click('.cl-exit');
    await page.click('[data-act=kala]');
    await page.click('.launch-start');
    await page.waitForSelector('.class-run[data-kind=kq]');
    if (phone) assert(await fits(page), `${tag}: a Sudah & Selalu question fits without scrolling`);
    await shot('03-question');
    await page.keyboard.press('2');
    await page.keyboard.press('r');
    await shot('04-revealed');
    if (phone) assert(await fits(page), `${tag}: a revealed Sudah & Selalu question fits without scrolling`);
    await shot('04-revealed');
    await page.click('.cl-exit');
    await page.close();
  }
  // the upright-phone hint, once per theme
  for (const [tname, th] of themes) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await seed(page, learner(th), { on: true, translations: false, lajuTimer: false, autoplay: false });
    await page.waitForSelector('.launcher');
    await page.screenshot({ path: path.join(OUT, `390x844-${tname}-13-upright-hint.png`) });
    await page.close();
  }

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
