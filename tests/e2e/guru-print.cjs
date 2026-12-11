// End-to-end: the Guru print export (Sam, 11 Dec 2026). Teacher mode on, a learner with no progress. The 🖨 button on a
// chapter or stage screen opens #/guru/N/print/<kind> with the printout that fits the section; the kinds switch; learner
// copies (class handout, test paper, stage review and test papers) hold no answer, key, script, drill link or button and
// carry name, class and date lines; teacher copies show the answers and the scripts open. In print media only the printout
// shows, on white, and Chromium's PDF is A4 portrait with every Stage 1 test paper on its own page. Every chapter and stage
// printout renders without a page error, phone upright and TV have no sideways scrolling, the preview is white in a dark
// theme, and nothing in IndexedDB changes. Screenshots and PDFs go to docs/guru-print/ (or GURU_PRINT_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/guru-print.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.GURU_PRINT_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'guru-print');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

const learner = (lang = 'en') => ({
  schemaVersion: 1,
  createdAt: '2026-12-11T00:00:00.000Z',
  profile: { name: 'New Learner', onboarded: true, voice: 'none' },
  settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true },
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

async function seed(page, state, teacherPrefs, theme = 'light') {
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
    [{ ...state, settings: { ...state.settings, theme } }, teacherPrefs],
  );
  await page.reload();
}
const TEACHER = { on: true, translations: false, lajuTimer: false, autoplay: false };
const noSideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name), fullPage: false });
async function open(page, hash, sel) {
  await page.evaluate((h) => (location.hash = h), hash);
  await page.waitForSelector(sel);
}
/** What a printout holds that a learner copy must not, and what it carries. */
const docFacts = (page) =>
  page.$eval('.guru-print-doc', (d) => ({
    kind: d.dataset.kind,
    teacherOnly: d.querySelectorAll('.guru-ans, .guru-key, .guru-script, details, a.guru-drill, .guru-meta').length,
    hidden: d.querySelectorAll('[hidden]').length,
    buttons: d.querySelectorAll('button, a[href]').length,
    nameLine: !!d.querySelector('.gp-name'),
    answers: d.querySelectorAll('.guru-ans').length,
    keys: d.querySelectorAll('.guru-key').length,
    scripts: d.querySelectorAll('.gp-script').length,
    testLines: d.querySelectorAll('.guru-test > li .gp-line').length,
    testItems: d.querySelectorAll('.guru-test > li').length,
    papers: [...d.querySelectorAll('.gp-paper')].map((x) => x.dataset.id),
    stageScripts: [...d.querySelectorAll('.guru-item[data-id^="scripts-"]')].map((x) => x.dataset.id),
    items: d.querySelectorAll('.guru-item').length,
    secs: [...d.querySelectorAll('.gp-sec-title')].map((x) => x.textContent),
  }));
/** Pages in a PDF Chromium made (one /Type /Page object per page). */
const pdfPages = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
/** The page size of the first page, in points. */
const pdfBox = (buf) => {
  const m = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(buf.toString('latin1'));
  return m ? [Number(m[1]), Number(m[2])] : null;
};

