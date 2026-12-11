// End-to-end: Lebih & Paling (比較, #/banding/ms). Opens the drill from the home screen of a brand-new learner, plays each of
// the six parts once (explorer, 8 questions, the chart from feedback, the summary), checks the record (state.banding.ms) and
// the mistake log, the Sedia Kelas chapter 6 button, the Malay interface, kancil dark, and a
// first-run deep link (a new device opens #/banding/ms/paling: onboarding first, then the drill, not Home). Then Level 2
// (chapter 16): hidden before it, five parts at chapter 16, records in state.banding2, the Sedia Kelas button.
// Phone-size screenshots of the new screens go to docs/lebih-paling/ (or BANDING_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/banding.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.BANDING_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'lebih-paling');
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

const PARTS = ['lebih', 'kurang', 'sama', 'paling', 'sangat', 'mana'];
// Indonesian forms, and words this drill must never show: a later chapter (kereta), no ledger row (suhu, bintang, darjah,
// berbanding), an extension row (kedua-dua, tertinggi), or se- / ter- words chapter 6 does not teach.
const BANNED = /\b(nol|persen|kereta|bintang|darjah|berbanding|perbandingan|kedua-dua|tertinggi|sebesar|semurah|termahal|terkecil|seluas|tercantik)\b/i;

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
  await page.getByRole('button', { name: /比較/ }).click();
  await page.waitForSelector('.banding-part-item');
  assert(page.url().endsWith('#/banding/ms'), 'the Home tile opens #/banding/ms');
  assert((await page.locator('.banding-part-item').count()) === 6, 'six parts on the Lebih & Paling screen');
  const hubText = await page.locator('.screen').innerText();
  assert(/第6課/.test(hubText) && /A1/.test(hubText), 'the hub shows chapter 6 and Level 1 (A1)');
  assert(!/⚡|🔥/.test(hubText), 'no ⚡ or 🔥 in the mode');
  await collect();
  await shot('00-hub');

  const chartsShot = new Set();
  for (const [idx, part] of PARTS.entries()) {
    await page.goto(BASE + '#/banding/ms');
    await page.locator(`.banding-part-item[data-part="${part}"]`).click();
    await page.waitForSelector(`.screen[data-part="${part}"] .banding-explore`);
    const n = String(idx + 1).padStart(2, '0');
    const reading = () => page.locator('.banding-explore .nm-reading-main b').innerText();
    const first = await reading();
    if (part === 'sangat') {
      assert(/sangat/.test(first), `sangat explorer starts at «sangat»: ${first}`);
      const slider = page.locator('.banding-gauge-slider');
      await slider.focus();
      await page.keyboard.press('End');
      assert(/terlalu/.test(await reading()) && (await page.locator('.banding-note').getAttribute('data-note')) === 'banding.note.terlalu', `past the line: ${await reading()}`);
      await page.keyboard.press('Home');
      assert(/kurang/.test(await reading()), `at the bottom: ${await reading()}`);
      await page.locator('.banding-thing').nth(2).click(); // mi ini, pedas
      await slider.focus();
      for (let k = 0; k < 12; k++) await page.keyboard.press('ArrowRight');
      assert(/^Mi ini sangat pedas\.$/.test(await reading()), `the gauge says «Mi ini sangat pedas.»: ${await reading()}`);
      assert((await page.locator('.banding-explore .nm-reading-alt').count()) === 2, 'sangat shows «… sekali» and «amat …» as other forms');
    } else {
      assert((await page.locator('.banding-stage .bd-bars').count()) === 1, `${part}: the bars are drawn`);
      const want = { lebih: /lebih .* daripada/, kurang: /kurang .* daripada/, sama: / sama .* dengan |semahal|setinggi/, paling: /paling/, mana: /^Kondo [A-D]\.$/ }[part];
      assert(want.test(first), `${part}: the explorer starts on the part's own sentence (${first})`);
      if (part === 'mana') assert(/^Yang mana paling /.test(await page.locator('.banding-ask b').innerText()), 'mana: the question «Yang mana paling …?» is shown');
      // Move the second bar all the way up: the sentence follows the picture.
      const s2 = page.locator('.banding-slider').nth(1);
      await s2.focus();
      await page.keyboard.press('End');
      const moved = await reading().catch(() => '');
      const note = (await page.locator('.banding-note').count()) ? await page.locator('.banding-note').getAttribute('data-note') : null;
      assert(moved !== first || note, `${part}: moving a bar changes the sentence (${first} → ${moved || note})`);
      if (part === 'sama') assert(note === 'banding.note.differ' && /lebih/.test(moved), `sama: unequal bars say «lebih» with a note (${moved})`);
      if (part === 'lebih' || part === 'kurang') assert((await page.locator('.banding-also li').count()) > 0, `${part}: "said another way" lists other true sentences`);
      // Another scene and word.
      await page.locator('.banding-scene').nth(1).click();
      await page.locator('.banding-adj').last().click();
      assert((await reading()).length > 0, `${part}: second scene: ${await reading()}`);
      await page.locator('.banding-scene').nth(0).click();
    }
    await collect();
    await shot(`${n}-${part}`);

    // Play one round of 8.
    await page.locator('.banding-play').click();
    let right = 0;
    const dirs = [];
    for (let q = 0; q < 8; q++) {
      await page.waitForSelector('.banding-round');
      const dir = await page.locator('.banding-round').getAttribute('data-dir');
      dirs.push(dir);
      if (q === 0) {
        await page.waitForTimeout(300);
        await shot(`${n}-${part}-q`);
      }
      const opts = await page.locator('.banding-opt').count();
      if (dir !== 'build') assert(opts >= 3 && opts <= 4, `${part} q${q + 1} (${dir}): 3 or 4 options (${opts})`);
      if (dir !== 'build') assert((await page.locator('.banding-opt[data-right="true"]').count()) === 1, `${part} q${q + 1}: exactly one right option`);
      if (dir === 'build') {
        const answer = await page.locator('.nm-builder').getAttribute('data-answer');
        const bank = await page.locator('.nm-bank .tile').allInnerTexts();
        const tiles = [];
        let rest = answer;
        while (rest.length) {
          const t = bank.filter((b) => rest === b || rest.startsWith(b + ' ')).sort((a, b) => b.length - a.length)[0];
          assert(!!t, `${part}: a tile starts «${rest}»`);
          tiles.push(t);
          rest = rest.slice(t.length).trimStart();
        }
        for (const w of tiles) await page.locator('.nm-bank .tile', { hasText: new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
        if (!fs.existsSync(path.join(OUT, `${n}-${part}-build.png`)) && ['lebih', 'mana'].includes(part)) await shot(`${n}-${part}-build`);
        await page.locator('.nm-check').click();
      } else {
        if (dir === 'reply' && ['lebih', 'sangat', 'mana'].includes(part) && !fs.existsSync(path.join(OUT, `${n}-${part}-reply.png`))) await shot(`${n}-${part}-reply`);
        if (dir === 'pick' && part === 'paling' && !fs.existsSync(path.join(OUT, `${n}-${part}-pick.png`))) await shot(`${n}-${part}-pick`);
        // Answer wrong on the second question (the calm "here is the answer" path), right otherwise.
        await page.locator(`.banding-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await page.waitForSelector('.nm-feedback .feedback');
      if ((await page.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      await collect();
      if (q === 1 && part === 'lebih') {
        await page.waitForTimeout(300);
        await shot(`${n}-${part}-feedback`);
      }
      const chartBtn = page.locator('.nm-fb-chart');
      const chartName = (await chartBtn.innerText()).trim();
      if (!chartsShot.has(chartName)) {
        chartsShot.add(chartName);
        await chartBtn.click();
        await page.waitForSelector('.sheet .nm-chart');
        await page.waitForTimeout(200);
        const id = await page.locator('.sheet .nm-chart').getAttribute('data-chart');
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
    assert(dirs.includes('reply'), `${part}: the round has a reply question`);
    assert(dirs.includes('build'), `${part}: the round has a build question`);
    assert((await page.locator('.banding-hs').innerText()).includes('まだありません'), `${part}: the summary says no Hanashishou episode yet`);
    if (part === 'paling') await shot(`${n}-${part}-summary`);
  }
  assert(chartsShot.size === 2, 'both charts were opened from feedback');

  // The record and the mistake log.
  let st = await readState(page);
  for (let k = 0; k < 20 && !st.banding?.ms?.mana; k++) {
    await page.waitForTimeout(150);
    st = await readState(page);
  }
  for (const p of PARTS) assert(st.banding?.ms?.[p]?.plays === 1 && st.banding.ms[p].best === 7 && st.banding.ms[p].total === 8, `state.banding.ms.${p} recorded`);
  const bdMistakes = (st.mistakes?.log ?? []).filter((e) => e.game === 'banding');
  assert(bdMistakes.length === 6 && bdMistakes.every((e) => /^banding:ms:[a-z]+:/.test(e.id)), `six mistakes logged with game 'banding' (${bdMistakes.map((e) => e.id).join(' | ')})`);

  // Sedia Kelas chapter 6 has the drill button; chapter 5 does not.
  await page.goto(BASE + '#/sedia/5');
  await page.waitForSelector('.cp-status');
  assert((await page.locator('.banding-drill-btn').count()) === 0, 'no ⚖️ drill button on chapter 5');
  await page.goto(BASE + '#/sedia/6');
  await page.waitForSelector('.banding-drill-btn');
  await page.locator('.banding-drill-btn').scrollIntoViewIfNeeded();
  await shot('07-sedia-c06-button');
  await page.locator('.banding-drill-btn').click();
  await page.waitForSelector('.banding-part-item');
  assert(page.url().endsWith('#/banding/ms'), 'the chapter 6 button opens #/banding/ms');

  // The Malay interface; any other language in the route falls back to Malay.
  const ctx2 = await browser.newContext({ ...devices['Pixel 7'] });
  await ctx2.addInitScript(seededRandom);
  const p2 = await ctx2.newPage();
  p2.on('pageerror', (e) => errors.push(e.message));
  await seed(p2, freshState('ms'));
  await p2.goto(BASE + '#/banding/en');
  await p2.waitForSelector('.banding-part-item');
  assert(p2.url().endsWith('#/banding/ms'), '#/banding/en falls back to #/banding/ms (Malay only)');
  await p2.goto(BASE + '#/banding/ms/lebih');
  await p2.waitForSelector('.banding-explore');
  await collect(p2);
  await shot('08-lebih-ms-ui', p2);
  await ctx2.close();

  // Kancil dark: the hub, the bars and the gauge.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'], colorScheme: 'dark' });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, freshState('en', { palette: 'kancil', theme: 'dark' }));
    await p.goto(BASE + '#/banding/ms/paling');
    await p.waitForSelector('.banding-explore .bd-bars');
    await shot('theme-kancil-dark-paling', p);
    await p.goto(BASE + '#/banding/ms/sangat');
    await p.waitForSelector('.banding-explore .bd-gauge');
    await shot('theme-kancil-dark-sangat', p);
    await c.close();
  }

  // A first-run deep link: a new device opens #/banding/ms/paling; onboarding runs first, then the link opens (not Home).
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '#/banding/ms/paling');
    await p.waitForSelector('.onboarding');
    await p.locator('.lang-pick .btn', { hasText: 'English' }).click();
    for (let k = 0; k < 2; k++) await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "I can't hear it" }).click();
    await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "Let's start" }).click();
    await p.waitForSelector('.screen[data-part="paling"] .banding-explore');
    assert(p.url().endsWith('#/banding/ms/paling'), 'after onboarding a first-run deep link opens its route (#/banding/ms/paling), not Home');
    const saved = await readState(p);
    assert(saved?.profile?.onboarded === true, 'onboarding is saved as done');
    await c.close();
  }
  // Without a deep link, onboarding still ends on Home.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    await p.goto(BASE);
    await p.waitForSelector('.onboarding');
    await p.locator('.lang-pick .btn', { hasText: 'English' }).click();
    for (let k = 0; k < 2; k++) await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "I can't hear it" }).click();
    await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "Let's start" }).click();
    await p.waitForSelector('.today');
    assert(!/#\/./.test(p.url()), `with no deep link, onboarding ends on Home (${p.url()})`);
    await c.close();
  }

  // ---------------------------------------------------------------- Level 2 (chapter 16, A2)
  // A learner before chapter 16 never sees it; at chapter 16 the five parts open (lebih, sama, paling and mana on distance and
  // age, and «ter»: the most against by accident). Records go to state.banding2, mistakes to «banding:ms2:…»; the Sedia Kelas
  // button at 16 opens «ter». Its Malay is collected apart (seen2): it rightly says kereta api, which Level 1 never shows.
  const BANNED2 = /\b(nol|persen|terdekat|terjauh|tertua|termuda|sebaya|lupa|telefon|bas)\b|sama (tua|muda)/i;
  const seen2 = new Set();
  const collect2 = async (p) => {
    for (const t of await p.locator('[lang="ms"]').allInnerTexts()) seen2.add(t);
  };
  // Chapter 1 (the first learner): no Level 2 anywhere; its routes fall back.
  await page.goto(BASE + '#/banding/ms');
  await page.waitForSelector('.banding-part-item');
  assert((await page.locator('.banding-l2').count()) === 0, 'before chapter 16: the hub has no Level 2 section');
  await page.goto(BASE + '#/banding/ms/lebih/2');
  await page.waitForSelector('.screen[data-part="lebih"] .banding-explore');
  assert(page.url().endsWith('#/banding/ms/lebih') && (await page.locator('.kala-level-pick').count()) === 0, 'before chapter 16: #/banding/ms/lebih/2 falls back to Level 1, with no level choice');
  await page.goto(BASE + '#/banding/ms/ter/2');
  await page.waitForSelector('.banding-part-item');
  assert(page.url().endsWith('#/banding/ms') && (await page.locator('.banding-ter-item').count()) === 0, 'before chapter 16: #/banding/ms/ter/2 (Level 2 only) shows the hub');
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    const at16 = { ...freshState('en'), srs: { 'ms-c16-001': { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } } };
    await seed(p, at16);
    await p.goto(BASE + '#/banding/ms');
    await p.waitForSelector('.banding-l2');
    assert((await p.locator('.banding-l2 .kala-l2-item').count()) === 5, 'chapter 16: Level 2 lists five parts');
    assert((await p.locator('.banding-part-item').count()) === 6, 'chapter 16: Level 1 still lists its six parts');
    await p.locator('.banding-l2').scrollIntoViewIfNeeded();
    await shot('l2-00-hub-ch16', p);
    // Level 1 → Level 2 from a part screen; a part with no Level 2 has no level choice.
    await p.goto(BASE + '#/banding/ms/kurang');
    await p.waitForSelector('.screen[data-part="kurang"] .banding-explore');
    assert((await p.locator('.kala-level-pick').count()) === 0, 'chapter 16: «kurang» has no Level 2 and no level choice');
    await p.goto(BASE + '#/banding/ms/lebih');
    await p.waitForSelector('.kala-level-pick');
    await p.locator('.kala-level-btn[data-level="2"]').click();
    await p.waitForSelector('.banding-level2 .banding-explore');
    assert(p.url().endsWith('#/banding/ms/lebih/2'), 'chapter 16: the level choice opens #/banding/ms/lebih/2');
    const FIRST = { lebih: 'Kedai lebih dekat daripada bank.', sama: 'Bank sama jauh dengan kedai.', paling: 'Hospital paling dekat.', mana: 'Hospital.', ter: 'Kondo C termurah.' };
    const reading2 = () => p.locator('.banding-explore .nm-reading-main b').first().innerText();
    let chartSeen = false;
    for (const [idx, part] of ['lebih', 'sama', 'paling', 'mana', 'ter'].entries()) {
      await p.goto(BASE + `#/banding/ms/${part}/2`);
      await p.waitForSelector(`.banding-level2[data-part="${part}"] .banding-explore`);
      const first = await reading2();
      assert(first === FIRST[part], `${part}/2: the explorer starts on «${FIRST[part]}» (${first})`);
      if (part === 'ter') {
        const kinds = await p.locator('.banding-ter-item').evaluateAll((els) => els.map((e) => e.getAttribute('data-kind')));
        assert(kinds.slice(0, 4).join(' ') === 'most oops most oops', `ter/2: the two ter- sit side by side (${kinds.join(' ')})`);
        assert((await p.locator('.banding-stage .bd-bars').count()) === 1 && (await p.locator('.banding-note').getAttribute('data-note')) === 'banding2.ter.most', 'ter/2: «termurah» is drawn as bars and marked as «the most»');
        await p.locator('.banding-ter-item[data-item="oops-tinggal"]').click();
        assert((await reading2()) === 'Saya tertinggal dompet di rumah.' && (await p.locator('.banding-stage .bd-oops').count()) === 1, `ter/2: «tertinggal» is an accident, drawn without words (${await reading2()})`);
        assert((await p.locator('.banding-note').getAttribute('data-note')) === 'banding2.ter.oops' && /16/.test(await p.locator('.banding-explore .sifat-bab-line').innerText()), 'ter/2: the accident is marked as chapter 16');
      } else {
        assert((await p.locator('.banding-stage .bd-bars').count()) === 1, `${part}/2: the bars are drawn`);
        if (part === 'mana') assert((await p.locator('.banding-ask b').innerText()) === 'Yang mana paling dekat?', 'mana/2: places are asked with «Yang mana»');
        // The age scene: people.
        await p.locator('.banding-scene').nth(1).click();
        const age = await reading2();
        assert(/Encik|Cik|Puan/.test(age), `${part}/2: the age scene compares people (${age})`);
        if (part === 'sama') assert(/sama umur dengan/.test(age), `sama/2: the same age is «sama umur» (${age})`);
        if (part === 'mana') assert(/^Siapa paling /.test(await p.locator('.banding-ask b').innerText()), 'mana/2: people are asked with «Siapa»');
      }
      await collect2(p);
      await shot(`l2-${String(idx + 1).padStart(2, '0')}-${part}`, p);
      await p.locator('.banding-play').click();
      let right = 0;
      const dirs = [];
      for (let q = 0; q < 8; q++) {
        await p.waitForSelector('.banding-round2');
        const dir = await p.locator('.banding-round').getAttribute('data-dir');
        dirs.push(dir);
        if (q === 0 && ['lebih', 'ter'].includes(part)) {
          await p.waitForTimeout(300);
          await shot(`l2-${part}-q`, p);
        }
        if (dir === 'build') {
          const answer = await p.locator('.nm-builder').getAttribute('data-answer');
          const bank = await p.locator('.nm-bank .tile').allInnerTexts();
          let rest = answer;
          const tiles = [];
          while (rest.length) {
            const t = bank.filter((b) => rest === b || rest.startsWith(b + ' ')).sort((a, b) => b.length - a.length)[0];
            assert(!!t, `${part}/2: a tile starts «${rest}»`);
            tiles.push(t);
            rest = rest.slice(t.length).trimStart();
          }
          for (const w of tiles) await p.locator('.nm-bank .tile', { hasText: new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
          await p.locator('.nm-check').click();
        } else {
          assert((await p.locator('.banding-opt[data-right="true"]').count()) === 1, `${part}/2 q${q + 1} (${dir}): exactly one right option`);
          await p.locator(`.banding-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
        }
        await p.waitForSelector('.nm-feedback .feedback');
        if ((await p.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
        await collect2(p);
        if (!chartSeen) {
          chartSeen = true;
          await p.locator('.nm-fb-chart').click();
          await p.waitForSelector('.sheet .bd-chart-l2');
          assert((await p.locator('.sheet .bd-chart-ter').count()) === 1, 'the Level 2 chart has the two ter- side by side');
          await collect2(p);
          await p.locator('.sheet').evaluate((el) => (el.scrollTop = el.scrollHeight));
          await shot('l2-chart', p);
          await p.locator('.sheet').getByRole('button', { name: 'Close' }).click();
        }
        await p.locator('.nm-next').click();
      }
      await p.waitForSelector('.nm-score');
      assert(right === 7, `${part}/2: a round of 8 played (${dirs.join(' ')}, ${right} right)`);
      assert(dirs.includes('reply') === (part !== 'ter'), `${part}/2: ${part === 'ter' ? 'no reply step' : 'the round has a reply question'} (${dirs.join(' ')})`);
    }
    let s2 = await readState(p);
    for (let k = 0; k < 20 && !s2.banding2?.ms?.ter; k++) {
      await p.waitForTimeout(150);
      s2 = await readState(p);
    }
    for (const part of ['lebih', 'sama', 'paling', 'mana', 'ter']) assert(s2.banding2?.ms?.[part]?.plays === 1 && s2.banding2.ms[part].best === 7, `state.banding2.ms.${part} recorded`);
    assert(!s2.banding?.ms?.lebih, 'Level 2 rounds leave the Level 1 record alone');
    const m2 = (s2.mistakes?.log ?? []).filter((e) => e.game === 'banding');
    assert(m2.length === 5 && m2.every((e) => /^banding:ms2:[a-z]+:/.test(e.id)), `five Level 2 mistakes logged (${m2.map((e) => e.id).join(' | ')})`);
    // Sedia Kelas chapter 16 opens Level 2 at «ter».
    await p.goto(BASE + '#/sedia/16');
    await p.waitForSelector('.banding-drill-btn2');
    await p.locator('.banding-drill-btn2').scrollIntoViewIfNeeded();
    await shot('l2-sedia-c16-button', p);
    await p.locator('.banding-drill-btn2').click();
    await p.waitForSelector('.banding-level2[data-part="ter"] .banding-ter-item');
    assert(p.url().endsWith('#/banding/ms/ter/2'), 'the chapter 16 button opens #/banding/ms/ter/2');
    await c.close();
  }
  const bad2 = [...seen2].filter((t) => BANNED2.test(t));
  assert(bad2.length === 0, `no Indonesian or blocked forms in ${seen2.size} Level 2 Malay strings${bad2.length ? ': ' + bad2.join(' | ') : ''}`);

  const bad = [...seenMalay].filter((t) => BANNED.test(t));
  assert(bad.length === 0, `no Indonesian or blocked forms in ${seenMalay.size} Malay strings on screen${bad.length ? ': ' + bad.join(' | ') : ''}`);
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
