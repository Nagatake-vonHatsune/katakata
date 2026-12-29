// End-to-end: the Guru area (teacher mode, 30 Nov 2026). A brand-new learner (no progress at all) is on the device; with
// teacher mode off, #/guru goes Home. With teacher mode on, the teacher menu opens Guru, chapter 1 opens with every section,
// the answers are hidden until R (or the button), → / PageDown walk the items and move on to the next section, a plan step
// jumps to its component, H switches the teacher text to Japanese, and nothing in IndexedDB changes (learner state, teacher
// setting, slots). Phone upright (390×844) and TV (1920×1080, 1280×720) have no sideways scrolling. Screenshots go to
// docs/guru/ (or GURU_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/guru.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
/** The last chapter of the course (one file a chapter, none left out). */
const LAST = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'ms', 'kelas')).filter((f) => /^c\d\d\.json$/.test(f)).length;
const OUT = process.env.GURU_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'guru');
fs.mkdirSync(OUT, { recursive: true });
const ROOT = path.join(__dirname, '..', '..');
const guru = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'guru', 'ms', 'c01.json'), 'utf8'));
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

const learner = () => ({
  schemaVersion: 1,
  createdAt: '2026-11-30T00:00:00.000Z',
  profile: { name: 'New Learner', onboarded: true, voice: 'none' },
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
  howToSeen: {},
  scores: { bestSession: 0, bestCombo: 0, fastestMs: 0, total: 0, lajuBest: 0, lajuPlays: 0 },
});

const idbAll = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const out = {};
          const cur = req.result.transaction('kv').objectStore('kv').openCursor();
          cur.onsuccess = () => {
            const c = cur.result;
            if (!c) return resolve(JSON.stringify(out));
            out[c.key] = c.value;
            c.continue();
          };
        };
      }),
  );

