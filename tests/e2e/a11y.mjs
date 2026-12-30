// Accessibility audit (docs/RELEASE-1.0.md item 11): axe-core's WCAG 2.1 / 2.2 A and AA rules, plus its best-practice rules, on every kind
// of screen: the Malay, English and Japanese courses, the four palettes in light and dark, the three interface languages, questions before
// and after an answer, sheets, onboarding, teacher mode (launcher, class runs, lessons, Guru, printouts) and the Teacher Desk.
// Prints one line per rule broken, with where it happened, and writes test-results/a11y.json.
// A11Y_STRICT=1 makes any rule broken, any screen that could not be reached and any page script error fail the run (CI sets it).
// Usage: npm run build && npm install --no-save playwright axe-core && node tests/e2e/a11y.mjs [part of a config's name]

import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

/** A homework set of one question, packed as src/classrecord/link.ts does without compression. */
const QS = [
  { k: 'choose', ask: 'Dia ____ makan.', options: ['akan', 'sudah'], right: 1, whole: 'Dia sudah makan.' },
  { k: 'order', ask: 'I drink coffee.', tiles: ['kopi.', 'Saya', 'minum'], right: 'Saya minum kopi.' },
  { k: 'recall', how: 'fix', ask: 'Dia akan makan.', right: 'Dia sudah makan.', hint: 'sudah: done' },
];
const HOMEWORK = (i) => '#/homework?d=j' + Buffer.from(JSON.stringify({ kind: 'homework', v: 1, lang: 'ms', ui: 'en', made: '2026-12-26T02:00:00.000Z', qs: [QS[i]] })).toString('base64url');

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const PORT = 4183;
const BASE = `http://localhost:${PORT}/`;
const OUT = 'test-results';
const ONLY = process.argv[2] ?? '';
const WORKERS = Number(process.env.A11Y_WORKERS ?? 4);
fs.mkdirSync(OUT, { recursive: true });

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
await new Promise((resolve, reject) => {
  server.stdout.on('data', (d) => String(d).includes(String(PORT)) && resolve());
  server.on('exit', (code) => reject(new Error(`preview exited ${code}`)));
  setTimeout(() => reject(new Error('preview did not start')), 20000);
});

// ---------------------------------------------------------------- the learner

const DAY = 86400000;
const NOW = Date.now();
const iso = (days) => new Date(NOW + days * DAY).toISOString();
const pack = (lang, n) => JSON.parse(fs.readFileSync(`content/${lang}/kelas/c${String(n).padStart(2, '0')}.json`, 'utf8'));
const known = () => ({ ease: 2.5, interval: 10, reps: 3, due: NOW + 5 * DAY, lapses: 0, last: NOW - DAY });
const due = () => ({ ease: 2.1, interval: 1, reps: 1, due: NOW - DAY, lapses: 2, last: NOW - 2 * DAY });

/** A learner with something on every screen: known and due words, a finished chapter, every trainer open, ideas to review, questions, stamps. */
function learner(settings, course) {
  const srs = {};
  const frames = {};
  for (const lang of ['ms', 'en']) {
    const c1 = pack(lang, 1);
    for (const c of c1.cards) srs[c.id] = known();
    for (const f of c1.frames ?? c1.patterns) frames[f.id] = { tries: 1, correct: 1 };
    pack(lang, 2).cards.slice(1, 13).forEach((c, i) => (srs[c.id] = i % 2 ? due() : known()));
    srs[pack(lang, lang === 'ms' ? 17 : 18).cards[0].id] = known(); // the last chapter with words begun: every trainer is open
  }
  for (const c of pack('ja', 1).cards.slice(0, 12)) srs[c.id] = known();
  // Seen twice: the katakana hint at its faintest.
  const kanaSeen = Object.fromEntries(pack('ms', 2).cards.map((c) => [c.id, 2]));
  return {
    schemaVersion: 1,
    createdAt: iso(-30),
    profile: { name: 'Test Learner', onboarded: true, voice: 'none', ...(course && course !== 'ms' ? { course } : {}) },
    settings: { theme: 'auto', kanaHints: true, backupReminder: true, speechRate: 0.9, textSize: 'm', showPoints: true, nudge: false, ...settings },
    srs,
    kanaSeen,
    frames,
    lines: {},
    dialogues: { c01: { best: 9, total: 9, plays: 1, last: iso(-3) } },
    myHooks: {},
    questions: [
      { id: 'q-1', createdAt: iso(-2), type: 'grammar', text: 'kami / kita?', context: { kind: 'general' }, answered: false },
      { id: 'q-2', createdAt: iso(-5), type: 'meaning', text: '', context: { kind: 'card', id: 'ms-c01-001', text: 'saya', chapter: 1 }, answered: true },
    ],
    reports: [],
    stamps: [{ id: 'st-ready-1', kind: 'ready', date: iso(-6).slice(0, 10), chapter: 1 }, { id: 'st-day', kind: 'day', date: iso(-1).slice(0, 10) }],
    studySeconds: { [iso(-1).slice(0, 10)]: 600 },
    howToSeen: { kad: true, cari: true, susun: true, reply: true },
    scores: { bestSession: 120, bestCombo: 6, fastestMs: 900, total: 480, lajuBest: 60, lajuPlays: 1 },
    mistakes: { log: [{ id: 'ms-c01-001', game: 'kad-mc', answer: 'x', right: 'y', date: iso(-1) }], counts: { 'ms-c01-001': 1 } },
    review: {
      'kala:ms:sudah': { game: 'kala', need: 2, missed: ['kala:ms:sudah:Saya sudah makan.'], misses: 1, last: iso(-1) },
      'banding:ms:lebih': { game: 'banding', need: 1, missed: ['banding:ms:lebih:A'], misses: 1, last: iso(-3), step: 1, due: iso(2), at: iso(-1) },
    },
    nombor: { masa: { plays: 1, best: 5, total: 8, last: iso(-2) } },
    kala: { ms: { sudah: { plays: 1, best: 6, total: 8, last: iso(-2) } } },
    banding: {}, sambung: {}, sifat: {}, sifat2: {}, kala2: {}, sambung2: {}, banding2: {},
  };
}

