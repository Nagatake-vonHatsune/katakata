// End-to-end: the Japanese course (Sam, 23 Dec 2026: «Proceed to address the gaps»). A student starts on Malay and opens the Japanese
// course from the switch (Sam, 29 Dec 2026: «no need teacher mode lock let it be open»). Then every chapter on disk opens with its own title, small kana over the kanji and romaji under a new word;
// the prep session, the dialogue (a wrong reply says why), the reading, every drill step, the class lesson, both booklets, the teacher page
// and the timed test work; progress lands on Japanese cards only; no mark of the source text ever shows. Screenshots at 390×844 go to
// docs/japanese/ (or JAPANESE_SHOT_DIR). Run against a preview server on 4173: node tests/e2e/japanese.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = process.env.JAPANESE_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'japanese');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const pack = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'ja', 'kelas', 'c01.json'), 'utf8'));
const TEACHER = { on: true, translations: false, lajuTimer: false, autoplay: false };
const STUDENT = { ...TEACHER, on: false };

/** Put a learner and the teacher preference in the app's own store. */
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
const readState = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('katakata', 1);
        req.onsuccess = () => {
          const g = req.result.transaction('kv').objectStore('kv').get('state');
          g.onsuccess = () => resolve(g.result);
        };
      }),
  );
const hashIs = (page, h) => page.waitForFunction((x) => location.hash === x, h);
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });

async function seed(page, lang, teacher) {
  await page.goto(BASE);
  const state = {
    schemaVersion: 1,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
    profile: { name: 'Test Learner', onboarded: true, voice: 'none' },
    settings: { lang, theme: 'light', kanaHints: true, backupReminder: false, speechRate: 0.9, palette: 'kancil', textSize: 'm', showPoints: true, nudge: false },
    srs: { 'ms-c01-001': { ease: 2.5, interval: 10, reps: 3, due: Date.now() + 5 * 86400000, lapses: 0 } },
    howToSeen: { kad: true, cari: true, susun: true, reply: true },
  };
  await write(page, state, teacher);
  await page.goto(BASE + '#/');
  await page.reload();
  await page.waitForSelector('.home');
}

/** Everything on screen fits the width of the phone, and no reading mark, tile cut or missing label shows. */
async function clean(page, what) {
  const r = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, text: document.body.innerText }));
  assert(r.over <= 0, `${what}: nothing runs off the side`);
  const bad = r.text.match(/‿|[{}]|undefined|\[object|\b(?:booklet|latihan|silap|lesson|c?guru|ujian)\.[a-z_]+/);
  assert(!bad, `${what}: no mark or missing label (${bad && bad[0]})`);
}

