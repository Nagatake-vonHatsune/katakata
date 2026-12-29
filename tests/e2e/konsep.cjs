// End-to-end: the concept ladder screens (#/konsep and #/konsep/<id>) and the «See the whole ladder» links on the four drill hubs.
// Covers: the index of 21 concepts (en, ja, ms interface), two concept pages (tense-aspect, frequency) in each interface language
// (a block per language, rungs A1 to C1, GAP as «not yet», English rungs «level not yet verified»), each kind of pointer line
// (Kata-Kata route, chapter line, ⚡ stage, Hanashishou link with its chip parameters, text-only ladder feature), the hub links,
// an unknown id, and that visiting the screens writes nothing to learner data.
// Phone-size screenshots of the new screens go to docs/konsep/ (or KONSEP_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/konsep.cjs
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.KONSEP_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'konsep');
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

const HS = 'https://hanashishou.vonhatsune.workers.dev/';
const chip = (concept) => `from=katakata&concept=${concept}&back=%23%2Fkonsep%2F${concept}`;
const UI = ['en', 'ja', 'ms'];
// What the page says in each interface language (the strings of i18n/*.json).
const SAY = {
  en: { gap: 'not yet', unverified: 'level not yet verified', chapter4: 'Chapter 4', ms: 'Malay', enName: 'English', draft: false },
  ja: { gap: 'まだありません', unverified: 'レベルは未確認', chapter4: '第4課', ms: 'マレー語', enName: '英語', draft: true },
  ms: { gap: 'belum ada', unverified: 'tahap belum disahkan', chapter4: 'Bab 4', ms: 'Bahasa Melayu', enName: 'Bahasa Inggeris', draft: false },
};
const NAMES = {
  'tense-aspect': { en: 'Tense and aspect', ja: '時制とアスペクト', ms: 'Kala dan aspek' },
  frequency: { en: 'Frequency and routine', ja: '頻度と習慣', ms: 'Kekerapan dan rutin' },
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['Pixel 7'], reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const shot = (n, opts = {}) => page.screenshot({ path: path.join(OUT, n + '.png'), ...opts });
  const block = (lang) => page.locator(`.konsep-block[data-lang="${lang}"]`);
  const rung = (lang, level) => block(lang).locator(`.konsep-rung[data-level="${level}"]`);

  // ---- the index, in each interface language
  for (const ui of UI) {
    await seed(page, freshState(ui));
    await page.waitForSelector('.today');
    const before = await readState(page);
    await page.goto(BASE + '#/konsep');
    await page.waitForSelector('.konsep-item');
    assert((await page.locator('.konsep-item').count()) === 21, `${ui}: the index lists 21 concepts`);
    const names = await page.locator('.konsep-item .li-title').allInnerTexts();
    const first = NAMES['tense-aspect'][ui];
    assert(names[0].includes(first), `${ui}: first concept is «${first}» (${names[0].trim()})`);
    const drafts = await page.locator('.konsep-item .konsep-draft').count();
    assert(drafts === (SAY[ui].draft ? 21 : 0), `${ui}: Japanese names are marked as drafts only in the Japanese interface (${drafts})`);
    const meta = await page.locator('.konsep-item[data-concept="ms-affixes"] .konsep-meta').innerText();
    assert(meta.includes(SAY[ui].ms) && !meta.includes(SAY[ui].enName), `${ui}: ms-affixes is Malay only (${meta})`);
    if (ui === 'ms') assert((await page.locator('.konsep-note').count()) === 1, 'ms: a note says the names are in English for now');
    if (ui === 'ja') assert((await page.locator('.konsep-note').count()) === 1, 'ja: a note says the Japanese names are drafts');
    await shot(`index-${ui}`, { fullPage: true });
    // A tap opens the concept page.
    await page.locator('.konsep-item[data-concept="linking"]').click();
    await page.waitForSelector('.konsep-block');
    assert(page.url().endsWith('#/konsep/linking'), `${ui}: a tap opens #/konsep/linking`);
    await page.locator('.topbar .icon-btn').first().click();
    await page.waitForSelector('.konsep-item');
    assert(page.url().endsWith('#/konsep'), `${ui}: Back returns to the list`);
    assert(JSON.stringify(await readState(page)) === JSON.stringify(before), `${ui}: visiting the index writes nothing to learner data`);
  }

  // ---- two concept pages, in each interface language
  for (const ui of UI) {
    await seed(page, freshState(ui));
    await page.waitForSelector('.today');
    const before = await readState(page);
    const say = SAY[ui];

    // tense-aspect: pointers of every kind
    await page.goto(BASE + '#/konsep/tense-aspect');
    await page.waitForSelector('.konsep-block');
    assert((await page.locator('.topbar-title').innerText()).includes(NAMES['tense-aspect'][ui]), `${ui}: tense-aspect page is titled «${NAMES['tense-aspect'][ui]}»`);
    assert((await page.locator('.konsep-block').evaluateAll((els) => els.map((e) => e.dataset.lang))).join() === 'ms,en,ja', `${ui}: one block per language (ms, en, ja)`);
    assert((await block('ms').locator('.konsep-block-title').innerText()) === say.ms && (await block('en').locator('.konsep-block-title').innerText()) === say.enName, `${ui}: the blocks are named «${say.ms}» and «${say.enName}»`);
    for (const l of ['ms', 'en']) assert((await block(l).locator('.konsep-rung').count()) === 5, `${ui}: ${l} has rungs A1 to C1`);
    assert((await block('ms').locator('.konsep-level').allInnerTexts()).join() === 'A1,A2,B1,B2,C1', `${ui}: rungs run A1 to C1`);

    // Kata-Kata route as an in-app link
    const drill = rung('ms', 'A1').locator('a[data-kind="app"][href="#/kala/ms/sudah"]');
    assert((await drill.count()) === 1 && (await drill.innerText()).startsWith('⏳ Sudah & Selalu'), `${ui}: ms A1 has an in-app link to #/kala/ms/sudah («${await drill.innerText()}»)`);
    // Guru point and frames: «Chapter N» lines to Sedia Kelas chapter 4; ⚡ stage to its route
    const guru = rung('ms', 'A1').locator('li[data-ptr="g:c04-g06"] a');
    assert((await guru.getAttribute('href')) === '#/sedia/4' && (await guru.innerText()).startsWith(say.chapter4), `${ui}: g:c04-g06 is a «${say.chapter4}» line linking to #/sedia/4 («${await guru.innerText()}»)`);
    const frames = rung('ms', 'A1').locator('li[data-ptr="f:c04-f03..f06"] a');
    assert((await frames.getAttribute('href')) === '#/sedia/4' && (await frames.innerText()).startsWith(say.chapter4), `${ui}: f:c04-f03..f06 is a «${say.chapter4}» line linking to #/sedia/4 («${await frames.innerText()}»)`);
    const stage = rung('ms', 'A1').locator('li[data-ptr="x04"] a');
    assert((await stage.getAttribute('href')) === '#/sedia/4/x' && (await stage.innerText()).includes('⚡'), `${ui}: x04 links to the ⚡ stage #/sedia/4/x («${await stage.innerText()}»)`);
    // Hanashishou's Malay question sets on the upper rungs (Sam, 24 Dec 2026: «Link them»): the link names the set's language
    const set = rung('ms', 'B2').locator('li[data-ptr="focus:ms-change/state@3"] a');
    assert((await set.getAttribute('href')) === `${HS}#/focus/ms-change?mode=3&topic=state&target=ms&${chip('tense-aspect')}`, `${ui}: Malay question set link: ${await set.getAttribute('href')}`);
    // English rungs carry «level not yet verified»; Malay rungs do not
    assert((await block('en').locator('.konsep-unverified').count()) === 5, `${ui}: all five English rungs say «${say.unverified}»`);
    assert((await block('en').locator('.konsep-unverified').first().innerText()) === say.unverified, `${ui}: the chip reads «${say.unverified}»`);
    assert((await block('ms').locator('.konsep-unverified').count()) === 0, `${ui}: Malay rungs carry no level check`);
    // English A1 and A2 link Tenses & Frequency in the app (Sam, 12 Dec 2026)
    const enPast = rung('en', 'A1').locator('a[data-kind="app"][href="#/kala/en/past"]');
    assert((await enPast.count()) === 1 && (await enPast.innerText()).startsWith('⏳ Tenses & Frequency'), `${ui}: English A1 has an in-app link to #/kala/en/past («${await enPast.innerText()}»)`);
    assert((await rung('en', 'A2').locator('a[href="#/kala/en/perfect"]').count()) === 1, `${ui}: English A2 links to #/kala/en/perfect`);

    // Hanashishou links: the right hash route, the chip parameters, a new tab
    const ep = rung('ms', 'B1').locator('li[data-ptr="ep:office/standup_update"] a');
    assert((await ep.getAttribute('href')) === `${HS}#/play/office/standup_update?target=ms&${chip('tense-aspect')}`, `${ui}: ms episode link: ${await ep.getAttribute('href')}`);
    assert((await ep.getAttribute('target')) === '_blank' && /noopener/.test(await ep.getAttribute('rel')), `${ui}: Hanashishou links open in a new tab with noopener`);
    const focus = rung('en', 'B1').locator('li[data-ptr="focus:tenses/pp_ps@2"] a');
    assert((await focus.getAttribute('href')) === `${HS}#/focus/tenses?mode=2&topic=pp_ps&target=en&${chip('tense-aspect')}`, `${ui}: grammar round link: ${await focus.getAttribute('href')}`);
    const lesson = rung('en', 'B1').locator('li[data-ptr="lesson:tenses-lesson"] a');
    assert((await lesson.getAttribute('href')) === `${HS}#/focus/lesson/tenses-lesson?target=en&${chip('tense-aspect')}`, `${ui}: lesson link: ${await lesson.getAttribute('href')}`);
    const talk = rung('en', 'B1').locator('li[data-ptr="talk:intro-company"] a');
    assert((await talk.getAttribute('href')) === `${HS}#/focus/talk/intro-company?target=en&${chip('tense-aspect')}`, `${ui}: talk card link: ${await talk.getAttribute('href')}`);
    // A framework has no route: text, no link
    const fw = rung('ms', 'B1').locator('li[data-ptr="fw:present_past_future"]');
    assert((await fw.locator('a').count()) === 0 && (await fw.innerText()).startsWith('Hanashishou'), `${ui}: the framework is plain text («${(await fw.innerText()).trim()}»)`);
    // Every back parameter on the page passes Hanashishou's allowlist
    const hrefs = await page.locator('a[data-kind="hs"]').evaluateAll((as) => as.map((a) => a.href));
    assert(hrefs.length === 13, `${ui}: thirteen Hanashishou links on the page, one of them Japanese (${hrefs.length})`);
    for (const href of hrefs) {
      const q = new URLSearchParams(href.split('?')[1]);
      assert(/^#\/konsep(\/[A-Za-z0-9_-]{1,40}){1,2}$/.test(q.get('back')) && q.get('from') === 'katakata' && q.get('concept') === 'tense-aspect', `${ui}: ${href.slice(HS.length)}`);
    }
    await shot(`tense-aspect-${ui}`, { fullPage: true });

    // an in-app link goes where it says, and Back comes back to the page
    await drill.click();
    await page.waitForSelector('.screen.kala[data-part="sudah"]');
    assert(page.url().endsWith('#/kala/ms/sudah'), `${ui}: the link opens the Sudah part of Sudah & Selalu (${page.url()})`);
    await page.goBack();
    await page.waitForSelector('.konsep-block');
    await rung('ms', 'A1').locator('li[data-ptr="x04"] a').click();
    await page.waitForSelector('.stretch-screen');
    assert(page.url().endsWith('#/sedia/4/x'), `${ui}: the ⚡ line opens the ⚡ stage of chapter 4`);

    // frequency: English A1 is Tenses & Frequency «How often?»; A2 is a gap, «not yet»
    await page.goto(BASE + '#/konsep/frequency');
    await page.waitForSelector('.konsep-block');
    assert((await page.locator('.topbar-title').innerText()).includes(NAMES.frequency[ui]), `${ui}: frequency page is titled «${NAMES.frequency[ui]}»`);
    const gap = rung('en', 'A2');
    assert((await gap.getAttribute('data-gap')) === 'yes' && (await gap.locator('.konsep-gap').innerText()) === say.gap && (await gap.locator('a').count()) === 0, `${ui}: frequency English A2 is a gap, shown as «${say.gap}»`);
    assert((await rung('en', 'A1').locator('a[href="#/kala/en/often"]').count()) === 1, `${ui}: frequency en A1 links to #/kala/en/often`);
    assert((await block('en').locator('.konsep-unverified').count()) === 5, `${ui}: and each English rung still says «${say.unverified}»`);
    assert((await rung('ms', 'A1').locator('a[href="#/kala/ms/kali"]').count()) === 1, `${ui}: frequency ms A1 links to #/kala/ms/kali`);
    await shot(`frequency-${ui}`, { fullPage: true });

    assert(JSON.stringify(await readState(page)) === JSON.stringify(before), `${ui}: visiting the concept pages writes nothing to learner data`);
  }

  // ---- a Nombor & Masa pointer, a lf: ladder feature (text), an unknown id
  await seed(page, freshState('en'));
  await page.waitForSelector('.today');
  await page.goto(BASE + '#/konsep/time-dates');
  await page.waitForSelector('.konsep-block');
  const hari = rung('ms', 'A1').locator('a[href="#/nombor/hari"]');
  assert((await hari.count()) === 1 && (await hari.innerText()).startsWith('🔢 Nombor & Masa'), `time-dates ms A1 links to Nombor & Masa days («${await hari.innerText()}»)`);
  const lf = rung('ms', 'B1').locator('li[data-ptr="lf:specifies_time"]');
  assert((await lf.locator('a').count()) === 0 && /no page of its own/.test(await lf.innerText()), `a ladder feature is text with a note («${(await lf.innerText()).trim()}»)`);
  await page.goto(BASE + '#/konsep/no-such-concept');
  await page.waitForSelector('.konsep-item');
  assert(page.url().endsWith('#/konsep') && (await page.locator('.konsep-item').count()) === 21, 'an unknown concept id shows the list');

  // ---- the hub links
  for (const [lang, hub, selector, want] of [
    ['en', 'kala/ms', '.kala-part-item', ['tense-aspect', 'frequency', 'time-dates']],
    ['en', 'nombor', '.nm-part-item', ['time-dates', 'numbers-quantity']],
    ['ja', 'banding/ms', '.banding-part-item', ['comparison']],
    ['ms', 'sambung/ms', '.sambung-part-item', ['linking']],
    ['en', 'sifat/ms', '.sifat-part-item', ['comparison', 'describing']], // comparison: the A·B·C pack (12 Dec 2026)
  ]) {
    await seed(page, freshState(lang));
    await page.waitForSelector('.today');
    await page.goto(BASE + '#/' + hub);
    await page.waitForSelector(selector);
    const links = page.locator('.konsep-hub-link a');
    assert((await links.evaluateAll((as) => as.map((a) => a.getAttribute('data-concept')))).join() === want.join(), `${hub} (${lang}): «See the whole ladder» links to ${want.join(', ')}`);
    assert((await page.locator('.konsep-hub-link').innerText()).includes({ en: 'See the whole ladder', ja: 'はしご全体を見る', ms: 'Lihat seluruh tangga' }[lang]), `${hub} (${lang}): the line is in the interface language`);
    if (hub === 'kala/ms' || hub === 'banding/ms') await shot(`hub-${hub.split('/')[0]}-${lang}`, { fullPage: true });
    await links.first().click();
    await page.waitForSelector('.konsep-block');
    assert(page.url().endsWith('#/konsep/' + want[0]), `${hub} (${lang}): the first link opens #/konsep/${want[0]}`);
  }
  // the part screens and the other modes carry no ladder line
  await page.goto(BASE + '#/kala/ms/sudah');
  await page.waitForSelector('.screen.kala[data-part="sudah"]');
  assert((await page.locator('.konsep-hub-link').count()) === 0, 'a drill part screen has no ladder line (the hub does)');

  // ---- dark theme, once (theme variables only)
  await seed(page, freshState('en', { theme: 'dark' }));
  await page.waitForSelector('.today');
  await page.goto(BASE + '#/konsep/tense-aspect');
  await page.waitForSelector('.konsep-block');
  await shot('tense-aspect-en-dark', { fullPage: true });

  console.log(errors.length ? 'PAGE ERRORS:\n' + errors.join('\n') : 'no page errors');
  await browser.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