/** What the Teacher Desk holds after two student files. */
const report = (student) => ({
  app: 'katakata', kind: 'katakata-teacher-report', version: 1, student, createdAt: iso(-1), source: 'report',
  questions: [{ id: `q-${student}`, createdAt: iso(-2), type: 'grammar', text: 'kami / kita?', context: { kind: 'card', id: 'ms-c01-001', text: 'saya', chapter: 1 }, answered: false }],
  reports: [{ id: `r-${student}`, createdAt: iso(-2), kind: 'error', text: 'note', context: { kind: 'card', id: 'ms-c01-001', text: 'saya' } }],
  progress: [{ chapter: 1, known: 30, total: 60, coreKnown: 20, coreTotal: 38, ready: false, flames: 2, checkpoints: 4 }, { chapter: 2, known: 60, total: 60, coreKnown: 38, coreTotal: 38, ready: true, flames: 4, checkpoints: 4, stretch: 'done' }],
  weakest: [{ id: 'ms-c01-001', term: 'saya', gloss_en: 'I', chapter: 1, lapses: 3 }],
  mistakes: [{ id: 'ms-c01-001', text: 'saya', en: 'I', chapter: 1, game: 'kad-mc', count: 2, answers: ['awak', null], right: 'saya', note: 'A note.' }],
  minutesThisWeek: 42, streak: 3, knownWords: 90, nextSteps: ['Finish chapter 1.'],
});

// ---------------------------------------------------------------- the screens: [name, address, what to do there]

const TRAINERS = [
  ['nombor', '#/nombor', 'charts'], ['nombor-masa', '#/nombor/masa', 'round'], ['nombor-nombor', '#/nombor/nombor', 'round'], ['nombor-hari', '#/nombor/hari', 'round'], ['nombor-bulan', '#/nombor/bulan', 'round'],
  ['nombor-pecahan', '#/nombor/pecahan', 'round'], ['nombor-wang', '#/nombor/wang', 'round'],
  ['kala', '#/kala/ms', 'charts'], ['kala-sudah', '#/kala/ms/sudah', 'round'], ['kala-kali', '#/kala/ms/kali', 'round'], ['kala-bila-2', '#/kala/ms/bila/2', 'round'],
  ['kala-en', '#/kala/en', 'charts'], ['kala-en-past', '#/kala/en/past', 'round'], ['kala-en-often', '#/kala/en/often'],
  ['banding', '#/banding/ms', 'charts'], ['banding-lebih', '#/banding/ms/lebih', 'round'], ['banding-sangat', '#/banding/ms/sangat', 'round'], ['banding-ter-2', '#/banding/ms/ter/2', 'round'],
  ['sambung', '#/sambung/ms', 'charts'], ['sambung-sebab', '#/sambung/ms/sebab', 'round'], ['sambung-kemudian', '#/sambung/ms/kemudian', 'round'], ['sambung-kalau-2', '#/sambung/ms/kalau/2', 'round'],
  ['sifat', '#/sifat/ms'], ['sifat-warna', '#/sifat/ms/warna', 'round'], ['sifat-saiz', '#/sifat/ms/saiz', 'round'], ['sifat-rasa', '#/sifat/ms/rasa', 'round'], ['sifat-perasaan', '#/sifat/ms/perasaan', 'round'],
  ['sifat-yang-2', '#/sifat/ms/yang/2', 'round'], ['sifat-abc', '#/sifat/ms/abc'], ['sifat-abc-step', '#/sifat/ms/abc/d', 'round'], ['sifat-pelangi', '#/sifat/ms/pelangi'],
  ['silap', '#/silap/ms'], ['silap-pack', '#/silap/ms/di'], ['silap-step', '#/silap/ms/di/d', 'round'],
  ['lanjut', '#/lanjut'], ['lanjut-simpulan', '#/lanjut/simpulan'], ['lanjut-simpulan-set', '#/lanjut/simpulan/hati', 'round'], ['lanjut-imbuhan', '#/lanjut/imbuhan'], ['lanjut-imbuhan-part', '#/lanjut/imbuhan/meN', 'round'],
  ['lanjut-majmuk', '#/lanjut/majmuk'], ['lanjut-majmuk-set', '#/lanjut/majmuk/rumah', 'round'], ['lanjut-majmuk-eja', '#/lanjut/majmuk/eja', 'round'],
  ['tahap3', '#/tahap3'], ['tahap3-unit', '#/tahap3/1'], ['tahap3-kata', '#/tahap3/1/kata', 'round'], ['tahap3-laras', '#/tahap3/1/laras', 'round'],
];

