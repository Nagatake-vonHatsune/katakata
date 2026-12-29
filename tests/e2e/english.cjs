// End-to-end: the English course (Sam, 22 Dec 2026). Teacher mode off: Home is as before (no course switch) and #/en offers to turn
// teacher mode on. Teacher mode on: the switch opens English; its Home has English chapters and none of the Malay trainers; chapter 1's
// screens show in Japanese, Malay and English; the prep session, the dialogue (a wrong reply says why) and the reading work, and
// progress lands on English cards only; a class run saves nothing; back on Malay the learner's Malay words are as they were.
// The ⚡ stages open on the course's flames and play through.
// Screenshots at 390×844 go to docs/english/ (or ENGLISH_SHOT_DIR).
// Run against a preview server: npx vite build && npx vite preview --port 4173, then node tests/e2e/english.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
/** The last chapter of the course (one file a chapter, none left out). */
const LAST = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'en', 'kelas')).filter((f) => /^c\d\d\.json$/.test(f)).length;
const OUT = process.env.ENGLISH_SHOT_DIR || path.join(__dirname, '..', '..', 'docs', 'english');
fs.mkdirSync(OUT, { recursive: true });
const assert = (ok, msg) => {
  if (!ok) throw new Error('FAILED: ' + msg);
  console.log('ok:', msg);
};
const pack = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'en', 'kelas', 'c01.json'), 'utf8'));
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

