// End-to-end: Warna & Saiz (形容詞, #/sifat/ms). Opens the drill from the home screen of a brand-new learner, plays each of the
// seven parts once (Read-first card, explorer, 8 questions, feedback with the picture and its words, the summary with its
// Hanashishou links), checks the record (state.sifat.ms) and the mistake log, the «Show names» switch (its names follow the
// interface language: Japanese, English, none in Malay), the Sedia Kelas chapter 5 button, the Malay interface and a first-run
// deep link. A chapter 5 learner never meets «Yang mana?»; a chapter 6 learner does («Bab 6»: Read-first rows, the explorer mode,
// three questions of the round). Then it photographs every picture type in light and dark on a phone, and the teacher view
// (launcher tab, explorer slides, a question and its answer, the «Bab 6» questions) in kancil light and rebel dark.
// Level 2 (chapters 8 and 15): a chapter 5 learner never sees it; a chapter 8 learner plays warna, saiz and susunan (chapter 8
// items only, «yang» locked); a chapter 15 learner all four (half of each round chapter 15, all of «yang»), with the Sedia Kelas
// buttons, the records (state.sifat2) and the mistake IDs (sifat:ms2:…); every Level 2 picture type in light and dark (pic2-*);
// the teacher's level choice, Level 2 explorers and class rounds labelled «Bab 8» / «Bab 15».
// Screenshots go to docs/sifat/ (or SIFAT_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/sifat.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.SIFAT_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'sifat');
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

/** JSON with sorted keys, to compare two saved states whatever order their keys were written in. */
const canon = (v) => JSON.stringify(v, (_k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x));

