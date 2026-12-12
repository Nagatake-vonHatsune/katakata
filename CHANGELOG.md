# Changelog

## Unreleased

- **Lanjutan: Simpulan Bahasa (Sam asked for it, 12 Dec 2026; a pull request).** A new home tile «🧩 Lanjutan» (`#/lanjut`) for advanced trainers after Level 2, opening at chapter 17 (a teacher's device sees it at once). First trainer: Simpulan Bahasa, 41 body-word idioms in seven sets (hati, tangan, kaki, mata, mulut, kepala, tulang · darah · muka), each checked in DBP's PRPM, with its meaning, a word-for-word trap, an example sentence and a usage note; eight-question rounds (meaning, pick, fill the sentence, which body word) through `freshRound`. 29 new ledger rows (L-2067 to L-2095, senses S-2508 to S-2536, links R-3097 to R-3125), sheet first. Practice only, nothing saved. Guard `tests/unit/simpulan.test.ts`, screen test `tests/e2e/lanjut.cjs`. Japanese drafts. No rules or concepts change.
- **The 18 new words are taught (Sam, 12 Dec 2026: «Let's do the teaching of the 18 words in Kata Kata»; a pull request).** Ledger rows L-2048 to L-2065 get a Kelas card each, placed where they fit, with K (place) and J (card ID) written to the sheet and the snapshot: Ch4 tidak lagi (ms-c04-077, beside masih), dalam masa (078); Ch7 laci (ms-c07-067); Ch10 bersedih (ms-c10-046); Ch11 memohon (ms-c11-049); Ch14 sekiranya, dengan syarat, walau bagaimanapun, bergantung kepada (ms-c14-030 to 033); Ch15 permukaan (ms-c15-037); Ch17, where spoken and standard Malay sit side by side, the formal words, titles and notices: telah, hantaran, dukacita dimaklumkan, Tan Sri, Puan Sri, terhadap, mengenai, makluman (ms-c17-026 to 033). ber- and meN- forms come after their affix chapters. Nine formal cards carry the «formal» label (`kelas_register` override, new in `tools/import_vocab_bank.py`). Glosses are the ledger's; every note example passes the stage checker at its chapter; Japanese notes are drafts. Drills: Susun Ayat gains five sentences on c04, c07, c14 and c17 frames; Sebab & Kalau Level 2 shows «sekiranya» beside «jika» and «Walau bagaimanapun, …» beside «namun» as formal readings (review file +77 rows). `shared-meanings.json` remade; kala tests now read telah as a Ch17 word. Packs were not rebuilt whole (the live packs carry gloss edits the builder does not have): the new cards were built by `new18_words()` in `tools/make_vocab_bank_v6.py` and appended to their packs.
- **Bigger pools where repeats were still common (Sam asked for it, 12 Dec 2026; a pull request).** More sentences in the trainer parts that still repeated after fresh rounds, from words each chapter already places (no new ledger rows): A·B·C gains three colours (ungu, coklat, kelabu) and three sets (pisang, mangga, kad), step E 6 → 15 sentences (back-to-back repeats 80 % → 6 %), steps A to D roughly double; Sebab & Kalau «kalau» gains three rules (sedap / masin, bising / sunyi, pahit / manis), 24 → 36 sentences (12 % → 7 %), with decoy swaps at both levels; Level 2 «kemudian» gains seven three-step days, 18 → 32 (13 % → 2 %); Sudah & Selalu «sudah» adds «masak» (sentences and the «Sudah masak?» reply), and Level 2 chapter 9 adds «dimakan», «dibuat», «dibaca» and «ditulis» (30 → 44 sentences). Review files remade (kala, sambung); Japanese drafts.
- **Bacaan: a longer question bank for every passage (Sam asked for it, 12 Dec 2026; a pull request).** Each chapter's passage now has 7 to 11 questions (was 4 or 5; 151 in all, was 77), and a visit asks 4 (5 in chapters 2, 3, 4 and 18) drawn from the bank with `ask`, leaving out the last visits' where it can. New questions ask about every slot as a pick or a true-or-not, plus fixed facts of the passage (times, days, why). All pass the stage checker at their chapter (`tests/unit/bacaan.test.ts`). Japanese drafts.
- **Susun Ayat: other sentences on every Kelas frame (Sam asked for it, 12 Dec 2026; a pull request).** Each of the 110 Kelas frames gains two more sentences on the same pattern (`content/susun/alternatives.json`, 220 sentences, en and ja meanings, Japanese drafts), so Susun Ayat no longer asks the same sentence every time: a run picks the frame's own example or one of its alternatives, leaving out the ones the last two runs used (`pickVariant`, `src/core/susun.ts`, memory only). Tiles, the check, the mistake log, the spoken sentence and the meaning follow the chosen sentence; ⚡ frames with decoys and the classroom frame display keep the one example. Guard `tests/unit/susun.test.ts`: every sentence passes the stage checker at its frame's chapter (no violations, no ledger gaps), no banned word, 3+ tiles, distinct from the example. No ledger, rules or concepts change.
- **Fresh rounds: repeat runs of a drill stop repeating (Sam asked for it, 12 Dec 2026; a pull request).** Every concept trainer round (Sudah & Selalu Malay and English, Lebih & Paling, Sebab & Kalau, Warna & Saiz and A·B·C, Levels 1 and 2) now goes through `freshRound` (`src/core/fresh.ts`): it draws up to 24 candidate rounds and keeps the one that shares the fewest sentences with that drill's last two runs (a repeat of the last run counts double). Back-to-back repeats fall from 4 to 44 % of a round to 0 to 3 % in most parts (measured over 400 runs each; the parts whose pools are small stay higher until they get more sentences). Memory only, nothing saved (rule 9). Bacaan asks its questions in a new order each visit, and a passage may set `ask` (schema) to ask a set drawn from a longer bank, leaving out the last visits' questions where it can (`freshPick`). Tests `tests/unit/fresh.test.ts`, three new cases in `bacaan.test.ts`.
- **Bacaan: a reading and listening passage for every chapter (Sam asked for it, 12 Dec 2026; a pull request).** `#/bacaan/<n>` from a «📖 Reading & listening» button on each Sedia Kelas chapter screen: a few sentences on the chapter's words and frames, with details that change each visit; Read (🔊 per line, meanings in en/ja), Listen (text hidden), read aloud to compare; pick, true-or-not and either/or questions with a score. Practice only, nothing saved. Content `content/bacaan/c01.json` to `c18.json` (schema `content/schema/bacaan.schema.json`), every Malay string checked by the stage checker at its chapter (`tests/unit/bacaan.test.ts`), screen test `tests/e2e/bacaan.cjs`. Japanese drafts pending native review. No ledger, rules or concepts change.
- **A·B·C on the comparison ladder (Sam's yes, 12 Dec 2026).** comparison ms A1 gains `#/sifat/ms/abc` (rule 10, Journal row); `pointers.mjs` and `concepts-check` accept it, the konsep screen labels it «Warna & Saiz · A·B·C: comparing», the Warna & Saiz hub's ladder line lists comparison and describing. `docs/concepts.md` remade.
- **Warna & Saiz · A·B·C: a comparison drill pack (12 Dec 2026, Sam asked for it; a pull request).** `#/sifat/ms/abc`, five steps from Warna & Saiz to Lebih & Paling: A plain adjective (ch5), B «lebih … daripada», C «sama … dengan» and se-, D «paling», E ter- (ch6), each a card with notes and slips plus a round of five (read, pick, build, read, fix). Chapter 16 ter- words on step E's card, linked to Lebih & Paling Level 2. Practice only, nothing saved. Japanese drafts. Guard `tests/unit/sifat-abc.test.ts`, e2e block in `sifat.cjs`. No ledger, rules or concepts change.
- **Lebih & Paling Level 2 on the concept ladder (Sam's yes, 12 Dec 2026).** comparison ms A2 gains `#/banding/ms/lebih/2`, `sama/2`, `paling/2`, `mana/2` and `ter/2` (rule 10, Journal rows). `docs/concepts.md` remade.
- **Eight words for Lebih & Paling Level 2 (Sam, 12 Dec 2026).** Ledger rows L-2042 terdekat, L-2043 terjauh, L-2044 tertua, L-2045 termuda, L-2046 sebaya (Ch16, senses S-2484 to S-2488, links R-3072 to R-3076); L-2047 bas created and retired the same day (bas is core through L-0339 «bas / teksi», Ch7). Kelas c16 cards ms-c16-028 to 034 (the five, plus telefon L-0573 and lupa L-0479). Level 2: ter- superlatives for distance and age, «sebaya dengan» for the same age, the accidents gain «tertinggal telefon», «terlepas bas» and «lupa nama». Review file gains 64 rows. Ledger tests pinned to L-2047; the seed test leaves post-seed rows to content:check.
- **Tenses & Frequency on the concept ladders; Jambatan re-pinned to Hanashishou b9b498c (12 Dec 2026).**
  - `concepts.json` (Sam's OK, rule 10, Journal rows listed in HANDOFF): tense-aspect en A1 `#/kala/en/past`, `#/kala/en/now`; A2 `#/kala/en/future`, `#/kala/en/perfect`; frequency en A1 `#/kala/en/often`; time-dates en A2 `#/kala/en/when`. `pointers.mjs` and `concepts-check` accept `#/kala/en/<part>` on en rungs only (parts from `EN_PARTS`); the konsep screen labels them «⏳ Tenses & Frequency · <part>» (i18n `kala.en.title`). `docs/concepts.md` remade.
  - `content/bridge/hanashishou-ms.json` and `hanashishou-metfirst.json` remade at Hanashishou `b9b498c`: «beg tangan» leaves the word index (the airport scene says «bagasi tangan»), «set» becomes «setuju», and the fon / lupakan example lines follow Hanashishou's rewrites. Jambatan re-run: new card `ms-j-daily-life-128` «bagasi kabin / bagasi tangan» (L-0753, card ID and place written to the sheet and the snapshot), «lepaskan» now cites «Lepaskan saja.» (4 scenes). `shared-meanings.json` remade.
- **Lebih & Paling Level 2: chapter 16, A2 (11 Dec 2026).** Four parts gain a Level 2 at `#/banding/ms/<part>/2` (lebih, sama, paling, mana), and a new part «ter» is Level 2 only.
  - Comparing on two new scenes: distance (dekat, jauh; a bank, shop, school and hospital in km) and age (tua, muda; four named people). The same age is «sama umur», never «sama tua»; people are asked with «Siapa», places with «Yang mana».
  - «ter»: the two ter- of the course side by side, «termurah / terbesar / terbaik» (the most, chapter 6) against «tertinggal / terlupa / terlepas / tertumpah» (by accident, Guru c16 g02 and g06), each accident drawn as a row of icons.
  - A level selector on each part that has both levels, a Level 2 block on the hub from chapter 16, «Bab N» on each ter- example, a Level 2 section and a ter- table in the Comparing chart. Level 1 output unchanged (review rows identical).
  - Records `state.banding2` (migrate, savefile merge), the progress-report line shows both levels; mistakes `banding:ms2:…`.
  - Teacher mode: a Level 1 / Level 2 choice on the ⚖️ tab; nothing written. Guru drill links on c16 g02 and g06. Sedia Kelas «Drill: Lebih & Paling Level 2» at chapter 16 (opens «ter»).
  - Guard `tests/unit/banding2.test.ts`; review file gains 326 Level 2 rows. No change to `content/rules/`, `content/concepts/` or the ledger (proposed pointers and wanted words in HANDOFF).
- **Sebab & Kalau Level 2: chapter 14, A2 (11 Dec 2026).** All five parts gain a Level 2 at `#/sambung/ms/<part>/2`, the linkers of Guru c14 g02 to g08.
  - «sambil» (two things at once, against two in order), «jadi» / «Oleh itu» and «supaya» (a 🎯 goal against a 💡 reason), «walaupun» / «namun», «Mula-mula … kemudian / seterusnya … akhirnya», «jika» beside «kalau».
  - A level selector on each part, a Level 2 block on the hub from chapter 14, «Bab N» on each line, a Level 2 section in both charts. Same item types, true-of-picture marking, curated wrong options. Level 1 output unchanged.
  - Records `state.sambung2` (migrate, savefile merge), the progress-report line shows both levels; mistakes `sambung:ms2:…`.
  - Teacher mode: a Level 1 / Level 2 choice on the 🔗 tab; nothing written. Guru drill links on c14 g02 to g08. Sedia Kelas «Drill: Sebab & Kalau Level 2» at chapter 14.
  - Guard `tests/unit/sambung2.test.ts`; review file gains 586 Level 2 rows. No change to `content/rules/`, `content/concepts/` or the ledger (proposed pointers and wanted words in HANDOFF).
- **Guru print export: lesson plans, handouts and tests print as A4 class handouts (11 Dec 2026; Sam asked for it on 11 Dec; a pull request).**
  - A 🖨 button in the top bar of every Guru chapter and stage screen opens a print screen with the printout that fits the section (the plan → lesson plan, the test → test paper, any other section → class handout). Chapter printouts: Lesson plan, Class handout, Test paper, Answers and scripts, Full teacher copy (review chapter 18 has no handout). Stage printouts: Stage review (Stage 1), Test paper, Listening scripts, Answers and scripts, Full teacher copy, each test, script or key for version A, B or both.
  - Learner copies carry no answer, key, script, timing, drill link or button, and have name, class and date lines and writing lines under the test questions and writing tasks. Teacher copies print the answers and the listening scripts open. Each stage test paper starts a new page.
  - The preview is white paper in every theme; in print only the printout shows. A4 portrait through the browser's own print sheet, which also saves a PDF on a phone or PC. Offline, nothing saved, no learner data read.
  - Routes `#/guru/N/print/<kind>` and `#/guru/stageN/print/<kind>[-a|-b]`; `chapterPrintSpec`, `stagePrintSpec`, `parseStagePrint` in `src/core/guru.ts` (unit tests in `tests/unit/guru.test.ts`); new e2e `tests/e2e/guru-print.cjs`, also in `.github/workflows/e2e.yml`. Strings in English, Japanese and Malay.
  - Not changed: Guru content, `content/rules/`, `content/concepts/`, no ledger rows.
- **Sudah & Selalu gets an English side: Tenses & Frequency, `#/kala/en` (11 Dec 2026; Sam's plan that Kata-Kata becomes the beginner to elementary primer for Malay and English learners; a pull request).**
  - Hub tabs «Bahasa Melayu / English»; six English parts (past, now, future with going to, perfect with already / just / yet / ever / never, how often, when) with the timeline and week-strip explorer, the five forms of the verb with the one in use lit, a verb chart and the frequency ladder (always ~100 %, usually ~80 %, sometimes ~40 %, rarely ~10 %, never 0 %; rough words never graded).
  - Rounds of 8: read, pick, build and a one-word gap. Record `state.kala.en`, mistakes `kala:en:…`, the English parts on the progress report's Sudah & Selalu line.
  - Hanashishou: the summary links the tenses Focus (pp_ps, plans), the lesson «Giving a project update» (target=en) and the talk «Introduce your company», with a back link to the part.
  - Levels are estimates, marked «level not yet verified» until the English Grammar Profile check; Japanese meanings are drafts (`docs/review/kala-en-lines.csv`, `ja_review: pending`).
  - Not changed: `content/concepts/` (pointers proposed in HANDOFF, rule 10), the ledger, `content/rules/`, Hanashishou.

- **One word list for both apps: every card's gloss comes from its ledger row (11 Dec 2026; Sam: «we will have one central word reference list that is shared with the two», and «beg tangan» is handbag; Journal 372 to 374; a pull request).**
  - Check: `cardGlossProblems` in `tools/ledger/multilingual.mjs`, run by `content:check`: each live card's `gloss_en` and `gloss_ja` must be its ledger row's whole Meaning, one of its «; » («；») parts, or the gloss of one of the row's senses (a card on several rows passes when one fits). `liveCards` moved there from the check script. Two unit tests.
  - Reconciled: 15 cards on 12 rows differed (the earlier count of 54 was wrong). None disagreed in meaning, so they were merged the same way as the 44 notes: L-0576 jumpa «to find; to meet, see (someone)» / 見つける；会う; L-0058 orang «person; counter: people» / 人；〜人; L-1067 buah (and sense S-1071) «counter: … (lit. fruit; dua buah kereta)» / 〜台・〜軒・〜冊など（…）; L-0432 cerah JA 晴れ・明るい；（色が）明るい; L-0034 Abang / Kakak «… (friendly address, also for a waiter)», with S-0033 «older brother (also: a friendly way to call a waiter)» for the waiter card; S-0276 «very» (shared by sangat, amat, gila, sekali). Cards brought to their row: ms-c01-024, ms-c01-037, ms-c06-008, ms-c06-025, ms-c08-001, ms-c08-003, ms-c08-008, ms-c15-036 («box (noun)»), ms-d-lepak-mamak-12, ms-d-rumah-ruang-tamu-13.
  - beg tangan (L-0623): Sam chose handbag for both apps («Stick with 1 handbag»). «Hanashishou meaning (if different)», «Hanashishou (pack · band)» and «In both» cleared; link R-3001 to S-0758 «Cabin baggage» Retired (the row keeps R-0648 to S-0628 «Handbag»). For the carry-on Sam said «Use both bagasi tangan / bagasi kabin»: L-0753 is now «bagasi kabin / bagasi tangan» (one sense, S-0758; Hanashishou daily-life · band 2) and Hanashishou's airport scene says «bagasi tangan». `seed_multilingual.py` lists L-0753 as an M1 synonym row so the seed still builds. `content/bridge/hanashishou-*.json` still list «beg tangan» until the next re-pin to Hanashishou.
  - Sheet: the same Ledger, Senses and Links cells («Claude (Sam's decision)»), read back.
  - Not changed: `content/rules/`, `content/concepts/`, no new ledger rows.

- **Multilingual ledger P3 and P4: the shared word list is in the sheet and on the word cards (11 Dec 2026; Sam chose this work and option 3 of 11 Dec, «I'd rather go with holism»; Journal 364 to 369; a pull request).**
  - Sheet: the Senses, English, Japanese, Links and Languages tabs imported from `content/ledger/seed/` and read back equal (Journal 364 to 368). `content/ledger/{senses,english,japanese,links,languages}.csv` are now the snapshots of those tabs (byte copies of the seed today); `tools/ledger/sheet_to_snapshot.py --tab <Tab> <values.json…>` turns a read of a tab into its snapshot.
  - Links check: `tools/ledger/multilingual.mjs` checks headers, IDs, sense statuses and Merged chains, «/» forms, link types and fits, both ends, and that every live word has a live sense; `npm run content:check` runs it and fails when `content/ledger/shared-meanings.json` is stale (`npm run ledger:shared` rewrites it: 1,992 cards, 1,929 senses, its own chunk, loaded after start).
  - Word cards: Kad Kata (intro, answers) and Cari Benda show a «Shared meaning» line under the card's own gloss: each meaning of the word with the words for it in the other languages (exact links only), e.g. sampai: to arrive · EN arrive; until. A meaning that only repeats the gloss and has no words is left out. New strings `shared.label` (the Japanese and Malay are drafts).
  - Notes merged (Sam: where the two apps' notes differ but agree, one longer note in both): 44 ledger rows get a merged Meaning (EN, JA) in the snapshot and the sheet («Claude (Sam's decision)»), and their 46 cards carry it. Not merged: L-0623 beg tangan (Kata-Kata «handbag», Hanashishou «hand luggage (also: handbag)», they disagree; for Sam), L-0330 pintu masuk and L-0208 mesyuarat (scope or wording only). The Japanese stays a draft (`ja_review`).
  - `tests/unit/ledger-seed.test.ts`: the seed's sense glosses are compared with the ledger Meaning only while the ledger is the one the seed was built from; after P3 the tabs are the record.
  - Not changed: `content/rules/`, `content/concepts/`, no new ledger rows. Cards whose gloss already differed from the ledger Meaning were left as they were (reconciled in the entry above).

- **Three ledger rows retired: «set», «lupakan», «fon» (11 Dec 2026; Sam's decisions of 11 Dec, Journal 360; a pull request).** Sam: «Set!» is not common parlance (people say «Setuju» or «OK»), «lupakan» is not commonly used («lepaskan» is), and for headphones and earphones people say the English word.
  - Ledger (sheet and `malay-ledger.csv`): L-0703 set, L-1689 lupakan, L-1841 fon set to Retired (card IDs cleared, note appended, Changed by «Claude (Sam's decision)»). Retired, not deleted: the IDs stay.
  - Cards: Kelas `ms-c17-016` set (by `sam_1211()` in `tools/make_vocab_bank_v6.py`, then the import), ⚡ `ms-x12-005` lupakan and Jambatan `ms-j-daily-life-102` fon are gone; their IDs are in `RETIRED_IDS` and are never reused. No schedule moves (no other card is the same word). 1992 live cards.
  - Lines: «Set!» became «Jom!» (c17 s20), «Setuju!» (c18 s21, x17 d10) and the setuju note lost its spoken partner; the two ⚡ 12 wrong replies with «lupakan» now use «lupa»; Guru c17, c18 and the Stage 2 marking notes drop «set» from the spoken pairs (c17 counts 24 core words).
  - `content/bridge/hanashishou-metfirst.json` remade at Hanashishou `c806d3c` (the audit skips Retired rows): lupakan and fon drop out, and so do kerap and bil (core since 10 Dec); `jambatan-*.json` re-run (the bil card keeps its ID and note).
  - Multilingual seed: the three rows are seeded as before, so no S-, E-, J- or R- ID moves; their four links are Status «Retired», and S-1691 and S-1843 too (only those rows linked to them). S-0708 «Deal!» stays, as Hanashishou's English «deal» links to it.
  - `content/rules/`: the fixture standard-then-labelled-spoken-passes now shows the R3 order with «tidak mengapa» / «takpe» (it used «set», which has no live row now); sources line `sam_11_dec_2026`. Later the same day Sam removed the register pair setuju / set (Journal 361), and the fixture spoken-then-standard-in-unit-fails now uses «takpe» then «tidak mengapa». The seed keeps that pair in its old place (`RULE_PAIRS_RETIRED_AFTER_SEED`), so R-2081 keeps its ID and shows Retired; only `SOURCE.json` changes.
  - Also: `docs/review/stretch-lines.csv` re-exported and the same three rows changed in the Review sheet (393, 412, 584); Guru test counts for c17.
  - Not changed: Hanashishou (still has «set», «Lupakan saja.» and «fon telinga» in its scenes).

- **Multilingual ledger P2: Sam's seed review applied; Warna & Saiz Level 1 ladder pointers (11 Dec 2026; Sam's answers of 11 Dec, Journal 357 to 359; a pull request).**
  - `content/ledger/seed/seed-review.csv`: a verdict on every row. Sam answered the eleven rows Claude was unsure of; Claude filled the rest by the same pattern: pronoun and question-word pairs kept apart, same-meaning words merged (oren / jingga too), «set» kept apart from «setuju» (Sam: not common parlance), «aduan» and «komplen» merged and both referenced, «lupa» / «terlupa» merged with «lupakan» apart, «sakit» split into 病気 and 痛い, «gosok» stays 磨く with «to iron» as アイロンをかける. Seed rebuilt: senses 2,483 (79 new, 132 Merged), links 3,071, review 800 rows (three several-match rows became single matches after the merges).
  - `tools/ledger/seed_multilingual.py`: M6 takes «New» (a new sense even when one matches), another row's sense («M6:L-…:n»), and notes «EN: …», «JA new: …», «JA main: …» separated by « | » (JA main fixes the row's own sense, applied after the English and Japanese words are matched so no ID moves); M5 takes «Merge S-…, S-… into S-…»; an M7 «Keep apart» note fills Distinction. Tests: the review test now expects verdicts, and a new one covers the four verdict forms.
  - `content/concepts/concepts.json` (rule 10, Sam's OK): describing ms A1 lists the seven Warna & Saiz parts; `docs/concepts.md` remade; the 15 concept-tag rows accepted (Journal 358).
  - Not changed: the Ledger tab and `malay-ledger.csv` (three rows for Sam: L-0703 set, L-1689 lupakan, L-1841 fon, retired later the same day), `content/rules/`.

- **CI: the screen tests run on GitHub (11 Dec 2026; Sam asked for it; a pull request).** New workflow `.github/workflows/e2e.yml`: on every pull request and push to main it builds the app, starts `vite preview --port 4173` and runs the twelve e2e scripts from HANDOFF «Checks» (smoke, fun, nombor, kala, stretch, teacher, cards, guru, banding, sambung, konsep, sifat) with Playwright 1.63.0 and headless Chromium, added in CI only (`npm install --no-save`, so `package.json` and the lock file are unchanged). Every script runs even when one fails, the log names each failure, and the screenshots are uploaded for 7 days when one fails. The runner uses Inter for the system font (`.github/fonts/56-prefer-inter.conf`, as on the machines where the scripts were written): without it Ubuntu falls back to DejaVu Sans, much wider than a phone's font, and the sideways-phone fit checks in `teacher.cjs` failed. `bridge.cjs` and `shots-final-polish.cjs` stay manual. No app or test change.

- **Fix: `tests/unit/kala2.test.ts` time limit (11 Dec 2026; Sam's OK, Journal 349; a pull request).** Test only, no app change. «each string also passes at its own chapter (9, 10 or 11) …» walks three levels and up to four chapters each, and took 30.96 s on CI at `5d6ec5c` against vitest's 30 s default, so the `check` job failed on main (581 of 582 passed; the same test passed on `201df16`). The test now has a 120 s limit, as the long guard tests in `sifat.test.ts` and `sambung.test.ts` do. Assertions unchanged.

- **Fix: `tests/e2e/sifat.cjs` «the class run leaves the saved state as before» (10 Dec 2026; a pull request, Sam merges).** Test only, no app change. The teacher-view learner in that test was seeded with every record except `kala2`, which Sudah & Selalu Level 2 (`68b8928`, 9 Dec) added to `migrate()` and `defaultState()`. `beginClassRun()` and `endClassRun()` call `saveNow()` by design, so the first class run wrote the migrated copy of the same learner, adding `kala2: {}`; that was the whole diff (no learner data, no other key). The seed now has `kala2: {}`, like the other records; the assertion is unchanged. The other drills' class runs share the same `beginClassRun` / `endClassRun` in `src/core/state.ts` and write nothing more. Tests 582 unit (unchanged); e2e all twelve scripts pass.

- **S2b follow-up: snapshot sync, Kelas cards for kerap and bil, S2b drill lines (10 Dec 2026, Sam's instructions, Journal 343 to 345; a pull request, Sam merges).**
  - Ledger snapshot (`content/ledger/malay-ledger.csv`, mirroring the sheet; nothing was written to the sheet from here): core places for L-1498 kerap «Ch4», L-0526 emel, L-0419 borang, L-0525 fail, L-0934 teh tarik, L-0565 pintu, L-0514 buah, L-0512 pasar, L-0444 laut, L-0443 pantai, L-0488 kaki and L-0602 bil «Ch11; Jambatan · Daily life» (K, Q, R, S, T); L-2041 Malaysia appended; Action cleared on ms-c15-031 to 036; card IDs in J for L-1498 and L-0602. Seed rebuilt (senses 2,404, links 2,956).
  - Kelas cards `ms-c04-076` kerap and `ms-c11-048` bil (Japanese drafts); ⚡ `ms-x04-012` retired into `ms-c04-076` (`MOVED_CARDS`, `RETIRED_IDS`; ⚡ 4 has 18 cards). 1995 live cards.
  - Sudah & Selalu: the S2b lines at their own chapters (things emel, borang, fail, teh tarik, pintu, pasar; activities at chapters 7, 9, 10, 11; two at chapter 7 in Level 2); «kerap» as a rough word outside the % ladder, never graded; 125 rows added to `docs/review/kala-ms-lines.csv`.
  - `content/rules/` and `content/concepts/` unchanged. Tests 576 to 582 (ledger range L-2041, core-rows rule, x04 count, S2b line block).

- **S2b: the stage checker's se- / ter- senses and whole-word rule, two ledger placements (10 Dec 2026, Sam's decisions of 9 and 10 Dec, Journal 338, 340 to 342; a pull request, Sam merges).**
  - Ledger snapshot (`content/ledger/malay-ledger.csv`, mirroring what Claude wrote in the sheet): L-1063 sebulan «Ch4; Ch7» and L-1275 seminggu «Ch4; Ch10 (unit 10A)», whole words from chapter 4 (notes, Last changed 2026-12-10, Changed by «Claude (Sam approved)»); no other cell changes. A «ChA; ChB» cell is placed at its earliest chapter, as L-0359 kotak «Ch8; Ch15». The Sudah & Selalu drill's `WORDS` now names L-1275.
  - `content/rules/` (`stage-rules.json`, fixtures) and `tools/stage-rules.mjs`: a new `affix_senses` table replaces the two se- gates. se- counter from chapter 8; se- equative (semurah, sebesar, seluas) and se- + a time noun (setahun, serumah) not taught, so they need a row of their own; ter- superlative and ter- accident from chapter 16 (the whole words termurah, terbesar, terbaik, tercantik, and the listed terbaru, tertinggi, keep passing at 6). Whole word first: a form passes from its own row's chapter, or earlier only if it splits into an affix sense Guru already teaches plus a root already placed (disemak at 11 = di- + semak; semasa at 13 fails). 226 fixtures (31 more than before; the two fixtures the 9 Dec change had flipped to a fail, seminggu at 4 and disemak at 11, pass again), `ruleProblems` checks the table.
  - `content/concepts/`: six Level 2 pointers (rule 10, Journal 338), `docs/concepts.md` remade.
  - Newly failing against the `6900f52` checker (same ledger): one string, «sepanjang» in ⚡ x17 `ms-x17-d02|choice1` (row L-1383 has no chapter); fixed at review by Claude with the session's option A: the wrong reply now reads «Pagi! Ngantuk? Bagus, mesyuarat kita sampai petang!» (EN «… goes on until evening!»), no ledger change; finding in `docs/review/s2b-checker-newfails.csv`. `docs/review/s2b-ledger-proposals.csv`: 14 proposals (12 on existing rows, 2 new) for the words the Level 2 drill wanted; no row added.
  - Tests: kala (seminggu / sebulan rule text), kala2 (semasa now stopped by the checker itself), stage-rules (disemak, seminggu, sebulan, semasa, sebesar, semurah, termahal, terkecil, seluas, seorang, sebuah and the whole words).
- **Sudah & Selalu Level 2: chapters 9 to 11, A2 (9 Dec 2026; the concept-ladder plan B.1 and the A2 rungs of the tense-aspect and frequency ladders).** All six parts gain a Level 2 at `#/kala/ms/<part>/2`.
  - Chapter 9 (Guru c09 g04, g05): «sudah / belum» + a «di-» verb with the thing first («Kek sudah dibeli.», «Surat belum dihantar.», «Kedai akan dibuka esok.»), and «pagi tadi» in «Bila?» with a «tadi» tick on the timeline.
  - Chapter 10 (c10 g03, g07): ber- verbs in every part (life events «Saya sudah berkahwin.», «Dia masih bersekolah.», «baru berpindah»), and «Setiap pagi saya bersarapan pukul tujuh.» with a week strip and clock.
  - Chapter 11 (c11 g05): meN- verbs and their things («Saya sudah menghantar surat.», «Awak sedang menulis apa?»).
  - Left out, taught later: belum against tidak (chapter 13, a note only), semasa / sejak (chapter 14); kerap (extension only); sehari as a frequency.
  - A level selector on each part, a Level 2 block on the hub (locked before its chapter), «Bab N» on every Level 2 item, a Level 2 section in the chart. Same item types, true-of-picture marking, curated wrong options. Level 1 output unchanged.
  - Records `state.kala2` apart from Level 1 (migrate, savefile merge); the progress-report line shows both levels; mistakes `kala:ms2:…`.
  - Teacher mode: a Level 1 / Level 2 choice on the ⏳ tab; nothing written. Guru drill links on c09 g04, g05; c10 g03, g07; c11 g05. Sedia Kelas «Drill: Sudah & Selalu Level 2» at chapters 9, 10 and 11. Hanashishou: seven Malay episodes (chapters 14 to 17) on the Level 2 parts.
  - Guard (`tests/unit/kala2.test.ts`): 1,967 distinct Level 2 strings pass the stage checker at their own chapter and at 11, malaysian-form, the Indonesian list and Kelas core only. Review file: 1,938 Level 2 rows marked `<part> L2 (chN)`. No change to `content/rules/`, `content/concepts/` or the ledger (proposed pointers and words wanted in HANDOFF).
- **Warna & Saiz Level 2 follow-up (9 Dec 2026, Sam's approval of backlog 10 to 13, Journal 325 to 333).**
  - Kelas c15: six new cards, ms-c15-031 to 036: pakai, seluar, topi, rambut, cerah (colour sense) and kotak (noun); the tua and gelap notes say «biru tua = biru gelap». Japanese drafts pending; the card IDs are in the ledger snapshot's «Kata-Kata (card IDs)» column, no ledger row added.
  - Drill: «biru gelap» and «biru tua» are two equal forms, shown together; «biru cerah» is an «also said» line beside «biru muda»; «pakai» is an «Everyday» variant of «memakai» (the model); people pictures gain a hat, trousers and hair length («Dia memakai topi merah.», «Dia memakai seluar hitam.», «Rambut dia panjang.»); «Kotak itu besar.» with a box pair.
  - `content/concepts/`: four pointers `#/sifat/ms/{warna,saiz,susunan,yang}/2` on describing ms A2 (rule 10, Journal 325); `docs/concepts.md` remade; the Warna & Saiz hub no longer uses the fallback.
  - Guard: 62 new distinct strings at chapter 15 (warna +11, saiz +6, susunan +36, yang +9), none at chapter 8, all through the stage checker, malaysian-form, the Indonesian list and the Kelas-core rule. Review file 1400 rows. Screenshots of the new and changed screens only.
- **Warna & Saiz Level 2: chapters 8 and 15 (9 Dec 2026, Sam's decisions of 8 Dec, Journal 313 to 320).** Four parts gain a Level 2 at `#/sifat/ms/<part>/2`.
  - Chapter 8 (Guru c08 g02, g05): warna, saiz and susunan on things you buy and carry (baju, kasut, buku, payung, pen): colours, besar / kecil, tebal / nipis, a pen on a ruler, mahal / murah on price tags («Berapa harga kasut ini?»), and colour + size on one thing («Payung hitam ini besar.»).
  - Chapter 15 (Guru c15 g02 to g08): people (tinggi / pendek, tua / muda, gemuk / kurus; gemuk only about a picture, never to «awak»), «Dia memakai …» (shirt, stripes, shoes, glasses), lost things by colour and feature («Beg saya berwarna hitam dan ada tali panjang.»), shades («biru gelap», «hijau muda»), beg and meja, and a new «yang» Level 2: «Saya mencari beg yang ada zip.», «Yang mana satu? Yang … atau yang …?». «oren / jingga» always together.
  - Kelas c15: ms-c15-024 to 030 (tua, muda, gemuk with a note, kurus, gelap, beg, meja), Japanese pending, card IDs in the ledger snapshot.
  - New SVG picture types in the same style (combo, shade, person, lost-property card, «yang» pair, books, ruler, price tags, age, build); Read-first cards with «Bab 8» / «Bab 15» rows; a level selector on the part screen and a Level 2 block on the hub (locked before its chapter).
  - Records `state.sifat2` apart from Level 1 (migrate, savefile merge); the progress-report line shows both levels; mistakes `sifat:ms2:…`.
  - Teacher mode: a Level 1 / Level 2 choice on the 🎨 tab; Level 2 class rounds label each item «Bab 8» or «Bab 15»; nothing written.
  - Guru c08 / c15 drill links (schema allows `#/sifat/ms/<part>/2`; `guru-check` refuses a Level 2 link before its chapter); Sedia Kelas «Drill: Warna & Saiz · Level 2» at chapters 8 and 15.
  - Guard (`tests/unit/sifat2.test.ts`): every Level 2 string at its own chapter (stage checker, malaysian-form, Indonesian list, Kelas core only); chapter 15 strings fail at 8. Review file: 489 Level 2 rows marked `<part> L2 (ch8|ch15)`. Level 1 output unchanged. No change to `content/rules/` or `content/concepts/`.
- **Warna & Saiz: seven parts, «Yang mana?» and picture polish (8 Dec 2026, Sam's decisions of 8 Dec).** Everything stays in the one adjectives drill (`#/sifat/ms[/<part>]`).
  - The «rasa» part splits in two. **Rasa** (`#/sifat/ms/rasa`): «Bagaimana rasa …?» → «Manis.», «Kopi ini pahit.», and panas / sejuk on drinks. **Saya rasa** (`#/sifat/ms/perasaan`): «Saya rasa penat.», «Dia rasa gembira.» (an arrow on the face for «Dia»), the 11 faces and «Hari ini panas.» («Hari ini sejuk.» is listed for Sam). Each has its own Read-first card; both end with one row contrasting the two uses of «rasa» (rasa + food = taste; saya rasa + adjective = feeling). An old «rasa» record stays under the taste part.
  - «Yang mana?» (ledger L-0279, placed at chapter 6) is a chapter 6 extension of the «yang» part: «Yang mana merah?» → «Yang merah.» and «Awak mahu yang mana?» → «Yang kecil.» on pictures of two or three of a thing with one ticked. Chapter 5 items are exactly as before (a fingerprint test per part); a learner sees the extension from chapter 6, a teacher device and class runs always, labelled «Bab 6». Guarded at chapter 6; the chapter 5 guard fails it.
  - Pictures: colour names under swatches (and the «Show names» text) follow the interface language (Japanese, English, none for Malay); tebal / nipis is two slices of bread seen from the side; penat is a tired face (half-closed eyes, yawn, «zzz»), not sweat drops.
  - Guru c05: g05 drills `#/sifat/ms/perasaan`. Review file `docs/review/sifat-ms-lines.csv` marks each row by part and chapter. Teacher mode and tests updated; screenshots of the changed screens only.
- **Warna & Saiz (8 Dec 2026, F8 of the Kata-Kata × Hanashishou concept-ladder plan, the describing ladder, Malay only, Level 1 at chapter 5).** A drill for adjectives (形容詞, Japanese draft), 🎨 on Home after 🔗, route `#/sifat/ms[/<part>]`, open from day one; name and route are working choices for Sam.
  - Six parts: Warna (colours, «jingga» standard with «oren» labelled everyday), Besar / Kecil (nine opposite pairs, «tinggi / pendek» for people and «tinggi / rendah» for things, «Ais sedikit.», «Berapa panjang …?»), Rumah merah (noun before adjective), Tidak / Bukan, Yang / Atau, Rasa (tastes, feelings, panas / sejuk). Generators in `src/core/sifat.ts`, every word a core ledger row placed at chapter ≤ 5; a curated noun-colour table, food-taste table and confusable-face list are the only source of pictures and wrong options.
  - Pictures: inline SVG (`src/views/sifat-pictures.ts`), no emoji in questions; pairs side by side on one baseline and scale; feedback redraws the picture with the Malay words on it. Colour names for colour-blind learners in the explorer and the Read-first card, and a «Show names» toggle in questions (off by default).
  - A reusable Read-first card (`src/views/readfirst.ts`) before Play on each part, built from the same data and functions as the items (`readFirstRows`), reopened from the feedback.
  - Explorer with live Malay and a voice button, rounds of 8 (read, pick, build, reply). Record `state.sifat` (migrate, savefile merge, progress-report line), mistakes with game `sifat`, a drill button on Sedia Kelas chapter 5. Hanashishou: seven Malay episodes (chapters 16 and 17) linked with `hsPlayUrl` (concept=describing, back=#/sifat/ms/<part>).
  - Teacher mode: `ClassSource {kind:'sifat'}`, Explore and Round (8 slides), launcher tab 🎨 after 🔗; class runs write nothing.
  - Guru chapter 5: g02 to g06 carry drill links to the parts. `tools/concepts-check.mjs` and `tools/guru-check.mjs` accept `#/sifat/ms[/<part>]`; `HUB_FALLBACK` gives `describing`.
  - Guard: `tests/unit/sifat.test.ts` checks every generated Malay string (871 distinct across the parts) with the stage checker at chapter 5. Review file `docs/review/sifat-ms-lines.csv` (`npm run sifat:review`). e2e `tests/e2e/sifat.cjs`, screenshots `docs/sifat/`.
  - No ledger row, rule or `content/concepts/` change (proposed pointers and words wanted are in HANDOFF).
- **Wrong options make sense (4 Dec 2026).** Sebab & Kalau: wrong sentences, pictures and reply answers are built from curated pairs only (the right pair with the linker swapped or the order reversed when that is still a day, another curated pair, another rule), never any two activities, reasons and outcomes or points («Sebelum balik rumah, saya bangun», «Saya tidak makan sebab saya sejuk», «Tidak sedap, tetapi pedas» are gone). `claimPool`, `wrongPictures`, `rivalClaims`, the four reply exchanges; new `plausibleOrders`, `plausibleRoutes`, `curatedPicture`, `ORDER_NO_FLIP`, `CAUSE_ALSO`, `Rule.alsoOk`. Lebih & Paling checked, no change needed. Sudah & Selalu: the «akan» reply offers «Hari ini.» instead of the past word «Semalam.». Review files remade (sambung 2,805 → 2,457 rows, kala 4 lines changed, banding unchanged); tests «wrong options are curated / plausible» in the three drill test files. No ledger row, rule or `content/concepts/` change.
- **Concept ladder screens: `#/konsep` and `#/konsep/<id>` (4 Dec 2026; section E of the Kata-Kata × Hanashishou concept-ladder plan).** A page for one concept's ladder, rendered from `content/concepts/concepts.json` (not changed).
  - `#/konsep` lists the 17 concepts (name in the interface language: English, Japanese drafts marked 下書き, the Malay interface shows the English name with a note). `#/konsep/<id>` shows a block per language (Malay, English), rungs A1 to C1, one readable line per pointer: Kata-Kata routes (`#/kala/ms/sudah`, `#/nombor/hari`) as in-app links; `g:` points and `f:` frames as «Chapter N · grammar point 6» / «Chapter N · sentence patterns 3 to 6» linking to Sedia Kelas chapter N; `xNN` as «Chapter N · ⚡ stage» linking to `#/sedia/N/x`; Hanashishou pointers as links to the Hanashishou site with the hash route and `from=katakata&concept=<id>&back=#/konsep/<id>`; `lf:` and `fw:` as text (no route); GAP as «not yet»; every English rung «level not yet verified».
  - Hanashishou links (`hsLink` in `src/core/konsep.ts`, pure, `URLSearchParams`): `focus:pack/topic@band` → `#/focus/<pack>?mode=<band>&topic=<topic>`; `lesson:id` → `#/focus/lesson/<id>?target=en`; `talk:id` → `#/focus/talk/<id>`; `email:id` → `#/focus/emails/<id>`; `ep:pack/episode` → `#/play/<pack>/<episode>?target=<language of the rung>`. Every `back` is checked against Hanashishou's allowlist pattern before a link is built.
  - The pointer grammar, parser and resolver moved from `tools/concepts-check.mjs` into one pure module, `src/core/pointers.mjs`, used by the content check and by the screens (the check re-exports `resolvePointer` and `expandRange`; same results, one grammar). The resolver now also rejects a route with extra segments and `#/sedia/N/<other than x>`.
  - «See the whole ladder» on the Sudah & Selalu, Lebih & Paling, Sebab & Kalau and Nombor & Masa hubs, one link per concept whose Malay ladder lists the drill's route. `concepts.json` lists no pointer to Lebih & Paling or Sebab & Kalau yet, so those two hubs fall back to `comparison` and `linking` (`HUB_FALLBACK`; a unit test says when the fallback is no longer needed).
  - Read-only: the screens write nothing to learner data (a unit test scans the sources; the e2e compares the saved state before and after). No teacher mode. No change to `content/concepts/`, `content/rules/` or the ledger.
  - Tests: `tests/unit/konsep.test.ts` (parser, resolver, URL builder against Hanashishou's router and allowlist, every concept in three interface languages, every Kata-Kata link a real route, hub links, interface text) and `tests/e2e/konsep.cjs` (screenshots `docs/konsep/`).

- **Sudah & Selalu: Hanashishou episode links use the new hash parameters (4 Dec 2026; Hanashishou SPEC 8.2).** `hsEpisodeUrl(base, pack, episode, part)` (`src/core/kala.ts`, pure, `URLSearchParams`) now adds `target=ms` (Hanashishou asks before switching), `from=katakata`, `concept` (`tense-aspect` for sudah, sedang, akan, pernah; `time-dates` for bila; the unit test reads the part's route in `concepts.json`) and `back=#/kala/ms/<part>` for the «← Kata-Kata» chip. The note under the links (`kala.hs.lang`, en/ja/ms) now says so (Japanese a draft, pending review). Unit test checks every generated `back` against the allowlist; `tests/e2e/kala.cjs` updated. No other Kata-Kata view links to an episode or lesson; Jambatan's word hand-off is unchanged. No concept, rule or ledger change.
- **Sebab & Kalau (4 Dec 2026, F8 of the Kata-Kata × Hanashishou concept-ladder plan, the linking ladder, Malay only, Level 1).** A drill for joining sentences (つなぎ言葉, Japanese draft), 🔗 on Home after ⚖️, route `#/sambung/ms[/<part>]`, open from day one; name and route are working choices for Sam.
  - Five parts, each open from the chapter its linker is taught and guarded at that chapter: Sebelum / Selepas (ch 4, g08), Sebab / Kerana (ch 5, g05, f06), Tetapi (ch 5, g03, f02), Kemudian (ch 7, g04, f03; routes to the station, bank, toilet, hospital), Kalau (ch 7, g05, f05). Generators in `src/core/sambung.ts`, every word a core ledger row placed at or before the part's chapter.
  - Pictures without English: numbered step strips, a 💡 reason ⇒ outcome, a thing with 👍 and 👎 points, a route, a condition fork. An option is right exactly when its claim holds for the picture, so «Saya makan sebelum tidur» and «Saya tidur selepas makan» are both right; builds accept every true wording and their decoys swap the linker or the clause order. The spoken «tapi» is only a labelled variant of «tetapi».
  - Explorer (picture first; the sentence and the other true wordings follow the chips), rounds of 8 (read, pick, build, reply), two charts. Record `state.sambung` (migrate, savefile merge, progress-report line), mistakes with game `sambung`, a drill button on Sedia Kelas chapter 7. Hanashishou: nine Malay episodes (chapters 14 to 16), linked with `hsPlayUrl` (target=ms, from, concept=linking, back=#/sambung/ms/<part>; merge fix after PR #14).
  - Teacher mode: `ClassSource {kind:'sambung'}`, Explore and Round (8 slides), launcher tab 🔗 after ⚖️; keys unchanged; class runs write nothing.
  - Guru chapters 4, 5 and 7: c04 g08, c05 g03 and g05, c07 g04 and g05 carry drill links to the parts (Malay labels are part titles only). `tools/concepts-check.mjs` and `tools/guru-check.mjs` accept `#/sambung/ms[/<part>]`.
  - Guard: `tests/unit/sambung.test.ts` checks every generated Malay string (4,199 distinct across the parts) with the stage checker at its part's chapter. Review file `docs/review/sambung-ms-lines.csv` (`npm run sambung:review`). e2e `tests/e2e/sambung.cjs`, screenshots `docs/sebab-kalau/`.
  - No ledger row, rule or `content/concepts/` change (proposed pointers and words wanted are in HANDOFF).

- **Lebih & Paling (4 Dec 2026, F8 of the Kata-Kata × Hanashishou concept-ladder plan, Malay only, Level 1).** A drill for comparing (比較, Japanese draft), ⚖️ on Home beside ⏳, route `#/banding/ms[/<part>]`, open from day one; name and route are working choices for Sam.
  - Six parts from Guru chapter 6 (g02 to g06, frames f01 to f07): Lebih … daripada, Kurang … daripada, Sama … dengan (setinggi, semahal), Paling (termurah, terbesar, terbaik), Sangat / Terlalu (… sekali, amat), Yang mana? (Saya pilih …). Generators in `src/core/banding.ts`, every word a core ledger row placed at chapter ≤ 6.
  - Pictures a Japanese learner reads without English: bars with values (RM, m², cm, °C, ★, people) and a gauge with a dashed limit line. An option is right exactly when its claim holds for the picture, so equivalent wordings are never marked wrong.
  - Explorer (move the bars or the gauge; the sentence and other true wordings follow), rounds of 8 (read, pick, build with decoys, reply), two charts. Record `state.banding` (migrate, savefile merge, progress-report line), mistakes with game `banding`, a drill button on Sedia Kelas chapter 6.
  - Teacher mode: `ClassSource {kind:'banding'}`, Explore and Round (8 slides), launcher tab ⚖️ after ⏳; keys unchanged; class runs write nothing.
  - Guru chapter 6: g02 to g06 carry drill links to the parts. `tools/concepts-check.mjs` and `tools/guru-check.mjs` accept `#/banding/ms[/<part>]`.
  - Guard: `tests/unit/banding.test.ts` checks all 1,180 generated Malay strings with the stage checker at chapter 6. Review file `docs/review/banding-ms-lines.csv` (`npm run banding:review`). e2e `tests/e2e/banding.cjs`, screenshots `docs/lebih-paling/`.
  - No ledger row, rule or `content/concepts/` change (proposed pointers are in HANDOFF).

- **First-run deep links survive onboarding (4 Dec 2026).** A new device opening `#/banding/ms/paling` (or any route) goes through onboarding and then opens that route instead of Home (`src/core/route.ts`). Unit and e2e tests.

- **Multilingual ledger, phase P1: the seed (4 Dec 2026; design note v2, Sam's decisions of 4 Dec, Journal 298).** Nothing written to the sheet; the Ledger tab, `malay-ledger.csv`, the existing ledger tools, app code, rules and concepts are unchanged.
  - `tools/ledger/seed_multilingual.py` (`seed`, `extract`, `build`, `check`, `report`, `verify`) writes import-ready CSVs to `content/ledger/seed/`: `senses.csv` 2,398 rows (estimate ≈ 2,150 to 2,350; no merge applied yet), `english.csv` 414 (≈ 400), `japanese.csv` 406 (≈ 405, phase J1 only), `links.csv` 2,950 (≈ 3,000: sense 2,882, register 24, variant 7, false_friend 37), `languages.csv` 3. Headers as the design note's tabs (English with TSL and TOEIC topic after EVP level, blank until P5b); IDs pre-assigned; Changed by «Claude (seed)»; ledger and Hanashishou commits in `SOURCE.json`.
  - Merge rules M1 to M8: M1 and M2 applied, M8 (no sense for Retired rows) applied; M3, M5, M6 and M7 proposed in `seed-review.csv` (798 rows, each with a proposal and an empty «Sam's verdict»); a filled verdict is applied by the next `build`, with IDs kept stable. Register links only for `content/rules/` pairs; the 37 Hanashishou false friends as Links with subtypes; equivalent and partial never stored.
  - Hanashishou's input is extracted once into `content/ledger/seed/hanashishou-input.json` (`0c6cef2`), so `build` needs no checkout; a second run gives identical bytes. `verify <tab> <read.json>…` compares a tab read back from the sheet with the seed.
  - Tests: `tests/unit/ledger-seed.test.ts` (13). README, `content/ledger/README.md`, `content/ledger/seed/README.md` and HANDOFF updated.

- **Sudah & Selalu in class, the % frequency ladder, Guru drill links (4 Dec 2026, F3/F4).**
  - Teacher mode: `ClassSource {kind:'kala'}`, activities Explore (timeline, week strip and % ladder on the TV) and Round (8 slides), the ⏳ Sudah & Selalu launcher tab beside 🔢; keys unchanged; class runs write nothing (the teacher unit test and e2e compare the saved state).
  - Frequency scale (Sam): a vertical % ladder beside the week strip in the explorer and the chart (selalu ~90–100 %, biasanya ~70–80 %, kadang-kadang ~30–50 %, jarang ~10 % or less with an English/Japanese explanation only, tidak pernah 0 %); new `APPROX` 7 and 6 selalu, 5 and 4 biasanya, 3 to 1 kadang-kadang; no count maps to «jarang»; no «X/7 = Y %» on screen. Japanese anchors are drafts in `docs/review/kala-ms-lines.csv`.
  - Guru: optional `drills` on grammar points (schema, check, screen); `ms-c04-g04`, `g06`, `g07` link to `#/kala/ms/kali`, sudah/sedang/akan and pernah.
  - `content/concepts/concepts.json` (Sam's agreement, 4 Dec): `#/kala/ms/kali` on frequency ms A1; sudah, sedang, akan, pernah on tense-aspect ms A1; `#/kala/ms/bila` on time-dates ms A1; `docs/concepts.md` regenerated.
  - Screenshots refreshed: Home, the frequency explorer and chart, teacher-mode kala. No ledger row, no stage-rule change.

- **Sudah & Selalu (3 Dec 2026, section B of the Kata-Kata × Hanashishou concept-ladder plan, Malay only, Level 1).** A drill for when things happen and how often (時制と頻度, Japanese draft), ⏳ on Home beside Nombor & Masa, route `#/kala/ms[/<part>]`, open from day one.
  - Six parts: Sudah / Belum, Sedang / Masih, Akan, Pernah / Baru, Berapa kali?, Bila?; explorer (timeline with a slider, week strip with ticks), rounds of 8 (read, pick, build, reply), summary with Malay Hanashishou episode links. Generators in `src/core/kala.ts`, every word a ledger row placed at chapter ≤ 4.
  - Frequency rounds grade exact counts only; «selalu», «biasanya», «kadang-kadang», «jarang» are an approximate label in the explorer and chart.
  - Record `state.kala` (migrate, savefile merge, progress-report line), mistakes with game `kala`, a drill button on Sedia Kelas chapter 4.
  - Guard: `tests/unit/kala.test.ts` checks all 888 generated Malay strings with the stage checker at chapter 4. Review file `docs/review/kala-ms-lines.csv` (`npm run kala:review`). e2e `tests/e2e/kala.cjs`, screenshots `docs/sudah-selalu/`.
  - `tools/concepts-check.mjs` accepts `#/kala/ms` pointers. No ledger row, rule or `content/concepts/` change.

- **Concept ladders (3 Dec 2026, F1 of the Kata-Kata × Hanashishou plan).** The concept list lives in Kata-Kata: `content/concepts/concepts.json` (17 concepts, A1 to C1 ladders in Malay and English, explicit GAP markers, English rung levels `unverified_egp`, Japanese names pending review) with `content/schema/concepts.schema.json`.
  - Pointer check in `npm run content:check` (`tools/concepts-check.mjs`, `tests/unit/concepts.test.ts`): Kata-Kata pointers against the live packs, Guru points and routes; Hanashishou pointers against `content/concepts/hanashishou-index.json`, pinned to `0c6cef2805adb5b603152eddb602167c666a24d7` and made by `npm run concepts:index`.
  - `docs/concepts.md` generated by `npm run concepts:doc`, kept current by `content:check`. AGENTS.md rule 10: changes to `content/concepts/` need Sam's agreement and a Journal row.
  - No UI, drill, ledger row or rule change.

- **Jambatan re-pinned to Hanashishou `0c6cef2` (3 Dec 2026)** (was `4be57ac`; Hanashishou's Stage 3 alignment changed 33 `course.json` entries).
  - `content/bridge/hanashishou-metfirst.json` remade (877 ledger rows; ⚡ and class rows are now listed, the importer still builds 512 cards); the importer's second run is identical.
  - Card set unchanged (512 cards, nine scenes, none added or removed). Two notes changed: `ms-j-daily-life-52` «hari bulan» (example «1 hari bulan», was «10 hari bulan») and `ms-j-daily-life-122` «diperbaharui» (quotes «1 hari bulan»). `ms-j-daily-life-52` moves to the front of its scene (4 scenes now meet it).
  - No word needs a new ledger row: the audit's list of scene words with no ledger row lost only «haribulan» (75 left, none new).
  - HANDOFF: Hanashishou lines brought up to date; the release step now pushes only the session branch and opens a pull request.

- **Kata-Kata owns the shared stage rules (30 Nov 2026).** Cikgu Sensai is frozen and archived; its Python checker is retired. Report: [docs/RULES-OWNER-report.md](docs/RULES-OWNER-report.md).
  - `content/rules/SOURCE.json` says "maintained here" (origin Cikgu Sensai `7e436f3`); the hash-lock test is a normal fixtures test; headers of `tools/stage-rules.mjs` and `tools/affix-guard.mjs` and HANDOFF's Rules section say so.
  - Two Cikgu Sensai checks ported (`ruleProblems()` in `tools/stage-rules.mjs`, run by `npm run content:check` and the unit tests): whole words match the ledger; `content/rules/malay-roots.json` equals `lookalike_roots.sam_local`. Both pass on L-2034. The ter- superlative part of the whole-words check accepts «terbaru» (L-1779) and «tertinggi» (L-1780), which have «Ch6 (extension)» rows of their own; no rule or ledger change.
  - Four casual register pairs from chapter 17: kasihan / kesian, semakin / makin, emak / mak, mengantuk / ngantuk (standard first). «mak cik» is a title (`except`); the spoken label now counts for the whole word only.
  - Fixtures 174 to 195 (21 new); unit tests 261 to 272.
  - `docs/stage-2-plan.md` and `docs/stage-2-decisions.md` copied from Cikgu Sensai `d612d1d`.

- **Guru chapters 6 to 9 and Stage 1 (1 Dec 2026).** `content/guru/ms/c06.json` to `c09.json` and `stage1.json`, notes: [docs/guru-c06-c09-port.md](docs/guru-c06-c09-port.md).
  - Chapters 6 to 9 (comparing; locations and directions; counters; the `di-` passive) in full: 18, 18, 17 and 18 components, the fast packs, the review block of chapter 6 and the writing block of chapter 7; counts equal Cikgu Sensai's (tables in the notes). No new ledger rows; nothing left out.
  - Stage 1 (`katakata.guru.stage/1`, `content/schema/guru-stage.schema.json`): the stage review, the A1 test (versions A and B, listening, reading, writing, speaking), the listening scripts, the administration sheet and the record, shown at `#/guru/stage1` after chapter 9 (teacher mode). The 48 / 80 pass mark is teacher guidance, not a gate. Loader (`loadStages`, `guruSequence`), checks (marks, parallel versions, item maps, Malay at chapter 9) and screens are new.
  - Chapters 2 to 5: pattern notes and fast patterns link `frames: []` (Kata-Kata frame content decides; 17 links changed or removed), the chapter 5 shadowing lines agree (4, 8, 12), culture sources named for 3B (Bank Negara Malaysia, 1 April 2008) and 4A (Department of Labour, Employment (Amendment) Act 2022, in force 1 January 2023), Japanese re-paired where one Cikgu line covered several English lines, dropped «Drill 1» instructions restored.
  - Tests: unit `guru.test.ts` 15 to 21 (293 in all); e2e `guru.cjs` covers chapters 6 to 9 and the Stage 1 screens. Guru chunk 872 kB (236 kB gzip), lazy.

- **Guru chapters 2 to 5 (1 Dec 2026).** `content/guru/ms/c02.json` to `c05.json` (units 2A/2B, 3A/3B/3C, 4A/4B, 5), notes: [docs/guru-c02-c05-port.md](docs/guru-c02-c05-port.md). Schema: IDs may start with a digit, a pattern note's `frame` is optional, drill type `timeline`; plan labels for writing and review blocks; `formal`, `digit`, `idea` on the Guru homograph list.
- **Guru: Cikgu Sensai's class material moves into Kata-Kata (30 Nov 2026).** Notes: [docs/guru-c01-port.md](docs/guru-c01-port.md); template: [docs/guru-template.md](docs/guru-template.md).
  - `AGENTS.md`: read HANDOFF first; structural changes on a branch with a PR; content-only changes may go to main; new chapter material by PR for Claude's review; `content/rules/` only with Sam's approval and a fixture.
  - Format `katakata.guru/1` (`content/schema/guru.schema.json`): can-do goals, 45-minute A to E blocks (and units), grammar notes and Q&A on frame IDs, example sentences on card IDs, drills with keys, model conversation (gapped and changed facts), teacher-read listening scripts, reading, writing, review and skills blocks, task cards, culture notes with named sources, unit tests with keys, the fast-course pack. `tools/guru-check.mjs` in `content:check` (all stage-rule checks blocking).
  - Chapter 1 ported in full (18 components and the fast pack; 676 Malay segments pass at chapter 1). No new ledger rows.
  - 📘 Guru in teacher mode (teacher menu, `#/guru`, `#/guru/N/section`): every chapter open whatever the learner has done; answers hidden until R; → / ← / PageDown / PageUp walk the items; H switches English and Japanese; phone and TV layouts; never reads or writes learner data.
  - Tests: new unit `guru.test.ts` (13), new e2e `guru.cjs`.

- **Final polish: Sam's native review (first batch) and two teacher-mode answers (28 Nov 2026).** Report: [docs/FINAL-POLISH-report.md](docs/FINAL-POLISH-report.md).
  - Review: ⚡ 1 «Baik. Terima kasih, Cik Mei Ling.» (no «Jaga diri»); «Selamat jalan» is glossed as said to the person leaving (ms-x01-f03, d11). `npm run review:fixes -- <csv>` lists a Review sheet export's Fix notes beside the source file and key of each string (`--pending` lists the unreviewed rows). `docs/review/stretch-lines.csv` re-exported.
  - Teacher mode: chapter dialogues have reply steps in class (every line after the first; wrong replies are other lines of the same dialogue, as in the app); «All chapter words» is a class activity next to the Sedia Kelas words.
  - Tests: unit 240 to 261; e2e `teacher.cjs` 61 to 113 checks; `cards.cjs` seeds `Math.random` (its mistake-count check was luck).

- **Teacher mode, memory cards, progress reports and student slots (17 Nov 2026).** Report: [docs/TEACHER-MODE-report.md](docs/TEACHER-MODE-report.md); guide: [docs/teacher-guide.md](docs/teacher-guide.md).
  - Part 1: «kasihan» / «kesian» register note (⚡ 17 cards and line), «Spoken: tapi» on c05 «tetapi / tapi», active Japanese on «tetapkan» / «letupkan», `docs/review/stretch-lines.csv` (635 rows) for the native read.
  - Part 2: 🎓 Teacher mode (Settings, off by default): projector layout from 844×390 to 1920×1080, class launcher on Home, teacher-paced slides (Next, Back, Reveal, numbered choices, translations toggle; → Space PageDown / ← PageUp / 1-4 / R / H / P and clickers), dialogues as a class scene, everything open, class runs that never change learner data, wake lock, full screen, iPhone Home Screen hint. Manifest orientation `any`.
  - Part 3: 💾 memory cards (the savefile as `katakata-card_<name>_<date>.json`, auto-save before any load, never merged into a different student), a mistake log in every game (newest 300, counts per item), 📄 progress reports (self-contained HTML with the report JSON inside), 👥 student slots in teacher mode, and a Teacher Desk that reads cards and reports, with a per-student view and mistakes across the class.
  - Tests: unit 210 to 240; new e2e `teacher.cjs` (61) and `cards.cjs` (26).

- **Build B3: Sam's answers to the B2 questions, his ⚡ fixes, and placement batch 2's Jambatan words (17 Nov 2026), 66 to 67 packs, 1764 to 1981 cards.** Report: [docs/BUILD-B3-report.md](docs/BUILD-B3-report.md).
  - «satu per satu»: L-1532 is now «satu per satu» (card ms-x03-022, note: «satu-satu» is also heard); L-1638 retired, ms-x03-023 moves to ms-x03-022 with its schedule.
  - Line notes show under their own line: lines that are not reply steps follow the previous answer (or lead the first step), each with its note.
  - ⚡ 11 «Tolong hantar slaid produk kita kepada mereka.»; ⚡ 13 «Encik patut kurangkan makan nasi lemak dan roti canai.»; ⚡ 15 «Pelik! Cepat, bagi dia kopi.» with the reason made clear; ⚡ 18 «Encik seronok tinggal di sini sekarang?» (no new word in the review stage).
  - ⚡ 17: a new everyday dialogue (12 lines, 5 replies) and four casual pairs, standard first: kasihan/kesian, semakin/makin, emak/mak, mengantuk/ngantuk («mengantuk» promoted from Jambatan).
  - Jambatan: 211 new rows (batch 2 and «bisnes», paired with «perniagaan»); «Events and outings» split into «Parties and food» and «Music and shows» (IDs unchanged). 302 to 512 cards.
  - Ledger: 218 new rows (L-1817 to L-2034) and 56 cells, verified; Journal rows 257 to 261. Guard 0 flags.
  - Tests: unit 204 to 210; `tests/e2e/stretch.cjs` 101 to 116 checks (⚡ 17, both new scenes, the ⚡ 3 card).

- **Build B2: rules of 17 Nov, Sam's fixes to the B1 packs, ⚡ for chapters 10 to 18 (17 Nov 2026), 57 to 66 packs, 1584 to 1764 cards.** Report: [docs/BUILD-B2-report.md](docs/BUILD-B2-report.md).
  - Rules to Cikgu Sensai `7e436f3` (174 fixtures, all agree) and its `.mjs` patch: lower-case «pasar» is a word, X-X reduplication read at its root, chapter 17 register pairs, «terbaru» / «tertinggi» ter- superlatives, «belon» / «mekanik» / «meriah» look-alike roots. Guard findings unchanged (0 flags; 7 register, 5 ledger gap in Stage 1).
  - Sam's fixes: ⚡ 1 addresses people as Cik / Puan («saudari» stays a formal/written card); ⚡ 3 «satu per satu»; ⚡ 5 «Encik boleh makan durian! Wah, hebat!» («hebat» promoted) and «Saya nak teh tarik, kurang manis.»; ⚡ 7 «pasar raya»; ⚡ 8 the «bungkus» line carries a note on «balut» (dialogue lines can carry notes now, shown in the reply step).
  - ⚡ 10 to 17: 193 extension cards, 48 frames, 111 lines with 39 reply steps; Cari Benda ⚡ in ⚡ 10. ⚡ 18: no new words, 6 harder mixed frames, a 14-line dialogue with 5 replies; chapter 18 shows a real ⚡ chip. «terbaru», «tertinggi» moved to ⚡ 6 and «belon» added to ⚡ 9, as the new rules place them. Guard: 0 flags.
  - Ledger: 180 new rows (L-1637 to L-1816) and 19 promoted rows, verified; Journal rows 243 to 256. Jambatan 321 to 302 cards.
  - Tests: unit 196 to 204; `tests/e2e/stretch.cjs` 62 to 101 checks (⚡ 10 and ⚡ 18 played from an unlocked state).

- **Build B1: Sam's answers to the Build A questions; ⚡ for chapters 1 to 3 and 5 to 9 (17 Nov 2026), 49 to 57 packs, 1453 to 1584 cards.** Report: [docs/BUILD-B1-report.md](docs/BUILD-B1-report.md).
  - The dialogue 🔥 needs one full play-through with 60 % of its reply steps right on the first try (rounded up; わからない is wrong); the best score per dialogue is kept in `state.dialogues` (schemaVersion stays 1). ⚡ done also needs the ⚡ dialogue at 60 %. The reply step and the summary show the score («3/5 · 3 needed»). Flames already lit stay lit.
  - Rebel's ⚡ accent is gold (`#876200` / `#f2c04a`), AA tested; the other palettes stay blue. A chapter with every 🔥 lit and no ⚡ pack shows a greyed, non-tappable «⚡ soon».
  - ⚡ 4: «Wah, seronoknya! Cuti di mana?»; «percutian» labelled formal / written (cards can carry `note_ja` and a 'formal' register chip).
  - ⚡ 1, 2, 3, 5, 6, 7, 8, 9: 149 extension cards, 46 frames with decoys, 110 dialogue lines with 39 reply steps; Cari Benda ⚡ (a board of six) in ⚡ 5 to 8. Guard: 0 flags.
  - Ledger: 131 new rows (L-1506 to L-1636) and 18 promoted Jambatan rows, verified; Journal rows 231 to 240. «pasar raya» held back (checker quirk). Jambatan 339 to 321 cards.
  - Tests: unit 185 to 196; `tests/e2e/stretch.cjs` 28 to 62 checks.

- **Nombor & Masa: Sam's answers of 15 Nov 2026 applied; rules to Cikgu Sensai `d8612e5` (17 Nov 2026).** Report: [docs/NOMBOR-MASA-answers-report.md](docs/NOMBOR-MASA-answers-report.md).
  - Day parts: tengah malam 00:00; malam 00:01 to 00:59 and awal pagi 01:00 to 04:59 (pagi also accepted); pagi 05:00 to 11:59; tengah hari 12:00 to 12:59; petang 13:00 to 18:59; malam 19:00 to 23:59. «kurang suku» not used.
  - «hari bulan» (two words, number first; Sam's spoken order shown as Spoken); fractions written joined, «per tiga» no longer accepted, with the learner note "read it as 1 per 3, i.e. 1/3"; «minit» optional ("Also fine"); «seringgit» / «satu ringgit» and «sejuta» / «satu juta» both standard; «sifar» the formal 0 in phone numbers.
  - Cards ms-c03-043, ms-c04-061 (note) and ms-j-daily-life-52 follow the ledger. Shared rules: 118 fixtures, seven more Indonesian forms disallowed. Ledger snapshot refreshed (read-only). Stage 1 ledger gaps 7 to 5. Tests 177 to 185.

- **Build A: 🔥 checkpoints and the ⚡ stage, pilot ⚡ 4 (15 Nov 2026), 48 to 49 packs, 1441 to 1453 cards.** Report: [docs/BUILD-A-report.md](docs/BUILD-A-report.md).
  - Rules re-pinned to Cikgu Sensai `fc7dec4` (104 fixtures; `ledger_rows` and `extension` supported; all agree).
  - Three 🔥 per chapter (class prep, the chapter dialogue played once with the new reply step, every word known; chapter 18 has two), lit by stamp or condition and never put out; a segmented bar on the Sedia list, the chapter screen and Home; flames in Rekod; new stamps 'dialogue' and 'stretch'.
  - When every 🔥 is lit, a blue «{n} ⚡» chip opens the chapter's ⚡ stage (no other name in the UI): extension words, harder frames with decoy tiles, a dialogue with reply steps. Blue tokens in all 8 themes (contrast tested); Rebel never fills ⚡.
  - ⚡ 4: 19 cards (12 new ledger rows L-1494 to L-1505, 7 promoted from Jambatan with their schedule moved to the new IDs), 6 frames, 14 lines with 5 reply steps. Jambatan 346 to 339 cards.
  - Laju! is ⏱️ (was ⚡). `state.lines` added (schemaVersion stays 1); savefile merge keeps one chapter stamp per kind and chapter.
  - Tests: 32 new unit tests; `tests/e2e/stretch.cjs` (screenshots in `docs/stretch-stage/`).

- **Nombor & Masa: a standalone mode for numbers, days, months and dates, fractions, decimals and percent, money and time (15 Nov 2026).** Report: [docs/NOMBOR-MASA-report.md](docs/NOMBOR-MASA-report.md).
  - On the home screen (🔢), open from day one, practice only (the review schedule never changes). Six parts, each with an explorer (roll the numbers, tap the week, turn the calendar, fraction pies, price tags, a clock with draggable hands and a spin), a chart, two draft memory hooks (en and ja) and an 8-question round: read (pick the Malay), pick (read the Malay, pick the number, clock, date, day or price) and build (from word blocks, in numbers and money).
  - Standard first, spoken marked (Sam, 15 Nov 2026): RM4.50 «empat ringgit lima puluh sen», spoken «empat ringgit setengah»; 3:30 pm «pukul tiga setengah petang» or «pukul tiga tiga puluh petang». 0 is «kosong» (everyday) and «sifar» (formal); phone numbers digit by digit; «haribulan» shown as a date variant. No 24-hour reading, no «jam» for the clock time; «kurang suku» left out (no source checked yet).
  - Distractors target belas / puluh, se- / satu, suku / setengah, petang / malam (and RM4.50 / RM4.05, 2.5 / 25, digit order, place value).
  - Three charts: number blocks, the clock with the (proposed) parts of the day, a calendar strip; each opens from its part and from every question's feedback.
  - Tests: 80 unit tests (every number 0 to 1,000,000 by rule and read back, every 5 minutes of the day, money, fractions, dates, 5,280 generated questions, the shared Indonesian-form check plus the mode's own list) and `tests/e2e/nombor.cjs` (plays all six parts; screenshots in `docs/nombor-masa/`).

- **Stage 2 step 6c-2: the new shared rules, the bridge exemption removed, the step 6b follow-ups (15 Nov 2026), 46 to 48 packs, 1441 cards.** Report: [docs/STAGE-2-step6c2-report.md](docs/STAGE-2-step6c2-report.md).
  - Rules re-pinned to Cikgu Sensai `909596e` (95 fixtures; the guard runs `expect_gaps` and `expect_no_gaps`; all 95 agree, 0 guard flags). `tools/stage-rules.mjs` follows the shared rule: a placed row is checked whole from its own chapter, a row with no chapter is never a root and counts as no row in a chaptered unit, practice-pool rows keep «primes Ch18». The step 6b bridge-batch exemption is removed.
  - Ledger: L-0195 and L-1303 Action cells synced; «In both» = Yes for the 264 Jambatan rows (264 cells); 118 places for the split Social cards (382 cells in all, verified); Journal rows 219 to 224.
  - Jambatan: the «Cara bermain» scene and the five older cards kept. The Social scene (118 cards) is three scenes by topic: Berbual dan menerangkan 45, Acara dan keluar 46, Perasaan dan pendapat 27; no card ID changed.
  - `tests/e2e/bridge.cjs` run against Hanashishou main (`4be57ac`, built from a scratch copy): passes.

- **Stage 2 step 6b: the Hanashishou bridge batch, Jambatan rebuilt, band 1 suggestion (14 Nov 2026), 1177 to 1441 cards, 45 to 46 packs.** Report: [docs/STAGE-2-step6b-report.md](docs/STAGE-2-step6b-report.md).
  - Ledger: 184 bridge rows written (L-1310 to L-1493, rows 1311 to 1494; all 3,680 cells read back); card IDs and places written for 264 rows (528 cells, verified); L-0592's Hanashishou cells moved to L-0330; Journal rows 209 to 217, row 208 Done.
  - Jambatan rebuilt from Hanashishou `4be57ac`: 346 cards (social 118, daily-life 89, office 64, home-condo 42, health 31, and a new «Cara bermain» scene with 2). A card for every ledger row a tagged scene meets first: 184 new rows, 80 group (a) rows, 77 rows that already had a card (IDs kept); five older cards kept. Spoken forms name their standard partner; notes name the scenes.
  - Class cards `ms-c04-041` and `ms-c06-021` show «baru / baharu» (L-0195).
  - A card with slash alternatives matches Hanashishou one alternative at a time, as a whole word (`hanashishouForms`); the export sends each matching alternative. «pintu masuk / pintu keluar» now joins «pintu masuk»; no other card changes.
  - Hanashishou suggestion: band 1 after Stage 1 and after Stage 2 (was band 2 once chapters 1 to 9 were ready); text changed in en, ja and ms.
  - The checker skips unplaced bridge-batch rows (otherwise «biasanya», «akhirnya» and «terlalu» fail); not in Cikgu Sensai's checker, see the report.

- **Stage 2 step 3f: rules sync and one card removed (14 Nov 2026), 1178 to 1177 cards.** Report: [docs/STAGE-2-step3f-report.md](docs/STAGE-2-step3f-report.md).
  - Ledger sync: exactly L-1303 «minggu depan» Retired and L-0530 Action «KD4 check». Card `ms-c17-026` dropped (last card of c17, no ID moved, in no Sedia Kelas list); L-1303's J and K cleared (2 cells, verified); Journal rows 202 to 205.
  - Rules re-pinned to Cikgu Sensai `4f2391b` (81 fixtures); «tanda tangan» is a disallowed form. `tools/stage-rules.mjs` matches two-word disallowed forms as Cikgu Sensai's checker does. All 81 fixtures agree; the step 3e known-divergence exemption is removed.

- **Stage 2 step 3e: new ledger rows, «tandatangan», the chapter 10 picture game (14 Nov 2026), 1121 to 1178 cards, 43 to 45 packs.** Report: [docs/STAGE-2-step3e-report.md](docs/STAGE-2-step3e-report.md).
  - Ledger sync: exactly L-0530 «tandatangan» and 37 new rows (L-1273 to L-1309). 31 class cards (L-1273 to L-1303), each last in its pack
    (c10 4, c11 4, c12 4, c13 4, c14 7, c15 2, c16 4, c17 2); no earlier card ID, frame or scenario line changed. Each shows its root and chapter;
    every example passes `tools/stage-check.mjs` at its chapter. The pack schema accepts the tag `di- -i`.
  - Practice pool (L-1304 to L-1309: menyapu, disemak, disimpan, bersukan, hidup, giliran): a new Dunia scene «Kata biasa» (world Latihan),
    six cards with pictures, primes Ch18 so it comes last in the path and the affix guard allows its forms; override key `practice_scenes`
    keeps it from being chapter 18's Sedia Kelas scene. Their ledger place now names Ch18 (Sam to confirm).
  - Chapter 10 Cari Benda picture scene «Hari bekerja dan jiran baru» (20 cards, 15 pictures; kolam renang, taman, penuh), chapter 10's
    Sedia Kelas scene. Its cards are Dunia twins of the class cards.
  - «tandatangan» in the Dunia card `ms-d-pejabat-pagi-08`. Jambatan not rebuilt: no new row is a Hanashishou deck word.
  - Ledger: 80 cells written and verified (J and K of 54 rows); Journal rows 193 to 199. Ledger baseline for the build: `00164ef`.
  - Shared fixture `lah-in-answer-key-fails` no longer fails because L-1289 «baiklah» is its own word; recorded as a known divergence in the tests
    (76 of 77 agree); the rule files are unedited. For Cikgu Sensai to change the fixture word.

- **Stage 2 step 3d: chapters 13 to 18 finished (13 Nov 2026), 1116 to 1121 cards.** Report: [docs/STAGE-2-step3d-report.md](docs/STAGE-2-step3d-report.md).
  - Six new class cards, each last in its pack: L-1268 mendaftar (c13), L-1269 tangguhkan and L-1270 batalkan (c14), L-1271 memakai and
    L-1272 berwarna (c15), L-0690 «tak tahan» (c17, "Spoken:", after «tidak boleh tahan»). Jambatan card `ms-j-office-14` dropped.
  - Nine held-back lines now use the new forms (c14 3, c15 3, c17 1, c18 2); none failed the check. Japanese drafts updated for c15 f04 and c18 f04.
  - Rules copied from Cikgu Sensai `a24a993` (R3 pair «tak tahan» → «tidak boleh tahan»); all 77 shared fixtures agree (test count 72 → 77).
  - Ledger: 7 cells written and verified (J691:K691, J1269:J1273); Journal rows 185 to 189.
  - After Sam's review (`7fbe173`, 13 Nov): the c14 batalkan line ends at «kafe.» (no «Itu keputusan kita.»: «keputusan» sounds like a ruling in
    casual speech; naturalness note in HANDOFF), and the root cards tangguh and batal are back in the c14 Sedia Kelas list. Journal row 190.

- **Stage 2 step 3c: Malay fixes to chapters 12 to 18 (13 Nov 2026), 1115 to 1116 cards.** Report: [docs/STAGE-2-step3c-report.md](docs/STAGE-2-step3c-report.md).
  - 18 lines changed after Sam's review (c12 1, c13 3, c15 3, c16 2, c17 6, c18 3), each checked with `tools/stage-check.mjs` first:
    «Borang ini wajib diisi», «Sudikah encik datang?», «Seperti ini?» / «Ya, seperti itu, tetapi ada zip.», «Takpelah», Tanaka's refusal
    with «tidak boleh tahan pedas» and others. New standard card L-1267 «tidak boleh tahan» (ledger cell J1268, Journal rows 179 to 183).
  - Seven lines keep their old wording because the new form has no ledger row (memakai, berwarna, tangguhkan, batalkan, mendaftar);
    L-0690 «tak tahan» is still not built because the shared register pair wants «tidak tahan». Questions in the report.
  - The checker reads written «-lah» («takpelah») from chapter 17 (Kata-Kata only); `fun.cjs` is deterministic (seeded `Math.random`).
  - The ledger snapshot now includes Sam's 16 Affix tags; cards follow them (c16 ter- cards).

- **Stage 2 chapters 11 to 18 (13 Nov 2026), 958 to 1115 cards.** Report: [docs/STAGE-2-c11-c18-report.md](docs/STAGE-2-c11-c18-report.md).
  One commit per chapter, each with the ledger write-back (235 cells of card IDs and places, verified by a full read-back) and
  Journal rows 153 to 175.
  - 196 new class cards, one for every ledger row of the chapter (c11 meN- 43, c12 -kan and -i 45, c13 health 24, c14 connectors
    20, c15 yang 19, c16 accidental ter- 23, c17 spoken Malay and invitations 22). Each affixed card shows its root and the chapter
    that teaches it, nasal spellings (c11), the di- partner (c11), whole words (pe-, ke-an, per-an) and the contrast between
    accident ter- and the Chapter 6 superlatives (c16). Spoken forms are marked "Spoken:" and come after their standard form;
    «kan», «lah» and «takpe / tak apa» are recognise-only. 39 Jambatan cards became class cards.
  - Every chapter has six frames, a scenario and a Sedia Kelas list with review cards from earlier chapters. Chapter 18 is the
    Stage 2 review: no new words, six frames, a 22-line working-week scenario and 20 review cards from chapters 10 to 17.
  - L-0690 «tak tahan» is not built: the ledger has no «tidak tahan» row, so the standard form cannot be taught first.
  - Chapter 15 now teaches «seperti itu» (the standard form of the Chapter 17 «macam tu»).
  - The importer builds a chapter without vocabulary rows, the pack schema allows `cards: []`, `check-content` accepts an empty
    Kelas pack only when it is a review chapter. New: `tools/ledger/join_reads.py`, `tools/ledger/wbcalls.py`.

- **Stage 2 begins: chapter 10, ber- verbs (13 Nov 2026), 920 to 958 cards.** Report: [docs/STAGE-2-c10-report.md](docs/STAGE-2-c10-report.md).
  - 41 class cards, one for every chapter 10 ledger row (units 10A routines and 10B background; «pindah» is recognise-only,
    the spoken partner of berpindah). Each ber- card shows its root. Six frames, a scenario (a working day; a new neighbour),
    and a Sedia Kelas list that reviews 13 root words from chapters 1 to 9. Jambatan drops jiran, pindah and sepupu.
  - The affix guard is stage-aware: its rules come from Cikgu Sensai's `stage-rules.json` (copied with its commit), each text is
    checked at its own chapter, and chunk exemptions only count from their own chapter. All 72 shared fixtures pass and agree
    with Cikgu Sensai's Python checker. Stage 2 packs must use only words the ledger places by their chapter.
  - Workbook v6 (`tools/make_vocab_bank_v6.py`), `tools/stage-check.mjs`, `tools/ledger/writeback.py`; the importer takes every
    chapter in the workbook. The ledger snapshot is at L-1266. Hanashishou's starting band still depends on chapters 1 to 9.

- **Clean-up after Cikgu Sensai Stage 1 (12 Nov 2026), 805 to 920 cards.** Report and hand-off:
  [docs/CLEANUP-2026-11-12.md](docs/CLEANUP-2026-11-12.md). One commit per chapter:
  - 105 new class cards from ledger rows L-0983 to L-1088 (Ch1 2, Ch2 23, Ch3 17, Ch4 19, Ch5 6, Ch6 3, Ch7 17, Ch8 5,
    Ch9 13), each with the ledger's Malay, meanings and chapter.
  - Moved: saya and the greeting words (pagi, tengah hari, petang, malam) to Ch1; sedikit / sikit to Ch2. IDs are unchanged
    and the old chapter still reviews them.
  - Removed: Assalamualaikum (faith-specific greetings are not taught), the duplicate depan, pinggan, and the kaki counter.
  - Corrected: "jalan lurus" is now terus / jalan terus / pergi terus / terus depan; frames and scenarios no longer use words
    from later chapters or words that are not in the ledger; whole-word se- and ter- frames in Ch6; formal counters marked;
    register notes (mudah / senang, tapau, oren / jingga, sahaja / saja).
  - New frames: "Kenapa / Mengapa / Apa sebab" (Ch5), "Saya pilih ___" (Ch6).
  - Three more scenario lines no longer use later-chapter words (Ch2 "di sini", Ch3 "Bagus!", Ch8 "Siap!").
  - Scenes: "Rumah terbuka Hari Raya" is now a general "Rumah terbuka" with six festival cards and a note for each;
    new Dunia scene "Salam di pejabat" for Chapter 1; Di klinik says hospital; ママック (Sam's rendering) everywhere.
  - Workbook v5, `tools/make_vocab_bank_v5.py`, `tools/ledger/sheet_to_snapshot.py`, a Dunia `Note` column and
    `sedia_kelas_review` in the importer. The ledger snapshot is at L-1088.

- khabar is read the way Malaysians say it (Sam, 7 Nov 2026): the katakana hint is カバー (Apa khabar? = アパ カバー,
  was アパ ハバル) and the voice is given "kabar". Other kh words now use the カ row too (akhir = アキル, was アヒル).
- menang (to win) joins Main badminton as card 15, after Sam approved it for the affix allow-list (7 Nov 2026):
  it is a root, not me- + nang. Malay ledger row L-0982.

## 0.10.0 (6 November 2026)

- **Points.** Every right answer earns points, with a ⚡ speed bonus and a 🔥 combo multiplier (up to ×2).
  A miss never takes points away; it only resets the combo. Points never change the review schedule.
  The summary shows score, best combo and fastest answer with "New best!" tags; Records keeps personal bests.
  Settings can hide points.
- **Laju!** (⚡ on Home): a 60-second round on words you already know (needs 8). Practice only: it does not
  change the review schedule. The clock pauses when the app is in the background.
- **Colour palettes:** Kancil Green (default), First Sound Cyan, Royal Red Gold and Rebel Blue, each with a light
  and a dark variant; every text/background pair meets WCAG AA (4.5:1). Kancil's accent is a shade darker for
  the same reason.
- **Text size:** S, M, L, XL (the whole app scales).
- New end-to-end test `tests/e2e/fun.cjs` (points, Laju!, palettes, text size).

- Ch4 time frame: "pukul empat kurang suku" (not used in everyday Malay) replaced with "pukul empat suku";
  the Ch4 lunch scenario line now says "pukul satu suku" (Sam's correction).
- Both common spellings taught: emel / e-mel, selsema / selesema, stokin / stoking, krew / kru (Sam's decision,
  recorded in the ledger's Rules tab).
- Five colloquial Dunia scenes (Vocab Bank v4, 64 cards, Claude drafts): Lepak di kedai mamak (tapau, boleh tahan,
  teh tarik...), Sembang di pantri (alamak, mana ada, lama tak jumpa...), Gambar bayi (face words), Main badminton
  (arm and leg words; it also gives Ch6 class prep a Cari Benda round) and Simpulan bahasa harian (14 idioms such
  as kepala batu, panjang tangan, buah tangan, each checked against Kamus Dewan, with a Japanese idiom hook).
- Jambatan no longer repeats a class word written as an alternative ("pintu masuk" is taught in Ch7).
- Malay ledger: rows L-0919 to L-0981 added with `tools/ledger/append_ledger.py`, which keeps existing IDs.

## 0.9.1 (6 November 2026)

- New ⚙️ Settings screen (language, display, sound, reset, about). Records (記録) now holds only stamps,
  progress and the savefile, and says where settings went.
- Change the interface language at any time: a 🌐 button at the top of every screen, including during
  practice (the new language starts from the next question).

## 0.9.0 (6 November 2026), release candidate

- **Hanashishou continuity.** New 話匠へ (To Hanashishou) screen exports a word file that Hanashishou's
  "Bring words from Kata-Kata" screen imports (Hanashishou branch `claude/katakata-bridge`).
  Five Jambatan (bridge) scenes teach Hanashishou's band 1-2 Malay words that Kata-Kata did not have, with
  Hanashishou's own meanings; cards that also appear in Hanashishou carry a 🦁 chip.
- **Same scheduler as Hanashishou.** Switched from FSRS to SM-2 with Hanashishou's exact card state, so
  progress carries over unchanged. Older saves migrate automatically.
- Release checklist: `docs/RELEASE-1.0.md`.

## 0.2.0 (6 November 2026)

- All nine chapters and the ten starter scenes live; four new scenes (Vocab Bank v3).
- Malay interface; language choice on the first screen; `?lang=` links.

## 0.1.0 (6 November 2026)

- Phase 1 MVP: onboarding, Today's practice, Sedia Kelas, Kad Kata, Cari Benda, Susun Ayat, Tanya Cikgu
  with Send to teacher, savefile, stamp card, Teacher Desk. Chapters 1-3 and three scenes.
