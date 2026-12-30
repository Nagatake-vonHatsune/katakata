# Kata-Kata · マレー語 ことば道場

A free, offline Malay word trainer for Japanese adults, built for Sam's class.
It's a static PWA: no accounts, no analytics, no server. Learner data leaves the
device only when the learner exports it.

*Satu kata, satu langkah.* 一語ずつ、一歩ずつ。

- Student app: `/` (Japanese, English or Malay interface; the first screen asks, and the 🌐 button on every screen changes it)
- Settings: `/#/settings` (language, display, sound). Records (`/#/rekod`) holds stamps, progress and the savefile.
- Language links for sharing: `/?lang=ja`, `/?lang=en`, `/?lang=ms`
- Teacher Desk: `/teacher/` (drop in student files, memory cards or progress reports; merge questions, mistakes across the class, a per-student view, print the class agenda)
- Version **0.10.0**, a 1.0 release candidate: see [docs/RELEASE-1.0.md](docs/RELEASE-1.0.md) and [CHANGELOG.md](CHANGELOG.md).

With the English or Malay interface, word meanings are shown in English (the Vocab Bank has English
and Japanese glosses). Katakana hints only appear in the Japanese interface.

## Features

| Spec item | Where |
|---|---|
| First visit: language of the screens, language to learn, sound check, how to start (first 3 words, something fun, look around) | `src/views/onboarding.ts`, `src/core/firstvisit.ts` |
| Kelas chapters 1 to 18 (Stage 1 and Stage 2; chapter 18 is a review pack), 22 Dunia scenes (20 Stage 1, the chapter 10 picture scene, the practice pool), 9 Jambatan scenes and 18 ⚡ stages (67 packs, 1995 cards) | `content/ms/` (packs with `"status": "live"`) |
| 今日の練習: due reviews, then 5–8 new words, one frame drill, one Cari Benda round | `src/core/session.ts` |
| Kad Kata, Cari Benda, Susun Ayat | `src/games/<id>/` (common `Game` interface) |
| Cerita: a graded story per chapter, read or listened to, with questions (`#/cerita`) | `content/cerita/`, `src/views/cerita.ts` |
| Jaring! (`#/jaring/main`), Kedai Tanaka (`#/kedai`), Cakap (`#/cakap`) | `src/views/jaring-game.ts`, `kedai.ts`, `cakap.ts` |
| 授業の準備 (Sedia Kelas) with "Ready" stamp | `src/views/modes.ts` |
| 先生に質問 + 先生に送る (preview, untick sections, share sheet or download) | `src/views/tanya.ts` |
| Savefile export / import (checksum, preview, merge or replace) | `src/core/savefile.ts`, `src/views/rekod.ts` |
| Stamp card, gentle streak (one rest day allowed), weekly backup reminder | `src/core/progress.ts` |
| Teacher Desk: merge, duplicate counts, prep table, weakest words, A4 agenda | `teacher/`, `src/teacher/` |
| Offline after first visit | service worker generated at build (`src/sw-template.js`); a half-finished update is not taken, and a page with a failed script or style opens again by itself (`src/page-guard.js`) |
| 話匠へ: hand words on to Hanashishou (stage 3, Jambatan) | `src/core/bridge.ts`, `src/views/jambatan.ts` |
| 🔥 checkpoints per chapter (class prep, the chapter dialogue passed at 60 % first time, every word known) and the optional ⚡ stage («4 ⚡»: extension words, harder frames with decoy tiles, a dialogue with reply steps, Cari Benda ⚡ where there are pictures; «⚡ soon» where no stage exists yet) | `src/core/progress.ts`, `src/core/session.ts`, `src/views/stretch.ts`, `src/games/reply/` |
| Points (speed bonus, combo, personal bests; never subtracted) and the 60-second Laju! ⏱️ round | `src/core/score.ts`, `src/views/points.ts`, `src/views/laju.ts` |
| 🏅 Revision (`#/kaji`, `#/kaji/<stretch>`, every course): finished chapters as blocks of three, stages and everything so far; mixed practice, a timed test, three levels, weak words and ideas first | `src/core/kaji.ts`, `src/views/kaji.ts` |
| ⚡ Quick class (`#/kilat`, every course): a revision class for the length, pace and chapters chosen, another one each time; timed parts, speaking cards the teacher marks, any part can be swapped | `src/core/kilat.ts`, `src/core/kilat-store.ts`, `src/views/kilat.ts` |
| Colour palettes (Kancil Green, First Sound Cyan, Royal Red Gold, Rebel Blue) and text size S–XL | `src/views/settings.ts`, `src/styles.css` |
| 🎓 Teacher mode (Settings): projector layout, class launcher, teacher-paced slides with keys and clicker, class runs that never change learner data, including Sudah & Selalu, Lebih & Paling, Sebab & Kalau and Warna & Saiz ([guide](docs/teacher-guide.md), [keys](docs/teacher-mode-keys.md)) | `src/core/teacher.ts`, `src/core/classroom.ts`, `src/views/classroom.ts`, `src/views/teacher.ts` |
| 📘 Guru (teacher mode): each chapter's class material from Cikgu Sensai (lesson plan, grammar, drills, conversation, listening, reading and writing, tasks, culture, unit test; Stage 1: review, A1 test, scripts, administration sheet, record; a grammar point may carry a «drill on screen» link to the matching app screen), open for every chapter, never touching learner data | `content/guru/`, `src/core/guru.ts`, `src/views/guru.ts`, `tools/guru-check.mjs` |
| ⏳ Sudah & Selalu (時制と頻度, `#/kala/ms`): when things happen and how often, Malay only, Level 1 (chapter 4 words), open from day one; Level 2 (`#/kala/ms/<part>/2`, A2) at chapters 9 to 11 («di-» verbs and «pagi tadi», ber- verbs and «setiap pagi … pukul …», meN- verbs), with a level selector and separate records; timeline, week-strip and % ladder explorer, 8-question rounds, Hanashishou episode links; also a teacher-mode tab (⏳, Level 1 or 2, explorer on the TV plus an 8-slide round, nothing written to learner data), Guru drill links on chapters 4 and 9 to 11, Sedia Kelas buttons at 4, 9, 10 and 11 | `src/core/kala.ts`, `src/views/kala.ts`, `src/views/kala-charts.ts` |
| ⚖️ Lebih & Paling (比較, `#/banding/ms`): comparing in Malay (lebih, kurang, sama, paling, sangat, terlalu, yang mana), Malay only, Level 1 (chapter 6 words), open from day one; Level 2 (`#/banding/ms/<part>/2`, A2) at chapter 16 (distance and age, «sama umur», «Siapa», and «ter»: termurah against tertinggal), with a level selector and separate records; bars and a gauge you move, 8-question rounds graded by what the picture shows; also a teacher-mode tab (⚖️) and drill links on Guru chapter 6 | `src/core/banding.ts`, `src/views/banding.ts`, `src/views/banding-charts.ts` |
| 🪜 Concept ladders (`#/konsep`, `#/konsep/<id>`): the 21 concepts of `concepts.json`, one page per concept with a block for Malay and one for English, rungs A1 to C1, each pointer a readable line (Kata-Kata routes and chapter lines open in the app, Hanashishou pointers open Hanashishou with a «← Kata-Kata» chip back to the page, GAP shown as «not yet», English rungs «level not yet verified»); a «See the whole ladder» line on the Sudah & Selalu, Lebih & Paling, Sebab & Kalau, Warna & Saiz and Nombor & Masa hubs; read-only, no teacher mode | `src/core/konsep.ts`, `src/core/pointers.mjs`, `src/views/konsep.ts` |
| 🔗 Sebab & Kalau (つなぎ言葉, `#/sambung/ms`): joining sentences in Malay (sebelum, selepas, sebab, kerana, tetapi, kemudian, kalau), Malay only, Level 1, each part open from the chapter that teaches it (4, 5, 7); Level 2 (`#/sambung/ms/<part>/2`, A2) at chapter 14 (sambil, jadi, supaya, walaupun, mula-mula … akhirnya, jika), with a level selector and separate records; step strips, reasons, 👍/👎 points, routes and condition forks, 8-question rounds graded by what the picture shows; also a teacher-mode tab (🔗, Level 1 or 2), Guru drill links on chapters 4, 5, 7 and 14 and Hanashishou episode links | `src/core/sambung.ts`, `src/core/sambung2.ts`, `src/views/sambung.ts`, `src/views/sambung-charts.ts` |
| 🎨 Warna & Saiz (形容詞, `#/sifat/ms`): Malay adjectives at chapter 5 in seven parts (colours, opposite pairs, noun + adjective order, tidak / bukan, yang, taste with «rasa», feelings with «saya rasa»), and «Yang mana?» from chapter 6; Level 2 (`#/sifat/ms/<part>/2`) at chapters 8 (things you buy: colour, size, price, colour + size on one thing) and 15 (people, clothes with «memakai» or the everyday «pakai», with a hat, trousers and hair, lost things, shades with «gelap» or «tua», «yang» + a clause), with a level selector and separate records; Malay only; inline SVG pictures with colour names (in the interface language) for colour-blind learners, a Read-first card before Play, 8-question rounds graded by what the picture shows; also a teacher-mode tab (🎨, Level 1 or 2), Guru chapter 5, 8 and 15 drill links, Sedia Kelas buttons at chapters 5, 8 and 15 and Hanashishou episode links | `src/core/sifat.ts`, `src/views/sifat.ts`, `src/views/sifat-pictures.ts`, `src/views/readfirst.ts` |
| 💾 Memory cards (savefile), 📄 progress reports (HTML), the mistake log, 👥 student slots (teacher mode) | `src/core/savefile.ts`, `src/core/progressreport.ts`, `src/core/mistakes.ts`, `src/core/slots.ts`, `src/views/memorycard.ts`, `src/views/students.ts` |