/** The screens every palette is checked on: every shared piece (buttons, chips, options right and wrong, tiles, bars, tables, sheets) at least once. */
const CORE = [
  ['home', '#/'], ['sedia', '#/sedia'], ['chapter', '#/sedia/1'], ['chapter-stretch', '#/sedia/1/x'], ['chapter-2', '#/sedia/2'],
  ['today', '#/', 'session'], ['dialogue', '#/sedia/1', 'dialogue'], ['main', '#/main'], ['cari-list', '#/main/cari'], ['cari', '#/main/cari', 'cari'], ['susun', '#/main/susun', 'susun'],
  ['jaring', '#/jaring', 'chip'], ['laju', '#/laju', 'laju'], ['bacaan', '#/bacaan/1', 'bacaan'], ['cerita', '#/cerita'], ['jaring-game', '#/jaring/main'], ['jaring-play', '#/jaring/main/5', 'jaring'], ['kedai', '#/kedai'], ['kedai-play', '#/kedai', 'kedai'], ['cakap', '#/cakap'], ['cakap-chapter', '#/cakap/3'], ['cakap-say', '#/cakap/3/ayat', 'cakap'], ['cakap-role', '#/cakap/3/bual', 'cakapRole'], ['cerita-story', '#/cerita/c05', 'cerita'], ['ujian', '#/ujian'], ['ujian-run', '#/ujian/20', 'ujian'],
  ['kaji', '#/kaji'], ['kaji-all', '#/kaji/all', 'kaji'], ['kaji-test', '#/kaji/all', 'kajiTest'],
  ['tanya', '#/tanya'], ['tanya-ask', '#/tanya', 'ask'], ['tanya-send', '#/tanya', 'send'], ['tanya-delete', '#/tanya', 'delete'], ['rekod', '#/rekod'], ['home-switch', '#/', 'switch'], ['students', '#/students'], ['student', '#/students/me'], ['class', '#/students/me/a11y-1'], ['homework-choose', HOMEWORK(0)], ['homework-order', HOMEWORK(1)], ['homework-recall', HOMEWORK(2)], ['semak', '#/semak'], ['semak-hs', '#/semak?hs=en.tenses.pp_ps,ms.ms-change.pairs&more=2'], ['settings', '#/settings'], ['jambatan', '#/jambatan'],
  ['konsep', '#/konsep'], ['konsep-one', '#/konsep/tense-aspect'], ['flag', '#/', 'flag'], ['lang', '#/', 'lang'], ['quit', '#/', 'quit'], ['howto', '#/', 'howto'], ['course-closed', '#/ja'],
  ...TRAINERS.filter(([n]) => /^(nombor-masa|kala-sudah|kala-bila-2|banding-lebih|sambung-sebab|sifat|sifat-warna|silap-step|lanjut-majmuk-eja|tahap3-laras)$/.test(n)),
];
const ALL = [...CORE.filter(([n]) => !TRAINERS.some(([x]) => x === n)), ...TRAINERS];

/** A course that is content only (English, Japanese). */
const course = (c) => [
  ['home', `#/${c}`], ['sedia', `#/${c}/sedia`], ['chapter', `#/${c}/sedia/1`], ['today', `#/${c}`, 'session'], ['dialogue', `#/${c}/sedia/1`, 'dialogue'], ['main', `#/${c}/main`], ['susun', `#/${c}/main/susun`, 'susun'],
  ['jaring', `#/${c}/jaring`, 'chip'], ['bacaan', `#/${c}/bacaan/1`, 'bacaan'], ['cerita', `#/${c}/cerita`], ['cerita-story', `#/${c}/cerita/c05`, 'cerita'], ['jaring-play', `#/${c}/jaring/main/5`, 'jaring'], ['kedai-play', `#/${c}/kedai`, 'kedai'], ['cakap-say', `#/${c}/cakap/3/ayat`, 'cakap'], ['cakap-role', `#/${c}/cakap/3/bual`, 'cakapRole'], ['latihan', `#/${c}/latihan`], ['latihan-pack', `#/${c}/latihan/c03`], ['latihan-step', `#/${c}/latihan/c03/a`, 'round'],
  ['ujian-run', `#/${c}/ujian/20`, 'ujian'], ['kaji', `#/${c}/kaji`], ['rekod', `#/${c}/rekod`],
];

const TEACHER = [
  ['home', '#/'], ['settings', '#/settings'], ['students', '#/students'], ['student', '#/students/me'], ['class', '#/students/me/a11y-1'], ['lessons', '#/pelajaran'], ['lesson', '#/pelajaran/4'], ['lesson-grammar', '#/pelajaran/4', 'lesson'], ['kilat', '#/kilat', 'kilat'],
  ['lesson-print', '#/pelajaran/4/print'], ['booklet-student', '#/pelajaran/4/print/student'], ['booklet-teacher', '#/pelajaran/4/print/teacher'],
  ['guru', '#/guru'], ['guru-plan', '#/guru/4/plan', 'answers'], ['guru-grammar', '#/guru/4/grammar', 'answers'], ['guru-drills', '#/guru/4/drills', 'answers'], ['guru-listening', '#/guru/1/listening', 'answers'], ['guru-test', '#/guru/4/test', 'answers'],
  ['guru-stage', '#/guru/stage1'], ['guru-stage-test', '#/guru/stage1/test', 'answers'], ['guru-print', '#/guru/4/print/handout'], ['guru-print-test', '#/guru/4/print/test'], ['guru-print-plan', '#/guru/4/print/plan'],
  ['kaji', '#/kaji'], ['kaji-block', '#/kaji/4-6', 'kaji'], ['kaji-hear', '#/kaji/10-12', 'kajiHear'], ['kaji-test', '#/kaji/4-6', 'kajiTest'],
  ['latihan-step', '#/latihan/c19/a', 'round'], ['guru-course-page', '#/guru/19', 'answers'], ['guru-course-print', '#/guru/19/print/teacher'],
  ['launch-chapter', '#/', 'launch:chapters'], ['launch-nombor', '#/', 'launch:nombor'], ['launch-kala', '#/', 'launch:kala'], ['launch-banding', '#/', 'launch:banding'], ['launch-sambung', '#/', 'launch:sambung'], ['launch-sifat', '#/', 'launch:sifat'],
];
const COURSE_TEACHER = (c) => [
  ...course(c), ['lesson', `#/${c}/pelajaran/3`], ['kilat', `#/${c}/kilat`, 'kilat'], ['booklet-student', `#/${c}/pelajaran/3/print/student`], ['booklet-teacher', `#/${c}/pelajaran/3/print/teacher`],
  ['guru', `#/${c}/guru`], ['guru-chapter', `#/${c}/guru/3`, 'answers'], ['guru-print', `#/${c}/guru/3/print/teacher`], ['launch-chapter', `#/${c}`, 'launch:chapters'],
];