(async () => {
  const browser = await chromium.launch();
  const errors = [];

  // ---- 1. Phone upright: the 🖨 button, the kinds, learner and teacher copies ----
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), TEACHER);
    await page.waitForSelector('.teacher-menu .teacher-guru');
    const before = await idbAll(page);

    await open(page, '#/guru/4/drills', '.guru-page[data-section="drills"]');
    assert(await page.$('.guru-top .guru-print-btn'), 'a chapter screen has a 🖨 button in its top bar');
    assert(await noSideways(page), 'phone: the chapter screen with the 🖨 button has no sideways scrolling');
    await page.click('.guru-top .guru-print-btn');
    await page.waitForSelector('.guru-print-doc[data-kind="handout"][data-chapter="4"]');
    assert(page.url().endsWith('#/guru/4/print/handout'), 'from the drills, 🖨 opens the class handout');
    const kinds = await page.$$eval('.gp-kinds [data-kind]', (els) => els.map((e) => e.dataset.kind));
    assert(kinds.join(',') === 'plan,handout,test,key,all', `chapter 4 offers ${kinds.join(', ')}`);
    let f = await docFacts(page);
    assert(f.teacherOnly === 0 && f.hidden === 0 && f.buttons === 0, `the class handout has no answer, key, script, drill link or button (${JSON.stringify([f.teacherOnly, f.hidden, f.buttons])})`);
    assert(f.nameLine, 'the class handout has name, class and date lines');
    assert(f.items > 10 && f.secs.length >= 5, `the class handout holds ${f.items} items in ${f.secs.length} sections`);
    assert(!f.secs.includes('Lesson plan') && !f.secs.includes('Test') && !f.secs.includes('Culture'), `the class handout leaves out the plan, the test and the culture notes (${f.secs.join(', ')})`);
    assert(await noSideways(page), 'phone: the class handout preview has no sideways scrolling');
    await shot(page, 'phone-01-handout.png');

    await page.click('.gp-kinds [data-kind="test"]');
    await page.waitForSelector('.guru-print-doc[data-kind="test"]');
    f = await docFacts(page);
    assert(f.teacherOnly === 0 && f.hidden === 0 && f.buttons === 0, 'the test paper has no answers, keys or teacher-read lines');
    assert(f.testItems > 10 && f.testLines >= f.testItems - 4, `the test paper has a writing line under its questions (${f.testLines} lines, ${f.testItems} questions)`);
    await shot(page, 'phone-02-test.png');

    await page.click('.gp-kinds [data-kind="key"]');
    await page.waitForSelector('.guru-print-doc[data-kind="key"]');
    f = await docFacts(page);
    assert(f.answers > 10 && f.keys > 3 && f.hidden === 0, `the key shows the answers and the teacher keys (${f.answers} answers, ${f.keys} keys)`);
    assert(f.scripts > 0 && !f.nameLine, `the key prints the listening scripts open (${f.scripts}) and has no name line`);

    await page.click('.gp-kinds [data-kind="plan"]');
    await page.waitForSelector('.guru-print-doc[data-kind="plan"]');
    f = await docFacts(page);
    assert(f.secs.length === 1 && f.items > 3 && f.buttons === 0, `the lesson plan prints the plan alone (${f.items} items), its step links as text`);
    assert(await page.$('.guru-print-doc .guru-links'), 'the lesson plan carries the Kata-Kata links of the chapter');
    await shot(page, 'phone-03-plan.png');

    // back returns to the section 🖨 was pressed on
    await page.click('.guru-print-bar .topbar .icon-btn');
    await page.waitForSelector('.guru-page[data-section="drills"]');
    assert(page.url().endsWith('#/guru/4/drills'), 'back returns to the section the 🖨 button was pressed on');

    // the plan and test tabs open their own printouts
    await open(page, '#/guru/4/plan', '.guru-page[data-section="plan"]');
    await page.click('.guru-top .guru-print-btn');
    await page.waitForSelector('.guru-print-doc[data-kind="plan"]');
    assert(page.url().endsWith('#/guru/4/print/plan'), 'from the plan, 🖨 opens the lesson plan');
    await open(page, '#/guru/4/test', '.guru-page[data-section="test"]');
    await page.click('.guru-top .guru-print-btn');
    await page.waitForSelector('.guru-print-doc[data-kind="test"]');
    assert(page.url().endsWith('#/guru/4/print/test'), 'from the test, 🖨 opens the test paper');

    // H-style switch: the teacher text in Japanese
    await page.click('.guru-print-bar .guru-lang');
    await page.waitForSelector('.guru-print-doc[lang="ja"]');
    assert(true, 'the 日本語 button prints the teacher text in Japanese');
    await page.click('.guru-print-bar .guru-lang');
    await page.waitForSelector('.guru-print-doc[lang="en"]');

    // print media: only the printout, on white
    await open(page, '#/guru/4/print/handout', '.guru-print-doc[data-kind="handout"]');
    await page.emulateMedia({ media: 'print' });
    const printLook = await page.evaluate(() => ({
      bar: getComputedStyle(document.querySelector('.guru-print-bar')).display,
      strip: document.getElementById('teacher-strip') ? getComputedStyle(document.getElementById('teacher-strip')).display : 'none',
      bg: getComputedStyle(document.querySelector('.guru-print-doc')).backgroundColor,
      body: getComputedStyle(document.body).backgroundColor,
    }));
    assert(printLook.bar === 'none' && printLook.strip === 'none', `in print, the controls and the 先生モード strip are hidden (${printLook.bar}, ${printLook.strip})`);
    assert(printLook.bg === 'rgb(255, 255, 255)' && printLook.body === 'rgb(255, 255, 255)', 'in print, the page is white');
    await page.emulateMedia({ media: 'screen' });

    // every chapter and every printout renders; learner copies never carry an answer
    for (let n = 1; n <= 18; n++) {
      for (const k of ['plan', 'handout', 'test', 'key', 'all']) {
        if (n === 18 && k === 'handout') continue;
        await open(page, `#/guru/${n}/print/${k}`, `.guru-print-doc[data-kind="${k}"][data-chapter="${n}"]`);
        const x = await docFacts(page);
        if (k === 'handout' || k === 'test') {
          if (x.teacherOnly || x.hidden || x.buttons || !x.nameLine || x.items === 0) throw new Error(`FAILED: chapter ${n} ${k}: ${JSON.stringify(x)}`);
        } else if (x.hidden || x.buttons || x.items === 0) throw new Error(`FAILED: chapter ${n} ${k}: ${JSON.stringify(x)}`);
      }
    }
    assert(true, 'all 18 chapters render every printout; learner copies carry no answer, key, script or button');
    await open(page, '#/guru/18/print', '.guru-print-doc[data-chapter="18"]');
    assert((await page.$$eval('.gp-kinds [data-kind]', (els) => els.map((e) => e.dataset.kind))).join(',') === 'plan,test,key,all', 'review chapter 18 offers no class handout');

    // stages
    await open(page, '#/guru/stage1/test', '.guru-stage-page[data-section="test"]');
    await page.click('.guru-top .guru-print-btn');
    await page.waitForSelector('.guru-print-doc[data-kind="test"][data-stage="1"][data-version="both"]');
    assert(page.url().endsWith('#/guru/stage1/print/test'), 'from the Stage 1 test, 🖨 opens the test papers');
    f = await docFacts(page);
    assert(f.papers.length === 8 && f.teacherOnly === 0 && f.hidden === 0 && f.nameLine, `Stage 1 test papers: both versions, 8 papers, no answers (${f.papers.join(', ')})`);
    await page.click('.gp-versions [data-version="B"]');
    await page.waitForSelector('.guru-print-doc[data-kind="test"][data-version="B"]');
    assert(page.url().endsWith('#/guru/stage1/print/test-b'), 'the version B button opens #/guru/stage1/print/test-b');
    f = await docFacts(page);
    assert(f.papers.join(',') === 'b-listening,b-reading,b-writing,b-speaking', `version B prints only its own four papers (${f.papers.join(', ')})`);
    await shot(page, 'phone-04-stage1-test-b.png');
    await page.click('.gp-kinds [data-kind="key"]');
    await page.waitForSelector('.guru-print-doc[data-kind="key"][data-version="B"]');
    assert(page.url().endsWith('#/guru/stage1/print/key-b'), 'switching to the key keeps version B');
    f = await docFacts(page);
    assert(f.answers > 10 && f.papers.join(',') === 'b-listening,b-reading,b-writing,b-speaking' && f.stageScripts.includes('scripts-b') && !f.stageScripts.includes('scripts-a'), `the version B key holds its own answers and scripts only (${f.answers} answers; ${f.papers.join(', ')}; ${f.stageScripts.join(', ')})`);
    for (const st of ['stage1', 'stage2']) {
      for (const k of ['review', 'test', 'scripts', 'key', 'all', 'test-a', 'key-a']) {
        if (st === 'stage2' && k === 'review') continue;
        await open(page, `#/guru/${st}/print/${k}`, `.guru-print-doc[data-kind="${k.replace(/-.*/, '')}"][data-stage="${st.slice(5)}"][data-version="${k.endsWith('-a') ? 'A' : 'both'}"]`);
        const x = await docFacts(page);
        if (x.hidden || x.buttons || x.items === 0 || (['review', 'test', 'test-a'].includes(k) && x.teacherOnly)) throw new Error(`FAILED: ${st} ${k}: ${JSON.stringify(x)}`);
      }
    }
    assert(true, 'both stages render every printout');

    assert((await idbAll(page)) === before, 'nothing in IndexedDB changed (learner state, teacher setting, slots)');
    await page.close();
  }

  // ---- 2. A4 PDFs: the page size, and every Stage 1 test paper on its own page ----
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner(), TEACHER);
    await page.waitForSelector('.teacher-menu .teacher-guru');
    await open(page, '#/guru/4/print/handout', '.guru-print-doc[data-kind="handout"]');
    await page.emulateMedia({ media: 'print' });
    const handout = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    fs.writeFileSync(path.join(OUT, 'c04-handout.pdf'), handout);
    const box = pdfBox(handout);
    assert(box && Math.abs(box[0] - 595.3) < 2 && Math.abs(box[1] - 841.9) < 2, `the PDF is A4 portrait (${box && box.join(' × ')} pt)`);
    assert(pdfPages(handout) >= 2, `the chapter 4 handout runs to ${pdfPages(handout)} pages`);
    await page.emulateMedia({ media: 'screen' });
    await open(page, '#/guru/stage1/print/test-a', '.guru-print-doc[data-kind="test"][data-stage="1"][data-version="A"]');
    const papers = (await docFacts(page)).papers.length;
    await page.emulateMedia({ media: 'print' });
    const test = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    fs.writeFileSync(path.join(OUT, 'stage1-test-a.pdf'), test);
    assert(papers === 4 && pdfPages(test) >= papers, `Stage 1 version A: ${papers} papers on ${pdfPages(test)} pages, each paper starting a page`);
    await page.emulateMedia({ media: 'screen' });
    await page.close();
  }

  // ---- 3. TV and a dark theme: no sideways scrolling, the preview stays white ----
  for (const [w, hgt, theme] of [
    [1920, 1080, 'dark'],
    [844, 390, 'light'],
  ]) {
    const page = await browser.newPage({ viewport: { width: w, height: hgt } });
    page.on('pageerror', (e) => errors.push(e.message));
    await seed(page, learner('ja'), TEACHER, theme);
    await page.waitForSelector('.teacher-menu .teacher-guru');
    await open(page, '#/guru/9/print/test', '.guru-print-doc[data-kind="test"]');
    assert(await noSideways(page), `${w}×${hgt}: the test paper preview has no sideways scrolling`);
    const bg = await page.$eval('.guru-print-doc', (d) => getComputedStyle(d).backgroundColor);
    assert(bg === 'rgb(255, 255, 255)', `${w}×${hgt} ${theme}: the preview is white paper`);
    await shot(page, `${w}x${hgt}-${theme}-c09-test.png`);
    await page.close();
  }

  assert(errors.length === 0, `no page errors (${errors.join(' | ')})`);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