const PARTS = ['warna', 'saiz', 'susunan', 'tidak', 'yang', 'rasa', 'perasaan'];
// Indonesian forms, and words this drill must never show: later chapters (baju, kasut, kereta, cantik, sangat, kurang, buku,
// payung, jalan), Dunia-only (cili, gula, garam, beg, meja, bos), no ledger row (pensel, tua, muda, gemuk, kurus, gelap).
const BANNED = /\b(nol|persen|enak|baju|kasut|kereta|cantik|sangat|kurang|buku|payung|jalan|cili|gula|garam|beg|meja|bos|pensel|tua|muda|gemuk|kurus|gelap|saiz|warnanya)\b/i;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  await ctx.addInitScript(seededRandom);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (n, p = page, opts = {}) => p.screenshot({ path: path.join(OUT, n + '.png'), ...opts });
  const seenMalay = new Set();
  const collect = async (p = page) => {
    // The drill's own Malay (the product name «Warna & Saiz» in titles is a name, not a sentence).
    const texts = await p.locator('.sifat [lang="ms"], .sheet [lang="ms"]').allInnerTexts();
    for (const t of texts) seenMalay.add(t);
    return texts;
  };

  await seed(page, freshState('ja'));
  await page.waitForSelector('.today');
  await page.getByRole('button', { name: /形容詞/ }).click();
  await page.waitForSelector('.sifat-part-item');
  assert(page.url().endsWith('#/sifat/ms'), 'the Home tile opens #/sifat/ms');
  assert((await page.locator('.sifat-part-item').count()) === 7, 'seven parts on the Warna & Saiz screen');
  assert((await page.locator('.sifat-ext-chip').count()) === 0, 'a chapter 5 learner sees no chapter 6 chip on the hub');
  const hubText = await page.locator('.screen').innerText();
  assert(/第5課/.test(hubText) && /A1/.test(hubText), 'the hub shows chapter 5 and Level 1 (A1)');
  assert((await page.locator('.konsep-hub-link a[data-concept="describing"]').count()) === 1, 'the hub links the «describing» ladder');
  await collect();
  await shot('00-hub');

  const reading = () => page.locator('.sifat-explore .nm-reading-main b').first().innerText();
  const START = {
    warna: 'Rumah ini merah.', saiz: 'Rumah ini besar.', susunan: 'Ini rumah merah.', tidak: 'Rumah ini tidak besar.', yang: 'Saya mahu mangga yang besar.', rasa: 'Kopi ini pahit.', perasaan: 'Saya rasa penat.',
  };
  for (const [idx, part] of PARTS.entries()) {
    await page.goto(BASE + '#/sifat/ms');
    await page.locator(`.sifat-part-item[data-part="${part}"]`).click();
    await page.waitForSelector(`.screen[data-part="${part}"] .sifat-explore`);
    const n = String(idx + 1).padStart(2, '0');
    // The Read-first card comes before Play, open, with a picture per row and the Japanese marked as a draft.
    const rf = page.locator('.sifat-readfirst');
    assert(await rf.evaluate((el) => el.open), `${part}: the Read-first card is open`);
    const rows = await rf.locator('.rf-row').count();
    // A «versus» row holds two halves (two uses of «rasa»), each with its own picture and its own draft Japanese.
    const versus = await rf.locator('.rf-versus').count();
    assert(rows >= 3 && (await rf.locator('.rf-row .sf-pic').count()) === rows + versus, `${part}: the Read-first card has ${rows} rows, each with its picture (${versus} with two)`);
    assert((await rf.locator('.rf-draft').count()) === rows + versus, `${part}: each Japanese meaning is marked as a draft`);
    assert(await page.evaluate(() => { const a = document.querySelector('.sifat-readfirst').getBoundingClientRect(); const b = document.querySelector('.sifat-play').getBoundingClientRect(); return a.bottom <= b.top; }), `${part}: the card is before Play`);
    // «yang» at chapter 5 has no «Bab 6» row; both «rasa» cards end with the one row that sets its two uses side by side.
    assert((await rf.locator('.sifat-bab, .rf-chip').count()) === 0, `${part}: no «Bab 6» row at chapter 5`);
    if (part === 'rasa' || part === 'perasaan') {
      assert((await rf.locator('.rf-versus').count()) === 1 && (await rf.locator('.rf-versus .rf-half').count()) === 2, `${part}: one row contrasts the two uses of «rasa»`);
      const halves = await rf.locator('.rf-versus .rf-half').allInnerTexts();
      assert(/Bagaimana rasa/.test(halves[0]) && /Saya rasa/.test(halves[1]), `${part}: rasa + food against saya rasa + a feeling (${halves.map((x) => x.split('\n')[0]).join(' | ')})`);
    }
    await shot(`${n}-${part}-readfirst`, page, { fullPage: false });
    await rf.screenshot({ path: path.join(OUT, `${n}-${part}-readfirst-card.png`) });

    const first = await reading();
    assert(first === START[part], `${part}: the explorer starts on «${START[part]}» (${first})`);
    assert((await page.locator('.sifat-stage .sf-pic').count()) === 1, `${part}: the picture is drawn`);
    if (part === 'warna') {
      assert((await page.locator('.sifat-stage .sf-name').count()) === 1, 'warna: the explorer shows the colour name under the swatch');
      await page.locator('.sifat-colour', { hasText: 'oren' }).first().click();
      assert((await reading()) === 'Rumah ini oren.', `warna: «oren» shown first (${await reading()})`);
      const alt = await page.locator('.sifat-explore .nm-reading-alt').allInnerTexts();
      assert(alt.some((t) => /Rumah ini jingga\./.test(t)), `warna: «jingga» shown as the equal «Also» form (${alt.join(' | ')})`);
      await page.locator('.sifat-noun', { hasText: 'pisang' }).click();
      const colours = await page.locator('.sifat-colour').allInnerTexts();
      assert(colours.length === 3 && !colours.some((c) => /biru|ungu/.test(c)), `warna: a banana is offered only its own colours (${colours.join(' · ')})`);
    } else if (part === 'saiz') {
      await page.locator('.sifat-mark').nth(1).click();
      assert((await reading()) === 'Rumah ini kecil.', `saiz: the arrow on the small one says «kecil» (${await reading()})`);
      await page.locator('.sifat-pair', { hasText: 'tinggi / pendek' }).click();
      assert((await page.locator('.sifat-note').getAttribute('data-note')) === 'sifat.note.tinggi', 'saiz: tall/short people carry the tinggi note');
      await page.locator('.sifat-pair', { hasText: 'panjang / pendek' }).click();
      assert((await page.locator('.sifat-ask b').innerText()).startsWith('Berapa panjang'), 'saiz: the ruler asks «Berapa panjang …?» (chapter 3)');
      await page.locator('.sifat-pair', { hasText: 'besar / kecil' }).click();
    } else if (part === 'susunan') {
      assert((await page.locator('.sifat-also li').allInnerTexts()).some((t) => t.startsWith('Rumah ini merah.')), 'susunan: the phrase and the sentence side by side');
      assert((await page.locator('.sifat-readfirst .rf-wrong s').allInnerTexts()).includes('Ini merah rumah.'), 'susunan: the wrong order is shown crossed out');
    } else if (part === 'tidak') {
      await page.locator('.sifat-mode-bukan').click();
      assert((await reading()) === 'Ini bukan epal. Ini mangga.', `tidak: «bukan» with a noun (${await reading()})`);
      await page.locator('.sifat-mode-size').click();
    } else if (part === 'yang') {
      assert((await page.locator('.sifat-mode-mana').count()) === 0, 'yang: no «Yang mana?» mode at chapter 5');
      assert((await page.locator('.sifat-ask b').innerText()) === 'Awak mahu mangga yang besar atau yang kecil?', 'yang: the Guru question with «atau»');
      await page.locator('.sifat-pick').nth(1).click();
      assert((await reading()) === 'Saya mahu mangga yang kecil.', `yang: ticking the other one (${await reading()})`);
    } else if (part === 'rasa') {
      assert((await page.locator('.sifat-ask b').innerText()) === 'Bagaimana rasa kopi ini?', 'rasa: «Bagaimana rasa kopi ini?»');
      assert((await page.locator('.sifat-mode-feel').count()) === 0, 'rasa: faces moved to their own part');
      await page.locator('.sifat-mode-temp').click();
      assert((await reading()) === 'Kopi ini panas.', `rasa: a hot drink (${await reading()})`);
      const drinks = await page.locator('.sifat-noun').allInnerTexts();
      assert(drinks.join(',') === 'kopi,teh,air', `rasa: only drinks (${drinks.join(',')})`);
      await page.locator('.sifat-mode-taste').click();
    } else if (part === 'perasaan') {
      assert((await page.locator('.sifat-ask b').innerText()) === 'Encik rasa bagaimana hari ini?', 'perasaan: «Encik rasa bagaimana hari ini?»');
      assert((await page.locator('.sifat-feel').count()) === 11, 'perasaan: the 11 faces');
      await page.locator('.sifat-who', { hasText: 'dia' }).click();
      assert((await reading()) === 'Dia rasa penat.', `perasaan: «Dia rasa …» for someone else (${await reading()})`);
      assert((await page.locator('.sifat-stage .sf-pointer').count()) === 1, 'perasaan: the face carries the pointer for someone else');
      await page.locator('.sifat-who', { hasText: 'saya' }).click();
      await page.locator('.sifat-mode-day').click();
      assert((await reading()) === 'Hari ini panas.', `perasaan: the day (${await reading()})`);
      await page.locator('.sifat-mode-feel').click();
    }
    await collect();
    await page.locator('.sifat-explore').scrollIntoViewIfNeeded();
    await shot(`${n}-${part}-explore`);

    // Play one round of 8.
    await page.locator('.sifat-play').click();
    let right = 0;
    const dirs = [];
    for (let q = 0; q < 8; q++) {
      await page.waitForSelector('.sifat-round');
      const dir = await page.locator('.sifat-round').getAttribute('data-dir');
      dirs.push(dir);
      assert((await page.locator('.sifat-round .sf-pic').count()) >= 1, `${part} q${q + 1} (${dir}): the item shows a picture`);
      if (q === 0) await shot(`${n}-${part}-q`);
      const opts = await page.locator('.sifat-opt').count();
      if (dir !== 'build') assert(opts >= 3 && opts <= 4, `${part} q${q + 1} (${dir}): 3 or 4 options (${opts})`);
      if (dir !== 'build') assert((await page.locator('.sifat-opt[data-right="true"]').count()) === 1, `${part} q${q + 1}: exactly one right option`);
      if (part === 'warna' && q === 0) {
        assert((await page.locator('.sifat-round .sf-name').count()) === 0, 'warna: colour names are off by default in questions');
        await page.locator('.sifat-names-toggle').check();
        assert((await page.locator('.sifat-round .sf-name').count()) >= 1, 'warna: «Show names» writes the colour names under the swatches');
        assert(/[\u3040-\u30ff\u4e00-\u9fff]/.test((await page.locator('.sifat-round .sf-name').first().textContent())) && /色の名前/.test(await page.locator('.sifat-names').innerText()), 'warna: in the Japanese interface the names and the switch are Japanese');
        await shot(`${n}-${part}-q-names`);
      }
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
        if (!fs.existsSync(path.join(OUT, `${n}-${part}-build.png`))) await shot(`${n}-${part}-build`);
        await page.locator('.nm-check').click();
      } else {
        if (dir === 'reply' && !fs.existsSync(path.join(OUT, `${n}-${part}-reply.png`))) await shot(`${n}-${part}-reply`);
        if (dir === 'pick' && !fs.existsSync(path.join(OUT, `${n}-${part}-pick.png`))) await shot(`${n}-${part}-pick`);
        await page.locator(`.sifat-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await page.waitForSelector('.nm-feedback .feedback');
      if ((await page.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      // Feedback draws the picture again with the Malay words on it (both words of a pair).
      const fb = page.locator('.sifat-fb-pic .sf-pic');
      assert((await fb.count()) === 1 && (await fb.locator('.sf-word').count()) >= 1, `${part} q${q + 1}: feedback shows the picture with its words`);
      if ((await fb.getAttribute('data-kind')) === 'pair') assert((await fb.locator('.sf-word').count()) === 2, `${part} q${q + 1}: a pair shows both words`);
      await collect();
      if (q === 1) {
        await page.locator('.nm-feedback').scrollIntoViewIfNeeded();
        await shot(`${n}-${part}-feedback`);
      }
      if (q === 2 && part === 'warna') {
        await page.locator('.sifat-fb-rf').click();
        await page.waitForSelector('.sheet .sifat-readfirst');
        await collect();
        await shot('readfirst-sheet');
        await page.locator('.sheet').getByRole('button', { name: '閉じる' }).click();
      }
      await page.locator('.nm-next').click();
    }
    await page.waitForSelector('.nm-score');
    const score = await page.locator('.nm-score').innerText();
    assert(score.includes(`${right}問正解`) && right === 7, `${part}: round of 8 played (${dirs.join(' ')}), ${score}`);
    assert(dirs.includes('reply') && dirs.includes('build') && dirs.includes('pick'), `${part}: the round has reply, build and pick`);
    const links = page.locator('.sifat-hs-link');
    assert((await links.count()) >= 1, `${part}: the summary links Hanashishou episodes`);
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) assert(new RegExp(`#/play/[a-z-]+/[a-z_]+\\?target=ms&from=katakata&concept=describing&back=%23%2Fsifat%2Fms%2F${part}$`).test(href), `${part}: #/play link with target, concept and back (${href})`);
    if (part === 'perasaan') await shot(`${n}-${part}-summary`);
    assert((await page.locator('.sifat-round[data-ch="6"]').count()) === 0, `${part}: no chapter 6 question at chapter 5`);
  }

  let st = await readState(page);
  for (let k = 0; k < 20 && !st.sifat?.ms?.perasaan; k++) {
    await page.waitForTimeout(150);
    st = await readState(page);
  }
  for (const p of PARTS) assert(st.sifat?.ms?.[p]?.plays === 1 && st.sifat.ms[p].best === 7 && st.sifat.ms[p].total === 8, `state.sifat.ms.${p} recorded`);
  const mistakes = (st.mistakes?.log ?? []).filter((e) => e.game === 'sifat');
  assert(mistakes.length === 7 && mistakes.every((e) => /^sifat:ms:[a-z]+:/.test(e.id)), `seven mistakes logged with game 'sifat' (${mistakes.map((e) => e.id).join(' | ')})`);

  // Sedia Kelas chapter 5 has the drill button; chapter 4 does not.
  await page.goto(BASE + '#/sedia/4');
  await page.waitForSelector('.cp-status');
  assert((await page.locator('.sifat-drill-btn').count()) === 0, 'no 🎨 drill button on chapter 4');
  await page.goto(BASE + '#/sedia/5');
  await page.waitForSelector('.sifat-drill-btn');
  await page.locator('.sifat-drill-btn').scrollIntoViewIfNeeded();
  await shot('07-sedia-c05-button');
  await page.locator('.sifat-drill-btn').click();
  await page.waitForSelector('.sifat-part-item');
  assert(page.url().endsWith('#/sifat/ms'), 'the chapter 5 button opens #/sifat/ms');

  // The Malay interface; any other language in the route falls back to Malay.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, freshState('ms'));
    await p.goto(BASE + '#/sifat/en');
    await p.waitForSelector('.sifat-part-item');
    assert(p.url().endsWith('#/sifat/ms'), '#/sifat/en falls back to #/sifat/ms (Malay only)');
    await p.goto(BASE + '#/sifat/ms/saiz');
    await p.waitForSelector('.sifat-explore');
    await collect(p);
    await shot('08-saiz-ms-ui', p);
    // The colour-name labels follow the interface language: none in Malay (the Malay name is the answer).
    await p.goto(BASE + '#/sifat/ms/warna');
    await p.waitForSelector('.sifat-explore');
    assert((await p.locator('.sifat-stage .sf-name').count()) === 0 && (await p.locator('.sifat-colour .small').count()) === 0, 'the Malay interface writes no colour names under the swatches or on the chips');
    await p.locator('.sifat-play').click();
    await p.waitForSelector('.sifat-round');
    assert((await p.locator('.sifat-names-toggle').count()) === 0, 'the Malay interface has no «Show names» switch');
    assert((await p.locator('.sifat-round .sf-name').count()) === 0, 'the Malay interface shows no colour names in a question');
    await c.close();
  }
  // The English interface: English names; the Japanese one is checked in the round above.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, freshState('en'));
    await p.goto(BASE + '#/sifat/ms/warna');
    await p.waitForSelector('.sifat-explore');
    assert((await p.locator('.sifat-stage .sf-name').first().textContent()) === 'red', 'the English interface names the colour in English');
    await c.close();
  }
  // A learner at chapter 6 (a chapter 6 card is in the review): «Yang mana?» opens, labelled «Bab 6».
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, { ...freshState('en'), srs: { 'ms-c06-001': { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } } });
    await p.goto(BASE + '#/sifat/ms');
    await p.waitForSelector('.sifat-part-item');
    assert((await p.locator('.sifat-ext-chip').count()) === 1 && (await p.locator('.sifat-part-item[data-part="yang"] .sifat-ext-chip').count()) === 1, 'chapter 6: only the «yang» part carries the chapter 6 chip on the hub');
    await shot('09-hub-ch6', p);
    await p.locator('.sifat-part-item[data-part="yang"]').click();
    await p.waitForSelector('.screen[data-part="yang"] .sifat-explore');
    const rf = p.locator('.sifat-readfirst');
    assert((await rf.locator('.rf-chip').count()) === 3 && (await rf.locator('.rf-chip').first().innerText()) === 'Bab 6', 'chapter 6: three Read-first rows carry the «Bab 6» chip');
    const said = await rf.locator('.rf-row').allInnerTexts();
    assert(said.some((t) => /Yang mana merah\?/.test(t) && /Yang merah\./.test(t)) && said.some((t) => /Awak mahu yang mana\?/.test(t) && /Yang kecil\./.test(t)), 'chapter 6: «Yang mana merah? Yang merah.» and «Awak mahu yang mana? Yang kecil.» are on the card');
    assert((await rf.locator('.rf-row').first().locator('.rf-chip').count()) === 0, 'chapter 6: the chapter 5 rows carry no chip');
    await shot('09-yang-ch6-readfirst', p);
    await rf.screenshot({ path: path.join(OUT, '09-yang-ch6-readfirst-card.png') });
    assert((await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === 'Saya mahu mangga yang besar.', 'chapter 6: the explorer still starts on the chapter 5 example');
    await p.locator('.sifat-mode-mana').click();
    assert((await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === 'Yang merah.', 'chapter 6: «Yang mana?» mode says «Yang merah.»');
    assert((await p.locator('.sifat-ask b').first().innerText()) === 'Yang mana merah?' && (await p.locator('.sifat-more b').innerText()) === 'Awak mahu yang mana?', 'chapter 6: both questions the picture answers');
    assert((await p.locator('.sifat-bab-line').count()) === 1, 'chapter 6: the mode is labelled «Bab 6»');
    assert((await p.locator('.sifat-stage .sf-pic[data-kind="which"]').count()) === 1 && (await p.locator('.sifat-stage .sf-tick').count()) === 1, 'chapter 6: a row of the thing with one ticked');
    await p.locator('.sifat-pick').nth(1).click();
    assert((await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === 'Yang hijau.', 'chapter 6: ticking the second one');
    await p.locator('.sifat-explore').scrollIntoViewIfNeeded();
    await shot('09-yang-ch6-explore', p);
    await p.locator('.sifat-play').click();
    let mana = 0;
    for (let q = 0; q < 8; q++) {
      await p.waitForSelector('.sifat-round');
      const isMana = (await p.locator('.sifat-round[data-ch="6"]').count()) === 1;
      const dir = await p.locator('.sifat-round').getAttribute('data-dir');
      if (isMana) {
        mana++;
        assert((await p.locator('.sifat-round .sf-pic').count()) >= 1, `chapter 6 q${q + 1} (${dir}): the item shows a picture`);
        if (!fs.existsSync(path.join(OUT, `09-yang-ch6-q-${dir}.png`))) await shot(`09-yang-ch6-q-${dir}`, p);
      }
      if (dir === 'build') {
        const nTiles = await p.locator('.nm-bank .tile').count();
        const answer = (await p.locator('.nm-builder').getAttribute('data-answer')).split(' ');
        for (const w of answer) await p.locator('.nm-bank .tile', { hasText: new RegExp(`^${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
        await p.locator('.nm-check').click();
        assert(nTiles >= answer.length, 'a build has its tiles');
      } else await p.locator('.sifat-opt[data-right="true"]').first().click();
      await p.waitForSelector('.nm-feedback .feedback');
      await collect(p);
      await p.locator('.nm-next').click();
    }
    assert(mana === 3, `chapter 6: three of the eight «yang» questions are «Yang mana?» (${mana})`);
    await c.close();
  }

  // ---------------------------------------------------------------- Level 2 (chapters 8 and 15; Sam, 8 Dec 2026)
  // A chapter 5 learner never sees it; a chapter 8 learner gets warna, saiz and susunan («yang» locked); a chapter 15 learner all
  // four, with the chapter 15 items. Records go to state.sifat2 and mistakes to «sifat:ms2:…». Every new picture type is photographed.
  const BANNED2 = /\b(nol|persen|enak|tas|sepatu|kemeja|celana|gendut|langsing)\b/i;
  const LATE15 = /\b(tua|muda|gemuk|kurus|gelap|beg|meja|dompet|lelaki|perempuan|berwarna|memakai|berjalur|zip|poket|tali|mencari|dia|pakai|topi|seluar|rambut|cerah|kotak)\b/i;
  const seen2 = { 8: new Set(), 15: new Set() };
  const collect2 = async (p, level) => {
    for (const t of await p.locator('.sifat [lang="ms"], .sheet [lang="ms"]').allInnerTexts()) seen2[level].add(t);
  };
  const learnerAt = (ch, lang, settings = {}) => ({ ...freshState(lang, settings), srs: { [`ms-c${String(ch).padStart(2, '0')}-001`]: { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } } });
  // Chapter 5 (the learner above): no Level 2 anywhere; its route falls back to Level 1.
  await page.goto(BASE + '#/sifat/ms');
  await page.waitForSelector('.sifat-part-item');
  assert((await page.locator('.sifat-l2').count()) === 0, 'chapter 5: the hub has no Level 2 section');
  await page.goto(BASE + '#/sifat/ms/warna/2');
  await page.waitForSelector('.screen[data-part="warna"] .sifat-explore');
  assert(page.url().endsWith('#/sifat/ms/warna') && (await page.locator('.sifat-level-pick').count()) === 0, 'chapter 5: #/sifat/ms/warna/2 falls back to Level 1, with no level choice');

  const playL2 = async (p, part, level, tag) => {
    await p.locator('.sifat-play').click();
    const chs = [];
    let right = 0;
    for (let q = 0; q < 8; q++) {
      await p.waitForSelector('.sifat-round2');
      chs.push(Number(await p.locator('.sifat-round').getAttribute('data-ch')));
      const dir = await p.locator('.sifat-round').getAttribute('data-dir');
      assert((await p.locator('.sifat-round .sf-pic').count()) >= 1, `${tag} q${q + 1} (${dir}): the item shows a picture`);
      if (q === 0) await shot(`${tag}-q`, p);
      if (dir === 'build') {
        const answer = await p.locator('.nm-builder').getAttribute('data-answer');
        const bank = await p.locator('.nm-bank .tile').allInnerTexts();
        let rest = answer;
        while (rest.length) {
          const t = bank.filter((b) => rest === b || rest.startsWith(b + ' ')).sort((a, b) => b.length - a.length)[0];
          assert(!!t, `${tag}: a tile starts «${rest}»`);
          await p.locator('.nm-bank .tile', { hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
          rest = rest.slice(t.length).trimStart();
        }
        await p.locator('.nm-check').click();
      } else {
        assert((await p.locator('.sifat-opt[data-right="true"]').count()) === 1, `${tag} q${q + 1}: exactly one right option`);
        if (dir === 'pick' && !fs.existsSync(path.join(OUT, `${tag}-pick.png`))) await shot(`${tag}-pick`, p);
        await p.locator(`.sifat-opt[data-right="${q === 1 ? 'false' : 'true'}"]`).first().click();
      }
      await p.waitForSelector('.nm-feedback .feedback');
      if ((await p.locator('.nm-feedback .feedback.ok').count()) > 0) right++;
      assert((await p.locator('.sifat-fb-pic .sf-pic').count()) === 1, `${tag} q${q + 1}: feedback shows the picture again`);
      await collect2(p, level);
      if (q === 1) {
        await p.locator('.nm-feedback').scrollIntoViewIfNeeded();
        await shot(`${tag}-feedback`, p);
      }
      await p.locator('.nm-next').click();
    }
    await p.waitForSelector('.nm-score');
    assert(right === 7, `${tag}: a round of 8 played (${right} right)`);
    return chs;
  };

  // Chapter 8 (English interface).
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, learnerAt(8, 'en'));
    await p.goto(BASE + '#/sifat/ms');
    await p.waitForSelector('.sifat-l2');
    assert((await p.locator('.sifat-l2-item').count()) === 4 && (await p.locator('.sifat-l2-item[disabled]').count()) === 1 && (await p.locator('.sifat-l2-item[data-part="yang"]').getAttribute('disabled')) !== null, 'chapter 8: the hub has Level 2 with four parts, «yang» locked until chapter 15');
    assert(/chapter 15/i.test(await p.locator('.sifat-l2-item[data-part="yang"]').innerText()), 'chapter 8: the locked part says it opens at chapter 15');
    await p.locator('.sifat-l2').scrollIntoViewIfNeeded();
    await shot('10-hub-l2-ch8', p);
    await p.goto(BASE + '#/sifat/ms/yang/2');
    await p.waitForSelector('.screen[data-part="yang"] .sifat-explore');
    assert(p.url().endsWith('#/sifat/ms/yang') && (await p.locator('.sifat-level-pick').count()) === 0, 'chapter 8: «yang» Level 2 falls back to Level 1 (no level choice for it yet)');
    // Level 1 → Level 2 from the part screen.
    await p.goto(BASE + '#/sifat/ms/warna');
    await p.waitForSelector('.sifat-level-pick');
    await p.locator('.sifat-level-btn[data-level="2"]').click();
    await p.waitForSelector('.sifat-level2 .sifat-explore');
    assert(p.url().endsWith('#/sifat/ms/warna/2'), 'chapter 8: the level choice opens #/sifat/ms/warna/2');
    const START8 = { warna: 'Baju ini biru.', saiz: 'Payung ini besar.', susunan: 'Payung hitam ini besar.' };
    for (const [k, part] of ['warna', 'saiz', 'susunan'].entries()) {
      const tag = `1${k + 1}-l2-${part}-ch8`;
      await p.goto(BASE + `#/sifat/ms/${part}/2`);
      await p.waitForSelector('.sifat-level2 .sifat-explore');
      const rf = p.locator('.sifat-readfirst2');
      const rows = await rf.locator('.rf-row').count();
      assert(rows >= 2 && (await rf.locator('.rf-row .sf-pic').count()) >= rows, `${tag}: the Level 2 Read-first card has ${rows} rows with pictures`);
      const chips = await rf.locator('.rf-chip').allInnerTexts();
      assert(chips.length === rows && chips.every((x) => x === 'Bab 8'), `${tag}: every row is marked «Bab 8» (${chips.join(' ')})`);
      assert((await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === START8[part], `${tag}: the explorer starts on «${START8[part]}»`);
      assert((await p.locator('.sifat-bab-line').innerText()) === 'Bab 8', `${tag}: the explorer marks its picture «Bab 8»`);
      if (part === 'susunan') {
        assert((await rf.locator('.rf-wrong s').allInnerTexts()).includes('Hitam payung ini besar.'), `${tag}: the colour-first order is crossed out`);
        assert((await p.locator('.sifat-mode-wear').count()) === 0, `${tag}: no «memakai» mode before chapter 15`);
        await p.locator('.sifat-mode-combo').click();
        assert((await p.locator('.sifat-stage .sf-pic[data-kind="combo"]').count()) === 1, `${tag}: colour + size draws two of a thing in two colours`);
      }
      if (part === 'warna') assert((await p.locator('.sifat-mode-shade').count()) === 0, `${tag}: no shades before chapter 15`);
      if (part === 'saiz') {
        const pairs = await p.locator('.sifat-pair').allInnerTexts();
        assert(pairs.length === 4 && !pairs.some((x) => /tua|gemuk|tinggi/.test(x)), `${tag}: the chapter 8 pairs only (${pairs.join(' · ')})`);
        await p.locator('.sifat-pair', { hasText: 'mahal / murah' }).click();
        assert((await p.locator('.sifat-ask b').innerText()).startsWith('Berapa harga'), `${tag}: price tags ask «Berapa harga …?»`);
      }
      await collect2(p, 8);
      await shot(`${tag}-readfirst`, p);
      await p.locator('.sifat-explore').scrollIntoViewIfNeeded();
      await shot(`${tag}-explore`, p);
      const chs = await playL2(p, part, 8, tag);
      assert(chs.every((x) => x === 8), `${tag}: every question is a chapter 8 item (${chs.join(' ')})`);
    }
    let s = await readState(p);
    for (let k = 0; k < 20 && !s.sifat2?.ms?.susunan; k++) { await p.waitForTimeout(150); s = await readState(p); }
    for (const part of ['warna', 'saiz', 'susunan']) assert(s.sifat2?.ms?.[part]?.plays === 1 && s.sifat2.ms[part].best === 7, `state.sifat2.ms.${part} recorded`);
    assert(!s.sifat?.ms?.warna, 'a Level 2 round does not touch the Level 1 record');
    const m2 = (s.mistakes?.log ?? []).filter((e) => e.game === 'sifat');
    assert(m2.length === 3 && m2.every((e) => /^sifat:ms2:(warna|saiz|susunan):/.test(e.id)), `Level 2 mistakes have their own IDs (${m2.map((e) => e.id).join(' | ')})`);
    // Sedia Kelas chapter 8 opens Level 2.
    await p.goto(BASE + '#/sedia/8');
    await p.waitForSelector('.sifat-drill-btn2');
    await p.locator('.sifat-drill-btn2').scrollIntoViewIfNeeded();
    await shot('14-sedia-c08-button', p);
    await p.locator('.sifat-drill-btn2').click();
    await p.waitForSelector('.sifat-level2');
    assert(p.url().endsWith('#/sifat/ms/warna/2'), 'the chapter 8 button opens #/sifat/ms/warna/2');
    await c.close();
  }

  // Chapter 15 (Japanese interface).
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, learnerAt(15, 'ja'));
    await p.goto(BASE + '#/sifat/ms');
    await p.waitForSelector('.sifat-l2');
    assert((await p.locator('.sifat-l2-item').count()) === 4 && (await p.locator('.sifat-l2-item[disabled]').count()) === 0, 'chapter 15: all four Level 2 parts are open');
    await p.locator('.sifat-l2').scrollIntoViewIfNeeded();
    await shot('15-hub-l2-ch15', p);
    for (const [k, part] of ['warna', 'saiz', 'susunan', 'yang'].entries()) {
      const tag = `1${6 + k}-l2-${part}-ch15`;
      await p.goto(BASE + `#/sifat/ms/${part}/2`);
      await p.waitForSelector('.sifat-level2 .sifat-explore');
      const chips = await p.locator('.sifat-readfirst2 .rf-chip').allInnerTexts();
      assert(chips.includes('Bab 15') && (part === 'yang' ? chips.every((x) => x === 'Bab 15') : chips.includes('Bab 8')), `${tag}: Read-first rows marked by chapter (${chips.join(' ')})`);
      if (part === 'warna') {
        await p.locator('.sifat-mode-shade').click();
        assert((await p.locator('.sifat-stage .sf-pic[data-kind="shade"]').count()) === 1 && (await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === 'Baju ini biru gelap.', `${tag}: shades: «Baju ini biru gelap.»`);
        await p.locator('.sifat-mode-lost').click();
        assert((await p.locator('.sifat-stage .sf-pic[data-kind="lost"]').count()) === 1 && /berwarna hitam dan ada tali panjang/.test(await p.locator('.sifat-explore .nm-reading-main b').first().innerText()), `${tag}: a lost thing by colour and feature`);
      } else if (part === 'saiz') {
        await p.locator('.sifat-pair', { hasText: 'gemuk / kurus' }).click();
        assert((await p.locator('.sifat-note').getAttribute('data-note')) === 'sifat.note.gemuk' && (await p.locator('.sifat-ask').count()) === 0, `${tag}: «gemuk» is a picture only, with its note and no question`);
        await p.locator('.sifat-pair', { hasText: 'tua / muda' }).click();
        assert((await p.locator('.sifat-ask b').innerText()) === 'Lelaki ini tua atau muda?', `${tag}: «Lelaki ini tua atau muda?»`);
      } else if (part === 'susunan') {
        await p.locator('.sifat-mode-wear').click();
        assert((await p.locator('.sifat-stage .sf-pic[data-kind="person"]').count()) === 1 && (await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === 'Dia memakai baju biru.', `${tag}: «Dia memakai baju biru.»`);
        await p.locator('.sifat-glass').nth(1).click();
        assert((await p.locator('.sifat-also li').allInnerTexts()).some((x) => x.startsWith('Dia memakai cermin mata.')), `${tag}: glasses on: «Dia memakai cermin mata.»`);
      } else {
        assert((await p.locator('.sifat-explore .nm-reading-main b').first().innerText()) === 'Beg yang ada zip.', `${tag}: the explorer starts on «Beg yang ada zip.»`);
        assert((await p.locator('.sifat-ask b').first().innerText()) === 'Yang mana satu? Yang ada zip atau yang tidak ada zip?', `${tag}: the Guru question «Yang mana satu? …»`);
        assert((await p.locator('.sifat-stage .sf-pic[data-kind="pick2"]').count()) === 1, `${tag}: two bags, one ticked`);
      }
      await collect2(p, 15);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag}: nothing is wider than the phone (long «yang» sets wrap)`);
      await shot(`${tag}-readfirst`, p);
      await p.locator('.sifat-explore').scrollIntoViewIfNeeded();
      await shot(`${tag}-explore`, p);
      const chs = await playL2(p, part, 15, tag);
      const n15 = chs.filter((x) => x === 15).length;
      assert(n15 === (part === 'yang' ? 8 : 4), `${tag}: ${n15} of 8 are chapter 15 items (${chs.join(' ')})`);
    }
    await p.goto(BASE + '#/sedia/15');
    await p.waitForSelector('.sifat-drill-btn2');
    await p.locator('.sifat-drill-btn2').click();
    await p.waitForSelector('.sifat-level2');
    assert(p.url().endsWith('#/sifat/ms/yang/2'), 'the chapter 15 button opens #/sifat/ms/yang/2');
    await c.close();
  }
  {
    const bad8 = [...seen2[8]].filter((t) => BANNED2.test(t) || LATE15.test(t));
    assert(bad8.length === 0, `chapter 8: no Indonesian or chapter 15 words in ${seen2[8].size} Malay strings${bad8.length ? ': ' + bad8.join(' | ') : ''}`);
    const bad15 = [...seen2[15]].filter((t) => BANNED2.test(t) || (/\bgemuk\b/.test(t) && /\bawak\b/i.test(t)));
    assert(bad15.length === 0, `chapter 15: no Indonesian words and no «gemuk» said to «awak» in ${seen2[15].size} Malay strings${bad15.length ? ': ' + bad15.join(' | ') : ''}`);
  }

  // Every Level 2 picture type, light and dark (a chapter 15 learner's explorer stage).
  for (const theme of ['light', 'dark']) {
    const c = await browser.newContext({ ...devices['Pixel 7'], colorScheme: theme });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, learnerAt(15, 'en', { theme }));
    const stage = (name) => p.locator('.sifat-stage .sf-pic').screenshot({ path: path.join(OUT, `pic2-${name}-${theme}.png`) });
    await p.goto(BASE + '#/sifat/ms/warna/2');
    await p.waitForSelector('.sifat-stage .sf-pic');
    for (const noun of ['baju', 'kasut', 'buku', 'payung', 'pen', 'beg', 'dompet', 'meja']) {
      await p.locator('.sifat-noun', { hasText: new RegExp(`^${noun}$`) }).click();
      await stage(`colour-${noun}`);
    }
    await p.locator('.sifat-mode-shade').click();
    for (const noun of ['baju', 'beg']) for (const base of ['biru', 'hijau']) {
      await p.locator('.sifat-noun', { hasText: new RegExp(`^${noun}$`) }).click();
      await p.locator('.sifat-base', { hasText: base }).click();
      await stage(`shade-${noun}-${base}`);
    }
    await p.locator('.sifat-mode-lost').click();
    for (const noun of ['beg', 'dompet']) {
      await p.locator('.sifat-noun', { hasText: new RegExp(`^${noun}$`) }).click();
      const feats = await p.locator('.sifat-feature').allInnerTexts();
      for (let k = 0; k < feats.length; k++) {
        await p.locator('.sifat-feature').nth(k).click();
        await stage(`lost-${noun}-${feats[k].trim().replace(/\s+/g, '-')}`);
      }
    }
    if (theme === 'light') await shot('pic2-phone-warna-light', p);
    await p.goto(BASE + '#/sifat/ms/saiz/2');
    await p.waitForSelector('.sifat-stage .sf-pic');
    const n = await p.locator('.sifat-pair').count();
    for (let k = 0; k < n; k++) {
      await p.locator('.sifat-pair').nth(k).click();
      const id = (await p.locator('.sifat-stage .sf-pic').getAttribute('data-shown')).match(/"pair":"([a-z0-9]+)"/)[1];
      await stage(`pair-${id}`);
    }
    // 9 Dec: the noun «kotak» on the chapter 15 big / small pair.
    await p.locator('.sifat-pair', { hasText: 'kotak' }).click();
    await p.locator('.sifat-noun', { hasText: /^kotak$/ }).click();
    await stage('pair-besar15-kotak');
    await p.goto(BASE + '#/sifat/ms/susunan/2');
    await p.waitForSelector('.sifat-stage .sf-pic');
    await p.locator('.sifat-mode-combo').click();
    for (let k = 0; k < 4; k++) {
      await p.locator('.sifat-set').nth(k * 2).click();
      await stage(`combo-${k + 1}`);
    }
    await p.locator('.sifat-mode-wear').click();
    await stage('person-lelaki');
    await p.locator('.sifat-sex', { hasText: 'perempuan' }).click();
    await p.locator('.sifat-glass').nth(1).click();
    await stage('person-perempuan-glasses');
    await p.locator('.sifat-stripes').click();
    await stage('person-perempuan-stripes');
    // 9 Dec: trousers, a hat and either hair length (Kelas c15 cards seluar, topi, rambut).
    await p.locator('.sifat-shirts .sifat-colour').first().click();
    await p.locator('.sifat-trousers .sifat-colour', { hasText: 'hitam' }).first().click();
    await p.locator('.sifat-hats .sifat-colour', { hasText: 'merah' }).first().click();
    await stage('person-perempuan-hat-trousers');
    await p.locator('.sifat-hairlen', { hasText: 'pendek' }).click();
    await stage('person-perempuan-hair-short');
    await p.locator('.sifat-sex', { hasText: 'lelaki' }).click();
    await p.locator('.sifat-hairlen', { hasText: 'panjang' }).click();
    await stage('person-lelaki-hair-long');
    if (theme === 'light') await shot('pic2-phone-susunan-light', p);
    await p.goto(BASE + '#/sifat/ms/yang/2');
    await p.waitForSelector('.sifat-stage .sf-pic');
    const sets = await p.locator('.sifat-set').count();
    for (let k = 0; k < sets; k++) {
      await p.locator('.sifat-set').nth(k).click();
      await stage(`pick2-${k + 1}`);
    }
    await c.close();
  }

  // Every picture type, light and dark, on a phone (the explorer's stage, with its words and colour names).
  for (const theme of ['light', 'dark']) {
    const c = await browser.newContext({ ...devices['Pixel 7'], colorScheme: theme });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, freshState('en', { theme }));
    const stage = (name) => p.locator('.sifat-stage .sf-pic').screenshot({ path: path.join(OUT, `pic-${name}-${theme}.png`) });
    await p.goto(BASE + '#/sifat/ms/warna');
    await p.waitForSelector('.sifat-stage .sf-pic');
    await stage('colour-rumah');
    for (const noun of ['kad', 'jam', 'epal', 'pisang', 'mangga', 'nasi']) {
      await p.locator('.sifat-noun', { hasText: new RegExp(`^${noun}$`) }).click();
      await stage(`colour-${noun}`);
    }
    if (theme === 'light') await shot('pic-phone-warna-light', p);
    // The colour name under a swatch follows the interface language: Japanese here (ja_review pending), English above.
    {
      const cj = await browser.newContext({ ...devices['Pixel 7'], colorScheme: theme });
      const pj = await cj.newPage();
      pj.on('pageerror', (e) => errors.push(e.message));
      await seed(pj, freshState('ja', { theme }));
      await pj.goto(BASE + '#/sifat/ms/warna');
      await pj.waitForSelector('.sifat-stage .sf-pic');
      assert((await pj.locator('.sifat-stage .sf-name').first().textContent()) === '赤', `${theme}: the Japanese interface writes 赤 under a red swatch`);
      await pj.locator('.sifat-stage .sf-pic').screenshot({ path: path.join(OUT, `pic-colour-rumah-ja-${theme}.png`) });
      await pj.locator('.sifat-noun', { hasText: /^pisang$/ }).click();
      await pj.locator('.sifat-colour', { hasText: 'kuning' }).click();
      assert((await pj.locator('.sifat-stage .sf-name').first().textContent()) === '黄色', `${theme}: 黄色 under a yellow swatch`);
      await pj.locator('.sifat-stage .sf-pic').screenshot({ path: path.join(OUT, `pic-colour-pisang-ja-${theme}.png`) });
      await cj.close();
    }
    await p.goto(BASE + '#/sifat/ms/saiz');
    await p.waitForSelector('.sifat-stage .sf-pic');
    const pairs = await p.locator('.sifat-pair').allInnerTexts();
    for (let k = 0; k < pairs.length; k++) {
      await p.locator('.sifat-pair').nth(k).click();
      await stage(`pair-${pairs[k].replace(/\s*\/\s*/, '-')}`);
      // Thick and thin: two slices of bread seen from the side, with a crust, not two bars.
      if (/^tebal/.test(pairs[k].trim())) assert((await p.locator('.sifat-stage .sf-slice').count()) === 2 && (await p.locator('.sifat-stage .sf-slice[data-depth]').count()) === 2, `${theme}: tebal / nipis draws two slices of bread`);
    }
    await p.goto(BASE + '#/sifat/ms/tidak');
    await p.waitForSelector('.sifat-stage .sf-pic');
    await p.locator('.sifat-mode-bukan').click();
    await stage('thing-mangga');
    await p.goto(BASE + '#/sifat/ms/yang');
    await p.waitForSelector('.sifat-stage .sf-pic');
    const sets = await p.locator('.sifat-set').count();
    for (let k = 0; k < sets; k++) {
      await p.locator('.sifat-set').nth(k).click();
      await stage(`choice-${k + 1}`);
    }
    await p.goto(BASE + '#/sifat/ms/rasa');
    await p.waitForSelector('.sifat-stage .sf-pic');
    for (const food of ['kopi', 'teh', 'mangga', 'epal', 'mi']) {
      await p.locator('.sifat-noun', { hasText: new RegExp(`^${food}$`) }).click();
      const tastes = await p.locator('.sifat-taste').allInnerTexts();
      for (let k = 0; k < tastes.length; k++) {
        await p.locator('.sifat-taste').nth(k).click();
        await stage(`taste-${food}-${tastes[k].trim()}`);
      }
    }
    await p.locator('.sifat-mode-temp').click();
    for (const noun of ['kopi', 'teh', 'air']) {
      await p.locator('.sifat-noun', { hasText: new RegExp(`^${noun}$`) }).click();
      for (const t of ['panas', 'sejuk']) {
        await p.locator('.sifat-temp', { hasText: t }).click();
        await stage(`temp-${noun}-${t}`);
      }
    }
    await shot(`pic-phone-rasa-${theme}`, p);
    await p.goto(BASE + '#/sifat/ms/perasaan');
    await p.waitForSelector('.sifat-stage .sf-pic');
    const feels = await p.locator('.sifat-feel').allInnerTexts();
    for (let k = 0; k < feels.length; k++) {
      await p.locator('.sifat-feel').nth(k).click();
      await stage(`face-${feels[k].trim()}`);
      // Tired is not bored and not ill: «zzz», no clock, no thermometer, no sweat drops.
      if (feels[k].trim() === 'penat') assert((await p.locator('.sifat-stage .sf-zzz').count()) === 3, `${theme}: the tired face has its yawn and «zzz»`);
    }
    await p.locator('.sifat-feel', { hasText: /^penat$/ }).click();
    await p.locator('.sifat-who', { hasText: 'dia' }).click();
    await stage('face-dia-penat');
    await p.locator('.sifat-who', { hasText: 'saya' }).click();
    await p.locator('.sifat-mode-day').click();
    await stage('temp-hari-ini-panas');
    await shot(`pic-phone-perasaan-${theme}`, p);
    // Chapter 6: «Yang mana?» (two or three of a thing, one ticked): every set, with the first one ticked.
    {
      const c6 = await browser.newContext({ ...devices['Pixel 7'], colorScheme: theme });
      const q6 = await c6.newPage();
      q6.on('pageerror', (e) => errors.push(e.message));
      await seed(q6, { ...freshState('en', { theme }), srs: { 'ms-c06-001': { ease: 2.5, interval: 1, reps: 1, due: Date.now() + 864e5, lapses: 0 } } });
      await q6.goto(BASE + '#/sifat/ms/yang');
      await q6.waitForSelector('.sifat-stage .sf-pic');
      await q6.locator('.sifat-mode-mana').click();
      const n6 = await q6.locator('.sifat-set').count();
      for (let k = 0; k < n6; k++) {
        await q6.locator('.sifat-set').nth(k).click();
        await q6.locator('.sifat-stage .sf-pic').screenshot({ path: path.join(OUT, `pic-which-${k + 1}-${theme}.png`) });
      }
      await c6.close();
    }
    // The swatch on its own: a «Warna apa?» reply.
    await c.addInitScript(seededRandom);
    let swatch = false;
    for (let r = 0; r < 12 && !swatch; r++) {
      await p.goto(BASE + '#/sifat/ms');
      await p.waitForSelector('.sifat-part-item');
      await p.goto(BASE + '#/sifat/ms/warna');
      await p.waitForSelector('.sifat-play');
      await p.locator('.sifat-play').click();
      for (let q = 0; q < 8 && !swatch; q++) {
        await p.waitForSelector('.sifat-round');
        if ((await p.locator('.kala-cue .sf-pic[data-kind="swatch"]').count()) === 1) {
          await p.locator('.kala-cue .sf-pic').screenshot({ path: path.join(OUT, `pic-swatch-${theme}.png`) });
          swatch = true;
          break;
        }
        if ((await p.locator('.nm-builder').count()) === 1) {
          await p.locator('.nm-bank .tile').first().click();
          await p.locator('.nm-check').click();
        } else await p.locator('.sifat-opt').first().click();
        await p.locator('.nm-next').click();
      }
    }
    assert(swatch, `${theme}: a «Warna apa?» swatch was photographed`);
    await c.close();
  }

  // The teacher view: the 🎨 tab, each part's explorer, a question and its answer (nothing is saved).
  for (const [tname, settings, w, hgt] of [['kancil-light', { palette: 'kancil', theme: 'light' }, 1280, 720], ['rebel-dark', { palette: 'rebel', theme: 'dark' }, 1280, 720]]) {
    const p = await browser.newPage({ viewport: { width: w, height: hgt }, colorScheme: settings.theme });
    await p.addInitScript(seededRandom);
    p.on('pageerror', (e) => errors.push(e.message));
    const tag = `teacher-${w}x${hgt}-${tname}`;
    // A learner whose saved state already has every record (as the app writes it), so a class run has nothing to add.
    await seed(p, { ...freshState('en', settings), lines: {}, dialogues: {}, scores: { bestSession: 0, bestCombo: 0, fastestMs: null, total: 0, lajuBest: 0, lajuPlays: 0 }, mistakes: { log: [], counts: {} }, nombor: {}, kala: {}, banding: {}, sambung: {}, sifat: {}, sifat2: {}, kala2: {}, sambung2: {}, banding2: {} }, { on: true, translations: false, lajuTimer: false, autoplay: false });
    await p.waitForSelector('.launcher');
    const before = canon(await readState(p));
    await p.click('[data-tab=sifat]');
    assert((await p.$$('.launch-item')).length === 7, `${tag}: the 🎨 tab lists the seven parts`);
    await p.click('.launch-item >> nth=0');
    const acts = await p.$$eval('.launch-act', (els) => els.map((e) => e.getAttribute('data-act')));
    assert(acts.join(' ') === 'explore sifat', `${tag}: a 🎨 part offers the explorer and a round (${acts.join(' ')})`);
    await p.screenshot({ path: path.join(OUT, `${tag}-01-launcher.png`) });
    for (let k = 0; k < PARTS.length; k++) {
      await p.click('[data-tab=sifat]');
      await p.click(`.launch-item >> nth=${k}`);
      await p.click('[data-act=explore]');
      await p.click('.launch-start');
      await p.waitForSelector('.class-run[data-kind=fexplore] .sf-pic');
      await p.screenshot({ path: path.join(OUT, `${tag}-02-explore-${PARTS[k]}.png`) });
      await p.click('.cl-exit');
      await p.waitForSelector('.launcher');
    }
    // The «yang» explorer on a teacher's device shows «Yang mana?» (all chapters are open), labelled «Bab 6».
    await p.click('[data-tab=sifat]');
    await p.click('.launch-item >> nth=4');
    await p.click('[data-act=explore]');
    await p.click('.launch-start');
    await p.waitForSelector('.class-run[data-kind=fexplore] .sf-pic');
    await p.click('.sifat-mode-mana');
    assert((await p.locator('.cl-explore .sifat-bab-line').count()) === 1, `${tag}: the class explorer labels «Yang mana?» as «Bab 6»`);
    await p.screenshot({ path: path.join(OUT, `${tag}-02-explore-yang-mana.png`) });
    await p.click('.cl-exit');
    await p.waitForSelector('.launcher');
    // A class round of «yang» holds three «Bab 6» questions, each labelled.
    await p.click('[data-tab=sifat]');
    await p.click('.launch-item >> nth=4');
    await p.click('[data-act=sifat]');
    await p.click('.launch-start');
    let bab = 0;
    for (let i = 0; i < 8; i++) {
      await p.waitForSelector('.class-run[data-kind=fq]');
      const isBab = (await p.locator('.cl-fq .sifat-bab').count()) === 1;
      if (isBab) {
        bab++;
        const dir = await p.getAttribute('.cl-fq', 'data-dir');
        if (bab === 1) await p.screenshot({ path: path.join(OUT, `${tag}-03-question-yang-mana-${dir}.png`) });
      }
      await p.keyboard.press('r');
      await p.keyboard.press('ArrowRight');
    }
    assert(bab === 3, `${tag}: three «Bab 6» questions in a class round of «yang» (${bab})`);
    await p.click('.cl-done .btn:not(.btn-primary)');
    await p.waitForSelector('.launcher');
    await p.click('[data-tab=sifat]');
    await p.click('.launch-item >> nth=1');
    await p.click('[data-act=sifat]');
    await p.click('.launch-start');
    await p.waitForSelector('.class-run[data-kind=fq]');
    for (let i = 0; i < 8; i++) {
      await p.waitForSelector('.class-run[data-kind=fq]');
      const dir = await p.getAttribute('.cl-fq', 'data-dir');
      if (i < 3) await p.screenshot({ path: path.join(OUT, `${tag}-03-question-${i + 1}-${dir}.png`) });
      if (dir === 'build') {
        const nTiles = (await p.$$('.cl-bank .cl-tile')).length;
        for (let k = 0; k < nTiles; k++) await p.keyboard.press('1');
      } else await p.keyboard.press('2');
      await p.keyboard.press('r');
      assert(!!(await p.$('.cl-kq-answer .kala-meaning')), `${tag} slide ${i + 1} (${dir}): R reveals the answer`);
      if (i < 3) await p.screenshot({ path: path.join(OUT, `${tag}-04-revealed-${i + 1}-${dir}.png`) });
      await p.keyboard.press('ArrowRight');
    }
    assert(!!(await p.$('.cl-done')), `${tag}: the 🎨 round ends`);
    await p.click('.cl-done .btn:not(.btn-primary)');
    await p.waitForSelector('.launcher');
    // Level 2 in class: the level choice on the 🎨 tab lists the four Level 2 parts; their explorers are the chapter 15 ones and a
    // class round labels every question «Bab 8» or «Bab 15».
    await p.click('[data-tab=sifat]');
    await p.click('.sifat-launch-level [data-level="2"]');
    assert((await p.$$('.launch-item')).length === 4, `${tag}: Level 2 lists four parts`);
    await p.click('.launch-item >> nth=0');
    assert(/Level 2/.test(await p.locator('.launch-src').innerText()), `${tag}: the source names Level 2`);
    await p.screenshot({ path: path.join(OUT, `${tag}-05-launcher-l2.png`) });
    for (const [k, part] of ['warna', 'saiz', 'susunan', 'yang'].entries()) {
      await p.click('[data-tab=sifat]');
      await p.click(`.launch-item >> nth=${k}`);
      await p.click('[data-act=explore]');
      await p.click('.launch-start');
      await p.waitForSelector('.class-run[data-kind=fexplore] .sf-pic');
      assert((await p.locator('.cl-explore[data-level="15"] .sifat-bab-line').count()) === 1, `${tag}: the Level 2 ${part} explorer marks its chapter`);
      await p.screenshot({ path: path.join(OUT, `${tag}-06-explore-l2-${part}.png`) });
      await p.click('.cl-exit');
      await p.waitForSelector('.launcher');
    }
    for (const [k, part] of [[0, 'warna'], [3, 'yang']]) {
      await p.click('[data-tab=sifat]');
      await p.click(`.launch-item >> nth=${k}`);
      await p.click('[data-act=sifat]');
      await p.click('.launch-start');
      const labels = [];
      for (let i = 0; i < 8; i++) {
        await p.waitForSelector('.class-run[data-kind=fq]');
        labels.push(await p.locator('.cl-fq .sifat-bab').innerText());
        if (i === 0) await p.screenshot({ path: path.join(OUT, `${tag}-07-question-l2-${part}.png`) });
        await p.keyboard.press('r');
        if (i === 0) await p.screenshot({ path: path.join(OUT, `${tag}-08-revealed-l2-${part}.png`) });
        await p.keyboard.press('ArrowRight');
      }
      const n15 = labels.filter((x) => x === 'Bab 15').length;
      assert(labels.every((x) => x === 'Bab 8' || x === 'Bab 15') && n15 === (part === 'yang' ? 8 : 4), `${tag}: a Level 2 class round of ${part} labels each question (${labels.join(' ')})`);
      await p.click('.cl-done .btn:not(.btn-primary)');
      await p.waitForSelector('.launcher');
    }
    await p.click('[data-tab=sifat]');
    await p.click('.sifat-launch-level [data-level="1"]');
    assert((await p.$$('.launch-item')).length === 7, `${tag}: back to Level 1, seven parts`);
    await p.waitForTimeout(300);
    const after = canon(await readState(p));
    assert(after === before, `${tag}: the class run leaves the saved state as before (same keys and values)`);
    await p.close();
  }

  // Pelangi (#/sifat/ms/pelangi), the rainbow colour slider beside the colours part: opened from the hub and from the part, moved by
  // mouse, touch and keyboard, every colour named; a chapter 5 learner has no shade words, a chapter 15 learner does; nothing saved.
  {
    const open = async (state, opts = {}) => {
      const c = await browser.newContext({ ...devices['Pixel 7'], ...opts });
      const p = await c.newPage();
      p.on('pageerror', (e) => errors.push(e.message));
      await seed(p, state);
      return p;
    };
    const p = await open(learnerAt(5, 'en'));
    await p.goto(BASE + '#/sifat/ms/warna');
    await p.waitForSelector('.pl-hub-item');
    assert((await p.locator('.sifat-explore .sifat-colour').count()) > 0 && (await p.locator('.sifat-play').count()) === 1, 'Pelangi: the colours part keeps its explorer and its round');
    await p.click('.pl-hub-item');
    await p.waitForSelector('.pl-pic');
    assert(p.url().endsWith('#/sifat/ms/pelangi'), 'Pelangi: the colours part links to the slider');
    await p.goto(BASE + '#/sifat/ms');
    await p.waitForSelector('.pl-hub-item');
    const before = canon(await readState(p));
    await p.click('.pl-hub-item');
    await p.waitForSelector('.pl-pic');
    const name = () => p.locator('.pl-name').innerText();
    assert((await name()) === 'merah', 'Pelangi: it starts at merah');
    // Mouse: drag along the whole rainbow.
    const box = await p.locator('.pl-hue').boundingBox();
    const y = box.y + box.height / 2;
    const xAt = (k) => box.x + 17 + (box.width - 34) * k;
    await p.mouse.move(xAt(0), y);
    await p.mouse.down();
    const seen = [];
    for (let k = 0; k <= 60; k++) {
      await p.mouse.move(xAt(k / 60), y);
      const n = await name();
      if (seen[seen.length - 1] !== n) seen.push(n);
    }
    await p.mouse.up();
    assert(seen.join(',') === 'merah,oren,kuning,hijau,firus,biru,indigo,ungu,merah jambu,kelabu', `Pelangi: dragging names each colour in order (${seen.join(', ')})`);
    // Touch: a tap on the bar.
    await p.touchscreen.tap(xAt(5 / 9), y);
    await p.waitForFunction(() => document.querySelector('.pl-name').textContent === 'biru');
    assert((await p.locator('.pl-sentence [lang="ms"]').innerText()) === 'Kad ini biru.', 'Pelangi: a tap on the bar moves it, and the sentence follows');
    // Keyboard: arrows, Home and End; a screen reader hears the Malay name.
    await p.focus('.pl-hue');
    await p.keyboard.press('Home');
    assert((await name()) === 'merah', 'Pelangi: Home goes to merah');
    for (let k = 0; k < 10; k++) await p.keyboard.press('ArrowRight');
    assert((await name()) === 'oren' && (await p.getAttribute('.pl-hue', 'aria-valuetext')) === 'oren', 'Pelangi: the arrows move it, and the slider\'s value is the Malay name');
    assert((await p.locator('.pl-also').innerText()).includes('jingga'), 'Pelangi: oren shows its other form, jingga');
    await shot('pelangi-oren', p, { fullPage: true });
    await p.focus('.pl-shade');
    await p.keyboard.press('End');
    assert((await name()) === 'hitam', 'Pelangi: the dark end is hitam');
    await p.keyboard.press('Home');
    assert((await name()) === 'putih', 'Pelangi: the light end is putih');
    // The buttons: each lands on its own colour; no shade word at chapter 5.
    for (const b of await p.locator('.pl-jump').all()) {
      const want = await b.locator('[lang="ms"]').innerText();
      await b.click();
      assert((await name()) === want && (await b.getAttribute('aria-pressed')) === 'true', `Pelangi: the button goes to ${want}`);
    }
    await p.click('.pl-jump[data-colour="firus"]');
    assert(await p.locator('.pl-extra').isVisible(), 'Pelangi: firus is marked as an extra word');
    await p.click('.pl-jump[data-colour="biru"]');
    assert(!(await p.locator('.pl-extra').isVisible()), 'Pelangi: biru is not');
    await p.focus('.pl-shade');
    for (let k = 0; k < 15; k++) await p.keyboard.press('ArrowRight');
    assert((await name()) === 'biru', 'Pelangi: at chapter 5 a dark blue is still biru');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'Pelangi: nothing wider than the phone');
    await p.waitForTimeout(300);
    assert(canon(await readState(p)) === before, 'Pelangi: the slider leaves the saved state as before');
    await p.context().close();

    const q = await open(learnerAt(15, 'ja', { theme: 'dark' }));
    await q.goto(BASE + '#/sifat/ms/pelangi');
    await q.waitForSelector('.pl-pic');
    await q.click('.pl-jump[data-colour="biru"]');
    await q.focus('.pl-shade');
    for (let k = 0; k < 15; k++) await q.keyboard.press('ArrowRight');
    assert((await q.locator('.pl-name').innerText()) === 'biru gelap' && (await q.locator('.pl-also').innerText()).includes('biru tua'), 'Pelangi: from chapter 15, biru gelap (also biru tua)');
    await shot('pelangi-gelap-ja-dark', q, { fullPage: true });
    await q.context().close();
  }

  // A·B·C (#/sifat/ms/abc): plain → lebih → sama → paling → ter-. A chapter 5 learner opens step A only; a chapter 6 learner
  // plays a round of each step (every answer right, 5 / 5) and the pack writes nothing; a chapter 16 learner sees the chapter 16
  // ter- words on step E's card, linked to Lebih & Paling.
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    await c.addInitScript(seededRandom);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await seed(p, learnerAt(5, 'en'));
    await p.goto(BASE + '#/sifat/ms');
    await p.waitForSelector('.abc-hub');
    await p.locator('.abc-hub button').click();
    await p.waitForSelector('.abc-step-item');
    assert(p.url().endsWith('#/sifat/ms/abc'), 'A·B·C: the hub button opens #/sifat/ms/abc');
    const openSteps = await p.locator('.abc-step-item:not([disabled])').evaluateAll((els) => els.map((e) => e.getAttribute('data-step')));
    assert(openSteps.join('') === 'a', `A·B·C: a chapter 5 learner has step A only (${openSteps.join('')})`);
    await p.goto(BASE + '#/sifat/ms/abc/d');
    await p.waitForSelector('.abc-step-item');
    assert(p.url().endsWith('#/sifat/ms/abc'), 'A·B·C: a locked step\'s link goes back to the pack at chapter 5');
    await c.close();

    const c6 = await browser.newContext({ ...devices['Pixel 7'] });
    await c6.addInitScript(seededRandom);
    const q = await c6.newPage();
    q.on('pageerror', (e) => errors.push(e.message));
    await seed(q, learnerAt(6, 'en'));
    await q.goto(BASE + '#/sifat/ms/abc');
    await q.waitForSelector('.abc-step-item');
    assert((await q.locator('.abc-step-item:not([disabled])').count()) === 5, 'A·B·C: a chapter 6 learner has all five steps');
    const before = canon(await readState(q));
    for (const step of ['a', 'b', 'c', 'd', 'e']) {
      await q.goto(BASE + '#/sifat/ms/abc/' + step);
      await q.waitForSelector(`.abc-card[data-step="${step}"]`);
      assert((await q.locator('.abc-card .abc-slip').count()) >= 2, `A·B·C ${step}: the card shows its slips`);
      await collect(q);
      if (step === 'b') await shot('abc-card-b', q, { fullPage: true });
      await q.click('.abc-play');
      for (let k = 0; k < 5; k++) {
        await q.waitForSelector('.abc-round .nm-options, .abc-round .nm-builder');
        if ((await q.locator('.nm-builder').count()) > 0) {
          const want = (await q.locator('.nm-builder').getAttribute('data-answer')).split(' ');
          for (const w of want) await q.locator('.nm-bank .tile', { hasText: new RegExp('^' + w + '$') }).first().click();
          await q.click('.nm-check');
        } else await q.click('.abc-opt[data-right="true"]');
        await q.waitForSelector('.nm-next');
        await collect(q);
        if (step === 'c' && k === 0) await shot('abc-feedback-c', q, { fullPage: true });
        await q.click('.nm-next');
      }
      await q.waitForSelector('.nm-score');
      assert((await q.locator('.nm-score').innerText()).trim() === '5 of 5 right', `A·B·C ${step}: a round of five, all right`);
    }
    await q.waitForTimeout(300);
    assert(canon(await readState(q)) === before, 'A·B·C: playing the pack leaves the saved state as before');
    await c6.close();

    const c16 = await browser.newContext({ ...devices['Pixel 7'] });
    const r = await c16.newPage();
    r.on('pageerror', (e) => errors.push(e.message));
    await seed(r, learnerAt(16, 'en'));
    await r.goto(BASE + '#/sifat/ms/abc/e');
    await r.waitForSelector('.abc-card[data-step="e"]');
    const t16 = await r.locator('.abc-ter16').innerText();
    assert(['terdekat', 'terjauh', 'tertua', 'termuda'].every((w) => t16.includes(w)) && (await r.locator('.abc-link16').getAttribute('href')) === '#/banding/ms/ter/2', 'A·B·C: at chapter 16 step E lists terdekat, terjauh, tertua, termuda and links to Lebih & Paling Level 2');
    await c16.close();
    const c6e = await browser.newContext({ ...devices['Pixel 7'] });
    const r6 = await c6e.newPage();
    await seed(r6, learnerAt(6, 'en'));
    await r6.goto(BASE + '#/sifat/ms/abc/e');
    await r6.waitForSelector('.abc-card[data-step="e"]');
    assert((await r6.locator('.abc-ter16').count()) === 0, 'A·B·C: at chapter 6 step E shows no chapter 16 words');
    await c6e.close();
  }

  // A first-run deep link: onboarding first, then the link opens (not Home).
  {
    const c = await browser.newContext({ ...devices['Pixel 7'] });
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    await p.goto(BASE + '#/sifat/ms/rasa');
    await p.waitForSelector('.onboarding');
    await p.locator('.lang-pick .btn', { hasText: 'English' }).click();
    for (let k = 0; k < 2; k++) await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "I can't hear it" }).click();
    await p.getByRole('button', { name: 'Next' }).click();
    await p.getByRole('button', { name: "Let's start" }).click();
    await p.waitForSelector('.screen[data-part="rasa"] .sifat-explore');
    assert(p.url().endsWith('#/sifat/ms/rasa'), 'after onboarding a first-run deep link opens its route (#/sifat/ms/rasa)');
    await c.close();
  }
  const bad = [...seenMalay].filter((t) => BANNED.test(t));
  assert(bad.length === 0, `no Indonesian, later-chapter or unlisted words in ${seenMalay.size} Malay strings on screen${bad.length ? ': ' + bad.join(' | ') : ''}`);
  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