const PHONE = { ...devices['iPhone 13'] };
const WIDE = { viewport: { width: 1280, height: 720 } };
const CONFIGS = [];
for (const scheme of ['light', 'dark'])
  for (const palette of ['kancil', 'cyan', 'royal', 'rebel']) CONFIGS.push({ name: `${palette}-${scheme}`, scheme, palette, lang: 'en', screens: palette === 'kancil' ? ALL : CORE });
for (const lang of ['ja', 'ms']) CONFIGS.push({ name: `ui-${lang}`, scheme: 'light', palette: 'kancil', lang, screens: ALL });
CONFIGS.push({ name: 'english-course', scheme: 'light', palette: 'kancil', lang: 'ja', course: 'en', screens: course('en') });
CONFIGS.push({ name: 'english-course-dark', scheme: 'dark', palette: 'kancil', lang: 'ms', course: 'en', screens: course('en') });
for (const scheme of ['light', 'dark']) {
  CONFIGS.push({ name: `teacher-${scheme}`, scheme, palette: 'kancil', lang: 'en', teacher: true, device: WIDE, screens: TEACHER });
  CONFIGS.push({ name: `japanese-course-${scheme}`, scheme, palette: 'kancil', lang: 'en', course: 'ja', teacher: true, device: WIDE, screens: COURSE_TEACHER('ja') });
}
CONFIGS.push({ name: 'teacher-rebel-dark-ja', scheme: 'dark', palette: 'rebel', lang: 'ja', teacher: true, device: WIDE, screens: TEACHER });
CONFIGS.push({ name: 'teacher-english-course', scheme: 'light', palette: 'royal', lang: 'en', course: 'en', teacher: true, device: WIDE, screens: COURSE_TEACHER('en') });
for (const scheme of ['light', 'dark']) CONFIGS.push({ name: `onboarding-${scheme}`, scheme, lang: scheme === 'light' ? 'ja' : 'en', run: onboarding });
for (const scheme of ['light', 'dark']) CONFIGS.push({ name: `desk-${scheme}`, scheme, device: WIDE, run: desk });

for (const scheme of ['light', 'dark']) CONFIGS.push({ name: `nudge-${scheme}`, scheme, palette: 'kancil', lang: 'en', run: nudge });

// ---------------------------------------------------------------- the audit

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const rules = new Map(); // rule id -> { impact, help, wcag, nodes, where:Set, samples:Map(shape -> sample) }
const contrast = new Map(); // 'fg on bg' -> { ratio, need, where:Set, targets:Set } (every colour pair axe found too faint)
const errors = []; // screens that could not be reached
const pageErrors = []; // script errors on the page while auditing
let audits = 0;

/** The element without its numbers and texts, so the report shows each kind of fault once. */
const shape = (html) => html.replace(/>[^<]*</g, '><').replace(/\d+/g, '0').slice(0, 90);

async function audit(page, where) {
  await page.waitForTimeout(120);
  if (!(await page.evaluate(() => typeof window.axe !== 'undefined'))) await page.addScriptTag({ content: AXE });
  const res = await page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags }, resultTypes: ['violations'] }), TAGS);
  audits++;
  for (const v of res.violations) {
    const wcag = v.tags.some((t) => /^wcag2\d*a+$/.test(t));
    const r = rules.get(v.id) ?? { impact: v.impact, help: v.help, wcag, nodes: 0, where: new Set(), samples: new Map() };
    r.nodes += v.nodes.length;
    r.where.add(where);
    for (const n of v.nodes) {
      const d = v.id === 'color-contrast' ? n.any?.[0]?.data : null;
      if (d?.fgColor) {
        const key = `${d.fgColor} on ${d.bgColor}`;
        const c = contrast.get(key) ?? { ratio: d.contrastRatio, need: d.expectedContrastRatio, where: new Set(), targets: new Set() };
        c.where.add(where);
        if (c.targets.size < 5) c.targets.add(n.target.join(' '));
        contrast.set(key, c);
        continue; // the colour pairs are listed on their own
      }
      const k = shape(n.html);
      if (r.samples.size >= 14 || r.samples.has(k)) continue;
      r.samples.set(k, { where, target: n.target.join(' '), html: n.html.slice(0, 170), why: (n.failureSummary ?? '').split('\n').slice(1, 3).join(' ').trim().slice(0, 200) });
    }
    rules.set(v.id, r);
  }
}

// ---------------------------------------------------------------- getting there

/** One class in the records of the device's own learner (invented), so the student's page and the class page have something on them. */
const CLASSES = [{
  id: 'a11y-1', v: 1, app: 'katakata', lang: 'ms', sid: 'p-a11y', startedAt: iso(-1), endedAt: iso(-1), minutes: 45, note: 'A note.', next: 'Chapter 2.',
  activities: [{
    kind: 'words', ref: 'ms:chapter:1:words', title: { en: 'Chapter 1 · Words', ja: '第1課・単語', ms: 'Bab 1 · Perkataan' }, chapter: 1, at: iso(-1), seconds: 600, asked: 4, right: 3,
    covered: [{ id: 'ms-c01-001', type: 'word', text: 'saya', meaning: { en: 'I', ja: '私' } }, { id: 'g', type: 'point', text: 'ialah' }],
    mistakes: [{ id: 'ms-c01-001', text: 'saya', meaning: { en: 'I', ja: '私' }, answers: ['awak', null], right: 'saya', times: 2 }],
  }],
}];