Also in: Japanese-first UI with an English toggle, やり方 cards and a `?` button on every activity,
わからない on every question, no red crosses (misses come back later in the session),
katakana hints that fade after three showings, ⚑ content reports, light/dark mode,
a simple 単語ネット word list with "my hook" notes.

## Content

**Malay vocabulary source of truth:** the Google Sheet "Malay Vocabulary Ledger" (see `content/ledger/README.md`).
Changes start there, are logged in its Journal, and are pushed to the content files below.
The multilingual tabs (Senses, English, Japanese, Links) are seeded but not yet imported: `content/ledger/seed/`
(phase P1 of the multilingual ledger design note v2; `python3 -I tools/ledger/seed_multilingual.py`).

One JSON file per chapter or scene, validated against `content/schema/pack.schema.json`.
Card fields follow the shared Hanashishou format: `id, lang, term, gloss_en, gloss_ja, pos,
affix_tag, note, links[], scene, chapter, image`.

- Master workbook: `content/source/2026-11-12_KataKata_VocabBank_v5.xlsx`. v3 added four scenes (Bank dan pos,
  Cuti ke pantai, Telefon baru, Rumah terbuka Hari Raya); v4 adds five colloquial ones (Lepak di kedai mamak,
  Sembang di pantri, Gambar bayi, Main badminton, Simpulan bahasa harian), built by `tools/make_vocab_bank_v4.py`.
  v5 is the clean-up after Cikgu Sensai Stage 1 (new cards from ledger rows L-0983 to L-1088, moved and removed cards,
  corrected notes and frames, the general "Rumah terbuka" scene and a new "Salam di pejabat" scene), built by
  `tools/make_vocab_bank_v5.py`; see [docs/CLEANUP-2026-11-12.md](docs/CLEANUP-2026-11-12.md).
  v6 adds the Stage 2 chapter packs from the ledger and Cikgu Sensai's Stage 2 plan, one function per chapter in
  `tools/make_vocab_bank_v6.py` (chapters 10 to 18; see [docs/STAGE-2-c10-report.md](docs/STAGE-2-c10-report.md),
  [docs/STAGE-2-c11-c18-report.md](docs/STAGE-2-c11-c18-report.md) and the
  chapter template in [docs/HANDOFF.md](docs/HANDOFF.md)). All v3 to v6 rows are Claude drafts.
