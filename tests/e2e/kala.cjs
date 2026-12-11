// End-to-end: Sudah & Selalu (時制と頻度, #/kala/ms). Opens the drill from the home screen of a brand-new learner, plays
// each of the six parts once (explorer, 8 questions, the charts from feedback, the summary with its Hanashishou links),
// checks the record (state.kala.ms) and the mistake log, the Sedia Kelas chapter 4 button and the Malay interface, then
// takes the main screens in kancil dark, rebel light and rebel dark. Then Level 2 (chapters 9 to 11): hidden at chapter 4,
// two parts at chapter 9, all six at chapter 11, records in state.kala2, the Sedia Kelas buttons at 9 to 11.
// Phone-size screenshots go to docs/sudah-selalu/ (Level 2: l2-*).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/kala.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.KALA_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'sudah-selalu');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};

// A learner who has just finished onboarding: no words known, chapter 1 not started.
function freshState(lang, settings = {}) {
  return {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    profile: { name: 'Tanaka', onboarded: true, voice: 'none' },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, ...settings },
    srs: {}, kanaSeen: {}, frames: {}, myHooks: {}, questions: [], reports: [], stamps: [], studySeconds: {}, howToSeen: {},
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

const seededRandom = () => {
  let a = 0x2545f491;
  Math.random = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const PARTS = ['sudah', 'sedang', 'akan', 'pernah', 'kali', 'bila'];
// Indonesian forms (Nombor & Masa's list) and words this drill must never show: no ledger row (telah, sering, kekerapan)
// or Level 2 (tadi).
const BANNED = /\b(nol|maret|juni|juli|agustus|desember|persen|telah|sering|kekerapan|tadi)\b|hari minggu/i;
const APPROX = /\b(selalu|biasanya|kadang-kadang|jarang)\b/i;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  await ctx.addInitScript(seededRandom);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (n, p = page) => p.screenshot({ path: path.join(OUT, n + '.png') });
  const seenMalay = new Set();
  const collect = async (p = page) => {
    for (const t of await p.locator('[lang="ms"]').allInnerTexts()) seenMalay.add(t);
  };

  await seed(page, freshState('ja'));
  await page.waitForSelector('.today');
  // Open from day one: the tile is on the home screen of a learner who has not started chapter 1.
  await page.getByRole('button', { name: /時制と頻度/ }).click();
  await page.waitForSelector('.kala-part-item');
  assert((await page.locator('.kala-part-item').count()) === 6, 'six parts on the Sudah & Selalu screen');
  const hubText = await page.locator('.screen').innerText();
  assert(/第4課/.test(hubText) && /A1/.test(hubText), 'the hub shows chapter 4 and Level 1 (A1)');
  assert(!/⚡|🔥/.test(hubText), 'no ⚡ or 🔥 in the mode');
  await collect();
  await shot('00-hub');

  const chartsShot = new Set();
  for (const [idx, part] of PARTS.entries()) {
    await page.goto(BASE + '#/kala/ms');
    await page.locator(`.kala-part-item[data-part="${part}"]`).click();
    await page.waitForSelector(`.screen[data-part="${part}"] .kala-explore`);
    const n = String(idx + 1).padStart(2, '0');
    const reading = () => page.locator('.kala-explore .nm-reading-main b').innerText();
    if (part === 'kali') {
      // Week strip: two days ticked at the start (dua kali seminggu); tick Ahad for three, then all seven, then none.
      assert((await reading()).endsWith('dua kali seminggu.'), `kali explorer starts at two: ${await reading()}`);
      assert((await page.locator('.kala-approx').getAttribute('data-word')) === 'kadang-kadang', 'two a week: approximate label «kadang-kadang»');
      // The % ladder beside the week strip (Sam, 4 Dec 2026): five rungs, the strip's word lit, «jarang» explained in English and Japanese only.
      assert((await page.locator('.kala-explore .kala-ladder .kala-rung').count()) === 5, 'the ladder has five rungs');
      const rungs = await page.locator('.kala-explore .kala-rung').evaluateAll((els) => els.map((e) => ({ word: e.getAttribute('data-word'), text: e.innerText.replace(/\s+/g, ' ').trim() })));
      assert(rungs.map((r) => r.word).join('|') === 'selalu|biasanya|kadang-kadang|jarang|tidak pernah', `ladder order: ${rungs.map((r) => r.word).join(' ')}`);
      for (const [w, pct, ja] of [['selalu', '~90–100%', 'いつも'], ['biasanya', '~70–80%', 'たいてい・ふだん'], ['kadang-kadang', '~30–50%', 'ときどき'], ['jarang', '~10% or less', 'めったに〜ない'], ['tidak pernah', '0%', '全然〜ない']]) {
        const r = rungs.find((x) => x.word === w);
        assert(r.text.includes(pct) && r.text.includes(ja), `ladder rung «${w}»: ${r.text}`);
      }
      const jarangText = rungs.find((r) => r.word === 'jarang').text;
      assert(jarangText.includes('about once a month or less') && jarangText.includes('月に1回以下'), `«jarang» is explained in English and Japanese: ${jarangText}`);
      assert(!/\b(sebulan|sekali sebulan|sebulan sekali)\b/i.test(jarangText), 'no new Malay sentence on the «jarang» rung');
      assert(rungs.filter((r) => /月に1回以下|once a month/.test(r.text)).length === 1, 'only «jarang» carries an explanation');
      const geo = await page.evaluate(() => {
        const a = document.querySelector('.kala-explore .nm-week').getBoundingClientRect();
        const b = document.querySelector('.kala-explore .kala-ladder').getBoundingClientRect();
        return { weekRight: a.right, ladderLeft: b.left, weekTop: a.top, ladderTop: b.top, overflow: document.scrollingElement.scrollWidth > innerWidth + 1 };
      });
      assert(geo.weekRight <= geo.ladderLeft + 1 && Math.abs(geo.weekTop - geo.ladderTop) < 80 && !geo.overflow, `the ladder sits beside the week strip, no sideways scroll (${JSON.stringify(geo)})`);
      // Every count 0 to 7 lights its rung: 7 and 6 selalu, 5 and 4 biasanya, 3 to 1 kadang-kadang, 0 «tidak pernah»; never «jarang»; no X/7 = Y% figure.
      const days = page.locator('.kala-explore .nm-week-day');
      for (let d = 0; d < 7; d++) if (!(await days.nth(d).evaluate((el) => el.classList.contains('ticked')))) await days.nth(d).click();
      const want = { 7: 'selalu', 6: 'selalu', 5: 'biasanya', 4: 'biasanya', 3: 'kadang-kadang', 2: 'kadang-kadang', 1: 'kadang-kadang', 0: 'tidak pernah' };
      for (let n = 7; n >= 0; n--) {
        if (n < 7) await page.locator('.kala-explore .nm-week-day').nth(7 - n - 1).click();
        const lit = await page.locator('.kala-explore .kala-rung.on').evaluateAll((els) => els.map((e) => e.getAttribute('data-word')));
        assert(lit.length === 1 && lit[0] === want[n] && lit[0] !== 'jarang', `${n} days a week lights «${want[n]}» only (${lit.join(',')})`);
        const txt = await page.locator('.kala-explore').innerText();
        assert(!/\d\s*\/\s*7|=\s*\d+\s*%/.test(txt), `${n} days: no "X/7 = Y%" figure on screen`);
        const approxWord = await page.locator('.kala-approx').count() ? await page.locator('.kala-approx').getAttribute('data-word') : null;
        assert(approxWord === (want[n] === 'tidak pernah' ? null : want[n]), `${n} days: approximate sentence word ${approxWord}`);
      }
      // Back to two days (Isnin, Khamis), where this test continues.
      for (const d of [1, 4]) await page.locator('.kala-explore .nm-week-day').nth(d).click();
      assert((await reading()).endsWith('dua kali seminggu.'), `back to two a week: ${await reading()}`);
      await page.locator('.kala-explore .nm-week-day').nth(0).click();
      assert((await reading()).endsWith('tiga kali seminggu.'), `tick a day: ${await reading()}`);
      for (const d of [2, 3, 5, 6]) await page.locator('.kala-explore .nm-week-day').nth(d).click();
      assert((await reading()).endsWith('setiap hari.'), `seven days: ${await reading()}`);
      assert((await page.locator('.kala-approx').getAttribute('data-word')) === 'selalu', 'seven a week: approximate label «selalu»');
      // Back to three days for the screenshot (Ahad, Isnin, Khamis ticked).
      for (const d of [2, 3, 5, 6]) await page.locator('.kala-explore .nm-week-day').nth(d).click();
      assert((await reading()).endsWith('tiga kali seminggu.'), `untick: ${await reading()}`);
      // The exact count is the reading; the frequency word is only the ≈ label.
      assert(!APPROX.test(await reading()), 'the main reading never uses a frequency word');
    } else {
      const before = await reading();
      // Drag the slider one step, then pick a form chip, a subject and an activity.
      const slider = page.locator('.kala-slider');
      const atEnd = (await slider.getAttribute('value')) === (await slider.getAttribute('max'));
      await slider.focus();
      await page.keyboard.press(atEnd ? 'ArrowLeft' : 'ArrowRight');
      const afterSlide = await reading();
      assert(afterSlide !== before, `${part}: the slider changes the sentence (${before} → ${afterSlide})`);
      await page.locator('.kala-form').nth(0).click();
      await page.locator('.kala-pick').nth(0).locator('.kala-chip-btn:not([disabled])').last().click();
      await page.locator('.kala-act').nth(1).click();
      assert((await page.locator('.kala-stage svg').count()) === 1, `${part}: the timeline is drawn`);
    }
    assert((await reading()).length > 0, `${part} explorer reading: ${await reading()}`);
    await collect();
    await shot(`${n}-${part}`);

    // Play one round of 8.
    await page.locator('.kala-play').click();
    let right = 0;
    const dirs = [];
    for (let q = 0; q < 8; q++) {
      await page.waitForSelector('.kala-round');
      const dir = await page.locator('.kala-round').getAttribute('data-dir');
      dirs.push(dir);
      if (q === 0) {
        await page.waitForTimeout(400);
        await shot(`${n}-${part}-q`);
      }
      if (part === 'kali') for (const t of await page.locator('.kala-opt').allInnerTexts()) assert(!APPROX.test(t), `kali option is an exact count: ${t.replace(/\s+/g, ' ')}`);
      if (dir === 'build') {
        const answer = await page.locator('.nm-builder').getAttribute('data-answer');
        for (const w of answer.split(' ')) await page.locator('.nm-bank .tile', { hasText: new RegExp(`^${w}$`) }).first().click();
        if (!fs.existsSync(path.join(OUT, `${n}-${part}-build.png`))) await shot(`${n}-${part}-build`);
        await page.locator('.nm-check').click();
      } else {
        if (dir === 'reply' && !fs.existsSync(path.join(OUT, `${n}-${part}-reply.png`))) await shot(`${n}-${part}-reply`);
        // Answer wrong on the second question (the calm "here is the answer" path), right otherwise.
        await page.locator(`.kala-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await page.waitForSelector('.nm-feedback .feedback');
      if ((await page.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      await collect();
      if (q === 1) {
        await page.waitForTimeout(300);
        await shot(`${n}-${part}-feedback`);
      }
      // The chart from the question's feedback, once per chart.
      const chartBtn = page.locator('.nm-fb-chart');
      const chartName = (await chartBtn.innerText()).trim();
      if (!chartsShot.has(chartName)) {
        chartsShot.add(chartName);
        await chartBtn.click();
        await page.waitForSelector('.sheet .nm-chart');
        await page.waitForTimeout(200);
        const id = await page.locator('.sheet .nm-chart').getAttribute('data-chart');
        if (id === 'freq') {
          assert((await page.locator('.sheet .kala-ladder .kala-rung').count()) === 5, 'the frequency chart has the five-rung ladder');
          const g = await page.evaluate(() => {
            const a = document.querySelector('.sheet .kala-freq .nm-week').getBoundingClientRect();
            const b = document.querySelector('.sheet .kala-freq .kala-ladder').getBoundingClientRect();
            return a.right <= b.left + 1;
          });
          assert(g, 'the chart shows the ladder beside the week strip');
          const chartText = await page.locator('.sheet .nm-chart').innerText();
          assert(chartText.includes('月に1回以下') && !/\d\s*\/\s*7\s*[·=]|≈\s*\d/.test(chartText), 'the chart explains «jarang» and shows no X/7 = Y% figure');
          assert((await page.locator('.sheet .kala-rung.on').count()) === 1, 'the chart lights one rung');
        }
        await collect();
        await shot(`chart-${id}`);
        await page.locator('.sheet').evaluate((el) => (el.scrollTop = el.scrollHeight));
        await shot(`chart-${id}-2`);
        await page.locator('.sheet').getByRole('button', { name: '閉じる' }).click();
      }
      await page.locator('.nm-next').click();
    }
    await page.waitForSelector('.nm-score');
    const score = await page.locator('.nm-score').innerText();
    assert(score.includes(`${right}問正解`) && right === 7, `${part}: round of 8 played (${dirs.join(' ')}), ${score}`);
    if (['sudah', 'akan', 'kali', 'bila'].includes(part)) assert(dirs.includes('reply'), `${part}: the round has a reply question`);
    assert(dirs.includes('build'), `${part}: the round has a build question`);

    // Summary: Hanashishou episode links (Malay chapter, target=ms, concept and back parameters), none for frequency.
    const links = page.locator('.kala-hs-link');
    if (part === 'kali') {
      assert((await links.count()) === 0, 'kali summary: no Hanashishou episode teaches frequency');
    } else {
      const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      assert(hrefs.length > 0 && hrefs.every((x) => /^https:\/\/hanashishou\.vonhatsune\.workers\.dev\/#\/play\/[a-z-]+\/[a-z_]+\?target=ms&from=katakata&concept=[a-z-]+&back=%23%2Fkala%2Fms%2F[a-z]+$/.test(x)), `${part} summary links: ${hrefs.join(' ')}`);
      assert(!hrefs.some((x) => /focus|lesson/.test(x)), `${part}: no Focus links`);
      const concept = part === 'bila' ? 'time-dates' : 'tense-aspect';
      assert(hrefs.every((x) => new URL(x).hash.includes(`&concept=${concept}&back=%23%2Fkala%2Fms%2F${part}`)), `${part}: concept ${concept} and back to this part`);
      if (part !== 'pernah') assert(hrefs.some((x) => x.includes('#/play/office/standup_update?target=ms')), `${part}: links the stand-up update`);
      const note = await page.locator('.kala-hs').innerText();
      assert(/話匠/.test(note) && /確認/.test(note) && /Kata-Kata/.test(note), `${part}: the note says Hanashishou asks before switching and a button comes back`);
    }
    if (part === 'sudah' || part === 'kali') await shot(`${n}-${part}-summary`);
  }

  // The record and the mistake log.
  // The save is written shortly after the summary shows: wait for the last part's record.
  let st = await readState(page);
  for (let k = 0; k < 20 && !st.kala?.ms?.bila; k++) {
    await page.waitForTimeout(150);
    st = await readState(page);
  }
  for (const p of PARTS) assert(st.kala?.ms?.[p]?.plays === 1 && st.kala.ms[p].best === 7 && st.kala.ms[p].total === 8, `state.kala.ms.${p} recorded`);
  const kalaMistakes = (st.mistakes?.log ?? []).filter((e) => e.game === 'kala');
  assert(kalaMistakes.length === 6 && kalaMistakes.every((e) => /^kala:ms:[a-z]+:/.test(e.id)), `six mistakes logged with game 'kala' (${kalaMistakes.map((e) => e.id).join(' | ')})`);

  // Sedia Kelas chapter 4 has the drill button; chapter 3 does not.
  await page.goto(BASE + '#/sedia/3');
  await page.waitForSelector('.cp-status');
  assert((await page.locator('.kala-drill-btn').count()) === 0, 'no drill button on chapter 3');
  await page.goto(BASE + '#/sedia/4');
  await page.waitForSelector('.kala-drill-btn');
  await page.locator('.kala-drill-btn').scrollIntoViewIfNeeded();
  await shot('09-sedia-c04-button');
  await page.locator('.kala-drill-btn').click();
  await page.waitForSelector('.kala-part-item');
  assert(page.url().endsWith('#/kala/ms'), 'the chapter 4 button opens #/kala/ms');

  // The Malay interface; any other language in the route falls back to Malay.
  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  await ctx2.addInitScript(seededRandom);
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errors.push(e.message));
  await seed(p2, freshState('ms'));
  await p2.goto(BASE + '#/kala/xx');
  await p2.waitForSelector('.kala-part-item');
  assert(p2.url().endsWith('#/kala/ms'), '#/kala/xx falls back to #/kala/ms (#/kala/en is the English side, tests/e2e/kala-en.cjs)');
  await p2.goto(BASE + '#/kala/ms/sudah');
  await p2.waitForSelector('.kala-explore');
  await collect(p2);
  await shot('10-sudah-ms-ui', p2);
  await ctx2.close();

  // Four themes (kancil light is the run above): hub, a timeline explorer, the week strip, a question with pictures, the summary.
  for (const [palette, theme] of [['kancil', 'dark'], ['rebel', 'light'], ['rebel', 'dark']]) {
    const c = await browser.newContext({ ...devices['Pixel 7'], colorScheme: theme });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, freshState('ja', { palette, theme }));
    const tag = `${palette}-${theme}`;
    await p.goto(BASE + '#/kala/ms');
    await p.waitForSelector('.kala-part-item');
    await shot(`theme-${tag}-hub`, p);
    await p.goto(BASE + '#/kala/ms/sudah');
    await p.waitForSelector('.kala-explore svg');
    await shot(`theme-${tag}-sudah`, p);
    await p.goto(BASE + '#/kala/ms/kali');
    await p.waitForSelector('.kala-explore .nm-week');
    await p.locator('.kala-explore .nm-week-day').nth(0).click();
    await shot(`theme-${tag}-kali`, p);
    await p.locator('.kala-play').click();
    let pics = false;
    for (let q = 0; q < 8; q++) {
      await p.waitForSelector('.kala-round');
      if (!pics && (await p.locator('.kala-options-pics').count()) > 0) {
        pics = true;
        await shot(`theme-${tag}-kali-pick`, p);
      }
      const dir = await p.locator('.kala-round').getAttribute('data-dir');
      if (dir === 'build') {
        const answer = await p.locator('.nm-builder').getAttribute('data-answer');
        for (const w of answer.split(' ')) await p.locator('.nm-bank .tile', { hasText: new RegExp(`^${w}$`) }).first().click();
        await p.locator('.nm-check').click();
      } else await p.locator('.kala-opt[data-right="true"]').first().click();
      await p.waitForSelector('.nm-feedback .feedback');
      await p.locator('.nm-next').click();
    }
    await p.waitForSelector('.nm-score');
    await shot(`theme-${tag}-summary`, p);
    assert(pics, `${tag}: a round with picture options was shown`);
    await c.close();
  }

  // ---------------------------------------------------------------- Level 2 (chapters 9 to 11, A2)
  // A chapter 4 learner never sees it; a chapter 9 learner gets «Sudah / Belum» («di-» verbs) and «Bila?» («pagi tadi»), the
  // other parts locked until chapter 10; a chapter 11 learner all six (half of each round chapter 11 items). Records go to
  // state.kala2 and mistakes to «kala:ms2:…»; the Sedia Kelas buttons at 9, 10 and 11; the summary's Hanashishou links come back
  // to the Level 2 screen. New screens only are photographed (l2-*).
  const learnerAt = (ch, lang, settings = {}) => ({ ...freshState(lang, settings), srs: { [`ms-c${String(ch).padStart(2, '0')}-001`]: { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } } });
  // Indonesian forms and words Level 2 never shows: taught later (semasa, sejak: chapter 14), the former extension and no-row words (kerap, bil, emel) are core now (S2b).
  const BANNED2 = /\b(nol|persen|telah|sering|kekerapan|semasa|sejak|sedang bersekolah|sedang dibuka)\b|hari minggu/i;
  const seen2 = new Set();
  const collect2 = async (p) => {
    for (const t of await p.locator('.kala [lang="ms"], .sheet [lang="ms"]').allInnerTexts()) seen2.add(t);
  };
  const playL2 = async (p, part, tag, shots = false) => {
    await p.locator('.kala-play').click();
    const chs = [];
    let right = 0;
    for (let q = 0; q < 8; q++) {
      await p.waitForSelector('.kala-round2');
      chs.push(Number(await p.locator('.kala-round').getAttribute('data-ch')));
      const dir = await p.locator('.kala-round').getAttribute('data-dir');
      if (shots && q === 0) await shot(`${tag}-q`, p);
      if (dir === 'build') {
        const answer = await p.locator('.nm-builder').getAttribute('data-answer');
        for (const w of answer.split(' ')) await p.locator('.nm-bank .tile', { hasText: new RegExp(`^${w}$`) }).first().click();
        await p.locator('.nm-check').click();
      } else {
        assert((await p.locator('.kala-opt[data-right="true"]').count()) === 1, `${tag} q${q + 1} (${dir}): exactly one right option`);
        await p.locator(`.kala-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await p.waitForSelector('.nm-feedback .feedback');
      if ((await p.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      await collect2(p);
      await p.locator('.nm-next').click();
    }
    await p.waitForSelector('.nm-score');
    assert(right === 7, `${tag}: a round of 8 played (${right} right)`);
    return chs;
  };

  // Chapter 4 (the first learner): no Level 2 anywhere; its route falls back to Level 1.
  await page.goto(BASE + '#/kala/ms');
  await page.waitForSelector('.kala-part-item');
  assert((await page.locator('.kala-l2').count()) === 0, 'chapter 4: the hub has no Level 2 section');
  await page.goto(BASE + '#/kala/ms/sudah/2');
  await page.waitForSelector('.screen[data-part="sudah"] .kala-explore');
  assert(page.url().endsWith('#/kala/ms/sudah') && (await page.locator('.kala-level-pick').count()) === 0, 'chapter 4: #/kala/ms/sudah/2 falls back to Level 1, with no level choice');

  // Chapter 9 (English interface).
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, learnerAt(9, 'en'));
    await p.goto(BASE + '#/kala/ms');
    await p.waitForSelector('.kala-l2');
    const locked = await p.locator('.kala-l2-item[disabled]').evaluateAll((els) => els.map((e) => e.getAttribute('data-part')));
    assert((await p.locator('.kala-l2-item').count()) === 6 && locked.join(' ') === 'sedang akan pernah kali', `chapter 9: Level 2 has six parts, four locked until chapter 10 (${locked.join(' ')})`);
    assert(/chapter 10/i.test(await p.locator('.kala-l2-item[data-part="kali"]').innerText()), 'chapter 9: a locked part says it opens at chapter 10');
    await p.locator('.kala-l2').scrollIntoViewIfNeeded();
    await shot('l2-00-hub-ch9', p);
    await p.goto(BASE + '#/kala/ms/kali/2');
    await p.waitForSelector('.screen[data-part="kali"] .kala-explore');
    assert(p.url().endsWith('#/kala/ms/kali'), 'chapter 9: «Berapa kali?» Level 2 falls back to Level 1');
    assert((await p.locator('.kala-level-btn[data-level="2"]').getAttribute('disabled')) !== null && /chapter 10/i.test(await p.locator('.kala-level-btn[data-level="2"]').innerText()), 'chapter 9: its Level 2 button is off and says chapter 10');
    // Level 1 → Level 2 from the part screen.
    await p.goto(BASE + '#/kala/ms/sudah');
    await p.waitForSelector('.kala-level-pick');
    await p.locator('.kala-level-btn[data-level="2"]').click();
    await p.waitForSelector('.kala-level2 .kala-explore');
    assert(p.url().endsWith('#/kala/ms/sudah/2'), 'chapter 9: the level choice opens #/kala/ms/sudah/2');
    const who = await p.locator('.kala-explore .kala-pick').first().locator('[lang="ms"]').allInnerTexts();
    assert(who.join(' ') === 'Kek Surat Pinggan Nasi Kedai Emel itu Borang itu Fail itu Teh tarik Pintu Pasar', `sudah/2 at chapter 9: things, not people (${who.join(' ')})`);
    assert((await p.locator('.kala-explore .nm-reading-main b').innerText()) === 'Kek sudah dibeli.' && (await p.locator('.kala-bab-slot').innerText()) === 'Bab 9', 'sudah/2: «Kek sudah dibeli.», marked «Bab 9»');
    await p.locator('.kala-explore .kala-act', { hasText: 'dibuka' }).click();
    assert((await p.locator('.kala-explore .kala-meaning').innerText()).includes('The shop is already open.'), 'sudah/2: «Kedai sudah dibuka.» means the shop is open');
    await collect2(p);
    await shot('l2-01-sudah-ch9', p);
    let chs = await playL2(p, 'sudah', 'l2-02-sudah-ch9', true);
    // 9, or 7 for «Kami sudah pergi ke pantai.» (S2b, 10 Dec 2026: a «ke» line sits in Level 2 under its own chapter).
    assert(chs.every((x) => x === 9 || x === 7), `sudah/2 at chapter 9: every question is a chapter 9 item, or chapter 7 (${chs.join(' ')})`);
    await p.goto(BASE + '#/kala/ms/bila/2');
    await p.waitForSelector('.kala-level2 .kala-explore');
    assert((await p.locator('.kala-explore .nm-reading-main b').innerText()) === 'Pagi tadi saya masak.' && (await p.locator('.kala-explore svg[data-when="pagi tadi"]').count()) === 1, 'bila/2: «Pagi tadi saya masak.» on the timeline');
    const forms = await p.locator('.kala-explore .kala-form').allInnerTexts();
    assert(forms.join('|') === 'semalam|pagi tadi|sekarang|esok', `bila/2: «hari ini» gives way to «pagi tadi» (${forms.join(' ')})`);
    await collect2(p);
    await shot('l2-03-bila-ch9', p);
    chs = await playL2(p, 'bila', 'l2-04-bila-ch9');
    assert(chs.every((x) => x === 9 || x === 7), `bila/2 at chapter 9: every question is a chapter 9 item, or chapter 7 (${chs.join(' ')})`);
    const links = await p.locator('.kala-hs-link').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    assert(links.length >= 3 && links.every((h) => h.includes('back=%23%2Fkala%2Fms%2Fbila%2F2')) && links.some((h) => h.includes('lost_wallet')), `bila/2 summary: Hanashishou links come back to Level 2 (${links.length})`);
    await shot('l2-05-bila-summary', p);
    let s = await readState(p);
    for (let k = 0; k < 20 && !s.kala2?.ms?.bila; k++) { await p.waitForTimeout(150); s = await readState(p); }
    for (const part of ['sudah', 'bila']) assert(s.kala2?.ms?.[part]?.plays === 1 && s.kala2.ms[part].best === 7, `state.kala2.ms.${part} recorded`);
    assert(!s.kala?.ms?.sudah && !s.kala?.ms?.bila, 'a Level 2 round does not touch the Level 1 record');
    const m2 = (s.mistakes?.log ?? []).filter((e) => e.game === 'kala');
    assert(m2.length === 2 && m2.every((e) => /^kala:ms2:(sudah|bila):/.test(e.id)), `Level 2 mistakes have their own IDs (${m2.map((e) => e.id).join(' | ')})`);
    // Sedia Kelas chapter 9 opens Level 2.
    await p.goto(BASE + '#/sedia/9');
    await p.waitForSelector('.kala-drill-btn2');
    await p.locator('.kala-drill-btn2').click();
    await p.waitForSelector('.kala-level2');
    assert(p.url().endsWith('#/kala/ms/sudah/2'), 'the chapter 9 button opens #/kala/ms/sudah/2');
    await c.close();
  }

  // Chapter 11 (Japanese interface): every part open; half of each round is chapter 11.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, learnerAt(11, 'ja'));
    await p.goto(BASE + '#/kala/ms');
    await p.waitForSelector('.kala-l2');
    assert((await p.locator('.kala-l2-item').count()) === 6 && (await p.locator('.kala-l2-item[disabled]').count()) === 0, 'chapter 11: all six Level 2 parts are open');
    for (const part of PARTS) {
      await p.goto(BASE + `#/kala/ms/${part}/2`);
      await p.waitForSelector('.kala-level2 .kala-explore');
      const acts = await p.locator('.kala-explore .kala-act [lang="ms"]').allInnerTexts();
      assert(acts.length > 0 && acts.every((a) => /^(ber|be|me|di)/.test(a) || /^(minum teh tarik|pergi ke pantai|ke Malaysia)$/.test(a) || part === 'bila'), `${part}/2: the explorer offers the Level 2 verbs (${acts.slice(0, 4).join(', ')} …)`);
      if (part === 'kali') {
        await p.locator('.kala-mode-btn').nth(1).click();
        const daily = await p.locator('.kala-explore .kala-act [lang="ms"]').allInnerTexts();
        assert(daily.join(' ') === 'bersarapan bertolak bersenam berenang membaca buku membaca surat khabar memasak', `kali/2 «Setiap pagi …»: only activities with curated times (${daily.join(', ')})`);
        await p.locator('.kala-explore .kala-act', { hasText: 'bersarapan' }).click();
        assert((await p.locator('.kala-explore .kala-daily').count()) === 1 && /^Setiap pagi saya bersarapan pukul (enam|tujuh|lapan)\.$/.test(await p.locator('.kala-explore .nm-reading-main b').innerText()), 'kali/2: «Setiap pagi saya bersarapan pukul …» on a clock');
        await p.locator('.kala-explore .kala-time').nth(1).click();
        assert((await p.locator('.kala-explore .nm-reading-main b').innerText()) === 'Setiap pagi saya bersarapan pukul tujuh.', 'kali/2: the second time is seven');
        await shot('l2-06-kali-daily-ch11', p);
      }
      if (part === 'sedang') {
        await p.locator('.kala-explore .kala-act', { hasText: 'menulis surat' }).click();
        assert((await p.locator('.kala-explore .nm-reading-main b').innerText()) === 'Saya sedang menulis surat.' && (await p.locator('.kala-bab-slot').innerText()) === 'Bab 11', 'sedang/2: «Saya sedang menulis surat.», marked «Bab 11»');
        await shot('l2-07-sedang-ch11', p);
      }
      await collect2(p);
      const chs = await playL2(p, part, `l2-${part}-ch11`, part === 'kali');
      const n11 = chs.filter((x) => x === 11).length;
      assert(chs.every((x) => x >= 7 && x <= 11) && n11 >= 4, `${part}/2 at chapter 11: ${n11} of 8 are chapter 11 items (${chs.join(' ')})`);
    }
    let s = await readState(p);
    for (let k = 0; k < 20 && !s.kala2?.ms?.bila; k++) { await p.waitForTimeout(150); s = await readState(p); }
    assert(PARTS.every((x) => s.kala2?.ms?.[x]?.plays === 1), 'chapter 11: a Level 2 record for each part');
    for (const [ch, route] of [[10, 'kali'], [11, 'sedang']]) {
      await p.goto(BASE + `#/sedia/${ch}`);
      await p.waitForSelector('.kala-drill-btn2');
      await p.locator('.kala-drill-btn2').click();
      await p.waitForSelector('.kala-level2');
      assert(p.url().endsWith(`#/kala/ms/${route}/2`), `the chapter ${ch} button opens #/kala/ms/${route}/2`);
    }
    await c.close();
  }
  const bad2 = [...seen2].filter((t) => BANNED2.test(t));
  assert(bad2.length === 0, `Level 2: no Indonesian, later or blocked forms in ${seen2.size} Malay strings on screen${bad2.length ? ': ' + bad2.join(' | ') : ''}`);

  const bad = [...seenMalay].filter((t) => BANNED.test(t));
  assert(bad.length === 0, `no Indonesian or blocked forms in ${seenMalay.size} Malay strings on screen${bad.length ? ': ' + bad.join(' | ') : ''}`);
  const unlabelledDah = [...seenMalay].filter((t) => /\bdah\b/i.test(t));
  console.log(`«dah» on screen (always as a labelled spoken variant): ${unlabelledDah.length}`);
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