const put = (page, state, teacher) =>
  page.evaluate(
    ([s, tp, cs]) =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('katakata', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('kv');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction('kv', 'readwrite');
          tx.objectStore('kv').put(s, 'state');
          tx.objectStore('kv').put(tp, 'teacher');
          tx.objectStore('kv').put(cs, 'classes:me');
          // A second student, so the class above brings the reminder to save a copy.
          const at = '2026-12-01T00:00:00.000Z';
          tx.objectStore('kv').put({ active: 'me', list: ['me', 'a11y-2'].map((id) => ({ id, name: id, createdAt: at, chapter: 1, words: 0 })) }, 'slots');
          tx.oncomplete = () => (req.result.close(), resolve());
          tx.onerror = () => reject(tx.error);
        };
      }),
    [state, teacher, CLASSES],
  );

const shown = (page, sel) => page.locator(sel).first().isVisible().catch(() => false);
const tap = (page, sel) => page.locator(sel).first().click({ timeout: 5000 });

/** What the question on screen looks like: its direction and whether it is answered by tiles, options or a picture. */
const kindOf = (page) =>
  page.evaluate(() => {
    const q = document.querySelector('[data-dir], .ujian-run');
    const has = (s) => !!document.querySelector(s);
    const by = has('.tiles-bank') ? 'tiles' : has('.cari-obj') ? 'board' : has('.opt') ? 'options' : has('.kad-show') ? 'say' : 'card';
    return `${q?.dataset.dir ?? q?.dataset.kind ?? ''}${by}`;
  });

/** Answer the question on screen: a wrong option on even turns, the first one there otherwise; tiles are all placed and checked. */
async function answer(page, turn) {
  if (await shown(page, '.tiles-bank .tile')) {
    for (let i = 0; i < 20 && (await shown(page, '.tiles-bank .tile')); i++) await tap(page, '.tiles-bank .tile');
    await page.locator('.nm-check, .susun-check, .step-body .btn-primary').first().click({ timeout: 5000 });
  } else if (await shown(page, '.kad-show')) {
    await tap(page, '.kad-show');
  } else {
    const wrong = page.locator('.opt[data-right=false]:enabled').first();
    const right = page.locator('.opt[data-right=true]:enabled').first();
    const pick = turn % 2 ? right : wrong;
    if (await pick.isVisible().catch(() => false)) await pick.click();
    else await page.locator('.opt:enabled, .cari-obj:enabled').nth(turn % 3).click({ timeout: 5000 });
  }
}
const verdict = (page) => page.evaluate(() => (document.querySelector('.opt-correct, .obj-correct, .feedback.ok') ? 'right' : 'wrong'));

/** Play from the question on screen to the summary, auditing each kind of question once before it is answered, and once right and once wrong after. */
async function play(page, name, where, max = 40) {
  const seen = new Set();
  const once = async (k) => !seen.has(k) && (seen.add(k), await audit(page, where(`${name}-${k}`)));
  for (let turn = 0; turn < max; turn++) {
    if (await shown(page, '.summary')) return void (await audit(page, where(`${name}-summary`)));
    const kind = await kindOf(page);
    await once(kind);
    if (kind !== 'card') {
      await answer(page, turn);
      await once(`${kind}-${await verdict(page)}`);
    }
    if (await shown(page, '.rate-row')) await tap(page, '.rate-good');
    else await page.locator('.nm-next:visible, .btn-next:visible').first().click({ timeout: 5000 });
    await page.waitForTimeout(60);
  }
}