const ROOT = path.join(__dirname, '..', '..');
const read = (kind, n) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ja', kind, `c${String(n).padStart(2, '0')}.json`), 'utf8'));
const CHAPTERS = fs.readdirSync(path.join(ROOT, 'content', 'ja', 'kelas')).map((f) => Number(f.slice(1, 3))).sort((a, b) => a - b);
const LAST = CHAPTERS.at(-1);
const plain = (x) => x.replace(/\{([^{}|]+)\|[^{}|]+\}/g, '$1').replaceAll('‿', '');
/** What an element says without its small kana. */
const said = (loc) =>
  loc.evaluate((el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('rt, rp').forEach((x) => x.remove());
    return c.textContent;
  });

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => {
      throw e;
    });

    await seed(page, 'en', STUDENT);
    assert((await page.$$('.course-switch [data-course="ms"].on')).length === 1, 'a student starts on Malay');
    assert((await page.$$('.course-preview')).length === 0, 'the course switch marks no course as a preview');
    await page.click('.course-switch [data-course="ja"]');
    await hashIs(page, '#/ja');
    await page.waitForSelector('.course-switch [data-course="ja"].on');
    assert((await page.locator('.launcher, .teacher-lessons, .teacher-guru').count()) === 0, 'a student on the Japanese course has no class launcher or teacher menu');
    await clean(page, 'the Japanese Home of a student');
    await shot(page, 'student-en');
    for (const [route, sel] of [['sedia/1', '.chapter-can'], [`sedia/${LAST}`, '.chapter-can'], [`bacaan/${LAST}`, '.bacaan-line-play'], ['latihan/c01/a', '.silap-card'], [`cerita/c${LAST}`, '.cerita-line'], ['ujian', '.screen']]) {
      await page.goto(BASE + '#/ja/' + route);
      await page.waitForSelector(sel);
      await hashIs(page, '#/ja/' + route);
      assert((await page.locator('.course-closed').count()) === 0, `a student opens #/ja/${route}`);
    }

    for (const lang of ['en', 'ms', 'ja']) {
      await seed(page, lang, TEACHER);
      await page.click('.course-switch [data-course="ja"]');
      await hashIs(page, '#/ja');
      await page.waitForSelector('.course-switch [data-course="ja"].on');
      await clean(page, `${lang} Home`);
      await page.locator('.home-head').scrollIntoViewIfNeeded();
      await shot(page, `home-${lang}`);
      await page.goto(BASE + '#/ja/sedia/1');
      await page.waitForSelector('.chapter-can');
      assert((await said(page.locator('.screen'))).includes(plain(pack.title.text)), `${lang}: chapter 1 opens with its Japanese title`);
      assert((await page.locator('ruby rt').count()) > 0, `${lang}: kanji carry small kana`);
      await clean(page, `${lang} chapter 1`);
      await shot(page, `chapter-${lang}`);
    }

    // The prep session to the end; first options, tiles in any order.
    await seed(page, 'en', TEACHER);
    await page.goto(BASE + '#/ja/sedia/1');
    await page.waitForSelector('.chapter-can');
    const malayBefore = JSON.stringify((await readState(page)).srs['ms-c01-001']);
    await page.click('.chapter-can ~ .btn-primary');
    let steps = 0;
    const kinds = new Set();
    const once = async (kind) => {
      if (kinds.has(kind)) return;
      kinds.add(kind);
      await clean(page, `prep: ${kind}`);
      await shot(page, `prep-${kind}-en`);
    };
    for (; steps < 120; steps++) {
      if (await page.locator('.summary').count()) break;
      const body = page.locator('.step-body');
      await body.waitFor();
      if (await body.locator('.opt').count()) {
        await once('choose');
        await body.locator('.opt').first().click();
      } else if (await body.locator('.tiles-bank').count()) {
        await once('build');
        while (await body.locator('.tiles-bank .tile').count()) await body.locator('.tiles-bank .tile').first().click();
        await body.locator('.susun-check').click();
        if (!kinds.has('built')) await once('built');
      } else if (await body.locator('.kad-show').count()) {
        await once('say');
        await body.locator('.kad-show').click();
        await body.locator('.rate-row button').last().click();
        continue;
      } else {
        await once('meet');
        assert(steps > 0 || (await body.locator('.romaji').count()) === 1, 'a new word has its romaji');
      }
      await page.locator('.btn-next').click();
    }
    await page.waitForSelector('.summary');
    assert(kinds.has('meet') && kinds.has('choose') && kinds.has('build'), `the prep session meets words, asks and builds sentences (${steps} steps)`);
    await page.waitForTimeout(500);
    const after = await readState(page);
    assert(Object.keys(after.srs).some((id) => id.startsWith('ja-c01-')) && Object.keys(after.srs).filter((id) => !id.startsWith('ja-')).length === 1, 'progress is on the Japanese cards only');
    assert(JSON.stringify(after.srs['ms-c01-001']) === malayBefore, "the learner's Malay word is as it was");

    // Every chapter: its page, the dialogue (one wrong reply in chapter 1), the reading.
    await seed(page, 'en', TEACHER);
    for (const n of CHAPTERS) {
      const p = read('kelas', n);
      await page.goto(BASE + `#/ja/sedia/${n}`);
      await page.waitForFunction((x) => document.querySelector('.chapter-can') && document.querySelector('.screen').textContent.includes(x), p.can.en);
      await clean(page, `chapter ${n}`);
      if (n > 1) await shot(page, `chapter-${n}`);
      if (n >= 10) {
        const href = await page.locator('.hs-scene-link').getAttribute('href');
        assert(href.includes('target=ja') && href.includes(encodeURIComponent(`#/ja/sedia/${n}`)), `chapter ${n} leads to a Hanashishou scene in Japanese, with the way back`);
      }
      await page.click('.dialogue-box .btn');
      const replies = p.dialogue.lines.filter((l) => l.wrong).length;
      for (let i = 0; i < replies; i++) {
        await page.waitForSelector('.opt-reply:not([disabled])');
        assert((await page.$$('.opt-reply')).length === 3, `chapter ${n}, reply ${i + 1} of ${replies} has three choices`);
        const wrong = n === 1 && i === 0;
        await page.locator(`.opt-reply[data-right="${wrong ? 0 : 1}"]`).first().click();
        if (wrong) assert((await page.textContent('.reply-why')).length > 10, 'a wrong reply says why it does not fit');
        await clean(page, `chapter ${n}, reply ${i + 1}`);
        if (i === 0) await shot(page, `dialogue-${n}`);
        await page.locator('.btn-next').click();
      }
      await page.waitForSelector('.opt-reply:not([disabled]), .summary');
      if (await page.locator('.opt-reply').count()) {
        await page.locator('.opt-reply[data-right="1"]').click();
        await page.locator('.btn-next').click();
      }
      await page.waitForSelector('.summary .dialogue-result.passed');
      await page.click('.summary .btn-primary');
      await page.waitForSelector('.home');
      await page.goto(BASE + `#/ja/bacaan/${n}`);
      await page.waitForSelector(`.screen.bacaan[data-chapter="${n}"] .bacaan-q`);
      const qs = await page.$$eval('.bacaan-q', (x) => x.map((q) => q.getAttribute('data-answer')));
      assert(qs.length >= 5, `chapter ${n}: the reading asks ${qs.length} questions`);
      for (let i = 0; i < qs.length; i++) {
        await page.locator('.bacaan-q').nth(i).locator(`.bacaan-option[data-i="${qs[i]}"]`).click();
        await page.waitForSelector(`.bacaan-q:nth-child(${i + 1}) .bacaan-feedback`);
      }
      await clean(page, `chapter ${n}, the reading`);
      await page.screenshot({ path: path.join(OUT, `reading-${n}.png`), fullPage: true });
      await page.locator('.bacaan-text[data-text="2"]').click();
      await page.waitForSelector(`.screen.bacaan[data-chapter="${n}"][data-part="2"] .bacaan-q`);
      assert(page.url().endsWith(`#/ja/bacaan/${n}/2`), `chapter ${n}: Text 2 has its own address`);
      await clean(page, `chapter ${n}, the second reading`);
    }
    const s = await readState(page);
    assert(s.dialogues['ja:c01'] && !s.dialogues.c01 && !s.dialogues['en:c01'], 'the dialogue score is kept for the Japanese chapter 1 only');

    // The ⚡ stage (Sam, 29 Dec 2026: «Yes, both»), as a student: closed until every flame is lit, then every stage opens with its words; a run
    // with new words, a sentence with an extra tile and three replies is saved under the Japanese chapter; the dialogue passes on right replies.
    const stages = fs
      .readdirSync(path.join(ROOT, 'content', 'ja', 'stretch'))
      .filter((f) => /^x\d\d\.json$/.test(f))
      .sort()
      .map((f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'ja', 'stretch', f), 'utf8')));
    const x03 = stages.find((x) => x.chapter === 3);
    await seed(page, 'en', STUDENT);
    await page.goto(BASE + '#/ja/sedia/3/x');
    await page.waitForSelector('.stretch-screen');
    assert((await page.locator('.btn-stretch').count()) === 0, '⚡ 3 is closed until every 🔥 is lit');
    const lit = await readState(page);
    lit.profile.course = 'ja';
    lit.stamps = stages.flatMap((x) => ['ready', 'dialogue', 'chapter'].map((kind) => ({ id: `st-${kind}-${x.chapter}`, kind, date: '2026-12-20', chapter: x.chapter, course: 'ja' })));
    await write(page, lit, STUDENT);
    await page.goto(BASE + '#/ja');
    await page.reload();
    for (const x of stages) {
      await page.goto(BASE + `#/ja/sedia/${x.chapter}/x`);
      await page.waitForFunction((n) => document.querySelector('.stretch-screen .btn-stretch') && document.querySelector('.topbar-title').textContent.trim() === `${n} ⚡`, x.chapter);
      assert((await page.locator('.word-list.compact li').count()) === x.cards.length, `⚡ ${x.chapter} is open with ${x.cards.length} extra words`);
      await clean(page, `⚡ ${x.chapter}`);
    }
    await page.goto(BASE + '#/ja/sedia/3/x');
    await page.waitForFunction(() => document.querySelector('.topbar-title').textContent.trim() === '3 ⚡');
    await shot(page, 'stretch-3');
    await page.click('.btn-stretch');
    const cutUp = (t) => t.split(/[\s‿]+|(?<=[。、？！])/).filter(Boolean).map(plain);
    const did = { built: 0, replied: 0 };
    for (let i = 0; i < 120 && !(await page.locator('.summary').count()); i++) {
      const body = page.locator('.step-body');
      await body.waitFor();
      if (await body.locator('.opt-reply').count()) {
        if (!did.replied++) await shot(page, 'stretch-3-reply');
        await body.locator('.opt-reply[data-right="1"]').click();
      } else if (await body.locator('.opt').count()) {
        await body.locator('.opt').first().click();
      } else if (await body.locator('.tiles-bank').count()) {
        const tiles = body.locator('.tiles-bank .tile');
        const inBank = async () => Promise.all((await tiles.all()).map(said));
        const bank = (await inBank()).sort().join('|');
        const v = x03.patterns.flatMap((p) => p.sentences.map((x) => ({ words: cutUp(x.text), decoys: p.decoys.map(plain) }))).find((x) => [...x.words, ...x.decoys].sort().join('|') === bank);
        if (v) {
          if (!did.built++) await shot(page, 'stretch-3-build');
          for (const w of v.words) await tiles.nth((await inBank()).indexOf(w)).click();
          await body.locator('.susun-check').click();
          await body.locator('.feedback.ok').waitFor();
        } else {
          while (await tiles.count()) await tiles.first().click();
          await body.locator('.susun-check').click();
        }
      } else if (await body.locator('.kad-show').count()) {
        await body.locator('.kad-show').click();
        await body.locator('.rate-row button').last().click();
        continue;
      }
      await clean(page, '⚡ 3, a step');
      await page.locator('.btn-next').click();
    }
    await page.waitForSelector('.summary');
    assert(did.built >= 2 && did.replied === 3, `the ⚡ 3 run built sentences with an extra tile and asked three replies (${JSON.stringify(did)})`);
    await page.waitForTimeout(500);
    assert(Object.keys((await readState(page)).srs).filter((id) => id.startsWith('ja-x03-')).length >= 8, 'its new words are scheduled for the Japanese course');
    await page.click('.summary .btn-primary');
    await page.waitForSelector('.home');
    await page.goto(BASE + '#/ja/sedia/3/x');
    await page.click('.stretch-outline');
    for (let i = 0; i < x03.dialogue.lines.filter((l) => l.wrong).length; i++) {
      await page.locator('.opt-reply[data-right="1"]:not([disabled])').click();
      await page.locator('.btn-next').click();
    }
    await page.waitForSelector('.summary .dialogue-result.passed');
    await page.waitForTimeout(500);
    assert((await readState(page)).dialogues['ja:x03'].plays === 1, 'the ⚡ dialogue is kept for the Japanese chapter 3');
    await page.click('.summary .btn-primary');
    await page.waitForSelector('.home');
    await seed(page, 'en', TEACHER);

    // The drills: every step played once on right answers but one.
    await page.goto(BASE + '#/ja/latihan');
    await page.waitForSelector('.latihan .silap-pack-item');
    assert((await page.locator('.silap-pack-item:not([disabled])').count()) === CHAPTERS.length, 'the drills have a pack for each chapter');
    await clean(page, 'the drill list');
    await shot(page, 'drills');
    const shots = new Set();
    for (const n of CHAPTERS) {
      const id = 'c' + String(n).padStart(2, '0');
      const d = read('latihan', n);
      for (const st of d.steps) {
        await page.goto(BASE + `#/ja/latihan/${id}/${st.id}`);
        await page.waitForSelector(`.silap[data-step="${st.id}"][data-pack="ja-${id}"] .silap-card`);
        await clean(page, `drill ${n}${st.id}, the card`);
        if (st.id === 'a') await shot(page, `drill-card-${n}`);
        await page.click('.silap-play');
        for (let i = 0; i < st.round.length; i++) {
          await page.waitForSelector('.silap-round');
          const dir = await page.locator('.silap-round').getAttribute('data-dir');
          if (!shots.has(dir)) {
            shots.add(dir);
            await shot(page, `drill-${dir}`);
          }
          await clean(page, `drill ${n}${st.id}, a ${dir} question`);
          const wrong = n === 1 && st.id === 'a' && i === 0;
          if (dir === 'build' || dir === 'dictate') {
            const want = await page.locator('.nm-builder').getAttribute('data-answer');
            const bank = await page.$$eval('.nm-bank .tile', (x) => x.map((el) => { const c = el.cloneNode(true); c.querySelectorAll('rt').forEach((r) => r.remove()); return c.textContent; }));
            // The tiles, in the order that spells the answer (one is a decoy).
            const spell = (left, rest) => {
              if (!left) return [];
              for (const w of new Set(rest)) {
                // The answer carries no punctuation, so a price tile («1,800円») is matched without its comma and a quoted one («「高い」といった») without its brackets.
                const bare = w.replace(/[。、？！?!.,「」]/g, '');
                if (!left.startsWith(bare)) continue;
                const k = rest.indexOf(w);
                const more = spell(left.slice(bare.length), rest.filter((_, j) => j !== k));
                if (more) return [w, ...more];
              }
              return null;
            };
            const order = spell(want, bank);
            if (!order) throw new Error(`no tiles for «${want}»: ${bank.join(' / ')}`);
            for (const w of order) {
              const tiles = page.locator('.nm-bank .tile');
              let k = 0;
              while ((await said(tiles.nth(k))) !== w) k++;
              await tiles.nth(k).click();
            }
            await page.click('.nm-check');
          } else await page.locator(`.silap-opt[data-right="${!wrong}"]`).first().click();
          await page.waitForSelector(wrong ? '.nm-feedback .feedback.neutral' : '.nm-feedback .feedback.ok');
          if (wrong) {
            assert((await page.locator('.abc-fb-slips .silap-slip').count()) >= 1, 'a wrong answer in a drill says why');
            await shot(page, 'drill-why');
          }
          await page.click('.nm-next');
        }
        await page.waitForSelector('.summary');
      }
      console.log(`ok: drill ${n}: ${d.steps.length} steps played`);
    }

    // Class lessons and prints.
    await page.goto(BASE + '#/ja/pelajaran');
    await page.waitForSelector('.lesson-item');
    assert((await page.locator('.lesson-item').count()) === CHAPTERS.length, 'a class lesson for each chapter');
    await page.click(`.lesson-item[data-chapter="${LAST}"]`);
    await page.waitForSelector('.lesson-run');
    assert((await page.locator('.lesson-stage-btn').count()) === 9, 'the lesson has nine parts');
    await clean(page, 'a class lesson');
    await shot(page, 'lesson');
    await page.click('.lesson-stage-btn[data-stage="words"]');
    await page.locator('.lesson-stage[data-stage="words"] .lesson-step').first().click();
    await page.waitForSelector('.class-run');
    await clean(page, 'the words on the class screen');
    await shot(page, 'class-words');
    await page.click('.cl-exit');
    await hashIs(page, `#/ja/pelajaran/${LAST}`);
    await page.click('.lesson-stage-btn[data-stage="check"]');
    await page.click('.lesson-finish');
    for (const n of CHAPTERS)
      for (const kind of ['student', 'teacher']) {
        await page.goto(BASE + `#/ja/pelajaran/${n}/print/${kind}`);
        await page.waitForSelector(`.lesson-print-doc[data-chapter="${n}"][data-kind="${kind}"] .bk-section[data-stage="check"]`);
        const paper = page.locator('.lesson-print-doc');
        assert((await paper.locator('.bk-section').count()) === 9, `booklet ${n} ${kind}: nine parts`);
        assert((await paper.locator('.bk-right').count()) > 0 === (kind === 'teacher'), `booklet ${n} ${kind}: answers on the teacher copy only`);
        await page.waitForSelector('.bk-guru .guru-qa');
        await clean(page, `booklet ${n} ${kind}`);
        if (n === 1) await page.screenshot({ path: path.join(OUT, `booklet-${kind}.png`), fullPage: true });
      }

    // Teacher pages.
    for (const n of CHAPTERS) {
      await page.goto(BASE + `#/ja/guru/${n}`);
      await page.waitForSelector(`.cguru[data-chapter="${n}"] #cg-test`);
      await clean(page, `teacher page ${n}`);
      assert((await page.locator('.cg-gap').count()) >= 10, `teacher page ${n}: the answers are hidden at first`);
      await page.click('.cguru-answers');
      await page.waitForSelector('.cg-filled');
      if (n === 1 || n === LAST) await page.screenshot({ path: path.join(OUT, `teacher-page-${n}.png`), fullPage: true });
      for (const kind of ['student', 'teacher']) {
        await page.goto(BASE + `#/ja/guru/${n}/print/${kind}`);
        await page.waitForSelector(`.cguru-print-doc[data-chapter="${n}"][data-kind="${kind}"]`);
        assert((await page.locator('.cguru-print-doc .cg-filled').count()) > 0 === (kind === 'teacher'), `teacher page ${n}, ${kind} copy: answers on the teacher copy only`);
        await clean(page, `teacher page ${n}, ${kind} copy`);
      }
    }

    // The timed test.
    await page.goto(BASE + '#/ja/ujian');
    await page.waitForSelector('.ujian-size');
    await clean(page, 'the timed test');
    await page.locator('.ujian-size').first().click();
    const testKinds = new Set();
    for (let i = 0; i < 20; i++) {
      await page.waitForFunction((k) => (document.querySelector('.ujian-run') || document.body).innerText.includes(`${k} / 20`), i + 1);
      const kind = await page.locator('.ujian-run').getAttribute('data-kind');
      if (!testKinds.has(kind)) {
        testKinds.add(kind);
        await shot(page, `test-${kind}`);
      }
      await clean(page, `test question ${i + 1}`);
      await page.locator(`.ujian-opt[data-right="${i !== 0}"]`).first().click();
    }
    await page.waitForSelector('.ujian-results');
    assert((await page.locator('.ujian-score').innerText()).includes('19'), 'the test scores 19 of 20');
    await clean(page, 'the test results');
    await shot(page, 'test-results');

    // The concept ladders list the Japanese course, for a teacher and for a student.
    for (const lang of ['ja', 'en', 'ms']) {
      await seed(page, lang, TEACHER);
      await page.goto(BASE + '#/konsep/place-direction');
      await page.waitForSelector('.konsep-block[data-lang="ja"] a[href="#/ja/sedia/7"]');
      await clean(page, `${lang}: a concept ladder with the Japanese course`);
      if (lang === 'en') await shot(page, 'ladder');
      await page.click('.konsep-block[data-lang="ja"] a[href="#/ja/latihan/c07/b"]');
      await page.waitForSelector('.silap[data-step="b"][data-pack="ja-c07"] .silap-card');
      await page.goto(BASE + '#/konsep');
      await page.waitForSelector('.konsep-item');
      await clean(page, `${lang}: the list of ladders`);
    }
    await seed(page, 'en', STUDENT);
    await page.goto(BASE + '#/konsep/place-direction');
    await page.waitForSelector('.konsep-block[data-lang="ja"] a[href="#/ja/sedia/7"]');
    assert(true, 'a student sees the Japanese course on a ladder');
    await seed(page, 'ja', TEACHER);

    // Back to Malay: every tile is there again.
    await page.goto(BASE + '#/ja');
    await page.click('.course-switch [data-course="ms"]');
    await page.waitForSelector('.course-switch [data-course="ms"].on');
    assert((await page.$$('.modes .mode')).length > 15, 'Malay has all its screens');
    console.log('japanese e2e passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
