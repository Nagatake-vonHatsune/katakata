// End-to-end: the Malay chapters from 19 on (Sam, 24 Dec 2026: «Ok go ahead» to a trial chapter; 29 Dec: the rest), past the elementary level,
// each with its drill and teacher page in the format of the other courses (content/ms/latihan, content/ms/guru). They show in teacher mode only
// until a native reader has checked them (Sam, 24 and 29 Dec 2026). A learner reaches none of them and keeps what they had done in one.
// Teacher mode: the chapter page has its words, its drill button and both readings, the dialogue plays, every drill step plays to its
// summary, the class lesson takes the page and the drill steps, the page hides its answers until the key, and the prints carry every label.
// The English chapters are covered with the other English chapters in english.cjs. Screenshots at 390×844 (or C19_SHOT_DIR) in ja and en.
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/chapter19.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.C19_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'chapter19');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const read = (p) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', p), 'utf8'));
const LAST = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'ms', 'kelas')).filter((f) => /^c\d\d\.json$/.test(f)).length;
const first = read('ms/kelas/c19.json');
const TEACHER = { on: true, translations: false, lajuTimer: false, autoplay: false };
const STUDENT = { ...TEACHER, on: false };

const write = (page, state, teacher) =>
  page.evaluate(
    ([s, tp]) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(s, 'state');
          tx.objectStore('kv').put(tp, 'teacher');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    [state, teacher],
  );