const ACTS = {
  async round(page, name, where) {
    await audit(page, where(name));
    await tap(page, '.nm-play');
    await play(page, name, where);
  },
  async session(page, name, where) {
    await tap(page, '.today');
    await play(page, name, where, 60);
  },
  async dialogue(page, name, where) {
    await tap(page, '.dialogue-box .btn');
    await play(page, name, where);
  },
  async cari(page, name, where) {
    await tap(page, '.list-item');
    await play(page, name, where, 6);
  },
  async susun(page, name, where) {
    await audit(page, where(name));
    await tap(page, '.list-item');
    await play(page, name, where, 4);
  },
  async chip(page, name, where) {
    await page.locator('.chip:not(.chip-add)').first().click({ timeout: 5000 });
    await audit(page, where(name));
    await tap(page, '.jaring-word .linklike');
    await audit(page, where(`${name}-hook`));
  },
  async laju(page, name, where) {
    await audit(page, where(name));
    await tap(page, '.btn-big');
    await audit(page, where(`${name}-run`));
  },
  async bacaan(page, name, where) {
    if (await shown(page, '.bacaan-meanings')) await tap(page, '.bacaan-meanings');
    await audit(page, where(name));
    for (const q of await page.locator('.bacaan-q').all()) await q.locator('.bacaan-option').first().click();
    await audit(page, where(`${name}-answered`));
    await tap(page, '[data-mode=listen].bacaan-tab');
    await audit(page, where(`${name}-listen`));
  },
  async jaring(page, name, where) {
    await audit(page, where(name));
    await page.locator('.jaring-node[data-right=false]').first().click();
    await page.locator('.jaring-node[data-right=true]').first().click();
    await audit(page, where(`${name}-slip`));
    for (let i = 0; i < 12 && !(await shown(page, '.jaring-end')); i++) {
      while (await page.locator('.jaring-node[data-right=true]:enabled').count()) await page.locator('.jaring-node[data-right=true]:enabled').first().click();
      if (!i) await audit(page, where(`${name}-done`));
      await tap(page, '.jaring-next');
    }
    await audit(page, where(`${name}-end`));
  },
  async kedai(page, name, where) {
    await tap(page, '.kedai-start');
    for (let i = 0; i < 5; i++) {
      if (!i) {
        await page.locator('.opt[data-right=false]').first().click();
        await audit(page, where(name));
      }
      await tap(page, '.opt[data-right=true]');
      await tap(page, '.kedai-next');
      if (!i) {
        await tap(page, '.kedai-purse .kedai-money:last-child'); // the smallest coin: no price is that low
        await tap(page, '.kedai-pay');
        await audit(page, where(`${name}-money`));
      }
      await tap(page, '.kedai-help');
      await tap(page, '.kedai-pay');
      if (!i) await audit(page, where(`${name}-paid`));
      await tap(page, '.kedai-next');
    }
    await audit(page, where(`${name}-end`));
  },
  async cakap(page, name, where) {
    await audit(page, where(name));
    await tap(page, '.cakap-said');
    await audit(page, where(`${name}-said`));
    for (let i = 0; i < 9 && !(await shown(page, '.cakap-end')); i++) {
      if (await shown(page, '.cakap-said') && !(await shown(page, '.cakap-next'))) await tap(page, '.cakap-said');
      await tap(page, '.cakap-next');
    }
    await audit(page, where(`${name}-end`));
  },
  async cakapRole(page, name, where) {
    await audit(page, where(name));
    await tap(page, '.cakap-as');
    await audit(page, where(`${name}-turn`));
    for (let i = 0; i < 40 && !(await shown(page, '.cakap-end')); i++) {
      if (!(await shown(page, '.cakap-next'))) await tap(page, '.cakap-said');
      if (i === 2) await audit(page, where(`${name}-log`));
      await tap(page, '.cakap-next');
    }
    await audit(page, where(`${name}-end`));
  },
  async cerita(page, name, where) {
    await tap(page, '.cerita-words summary');
    if (await shown(page, '.cerita-meanings')) await tap(page, '.cerita-meanings');
    await audit(page, where(name));
    for (const q of await page.locator('.bacaan-q').all()) await q.locator('.bacaan-option').first().click();
    await audit(page, where(`${name}-answered`));
    await tap(page, '[data-mode=listen].bacaan-tab');
    await audit(page, where(`${name}-listen`));
  },
  async ujian(page, name, where) {
    const seen = new Set();
    for (let i = 0; i < 20 && (await shown(page, '.ujian-run')); i++) {
      const kind = await kindOf(page);
      if (!seen.has(kind)) await audit(page, where(`${name}-${kind}`));
      seen.add(kind);
      await (i % 3 ? page.locator('.ujian-opt').first().click() : tap(page, '.ujian-skip'));
    }
    await page.locator('.ujian-results').waitFor({ timeout: 5000 });
    await audit(page, where(`${name}-results`));
  },
  /** Revision: a stretch with its lists open, then its mixed practice. */
  async kaji(page, name, where) {
    if (await shown(page, '.kaji-rest summary')) await tap(page, '.kaji-rest summary');
    await audit(page, where(name));
    await tap(page, '.kaji-start');
    await play(page, name, where, 60);
  },
  /** The same at level 3, where a word is heard and not seen. */
  async kajiHear(page, name, where) {
    await tap(page, '.kaji-level[data-level="3"]');
    await ACTS.kaji(page, name, where);
  },
  async kajiTest(page, name, where) {
    await tap(page, '.kaji-test');
    await ACTS.ujian(page, name, where);
  },
  /** The students on Home, one tap away. */
  async switch(page, name, where) {
    await tap(page, '.home-who .slot-banner');
    await page.locator('.switch-list').waitFor();
    await audit(page, where(name));
  },
  async ask(page, name, where) {
    await page.locator('.screen > .row .btn').first().click();
    await page.locator('.sheet').waitFor();
    await audit(page, where(name));
    await page.locator('.sheet textarea').fill('?');
    await tap(page, '.sheet .btn-primary');
    await page.locator('.toast').waitFor();
    await audit(page, where(`${name}-toast`));
  },
  async send(page, name, where) {
    await page.locator('.screen > .row .btn-primary').first().click();
    await page.locator('.sheet').waitFor();
    await audit(page, where(name));
  },
  async delete(page, name, where) {
    await tap(page, '.q-item .btn');
    await page.locator('.sheet .btn-danger').waitFor();
    await audit(page, where(name));
  },
  /** A trainer's hub, then each of its charts. */
  async charts(page, name, where) {
    await audit(page, where(name));
    const buttons = page.locator('.card-box .btn-ghost.btn-small');
    for (let i = 0; i < (await buttons.count()); i++) {
      await buttons.nth(i).click();
      await page.locator('.sheet').waitFor();
      await audit(page, where(`${name}-chart-${i + 1}`));
      await page.keyboard.press('Escape');
    }
  },
  async flag(page, name, where) {
    await tap(page, '.flag-fab');
    await page.locator('.sheet').waitFor();
    await audit(page, where(name));
  },
  async lang(page, name, where) {
    await page.locator('.head-actions button').first().click();
    await page.locator('.sheet').waitFor();
    await audit(page, where(name));
  },
  async quit(page, name, where) {
    await tap(page, '.today');
    await page.locator('.session-bar .icon-btn').first().click();
    await page.locator('.sheet').waitFor();
    await audit(page, where(name));
  },
  async howto(page, name, where) {
    await tap(page, '.today');
    await page.locator('.session-bar .icon-btn').nth(1).click();
    await page.locator('.sheet').waitFor();
    await audit(page, where(name));
  },
  async lesson(page, name, where) {
    await page.locator('.lesson-stage-btn[data-stage=grammar]').click();
    await audit(page, where(name));
    // A practice screen opened from the lesson carries the chip back to it.
    await tap(page, '.lesson-step[data-kind=route]');
    await page.locator('#lesson-chip').waitFor();
    await audit(page, where(`${name}-chip`));
  },
  /** The quick class: the setup, the plan, every kind of part, every speaking card in it, and the end. */
  async kilat(page, name, where) {
    await page.selectOption('.kilat-upto', { index: 11 });
    await page.click('[data-choice=minutes] [data-value="120"]');
    await page.click('[data-choice=pace] [data-value=brisk]');
    await audit(page, where(name));
    await tap(page, '.kilat-make');
    await page.locator('.kilat-plan').waitFor();
    await audit(page, where(`${name}-plan`));
    await tap(page, '.kilat-start');
    await page.locator('.kilat-run').waitFor();
    const seen = new Set();
    const n = await page.locator('.lesson-stage-btn').count();
    for (let i = 0; i < n; i++) {
      await page.locator('.lesson-stage-btn').nth(i).click();
      const kind = await page.locator('.kilat-run').getAttribute('data-kind');
      if (!seen.has(kind)) await audit(page, where(`${name}-${kind}`));
      seen.add(kind);
      const cards = await page.locator('.lesson-step[data-kind=talk]').count();
      for (let k = 0; k < cards; k++) {
        await page.locator('.lesson-step[data-kind=talk]').nth(k).click();
        const task = await page.locator('.kilat-talk').getAttribute('data-task');
        if (!seen.has(task)) await audit(page, where(`${name}-card-${task}`));
        seen.add(task);
        if (await shown(page, '.kilat-show')) await tap(page, '.kilat-show');
        if (await shown(page, '.kilat-help')) await tap(page, '.kilat-help');
        await audit(page, where(`${name}-card-${task}-help`));
        // A mark goes on to the next card, or back to the class after the last one: only a set of cards still needs «back».
        const more = await shown(page, '.kilat-talk .topbar .pill');
        await tap(page, '.kilat-mark[data-ok=false]');
        if (more) {
          await page.locator('.kilat-talk[data-card="1"]').waitFor();
          await page.locator('.kilat-talk .topbar .icon-btn').first().click();
        }
        await page.locator('.kilat-run').waitFor();
      }
      if (kind === 'recall' && !seen.has('words')) {
        seen.add('words');
        await page.locator('.lesson-step').first().click();
        await audit(page, where(`${name}-words`));
        await page.keyboard.press('r');
        await audit(page, where(`${name}-words-shown`));
        await tap(page, '.cl-exit');
        await page.locator('.kilat-run').waitFor();
      }
    }
    await tap(page, '.kilat-finish');
    await page.locator('.kilat-done').waitFor();
    await audit(page, where(`${name}-done`));
    await tap(page, '.kilat-close');
  },
  async answers(page, name, where) {
    await page.locator('.guru-item, .guru-section, .card-box').first().waitFor();
    await page.keyboard.press('r');
    await audit(page, where(name));
  },
  /** Every activity of one source of a launcher tab: its first slide, a choice, the answer, and the end. */
  async launch(page, name, where, tab, reopen) {
    const open = async () => {
      if (await shown(page, `[data-tab=${tab}]`)) await tap(page, `[data-tab=${tab}]`);
      await page.locator('.launch-item').nth(tab === 'chapters' ? 3 : 0).click();
      await page.locator('.launch-act').first().waitFor();
    };
    await open();
    await audit(page, where(name));
    const acts = await page.locator('.launch-act').evaluateAll((els) => els.map((e) => e.dataset.act));
    for (const act of acts) {
      await reopen();
      await open();
      await tap(page, `[data-act=${act}]`);
      await tap(page, '.launch-start');
      await page.locator('.class-run').waitFor();
      if (act === 'dialogue' || act === 'xdialogue') await page.keyboard.press('ArrowRight');
      await audit(page, where(`${name}-${act}`));
      if (act === 'explore') continue;
      await page.keyboard.press('1');
      await page.keyboard.press('r');
      await page.keyboard.press('h');
      await audit(page, where(`${name}-${act}-answer`));
      if (act !== 'check' && act !== 'nombor') continue;
      for (let i = 0; i < 40 && !(await shown(page, '.class-run[data-kind=done]')); i++) await page.keyboard.press('ArrowRight');
      await audit(page, where(`${name}-${act}-end`));
    }
  },
};