/** Everything on screen fits the width of the phone. */
async function fits(page, what) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(over <= 0, `${what}: nothing runs off the side`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => {
      throw e;
    });

    // A student (teacher mode off): Malay first, English on the switch, its practice open and its teacher pages closed.
    await seed(page, 'ja', STUDENT);
    await page.waitForSelector('.course-switch [data-course="ms"].on');
    assert((await page.locator('.course-preview').count()) === 0, 'a student sees the course switch, with nothing marked as a preview');
    await page.click('.course-switch [data-course="en"]');
    await page.waitForSelector('.course-switch [data-course="en"].on');
    await hashIs(page, '#/en');
    assert((await page.locator('.launcher, .teacher-lessons, .teacher-guru').count()) === 0, 'a student has no class launcher or teacher menu');
    await fits(page, 'the English Home of a student');
    await shot(page, 'student-ja');
    for (const [route, sel] of [['sedia/1', '.first-steps-link'], ['bacaan/1', '.screen'], ['latihan/c01', '.screen'], ['ujian', '.screen']]) {
      await page.goto(BASE + '#/en/' + route);
      await page.waitForSelector(sel);
      await hashIs(page, '#/en/' + route);
    }
    for (const route of ['guru', 'guru/1', 'guru/1/print/teacher']) {
      await page.goto(BASE + '#/en/' + route);
      await hashIs(page, '#/en');
    }
    for (const route of ['pelajaran', 'pelajaran/1', 'pelajaran/1/print/teacher']) {
      await page.goto(BASE + '#/en/' + route);
      await page.waitForSelector('.lesson-turn-on');
      assert((await page.locator('.lesson-timeline, .bk-q').count()) === 0, `a student does not see #/en/${route}`);
    }

    for (const lang of ['ja', 'ms', 'en']) {
      await seed(page, lang, TEACHER);
      await page.click('.course-switch [data-course="en"]');
      await hashIs(page, '#/en');
      await page.waitForSelector('.course-switch [data-course="en"].on');
      const tiles = await page.$$eval('.modes .mode', (x) => x.length);
      // Thirteen since the quick class got its tile (29 Dec 2026).
      assert(tiles <= 13, `${lang}: Home has the English course's screens only (${tiles} tiles)`);
      await fits(page, `${lang} Home`);
      await page.locator('.home-head').scrollIntoViewIfNeeded();
      await shot(page, `home-${lang}`);
      await page.goto(BASE + '#/en/sedia/1');
      await page.waitForSelector('.chapter-can');
      const words = await page.textContent('.screen');
      assert(words.includes(pack.title.text), `${lang}: chapter 1 opens with its English title`);
      assert(words.includes(pack.can[lang]), `${lang}: what the learner can do is in the screen's language`);
      await fits(page, `${lang} chapter 1`);
      await shot(page, `chapter-${lang}`);
    }
    // The prep session: new words, sentence building and recall, to the end. The first question is answered wrong on purpose.
    await seed(page, 'ja', TEACHER);
    await page.goto(BASE + '#/en/sedia/1');
    await page.waitForSelector('.chapter-can');
    const malayBefore = JSON.stringify((await readState(page)).srs['ms-c01-001']);
    await page.click('.chapter-can ~ .btn-primary');
    let steps = 0;
    const kinds = new Set();
    for (; steps < 120; steps++) {
      if (await page.locator('.summary').count()) break;
      const body = page.locator('.step-body');
      await body.waitFor();
      if (await body.locator('.opt').count()) {
        kinds.add('choose');
        await body.locator('.opt').first().click();
      } else if (await body.locator('.tiles-bank').count()) {
        if (!kinds.has('build')) await shot(page, 'build-ja');
        kinds.add('build');
        while (await body.locator('.tiles-bank .tile').count()) await body.locator('.tiles-bank .tile').first().click();
        await body.locator('.susun-check').click();
      } else if (await body.locator('.kad-show').count()) {
        kinds.add('say');
        await body.locator('.kad-show').click();
        await body.locator('.rate-row button').last().click();
        continue;
      } else {
        if (!kinds.has('meet')) {
          await fits(page, 'a word card');
          await shot(page, 'word-ja');
        }
        kinds.add('meet');
      }
      await page.locator('.btn-next').click();
    }
    await page.waitForSelector('.summary');
    assert(kinds.has('meet') && kinds.has('choose') && kinds.has('build'), `the prep session meets words, asks and builds sentences (${steps} steps)`);
    await page.waitForTimeout(500);
    const after = await readState(page);
    const learnt = Object.keys(after.srs).filter((id) => id.startsWith('en-c01-'));
    assert(learnt.length > 0 && Object.keys(after.srs).filter((id) => id.startsWith('ms-')).length === 1, `progress is on the English cards only (${learnt.length})`);
    assert(JSON.stringify(after.srs['ms-c01-001']) === malayBefore, "the learner's Malay word is as it was");
    assert(after.profile.course === 'en', 'the learner stays on English');

    // The dialogue: every reply right but the first, which says why it does not fit.
    for (const lang of ['ja', 'ms']) {
      await seed(page, lang, TEACHER);
      await page.goto(BASE + '#/en/sedia/1');
      await page.waitForSelector('.dialogue-box');
      await page.click('.dialogue-box .btn');
      const replies = pack.dialogue.lines.length - 1;
      for (let i = 0; i < replies; i++) {
        await page.waitForSelector('.opt-reply:not([disabled])');
        assert((await page.$$('.opt-reply')).length === 3, `${lang}: reply ${i + 1} of ${replies} has three choices`);
        if (i === 0) {
          const wrong = page.locator('.opt-reply[data-right="0"]').first();
          const text = await wrong.textContent();
          await wrong.click();
          const why = pack.dialogue.lines[1].wrong.find((w) => w.text === text).why[lang];
          assert((await page.textContent('.reply-why')).includes(why), `${lang}: a wrong reply says why it does not fit`);
          await fits(page, `${lang} the dialogue`);
          await shot(page, `dialogue-${lang}`);
        } else await page.locator('.opt-reply[data-right="1"]').click();
        await page.locator('.btn-next').click();
      }
      // The missed reply comes back once more at the end; the score counts first tries.
      await page.waitForSelector('.opt-reply:not([disabled]), .summary');
      if (await page.locator('.opt-reply').count()) {
        await page.locator('.opt-reply[data-right="1"]').click();
        await page.locator('.btn-next').click();
      }
      await page.waitForSelector('.summary .dialogue-result.passed');
      await page.waitForTimeout(500);
      const s = await readState(page);
      assert(s.dialogues['en:c01'].best === replies - 1 && !s.dialogues.c01, `${lang}: the score is kept for the English chapter 1, not the Malay one`);
    }

    // The reading: all questions, right answers. (The summary is left by its button: an address typed over a session is ignored.)
    await page.click('.summary .btn-primary');
    await page.waitForSelector('.home');
    await hashIs(page, '#/en');
    await page.goto(BASE + '#/en/bacaan/1');
    await page.waitForSelector('.screen.bacaan[data-chapter="1"]');
    const qs = await page.$$eval('.bacaan-q', (x) => x.map((q) => q.getAttribute('data-answer')));
    assert(qs.length >= 5, `the reading asks ${qs.length} questions`);
    for (let i = 0; i < qs.length; i++) {
      await page.locator('.bacaan-q').nth(i).locator(`.bacaan-option[data-i="${qs[i]}"]`).click();
      await page.waitForSelector(`.bacaan-q:nth-child(${i + 1}) .bacaan-feedback`);
    }
    await fits(page, 'the reading');
    await shot(page, 'reading-ms');

    // Chapters 2 to the last: each opens under its own title, its dialogue runs to the end on right replies, and its reading asks its questions.
    await seed(page, 'ja', TEACHER);
    for (let n = 2; n <= LAST; n++) {
      const id = 'c' + String(n).padStart(2, '0');
      const p = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'en', 'kelas', `${id}.json`), 'utf8'));
      await page.goto(BASE + `#/en/sedia/${n}`);
      await page.waitForFunction((x) => document.querySelector('.chapter-can') && document.querySelector('.screen').textContent.includes(x), p.title.text);
      assert((await page.textContent('.screen')).includes(p.can.ja), `chapter ${n} opens: ${p.title.text}`);
      await fits(page, `chapter ${n}`);
      if (n >= 10) {
        assert((await page.locator('.hs-scene-link').getAttribute('href')).includes(encodeURIComponent(`#/en/sedia/${n}`)), `chapter ${n} leads to a Hanashishou scene, with the way back`);
        await shot(page, `chapter-${n}-ja`);
      }
      await page.click('.dialogue-box .btn');
      const steps = p.dialogue.lines.filter((l) => l.wrong).length;
      for (let i = 0; i < steps; i++) {
        await page.locator('.opt-reply[data-right="1"]:not([disabled])').click();
        await fits(page, `chapter ${n}, reply ${i + 1}`);
        await page.locator('.btn-next').click();
      }
      await page.waitForSelector('.summary .dialogue-result.passed');
      await page.click('.summary .btn-primary');
      await page.waitForSelector('.home');
      await page.goto(BASE + `#/en/bacaan/${n}`);
      await page.waitForSelector(`.screen.bacaan[data-chapter="${n}"] .bacaan-q`);
      const asked = await page.locator('.bacaan-q').count();
      assert(asked >= 5, `chapter ${n}: the reading asks ${asked} questions`);
      await fits(page, `chapter ${n}, the reading`);
      if (n >= 10) await shot(page, `chapter-${n}-reading-ja`);
      await page.locator('.bacaan-text[data-text="2"]').click();
      await page.waitForSelector(`.screen.bacaan[data-chapter="${n}"][data-part="2"] .bacaan-q`);
      assert(page.url().endsWith(`#/en/bacaan/${n}/2`) && !/[{}]/.test(await page.locator('.screen.bacaan').innerText()), `chapter ${n}: Text 2 opens with every slot filled`);
      await fits(page, `chapter ${n}, the second reading`);
    }
    await seed(page, 'ms', TEACHER);

    // The ⚡ stage (Sam, 29 Dec 2026), as a student: closed until every flame is lit, then a run with new words, a sentence with an extra tile and
    // three replies, saved under the English chapter; the whole dialogue passes on right replies; every stage opens and fits.
    const X = fs.readdirSync(path.join(__dirname, '..', '..', 'content', 'en', 'stretch')).filter((f) => /^x\d\d\.json$/.test(f)).sort();
    const stages = X.map((f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'en', 'stretch', f), 'utf8')));
    const x03 = stages.find((x) => x.chapter === 3);
    await seed(page, 'ja', STUDENT);
    await page.goto(BASE + '#/en/sedia/3/x');
    await page.waitForSelector('.stretch-screen');
    assert((await page.locator('.btn-stretch').count()) === 0, '⚡ 3 is closed until every 🔥 is lit');
    const lit = await readState(page);
    lit.profile.course = 'en';
    lit.stamps = stages.flatMap((x) => ['ready', 'dialogue', 'chapter'].map((kind) => ({ id: `st-${kind}-${x.chapter}`, kind, date: '2026-12-20', chapter: x.chapter, course: 'en' })));
    await write(page, lit, STUDENT);
    await page.goto(BASE + '#/en');
    await page.reload();
    for (const x of stages) {
      await page.goto(BASE + `#/en/sedia/${x.chapter}/x`);
      await page.waitForFunction((n) => document.querySelector('.stretch-screen .btn-stretch') && document.querySelector('.topbar-title').textContent.trim() === `${n} ⚡`, x.chapter);
      assert((await page.locator('.word-list.compact li').count()) === x.cards.length, `⚡ ${x.chapter} is open with ${x.cards.length} extra words`);
      await fits(page, `⚡ ${x.chapter}`);
    }
    await page.goto(BASE + '#/en/sedia/3/x');
    await page.waitForFunction(() => document.querySelector('.topbar-title').textContent.trim() === '3 ⚡');
    await shot(page, 'stretch-3-ja');
    await page.click('.btn-stretch');
    const did = { built: 0, replied: 0 };
    for (let i = 0; i < 120 && !(await page.locator('.summary').count()); i++) {
      const body = page.locator('.step-body');
      await body.waitFor();
      if (await body.locator('.opt-reply').count()) {
        if (!did.replied++) await shot(page, 'stretch-3-reply-ja');
        await body.locator('.opt-reply[data-right="1"]').click();
      } else if (await body.locator('.opt').count()) {
        await body.locator('.opt').first().click();
      } else if (await body.locator('.tiles-bank').count()) {
        const bank = (await body.locator('.tiles-bank .tile').allInnerTexts()).sort().join('|');
        const all = x03.patterns.flatMap((p) => p.sentences.map((v) => ({ text: v.text, decoys: p.decoys })));
        const v = all.find((v) => [...v.text.split(/\s+/), ...v.decoys].sort().join('|') === bank);
        if (v) {
          if (!did.built++) await shot(page, 'stretch-3-build-ja');
          for (const w of v.text.split(/\s+/)) {
            const tiles = await body.locator('.tiles-bank .tile').allInnerTexts();
            await body.locator('.tiles-bank .tile').nth(tiles.indexOf(w)).click();
          }
          await body.locator('.susun-check').click();
          await body.locator('.feedback.ok').waitFor();
        } else {
          while (await body.locator('.tiles-bank .tile').count()) await body.locator('.tiles-bank .tile').first().click();
          await body.locator('.susun-check').click();
        }
      } else if (await body.locator('.kad-show').count()) {
        await body.locator('.kad-show').click();
        await body.locator('.rate-row button').last().click();
        continue;
      }
      await fits(page, '⚡ 3, a step');
      await page.locator('.btn-next').click();
    }
    await page.waitForSelector('.summary');
    assert(did.built >= 2 && did.replied === 3, `the ⚡ 3 run built sentences with an extra tile and asked three replies (${JSON.stringify(did)})`);
    await page.waitForTimeout(500);
    const ran = await readState(page);
    assert(Object.keys(ran.srs).filter((id) => id.startsWith('en-x03-')).length >= 8, 'its new words are scheduled for the English course');
    await page.click('.summary .btn-primary');
    await page.waitForSelector('.home');
    await page.goto(BASE + '#/en/sedia/3/x');
    await page.click('.stretch-outline');
    for (let i = 0; i < x03.dialogue.lines.filter((l) => l.wrong).length; i++) {
      await page.locator('.opt-reply[data-right="1"]:not([disabled])').click();
      await page.locator('.btn-next').click();
    }
    await page.waitForSelector('.summary .dialogue-result.passed');
    await page.waitForTimeout(500);
    assert((await readState(page)).dialogues['en:x03'].plays === 1, 'the ⚡ dialogue is kept for the English chapter 3');
    await page.click('.summary .btn-primary');
    await page.waitForSelector('.home');
    await seed(page, 'ms', TEACHER);

    // The drills: a pack for every chapter, every step played once on right answers (one wrong answer shows why), and only that miss is saved, for
    // «Practise again».
    await seed(page, 'ja', TEACHER);
    await page.goto(BASE + '#/en');
    await page.waitForSelector('.course-switch [data-course="en"].on');
    await page.locator('.modes .mode', { hasText: 'ドリル' }).click();
    await page.waitForSelector('.latihan .silap-pack-item');
    await hashIs(page, '#/en/latihan');
    assert((await page.locator('.silap-pack-item:not([disabled])').count()) === LAST, 'the drills have a pack for each chapter');
    await fits(page, 'the drill list');
    await shot(page, 'drills-ja');
    await page.waitForTimeout(500);
    const beforeDrills = JSON.stringify(await readState(page));
    const shots = new Set();
    for (let n = 1; n <= LAST; n++) {
      const id = 'c' + String(n).padStart(2, '0');
      const d = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'content', 'en', 'latihan', `${id}.json`), 'utf8'));
      for (const st of d.steps) {
        await page.goto(BASE + `#/en/latihan/${id}/${st.id}`);
        await page.waitForSelector(`.silap[data-step="${st.id}"][data-pack="en-${id}"] .silap-card`);
        assert((await page.locator('.abc-notes li').first().innerText()) === st.notes[0].ja, `drill ${n}${st.id}: the card's notes are in Japanese`);
        await fits(page, `drill ${n}${st.id}, the card`);
        if (n === 5 && st.id === 'a') await shot(page, 'drill-card-ja');
        if (n >= 10 && st.id === 'c') await shot(page, `chapter-${n}-drill-ja`);
        await page.click('.silap-play');
        for (let i = 0; i < st.round.length; i++) {
          await page.waitForSelector('.silap-round');
          const dir = await page.locator('.silap-round').getAttribute('data-dir');
          if (!shots.has(dir)) {
            shots.add(dir);
            await shot(page, `drill-${dir}-ja`);
          }
          await fits(page, `drill ${n}${st.id}, a ${dir} question`);
          const wrong = n === 1 && st.id === 'a' && i === 0;
          if (dir === 'build' || dir === 'dictate') {
            for (const w of (await page.locator('.nm-builder').getAttribute('data-answer')).split(' ')) {
              const tiles = await page.locator('.nm-bank .tile').allInnerTexts();
              const k = tiles.findIndex((x) => x.toLowerCase() === w);
              if (k < 0) throw new Error(`no tile «${w}»`);
              await page.locator('.nm-bank .tile').nth(k).click();
            }
            await page.click('.nm-check');
          } else await page.locator(`.silap-opt[data-right="${!wrong}"]`).first().click();
          await page.waitForSelector(wrong ? '.nm-feedback .feedback.neutral' : '.nm-feedback .feedback.ok');
          if (wrong) assert((await page.locator('.abc-fb-slips .silap-slip').count()) >= 1, 'a wrong answer in a drill says why');
          await page.click('.nm-next');
        }
        await page.waitForSelector('.summary');
      }
      console.log(`ok: drill ${n}: ${d.steps.length} steps played`);
    }
    await page.waitForTimeout(500);
    const afterDrills = await readState(page);
    const missed = afterDrills.review && afterDrills.review['latihan:en:c01a'];
    assert(missed && missed.misses === 1 && Object.keys(afterDrills.review).length === 1, 'the one miss is waiting on «Practise again»');
    assert(afterDrills.mistakes.log.filter((m) => m.game === 'latihan').length === 1, 'and it is in the mistake log once');
    assert(Object.keys(afterDrills.ideas ?? {}).every((c) => c.startsWith('latihan:en:')) && afterDrills.ideas['latihan:en:c01a'].includes('0'), 'how each idea is going is noted, for Revision');
    const rest = (s) => JSON.stringify({ ...s, review: undefined, mistakes: undefined, ideas: undefined });
    assert(rest(afterDrills) === rest(JSON.parse(beforeDrills)), 'the drills save nothing else');

    // Class lessons: nine parts for a chapter; a drill opened from one writes nothing, and the chip comes back.
    await page.goto(BASE + '#/en');
    await page.click('.teacher-lessons');
    await hashIs(page, '#/en/pelajaran');
    await page.waitForSelector('.lesson-item');
    assert((await page.locator('.lesson-item').count()) === LAST, 'a class lesson for each chapter');
    await fits(page, 'the lesson list');
    await page.click('.lesson-item[data-chapter="3"]');
    await page.waitForSelector('.lesson-run');
    assert((await page.locator('.lesson-stage-btn').count()) === 9, 'the lesson has nine parts');
    const beforeLesson = JSON.stringify(await readState(page));
    await page.click('.lesson-stage-btn[data-stage="drill"]');
    await page.waitForSelector('.lesson-stage[data-stage="drill"]');
    await fits(page, 'the drill part of a lesson');
    await shot(page, 'lesson-drill-ja');
    await page.locator('.lesson-step').nth(1).click();
    await hashIs(page, '#/en/latihan/c03/b');
    await page.click('.silap-play');
    await page.waitForSelector('.silap-opt[data-right="false"]');
    await page.locator('.silap-opt[data-right="false"]').first().click();
    await page.waitForSelector('.nm-feedback .feedback.neutral');
    await page.waitForTimeout(500);
    assert(JSON.stringify(await readState(page)) === beforeLesson, 'a wrong answer in a class lesson saves nothing');
    await page.click('#lesson-chip');
    await hashIs(page, '#/en/pelajaran/3');
    // The words part is a class run in English; ✕ comes back to the lesson.
    await page.click('.lesson-stage-btn[data-stage="words"]');
    await page.locator('.lesson-stage[data-stage="words"] .lesson-step').first().click();
    await page.waitForSelector('.class-run');
    await page.click('.cl-exit');
    await hashIs(page, '#/en/pelajaran/3');
    // The prints: the plan, and both booklets of every chapter, with nothing missing and no Malay label.
    await page.click('.lesson-print-btn');
    await hashIs(page, '#/en/pelajaran/3/print');
    await page.waitForSelector('.bk-plan');
    for (let n = 1; n <= LAST; n++)
      for (const kind of ['student', 'teacher']) {
        await page.goto(BASE + `#/en/pelajaran/${n}/print/${kind}`);
        await page.waitForSelector(`.lesson-print-doc[data-chapter="${n}"][data-kind="${kind}"] .bk-section[data-stage="check"]`);
        const paper = page.locator('.lesson-print-doc');
        assert((await paper.locator('.bk-section').count()) === 9, `booklet ${n} ${kind}: nine parts`);
        assert((await paper.locator('.bk-right').count()) > 0 === (kind === 'teacher'), `booklet ${n} ${kind}: answers on the teacher copy only`);
        await page.waitForSelector('.bk-guru .guru-qa');
        const words = await paper.innerText();
        assert(!/undefined|\[object|(booklet|latihan|silap|lesson)\.[a-z_]+\.?[a-z]*|マレー語の単語を書|マレー語を見せ/.test(words), `booklet ${n} ${kind}: every label is there and none is Malay's`);
      }
    // Finish the lesson, so the drills count for the learner again.
    await page.goto(BASE + '#/en/pelajaran/3');
    await page.click('.lesson-stage-btn[data-stage="check"]');
    await page.click('.lesson-finish');
    await hashIs(page, '#/en/pelajaran');

    // Teacher pages: one a chapter, answers behind the key, and both prints.
    await page.goto(BASE + '#/en');
    await page.click('.teacher-guru');
    await hashIs(page, '#/en/guru');
    await page.waitForSelector('.cguru-item');
    assert((await page.locator('.cguru-item').count()) === LAST, 'a teacher page for each chapter');
    for (let n = 1; n <= LAST; n++) {
      await page.goto(BASE + `#/en/guru/${n}`);
      await page.waitForSelector(`.cguru[data-chapter="${n}"] #cg-test`);
      await fits(page, `teacher page ${n}`);
      if (n === 4) await shot(page, 'teacher-page-ja');
      assert((await page.locator('.cg-gap').count()) >= 13, `teacher page ${n}: the answers are hidden at first`);
      await page.click('.cguru-answers');
      await page.waitForSelector('.cg-filled');
      assert((await page.locator('.cg-gap').count()) === 0, `teacher page ${n}: the answers show`);
      for (const kind of ['student', 'teacher']) {
        await page.goto(BASE + `#/en/guru/${n}/print/${kind}`);
        await page.waitForSelector(`.cguru-print-doc[data-chapter="${n}"][data-kind="${kind}"]`);
        const doc = page.locator('.cguru-print-doc');
        assert((await doc.locator('.cg-filled').count()) > 0 === (kind === 'teacher'), `teacher page ${n}, ${kind} copy: answers on the teacher copy only`);
        assert(!/undefined|\[object|c?guru\.[a-z_]+/.test(await doc.innerText()), `teacher page ${n}, ${kind} copy: every label is there`);
      }
    }

    // The timed test: English sentences from the drills, scored by idea; a miss joins «Practise again», which leads to its drill.
    await page.goto(BASE + '#/en');
    await page.locator('.modes .mode', { hasText: '模擬テスト' }).click();
    await page.waitForSelector('.ujian-size');
    await hashIs(page, '#/en/ujian');
    assert((await page.locator('.ujian-scope').innerText()).includes(`第${LAST}課`), `the test says it draws on chapters 1 to ${LAST}`);
    await page.locator('.ujian-size').first().click();
    const testKinds = new Set();
    let wrongIdea = '';
    for (let i = 0; i < 20; i++) {
      await page.waitForFunction((k) => (document.querySelector('.ujian-run') || document.body).innerText.includes(`${k} / 20`), i + 1);
      const kind = await page.locator('.ujian-run').getAttribute('data-kind');
      if (!testKinds.has(kind)) {
        testKinds.add(kind);
        await shot(page, `test-${kind}-ja`);
      }
      await fits(page, `test question ${i + 1}`);
      assert((await page.locator('.ujian-opt[lang="en"]').count()) >= 2, `test question ${i + 1} offers English`);
      if (i === 0) wrongIdea = await page.locator('.ujian-run').getAttribute('data-concept');
      await page.locator(`.ujian-opt[data-right="${i !== 0}"]`).first().click();
    }
    await page.waitForSelector('.ujian-results');
    assert((await page.locator('.ujian-score').innerText()).includes('19'), 'the test scores 19 of 20');
    assert((await page.locator('.ujian-by-row').first().getAttribute('data-concept')) === wrongIdea, 'the weak idea comes first');
    await fits(page, 'the test results');
    await shot(page, 'test-results-ja');
    await page.click('.ujian-semak');
    await page.locator(`.semak-item[data-concept="${wrongIdea}"] .semak-go`).click();
    const [, , idea] = wrongIdea.split(':');
    await hashIs(page, `#/en/latihan/${idea.slice(0, 3)}/${idea.slice(3)}`);
    // The Malay course does not list the English ideas.
    await page.goto(BASE + '#/ms');
    await page.waitForSelector('.course-switch [data-course="ms"].on');
    assert((await page.locator('.semak-cta').count()) === 0, 'Malay Home has no idea to practise again');
    await page.goto(BASE + '#/en/sedia/3');
    assert((await page.locator('.first-steps-link').getAttribute('href')) === 'https://hanashishou.vonhatsune.workers.dev/#/primer/numbers?target=en&from=katakata&back=%23%2Fen%2Fsedia%2F3', 'chapter 3 leads to First steps in Hanashishou, with the way back');
    await page.click('.latihan-btn');
    await hashIs(page, '#/en/latihan/c03');

    // The concept ladders show the English course, to a teacher and to a student.
    await page.goto(BASE + '#/konsep/greetings-self');
    await page.waitForSelector('.konsep-block[data-lang="en"] a[href="#/en/sedia/1"]');
    await fits(page, 'a concept ladder with the English course');
    await seed(page, 'ja', STUDENT);
    await page.goto(BASE + '#/konsep/greetings-self');
    await page.waitForSelector('.konsep-block[data-lang="en"] a[href="#/en/sedia/1"]');
    await seed(page, 'ms', TEACHER);
    await page.goto(BASE + '#/en');
    await page.waitForSelector('.course-switch [data-course="en"].on');

    // A class run of the English chapter saves nothing.
    await page.goto(BASE + '#/en');
    await page.waitForSelector('.launcher');
    assert((await page.$$('.launch-tabs [data-tab]')).length === 1, 'the class launcher has the English chapters only');
    await page.waitForTimeout(500);
    const beforeClass = JSON.stringify(await readState(page));
    for (const act of ['words', 'frames', 'dialogue']) {
      await page.click('.launch-item >> nth=0');
      await page.click(`[data-act=${act}]`);
      await page.click('.launch-start');
      await page.waitForSelector('.class-run');
      for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
      const exit = await page.locator('.cl-exit').boundingBox();
      assert(exit && exit.x >= 0 && exit.x + exit.width <= 390, `${act}: the button that leaves the class run is on the screen of a phone held upright`);
      if (act === 'dialogue') await shot(page, 'class-dialogue-ms');
      await page.click('.cl-exit');
      await page.waitForSelector('.launcher');
    }
    await page.waitForTimeout(500);
    assert(JSON.stringify(await readState(page)) === beforeClass, 'class runs of words, patterns and the dialogue save nothing');

    // Back to Malay: every tile is there again.
    await page.click('.course-switch [data-course="ms"]');
    await page.waitForSelector('.course-switch [data-course="ms"].on');
    assert((await page.$$('.modes .mode')).length > 15, 'Malay has all its screens');
    console.log('english e2e passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