- Only packs with `"status": "live"` ship in the app (set by `live_kelas` / `live_dunia` in
  `tools/import-overrides.json`). All packs are live at the moment.
- Re-import from the workbook: `python3 -I tools/import_vocab_bank.py content/source/2026-11-13_KataKata_VocabBank_v6.xlsx`
- Japanese frame meanings, scene titles and Cari Benda emoji live in `tools/import-overrides.json`, together with
  `sedia_kelas_review` (cards that moved to another chapter but are still reviewed in the chapter's Sedia Kelas list).
  The Dunia tab may carry a `Note` column (one line per card, e.g. the festival notes).
- Content checks (also run by `npm run build` and CI): `npm run content:check`
  - schema check on every pack
  - stage-aware affix guard: the rules (affix gates, whole words, look-alike roots, register pairs, Indonesian forms) are
    maintained here in `content/rules/` (since 30 Nov 2026; origin Cikgu Sensai `7e436f3`, see `SOURCE.json`), read by
    `tools/stage-rules.mjs`, which also checks the rule data against the ledger (whole words, ter- superlatives, `malay-roots.json`). Every text is checked at its own chapter; chunk exemptions count only from their own chapter.
    Stage 2 packs (chapter 10 on) and ⚡ packs must also use only ledger words placed by their chapter. The 232 fixtures run
    in the unit tests; se- and ter- forms with no ledger row pass only from the chapter Guru teaches them (`affix_senses`), and a form with its own row is a whole word from that row's chapter. Check a line before writing it: `node tools/stage-check.mjs 10 "Pukul berapa kita bertolak?"`
  - link check (targets exist; pair links only to same or earlier chapter)
- ⚡ stages of the English and Japanese courses: `content/en/stretch/xNN.json` and `content/ja/stretch/xNN.json`, chapters 1 to 18, checked by `tools/course-check.mjs`.
- ⚡ stages: `content/ms/stretch/xNN.json` (kind `stretch`), built by `python3 -I tools/build_stretch.py N` from the ledger
  rows placed «ChN (extension)» and the hand-written `content/source/stretch/xNN.json`; shipped through `live_stretch` in
  `tools/import-overrides.json`. ⚡ 1 to 18 exist (⚡ 4 pilot, 15 Nov 2026; 1 to 3 and 5 to 9 Build B1, 10 to 18 Build B2, 17 Nov 2026; Sam's fixes and a new ⚡ 17 dialogue in Build B3; ⚡ 18 is a harder review with no cards, done when every frame is built and its dialogue passed). A ⚡ dialogue line may carry a usage note (`note`, `note_ja`), shown directly under its own line. The guard checks a ⚡ pack at its chapter with only its own
  extension rows placed, every check blocking; core packs read extension rows as no row. See [docs/BUILD-A-report.md](docs/BUILD-A-report.md), [docs/BUILD-B1-report.md](docs/BUILD-B1-report.md), [docs/BUILD-B2-report.md](docs/BUILD-B2-report.md) and [docs/BUILD-B3-report.md](docs/BUILD-B3-report.md).
- **Guru (teacher material):** `content/guru/ms/cNN.json`, one file per chapter, validated against
  `content/schema/guru.schema.json` and checked by `tools/guru-check.mjs` inside `npm run content:check`: links to cards, frames
  and grammar points at or before the chapter, 45-minute blocks, the gapped conversation against its model, and every Malay
  string at its chapter with every stage-rule check blocking (Malay is an `ms` field or a «…» span; ‹…› mentions need a source in
  `content/guru/mentions.json`). Ported from Cikgu Sensai (frozen 30 Nov 2026); chapters 1 to 9 and the Stage 1 entry are done
  ([chapter 1](docs/guru-c01-port.md), [chapters 2 to 5](docs/guru-c02-c05-port.md), [chapters 6 to 9 and Stage 1](docs/guru-c06-c09-port.md)), chapters 10 to 18 follow [docs/guru-template.md](docs/guru-template.md). Bundled as a lazy
  chunk (`virtual:katakata-guru`). The shared stage rules now live here (see [AGENTS.md](AGENTS.md)).
- **Concept ladders:** `content/concepts/concepts.json` (21 concepts, rungs A1 to C1 in Malay and English, each rung pointers into Kata-Kata or Hanashishou or an explicit GAP;
  format `content/schema/concepts.schema.json`), the pinned Hanashishou index `content/concepts/hanashishou-index.json` (`npm run concepts:index`) and the generated table
  [docs/concepts.md](docs/concepts.md) (`npm run concepts:doc`). `npm run content:check` resolves every pointer. Changes need Sam's agreement (see [AGENTS.md](AGENTS.md)).
  The pointer grammar, parser and resolver are one pure module, `src/core/pointers.mjs`, shared by the check and by the `#/konsep` screens (`src/core/konsep.ts`, `src/views/konsep.ts`).
- Recorded audio (plan B for phones without a Malay voice): `public/audio/ms/<card-id>.mp3`

**All Japanese text (glosses, frame meanings, scene titles, interface) is a Claude draft and needs a native check before students see it. The Malay interface (`i18n/ms.json`) and the v3/v4 scenes are Claude drafts too.**

## Develop

```bash
npm install
npm run dev        # local dev server
npm run check      # typecheck + unit tests + content check + build
npm run review:fixes -- <csv>   # Sam's Review sheet export: each Fix note beside its source file and key (--pending: rows not yet reviewed)
```

End-to-end smoke test (onboarding → session → ask teacher → send → Teacher Desk → offline):

```bash
npx vite build && npx vite preview --port 4173 &
node tests/e2e/smoke.cjs
node tests/e2e/fun.cjs     # points, Laju!, palettes, text size
node tests/e2e/nombor.cjs  # Nombor & Masa (screenshots to docs/nombor-masa/)
node tests/e2e/kala.cjs    # Sudah & Selalu, four themes (screenshots to docs/sudah-selalu/)
node tests/e2e/teacher.cjs # teacher mode, incl. the ⏳ Sudah & Selalu, ⚖️ Lebih & Paling, 🔗 Sebab & Kalau and 🎨 Warna & Saiz tabs (screenshots to docs/teacher-mode/ and docs/sudah-selalu/)
node tests/e2e/banding.cjs # Lebih & Paling (Level 1 and Level 2) and the first-run deep link (screenshots to docs/lebih-paling/)
node tests/e2e/sambung.cjs # Sebab & Kalau (screenshots to docs/sebab-kalau/)
node tests/e2e/sifat.cjs # Warna & Saiz (screenshots to docs/sifat/)
node tests/e2e/konsep.cjs  # concept ladder screens and the hub links, three interface languages (screenshots to docs/konsep/)
node tests/e2e/cards.cjs   # memory cards, slots, reports, Teacher Desk (screenshots to docs/teacher-mode/cards/)
node tests/e2e/guru.cjs    # the Guru area: phone and TV, keys, answers, no learner data touched (screenshots to docs/guru/)
node tests/e2e/stretch.cjs # 🔥 checkpoints, the 60 % dialogue rule, ⚡ soon, every ⚡ stage (screenshots to docs/stretch-stage/)
```

## Deploy (Cloudflare Workers static assets, free plan)

`wrangler.jsonc` serves `./dist` with no Worker code. With Workers Builds connected to this repo,
set in the Cloudflare dashboard (Worker `katakata` → Settings → Builds):

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy` (default)

Workers Builds does not run Wrangler's custom-build setting, so the build command must be set there.

## Hanashishou continuity

Kata-Kata is the step before [Hanashishou 話匠](https://hanashishou.vonhatsune.workers.dev/), the conversation-practice app.

- **Same scheduler:** SM-2 with Hanashishou's exact card state (`ease, interval, reps, due, lapses`), see
  `src/core/srs.ts`. A word's progress carries over unchanged. Saves from before 0.9.0 (FSRS) migrate on load.
- **Jambatan scenes** (`content/ms/jambatan/`, nine: one per Hanashishou pack that has such words, Social split by topic into four): a card for every word a tagged
  Hanashishou scene meets first (`firstMet` in Hanashishou's `targets/ms/course.json`) that has a live ledger row, 512 cards in all (Build B3),
  ordered by how many scenes use the word. Card text comes from the ledger row; the note gives a real line, the standard partner of a
  spoken form and the scenes. Which scene meets which row is Hanashishou's own audit, kept in `content/bridge/hanashishou-metfirst.json`
  (`tools/bridge-metfirst.sh ../hanashishou` remakes it); `npm run bridge:import` then rebuilds the packs (Hanashishou checkout at
  `../hanashishou`, now `0c6cef2`) and gives the same files on a second run, before or after the ledger write-back.
- **Hand-off:** 話匠へ exports `katakata-words_<name>_<date>.json` (format: `src/core/bridge.ts`, version 1)
  and opens Hanashishou's `#/katakata?ui=<lang>` import screen. Hanashishou adds matching words to its Malay
  deck, sets Malay as the learnt language and suggests a starting band (always 1, after Stage 1 and
  after Stage 2; band 2 is left to Hanashishou's adaptive rule, Sam, 14 Nov 2026). A card with slash alternatives
  («pintu masuk / pintu keluar») is exported under each alternative Hanashishou has, so Hanashishou's whole-word match joins it.
- Cross-app test: build and preview both apps (Kata-Kata on 4173, Hanashishou on 4179), then
  `node tests/e2e/bridge.cjs`.