async function seed(page, lang, teacher) {
  await page.goto(BASE);
  const known = () => ({ ease: 2.5, interval: 10, reps: 3, due: Date.now() + 5 * 86400000, lapses: 0 });
  await write(
    page,
    {
      schemaVersion: 1,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      profile: { name: 'Test Learner', onboarded: true, voice: 'none' },
      settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, nudge: false },
      srs: { 'ms-c01-001': known(), [first.cards[0].id]: known() },
      howToSeen: { kad: true, cari: true, susun: true, reply: true },
    },
    teacher,
  );
  await page.goto(BASE + '#/');
  await page.reload();
  await page.waitForSelector('.home');
}
async function fits(page, what) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(over <= 0, `${what}: nothing runs off the side`);
}

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let N = 19;
  const shot = (name, o = {}) => page.screenshot({ path: path.join(OUT, `c${N}-${name}.png`), ...o });
  try {
    // A learner who had already opened chapter 19: no list has it, every address says it is not open, and the record stays as it was.
    const saved = () =>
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
    for (const lang of ['ja', 'en', 'ms']) {
      await seed(page, lang, STUDENT);
      const before = (await saved()).srs[first.cards[0].id];
      assert(before && before.reps === 3, `the learner knows a word of chapter 19 (${lang})`);
      await page.goto(BASE + '#/sedia');
      await page.waitForSelector('.sedia-row');
      assert((await page.locator('.sedia-row').count()) === 18, `a learner's list ends at chapter 18 (${lang})`);
      for (const at of [`sedia/19`, `sedia/${LAST}`, 'bacaan/19', 'bacaan/19/2', 'latihan/c19', 'latihan/c19/a', 'guru/19', 'pelajaran/19']) {
        await page.goto(BASE + '#/' + at);
        await page.waitForSelector('.chapter-closed .course-turn-on');
        assert(!(await page.locator('.chapter-closed').innerText()).includes('course.'), `#/${at} says the chapter is not open yet (${lang})`);
      }
      await fits(page, `the closed chapter (${lang})`);
      await shot(`closed-${lang}`);
      await page.goto(BASE + '#/konsep/ms-affixes');
      await page.waitForSelector('.konsep-block');
      const late = await page.locator('.konsep-block a').evaluateAll((as) => as.map((a) => a.getAttribute('href') || '').filter((x) => /^#\/(sedia|latihan)\/c?(19|[23]\d)/.test(x)));
      assert(late.length === 0, `the concept ladder has no link to such a chapter (${lang})`);
      assert(JSON.stringify((await saved()).srs[first.cards[0].id]) === JSON.stringify(before), `nothing the learner had done there is lost (${lang})`);
    }
    // One tap turns teacher mode on and opens the chapter asked for; English 19 needs no teacher mode.
    await page.goto(BASE + '#/sedia/19');
    await page.click('.chapter-closed .course-turn-on');
    await page.waitForSelector('.latihan-btn');
    assert((await page.locator('.screen').innerText()).includes(first.title.ms), 'the button turns teacher mode on and opens the chapter');
    await seed(page, 'en', STUDENT);
    await page.goto(BASE + '#/en/sedia/19');
    await page.waitForSelector('.latihan-btn');
    assert((await page.locator('.chapter-closed').count()) === 0, 'English chapter 19 is open to a learner');

    for (N = 19; N <= LAST; N++) {
      const pack = read(`ms/kelas/c${N}.json`);
      const drill = read(`ms/latihan/c${N}.json`);
      for (const lang of ['ja', 'en']) {
        await seed(page, lang, TEACHER);
        await page.goto(BASE + `#/sedia/${N}`);
        await page.waitForSelector('.latihan-btn');
        const text = await page.locator('.screen').innerText();
        assert(text.includes(pack.title.ms) && text.includes(lang === 'ja' ? pack.title.ja : pack.title.en), `the chapter opens under its title (${lang})`);
        await fits(page, `the chapter page (${lang})`);
        await shot(`chapter-${lang}`, { fullPage: true });
        for (const part of [1, 2]) {
          await page.goto(BASE + `#/bacaan/${N}${part === 2 ? '/2' : ''}`);
          await page.waitForSelector(`.screen.bacaan[data-chapter="${N}"][data-part="${part}"] .bacaan-q`);
          assert(!/[{}]|undefined/.test(await page.locator('.screen.bacaan').innerText()), `reading ${part} opens with every slot filled (${lang})`);
          await fits(page, `reading ${part} (${lang})`);
          await shot(`reading-${part}-${lang}`, { fullPage: true });
        }
      }
      // The dialogue, on right replies to the end.
      await page.goto(BASE + `#/sedia/${N}`);
      await page.click('.dialogue-box .btn');
      for (let i = 1; i < pack.scenario.lines.length; i++) {
        await page.locator('.opt-reply[data-right="1"]:not([disabled])').click();
        await fits(page, `the dialogue, reply ${i}`);
        if (i === 3) await shot('dialogue-en');
        await page.locator('.btn-next').click();
      }
      await page.waitForSelector('.summary .dialogue-result.passed');
      assert(true, 'the dialogue plays to the end');
      await page.click('.summary .btn-primary');
      await page.waitForSelector('.home');

      // The drill steps, their cards and a round of each.
      await seed(page, 'ja', TEACHER);
      for (const st of drill.steps) {
        await page.goto(BASE + `#/latihan/c${N}/${st.id}`);
        await page.waitForSelector(`.silap[data-step="${st.id}"][data-pack="ms-c${N}"] .silap-card`);
        assert((await page.locator('.abc-notes li').first().innerText()) === st.notes[0].ja, `drill ${st.id}: the card's notes are in Japanese`);
        await fits(page, `drill ${st.id}, the card`);
        await shot(`drill-${st.id}-card`, { fullPage: true });
        await page.click('.silap-play');
        await page.waitForSelector('.silap[data-step] .silap-opt, .silap .susun-tiles, .silap .tile, .silap-line');
        await fits(page, `drill ${st.id}, a question`);
        await shot(`drill-${st.id}-question`);
      }
      // The class lesson and its booklets.
      await page.goto(BASE + `#/pelajaran/${N}`);
      await page.waitForSelector('.lesson-run');
      assert((await page.locator('.lesson-stage-btn').count()) === 9, 'the class lesson has nine parts');
      await shot('lesson');
      for (const kind of ['student', 'teacher']) {
        await page.goto(BASE + `#/pelajaran/${N}/print/${kind}`);
        await page.waitForSelector(`.lesson-print-doc[data-chapter="${N}"][data-kind="${kind}"] .bk-guru .guru-qa`);
        const words = await page.locator('.lesson-print-doc').innerText();
        assert(!/undefined|\[object|(booklet|latihan|silap|lesson)\.[a-z_]+\.?[a-z]*/.test(words), `booklet, ${kind}: every label is there`);
        await shot(`booklet-${kind}`, { fullPage: true });
      }
      // The teacher page, from the Guru list and back.
      await page.goto(BASE + '#/guru');
      await page.waitForSelector(`.guru-chapter[data-chapter="${N}"]:not([disabled])`);
      await page.click(`.guru-chapter[data-chapter="${N}"]`);
      await page.waitForSelector(`.cguru[data-chapter="${N}"] #cg-test`);
      await fits(page, 'the teacher page');
      assert((await page.locator('.cg-gap').count()) >= 13, 'the teacher page hides its answers at first');
      await page.click('.cguru-answers');
      await page.waitForSelector('.cg-filled');
      assert((await page.locator('.cg-gap').count()) === 0, 'the key shows them');
      await shot('teacher-page', { fullPage: true });
      for (const kind of ['student', 'teacher']) {
        await page.goto(BASE + `#/guru/${N}/print/${kind}`);
        await page.waitForSelector(`.cguru-print-doc[data-chapter="${N}"][data-kind="${kind}"]`);
        assert(!/undefined|\[object|c?guru\.[a-z_]+/.test(await page.locator('.cguru-print-doc').innerText()), `the ${kind} print: every label is there`);
      }
      console.log(`ok: Malay chapter ${N}`);
    }
    assert(errors.length === 0, `no script errors (${errors.join('; ')})`);
  } catch (e) {
    await shot('failed').catch(() => {});
    throw e;
  } finally {
    await browser.close();
  }
  console.log(`Malay chapters 19 to ${LAST}: all checks passed`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
