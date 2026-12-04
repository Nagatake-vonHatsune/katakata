// End-to-end: Sudah & Selalu (時制と頻度, #/kala/ms). Opens the drill from the home screen of a brand-new learner, plays
// each of the six parts once (explorer, 8 questions, the charts from feedback, the summary with its Hanashishou links),
// checks the record (state.kala.ms) and the mistake log, the Sedia Kelas chapter 4 button and the Malay interface, then
// takes the main screens in kancil dark, rebel light and rebel dark. Phone-size screenshots go to docs/sudah-selalu/.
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
  await p2.goto(BASE + '#/kala/en');
  await p2.waitForSelector('.kala-part-item');
  assert(p2.url().endsWith('#/kala/ms'), '#/kala/en falls back to #/kala/ms (Malay only)');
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