async function screens(page, cfg, where) {
  // A session or a class run holds the router, so every screen starts from a fresh page with the same learner.
  const seeded = learner({ lang: cfg.lang, palette: cfg.palette }, cfg.course);
  const open = async (hash) => {
    await page.goto(BASE + 'manifest.webmanifest'); // same origin, no app: nothing saves over the learner
    await put(page, seeded, { on: !!cfg.teacher, translations: false, lajuTimer: false, autoplay: false });
    await page.goto(BASE + hash);
    await page.locator('#app > *:not(.boot)').first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(150);
  };
  for (const [name, hash, act] of cfg.screens) {
    try {
      await open(hash);
      const [kind, arg] = (act ?? '').split(':');
      if (kind) await ACTS[kind](page, name, where, arg, () => open(hash));
      else await audit(page, where(name));
    } catch (e) {
      errors.push(`${where(name)}: ${e.message.replace(/\x1b\[\d+m/g, '').split('\n').slice(0, 8).join(' | ').slice(0, 500)}`);
    }
  }
}

/** A new device: every panel of the first run. */
async function onboarding(page, cfg, where) {
  await page.goto(BASE + `?lang=${cfg.lang}`);
  await page.locator('.onboarding').waitFor();
  await audit(page, where('language'));
  await page.locator('.lang-pick .btn').nth(['ja', 'en', 'ms'].indexOf(cfg.lang)).click();
  await page.locator('.course-pick').waitFor();
  await audit(page, where('course'));
  await page.locator('.course-ms').click();
  await page.locator('.onboarding .btn-audio').waitFor();
  await audit(page, where('voice'));
  await page.locator('.onboarding .row .btn-ghost').click();
  await page.locator('.onboarding .note').waitFor();
  await audit(page, where('no-voice'));
  await page.locator('.onboarding .btn-primary.btn-wide').last().click();
  await page.locator('.start-first').waitFor();
  await audit(page, where('start'));
  await page.locator('.start-look').click();
  await page.locator('.home-first').waitFor({ timeout: 5000 });
  await audit(page, where('first-home'));
  await page.locator('.today').click();
  await page.locator('.first-tip').waitFor();
  await audit(page, where('first-practice'));
  await page.goto(BASE + '#/');
  await page.reload();
  await page.locator('.home-help').click();
  await page.locator('.sheet').waitFor();
  await audit(page, where('help'));
}