async function seed(page, state, teacherPrefs, theme = 'light', palette = 'kancil') {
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
    [{ ...state, settings: { ...state.settings, theme, palette } }, teacherPrefs],
  );
  await page.reload();
}
const noSideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), fullPage: false });
const TEACHER = { on: true, translations: false, lajuTimer: false, autoplay: false };

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // ---- 1. Teacher mode off: no Guru ----
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), null);
    await page.waitForSelector('.home');
    await page.goto(BASE + '#/guru/1');
    await page.waitForSelector('.home');
    assert(!(await page.$('.guru')), 'teacher mode off: #/guru/1 goes Home');
    await page.close();
  }

  // ---- 2. Phone upright, teacher mode on, a learner with no progress ----
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), TEACHER);
    await page.waitForSelector('.teacher-menu .teacher-guru');
    const before = await idbAll(page);
    // each chapter and stage file is its own chunk (assets/<chapter>-<hash>.js, assets/stage1-<hash>.js): the list loads none, a chapter screen loads its own
    const chunkRequests = [];
    page.on('request', (r) => {
      const m = /\/assets\/(\d+|stage\d+)-[\w-]+\.js$/.exec(r.url());
      if (m) chunkRequests.push(m[1]);
    });
    await page.click('.teacher-menu .teacher-guru');
    await page.waitForSelector('.guru-chapters');
    assert(chunkRequests.length === 0, `the Guru list loads no chapter chunk (${chunkRequests.join(',') || 'none'})`);
    assert(page.url().endsWith('#/guru'), 'the teacher menu opens #/guru');
    const chapters = await page.$$eval('.guru-chapter', (els) => els.map((e) => [e.dataset.chapter, e.disabled]));
    assert(chapters.length === LAST, `the list shows all ${LAST} chapters`);
    assert(chapters.find((c) => c[0] === '1')[1] === false, 'chapter 1 is open for a learner with no progress');
    const ported = fs.readdirSync(path.join(ROOT, 'content', 'guru', 'ms')).filter((f) => /^c\d\d\.json$/.test(f)).map((f) => String(Number(f.slice(1, 3))));
    // From chapter 19 on a chapter has a page in the format of the other courses (content/ms/guru).
    ported.push(...fs.readdirSync(path.join(ROOT, 'content', 'ms', 'guru')).map((f) => String(Number(f.slice(1, 3)))));
    assert(chapters.filter((c) => !c[1]).map((c) => c[0]).join(',') === ported.join(','), `the ported chapters (${ported.join(', ')}) are open`);
    assert(chapters.filter((c) => c[1]).length === LAST - ported.length, 'chapters with no material yet are listed as not ported');
    assert(await noSideways(page), 'phone: the chapter list has no sideways scrolling');
    // Stage 1 is listed right after chapter 9.
    const order = await page.$$eval('.guru-chapters > li', (els) => els.map((e) => (e.querySelector('.guru-stage') ? 'stage' + e.querySelector('.guru-stage').dataset.stage : e.querySelector('.guru-chapter').dataset.chapter)));
    assert(order.indexOf('stage1') === order.indexOf('9') + 1 && order.length === LAST + 2, `Stage 1 is listed right after chapter 9 (${order.slice(7, 12).join(', ')} ...)`);
    assert(order.indexOf('stage2') === order.indexOf('18') + 1 && order[order.length - 1] === String(LAST), 'Stage 2 is listed right after chapter 18, then the chapters from 19 on');
    await shot(page, 'phone-01-list.png');

    await page.click('.guru-chapter[data-chapter="1"]');
    await page.waitForSelector('.guru-page[data-section="plan"]');
    assert(chunkRequests.join(',') === '1', `opening chapter 1 loads only its own chunk (${chunkRequests.join(',')})`);
    const tabs = await page.$$eval('.guru-tabs [data-sec]', (els) => els.map((e) => e.dataset.sec));
    assert(tabs.join(',') === 'plan,grammar,words,drills,conversation,listening,reading,tasks,culture,test,skills,fast', `chapter 1 has every section (${tabs.join(', ')})`);
    assert((await page.$$('.guru-page [data-id^="block-"]')).length === guru.plan.blocks.length, `the plan shows ${guru.plan.blocks.length} blocks`);
    assert((await page.textContent('.guru-ja-draft')).includes('draft'), 'the Japanese-draft note is shown');
    assert((await page.textContent('.guru-links')).includes('Sedia Kelas'), 'the Kata-Kata links are listed');
    assert(await noSideways(page), 'phone: the plan has no sideways scrolling');
    await shot(page, 'phone-02-plan.png');

    // A plan step jumps to its component.
    await page.click('[data-id="block-a"] tr:last-child .guru-ref');
    await page.waitForSelector('.guru-page[data-section="drills"]');
    assert(await page.$eval('.guru-item.guru-focus', (e) => e.dataset.id) === 'drill-2', 'Block A, 40–45 jumps to Drill 2');

    // Answers hidden until R.
    await page.click('.guru-tabs [data-sec="grammar"]');
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    assert(await page.$eval('.guru-key', (e) => e.hidden), 'answers are hidden at first');
    await page.keyboard.press('r');
    assert(!(await page.$eval('.guru-key', (e) => e.hidden)), 'R shows the answers');
    assert(await noSideways(page), 'phone: grammar has no sideways scrolling');
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, 'phone-03-grammar-answers.png');
    await page.click('.guru-answers');
    assert(await page.$eval('.guru-key', (e) => e.hidden), 'the button hides them again');

    // Every section renders on the phone with no sideways scrolling.
    for (const s of tabs) {
      await page.click(`.guru-tabs [data-sec="${s}"]`);
      await page.waitForSelector(`.guru-page[data-section="${s}"] .guru-item`);
      assert(await noSideways(page), `phone: ${s} has no sideways scrolling`);
    }
    await page.click('.guru-tabs [data-sec="conversation"]');
    await page.waitForSelector('.guru-page[data-section="conversation"]');
    await shot(page, 'phone-04-conversation.png');

    // Every other ported chapter: its sections, its units and its blocks; no sideways scrolling.
    for (const n of ported.filter((x) => x !== '1' && Number(x) < 19)) {
      const g = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'guru', 'ms', `c${n.padStart(2, '0')}.json`), 'utf8'));
      await page.goto(BASE + `#/guru/${n}`);
      await page.waitForSelector('.guru-page[data-section="plan"]');
      const secs = await page.$$eval('.guru-tabs [data-sec]', (els) => els.map((e) => e.dataset.sec));
      // chapter 18 is the review chapter: its plan, its review sheets (the test tab) and the fast pack only
      const need = g.kind === 'review' ? ['plan', 'test', 'fast'] : ['plan', 'grammar', 'words', 'drills', 'conversation', 'listening', 'reading', 'tasks', 'culture', 'test', 'fast'];
      assert(need.every((x) => secs.includes(x)) && (g.kind !== 'review' || secs.length === 3), `chapter ${n} has its sections (${secs.join(', ')})`);
      assert((await page.$$('.guru-page [data-id^="block-"]')).length === g.plan.blocks.length, `chapter ${n}: the plan shows ${g.plan.blocks.length} blocks`);
      for (const u of g.plan.units ?? []) assert((await page.textContent('.guru-page')).includes(`Unit ${u.id}`), `chapter ${n}: unit ${u.id} is labelled`);
      for (const sec of secs) {
        await page.click(`.guru-tabs [data-sec="${sec}"]`);
        await page.waitForSelector(`.guru-page[data-section="${sec}"] .guru-item`);
        assert(await noSideways(page), `phone: chapter ${n} ${sec} has no sideways scrolling`);
      }
    }

    // Chapter 9 leads on to Stage 1, and Stage 1 back to chapter 9.
    await page.goto(BASE + '#/guru/9');
    await page.waitForSelector('.guru-page[data-section="plan"]');
    assert((await page.textContent('.guru-foot')).includes('Stage 1 ›'), 'chapter 9: the next link is Stage 1');
    await page.click('.guru-foot .btn:last-child');
    await page.waitForSelector('.guru-stage-page[data-section="review"]');
    assert(page.url().endsWith('#/guru/stage1'), 'the Stage 1 link opens #/guru/stage1');
    assert((await page.textContent('.guru-foot')).includes('‹ Chapter 9'), 'Stage 1: the previous link is chapter 9');
    const stageTabs = await page.$$eval('.guru-tabs [data-sec]', (els) => els.map((e) => e.dataset.sec));
    assert(stageTabs.join(',') === 'review,test,scripts,sheet,record', `Stage 1 has its sections (${stageTabs.join(', ')})`);
    assert((await page.textContent('.guru-ja-draft')).includes('draft'), 'Stage 1: the Japanese-draft note is shown');
    for (const sec of stageTabs) {
      await page.click(`.guru-tabs [data-sec="${sec}"]`);
      await page.waitForSelector(`.guru-stage-page[data-section="${sec}"] .guru-item`);
      assert(await noSideways(page), `phone: Stage 1 ${sec} has no sideways scrolling`);
    }
    await page.click('.guru-tabs [data-sec="test"]');
    await page.waitForSelector('.guru-stage-page[data-section="test"] .guru-passmark');
    assert((await page.textContent('.guru-passmark')).includes('48 of 80'), 'the test shows the 48 / 80 pass mark as guidance');
    assert((await page.$$('.guru-stage-page [data-item^="A-L"]')).length === 10 && (await page.$$('.guru-stage-page [data-item^="B-L"]')).length === 10, 'both versions list their 10 listening items');
    assert(await page.$eval('.guru-stage-page [data-item="A-L1"] .guru-ans', (e) => e.hidden), 'the answers are hidden at first');
    await page.keyboard.press('r');
    assert(!(await page.$eval('.guru-stage-page [data-item="A-L1"] .guru-ans', (e) => e.hidden)), 'R shows the answers');
    await shot(page, 'phone-05-stage1-test.png');
    await page.keyboard.press('r');
    await page.click('.guru-tabs [data-sec="scripts"]');
    await page.waitForSelector('.guru-stage-page[data-section="scripts"] .guru-lines');
    await shot(page, 'phone-06-stage1-scripts.png');

    // Chapter 18 (the review chapter) leads to Stage 2 and back.
    await page.goto(BASE + '#/guru/18');
    await page.waitForSelector('.guru-page[data-section="plan"]');
    assert((await page.textContent('.guru-foot')).includes('Stage 2 ›'), 'chapter 18: the next link is Stage 2');
    assert((await page.$$('.guru-page [data-id^="block-"]')).length === 5, 'chapter 18: the plan shows its five blocks (18A to 18E)');
    await shot(page, 'phone-07-c18-plan.png');
    await page.click('[data-id="block-c"] tr:first-child .guru-ref-stage');
    await page.waitForSelector('.guru-stage-page[data-section="test"] .guru-passmark');
    assert(page.url().endsWith('#/guru/stage2/test'), 'block 18C leads to #/guru/stage2/test');
    assert((await page.textContent('.guru-tabs')).includes('A2 test'), 'Stage 2: the test tab says A2');
    const st2Tabs = await page.$$eval('.guru-tabs [data-sec]', (els) => els.map((e) => e.dataset.sec));
    assert(st2Tabs.join(',') === 'test,scripts,sheet,record', `Stage 2 has its sections, its review being chapter 18 (${st2Tabs.join(', ')})`);
    assert((await page.textContent('.guru-foot')).includes('‹ Chapter 18'), 'Stage 2: the previous link is chapter 18');
    assert((await page.textContent('.guru-passmark')).includes('48 of 80'), 'Stage 2: the 48 / 80 pass mark is shown as guidance');
    assert((await page.$$('.guru-stage-page [data-item^="A-L"]')).length === 10 && (await page.$$('.guru-stage-page [data-item^="B-S2."]')).length === 4, 'Stage 2: 10 listening items and 4 speaking cards per version');
    assert((await page.$$eval('.guru-stage-page [data-item^="A-S2."] .guru-flag', (els) => els.map((e) => e.textContent.trim()))).join('|') === 'compulsory pair: request (chapter 12)|compulsory pair: request (chapter 12)|compulsory pair: mishap (chapter 16)|compulsory pair: mishap (chapter 16)', 'Stage 2: the four cards are flagged as two compulsory pairs');
    for (const sec of st2Tabs) {
      await page.click(`.guru-tabs [data-sec="${sec}"]`);
      await page.waitForSelector(`.guru-stage-page[data-section="${sec}"] .guru-item`);
      assert(await noSideways(page), `phone: Stage 2 ${sec} has no sideways scrolling`);
    }
    await page.click('.guru-tabs [data-sec="test"]');
    await page.waitForSelector('.guru-stage-page[data-section="test"] .guru-passmark');
    await shot(page, 'phone-08-stage2-test.png');
    await page.click('.guru-review-link');
    await page.waitForSelector('.guru-page[data-section="test"] [data-id="review-pack"]');
    assert(page.url().endsWith('#/guru/18/test'), 'Stage 2 leads back to the review sheets of chapter 18');
    assert((await page.$$('.guru-page [data-id^="review-18"]')).length === 3 && (await page.$$('.guru-page [data-id="review-pack"] .guru-frame')).length === 6, 'chapter 18: the review pack (6 frames) and the three review sheets');
    assert((await page.$$('.guru-page [data-id="review-pack"] .guru-words li')).length === 20, 'chapter 18: the 20 Sedia Kelas review cards are listed');
    assert(await noSideways(page), 'phone: the chapter 18 review has no sideways scrolling');
    await shot(page, 'phone-09-c18-review.png');

    const after = await idbAll(page);
    assert(before === after, 'nothing in IndexedDB changed (learner state, teacher setting, slots)');
    await page.close();
  }

  // ---- 3. TV, keys and clicker ----
  for (const [w, hgt, theme, palette] of [[1920, 1080, 'light', 'kancil'], [1280, 720, 'dark', 'rebel']]) {
    const page = await browser.newPage({ viewport: { width: w, height: hgt }, deviceScaleFactor: w === 1920 ? 1 : 2 });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), TEACHER, theme, palette);
    await page.waitForSelector('.launcher');
    const before = await idbAll(page);
    await page.goto(BASE + '#/guru/1');
    await page.waitForSelector('.guru-page[data-section="plan"]');
    const tag = `tv-${w}x${hgt}-${palette}-${theme}`;
    assert(await noSideways(page), `${tag}: no sideways scrolling`);
    await shot(page, `${tag}-01-plan.png`);
    const items = (await page.$$('.guru-item')).length;
    for (let i = 0; i < items; i++) await page.keyboard.press('ArrowRight');
    assert(await page.$eval('.guru-item.guru-focus', (e) => e.dataset.id) === 'plan-notes', `${tag}: → walks the plan items to the last one`);
    await page.keyboard.press('PageDown');
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    assert(true, `${tag}: PageDown after the last item moves on to the next section`);
    await page.keyboard.press('PageUp');
    await page.waitForSelector('.guru-page[data-section="plan"]');
    assert(await page.$eval('.guru-item.guru-focus', (e) => e.dataset.id) === 'plan-notes', `${tag}: PageUp at the first item goes back to the last item of the previous section`);
    await page.goto(BASE + '#/guru/1/drills');
    await page.waitForSelector('.guru-page[data-section="drills"]');
    await page.keyboard.press('r');
    await page.keyboard.press('ArrowRight');
    assert(!(await page.$eval('.guru-ans', (e) => e.hidden)), `${tag}: R shows the drill answers`);
    assert(await noSideways(page), `${tag}: drills have no sideways scrolling`);
    await shot(page, `${tag}-02-drill-answers.png`);
    await page.keyboard.press('r');
    await page.goto(BASE + '#/guru/1/listening');
    await page.waitForSelector('.guru-page[data-section="listening"]');
    await page.keyboard.press('h');
    await page.waitForFunction(() => document.querySelector('.guru-tabs [data-sec="listening"]') && /五つの場所/.test(document.querySelector('.guru-body').textContent));
    assert(true, `${tag}: H switches the teacher text to Japanese`);
    await page.click('.guru-script summary');
    await shot(page, `${tag}-03-listening-ja.png`);
    await page.keyboard.press('h');
    const after = await idbAll(page);
    assert(before === after, `${tag}: nothing in IndexedDB changed`);
    await page.close();
  }

  // ---- Grammar points with a «drill on screen» link (chapter 4, 4 Dec 2026): links go to Sudah & Selalu; nothing is written ----
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), TEACHER);
    await page.waitForSelector('.launcher');
    const before = await idbAll(page);
    await page.goto(BASE + '#/guru/1');
    await page.waitForSelector('.guru-page[data-section="plan"]');
    await page.click('.guru-tabs [data-sec="grammar"]');
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    assert((await page.$$('.guru-drill')).length === 0, 'chapter 1 grammar points have no drill links');
    await page.goto(BASE + '#/guru/4/grammar');
    await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
    const links = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
    assert(JSON.stringify(links.map((x) => [x.id, x.routes])) === JSON.stringify([['g04', ['#/kala/ms/kali']], ['g06', ['#/kala/ms/sudah', '#/kala/ms/sedang', '#/kala/ms/akan']], ['g07', ['#/kala/ms/pernah']], ['g08', ['#/sambung/ms/sebelum']]]), `chapter 4: g04, g06, g07 and g08 carry the drill links ${JSON.stringify(links.map((x) => [x.id, x.routes]))}`);
    assert(links.every((x) => x.text.every((t) => t.includes(x.id === 'g08' ? 'Sebab & Kalau' : 'Sudah & Selalu'))), 'each link names the drill');
    assert(await noSideways(page), 'phone: the links cause no sideways scrolling');
    await page.click('a.guru-drill[href="#/kala/ms/kali"]');
    await page.waitForSelector('.screen[data-part="kali"] .kala-ladder');
    assert(page.url().endsWith('#/kala/ms/kali'), 'the link opens the frequency explorer with the ladder');
    await page.goBack();
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    // Chapter 6: the comparison points g02 to g06 link to the Lebih & Paling parts.
    await page.goto(BASE + '#/guru/6/grammar');
    await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
    const links6 = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
    assert(JSON.stringify(links6.map((x) => [x.id, x.routes])) === JSON.stringify([['g02', ['#/banding/ms/lebih', '#/banding/ms/kurang']], ['g03', ['#/banding/ms/sama']], ['g04', ['#/banding/ms/paling']], ['g05', ['#/banding/ms/sangat']], ['g06', ['#/banding/ms/mana']]]), `chapter 6: g02 to g06 carry the Lebih & Paling links ${JSON.stringify(links6.map((x) => [x.id, x.routes]))}`);
    assert(links6.every((x) => x.text.every((t) => t.includes('Lebih & Paling'))), 'each chapter 6 link names the drill');
    assert(await noSideways(page), 'phone: the chapter 6 links cause no sideways scrolling');
    await page.click('a.guru-drill[href="#/banding/ms/paling"]');
    await page.waitForSelector('.screen[data-part="paling"] .bd-bars');
    assert(page.url().endsWith('#/banding/ms/paling'), 'the link opens the «paling» explorer with its bars');
    await page.goBack();
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    // Chapters 5 and 7: the linking points link to the Sebab & Kalau parts (chapter 4 g08 is checked above); chapter 5's
    // adjective points (g02 to g06) also link to the Warna & Saiz parts.
    const C5 = [['g02', ['#/sifat/ms/susunan', '#/sifat/ms/saiz', '#/sifat/ms/tidak']], ['g03', ['#/sambung/ms/tetapi', '#/sifat/ms/warna', '#/sifat/ms/rasa']], ['g04', ['#/sifat/ms/yang']], ['g05', ['#/sambung/ms/sebab', '#/sifat/ms/perasaan']], ['g06', ['#/sifat/ms/saiz']]];
    for (const [ch, want] of [[5, C5], [7, [['g04', ['#/sambung/ms/kemudian']], ['g05', ['#/sambung/ms/kalau']]]]]) {
      await page.goto(BASE + `#/guru/${ch}/grammar`);
      await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
      const ls = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
      assert(JSON.stringify(ls.map((x) => [x.id, x.routes])) === JSON.stringify(want), `chapter ${ch}: the linking points carry the Sebab & Kalau links ${JSON.stringify(ls.map((x) => [x.id, x.routes]))}`);
      assert(ls.every((x) => x.text.every((t) => t.includes('Sebab & Kalau') || t.includes('Warna & Saiz'))), `each chapter ${ch} link names its drill`);
      assert(await noSideways(page), `phone: the chapter ${ch} links cause no sideways scrolling`);
    }
    // Chapters 8 and 15: the describing points link to Warna & Saiz Level 2 (#/sifat/ms/<part>/2).
    const C8 = [['g02', ['#/sifat/ms/warna/2', '#/sifat/ms/susunan/2']], ['g05', ['#/sifat/ms/saiz/2']]];
    const C15 = [['g03', ['#/sifat/ms/yang/2']], ['g04', ['#/sifat/ms/warna/2']], ['g06', ['#/sifat/ms/yang/2']], ['g07', ['#/sifat/ms/susunan/2', '#/sifat/ms/saiz/2']], ['g08', ['#/sifat/ms/susunan/2']]];
    for (const [ch, want] of [[8, C8], [15, C15]]) {
      await page.goto(BASE + `#/guru/${ch}/grammar`);
      await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
      const ls = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
      assert(JSON.stringify(ls.map((x) => [x.id, x.routes])) === JSON.stringify(want), `chapter ${ch}: the describing points carry the Warna & Saiz Level 2 links ${JSON.stringify(ls.map((x) => [x.id, x.routes]))}`);
      assert(ls.every((x) => x.text.every((t) => t.includes('Warna & Saiz'))), `each chapter ${ch} link names the drill`);
      assert(await noSideways(page), `phone: the chapter ${ch} links cause no sideways scrolling`);
    }
    // Chapters 9 to 11: the aspect points link to Sudah & Selalu Level 2 (#/kala/ms/<part>/2).
    const C9 = [['g04', ['#/kala/ms/sudah/2']], ['g05', ['#/kala/ms/bila/2']]];
    const C10 = [['g03', ['#/kala/ms/kali/2']], ['g07', ['#/kala/ms/sudah/2', '#/kala/ms/sedang/2', '#/kala/ms/pernah/2']]];
    const C11 = [['g05', ['#/kala/ms/sedang/2', '#/kala/ms/sudah/2', '#/kala/ms/akan/2']]];
    for (const [ch, want] of [[9, C9], [10, C10], [11, C11]]) {
      await page.goto(BASE + `#/guru/${ch}/grammar`);
      await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
      const ls = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
      assert(JSON.stringify(ls.map((x) => [x.id, x.routes])) === JSON.stringify(want), `chapter ${ch}: the aspect points carry the Sudah & Selalu Level 2 links ${JSON.stringify(ls.map((x) => [x.id, x.routes]))}`);
      assert(ls.every((x) => x.text.every((t) => t.includes('Sudah & Selalu'))), `each chapter ${ch} link names the drill`);
      assert(await noSideways(page), `phone: the chapter ${ch} links cause no sideways scrolling`);
    }
    // On a teacher's device every Level 2 part is open: the chapter 11 «sedang» link opens Level 2.
    await page.click('a.guru-drill[href="#/kala/ms/sedang/2"]');
    await page.waitForSelector('.kala-level2[data-part="sedang"] .kala-explore');
    assert(page.url().endsWith('#/kala/ms/sedang/2'), 'the link opens the «sedang» Level 2 explorer');
    await page.goBack();
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    await page.goto(BASE + '#/guru/15/grammar');
    await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
    // On a teacher's device every Level 2 part is open: the chapter 15 «yang» link opens Level 2.
    await page.click('a.guru-drill[href="#/sifat/ms/yang/2"] >> nth=0');
    await page.waitForSelector('.sifat-level2[data-part="yang"] .sifat-explore');
    assert(page.url().endsWith('#/sifat/ms/yang/2'), 'the link opens the «yang» Level 2 explorer');
    await page.goBack();
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    // Chapter 14: the linking points link to Sebab & Kalau Level 2 (#/sambung/ms/<part>/2); on a teacher's device it is open.
    {
      const C14 = [['g02', ['#/sambung/ms/kalau/2']], ['g03', ['#/sambung/ms/sebab/2']], ['g04', ['#/sambung/ms/sebab/2']], ['g05', ['#/sambung/ms/tetapi/2']], ['g06', ['#/sambung/ms/sebelum/2']], ['g07', ['#/sambung/ms/kemudian/2']], ['g08', ['#/sambung/ms/sebab/2', '#/sambung/ms/tetapi/2']]];
      await page.goto(BASE + '#/guru/14/grammar');
      await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
      const ls = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
      assert(JSON.stringify(ls.map((x) => [x.id, x.routes])) === JSON.stringify(C14), `chapter 14: the linking points carry the Sebab & Kalau Level 2 links ${JSON.stringify(ls.map((x) => [x.id, x.routes]))}`);
      assert(ls.every((x) => x.text.every((t) => t.includes('Sebab & Kalau'))), 'each chapter 14 link names the drill');
      assert(await noSideways(page), 'phone: the chapter 14 links cause no sideways scrolling');
      await page.click('a.guru-drill[href="#/sambung/ms/sebelum/2"]');
      await page.waitForSelector('.sambung-level2[data-part="sebelum"] .sambung-explore .sb-both');
      assert(page.url().endsWith('#/sambung/ms/sebelum/2'), 'the link opens the «sambil» Level 2 explorer');
      await page.goBack();
      await page.waitForSelector('.guru-page[data-section="grammar"]');
    }
    // Chapter 16: the two ter- points link to Lebih & Paling Level 2 («ter», #/banding/ms/ter/2); on a teacher's device it is open.
    {
      await page.goto(BASE + '#/guru/16/grammar');
      await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
      const ls = await page.$$eval('.guru-points li', (lis) => lis.map((li) => ({ id: li.querySelector('code').textContent, routes: [...li.querySelectorAll('a.guru-drill')].map((a) => a.getAttribute('href')), text: [...li.querySelectorAll('a.guru-drill')].map((a) => a.textContent) })).filter((x) => x.routes.length));
      assert(JSON.stringify(ls.map((x) => [x.id, x.routes])) === JSON.stringify([['g02', ['#/banding/ms/ter/2']], ['g06', ['#/banding/ms/ter/2']]]), `chapter 16: the two ter- points carry the Lebih & Paling Level 2 link ${JSON.stringify(ls.map((x) => [x.id, x.routes]))}`);
      assert(ls.every((x) => x.text.every((t) => t.includes('Lebih & Paling'))), 'each chapter 16 link names the drill');
      await page.click('a.guru-drill[href="#/banding/ms/ter/2"] >> nth=0');
      await page.waitForSelector('.banding-level2[data-part="ter"] .banding-ter-item');
      assert(page.url().endsWith('#/banding/ms/ter/2'), 'the link opens the «ter» Level 2 explorer');
      await page.goBack();
      await page.waitForSelector('.guru-page[data-section="grammar"]');
    }
    await page.goto(BASE + '#/guru/7/grammar');
    await page.waitForSelector('.guru-page[data-section="grammar"] .guru-points');
    await page.click('a.guru-drill[href="#/sambung/ms/kalau"]');
    await page.waitForSelector('.screen[data-part="kalau"] .sb-fork');
    assert(page.url().endsWith('#/sambung/ms/kalau'), 'the link opens the «kalau» explorer with its fork');
    await page.goBack();
    await page.waitForSelector('.guru-page[data-section="grammar"]');
    assert(before === (await idbAll(page)), 'following a drill link changes nothing in IndexedDB');
    await page.close();
  }

  await browser.close();
  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log('guru e2e passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