/** A learner who pauses: the tip and the outline round the options. The page's clock is turned on, so nothing really waits. */
async function nudge(page, cfg, where) {
  await page.goto(BASE + 'manifest.webmanifest');
  await put(page, learner({ lang: cfg.lang, palette: cfg.palette, nudge: true }), { on: false });
  await page.clock.install();
  await page.goto(BASE + '#/silap/ms/di/d');
  await tap(page, '.nm-play');
  await page.clock.runFor(65000);
  await page.clock.resume();
  await page.locator('.nudge-tip:not([hidden])').waitFor({ timeout: 5000 });
  await audit(page, where('tip'));
}

/** The Teacher Desk: empty, with two student files, with one student open. */
async function desk(page, cfg, where) {
  await page.goto(BASE + 'teacher/');
  await page.locator('.drop').waitFor();
  await audit(page, where('empty'));
  await page.evaluate((r) => localStorage.setItem('katakata-teacher-desk', JSON.stringify(r)), [report('Aiko'), report('Ken')]);
  await page.reload();
  await page.locator('.desk-student').first().waitFor();
  await audit(page, where('two-students'));
  await tap(page, '.desk-student');
  await page.locator('.desk-student-view').waitFor();
  await audit(page, where('one-student'));
}

// ---------------------------------------------------------------- run

const browser = await chromium.launch();
const queue = CONFIGS.filter((c) => c.name.includes(ONLY));
const total = queue.length;
async function worker() {
  for (let cfg = queue.shift(); cfg; cfg = queue.shift()) {
    const t0 = Date.now();
    const context = await browser.newContext({ ...(cfg.device ?? PHONE), colorScheme: cfg.scheme, reducedMotion: 'reduce', serviceWorkers: 'block' });
    // The Google Form is never called from here, and nothing else outside the page is needed.
    await context.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', (e) => pageErrors.push(`${cfg.name}: ${e.message}`));
    const where = (screen) => `${screen}@${cfg.name}`;
    try {
      await (cfg.run ?? screens)(page, cfg, where);
    } catch (e) {
      errors.push(`${cfg.name}: ${e.message.replace(/\x1b\[\d+m/g, '').split('\n').slice(0, 12).join(' | ').slice(0, 700)}`);
    }
    console.log(`audited ${cfg.name} (${Math.round((Date.now() - t0) / 1000)} s)`);
    await context.close();
  }
}
try {
  await Promise.all(Array.from({ length: WORKERS }, worker));
} finally {
  await browser.close();
  server.kill();
}

// Report: worst first. "where" is condensed to screens and configs so a palette-only problem is easy to spot.
const ORDER = { critical: 0, serious: 1, moderate: 2, minor: 3 };
const list = [...rules.entries()].sort((a, b) => (ORDER[a[1].impact] ?? 9) - (ORDER[b[1].impact] ?? 9) || b[1].nodes - a[1].nodes);
const short = (xs, n = 25) => xs.slice(0, n).join(', ') + (xs.length > n ? ` and ${xs.length - n} more` : '');
const summary = [];
for (const [id, r] of list) {
  const at = [...r.where].map((w) => w.split('@'));
  const on = [...new Set(at.map((w) => w[0]))];
  const configs = [...new Set(at.map((w) => w[1]))];
  const samples = [...r.samples.values()];
  summary.push({ id, impact: r.impact, wcag: r.wcag, help: r.help, nodes: r.nodes, screens: on, configs, samples });
  console.log(`\n[${r.impact}${r.wcag ? '' : ', best practice'}] ${id}: ${r.help} (${r.nodes} elements)`);
  console.log(`  screens: ${short(on)}`);
  console.log(`  configs: ${configs.length === total ? 'all' : configs.join(', ')}`);
  for (const s of samples) console.log(`  - ${s.where}: ${s.target}\n      ${s.html}\n      ${s.why}`);
}
if (contrast.size) {
  console.log(`\nColour pairs below the contrast minimum (${contrast.size}):`);
  for (const [key, c] of [...contrast.entries()].sort((a, b) => a[1].ratio - b[1].ratio)) {
    const at = [...c.where].map((w) => w.split('@'));
    console.log(`  ${key}: ${c.ratio} (needs ${c.need}) in ${short([...new Set(at.map((w) => w[1]))])}; on ${short([...new Set(at.map((w) => w[0]))], 4)}; e.g. ${[...c.targets].join(' | ')}`);
  }
}
const pairs = [...contrast.entries()].map(([pair, c]) => ({ pair, ratio: c.ratio, need: c.need, where: [...c.where], targets: [...c.targets] }));
fs.writeFileSync(`${OUT}/a11y.json`, JSON.stringify({ audits, rules: summary, contrast: pairs, errors, pageErrors }, null, 2));
if (errors.length) console.log(`\nScreens that could not be checked (${errors.length}):\n  ${errors.join('\n  ')}`);
if (pageErrors.length) console.log(`\nPage script errors (${pageErrors.length}):\n  ${[...new Set(pageErrors)].slice(0, 10).join('\n  ')}`);

const blocking = summary.filter((r) => r.wcag && (r.impact === 'serious' || r.impact === 'critical'));
console.log(`\n${audits} audits in ${total} configurations: ${summary.length} rules broken, ${blocking.length} of them serious or critical WCAG rules.`);
if (process.env.A11Y_STRICT === '1' && (summary.length || errors.length || pageErrors.length || !audits)) process.exit(1);
process.exit(0);
