# Kata-Kata hand-off

Last updated 24 Dec 2026 (the English course goes on to chapter 18, elementary level, see The English course below; 23 Dec: a second reading for every chapter, see Bacaan below; the English course, chapters 1 to 9 and their drills, open to students at `#/en`, see The English course below; Kata Majmuk on the concept ladders, see Lanjutan below; 22 Dec: the same day: Kata Majmuk, Japanese support text, the action line and nudge, lesson booklets, Ujian and Tahap 3 on the ladders, each with its own section).
Earlier: [clean-up after Stage 1](CLEANUP-2026-11-12.md), [road to 1.0](RELEASE-1.0.md).

## State

- 67 live packs, 1995 cards: Kelas chapters 1 to 18 (chapter 18 is a review pack with no cards of its own), 22 Dunia scenes (20 Stage 1,
  `hari-kerja-jiran` the chapter 10 picture scene, `kata-biasa` the practice pool), 9 Jambatan scenes (512 cards; Social is four scenes by topic: Talking and explaining, Feelings and opinions, Parties and food, Music and shows; Build B3 split «Events and outings»), and eighteen ⚡ stages, `x01` to `x18` (373 cards; ⚡ 18 has none: a harder review, done when every ⚡ frame is built and its dialogue passed). 67 packs in all.
- **🔥 and ⚡ (Build A, [report](BUILD-A-report.md); Build B1, [report](BUILD-B1-report.md)):** three checkpoints per chapter (`checkpoints()` in `src/core/progress.ts`: 'ready', 'dialogue', 'chapter';
  chapter 18 has two), the chip and ⚡ screen in `src/views/stretch.ts` (route `#/sedia/N/x`), the reply step in `src/games/reply/`, decoys in Susun Ayat.
  The dialogue 🔥 needs a full play-through at 60 % first time (`dialogueNeeded`, `state.dialogues`, Sam 17 Nov); ⚡ done needs the ⚡ dialogue at 60 % too.
  «⚡ soon» (`stretchSoon`) shows for a chapter with every 🔥 lit and no pack. Rebel's ⚡ tokens are gold. Cari Benda ⚡: a source's `cari` block
  (picture scene, emoji per ledger ID, drawn core objects) gives a ⚡ run three rounds on a board of six (`stretchCari`).
  A ⚡ stage is `content/ms/stretch/xNN.json`, built by `tools/build_stretch.py N` from the ledger's «ChN (extension)» rows and `content/source/stretch/xNN.json`;
  add `xNN` to `live_stretch`. New ⚡ rows: `tools/ledger/stretch_batch.py plan N [--skip word]` (from the proposal CSV), `apply`, then the sheet write
  (insert_dimension, update_values, read back, `verify`). Promoted Jambatan rows: add their old IDs to `RETIRED_IDS` and `MOVED_CARDS` (`src/core/state.ts`). Build B2 options of `stretch_batch.py plan`: `--only`, `--start` (card numbers after a pack's existing cards), `--promote`, `--origin17`, `--manual`; `merge` joins per-chapter plans for the sheet write and `verify`. Before planning, check every new word against the whole ledger (B2 found «kesan» already at L-0674). A ⚡ dialogue line may carry `note` {en, ja} in the source, shown directly under its own line (Build B3: `lineContext` in `session.ts`; lines that are not reply steps follow the previous answer, or lead the first step). Build B3's ledger batch: `tools/ledger/b3_batch.py plan`, `stretch_batch.py apply`, metfirst + importer `--map`, `b3_batch.py fill` (Jambatan J/K from the importer), then the sheet write and `verify`. A ⚡ source note may set `tag` when the ledger's Affix tag is blank. A retired ⚡ row's card goes in `RETIRED_IDS` and `MOVED_CARDS` (B3: ms-x03-023 → ms-x03-022).
- Workbook: `content/source/2026-11-13_KataKata_VocabBank_v6.xlsx`, built by `tools/make_vocab_bank_v6.py` (v5 + chapters 10 to 18).
- Ledger snapshot: `content/ledger/malay-ledger.csv` = the sheet after the Build B3 write-back plus Sam's rows of 8 Dec (L-0001 to L-2041; L-1638 Retired; chapter 18 has no ledger cells). 8 Dec (Journal 314 to 320): L-2035 tua, L-2036 muda, L-2037 gemuk, L-2038 kurus, L-2039 gelap placed at Ch15, and Ch15 added to L-0504 beg and L-0567 meja, for Warna & Saiz Level 2; their Kelas c15 cards come with that build (Action «Kelas c15 card»). **10 Dec (Journal 341, Sam approved; Claude changed the two rows in the sheet):** L-1063 sebulan «Ch4; Ch7» and L-1275 seminggu «Ch4; Ch10 (unit 10A)» (whole words from chapter 4; a «ChA; ChB» cell is placed at its earliest chapter, as L-0359 kotak «Ch8; Ch15»); the seed was not rebuilt for this (the snapshot rows only). **10 Dec, second sync (Journal 344, 345, Sam approved; the sheet was written by Claude, this PR only mirrors it):** K (place), Q (Action), R, S, T on L-1498 kerap «Ch4» (Q «KD4 check; Kelas c4 card»), L-0526 emel, L-0419 borang, L-0525 fail, L-0934 teh tarik, L-0565 pintu, L-0514 buah, L-0512 pasar, L-0444 laut, L-0443 pantai, L-0488 kaki (core Ch place + Dunia place; R «Sam 10 Dec: core place ChN (S2b proposals, Journal 343).») and L-0602 bil «Ch11; Jambatan · Daily life» (Q «Kelas c11 card»); L-2041 Malaysia appended; Action cleared on the six c15 rows ms-c15-031 to 036 (L-0563 pakai, L-0501 seluar, L-0503 topi, L-0927 rambut, L-0432 cerah, L-0359 kotak: the cards exist). J (card IDs): L-1498 `ms-c04-076`, L-0602 `ms-c11-048, ms-j-daily-life-13`; **Claude copies these two cells and the cleared Actions to the sheet** (nothing was written to it from here). The multilingual seed was rebuilt from this snapshot at `d18aeac` (senses 2,403 to 2,404 for L-2041, links 2,955 to 2,956, english 414, japanese 406, languages 3, review 803 rows unchanged; the Origin cells carry the snapshot commit, so most seed rows differ in the diff). It includes the Nombor & Masa ledger edits of 15 Nov (L-0141 «satu pertiga», L-1410 «hari bulan»); their cards (ms-c03-043, ms-c04-061 note, ms-j-daily-life-52) follow them (`nombor_followups()` in `tools/make_vocab_bank_v6.py`; the Jambatan importer still rewrites an old «haribulan» to «hari bulan» in that card's quoted example, though Hanashishou has written «hari bulan» since `ca7adbf`).
- **Multilingual ledger, phase P1 (4 Dec 2026; design note v2, Drive `14h_t0EXHgxnoyyeJOdMjj0eF24jvwOKT`; Sam's decisions, Journal 298):**
  `python3 -I tools/ledger/seed_multilingual.py build` writes `content/ledger/seed/` (senses, english, japanese, links, languages CSVs with the tabs' headers,
  IDs pre-assigned, Changed by «Claude (seed)»; `seed-review.csv`, `seed-report.md`, `SOURCE.json`) from the ledger snapshot and `hanashishou-input.json`
  (extracted from Hanashishou `0c6cef2` by `seed ../hanashishou` or `extract`; the checkout must be clean). Merge rules M1 to M8; M3, M5 and M7 merges are
  proposed in `seed-review.csv`, never applied until Sam's verdict is filled in and `build` is run again (IDs never move: a merge marks the sense `Merged`).
  **11 Dec 2026 (P2 done, Journal 357, 358):** every row carries Sam's verdict (his eleven answers of 11 Dec and the pattern they set, filled in by Claude; see CHANGELOG).
  `check` runs the seed's own checks; `verify <tab> <read.json>…` compares a tab read back from the sheet. Unit test `tests/unit/ledger-seed.test.ts`
  (second run byte-identical, Links IDs resolve, register links agree with `content/rules/`, no Retired row gets a sense, concept tags exist).
  Nothing is in the sheet yet; the Ledger tab and `malay-ledger.csv` are unchanged. Steps: [content/ledger/seed/README.md](../content/ledger/seed/README.md).
- Affix guard: stage-aware, rules maintained here since 30 Nov 2026 (origin Cikgu Sensai `7e436f3` and its `.mjs` patch of 17 Nov (lower-case «pasar», X-X reduplication, chapter 17 pairs, ter- superlatives, look-alike roots) (`content/rules/`, 226 fixtures incl. `expect_gaps` / `expect_no_gaps`, `ledger_rows` and `extension`, all agree; there is no other checker to diverge from now; 0 flags (the «sepanjang» wrong reply in ⚡ x17 was rewritten at review); Stage 1 findings that do not block: 8 register, 5 ledger gap). **Whole word first, refined 10 Dec 2026 (Sam, Journal 340 and 342; `format.ledger_rows_and_chapters` rule 1, `affix_senses`, `sources.sam_10_dec_2026`):** a form passes from its own row's chapter (never split into a root and an affix once its row is reached), or earlier only if it splits into an affix sense Guru already teaches plus a root already placed: «disemak» (practice-pool Ch18) passes at 11 as di- (from 9) + «semak»; «semasa» (Ch14) fails at 13 because se- + a time noun is taught in no chapter. `affix_senses` replaces the two se- gates: se- counter chapter 8 (seorang, sehelai), se- equative and se- + time noun not taught (semurah, sebesar, seluas, setahun need a row of their own; the whole words setinggi, semahal, seminggu, sebulan, sehari pass at their rows), ter- superlative chapter 16 and ter- accident chapter 16 (the whole words termurah, terbesar, terbaik, tercantik and the listed terbaru, tertinggi keep passing at 6). A form with no row of its own fails as an `affix` finding, a form with a later row as a `ledger` finding. `Checker.affixSense`, `ownRow`, `isCounter`; `ruleProblems` checks the table. ⚡ packs use Kata-Kata's own-chapter extension view (`Checker` option `extension: N`). The checker began as a port of Cikgu Sensai's `language_checks.py` at `a235a35` (frozen, retired): a placed row is checked whole from its own chapter, a row with no chapter is never a root and counts as no row in a chaptered unit; the step 6b bridge-batch exemption is gone. It matches two-word disallowed forms («tanda tangan») as Cikgu Sensai's does.
- Jambatan (step 6b): `python3 -I tools/import_hanashishou_bridge.py ../hanashishou` (Hanashishou at `b9b498c`, re-pinned 12 Dec 2026) builds the nine scenes from the ledger
  and `content/bridge/hanashishou-metfirst.json` (Hanashishou's audit, remade with `tools/bridge-metfirst.sh ../hanashishou` when the ledger or its scenes
  change). The ledger's card column is the ID registry; a second run is identical, before or after a write-back. `RETIRED_IDS` in the importer lists dropped IDs never to reuse.
  Run it after `import_vocab_bank.py`. Social is split by `SOCIAL_SPLIT` in the importer (every social word must be listed; IDs stay `ms-j-social-NN`; `SPLIT_AGAIN` re-splits a retired scene such as `social-events`; a card no scene meets any more keeps its old note); `--map` now lists every Jambatan row, so `writeback.py plan` also shows place changes, and `"both": "Yes"` in a map entry plans column M (`tools/ledger/wbcalls_cols.py` writes K or M runs). Jambatan rows with no chapter are no roots for the checker (the shared rule).
- **Concept ladders (3 Dec 2026, Sam's decision from the Kata-Kata × Hanashishou concept-ladder plan, F1):** `content/concepts/concepts.json` holds the 17 concepts
  of plan A.2 with the A.3 ladders (rungs A1 to C1 per language; a rung is a list of pointers or exactly `["GAP"]`; every English rung carries
  `level_check: unverified_egp` until the English Grammar Profile check, plan session F0; Japanese names `ja_review: pending`), format
  `content/schema/concepts.schema.json`, readable table per concept in `docs/concepts.md` (generated: `npm run concepts:doc`; `content:check` fails when it is stale).
  `tools/concepts-check.mjs` runs inside `content:check` and `tests/unit/concepts.test.ts`: Kata-Kata pointers (`f:cNN-fNN` frames, `g:cNN-gNN` Guru points,
  `xNN` ⚡ stages, `#/` routes) resolve against the live packs, Guru files and router; Hanashishou pointers (`focus`, `lesson`, `talk`, `email`, `ep`, `fw`, `lf`)
  against `content/concepts/hanashishou-index.json`, which records the pinned commit (`hanashishou@f6fd5c065c8978dc2432d1b381e66204396f6d49`) and is made by
  `npm run concepts:index` (`tools/hanashishou-index.mjs`, Hanashishou checked out clean at `../hanashishou`; a second run is identical). Re-run it when
  Hanashishou moves; its diff shows what changed. No UI, drill, ledger row or rule change. Changes to the list need Sam's agreement and a Journal row
  (AGENTS.md rule 10; Sam approved six Sudah & Selalu Level 2 pointers on 9 Dec 2026 (Journal 338; Claude's Journal rows, one each, listed in the PR report): `#/kala/ms/sudah/2`, `sedang/2`, `akan/2`, `pernah/2` on tense-aspect ms A2, `#/kala/ms/kali/2` on frequency ms A2, `#/kala/ms/bila/2` on time-dates ms A2; Sam approved six Sudah & Selalu pointers on 4 Dec 2026: `#/kala/ms/kali` on frequency ms A1; `#/kala/ms/sudah`, `sedang`, `akan`, `pernah` on tense-aspect ms A1; `#/kala/ms/bila` on time-dates ms A1; one Journal row each, listed in the PR report): the first Journal rows are the list in the PR report (the 17 concepts, each pointer fix, the rungs whose feature the plan did not name).
- Kata-Kata's half of Stage 2 (build step 3) is finished. Cikgu Sensai is frozen (30 Nov 2026) and will not do its steps 4 and 5; Hanashishou step 6 is
  outside this repo (its Stage 3 alignment, 28 Nov 2026, is in; its audit now reads «ChN (extension)» rows as unplaced, like practice-pool rows). Nobody refreshes `curriculum/reference/katakata/` in Cikgu Sensai any more. Open questions for Sam: [STAGE-2-step3e-report.md](STAGE-2-step3e-report.md) section 11.
- Practice words (ledger place «Kata-Kata practice pool (not core)») live in a Dunia scene that primes Ch18 (`kata-biasa`, world Latihan,
  override key `practice_scenes`): the guard reads placement from the place column, so such rows need a ChN in their place to be used in a pack.

- **Concept ladder screens (4 Dec 2026, section E of the concept-ladder plan; routes `#/konsep` and `#/konsep/<id>`; PR, Sam merges):** `src/views/konsep.ts` renders
  the model from `src/core/konsep.ts` (pure: `conceptIndex`, `conceptView`, `hsLink`, `hubConcepts`), which parses each pointer with `src/core/pointers.mjs`. That module is the
  pointer grammar, parser and resolver moved out of `tools/concepts-check.mjs` (which imports and re-exports it); plain ESM with JSDoc so Node can load it from `tools/`.
  List: 17 concepts, names in the interface language (the Malay interface shows the English name; Japanese names carry a 下書き chip). Page: a block for each language the concept covers,
  rungs A1 to C1; a line per pointer: Kata-Kata route → in-app link (label «⏳ Sudah & Selalu · <part>», «🔢 Nombor & Masa · <part>», the same for ⚖️ and 🔗); `g:` and `f:` →
  «Chapter N · grammar point 6» / «Chapter N · sentence patterns 3 to 6» linking to `#/sedia/N`; `xNN` (and `f:xNN`) → «Chapter N · ⚡ stage» linking to `#/sedia/N/x`; GAP → «not yet»;
  every English rung with `level_check: unverified_egp` carries «level not yet verified». Hanashishou links (SPEC 8.2, main `33f34cc`; `parseRoute` in `src/app/hooks.ts`, allowlist in `src/app/links.ts`),
  base `HANASHISHOU_URL`, query by `URLSearchParams`, always `from=katakata&concept=<id>&back=#/konsep/<id>` (`BACK_KONSEP` is Hanashishou's pattern; a link is not built when it fails):
  `focus:pack/topic@band` → `#/focus/<pack>?mode=<band>&topic=<topic>`; `lesson:id` → `#/focus/lesson/<id>?target=en`; `talk:id` → `#/focus/talk/<id>`; `email:id` → `#/focus/emails/<id>`;
  `ep:pack/episode` → `#/play/<pack>/<episode>?target=<ms|en by the rung>`; `lf:` and `fw:` have no Hanashishou route and show as text with «no page of its own».
  Hubs: `ladderLinks(hub)` under the drill's parts: the concepts whose Malay ladder lists the route (kala: tense-aspect, frequency, time-dates; nombor: time-dates, numbers-quantity); Lebih & Paling,
  Sebab & Kalau has no pointer in `concepts.json` yet (rule 10; proposed in Backlog), so `HUB_FALLBACK` gives `comparison` and `linking` (Warna & Saiz left it on 9 Dec, when its four Level 2 pointers went into describing ms A2; the hub link names the ladder with a «Level 2» suffix, `sifat.level2`), and `tests/unit/konsep.test.ts` fails when `concepts.json` starts
  listing the drill, as the cue to drop the fallback. Read-only, no teacher mode, nothing written (a test scans the sources; the e2e compares the saved state). Tests `tests/unit/konsep.test.ts`, `tests/e2e/konsep.cjs`
  (screenshots `docs/konsep/`: the index and two concept pages in en, ja and ms, a dark page, two hubs with the link). No `content/concepts/`, rules or ledger change.
- **Nombor & Masa** (standalone mode, 🔢 on Home, route `#/nombor`; open from day one, practice only): generators in `src/core/nombor.ts`
  (numbers 0 to 1,000,000, phone digits, days, dates, fractions, decimals, percent, money, clock times, questions and distractors), screens in
  `src/views/nombor.ts` and `nombor-charts.ts`, tests `tests/unit/nombor.test.ts` and `tests/e2e/nombor.cjs` (screenshots to `docs/nombor-masa/`).
  `DAY_PARTS` follows Sam's table of 15 Nov (six parts incl. awal pagi); `QUIZ_HOURS` keeps questions away from the edges. The mode uses no ⚡ or 🔥 (reserved
  for the chapter stretch stage). It adds no cards and no ledger cells. Every generated string passes the shared `malaysian-form` check and the
  mode's own `INDONESIAN_NUMBER_FORMS` list. Sam's answers to the open questions are applied: [NOMBOR-MASA-answers-report.md](NOMBOR-MASA-answers-report.md) (none remain).
- **Sudah & Selalu** (時制と頻度; 3 Dec 2026, section B of the concept-ladder plan with Sam's decisions of 3 Dec; ⏳ on Home beside Nombor & Masa,
  route `#/kala/ms[/<part>]`, Malay only (any other language in the route falls back to `ms`); open from day one, practice only, «chapter 4» on the hub):
  generators in `src/core/kala.ts` (closed lists, every word a ledger row placed at chapter ≤ 4; six parts sudah, sedang, akan, pernah, kali «Berapa kali?»,
  bila; item types read, pick, build, reply; standard forms first, «dah» and «tengah» only as labelled spoken variants), screens in `src/views/kala.ts`
  and `kala-charts.ts` (timeline, and the week strip from `nombor-charts.ts` with ticks). Rounds grade exact counts only («setiap hari», «tidak pernah»,
  «sekali / X kali seminggu»); «selalu», «biasanya», «kadang-kadang», «jarang» appear in the explorer and chart as an approximate label, never graded
  (`APPROX` is a draft scale for Sam). Level 1 only. Record `state.kala.ms[part]` (`migrate()`, savefile merge, one line in the progress report);
  mistakes go to the log with game `kala`. Sedia Kelas chapter 4 has a «Drill: Sudah & Selalu» button. The summary links Malay Hanashishou episodes
  (`HS_EPISODES`, checked against `hanashishou-index.json`), no Focus links. Guard: `tests/unit/kala.test.ts` runs the stage checker at chapter 4
  (malaysian-form included) over every string the generators can produce. Review file `docs/review/kala-ms-lines.csv` (Malay, English, Japanese draft,
  `ja_review` pending), remade by `npm run kala:review`. e2e `tests/e2e/kala.cjs`, screenshots `docs/sudah-selalu/`. `tools/concepts-check.mjs` now accepts
  `#/kala/ms` and `#/kala/ms/<part>` pointers; the six pointers of 4 Dec are in `concepts.json` (below).
  **English side (11 Dec 2026, Tenses & Frequency, `#/kala/en[/<part>]`).** Sam's plan: Kata-Kata is the beginner to elementary primer for
  Malay and English learners. The hub has «Bahasa Melayu / English» tabs (`kalaLangTabs`). Generators `src/core/kala-en.ts`, screens `src/views/kala-en.ts`,
  same people and activities as the Malay drill. Six parts from concept ladder plan B.2 / F7: past (yesterday, didn't), now (every day / now), future
  (going to + tomorrow, the day after tomorrow, next week), perfect (already, just, yet, ever / before, never), often (never, once, twice, three to six times
  a week, every day) and when (the time word picks the verb form). Levels A1 / A2 are estimates shown as «level not yet verified» (`unverified_egp`, plan F0).
  Full forms first; contractions are labelled Spoken, «did not» / «have not» Formal; «will» only as an «Also said» variant of going to, never asked; the rough
  words (always, usually, sometimes; rarely on the ladder only) never graded. Items: read, pick, build and «form» (one-word gap: verb form, am / is / are, or
  already / yet / just / before / never; a wrong word never makes a line any sentence with that picture accepts). New mark `dayno` on the timeline
  (didn't). `speak(text, {lang: 'en'})` picks an en-GB, then en-MY, voice. Record `state.kala.en[part]`, mistakes `kala:en:<part>:<sentence>`, the English
  parts on the same Sudah & Selalu line of the progress report. The summary links Hanashishou's English Focus (`EN_HS`, checked at Hanashishou 7f07493:
  tenses Focus band 2 topics pp_ps and plans, the lesson «Giving a project update» with target=en, the talk «Introduce your company»), with
  `from=katakata&concept=…&back=#/kala/en/<part>`; Hanashishou has no band 1 or frequency item, so «How often?» has none. Tests
  `tests/unit/kala-en.test.ts`, review file `docs/review/kala-en-lines.csv` (remake: `KALA_EN_REVIEW_WRITE=1 npx vitest run tests/unit/kala-en.test.ts`),
  e2e `tests/e2e/kala-en.cjs`, screenshots `docs/sudah-selalu/en/`. For Sam: (1) `concepts.json` pointers, **applied 12 Dec 2026 (Sam's OK)**: tense-aspect en
  A1 `#/kala/en/past`, `#/kala/en/now`, A2 `#/kala/en/future`, `#/kala/en/perfect`; frequency en A1 `#/kala/en/often`; time-dates en A2 `#/kala/en/when`
  (`pointers.mjs` / `concepts-check` accept `#/kala/en/<part>` on en rungs only; the konsep screenshots in `docs/konsep/` were not regenerated); (2) the Japanese drafts;
  (3) the EGP level check; (4) not built: a reply item, teacher mode and Level 2 for the English side.
  **4 Dec 2026 (Sam):** (a) *Frequency scale.* `LADDER` in `src/core/kala.ts` is a vertical % ladder: selalu ~90–100 % (いつも), biasanya ~70–80 % (たいてい・ふだん), kadang-kadang ~30–50 % (ときどき), jarang ~10 % or less (めったに〜ない), tidak pernah 0 % (全然〜ない). «jarang» carries only an English and Japanese explanation (about once a month or less / 月に1回以下), no Malay sentence. It sits beside the week strip in the explorer and the frequency chart (`freqBoard` in `kala-charts.ts`). `APPROX` is now 7 and 6 selalu, 5 and 4 biasanya, 3 to 1 kadang-kadang, 0 none; no count maps to «jarang». The strip lights that word's rung (0 days lights the exact word «tidak pernah» through `rungOf`); the screen shows no «X/7 = Y %». The four approximate words are still never an option or answer. Japanese anchors are drafts (`ja_review: pending`, `docs/review/kala-ms-lines.csv`). (b) *Teacher mode.* `ClassSource {kind:'kala', lang:'ms', part}`, activities `explore` (the explorer on the TV: timeline, week strip, % ladder) and `kala` (8 slides: `kq` question slides and the answer reveal), launcher tab ⏳ Sudah & Selalu beside 🔢 with the six parts; keys unchanged; `beginClassRun`, nothing written (`tests/unit/teacher.test.ts` and `tests/e2e/teacher.cjs` compare the saved state before and after). (c) *Guru `drills`.* Optional `drills` on a grammar point (`route` + `label` en/ja/ms in `guru.schema.json`); the Guru screen shows a «drill on screen» link; `tools/guru-check.mjs` resolves each route with `resolvePointer`. Linked: `ms-c04-g04` (frequency) → `#/kala/ms/kali`; `ms-c04-g06` (aspect markers) → sudah, sedang, akan; `ms-c04-g07` («pernah» experience) → pernah. IDs checked against the file. «Sudah & Selalu» is a product name in `guru-check`, and a `route` key counts as a name. The «baru» line of g06 has no link of its own (it shares the pernah part). No ledger row, no stage-rule change.
  **Level 2 (9 Dec 2026; the plan's B.1 «Malay Level 2 adds ber-/meN- verbs and is labelled A2, ch 10 to 11» and the Bila? row «+ tadi at Level 2, ch9»; the A.3 tense-aspect and frequency A2 rungs).**
  All six parts have a Level 2 at `#/kala/ms/<part>/2`, opening at `L2_PART_CHAPTER` (sudah and bila at 9; sedang, akan, pernah, kali at 10); the
  level is the learner's chapter capped at 11 (`kalaLevel2`), 11 on a teacher's device and in class (`KALA_L2_CHAPTER`). What each chapter adds (header
  comment in `src/core/kala.ts`): **sudah** ch9 «sudah / belum» + a «di-» verb with the thing first (c09 g04, f03: «Kek sudah dibeli.», «Surat belum
  dihantar.»), ch10 life events with ber- (c10 g07, f06: «Saya sudah berkahwin.», «Dia belum bertolak.»), ch11 meN- + its thing (c11 g05: «Saya sudah
  menghantar surat.»); **sedang** ch10 «sedang / masih» + ber- («Dia masih bersekolah.»), ch11 meN- and the reply «Awak sedang menulis apa?» (f05);
  **akan** ch10 ber- («Kami akan bertolak esok.»), ch11 meN-, and the chapter 9 line «Kedai akan dibuka esok.»; **pernah** ch10 «baru berpindah» and
  «pernah» with ber- / meN- verbs (no new marker); **kali** ch10 «Setiap pagi saya bersarapan pukul tujuh.» (c10 g03, f01; a «setiap pagi … pukul …»
  explorer mode with a clock, `dailyPicture` in `kala-charts.ts`) and counts with ber- verbs («Saya bersenam tiga kali seminggu.»), ch11 meN- verbs;
  **bila** ch9 «pagi tadi» (c09 g05; «tadi» L-0379; a «tadi» tick on the timeline), ch10 and ch11 verbs. Verbs: `ACTIVITIES2` (5 «di-», 18 ber-, 15 meN-,
  each with `ch`, optional `forms` and `over` lines where the generic English or Japanese would be wrong, «Saya sudah berkahwin» = I am married),
  plus five Level 1 activities in «pagi tadi» lines (`TADI_ACTS`). Left out (taught later): «belum» against «tidak» (c13 g02; only the note «see chapter
  13» on «Belum.»), «semasa» and «sejak» (c14 g06), «kerap» (Ch4 extension, not core), «sehari» as a frequency (chapter 11 uses it for prices only),
  «hari ini» as a «Bila?» answer at Level 2. **Rounds:** same four item types and true-of-picture marking; `newestSlot` gives four of eight slots to
  items of the learner's own chapter when it is above the part's opening chapter; wrong options from curated pairs only (`DECOYS2`, `CONFUSABLE`
  pairs with tadi, the daily times of the same activity). Mistakes `kala:ms2:…`. **Screens:** a Level 2 block on the hub (`.kala-l2`, «Opens at
  chapter N» before it opens), a level selector on each part (`.kala-level-btn`), a «Bab N» chip on every Level 2 picture and item, the chart with a
  Level 2 section (`chartContent(id, true)`); a `/2` route that is not open falls back to Level 1. Level 1 output is byte-identical (fingerprint
  compared before and after). **Records:** `state.kala2` (migrate, savefile merge); the progress-report line reads «Level 1: … Level 2: …» once a
  Level 2 round is played. **Teacher mode:** a Level 1 / Level 2 choice on the ⏳ tab (`pick.level`, shared with 🎨 through `LEVEL_TABS`);
  `ClassSource {kind:'kala', level: 2}` runs the explorer at 11 and a round with «Bab 9/10/11» chips; nothing written. **Guru links:** c09 g04 →
  sudah/2, g05 → bila/2; c10 g03 → kali/2, g07 → sudah/2, sedang/2, pernah/2; c11 g05 → sedang/2, sudah/2, akan/2. **Sedia Kelas:** «Drill: Sudah &
  Selalu Level 2» at chapter 9 (sudah/2), 10 (kali/2), 11 (sedang/2). **Hanashishou** (`HS_EPISODES2`, pinned index, `hsPlayUrl`, back
  `#/kala/ms/<part>/2`): sudah card_blocked (ch16), lift_chat (ch17); akan annual_leave (ch16); pernah standup_update (ch15); kali grab_ride_chat (ch17);
  bila phone_plan (ch14), lost_wallet (ch16), wifi_down (ch17); sedang none. **Guard** (`tests/unit/kala2.test.ts`, 24 tests): every Level 2 string
  at its own chapter and at chapter 11 with the stage checker (malaysian-form included), the Indonesian list and the Kelas-core-only rule; 1,967
  distinct Malay strings, all pass; negative controls (chapter 10 and 11 strings fail at 9; «semasa» and «kerap» are caught). Review file: 1,938 Level 2
  rows added to `docs/review/kala-ms-lines.csv`, marked `<part> L2 (chN)`. `pointers.mjs`, `concepts-check` and `guru-check` accept `#/kala/ms/<part>/2`.
  e2e: `kala.cjs` (Level 2 at chapters 4, 9 and 11, `l2-*.png`), `teacher.cjs` (Level 2 class run writes nothing), `guru.cjs` (c09 to c11 links).
  No change to `content/rules/`, `content/concepts/` or the ledger.
  **S2b lines (10 Dec 2026, Sam's list [review/s2b-ledger-proposals.csv](review/s2b-ledger-proposals.csv), Journal 343 to 345).** The core places of the proposal rows
  are in the ledger now, so the lines they allowed are in the drill, each at its own chapter (`ch` on the activity; guard: stage checker at that chapter, one
  chapter earlier it fails, Kelas core rows only). *Things* (`THINGS`, with «di-» passives): «Emel itu» (L-0526), «Borang itu» (L-0419), «Fail itu» (L-0525) join `surat-dihantar`
  (ch9: «Emel itu sudah dihantar.», «Borang itu belum dihantar.», «Fail itu sudah dihantar.»); «Pintu» (L-0565) and «Pasar» (L-0512) join `kedai-dibuka` (ch9: «Pintu akan dibuka esok.», «Pasar akan dibuka esok.», the English
  and Japanese follow the subject); `teh-diminum` («Teh tarik sudah diminum.», L-0934) and `pintu-ditutup` («Pintu sudah ditutup.») at ch9. *People:* `minum-teh-tarik` ch9 (sudah «Saya sudah minum teh tarik.»; bila
  «Pagi tadi saya minum teh tarik.»); `berenang-laut`, `berenang-pantai` ch10 («Kami sudah berenang di laut / pantai.»); ch11 `membaca-emel` («Saya sudah membaca emel itu.»; bila «Pagi tadi saya membaca emel itu.»),
  `menghantar-fail` («Saya sudah menghantar fail itu.»), `membayar-bil` («Saya sudah membayar bil.»; bila), `membeli-buah` («Saya sudah membeli buah di pasar.», sedang «Saya sedang membeli buah di pasar.»).
  *Chapter 7:* `pergi-pantai` («Kami sudah pergi ke pantai.», sudah) and `ke-malaysia` («Saya pernah ke Malaysia.», pernah; Malaysia L-2041). Level 1 is chapter 4 only, so these two sit in **Level 2 under their own
  chapter 7** (chip «Bab 7»; Level 2 itself still opens at 9 / 10); `KalaChapter = 7 | 9 | 10 | 11`, `isLevel2` from 7. They are the last two activities of `ACTIVITIES2`, so no part's first activity changed.
  *«kerap» (L-1498, ch4):* the rough word beside biasanya, **not on the % ladder, no count maps to it, never an option or answer**. `KERAP_LINES` (saya main golf ch4; saya bersenam, dia berenang ch10),
  shown as a `.kala-kerap` box in the «kali» explorer when the pair is curated and a one-line note under the frequency chart (`kala.kerap_hint`, `kala.chart.kerap`, en / ja / ms). **For Sam (scale call):**
  «kerap» is placed beside «biasanya» without a % range; say if you want a rung or a range. The pattern also yields extra natural forms for the new activities (belum; akan with esok / lusa / minggu depan; masih for «dibuka»).
  *Lines of the CSV that were adapted* (each also in Backlog): «Awak pernah ke Malaysia?» has no host in the pernah part (it has no exchanges), so statements «Saya pernah ke Malaysia.» / «belum pernah» / «baru»; «Saya sudah membaca emel itu pagi tadi.» and
  «Saya sudah minum teh tarik pagi tadi.» mix sudah + tadi and fit neither part, so the sudah line and the «Pagi tadi saya …» bila line cover them («Saya … pagi tadi» is the labelled «also» variant); bare «Borang sudah dihantar.» is «Borang itu sudah dihantar.»;
  «Kaki saya masih sakit.» not added (no contrast forms); «berjalan kaki» not added (no ledger row, not in Sam's list). 125 rows added to `docs/review/kala-ms-lines.csv` for Sam's native read (Japanese pending).
  Tests: `kala.test.ts`, `kala2.test.ts` (new «S2b» block: 20 wanted lines, chapter, part, own-chapter guard, fails one chapter earlier, ≥ 3 forms, the four non-lines), e2e `kala.cjs` (who-chips, chapter 7, banned words no longer list kerap / bil / emel).
- **Teacher mode, memory cards, progress reports, student slots** (17 Nov 2026, [report](TEACHER-MODE-report.md), [guide for Sam](teacher-guide.md), [key card](teacher-mode-keys.md)): the device setting in `src/core/teacher.ts` (IndexedDB key `teacher`); class runs on a copy of the learner (`beginClassRun` / `endClassRun` in `src/core/state.ts`); slides in `src/core/classroom.ts`, the presenter in `src/views/classroom.ts`, the launcher, strip and menu in `src/views/teacher.ts`, keys in `src/core/keys.ts`, wake lock and full screen in `src/core/screen.ts`, CSS under `:root[data-teacher]`. The mistake log (`state.mistakes`, `src/core/mistakes.ts`, cap 300) and `state.nombor`, both filled by `migrate()`; the memory card is the savefile (`cardFilename`); the progress report `src/core/progressreport.ts`; slots `src/core/slots.ts` and `src/views/students.ts` (keys `slots`, `slot:<id>`, `autosaves`); the Desk reads cards and reports through `src/teacher/files.ts`.
- **Lebih & Paling** (比較; 4 Dec 2026, phase F8 and the comparison ladder of section A.3 of the concept-ladder plan; ⚖️ on Home beside ⏳,
  route `#/banding/ms[/<part>]`, Malay only (any other language falls back to `ms`); open from day one, practice only, «chapter 6» on the hub. Name and
  route are working choices for Sam, see Backlog): generators in `src/core/banding.ts` (closed lists, every word a core ledger row placed at chapter ≤ 6;
  six parts lebih, kurang, sama, paling, sangat, mana from Guru `ms-c06-g02` to `g06` and frames `ms-c06-f01` to `f07`; six scenes: rent of four condos,
  room sizes, heights of four named people, temperature yesterday / today / tomorrow, café ratings, station crowds; six degree items on a gauge).
  Every sentence is a claim about a picture (bars with values, or a gauge with a dashed limit line), and an option is right exactly when its claim holds
  (`holds()`), so an equivalent wording («B lebih murah daripada A» beside «A lebih mahal daripada B») is never offered as wrong. Item types read, pick,
  build (two decoy tiles), reply (every part: the chapter 6 dialogue asks and answers each one). Only the chapter 6 whole words setinggi, semahal,
  termurah, terbesar, terbaik (tercantik left out: no picture shows beauty); «… sekali» and «amat …» (formal) are labelled variants of «sangat …».
  Screens `src/views/banding.ts` and `banding-charts.ts` (explorer: scene and word chips, a slider per bar or the gauge; the sentence and «the same picture,
  said another way» come from `explorerSays()` in the core, so the guard reads them; charts Comparing and Very and too). Record `state.banding.ms[part]`
  (`migrate()`, savefile merge, one line in the progress report); mistakes with game `banding`. Sedia Kelas chapter 6 has a «Drill: Lebih & Paling»
  button. Summary: no Hanashishou episode yet (`HS_EPISODES` empty: plan A.3 marks Malay B1 comparison GAP and the pinned index has no lines).
  Guard: `tests/unit/banding.test.ts` runs the stage checker at chapter 6 (malaysian-form included) plus the Indonesian list and a core-rows-only rule over
  every string the generators, exchanges and explorer can produce (1,180 distinct), and checks 900 seeded rounds against that set. Review file
  `docs/review/banding-ms-lines.csv` (1,113 rows; Japanese drafts, `ja_review` pending), remade by `npm run banding:review`. Teacher mode:
  `ClassSource {kind:'banding'}`, activities `explore` (`bexplore`) and `banding` (8 `bq` slides), launcher tab ⚖️ Lebih & Paling after ⏳; keys unchanged;
  nothing written. Guru chapter 6 `drills`: g02 → lebih, kurang; g03 → sama; g04 → paling; g05 → sangat; g06 → mana («Lebih & Paling» is a product name
  in `guru-check`). `tools/concepts-check.mjs` accepts `#/banding/ms[/<part>]`; `content/concepts/` unchanged (proposed pointers in Backlog).
  e2e `tests/e2e/banding.cjs`, screenshots `docs/lebih-paling/`.
  **Level 2 (11 Dec 2026, chapter 16, A2).** Four parts gain a Level 2 at `#/banding/ms/<part>/2` (`src/core/banding2.ts`, `BandingLevel2 = 16`): lebih,
  sama, paling and mana compare on two new scenes in `banding.ts` (`SCENES.jarak`: bank, kedai, sekolah, hospital in km, dekat / jauh, Ch7 rows;
  `SCENES.umur`: Encik Tanaka, Cik Mei Ling, Encik Rahman, Puan Aini, tua / muda, Ch15 rows, with `Adj.eq` so the same age is «sama umur dengan», never
  «sama tua»). People are asked with «Siapa» (`siapa()`), places with «Yang mana». A fifth part «ter» is Level 2 only (`#/banding/ms/ter` redirects to
  `/2`; before chapter 16 it shows the hub): the chapter 6 «most» words termurah, terbesar, terbaik against the chapter 16 accidents tertinggal, terlupa,
  terlepas, tertumpah (Guru c16 g02 and g06), each accident a claim of its own (`Claim2 = Claim | {rel:'oops'}`, `holds2()`) drawn as a row of icons
  (`oopsPicture()`: place, thing, 🚶; 🏃 🚆💨; 🙂 🏷️ ❓; drink 💦 🍽️). Wrong options in «ter» are the other ter- or another accident. Item types read, pick,
  build; reply in the four comparing parts. kurang and sangat have no Level 2. New words from the ledger only (dekat, jauh, tua, muda, umur, siapa,
  tertinggal, terlupa, terlepas, tertumpah, maaf, nama, rumah, pejabat, meja, kunci, dompet, beg tangan, cermin mata, payung, kereta api, kopi, teh, bank,
  kedai, sekolah, hospital); none added. Level 1 output unchanged (review rows identical). Level selector on parts with both levels, a Level 2 block on
  the hub from chapter 16 (or on a teacher's device), a Level 2 section and a ter- table in the Comparing chart (`level2Sections()`). Records
  `state.banding2` (migrate, savefile merge, one report line with both levels), mistakes `banding:ms2:…`. Teacher mode: a level choice on the ⚖️ tab
  (shared with ⏳, 🔗 and 🎨; the class «ter» explorer is `terExplorer()`); nothing written. Guru c16 g02 and g06 drill links (`#/banding/ms/ter/2`);
  Sedia Kelas «Drill: Lebih & Paling Level 2» at chapter 16 (opens «ter»). No Hanashishou episode (`HS_EPISODES2` empty). Guard
  `tests/unit/banding2.test.ts`: every Level 2 string at chapter 16 (malaysian-form, the Indonesian list, core rows only), negative controls (accidents fail
  at 15, tua / muda lines at 14, distance at 6), the only ter- words are the seven above; rounds, build acceptance, explorer, records, report, links.
  Review file: 326 Level 2 rows marked `<part> L2 (ch16)`. Japanese drafts, `ja_review` pending. `pointers.mjs`, `concepts-check` and `guru-check`
  accept `#/banding/ms/<part>/2`. No change to `content/rules/`, `content/concepts/` or the ledger (proposed pointers and wanted words in Backlog).
- **Sebab & Kalau** (つなぎ言葉, Japanese draft; 4 Dec 2026, phase F8 and the linking ladder of section A.3 of the concept-ladder plan; 🔗 on Home after ⚖️,
  route `#/sambung/ms[/<part>]`, Malay only; open from day one, practice only. Name and route are working choices for Sam, see Backlog): generators in
  `src/core/sambung.ts` (closed lists). Five parts, each open from the chapter its linker is taught, and each guarded at that chapter: sebelum (Sebelum /
  Selepas, ch 4, `ms-c04-g08`), sebab (Sebab / Kerana, ch 5, `ms-c05-g05`, frame f06), tetapi (ch 5, `ms-c05-g03`, f02), kemudian (ch 7, `ms-c07-g04`, f03),
  kalau (ch 7, `ms-c07-g05`, f05). The hub shows each part's chapter. Pictures carry the meaning without English: a strip of numbered steps (sebelum,
  selepas, kemudian), a 💡 reason ⇒ what it led to (sebab, kerana), a thing with one 👍 and one 👎 point (tetapi; prices as «RM n»), a route of arrows
  to a place (kemudian), and a condition fork (kalau). Every sentence is a claim about the picture and an option is right exactly when it holds (`holds()`),
  so «Saya makan sebelum tidur» and «Saya tidur selepas makan» are both right for one strip; a build accepts every true wording (`trueForms`), and build
  decoys swap the linker or the clause order. Item types read, pick, build and reply in every part (replies: «Bila awak …?», f06 «Kenapa / Mengapa / Apa
  sebab …?», f02 «Bagaimana rasa …?», s01 «Stesen di mana?» with bank, tandas and hospital, s10/s11 «Berapa lama …?» and «Saya naik teksi atau jalan
  kaki?»). The spoken «tapi» appears only as a labelled variant after the standard «tetapi». Screens `src/views/sambung.ts` and `sambung-charts.ts`
  (explorer: picture first, chips under it; the sentence and «the same picture, said another way» come from `explorerSays()` in the core; charts Order
  and Reason, but, if). Record `state.sambung.ms[part]` (`migrate()`, savefile merge, a «Sebab & Kalau» line in the progress report); mistakes with
  game `sambung`. Sedia Kelas chapter 7 has a «Drill: Sebab & Kalau» button. Hanashishou: plain `#/play/<pack>/<episode>` links (as Sudah & Selalu;
  Kata-Kata does not send Hanashishou's link parameters yet) to nine Malay episodes of the pinned index that use the linker, all at chapter 14 to 16
  (`HS_EPISODES`); the tetapi episodes say the spoken «tapi», and the screen says so. Guard: `tests/unit/sambung.test.ts` runs the stage checker
  at each part's own chapter (4, 5 or 7; malaysian-form included) plus the Indonesian list and a core-rows-only rule over every string the generators,
  exchanges and explorer can produce (sebelum 935, sebab 147, tetapi 263, kemudian 2,406, kalau 100 distinct; 3,851 across the parts), checks that the chapter 4 part never says
  a chapter 5 or 7 word, and checks 150 seeded rounds per part against that set. Review file `docs/review/sambung-ms-lines.csv` (2,457 rows; Japanese
  drafts, `ja_review` pending), remade by `npm run sambung:review`. Teacher mode: `ClassSource {kind:'sambung'}`, activities `explore` (`sexplore`) and
  `sambung` (8 `sq` slides), launcher tab 🔗 after ⚖️; keys unchanged; nothing written. Guru `drills`: c04 g08 → sebelum; c05 g03 → tetapi, g05 → sebab;
  c07 g04 → kemudian, g05 → kalau. The Malay label of each link is the part title only, because «sebab» (ch 5) and «kalau» (ch 7) in the product name
  fail `content:check` inside chapters 4 and 5; «Sebab & Kalau» is a product name in `guru-check`. `tools/concepts-check.mjs` accepts
  `#/sambung/ms[/<part>]`; `content/concepts/` unchanged (proposed pointers in Backlog). e2e `tests/e2e/sambung.cjs`, screenshots `docs/sebab-kalau/`.
  **Wrong options (4 Dec 2026, plausibility pass).** A wrong option must make sense in daily life and be false of the picture, so a learner cannot rule it out
  by common sense. `claimPool` (the pool the wrong read sentences come from, also what a build is checked against) no longer pairs any two activities,
  reasons and outcomes or points: it holds the curated pairs only. Order: `ORDER_PAIRS` / `KEMUDIAN_PAIRS` and each of them reversed (the linker swapped
  or the clauses reversed, which says the same flipped meaning) unless it is in `ORDER_NO_FLIP` («bangun, mandi», «bangun, makan», «badminton, mandi»,
  «turun, kaki»: the reversal is not a day); `plausibleOrders(part)`. Route: `ROUTES` and each reversed (`plausibleRoutes()`). Cause: the six `CAUSE_PAIRS`
  (the reply uses `CAUSE_ALSO`, below). Point pairs: the thing's `evalPairs` either way round (no flipped points: «Tidak sedap, tetapi pedas» says two bad
  things). Rules: each rule's own sentences, the swapped ones only where the rule's `alsoOk` lists them, and the other rules' sentences. Wrong pictures
  (`wrongPictures`) obey the same (`curatedPicture`). `rivalClaims` prefers the flip, then a curated pair that shares a word, then any curated pair, one
  wording per meaning. Replies: «Bila awak mandi?» offers the other side's linker swapped when that is a day («Selepas makan.»; «Sebelum bangun.» is never
  offered) then a curated neighbour («Sebelum pergi kerja.»); «Kenapa awak …?» offers other reasons from `CAUSE_ALSO` (outcome → reasons that could also
  explain it); «Bagaimana rasa …?» offers the thing's other curated pairs the same way round («Sedap, tetapi masin.», «Tidak sedap, tetapi murah.»).
  Tests: `tests/unit/sambung.test.ts` «wrong options are curated» (read, pick, reply, the reported sentences never offered). **For Sam, judgement
  calls to confirm:** (a) `CAUSE_ALSO`: tidur ← sakit, kenyang; makan ← penat, sejuk; air ← sakit, penat; tidak makan ← sakit, penat; tidak pergi kerja ← penat, sejuk;
  teh ← sakit, penat, dahaga (makan, tidak pergi kerja and tidur have few natural alternatives, so some are weak; no row is added, every reason is a ch 5 row).
  (b) `alsoOk` (a swapped condition that still reads as a sentence): jarak, sesak and harga both ways, cuaca only «Kalau panas, saya minum teh panas»; lapar and
  masa have none (their reverse is nonsense), so their wrong options are the other rules' sentences. «Berapa lama ke pejabat?» and «Saya naik teksi atau jalan
  kaki?» still offer the two swapped answers, because no other curated answer fits those questions. Build decoy tiles are unchanged (a tile is a word, not an option).
  Lebih & Paling and Sudah & Selalu: every wrong option already was a comparison of the pictured items on the scene's adjectives, or a listed sentence of the same
  subject and activity; one fix, the «akan» reply no longer offers the past word «Semalam.» (now «Hari ini.»); tests `tests/unit/banding.test.ts` and `kala.test.ts`
  «wrong options are plausible».
  **Level 2 (11 Dec 2026, chapter 14, A2).** All five parts gain a Level 2 at `#/sambung/ms/<part>/2` (`src/core/sambung2.ts`, `SambungLevel2 = 14`),
  the linkers of Guru c14 g02 to g08: «sambil» (sebelum part; ⏱️ two things at once against a strip of two in order), «jadi» / «Oleh itu» and «supaya»
  (sebab part; a 🎯 goal picture against the 💡 reason, «Saya bangun awal supaya saya tidak lambat» against «… sebab saya lambat»), «walaupun» / «namun»
  (tetapi part; the standard «tetapi» stays as a decoy, never the spoken «tapi»), «Mula-mula … kemudian / seterusnya … akhirnya» (kemudian part, three
  steps), «jika» beside «kalau» (kalau part; two new forks, penat and sakit). New words from the ledger only (kita, sambil, jadi, oleh itu, supaya, walaupun,
  namun, mula-mula, seterusnya, akhirnya, jika, membaca, surat khabar, buku, teh, memasak, mendengar muzik, berjalan, bercakap, berehat, sihat); none added.
  Replies: «Apa awak buat sambil …?», «Kenapa awak …?» (answers «Sebab …» or «Supaya …»), «Kalau …, awak buat apa?». Level 1 output unchanged (review rows
  identical). Level selector on each part, a Level 2 block on the hub from chapter 14 (or on a teacher's device), «Bab N» on each line, a Level 2 section in
  both charts. Records `state.sambung2` (migrate, savefile merge, report line with both levels), mistakes `sambung:ms2:…`. Teacher mode: a level choice on
  the 🔗 tab (shared with ⏳ and 🎨); nothing written. Guru c14 g02 to g08 drill links; Sedia Kelas «Drill: Sebab & Kalau Level 2» at chapter 14 (opens
  the sebab part). Hanashishou: the Level 1 episodes (already chapter 14 to 16), linked back to the Level 2 screen. Guard `tests/unit/sambung2.test.ts`:
  every Level 2 string at chapter 14 (and each order or «kerana» line at its own earlier chapter), malaysian-form, the Indonesian list, core rows only;
  rounds, build acceptance, reply options, explorer. Review file: 586 Level 2 rows marked `<part> L2 (chN)`. Japanese drafts, `ja_review` pending.
  `pointers.mjs`, `concepts-check` and `guru-check` accept `#/sambung/ms/<part>/2`. No change to `content/rules/`, `content/concepts/` or the ledger
  (proposed pointers and wanted words in Backlog).
- **Warna & Saiz** (形容詞, Japanese draft; 8 Dec 2026, the describing ladder; 🎨 on Home after 🔗, route `#/sifat/ms[/<part>]`, Malay only, Level 1 at
  chapter 5; open from day one, practice only. Name and route are working choices for Sam, see Backlog): generators in `src/core/sifat.ts` (closed lists,
  every word a Kelas row at chapter 5 or earlier). Seven parts (Sam's decisions of 8 Dec: one drill, «rasa» split, «Yang mana?» added, pictures polished): warna (Warna, `ms-c05-g03`, f01: «Rumah ini merah.», eleven colours, «jingga» standard with
  «oren» as a labelled everyday form, card ms-c05-020), saiz (Besar / Kecil, `ms-c05-g02`, `ms-c03-g07`, `ms-c02-g06`: nine opposite pairs besar/kecil,
  panjang/pendek, tinggi/pendek for people, tinggi/rendah for things, berat/ringan, tebal/nipis, lebar/sempit, banyak/sedikit as «Ais sedikit.» (g06),
  mahal/murah, plus the chapter 3 «Berapa panjang …?» reply), susunan (Rumah merah: noun before adjective, «Ini rumah merah.», build-heavy), tidak (Tidak /
  Bukan: «tidak» with adjectives, «bukan» with nouns, «Ini bukan epal. Ini mangga.»), yang (Yang / Atau, `ms-c05-g04`, f03: «Saya mahu epal yang merah.»)
  rasa (Rasa, `ms-c05-g03`: «Bagaimana rasa …?» → «Manis.», «Kopi ini pahit.», and panas / sejuk on drinks, «Teh ini panas.») and perasaan (Saya rasa,
  `ms-c05-g05`, f04: «Saya rasa penat.», «Dia rasa gembira.», the 11 faces with an arrow on the face for «Dia», and «Hari ini panas.»; «Hari ini sejuk.» is
  not generated, see Backlog). Each has its own Read-first card and both cards end with one row that sets the two uses of «rasa» side by side (`rasaContrast`:
  rasa + a food = its taste, saya rasa + an adjective = how you feel); `FEEL_CONFUSABLE` and `FOOD_TASTES` are as they were.
  **Levels and chapters (F8c).** Every part opens at chapter 5 and is guarded at chapter 5. The «yang» part also has a chapter 6 extension, «Yang mana?»
  (ledger L-0279 «yang mana», placed at Ch6; Guru `ms-c06-g06`), the way Sebab & Kalau opens each part at its own chapter: `SifatLevel` 5 | 6, `sifatLevel(chapter)`,
  `PART_CHAPTER` (all 5) and `PART_EXT` (`{yang: 6}`); the generators take a `level` (5 default) and level 5 output is byte-identical to the merged drill (a test pins a
  fingerprint per unchanged part). The screens use `drillLevel()` in `src/views/sifat.ts`: `isTeacherMode() ? 6 : sifatLevel(currentChapter())`, so a learner whose
  current chapter is 6 or later (and any teacher device and every class run) sees the extension, and a chapter 5 learner never does (no row, mode, chip or question,
  checked in the e2e). The extension: `{rel:'which'}` claims over `{kind:'which'}` pictures (two or three of a thing in a row, one ticked: colours of the thing, besar / kecil,
  panas / sejuk on drinks; every display order, `MANA_SETS`): «Yang mana merah?» → «Yang merah.», «Yang mana besar?» → «Yang besar.», and the reply «Awak mahu yang mana?»
  → «Yang kecil.» (wrong options: another kind of the row, «Saya tidak mahu.»). At level 6 slots 4, 5 and 6 of the «yang» round are these (read, reply, pick); the other
  five questions are the chapter 5 ones. Learner screens mark them with data only; in teacher mode and on the Read-first rows they carry a «Bab 6» label (`ch: 6`,
  `sifat.bab6`). A two-kind set has one wrong kind, so it is explored, built and answered but not read or picked (as the day). Guard: the strings of a part at
  level 5 are checked at chapter 5, the extension strings at chapter 6, and the extension fails at chapter 5 (negative control); the extension has 17 distinct strings.
  **Pictures (F8c).** The colour-name label under a swatch (and the «Show names» text) uses the interface language: Japanese for ja (赤, 青, 黄色 …, drafts), English
  for en, none for ms. tebal / nipis draws two slices of bread side on with a crust. penat is a tired face (half-closed eyes with bags, a yawn, «zzz», slumped
  shoulders), no sweat drops, distinct from bosan and sakit. The curated noun-colour table `NOUN_COLOURS` (no blue tea, no purple banana), the
  food-taste table `FOOD_TASTES` (drawn tastes and plausible others), confusable faces `FEEL_CONFUSABLE` (never each other's wrong option) and `YANG_SETS`
  are the only source of pictures and wrong options. Claims and `holds()` as Sebab & Kalau: «Rumah ini besar» and «Rumah itu kecil» are both true of one
  picture; a build accepts every true wording (`trueForms`) including silent ones («Warna rumah ini merah.», «Saya mahu yang merah.», «Saya penat.»).
  Spoken «tak», «nak», «sikit» only as labelled variants. Claims about the day («Hari ini panas.») are built and explored only: a drink is never the day's
  wrong option, so they have one fair wrong picture (`claimsFor`). Pictures: inline SVG in `src/views/sifat-pictures.ts`, no emoji in questions; a pair is
  always drawn side by side on one baseline and one scale, the hand on «ini»; feedback redraws the picture with the Malay words on it, both words for a
  pair. Colour-blind labels: the explorer and the Read-first card name each colour in the interface language; questions have a «Show names» toggle, off by
  default. **Read-first card** `src/views/readfirst.ts` (`readFirstCard({items, note, jaPending, open, slot})`, generic): a `<details>` with pattern,
  use, picture, example, 🔊 and meaning per row, slots like [thing] shown as chips in the interface language, crossed-out wrong orders; the rows come from
  `readFirstRows(part)` in the core, so the card draws its examples with the same `claimReading`, `claimMeaning` and `sifatPicture` the items use. It sits
  before Play on each part and opens again from the feedback («📖 Read first» sheet). Screens `src/views/sifat.ts` (hub, part, explorer, round).
  Record `state.sifat.ms[part]` (`migrate()`, savefile merge, a «Warna & Saiz» line in the progress report); mistakes with game `sifat`. Sedia Kelas
  chapter 5 has a «Drill: Warna & Saiz» button. Hanashishou: `hsPlayUrl` links (target=ms, from=katakata, concept=describing, back=#/sifat/ms/<part>) to
  seven Malay episodes at chapter 16 or 17 whose band 1–2 lines use the part's words (`HS_EPISODES`). Guard: `tests/unit/sifat.test.ts` runs the stage
  checker at chapter 5 (malaysian-form included), the Indonesian list and the core-rows-only rule over every string the generators, exchanges, explorer,
  decoys, chips and Read-first cards can produce (at chapter 5: warna 222, saiz 161, susunan 211, tidak 461, yang 185, rasa 109, perasaan 119 distinct; 900 across the parts; chapter 6: the «yang» extension adds 17, 917
  in all), and checks 150 seeded rounds per part and level against that set. Review file `docs/review/sifat-ms-lines.csv` (854 rows, each marked `<part> (ch5)` or `yang (ch6)`; Japanese drafts, `ja_review` pending), remade by
  `npm run sifat:review`. Teacher mode: `ClassSource {kind:'sifat'}`, activities `explore` (`fexplore`) and `sifat` (8 `fq` slides), launcher tab 🎨
  after 🔗; nothing written. Guru `drills` on c05: g02 → susunan, saiz, tidak; g03 → tetapi, warna, rasa; g04 → yang; g05 → sebab, perasaan; g06 → saiz.
  «Warna & Saiz» is a product name in `guru-check`. `tools/concepts-check.mjs` accepts `#/sifat/ms[/<part>]`; `HUB_FALLBACK` gives `describing`;
  `content/concepts/`, `content/rules/` and the ledger unchanged. e2e `tests/e2e/sifat.cjs`, screenshots `docs/sifat/` (phone flow per part, every
  picture type light and dark as `pic-*.png`, teacher 1280×720 kancil-light and rebel-dark).
  **Level 2 (9 Dec 2026; Sam's decisions of 8 Dec, Journal 313 to 320): chapters 8 and 15.** Four parts have a Level 2 at
  `#/sifat/ms/<part>/2`: warna, saiz and susunan open at chapter 8, yang at chapter 15 (`L2_PART_CHAPTER`, `l2Open`). Core: `SifatLevel2`
  8 | 15, `sifatLevel2(chapter)` (null before 8, then 8, then 15), `NOUNS2`, `NOUN_COLOURS2`, `PAIRS2`, `COMBO_SETS`, `SHADE_BASES`,
  `LOST`, `YANG2_SETS`; level 8 is the chapter 8 drill, level 15 adds the chapter 15 items. Level 1 output is byte-identical (the
  fingerprint tests pass; the L1 rows of the review CSV are unchanged). Content, per Guru: **chapter 8** (c08 g02 counters and colour,
  g05 prices; examples «Baju biru ini murah.», «Payung hitam itu besar.», «Pen merah ini dua ringgit.»): baju, kasut, buku, payung, pen in
  the colours each really comes in («Kasut ini hitam.», «Ini baju merah.», «Apa ini?» → «Ini kasut hitam.»), besar / kecil, tebal / nipis
  on two books side on, a pen on a ruler («Berapa panjang pen ini?»), mahal / murah on price tags («Berapa harga kasut ini?» → «Dua ratus
  ringgit.»), and colour + size on one thing, noun first («Payung hitam ini besar.»: two of a thing in two colours, one big, the hand on one).
  **Chapter 15** (c15 g02 to g08, frames f01 to f05): people (lelaki, perempuan): tinggi / pendek, tua / muda (L-2035, L-2036), gemuk /
  kurus (L-2037, L-2038; gemuk only about a picture: never in an «awak …» sentence, never asked, never a «yang» choice, `sifat.note.gemuk`);
  what they wear with «memakai» (L-1271; «pakai» is its everyday variant since 9 Dec, below): «Dia memakai baju biru.», «Dia memakai kasut putih.», «Dia (tidak) memakai
  cermin mata.», «Dia memakai baju berjalur.»; lost things by colour and feature (beg, dompet; tali panjang, zip, poket): «Beg saya
  berwarna hitam dan ada tali panjang.»; shades (L-2039 gelap, L-2036 muda) on baju and beg: «Baju ini biru gelap.»; «berwarna» («Beg ini
  berwarna hitam.»); beg and meja besar / kecil; and «yang» + a clause: «Saya mencari beg yang ada zip.», «Yang mana satu? Yang ada zip
  atau yang tidak ada zip?», «lelaki yang memakai cermin mata». «oren / jingga» are equal forms at Level 2 and always appear together
  (Sam, 8 Dec; a test). Not drilled: counters (sehelai, sepasang), shapes (bulat, segi empat). **Rounds:** `round2(part, rng, 8, level)`; at level 15 slots 1, 3, 4 and 6 are chapter 15 items (all eight
  for yang); mistakes `sifat:ms2:…`. **Screens:** the hub has a Level 2 block (`.sifat-l2`, locked with «Opens at chapter N» before it opens);
  each part screen has a level selector (`.sifat-level-btn`) when its Level 2 is open; `drillLevel2()` is `isTeacherMode() ? 15 :
  sifatLevel2(currentChapter())`, and a learner before chapter 8 never sees Level 2 (`#/…/2` falls back to Level 1). The explorer has
  modes per part (colour, shade, lost; pairs; colour, size, combo, wear; set and pick), every picture with its «Bab 8» / «Bab 15» line;
  Read-first cards (`readFirstRows2`) mark each row with its chapter. **Pictures** (`src/views/sifat-pictures.ts`, same style): colour
  per Level 2 thing, books side on, a pen on a ruler, price tags, people side by side for height, age (hair colour, a walking stick) and build,
  combo (two things in two colours and sizes), shade (dark and light with swatches), a person with shirt (plain or striped), shoes and
  glasses, a lost-property card, and a pair with one ticked for «yang». **Records:** `state.sifat2` (migrate, savefile merge), and the
  progress-report line reads «Level 1: … Level 2: …» once a Level 2 round is played. **Teacher mode:** a Level 1 / Level 2 choice on the
  🎨 tab (`.sifat-launch-level`); `ClassSource {kind:'sifat', level: 2}` runs the explorer at 15 and a round with «Bab 8» / «Bab 15»
  chips; nothing written. **Guru links:** c08 g02 → warna/2, susunan/2; g05 → saiz/2; c15 g03 → yang/2; g04 → warna/2; g06 → yang/2;
  g07 → susunan/2, saiz/2; g08 → susunan/2. `guru-check` refuses a Level 2 drill in a chapter before the part's Level 2 chapter;
  the Guru schema's `drillRoute` allows three segments. **Sedia Kelas:** chapter 8 «Drill: Warna & Saiz · Level 2» → warna/2, chapter 15 →
  yang/2. **Kelas c15** (ledger rows Sam approved): ms-c15-024 tua (L-2035), 025 muda (L-2036), 026 gemuk (L-2037, with a note), 027 kurus
  (L-2038), 028 gelap (L-2039), 029 beg (L-0504), 030 meja (L-0567), Japanese pending, card IDs in the ledger snapshot. **Guard**
  (`tests/unit/sifat2.test.ts`): every Level 2 string at its own chapter with the stage checker (malaysian-form included), the Indonesian
  list and the Kelas-core-only rule; distinct strings: warna 131 at 8 / 305 at 15, saiz 83 / 158, susunan 167 / 282, yang 154 at 15 (9 Dec follow-up: +11, +6, +36, +9 at chapter 15, nothing at chapter 8); the
  chapter 15 strings fail at chapter 8 (negative control). Review file: 489 Level 2 rows added to `docs/review/sifat-ms-lines.csv`
  (1400 rows after the 9 Dec follow-up), marked `<part> L2 (ch8)` or `<part> L2 (ch15)`. e2e: `sifat.cjs` (Level 2 hub, parts and Sedia buttons at 8 and 15,
  `pic2-*.png` light and dark, the teacher level choice), `teacher.cjs` (a Level 2 class round writes nothing), `guru.cjs` (c08 / c15
  links). No change to `content/rules/` or `content/concepts/` (until the follow-up below).
  **Follow-up (9 Dec 2026, Sam's approval of backlog 10 to 13, Journal 325 to 333; no ledger row added):**
  - Kelas c15 cards ms-c15-031 to 036, Japanese drafts pending (`ja_review: "pending"`): pakai (L-0563, «the everyday form of memakai», both correct), seluar (L-0501), topi (L-0503),
    rambut (L-0927), cerah (L-0432, colour sense only: «bright», «biru cerah» is not «muda»; the weather card stays Dunia) and kotak (L-0359, the noun only; the counter card ms-c08-020 stays).
    The new IDs are in the ledger snapshot's «Kata-Kata (card IDs)» column and nothing else there changed (`LEDGER_SIFAT2` in `tools/make_vocab_bank_v6.py` pins e13be87). The tua card ms-c15-024
    note says «biru tua = dark blue, the same as biru gelap» (Japanese 濃い青); the gelap card says «also biru tua».
  - **Shades:** «biru gelap» and «biru tua» (and hijau) are two equal forms. «gelap» is the model line, «tua» is its `also` variant, shown on the same line like «oren / jingga»
    (`TONES.gelap.alt`, in the Read-first row «gelap · tua», the explorer, the answer to the shade exchange, builds via `trueForms`); «tua» is never a wrong option. «biru muda» has no equal:
    «biru cerah» is only an «also said» line (shade note, «muda» Read-first row), because neither Guru c15 nor the card supports equality and the ledger glosses cerah «bright», muda «light».
  - **pakai:** «memakai» stays the model (Guru c15 g07 uses memakai in its pattern and keys; a dialogue may use pakai), «pakai» is a variant labelled «Everyday» (`everyday`) on every wear line, a
    build accepts both, and the Read-first row shows both.
  - **People:** the person picture draws a hat (topi), trousers (seluar) and hair length (rambut panjang / pendek), same SVG style, plain and friendly; with a hat the figure is a little smaller
    and the arrow sits above it. Lines: «Dia memakai topi merah.» / «Dia pakai topi merah.», «Dia memakai seluar hitam.», «Rambut dia panjang.» (panjang is a chapter 5 word; the rows are
    chapter 15). Explorer pickers for trousers, hat and hair. Kotak: «Kotak itu besar.» in the lost-things / «yang» items and a besar / kecil box pair (`TYPICAL2.kotak`).
  - **Guard:** `tests/unit/sifat2.test.ts` has a new describe (cards, ledger IDs, gelap / tua, pakai, hat, trousers, hair, kotak, every new string at chapter 15 and failing at 8).
    New distinct strings at chapter 15: warna +11 (305), saiz +6 (158), susunan +36 (282), yang +9 (154); chapter 8: none. Review file 1400 rows.
  - **Rule 10:** `content/concepts/concepts.json`, describing ms A2 gains `#/sifat/ms/warna/2`, `#/sifat/ms/saiz/2`, `#/sifat/ms/susunan/2`, `#/sifat/ms/yang/2` at the head of the list (Journal 325);
    `docs/concepts.md` remade (`npm run concepts:doc`); `konsep.ts` labels a Level 2 pointer «Level 2»; the konsep tests follow. No rule file changed.
  **A·B·C, the comparison drill pack (12 Dec 2026, Sam: «add that to the trainer like an ABC and also teach comparators … like a drill pack focus thing in Hanashishou»):**
  a screen inside Warna & Saiz at `#/sifat/ms/abc[/<step>]` (hub section «🔤 A·B·C» before Level 2; not a new part, so no record, no mistake log, no teacher tab).
  Five steps, each a Focus-style card (pattern, picture with its words, model line and meaning, two notes, two slips with why) and «Play 5 questions»
  (read, pick the picture, build from tiles with one decoy, read, fix the slip): **A** plain «Epal merah besar.» (ch5) → **B** «lebih … daripada» → **C** «sama … dengan» and
  se- («setinggi», «semahal») → **D** «paling» → **E** ter- («terbesar», «termurah») (all ch6, by learner chapter; teacher mode sees all). Items are Warna & Saiz things told apart by
  colour (epal by size, rumah by height in m, jam by price in RM), so Lebih & Paling's scenes are not repeated; each step links to its Lebih & Paling part (A to `#/sifat/ms/saiz`).
  terbaik / tercantik have no picture and stay in Lebih & Paling; «tertinggi» is not core (L-1780 is extension) so tall is «paling tinggi». From chapter 16 step E's card lists
  terdekat, terjauh, tertua, termuda (L-2042 to L-2045) and links to `#/banding/ms/ter/2`. Logic `src/core/sifat-abc.ts` (true-of-picture marking; read and pick
  wrong options are false of the picture; a build accepts every true wording with the same words), view `src/views/sifat-abc.ts`, pictures `abcPicture` in `sifat-pictures.ts`.
  Strings in English and Japanese (Japanese drafts, `ABC_JA_REVIEW = 'pending'`), Malay interface labels. Guard `tests/unit/sifat-abc.test.ts`: every right string of a step
  clean at its chapter with the stage checker and the Indonesian list, every slip word placed by then, ledger IDs live and core, 600 seeded rounds true-of-picture.
  e2e: `sifat.cjs` A·B·C block (locks at ch5, a 5 / 5 round of each step at ch6 writes nothing, the ch16 words), shots `abc-card-b`, `abc-feedback-c`.
  No change to the ledger or `content/rules/`; the comparison ms A1 pointer followed on Sam's yes (Backlog).
- **First-run deep link (4 Dec 2026):** a new device opening a link (`#/banding/ms/paling`, a Guru drill link) goes through onboarding and then lands on
  that route, not Home (`deepLink()` in `src/core/route.ts`; `#/ulang` still ends on Home). Unit test `tests/unit/route.test.ts`, e2e in `banding.cjs`.
- **Sam's native review of the ⚡ strings** ([FINAL-POLISH-report.md](FINAL-POLISH-report.md)): the sheet "Review" (`13xBQlK39JJZvQTFZqoGIT77aaghaFLL8OoC253_hdck`) has the same rows as `docs/review/stretch-lines.csv` (G = OK tick, H = Fix note). Batch 1 (rows 2 to 89) is applied. For the next batch: export the sheet's Review tab as CSV, `npm run review:fixes -- <csv> [--pending]` lists each Fix note with the source file and key (`content/source/stretch/xNN.json`); edit the source, `python3 -I tools/build_stretch.py N`, `python3 -I tools/export_stretch_review.py` (the CSV keeps its row order, so the sheet still lines up), add a unit test, then the checks below. Teacher mode (4 Dec): the ⏳ Sudah & Selalu tab (see above). Teacher mode (18 Nov): chapter dialogues have reply steps in class (`dialogueSlides` in `src/core/classroom.ts`; wrong replies from `otherLineReplies` in `session.ts`, shared with the app) and `allwords` is a class activity (every word of the chapter's own pack).
- **Guru (30 Nov 2026; Cikgu Sensai frozen the same day, Sam):** each chapter's classroom material lives in `content/guru/ms/cNN.json`
  (format `content/schema/guru.schema.json`, checks `tools/guru-check.mjs` inside `content:check`, ‹mention› sources in
  `content/guru/mentions.json`), shown in teacher mode at `#/guru` (`src/views/guru.ts`, data `src/core/guru.ts`, `virtual:katakata-guru`: an index plus one lazy chunk per chapter or stage file, `loadGuruIndex` / `loadChapter` / `loadStage`; the teacher menu's 📘 button). All 18 chapters and both stages are ported ([c01](guru-c01-port.md), [c02 to c05](guru-c02-c05-port.md), [c06 to c09 and Stage 1](guru-c06-c09-port.md), [c10 to c13](guru-c10-c13-port.md), [c14 to c18 and Stage 2](guru-c14-c18-port.md): unit tags, `W`/`R` blocks, English scene titles where the Malay title fails the ledger).
  A pattern note (and a fast-course pattern) links the Kata-Kata frames whose sentence it drills: `frames: []`, none when no frame has it; check the link against the frame's content, not Cikgu's numbering. The Stage 1 entry,
  `content/guru/ms/stage1.json` (format `katakata.guru.stage/1`, `content/schema/guru-stage.schema.json`; route `#/guru/stage1`, listed after chapter 9): the stage review, the A1 test (versions A and B, four papers each, marks and
  keys), the listening scripts, the administration sheet and the record; the 48/80 pass mark (at least 10/20 per section) is teacher guidance, not a gate (Sam, 30 Nov 2026), and nothing in the app checks it. Stage 2 (`content/guru/ms/stage2.json`, same format, listed after chapter 18): the A2 test (versions A and B, 27 items each, 20 marks per section, pass 48/80 and 10 per section as guidance only, recorded in the charter (section 5, chapter 18 row), two
  compulsory card pairs: request ch 12, mishap ch 16), the administration sheet and the record (67 blocks = 50.25 hours; chapters 16 and 17 carry forward). Chapter 18 is a review chapter (`kind: "review"`, `review_pack`
  equal to Kata-Kata's c18 pack, review sheets 18A/18B/18E) linked both ways with Stage 2 (`review_chapter`). The migration from Cikgu Sensai is complete; what remains is review (Claude on the culture notes and frame links in the port notes, Sam on Japanese, `ja_review: "pending"`). **Print export (11 Dec 2026, Sam):** a 🖨 button on every chapter and stage screen opens `#/guru/N/print/<kind>` (`plan`, `handout`, `test`, `key`, `all`) or `#/guru/stageN/print/<kind>[-a|-b]` (`review`, `test`, `scripts`, `key`, `all`; one version or both), a white paper preview with a Print button that opens the browser's own print sheet (A4 portrait from `@page`; on a phone the same sheet saves a PDF). What each printout holds is `chapterPrintSpec` / `stagePrintSpec` in `src/core/guru.ts`; the printout is the screen's own renderers with the answers set for the kind, then `tidyForPaper` in `src/views/guru.ts`: learner copies (class handout, test paper, stage review and test papers) lose every answer, key, script, teacher meta, drill link and button and get name, class and date lines and blank writing lines; teacher copies print the answers and the scripts open. Each stage test paper starts a new page. Review chapter 18 has no class handout. Nothing is saved; the screen reads no learner data. e2e `tests/e2e/guru-print.cjs` (A4 PDFs, every chapter and stage printout). Keep the Guru data plain and ordered. The shared stage rules
  in `content/rules/` are now Kata-Kata's (AGENTS.md rule 5); Cikgu Sensai's `curriculum/reference/katakata/` is not refreshed any more. Chunks (teacher mode only, one per file): 57 to 154 kB each, 1.3 kB index; before the split it was one 872 kB chunk (236 kB gzip) for chapters 1 to 9 and Stage 1.
  English words spelt like ledger entries that appear in Guru English text go on the homograph list in `tools/guru-check.mjs`, not in `content/rules/`.
- Checks: `npm run check && node tests/e2e/half-update.cjs && node tests/e2e/smoke.cjs && node tests/e2e/fun.cjs && node tests/e2e/nombor.cjs && node tests/e2e/kala.cjs && node tests/e2e/kala-en.cjs && node tests/e2e/stretch.cjs && node tests/e2e/teacher.cjs && node tests/e2e/cards.cjs && node tests/e2e/guru.cjs && node tests/e2e/guru-print.cjs && node tests/e2e/banding.cjs && node tests/e2e/sambung.cjs && node tests/e2e/konsep.cjs && node tests/e2e/sifat.cjs && node tests/e2e/bacaan.cjs && node tests/e2e/lanjut.cjs && node tests/e2e/majmuk.cjs && node tests/e2e/silap.cjs && node tests/e2e/lesson.cjs && node tests/e2e/semak.cjs && node tests/e2e/ujian.cjs && node tests/e2e/nudge.cjs && node tests/e2e/english.cjs && node tests/e2e/japanese.cjs && node tests/e2e/flag.cjs` (against `vite preview --port 4173`).
  On GitHub: the `check` workflow runs `npm run check`; the `e2e` workflow (`.github/workflows/e2e.yml`, 11 Dec 2026) runs these scripts against `vite preview --port 4173` with Playwright 1.63.0 and Chromium, on every pull request and push to main, and uploads their screenshots if one fails. It maps the system font to Inter (`.github/fonts/56-prefer-inter.conf`, a stand-in for the phone's SF Pro); with Ubuntu's default DejaVu Sans the 844×390 fit checks fail. A Claude Duet session cannot run them itself (no browser download there), so it reads the `e2e` result on the pull request instead.

## Updates: never half there (24 Dec 2026, a pull request)

Sam (24 Dec 2026): «Add the fix», for the styling lost while an update goes out. `src/page-guard.js` sits in the head of both pages (`<!-- page-guard -->`, filled in by `vite.config.ts`): when a script or style fails, or a style sheet is empty, it fetches the page's files afresh and opens the page again, four tries and then a rest of five minutes, never offline. `src/sw-template.js` takes a new version only when every file is there and both pages name files of that version; it goes to the network for a fetch with `cache: 'reload'` and replaces its copy. Only cached files change, never IndexedDB or localStorage. `tests/e2e/half-update.cjs` serves `dist/` itself (404 for a missing file, as on Cloudflare; `vite preview` answers with the page).

## The English course (`#/en`, 22 and 23 Dec 2026, pull requests)

Sam (22 Dec 2026): «English, chapters 1 to 9», and «Yes, add the words» for about 450 English rows in the shared word sheet. Chapters 1 to 9 are in (chapters 2 to 9 on 23 Dec: «Add chapters 2 to 9»), open to students since 23 Dec («Open it to students»); class lessons, booklets and teacher pages stay in teacher mode; the plan is in the build-plan note.

**Chapters 10 to 18 (24 Dec 2026).** Sam: «Ok how about we work on all» (the elementary gap between chapter 9 and Hanashishou's scenes), «Yes, add both» (the new English words in the shared sheet, and these chapters on the concept ladders), «Go ahead and install» (both repositories' own packages and screen-test tools on Claude's cloud computers, for that day's builds only). 10 my experiences (the present perfect, for / since), 11 at the office (already / just / yet, could you, give it to me, by / until), 12 at home in a condo (the passive, turn it off, someone / anyone), 13 at the clinic (hurts / have, should, must, don't have to), 14 plans and weather (if + when, so that, although / because of, might / won't), 15 lost and found (who / that / where, with / in, whose, look like), 16 what happened? (was …ing when / while, myself, by accident), 17 would you like to join us? (inviting, saying no, -ing after for / in / to, would you mind, polite or casual), 18 tell me your story (used to, said / told, do you know where …, too / enough, keeping a conversation going). 524 words, 62 patterns, nine dialogues, 18 readings, 43 drill steps with 518 sentences, class lessons, booklets and teacher pages. Open to students like the others. The level is what the chapters aim at (A2), not checked against a published list.

- **A course is a line in a list.** `src/core/course.ts`: `COURSES` (`open: false` = teacher mode only), the live `course`, `routeIn` and `readRoute` (`#/en/sedia/1` is the English chapter 1, `#/sedia/1` the Malay one; a Malay trainer opened from the English course borrows the Malay content and does not move the learner), `savedCourse` (`profile.course`; absent = Malay). `content.ts` keeps `content` as the course on screen; `setCourse(c)` swaps it (main.ts does so on every route), `withCourse(c, fn)` looks into another one, `contentFor(c)` builds one once.
- **Content.** `content/en/kelas/cNN.json` (`katakata.pack/2`, `content/schema/course-pack.schema.json`: `text` in the language learnt, `meaning` {en, ja, ms}) and `content/en/bacaan/cNN.json` (`katakata.bacaan/2`). `src/core/packs.ts` and `readPassage` turn them into the shapes the app already had, where the fields called `ms` hold the language being learnt and `gloss_my` / `my` hold Malay support text. The Malay files are untouched. An English `meaning` on a pattern sentence is a cue (the situation), never the sentence. Every reply step has two wrong replies with the reason, shown when chosen. `near` keeps two words with almost the same meaning from being each other's wrong answer.
- **Progress** is apart by ID (`en-c01-001`), dialogue scores are keyed `en:c01`, and a chapter stamp of another course carries `course`. Malay keys, stamps and saves are as they were (`tests/unit/course.test.ts` opens an old save).
- **Checks** (`tools/course-check.mjs`, in `content:check`): the format, the chapter word gate (every word of every sentence, reply and reading is taught by its chapter, or is a form its rules open by then, or a name), the structure rules and the never-right forms in `content/rules/en.json` with a fixture each in `en-fixtures.json`, two wrong replies per step, and every card on a row of the ledger's English tab with that row's meaning. `node tools/course-check.mjs --words` lists each chapter's words. The rules are a draft Claude wrote under Sam's overnight go-ahead (22 Dec 2026): word forms open at chapter 2 (plural, 's), 4 (-s, -ing), 6 (-er, -est) and 9 (the past); patterns at 4 (I'm …ing, does), 5 (I'd like), 6 (comparing), 7 (there is), 9 (past, will, going to), 10 (present perfect; its past participles), 12 (the passive), 15 (the man who …, the place where …), 16 (was …ing), 18 (used to; Do you know where …?). Chapters 10 to 18 brought five never-right forms: «should to», «have went», «since two years», «if it will» (but «Do you know if it will …» is right) and «look forward to see». The chapters 10 to 18 part is Claude's draft of 24 Dec 2026, for Sam to change.
- **Strings** that name the language being learnt have a second version, `key@en`, in all three screen languages (`i18n.ts` picks it in the English course).
- **Ledger.** `tools/ledger/en_batch.py` plans, checks and applies a chapter's rows (English, Senses, Links). English words that only this course teaches are left out of the words on Malay cards (`sharedMeanings`), so those cards look as before.
- **Drills (23 Dec 2026).** `#/en/latihan[/cNN[/<step>]]`: one pack per chapter, `content/en/latihan/cNN.json` (`katakata.latihan/1`, `content/schema/latihan.schema.json`), so a drill is content, not code. `src/core/latihan.ts` turns a pack into the steps of the Jangan Silap! engine (`silap.ts`: `SilapStep.lang`, `Meaning.my` for Malay as a support language, direction `hear` for a sentence that is spoken and not shown), and `src/views/latihan.ts` gives `src/views/silap.ts` a `SilapTrainer` (names, notes, slips, address). An item is `gap` [before, answer, after] with a cue in three languages; the English one is the situation, never the sentence. `alts` are other right word orders the builder accepts. `course-check` runs the words gate on right and wrong sentences, wants a reason for every slip, and refuses two items with one meaning in a step that asks for meanings. `slip_words`: words only a wrong answer may use (-san). No scores are kept; a miss goes to the mistake log and concept review under `latihan:en:c03a:<sentence>` (concept `latihan:en:c03a`), but not while a class lesson is open in the tab (`lessonOpen`).
- **Teacher pages (23 Dec 2026).** `#/en/guru`: content files `content/en/guru/cNN.json` (`katakata.guru-course/1`), one chunk each, drawn by `src/views/course-guru.ts`, apart from the Malay Guru (`guru.schema.json`, ported from Cikgu Sensai). In a note, «…» is English the chapter knows (checked) and ‹…› a slip (not checked); in a conversation, [[…]] is a gap. The facts in the culture notes (rounding to five sen, floor names, Friday lunch, plastic bags) are general knowledge, for Sam to read over.
- **Class lessons and prints (23 Dec 2026).** `#/en/pelajaran`: `courseDrillSteps` (`lesson.ts`) spreads the chapter's drill over the grammar (the teacher page, then its first card), drill and stretch parts; `booklet.ts` prints the card and the rounds.
- **Test practice (23 Dec 2026).** `#/en/ujian`: `courseSources` gives one source per drill step up to the learner's chapter; `drillUjian` makes a gap question or a which-sentence question of an item. «Practise again» shows the ideas of the course on screen (`inCourse`).
- **Concept ladders (Sam, 23 Dec 2026: «Yes, link them»).** Pointers `#/en/sedia/<chapter>` and `#/en/latihan/<cNN>[/<step>]`, English rungs only (`pointers.mjs`). 13 concepts at A1 and A2; chapters 1 to 9 have nothing for passive, register and mishaps-apology. **Chapters 10 to 18 (Sam, 24 Dec 2026: «Yes, add both»):** 42 links at A2 on 12 concepts: tense-aspect 10, 16 and drills 10a 10c 10d 11a 13d 16a 16b 18a; greetings-self 10 and 18; questions 10b 18b 18e; time-dates 11e; requests-politeness 11, 11c 17e; passive 12, 12a 12b; modality 13, 13b 13c 14d; linking 14, 14a 14b 14c 16e; describing 15, 15a 15b 15d 15e; mishaps-apology 16, 16d; invitations 17, 17a 17c; register 17d. No match on a ladder: 10e, 11b, 11d, 12c, 12d, 12e, 13a, 15c, 16c, 17b, 18c, 18d. `openPointers` (`konsep.ts`) leaves these lines out while the English course is closed to the learner (it is open since 23 Dec 2026).
- **Hanashishou (23 Dec 2026).** A chapter page links to the First steps chapter on the same subject (`FIRST_STEPS`, `src/core/bridge.ts`); chapters 10 to 18 link to a scene on the same subject, which Hanashishou plays with replies at its easiest level (`SCENES`, checked against `hanashishou-index.json`): new neighbour, report deadline, ceiling leak, clinic visit, weekend plans, lost wallet, missed bus, wedding invitation, Monday catch-up. Hanashishou's `BACK_PATTERNS` lets `#/en/sedia`, `bacaan` and `latihan` back in. Jambatan carries Malay words only: 24 of the course's 501 words are quizzed in Hanashishou's English deck, so there is little to carry over yet.
- **Not in yet:** katakana hints are off for English on purpose; no ⚡ stage or Jambatan for English; levels are not checked against the English Profile (`level_check: "unverified_egp"`) and nothing on screen names one; Japanese and Malay support text is a draft.
- Tests: `tests/unit/course.test.ts`, `tests/unit/course-check.test.ts`, `tests/unit/latihan.test.ts`, `tests/e2e/english.cjs`.

## The Japanese course (`#/ja`, 23 Dec 2026, pull requests)

Sam (23 Dec 2026): «Proceed to address the gaps» (the parity review: Kata-Kata had no Japanese for beginners). Chapters 1 to 9 on the English course's nine themes, behind teacher mode until he opens it. All nine are in: 460 words, 72 patterns, 27 drill steps. Everything the English course has comes with the course layer: what differs is below. The explanations are in English and Malay (the learners are not Japanese); a sentence may carry a simple Japanese cue. All of it is a draft for a native speaker (`ja_review` and `ms_review: pending`).

- **Marks in the text** (`src/core/ja.ts`). `{漢字|かんじ}` = kanji with their reading, drawn as small kana by `append` in `ui.ts` on every screen and print; `‿` = a cut inside a phrase for the sentence tiles (わたし‿は), never shown; a space = the gap between phrases, shown. `plain()` takes the marks off (labels, search, feedback report, comparing). `node tools/ja-cuts.mjs --write` puts the cuts in; the check fails when one is missing or wrong.
- **Word order.** Phrases before the verb change places in the sentence builder (`jaOrders`): a topic never follows an object, a phrase that describes the next one stays with it.
- **Romaji** under a new word (the «hints» setting), Hepburn with long vowels; the voice reads kana where it may misread the kanji (`SAY_KANA`).
- **Words gate** (`tools/ja-reader.mjs`): reads a sentence phrase by phrase (word, ending, particle, です), checks that a word is written with the same reading everywhere, and reads figures with their counter (`{7時|しちじ}`). `content/rules/ja.json`, a draft for Sam to change, with a fixture each in `ja-fixtures.json`: endings open at chapter 4 (ません), 5 (くない), 7 (ましょう) and 9 (the past, たい); patterns at 6 (comparing), 7 (あります / います, 〜てください) and 9 (the past, 〜たいです).
- **Word sheet.** The Japanese tab has four more columns: Meaning (EN), Meaning (MS), Kata-Kata (card IDs), Kata-Kata place. `tools/ledger/ja_batch.py` plans, checks and applies a batch.
- **Hanashishou.** A chapter page links to the same chapter of Hanashishou's beginner Japanese (`FIRST_STEPS_JA`, `src/core/bridge.ts`).
- **Second readings** (`content/ja/bacaan/cNNb.json`, `"part": 2`), one per chapter, as in the English course. A short phrase with small kana stays on one line (`marked` in `ui.ts`, class `ja-phrase`).
- **Concept ladders (Sam, 24 Dec 2026: «Link them»).** Pointers `#/ja/sedia/<chapter>` and `#/ja/latihan/<cNN>[/<step>]`, Japanese rungs only: 13 concepts, 41 links, A1 and A2; every chapter and drill step is on one. Three later steps (c05/d, c07/d, c08/d, 24 Dec) and five English ones (c02/d, c04/d, c04/e, c05/d, c08/e) are not linked yet: that needs Sam's yes. `openLangs` (`konsep.ts`) hides the whole Japanese block while the course is closed to the learner. Levels are `unverified_jfs`. Hanashishou's Japanese scenes and lessons are not on the ladders.
- **Not in yet:** opening the course to students (`COURSES`, `open: false`); reading practice for kana itself (Hanashishou teaches kana and the first kanji).
- Tests: `tests/unit/ja.test.ts`, `tests/unit/course-check.test.ts`, `tests/e2e/japanese.cjs`.

## Pelajaran: class lessons (`#/pelajaran`, 22 Dec 2026, a pull request)

Sam (22 Dec 2026, a voice call): «flesh this out to be like a compendium of sorts … so that I can run a full class just using the content built into this system». Teacher mode only (the screen offers to turn it on). `src/core/lesson.ts` (pure) plans each chapter's lesson: nine stages, 120 minutes (`STAGE_MINUTES`): warmup 10, bacaan 15, words 15, grammar 10, frames 15, drill 20, dialogue 15, stretch 10, check 10. A stage's steps are class runs (`{ kind: 'class', src, activity, limit? }`, played by `runClass` with `{ limit, lesson: true }`, which returns to `#/pelajaran/N`) or practice-only screens (`{ kind: 'route' }`: `bacaan/N`, `guru/N/grammar` (`guru/18` for the review chapter), `silap/ms/<pack>/<step>`, `lanjut/imbuhan/<part>`), which write nothing. `DRILLS` follows the Guru drill links per chapter plus the Jangan Silap steps that open there; chapters 9 to 12 and 16 add their Imbuhan part; chapters 1, 13 and 17 drill the Jangan Silap packs made for them (Salam & Sapaan, Boleh Perlu Patut, Cakap & Tulis); a chapter with no drill falls back to its ⚡ frames and Laju!; chapter 18 takes three Level 2 rounds. A step with no slides is dropped and its stage falls back (warm-up: chapter words; stretch: ⚡ dialogue). The new class activity `check` (exit check, `CHECK_WORDS` 4 Laju! questions from the Sedia Kelas words first, `CHECK_FRAMES` 2, `CHECK_REPLIES` 2 dialogue reply steps) is on the launcher too. `src/views/lesson.ts`: the list, the lesson (timeline, stage clock, tip, steps as `.opt` so 1 to 4 start them, Next part as `.btn-next` so → and a clicker move on through `ordinaryKeys`), the chip on practice screens (`lessonChip`, called after every route render in `main.ts`, hidden during class runs), and `#/pelajaran/N/print` (Guru print styles). The place in the lesson is `sessionStorage['katakata.lesson']` (`parsePlace` ignores anything malformed). Teacher tips are `lesson.tip.<stage>` (en, ja draft). Tests: `tests/unit/lesson.test.ts` (every chapter, every step resolves and has slides, routes exist and open by the chapter, drills match the Guru links, exit check order, place handling, no learner-data writes), `tests/e2e/lesson.cjs` (screenshots `docs/lesson/`). Chapters 1, 13 and 17 now have their own Jangan Silap packs (22 Dec 2026, see Jangan Silap! below); spaced review is under Concept review.

## Lesson booklets (`#/pelajaran/N/print/<kind>`, 22 Dec 2026, a pull request)

Sam (22 Dec 2026): «create a way to print out the lesson ala Cikgu Sensai so the digital class can also be made into printed materials». The 🖨 of a class lesson now offers three printouts: the lesson plan (as before, `#/pelajaran/N/print`), the student booklet (`print/student`) and the teacher booklet (`print/teacher`), each in versions A, B and C (`-b`, `-c`). `src/core/booklet.ts` (pure) turns each lesson part into paper blocks: a class run's slides (`buildSlides`, explorers left off, Cari Benda capped at 6 pictures), the Bacaan passage, the Guru grammar notes (loaded by the screen), a Jangan Silap step's round or an Imbuhan part's round. A version is drawn from a seed (`bookletSeed`, `withSeed` swaps `Math.random` for the synchronous build), so a student copy and the teacher key of the same version match. `src/views/booklet.ts` draws it in the Guru print look, Cikgu Sensai style: numbered items, lettered options (the right one ringed on the teacher copy), Susun Ayat tiles with a writing line, the dialogue as a script with each reply step a numbered choice, Cari Benda pictures to label, word tables, Malay in blue; learner copies have name, class and date lines and no answers; the teacher copy starts with the plan and ends with the key on its own page. The trainer pictures are the trainers' own SVG renderers; `grammarForPaper` and `blankLines` (guru.ts) and `imbPrompt` / `imbOptionText` (lanjut-imbuhan.ts) are exported for it. i18n `booklet.*` (en, ja draft). Tests: `tests/unit/booklet.test.ts` (every chapter, same paper per version, versions differ, no explorers, `Math.random` restored, routes), `tests/e2e/lesson.cjs` (student copy has no answers or key, teacher copy asks the same questions with answers and key, version B differs; screenshots `docs/lesson/lesson-c04-booklet-*.png`).

## Reading pictures (22 Dec 2026, a pull request)

Slot for a text-free Canva picture under each Bacaan reading's setting line: `content/visuals/bacaan.json`,
`src/core/visuals.ts`, `tools/visuals-check.mjs` (in `content:check`), `docs/visuals.md`. Six chapters listed (1, 3, 5, 7, 12,
13), none ready: the files wait on the work environment being allowed to download from Canva. To add one: put
`<file>-640.webp` and `<file>-1280.webp` in `public/visuals/bacaan/`, set `ready` to true, run `npm run check`.

## Action line and nudge (22 Dec 2026, a pull request)

Sam: «From the drills to have clearer notation that they are to pick», and «a way to blink or highlight the next step or surface a tooltip if the student is taking too long once in a while».

- **Action line** (`src/views/action.ts`): `actionLine(kind, question?, { button?, text? })` goes at the top of every drill screen: one bold line that says what to do («Tap the right picture.», «Tap the words in order, then tap "Check".»), the question under it in `.instruction`. Kinds: learn, pick, pic, sentence, gap, fix, reply, build, listen, say, rate, read, explore, quick; `actionFor(dir, pics)` picks the kind for a trainer question. Strings `action.*` in en, ja (draft) and ms. **A new drill needs this line and nothing else** to get the nudge too. Gadgets show their own hint as the line (`text`). Class runs put a class version in front of the question (`classAction`: «Say the number.», «Say the words in order.»).
- **Nudge** (`src/core/nudge.ts`, no framework; Hanashishou has the same file, change both together): 20 seconds with no tap, key or scroll, plus 0.1 s per character of text past 120, at most 60 s; then the next step gets an outline (three slow pulses, none with reduced motion) and a short tip. `nextStep()` finds the step from the screen: the whole set of options (never the right one), the word bank, Check once the words are in, the next question of a reading, or Next after an answer. Any tap takes it away; then none for 2 minutes, or 10 after ✕ or Escape. The tip is read out once by a `role=status` region and never takes the focus. The clock restarts while the device speaks, a dialog is open or the page is hidden.
- **None** in timed tests (anything with `role="timer"`, and Laju!), in teacher mode and class runs (the teacher sets the pace), or with Settings › «Show a tip when I pause for a long time» off (`settings.nudge`, on by default).
- Guard `tests/unit/nudge.test.ts`; screens `tests/e2e/nudge.cjs` (Playwright's clock, no real waiting).
## Pelangi: the rainbow colour slider (`#/sifat/ms/pelangi`, 22 Dec 2026, a pull request)

- Sam: «a rainbow and color slider that names each color», «as another option for the color trainer alongside the trainer right now». The Warna part and its rounds are unchanged; a link sits on the Warna & Saiz hub (after the parts) and on the colours part's screens.
- `src/core/pelangi.ts` (pure): `sayColour(pos, shade, tones)` turns two slider positions into the live colour, its name, meanings and «Kad ini …». `HUES` is the order along the bar (merah … merah jambu, then grey), one colour every `BAND` units, hues as in the trainer. White and black are the ends of light to dark; light red is «merah jambu», dark orange «coklat». `tones` (chapter 15 or a teacher's device) adds «muda» and «gelap / tua». «firus» and «indigo» are `extra`: rows L-2453 and L-2454, unplaced, labelled «extra word», never in a round. L-2452 is the title word «pelangi». All three are Draft and wait for the KD4 and native checks.
- `src/views/pelangi.ts`: native range inputs (`aria-valuetext` is the Malay name), a button per colour, Listen, and «Say each name as I move» (off by default, session only). Nothing is saved, no concept pointer (rule 10).
- Tests: `tests/unit/pelangi.test.ts` (words, guard at 5 and 15, names along both sliders), the Pelangi block of `tests/e2e/sifat.cjs`.

## Ujian: timed test practice (22 Dec 2026, a pull request)

- Sam: the apps as pre-test drill and revision for proficiency tests (SKBMW for Malay). Home tile «⏱️ Test practice» after 🛟; routes `#/ujian` (choose 20 questions / 12 min or 40 / 25 min), `#/ujian/20`, `#/ujian/40`.
- `src/core/ujian.ts` (pure): `ujianSources(levels)` is one source per concept (trainer part at a level: Sudah & Selalu, Lebih & Paling, Sebab & Kalau, Warna & Saiz Levels 1 and 2 as the learner's chapter opens them; Nombor & Masa parts at the `n999` number level); `toUjian` keeps only questions that work as text (read questions prompted by their meaning, or by `shownLabel` figures for Nombor & Masa; reply questions with their Malay question; every option Malay text), options reshuffled; `buildUjian(sources, size, rng, {due, missed, recent})` takes concepts in turns (due first), no item twice, missed and recent items last; `byConcept`, `ujianScore`.
- `src/views/ujian.ts`: levels from the trainer views' `drillLevel`/`drillLevel2` (so teacher mode gets everything); no feedback during the test; countdown (stops when the screen is left); «Skip»; time up or the back arrow ends the test; results: score, time used, «By idea» (`conceptLabel` from semak.ts), misses with the right answer. Every answer goes through `recordAnswer` (mistake log and concept review); the last test's items are kept in fresh-rounds memory (`ujian`), memory only. No new `AppState` field. Tests `tests/unit/ujian.test.ts` (every concept gives 6+ test-form questions at Level 1 and at the top levels, balance, due first, recent avoided, scoring).
- Fixed on the way: Nombor & Masa decimal «pick» could throw «not enough distractors» (whole part equal to the digits after the point, e.g. 14.14, at the n19 to n999 levels: about 1 round in 300 of Pecahan); a fallback option (whole part + 2) now ends the list.

## Japanese support text (22 Dec 2026, a pull request)

- Dialogue lines (`ja`), their wrong replies (`choices_ja`) and card notes (`note_ja`) have a Japanese draft, shown when the interface is Japanese (`lineMeaning` in `src/core/content.ts`; English where there is none).
- The source is `content/source/ja-support.json`: each entry holds the Malay line or English note it was written for. `npm run ja:support` puts it into the packs. Run it after `tools/import_vocab_bank.py` or `tools/build_stretch.py`, which rewrite them, and after editing a line or note (update its entry first).
- `content:check` fails when a pack and the source disagree, and only counts lines and notes that have no Japanese yet.
- Older notes keep their own Japanese (`kelas_note_ja` in `tools/import-overrides.json`, a ⚡ source note).
- Jambatan notes are built, so their Japanese is too: `tools/bridge_note_ja.py` (the importer calls it; run it alone with a Hanashishou checkout to refresh `note_ja` only).

## Concept review (22 Dec 2026, a pull request)

- Sam (voice, 22 Dec): a mistake should not be fixed by memorising the question; the review should test the same concept with a different question. The concept is in every trainer item ID: the first three parts («kala:ms2:sudah», «banding:ms:lebih», «kala:en:past»), the first two for Nombor & Masa («nombor:masa»). Cards, frames and lines are their own concept: cards come back through the spaced review with new distractors and directions, frames through their Susun Ayat alternatives (a retry in a session picks another sentence of the frame through `freshPick`).
- `src/core/review.ts`: `conceptOf`, `recordAnswer(ok, entry)` (logs the mistake as before, and notes the concept in `state.review`; a right answer on a question that is not one of the missed ones counts, `REVIEW_NEEDED` 2 clear it), `reviewRound` (freshRound with the missed item IDs weighted above a repeat, `MISSED_WEIGHT`), `followUp(qs, i, make, {idOf, kindOf, key, runIdOf})` (after a miss, a different question of the same part, same kind where it can, not in the round or the drill's last runs, takes the place of a later question of that kind about `FOLLOW_UP_GAP` 3 on; a round keeps its length and its mix of kinds; none after the last question, none for a follow-up, at most `FOLLOW_UP_MAX` 4; the fresh-rounds memory is updated with `replaceLatestRun`).
- Wired into the play screens of `kala.ts`, `kala-en.ts`, `banding.ts`, `sambung.ts`, `sifat.ts`, `nombor.ts` (recordAnswer, reviewRound, followUp) and of `silap.ts`, `lanjut.ts`, `lanjut-imbuhan.ts`, `sifat-abc.ts` (followUp only: practice only, nothing saved). Bacaan and the card games are unchanged.
- `state.review` (`ConceptReview` in `types.ts`) is optional: absent until the first miss and deleted when the last concept clears, so old saves and the e2e seeds are unchanged; `migrate()` keeps it by spreading, `mergeStates` keeps the later note per concept (`mergeReview`) and adds no key when neither side has one. Class runs play on a copy (rule 9).
- `#/semak` (`src/views/semak.ts`): «🔁 Practise again», the concepts waiting, newest miss first, each with its trainer part's route (`conceptRoute`) and name (`conceptLabel`). A button on Home and a section on Records show only when a concept waits. i18n `semak.*`, `home.semak`, `rekod.semak`.
- Variety check `tests/unit/variety.test.ts`: distinct questions per concept in `VARIETY_SAMPLES` (160) seeded rounds; floors `VARIETY_MIN` 6 (trainer parts at each level, Jangan Silap! steps, Lanjutan parts and sets, A·B·C steps), `SUSUN_MIN` 3 (Kelas frames), `BACAAN_MIN` 6 (passage banks). `THIN` lists the concepts allowed below with a reason (now the Simpulan Bahasa sets kaki 5, mata 4, mulut 5, kepala 4: more idioms need new ledger rows). `npm run variety:doc` rewrites `docs/variety.md`; the test fails when it is stale. Tests `tests/unit/review.test.ts`.
- Variety pass, first batch (22 Dec 2026, a pull request): 220 Susun Ayat sentences (two per Kelas frame, so every frame has five or more; `SUSUN_MIN` 5; the susun test's own count for ms-c06-f01 is now 5); Tahap 3 word and register rounds use `followUp` (a register round asks every pair, so it has no follow-up to give) and are in the variety check; Tahap 3 unit 5 has six register pairs. Words the stage checker counted as gaps although the ledger places them early (seen while writing): ayah, sate, pekat, lemon, durian, pasukan, «raya» in pasar raya, kilang, invois, jadual, staf, hadiah, pakar, kena, denda, futsal, jaket, susu, dapat, tepi; worth a look at their rows.

- **Spaced review (22 Dec 2026, a pull request; Sam: «what students missed comes back days later»):** a concept fixed by `REVIEW_NEEDED` right answers no longer leaves `state.review`: `noteRight(s, id, now)` schedules spaced checks `SPACING_DAYS` [2, 6, 14] days apart (`step` 1 to 3, `due`, `need` 1, `at` for merges); a right answer on a fresh question once a check is due moves it on, the last one removes it; right answers before `due` do not count; a miss starts it over (`noteMiss` drops `step` and `due`). `dueConcepts(s, now)` lists only what is due (Home's button counts those), `upcomingConcepts` the rest; `#/semak` shows «Coming back later» with the days to each check (`daysUntil`), and Records shows its section while anything waits or is scheduled. `mergeReview` takes the later of `last` and `at`. Tests: `tests/unit/review.test.ts` (schedule, early answers, reset, merge), `tests/e2e/semak.cjs` (screenshots `docs/semak/`).

## Bigger pools (12 Dec 2026, a pull request)

- Measured after fresh rounds (400 seeded runs, back-to-back repeat share): the parts still above 10 % had small pools. Each grew from words placed by its chapter, no ledger rows added.
- A·B·C (`src/core/sifat-abc.ts`): colours ungu L-0231, coklat L-0233, kelabu L-0236; sets pisang, mangga (RM), kad (RM). Step E 6 → 15 sentences (80 % → 6 %); A 18 → 36, B to 72, C to 60, D to 36.
- Sebab & Kalau (`src/core/sambung.ts`, `sambung2.ts`): kalau rules sedap, bising, pahit (24 → 36 sentences, 12 % → 7 %); decoy swaps masin/sedap, bising/sunyi, pahit/manis at both levels so a «tidak» line still gets two decoys. Level 2 kemudian: seven more days in `TRIPLES2` (18 → 32, 13 % → 2 %); a day with «jalan kaki» before «turun di stesen» is refused by `tripleOk`, so none was added.
- Sudah & Selalu (`src/core/kala.ts`): «masak» takes the sudah slot and the «Sudah masak?» reply (38 → 46 sentences); Level 2 chapter 9 gains kek/nasi dimakan, kek dibuat, surat/emel dibaca and ditulis (30 → 44). Still 13 to 14 %: the reply step's three fixed options count as repeats. Bila at chapter 9 (27 %) and Lebih & Paling L2 «mana» (14 %) unchanged: their chapter has few more words to draw on.
- Review files remade: `docs/review/kala-ms-lines.csv`, `sambung-ms-lines.csv`.

## Susun Ayat alternatives (12 Dec 2026, a pull request)

- Measured: Susun Ayat asked each of the 110 Kelas frames with its one example, so a repeat was the same sentence to memorise.
- `content/susun/alternatives.json` (outside `content/ms/`, so `content:check` and the packs are untouched): frame ID → two more sentences `{ms, en, ja}` on the same pattern, written from the words placed by the frame's chapter. Japanese drafts (`ja_review: pending`).
- `src/core/susun.ts`: `variants(frame)` (own example first; a ⚡ frame with decoys keeps only its example), `pickVariant(frame)` through `freshPick` with key `susun:<frameId>`, memory only. `src/games/susun-ayat/index.ts` uses the chosen sentence for tiles, `isBuilt`, the mistake log's `right`, `speak`, the shown sentence, the footer and the meaning. The classroom view and Guru still show the frame's own example.
- Guard `tests/unit/susun.test.ts`: every Kelas frame has 2+ alternatives, every key is a Kelas frame, each sentence differs from the example, has 3+ tiles and en/ja, no banned word, and passes the stage checker at the frame's chapter with no violations or ledger gaps (a spoken form the frame's own example teaches, «kat» / «ni» in c17-f06, may recur).

## Fresh rounds: repeats avoided (12 Dec 2026, a pull request)

- Sam: «more alternative questions so that the repeat drills don't become predictable». Measured first (400 seeded rounds per part): every concept trainer already draws sentences at random and shuffles its options, but a part played twice in a row repeated 4 to 44 % of its sentences (A·B·C step E 84 %, with 6 sentences).
- `src/core/fresh.ts`: `freshRound(key, make, idOf)` draws up to `FRESH_TRIES` (24) rounds and keeps the one with the fewest sentences from the drill's last `FRESH_KEEP` (2) runs, a repeat of the last run counting double; `freshPick(key, n, count)` picks a subset of a fixed bank, leaving out the last runs' items where it can, in a random order. Keys: `kala:ms:<part>:<level>`, `kala:en:<part>`, `banding:<part>:<1|2>`, `sambung:<part>:<1|2>`, `sifat:<part>:<level>`, `sifat:abc:<step>`, `bacaan:<chapter>`. Used in the play screens of the six trainer views and in Bacaan. Memory only (a reload starts afresh): no saved state, so class runs and Guru stay untouched (rule 9).
- After: 0 to 3 % back-to-back repeats in most parts; still higher where the pool is small (A·B·C e 80 %, Sudah & Selalu sudah 16 % and bila at chapter 9 27 %, Lebih & Paling L2 mana 14 %, Sebab & Kalau kalau 12 % and L2 kemudian 13 %, Warna & Saiz rasa 9 %): those need more sentences, not more drawing.
- Bacaan question banks (later the same day): every passage has 7 to 11 questions (151, was 77) with `ask` 4 (5 in chapters 2, 3, 4, 18), so a visit asks a different set; chapter 1's new statements quote the passage's own lines.
- Bacaan: `build(p, rng, asked?)` asks `askCount(p)` questions (`ask` in the passage file, default all) in a random order, returning `asked`; the screen draws them with `freshPick` per visit.
- Nombor & Masa and the card games (Kad Kata, Cari Benda: spaced review, distractors drawn each time) are unchanged; the chapter dialogues are fixed sentences (Susun Ayat: see Susun Ayat alternatives).

## Jangan Silap!: Malay trouble-spot trainers (12 Dec 2026, a pull request)

- Sam picked these from a list of trouble spots for Japanese speakers («Ok on all, and tidak Bukan ialah adalah»). Route `#/silap/ms[/<pack>[/<step>]]`, 🛟 on Home after 🎨, Sedia Kelas buttons at chapter 2 (hub), 3 (Tidak & Bukan) and 5 (Ada, Adalah & Ialah). Practice only: nothing saved, no `AppState` record, no mistakes logged (e2e checks IndexedDB before and after). Teacher mode opens every step (chapter 99); no teacher launcher tab yet.
- Five packs at first (eight now, see below), 17 steps, each step at the chapter where its words are placed (`SILAP_STEPS` in `src/core/silap.ts`): Ganti Nama A to D (saya / aku, you forms, titles, kami / kita, beliau; ch2), Susunan Kata A, B (owner after the thing; ini / itu after the noun; ch2) and C (noun before adjective, ch5, links to Warna & Saiz «susunan»), Tidak & Bukan A, B (ch3) and C (ch5, links to Warna & Saiz «tidak»), Yang & -nya A (dia / -nya for things, ch2), B (ch3), C (yang, ch5, links to Warna & Saiz «yang»), Ada, Adalah & Ialah A (ada = have / there is, ch2), B to D (ialah before a noun, adalah before a description, nothing before a plain adjective; ch5). «yang» + a clause stays with Warna & Saiz Level 2 (ch15).
- A step: a card (pattern, a worked example, two or three notes, the example's slips with why) and rounds of five in the step's directions (`read`, `gap`, `build`, `fix`). Wrong options and slips carry a note key `silap.slip.<id>` aimed at why a Japanese speaker slips (ですか → adakah everywhere, は → adalah, の → order). Rounds go through `freshRound('silap:<pack>:<step>')`. Pools 23 to 72 items per step (`silapPool`).
- Ledger: L-2066 «adalah» (Ch5; S-2507, R-3096), Sam named the word. Hanashishou's ledger copies follow in a small Hanashishou PR.
- Guard `tests/unit/silap.test.ts`: every right string runs the stage checker at the step's chapter with no violations or ledger gaps, plus the Indonesian list; slips (wrong on purpose) use only placed words; no «set», «lupakan», «fon», Assalamualaikum; adalah, yang from ch5, ialah and bukan from ch3; every gap fills to its sentence, no wrong fill or slip is a right wording; rounds of five with five different sentences; a repeat run shares no sentence; every i18n key in en and ja. Screen test `tests/e2e/silap.cjs`.
- Concept ladders (rule 10, Journal rows): describing ms A1 `#/silap/ms/susunan`, `tidak`, `yang`, `ada`; register ms A1 `#/silap/ms/ganti`. `docs/concepts.md` remade.
- Three more packs (Sam, 12 Dec 2026: «Add all 3», a second pull request), ten steps, 294 items: Penjodoh Bilangan A (orang / ekor / buah with «Saya ada …» and «Ada … di …», 51), B (biji, batang, helai, keping, pasang, kuntum, 39), C (se- + a container, secawan kopi, against «satu cawan» and «cawan kopi» = a coffee cup, 36), all ch8; Di & di- A («di rumah», ch2, 21), B (di atas / di dalam, ch7, 21), C (di or ke, ch7, 27), D («dimasak di rumah», ch9, 22, linked both ways with Lanjutan › Imbuhan › di-: step `link` plus `linkLabel` `silap.more_imb`, and `imb.silap_di` on the di- part); Kata Ganda A (buku-buku, against «bukubuku» and «buku2», 22), B (no doubling after number + counter, 34), C (none after banyak / semua, with «semua daripada» and «banyak-banyak», 21), all ch8. No new ledger rows; kanak-kanak (L-1510, an extension row) is named only in a note. Spelling slips (dirumah, kepejabat, bukubuku) are registered in `SPELLING_SLIPS`, and the guard reads them as their right spelling for the placed-words check. Sedia Kelas buttons gain chapter 8 (Penjodoh Bilangan) and 9 (Di & di-). Ladders: numbers-quantity ms A1 `#/silap/ms/bilangan`, `ganda`; place-direction ms A1 and passive ms A1 `#/silap/ms/di`.
- Three packs for the chapters with no trainer of their own (22 Dec 2026, a pull request; within Sam's «go ahead and develop everything», so the class lessons for chapters 1, 13 and 17 have a drill), seven steps, 170 items, every word already in the ledger at its chapter (no new rows, Hanashishou's ledger copy unchanged): Salam & Sapaan A (Selamat pagi / tengah hari / petang / malam by the clock, 32), B (Selamat jalan to the one leaving, tinggal to the one staying, datang, 24), C (set replies: Apa khabar? → Khabar baik, Terima kasih! → Sama-sama, Jumpa lagi!, 24), all ch1; Boleh, Perlu, Patut A (boleh permission, perlu need, patut advice, mesti a rule, 21), B (tidak perlu, tidak boleh, Jangan …, 22), both ch13; Cakap & Tulis A (in an email: tidak, di, ini, itu, sudah, mahu, with the spoken tak, kat, ni, tu, dah, nak as slips, 26), B (saying no to an invitation: Sayangnya … Lain kali, ya?, 21 over 7 replies), both ch17. Spoken forms appear only as slips, so the stage checker's register rule holds. Sedia Kelas buttons at chapters 1, 13 and 17; the hub now lists eleven packs. Not on the concept ladders (ladder changes need Sam's own yes).
- Japanese strings are drafts (`SILAP_JA_REVIEW = 'pending'`; the hub says so in Japanese). Malay interface: pack names and titles in Malay, descriptions fall back to English as in A·B·C.

## Bacaan: a reading and listening passage per chapter (12 Dec 2026, a pull request)

- Sam asked for a reading and comprehension passage in each chapter that doubles as listening: a few sentences that confirm word meanings and show the chapter's sentence structures, different on each visit.
- **Second texts (23 Dec 2026).** `content/bacaan/cNNb.json` (`"part": 2`, same schema) at `#/bacaan/<chapter>/2`; Text 1 / Text 2 buttons on the screen; no picture on the second; booklet version B prints it. `SECOND_PASSAGES` and `passageFor(chapter, course, 2)`. Each has 7 or 8 questions, `ask` 5, with 2 or more `choice` questions that need the whole text. The English course has them for chapters 1 to 9 too (`content/en/bacaan/cNNb.json`: a chat, a profile, a notice, messages, a review, advice, a hotel card, an online shop, a diary; within each chapter's words, `course-check`). Japanese drafts, and Malay drafts in the English course.
- `#/bacaan/<chapter>`, opened from the «📖 Reading & listening» button on every Sedia Kelas chapter screen (1 to 18). 📖 Read: each line with its own 🔊, «Show meanings» (en/ja under each line; none with a Malay interface), «Hear it all» and «Slowly»; reading aloud and comparing is the speaking part. 🎧 Listen: the same passage with the text hidden until «Show text». Three to five questions below (pick the detail, true or not, either/or), with feedback and a score; «New passage» draws new details.
- Practice only: nothing saved, no record in `AppState`, the review schedule is unchanged (e2e checks IndexedDB before and after). Voice is the device's text-to-speech (`speak`), no audio files.
- Content: `content/bacaan/cNN.json`, schema `content/schema/bacaan.schema.json`, loader and builder `src/core/bacaan.ts`. A passage has lines and questions in ms/en/ja with slots `{pool}` / `{pool.N}` filled from pools (who, day, colour …), distinct values per visit; pick options come from the same pool, true-or-not swaps in an unused value. Some questions in chapters 1 and 2 ask in the interface language only (no Malay question words yet). Kept outside `content/ms/` so the card packs and `content:check` are untouched; extensible for longer SKBMW-style reading later (more lines, more question kinds).
- Guard `tests/unit/bacaan.test.ts`: one passage per chapter; schema; slot shape; every Malay string with every pool value passes the stage checker at its chapter with no violations and no ledger gaps (so only words placed by that chapter, standard forms, no unlabelled spoken forms); no «set», «lupakan», «fon» or Assalamualaikum; builds fill every slot over many seeds; pick answers appear in the text; true-or-not gives both answers. Screen test `tests/e2e/bacaan.cjs` (added to the e2e workflow).
- No ledger rows, rules or concepts changed. Japanese lines, meanings and UI strings are drafts for native review (`ja_review: pending` on each passage; the screen says so in Japanese). Malay UI strings «Bacaan & dengar», «Betul / Tidak betul» are UI text, not checked by the stage checker.
- Not done: a Guru teacher-area link and print export of the passages (Guru's own reading sections are unchanged).

## Fixed: sifat.cjs «the class run leaves the saved state as before» (10 Dec 2026, a pull request)

- Cause: a stale test seed, not an app bug. The teacher-view learner in `tests/e2e/sifat.cjs` (line 786) had every record except `kala2`, which Sudah & Selalu Level 2 (`68b8928`, 9 Dec; `migrate()` and `defaultState()` in `src/core/state.ts`, HANDOFF «Sudah & Selalu» entry: records in `state.kala2`) added. `beginClassRun()` saves the learner first and `endClassRun()` saves it again (both documented in `state.ts`, older than `68b8928`), and the saved copy is the migrated one, so the first class run wrote the same learner with `kala2: {}` added. Whole diff: `ADDED /kala2 {}`, nothing else. Nothing a class run does (points, schedule, stamps, mistakes, records) reaches the saved state; that part of the rule holds.
- First failing commit: `68b8928` (its parent passes, bisected on clean builds); it reached main with merge `6900f52`. `teacher.cjs` was updated for `kala2` at the time, `sifat.cjs` was not.
- Fix: `kala2: {}` added to that seed. The assertion (same keys and values before and after) is unchanged. Next time a record is added to `AppState`, add it to the seeds of `sifat.cjs` (teacher block) and `teacher.cjs`.
- Other drills: Sudah & Selalu, Lebih & Paling, Sebab & Kalau and Nombor & Masa use the same `beginClassRun` / `endClassRun`; their e2e scripts (`teacher.cjs`, `guru.cjs` compare IndexedDB before and after) pass. No app change.

## Backlog

- **Warna & Saiz · A·B·C (12 Dec 2026), for Sam:** (1) *`concepts.json` pointer, written 12 Dec on Sam's «Add it to the ladder» (rule 10, Journal):* comparison ms A1 `#/sifat/ms/abc`; `pointers.mjs` accepts `sifat/ms/abc`, the konsep screen labels it «🎨 Warna & Saiz · A·B·C: comparing», and the Warna & Saiz hub now lists comparison and describing. (2) The Japanese card notes and slip notes are drafts for native review.
- **Lebih & Paling Level 2 (11 Dec 2026), for Sam:** (1) *`concepts.json` pointers, written 12 Dec on Sam's yes (rule 10, Journal):* comparison ms A2 `#/banding/ms/lebih/2`,
  `#/banding/ms/sama/2` («sama umur»), `#/banding/ms/paling/2`, `#/banding/ms/mana/2` («Siapa …?»), `#/banding/ms/ter/2` (the two ter-).
  (2) *Words added (Sam, «Take all eight», 12 Dec 2026):* new rows L-2042 terdekat, L-2043 terjauh, L-2044 tertua, L-2045 termuda, L-2046 sebaya
  (Kelas c16 cards ms-c16-028 to 032); telefon (L-0573) and lupa (L-0479) gain Kelas cards ms-c16-033 and 034. bas was already core through L-0339
  «bas / teksi» (Ch7), so L-2047 bas was retired the same day. In the drill: ter- superlatives on distance and age, «A sebaya dengan B» beside «sama umur»,
  «Saya tertinggal telefon di rumah.», «Saya terlepas bas.», «Maaf, saya lupa nama awak.». The pointers in (1) are written.
  (3) *Choices made without asking (change any on a word):* Level 2 opens at chapter 16 for all five parts (the chapter that teaches the accidental ter-),
  so tua / muda (Ch15) and dekat / jauh (Ch7) arrive with it; kurang and sangat stay Level 1 only; «ter» has no reply question; the Sedia Kelas button and
  both Guru links open «ter»; no Hanashishou episode is linked. (4) Japanese lines are drafts for native review.
- **Sebab & Kalau Level 2 (11 Dec 2026), for Sam:** (1) *Proposed `concepts.json` pointers (rule 10, not written):* linking ms A2 `#/sambung/ms/sebelum/2` (sambil),
  `#/sambung/ms/sebab/2` (jadi, supaya), `#/sambung/ms/tetapi/2` (walaupun, namun), `#/sambung/ms/kemudian/2` (mula-mula … akhirnya), `#/sambung/ms/kalau/2` (jika).
  (2) *Words wanted, not used:* hujan and cuaca (Guru c14's own example «Kalau hujan, kita makan di kafe» needs them; no core row before chapter 14).
  (3) *Choices made without asking (change any on a word):* the cause and purpose twins in one part, so «Sebab saya lambat» and «Supaya saya tidak lambat»
  are told apart by the picture (💡 against 🎯); the tetapi and kemudian parts have no reply question at Level 2; the Hanashishou episodes are Level 1's;
  the Sedia Kelas button opens the sebab part. (4) Japanese lines are drafts for native review.
- **Retired 11 Dec 2026, for Sam:** (1) Done: Sam removed the register pair setuju / «set» from `content/rules/stage-rules.json` the same day (Journal 361); the two fixtures that used «set» now use «takpe» / «tidak mengapa» (sources `sam_11_dec_2026`). (2) Hanashishou still uses «set» (social, band 1), «Lupakan saja.» (2 scenes) and «fon» / «fon telinga» (2 scenes); Kata-Kata no longer teaches them, so its audit now reads them as words with no ledger row. (3) Cikgu Sensai (frozen) still has «set».
- **S2b follow-up (10 Dec 2026), for Sam (PR; Sam merges):** (1) *For Claude to write in the sheet:* J on L-1498 `ms-c04-076` and on L-0602 `ms-c11-048, ms-j-daily-life-13`; clear Action on L-0563, L-0501, L-0503, L-0927, L-0432, L-0359 (the c15 cards exist). Journal rows: this PR touches no `content/rules/` or `content/concepts/`, so none are needed for them.
  (2) *⚡ ms-x04-012 «kerap» retired:* `content:check` needs a «Ch4 (extension)» ledger row for every ⚡ 4 card, and kerap is core now. The card is gone from `x04.json` (18 cards, IDs 013 to 019 unchanged, so the numbering has a gap at 012), its schedule moves to `ms-c04-076` (`MOVED_CARDS`) and the ID is in `RETIRED_IDS`. The Jambatan card `ms-j-daily-life-13` (L-0602 bil) is kept; the Jambatan importer was **not** run (no Hanashishou checkout here), so `hanashishou-metfirst.json` is as it was.
  (3) *Cards:* `ms-c04-076` kerap («Saya kerap main golf.») and `ms-c11-048` bil («Saya sudah membayar bil.»), built by `s2b_cards()` in `tools/make_vocab_bank_v6.py` (rows loaded from ledger commit `017881e`); Japanese notes are drafts (`kelas_note_ja`, `ja_review: pending`) for a native read. (4) *Dunia places:* only the Kelas side of emel, borang, fail, teh tarik, pintu, buah, pasar, laut, pantai, kaki is in the drill; no Dunia pack changed. «Action» was left as it is on the ten Dunia rows (the brief gave Q for kerap and bil only).
  (5) *Drill lines adapted from the CSV and the kerap scale call:* see Sudah & Selalu above. (6) *Checks:* `npm run check` (typecheck, 582 tests, `content:check` 1995 live cards and 0 affix flags, build); e2e smoke, fun, nombor, kala, stretch, teacher, cards, guru, banding, sambung, konsep pass; `sifat.cjs` failed at line 900 as on main (cause found and fixed in the sifat.cjs fix, below).
- **S2b (10 Dec 2026), for Sam (PR; Sam merges):** (1) *Journal rows for Claude to write* (nothing was written to the sheet): 341 L-1063 sebulan and L-1275 seminggu placed from Ch4 (already
  in the sheet; this snapshot mirrors them); 338 the six Level 2 `concepts.json` pointers, one row each: tense-aspect ms A2 `#/kala/ms/sudah/2`, `#/kala/ms/sedang/2`, `#/kala/ms/akan/2`,
  `#/kala/ms/pernah/2`; frequency ms A2 `#/kala/ms/kali/2`; time-dates ms A2 `#/kala/ms/bila/2`; 340 and 342 the checker rule (`sources.sam_10_dec_2026`). (2) *Resolved at review (Claude, option A): the wrong reply now reads «… mesyuarat kita sampai petang!»; the finding was:*
  «sepanjang» in the wrong reply `ms-x17-d02|choice1` («Pagi! Ngantuk? Bagus, mesyuarat kita sepanjang hari!»). L-1383 sepanjang is a Jambatan row with no chapter (card ms-j-social-60), so it is no row
  in the ⚡ 17 view; it used to pass as se- + «panjang». `npm run content:check` and `tests/unit/core.test.ts` («passes every pack with no flags») fail on it until you choose:
  (A, recommended, content only) rewrite the reply with placed words, e.g. «… mesyuarat kita lama sekali!» or «… mesyuarat kita sampai petang!» (both tried: no new failure); or (B, ledger and ⚡ change)
  place L-1383 «Ch17 (extension)» with a ⚡ 17 card and the old Jambatan card in `RETIRED_IDS` / `MOVED_CARDS`. Detail in [review/s2b-checker-newfails.csv](review/s2b-checker-newfails.csv).
  (3) *Words the Level 2 drill wanted* (rule 6, none added): [review/s2b-ledger-proposals.csv](review/s2b-ledger-proposals.csv), 14 rows, 12 on existing rows (kerap L-1498 to core Ch4; emel L-0526, borang L-0419,
  fail L-0525, teh tarik L-0934, pintu L-0565, buah L-0514, pasar L-0512, laut L-0444, pantai L-0443, kaki L-0488 get a core Kelas chapter beside their Dunia place; bil L-0602 from Jambatan to Ch11) and
  2 new («berjalan kaki», Malaysia), each with the drill lines it would allow; every line was run through the checker and a core-rows test on a scratch ledger, none is in the code.
  The checker itself already passes the Dunia rows (their «primes ChN» places count), so only the drill's Kelas-core-only test (`tests/unit/kala2.test.ts`) needs these.
  (5) *Checks on 10 Dec:* typecheck, `content:check` (2 flags, «sepanjang») and `npm test` (575 of 576; the one failure is `core.test.ts` «passes every pack with no flags», same string) as above; every e2e script passes except `tests/e2e/sifat.cjs`, which failed at line 900 («the class run leaves the saved state as before», teacher launcher, Level 2 round) **on main `6900f52` too** (checked on a clean build), so it predates this PR (cause and fix below, 10 Dec); the konsep screenshots for frequency and tense-aspect are regenerated because their ladders now show the new pointers, no other screenshot.
  (4) The checker baseline for the diff was `6900f52`'s `tools/stage-rules.mjs` and `stage-rules.json` with the same ledger: one string newly fails (above); packs, Guru files and every generator's strings (unit tests) otherwise unchanged.

- Warna & Saiz F8c, for Sam: (1) The brief said to add «Hari ini panas / sejuk» to the feelings part only if chapter 5 supports it. Chapter 5 gives «Hari ini panas.» word for
  word (Guru c05, card ms-c05-050) and has no line for «Hari ini sejuk.», so the feelings part has «Hari ini panas.» only (`DAY_TEMPS`); «Hari ini sejuk.» is listed for you (and Claude)
  to decide. «Hari ini tidak panas / sejuk» stays in the `tidak` part as merged. Adding «sejuk» is one word in `DAY_TEMPS` but needs a second curated wrong picture for the day. (2) «Yang mana merah?» → «Yang merah.» is my reading of the brief on pictures with a tick (the picture asks which one, the answer repeats «yang»);
  the Guru c06 g06 example is «Yang mana lebih selesa?» «Kondo D.», which this drill does not use (no row for the words). Tell me if you wanted another shape. (3) Gating: a learner sees the chapter 6
  items when `currentChapter()` is 6 or later; `sambung.ts` itself does not gate by learner progress (only per-part guards and hub chips), so this is a new rule. A teacher device and every class run
  always see them (no Sedia Kelas chapter 6 button was added for the drill). (4) Optional: a drill link on Guru c06 g06 to `#/sifat/ms/yang` (`PART_SOURCES_EXT` names the point). (5) The Japanese drafts
  of the new lines and the Japanese colour names (`ja_review` pending) in `docs/review/sifat-ms-lines.csv` and the interface strings.

- Multilingual ledger (design note v2): **P3 and P4 done 11 Dec 2026** (Journal 364 to 369). The tabs live in the sheet; `content/ledger/{senses,english,japanese,links,languages}.csv` are their snapshots (refresh with `tools/ledger/sheet_to_snapshot.py --tab`, then `npm run ledger:shared`); `content:check` runs the links check. Both apps show the shared meanings (Sam, 11 Dec: option 3, the shared line plus the words in the other languages; agreeing notes merged into one longer note, «I'd rather go with holism»). Hanashishou reads copies of the tabs in its `docs/`. Later the same day (Journal 372 to 374): the ledger is the one word reference for both apps (Sam). Every card's gloss must be its row's Meaning, a «; » part of it or one of its senses (`cardGlossProblems`, in `content:check`); change a meaning in the sheet first, then the cards. beg tangan is handbag in both apps; the carry-on is L-0753 «bagasi kabin / bagasi tangan». At the next Hanashishou re-pin, `content/bridge/hanashishou-*.json` drop «beg tangan» and gain «bagasi tangan». Earlier: **P2 done 11 Dec 2026** (Journal 357, 358; verdicts on all 803 rows, 800 after the merges). Ledger rows Sam may want to change in the sheet (rule 6, his call): L-0703 «set» (Sam: not common parlance), L-1689 «lupakan» (Sam: «lepaskan» is used; L-1457 lepaskan exists), L-1841 «fon» (Sam: maybe «headfon» / «earfon»). Before: **P2**, Sam reviews `content/ledger/seed/seed-review.csv` (798 rows: M3 36 groups, M5 73, M7 18, M2 8, M1 19, M6 240,
  English words with no or an unsure sense match 192, Japanese 196, concept tags 15, 1 Hanashishou meaning) and fills «Sam's verdict»; then `build` again.
  **P3**, import the five CSVs as new tabs (untick «Convert text to numbers, dates and formulas»), read back and `verify`, one Journal row per tab.
  Open for Sam: Domain left blank on every sense; 47 Japanese rows without a reading; furigana of 預け荷物 and お手数をおかけする flagged (Hanashishou has あづ, てかず);
  «condo» Variety; two rules pairs with no ledger row («seperti itu», «takkan» / «tidak akan»). P4 onwards not started.

- Sudah & Selalu, for Sam: the approximate scale (the % ladder and `APPROX` above are Sam's of 4 Dec; the Japanese anchors are drafts); «seminggu» (its own row L-1275 is placed from Ch4 since 10 Dec, Journal 341;
  `WORDS` now names L-1275 and the drill no longer rests on se- + «minggu»); the Japanese drafts in `docs/review/kala-ms-lines.csv`;
  the six `concepts.json` Journal rows (4 Dec) for Sam to write in the sheet.
  Hanashishou episode links carry `target=ms&from=katakata&concept=…&back=#/kala/ms/<part>` (SPEC 8.2, 4 Dec; the Japanese note is a draft). English: built 11 Dec (above). Not built yet: drills links on Guru points outside chapters 4 to 7 and 9 to 11.
  **Level 2 (9 Dec), for Sam:** (1) Proposed A2 pointers (rule 10, not applied): tense-aspect ms A2 `#/kala/ms/sudah/2`, `#/kala/ms/sedang/2`,
  `#/kala/ms/akan/2`, `#/kala/ms/pernah/2`; frequency ms A2 `#/kala/ms/kali/2`; time-dates ms A2 `#/kala/ms/bila/2` («pagi tadi»). (2) Words wanted,
  no usable row (rule 6): kerap (Ch4 extension only); emel, borang, fail, teh tarik, pintu, buah, pasar, laut, pantai, kaki (Dunia only); bil,
  «berjalan kaki», Malaysia (no row); proposals with the lines each would allow are in [review/s2b-ledger-proposals.csv](review/s2b-ledger-proposals.csv) (10 Dec). (3) Stage checker gap: closed on 10 Dec (Journal 340 and 342): «semasa» (L-1211, Ch14) now fails the checker before chapter 14 (se- + a time noun is taught in no chapter); fixtures `whole-word-first-semasa-13-fails`, `-14-passes`. (4) The
  Japanese drafts of the Level 2 lines in `docs/review/kala-ms-lines.csv` and the new interface strings (`ja_review` pending).

- Lebih & Paling, for Sam: (1) the name and route: «Lebih & Paling» / `#/banding/ms` (working), or «Lebih & Kurang», or «Perbandingan» (the pack's
  title; no ledger row); routes `#/lebih/ms` or `#/compare/ms` (a rename touches the route, the Guru c06 drills and the tests). (2) The stage checker
  accepted se- and ter- words chapter 6 does not teach (sebesar, semurah, termahal passed at chapter 6): closed on 10 Dec (see the affix guard line above; fixtures `se-equative-*`, `ter-superlative-*`); the drill's own test still pins the five. (3) Words wanted, no usable row
  (rule 6): kereta (Ch7); beg, cuaca, gula, hotel (Dunia only); suhu, darjah, bintang, dapat, berbanding, perbandingan (no row); kedua-dua, tertinggi
  (Ch6 extension); sebesar, semurah, termahal, terkecil, seluas (no row); laju (Jambatan). (4) Proposed `concepts.json` pointers on comparison ms A1
  (rule 10, not applied): `#/banding/ms`, and `#/banding/ms/lebih`, `kurang`, `sama`, `paling`, `sangat`, `mana`; perhaps `#/banding/ms/sangat` on
  describing ms A1. (5) The Japanese drafts in `docs/review/banding-ms-lines.csv` and the interface strings. Not built: Level 2 (se-/ter- building,
  berbanding, kedua-dua), English, Hanashishou links (none known; when one is added, give it target=ms, from, concept, back like `hsEpisodeUrl`).

- Sebab & Kalau, for Sam: (1) the name and route: «Sebab & Kalau» / `#/sambung/ms` (working; «sambung» has no ledger row, so it stays in code and
  the route only), or «Sebelum & Selepas», or «Tetapi & Kalau»; routes `#/sebab/ms` or `#/hubung/ms` (a rename touches the route, the Guru c04, c05 and
  c07 drills and the tests). Any name made of linkers names a later chapter's word on chapters 4 and 5, so the Malay Guru labels stay part titles.
  (2) Words wanted, no usable row (rule 6): hujan, baca, bos, sibuk, rehat, segar, payung, bawa, cuti, tutup, buka (Dunia only); buku, semua (Ch8);
  jika, apabila, supaya, walaupun, jadi, kata (Ch14); campur, salah (extension); sambung, penghubung, gosok gigi, «selepas itu» / «sebelum itu» and «apa
  sebab» as phrases (no row). Guru's own examples «Saya baca buku sebelum tidur» and «Kerana hujan» could not be used. (3) Proposed `concepts.json`
  pointers on linking ms A1 (rule 10, not applied): `#/sambung/ms`, and `#/sambung/ms/sebelum`, `sebab`, `tetapi`, `kemudian`, `kalau`. (4) Hanashishou:
  the episode links carry target=ms, from=katakata, concept=linking and back=#/sambung/ms/<part> (`hsPlayUrl`); Hanashishou's `BACK_PATTERNS` accepts `#/sambung` from its PR #11. (5) The
  Japanese drafts in `docs/review/sambung-ms-lines.csv` and the interface strings; native reading of the Malay lines. Not built: Level 2 (jika,
  apabila, supaya, walaupun, jadi), English.

- Warna & Saiz, for Sam: (1) the name and route: «Warna & Saiz» / `#/sifat/ms` (working; «saiz» is a Dunia row and «sifat» Jambatan only, so both stay
  in the name and route, never in a sentence), or «Besar & Kecil», «Merah & Besar», «Kata Sifat»; routes `#/warna/ms` or `#/adj/ms` (a rename touches
  the route, the Guru c05 drills and the tests). (2) «tinggi»: the drill pairs it with «pendek» for people and «rendah» for things (the ledger's Japanese
  on «pendek» and Guru's «Harga mangga rendah» support it); confirm. (3) «oren / jingga»: the ledger row reads «oren / jingga», card ms-c05-020 and Guru
  give «jingga» as the standard and «oren» as everyday; the drill shows «jingga» and «oren» as a labelled «everyday» variant. There is no register pair for
  it in `content/rules/` (not added, rule 5): say if «oren» should be one, or the standard. (4) Noun + colour + size order («rumah merah besar») is not
  taught in chapter 5, so not drilled. (5) Pictures to look at (`docs/sifat/pic-*.png`): lebar/sempit and berat/ringan use «Ini …» because «jalan» (road)
  and «kotak» have no chapter 5 row; coffee and tea in a glass (tea is told apart by its tag); the «tawar» cue (sugar crossed out); the faces bosan, penat,
  sakit and risau; «nasi merah» drawn red. (6) Words wanted, no usable row at chapter 5 (rule 6): tua, muda, gemuk, kurus, gelap, cerah; baju, kasut,
  buku, kereta, payung, jalan (road), pintu, beg, meja, pensel, bangunan, kotak; cili, gula, garam, lemon, limau, peria. (7) Proposed `concepts.json`
  pointers on describing ms A1: **added 11 Dec 2026 (Sam, Journal 359)** as the seven parts `#/sifat/ms/warna`, `saiz`, `susunan`, `tidak`, `yang`, `rasa`, `perasaan` (rasa split in two in F8c; no bare `#/sifat/ms`, as for the other hubs). (8) Hanashishou:
  the links carry back=#/sifat/ms/<part>; Hanashishou's `BACK_PATTERNS` does not list `#/sifat` yet (a Hanashishou change, as its PR #11 did for `#/sambung`).
  (9) The Japanese drafts in `docs/review/sifat-ms-lines.csv` and the interface strings; native reading of the Malay lines. Not built: English.
  Level 2 (9 Dec): items 10 to 13 are closed (Sam approved them, Journal 325 to 333; built in the follow-up above). Still open for Sam: the Japanese drafts of the Level 2 rows (the
  review file), the thirteen c15 cards ms-c15-024 to 036 and the new interface strings (`ja_review` pending); a native read of «Dia pakai topi merah.» as the spoken variant.

- Concept ladder screens, for Sam: (1) there is no entry to `#/konsep` on Home or in Settings: the list is reached from a hub's «See the whole ladder» link (then Back), a Hanashishou return chip, or the address;
  say where a button belongs (a Home tile changes the Home screenshots). (2) Lebih & Paling and Sebab & Kalau hubs use `HUB_FALLBACK` until the proposed pointers in the backlog items above are added to
  `concepts.json` (your call, rule 10); Warna & Saiz left it on 9 Dec (its Level 2 pointers are in describing ms A2; the Level 1 pointers of item 7 followed on 11 Dec). (3) `target=en` is added to Hanashishou lesson and English episode links (SPEC 8.2 allows `target=en|ms` on both): without it a Malay learner meets a dead «English only» Focus
  screen or the Malay episode; remove the `q.set('target', …)` lines in `hsLink` if you would rather not send it. (4) `talk:` and `email:` pointers link to `#/focus/talk/<id>` and `#/focus/emails/<id>`, which the brief did not list (they exist in Hanashishou's router);
  `focus:emails@N` and `focus:softening@N` open the pack's round with `mode=N`. (5) A rung's `notes` and the concept's `langs_note` in `concepts.json` are not shown. (6) The Japanese strings and concept names are drafts (`ja_review: pending`).

- Nombor & Masa: all section 4 questions answered and applied. Journal rows 226 and 227 are for Sam to close. Kamus Dewan and the UKM kit still not read from a session.

- **⚡ stage: every chapter has one** (Build B2, [report](BUILD-B2-report.md)); Sam's B2 answers applied in Build B3 ([report](BUILD-B3-report.md)). Open: the native read (B1 section 8, B2 section 10, B3 section 11; every ⚡ string is in [review/stretch-lines.csv](review/stretch-lines.csv), remade by `python3 -I tools/export_stretch_review.py`), the four casual register pairs are in the rules since 30 Nov 2026 (B3 section 8; see Rules below). Closed 17 Nov 2026 ([TEACHER-MODE-report.md](TEACHER-MODE-report.md) Part 1): «hai» / «helo» (not needed, Sam); c05 «tetapi / tapi» now has a «Spoken: tapi» note, so later content may use «tapi»; the Japanese on «tetapkan» / «letupkan» is active (定める、決める; 爆破する; the ledger sheet's D1865 and D1898 still need the same edit); the «kasihan» / «kesian» register note on both ⚡ 17 cards and the «Kesian dia! …» line. What is still needed before class use: B3 section 12. «⚡ soon» no longer shows anywhere (every chapter has a pack); the code stays for a future chapter.
- Look at the four Social Jambatan scenes on a phone; Sam may move words between them (`SOCIAL_SPLIT`; the Parties / Music split is Claude's draft). Open questions: [STAGE-2-step6c2-report.md](STAGE-2-step6c2-report.md) (L-1308 and L-1309 In both; the rule 1 deviation).
- The end-of-project Kamus Dewan and native Japanese checks (the step 3e notes, the picture-scene and practice-pool drafts included).
- Look at the chapter 10 picture scene on a phone (20 objects; the emoji are Claude's choices; never seen on screen, see the step 3e report section 10).
- Chapters 11 to 18 get a picture scene only if the plan names one (it names none).

## Naturalness notes

- **No «keputusan» phrasing in casual speech** (Sam, 13 Nov 2026): «Itu keputusan kita» sounds like a court or management ruling. Casual Malay would say something like «Baiklah, kita buat begini».

## Chapter template (how c10 to c18 were built)

### 0. Read first

1. This repo's `docs/stage-2-plan.md` (copied from Cikgu Sensai, now frozen) for the chapter's unit tables (section 2), its row in the
   section 3 affix table, its section 5 scene, and its revision anchors ("Revision, recognition and deferred candidates");
   `docs/stage-2-decisions.md`. Cikgu Sensai's own `docs/STAGE-2-*` reports and `HANDOFF.md` stay in its archived repository.
2. This repo: this file, the newest chapter function in `tools/make_vocab_bank_v6.py` (`ch17`; `ch18` for a review chapter),
   `content/ms/kelas/c17.json`.

### 1. Sync the ledger snapshot

- Read the sheet (`1X8t3ENRVUY_NHJ3xEB7UY3OiwwUg_KUZT-ESbtiMC0o`) `Ledger!A1:T<last row>` with Google Sheets `get_values`. It is
  too large for one read: read `A1:T600` and `A601:T1400`, then join with `python3 -I tools/ledger/join_reads.py <a> <b> <out>`.
- `python3 -I tools/ledger/sheet_to_snapshot.py <values.json>`; commit the snapshot on its own if it changed.
- List the chapter's rows: every row whose "Kata-Kata place" starts with `ChN` (core and recognition rows, new and existing).
  Every one of them gets a class card. Compare with the plan's unit tables; if they disagree, ask Sam.

### 2. Write the chapter function (`chNN(b)` in `tools/make_vocab_bank_v6.py`, added to `CHAPTERS`)

- **Cards:** `b.add_kelas(N, "L-xxxx", note=...)` per ledger row, in the plan's unit order (unit A, then B, then recognition).
  The card takes the ledger's Malay, English, Japanese, POS and affix tag. Options:
  - `tag="meN-"` (or the family; `root` for a plain word) only when the ledger's Affix tag is blank: the pack schema rejects a
    blank tag. Say so in the report and the Journal. Do not change the ledger's tag.
  - Use the `kc(b, N, "L-xxxx", note, **opts)` helper (from c12 on): when the row also lists a Jambatan card, it drops that
    card and removes the "; Jambatan · …" part of the place, so the class card replaces it (c10 and c11 spell this out
    with `drop=[…], place="ChN (unit NA)"`). `term="…"` overrides the card's Malay (used once: c17 «takpe / tak apa»).
  - Recognition rows (the plan's spoken partners): the note ends with "Recognise only." (the importer then sets
    `recognise_only`). Begin the note with "Spoken: …".
- **Notes:** show the root on every affixed card: "meN- + tulis (Ch?)" from the ledger's "Root (KD4)" column, with the
  chapter where Kata-Kata teaches the root if it is a card (Kelas or Dunia). Add only what the ledger ("Sam's notes", the
  meaning cells) or the plan says: spelling notes (nasal changes in 11), register (standard first, spoken marked), whole words.
  No other etymology. Short usage examples are fine if they pass `stage-check` (step 4). Notes are not scanned by the guard,
  but write nothing in them that the rules forbid (no Indonesian forms).
- **Frames:** 4 to 6 `b.add_frame(N, "ms-cNN-fNN", frame, example, meaning_en)`, from the plan's section 3 examples for the
  chapter. No bare affixes in a frame ("ber___" fails the guard); slot labels in brackets ("(verb)") are allowed and ignored.
  The first two frames go into Sedia Kelas.
- **Scenario:** `b.ks.append(["ms-cNN-sNN", N, title, speaker, ms, en])` for the plan's scene(s): one title for the chapter,
  both units' scenes in order. Recurring names: Tanaka, Puan Aini, Encik Rahman, Cik Mei Ling, Puan Siti (all in
  `content/rules/malay-proper-nouns.json`, which the checks skip). Fictional places and procedures only.
- **Malay:** Malaysian standard as in Kamus Dewan, never Indonesian; standard form first, spoken form marked; no
  faith-specific greetings; «terus», not «jalan lurus»; every line natural. A chapter may use only words placed in chapters
  1 to N: the guard blocks anything else in a Stage 2 pack, including a word that has no ledger row at all ("ledger gap":
  «kepada», «kata», «ikut», «tahan», «mana» alone, «maksud» … are not in the ledger; rewrite the line).
- **Spoken forms (the register check):** a spoken form (tak, nak, dah, ni, tu, kat, macam tu, set, takpe, tak apa …) in a text
  needs (a) its standard form taught in an earlier segment (cards first, then frames, then scenario lines, chapters in order;
  only the card's *term*, a frame, an example or a scenario line counts, not a note) and (b) an earlier segment containing the
  spoken form whose card note starts with "Spoken:". So the standard form must come from an earlier chapter or an earlier card.
  If the standard form has no ledger row (as «tidak tahan»), it cannot be taught and the spoken card cannot pass: ask Sam.
- **Review chapter (c18):** no cards; frames, a scenario and `sedia_kelas_review["18"]` (15 to 20 cards from chapters 10 to 17).

### 3. Overrides (`tools/import-overrides.json`)

- `live_kelas`: add `cNN`. `chapter_titles["N"]`: ms / en / ja (from the charter's chapter focus; ja is a draft).
- `scenario_titles_ja["N"]`, `frame_meaning_ja` for each frame (drafts).
- `sedia_kelas_review["N"]`: review cards from earlier chapters: the plan's revision anchor set for the chapter, plus the
  roots (Kelas cards) of the affixed forms used in the frames and scenario. Keep it near 10 to 15.

### 4. Build and check

```bash
python3 -I tools/make_vocab_bank_v6.py content/source/2026-11-12_KataKata_VocabBank_v5.xlsx content/source/2026-11-13_KataKata_VocabBank_v6.xlsx --map <scratch>/map.json
python3 -I tools/import_vocab_bank.py content/source/2026-11-13_KataKata_VocabBank_v6.xlsx
python3 -I tools/import_hanashishou_bridge.py ../hanashishou   # Hanashishou checked out at 0c6cef2805adb5b603152eddb602167c666a24d7 (a short SHA cannot be fetched); needs content/bridge/hanashishou-metfirst.json from the same commit
node tools/stage-check.mjs N "<every note example you wrote>"
npm run check
npx vite build && npx vite preview --port 4173 &
node tests/e2e/smoke.cjs && node tests/e2e/fun.cjs
```

- The script always starts from v5 and the ledger at `LEDGER_BASELINE` (`00164ef`), and rebuilds every chapter function, so
  earlier packs must come out unchanged (`git diff content/ms/kelas` shows only the new pack). The bridge importer must change
  only the Jambatan cards whose words became class cards. Re-run the script a second time and compare: it must be identical.
- If the ledger rows for the new chapter changed after `323b5fc` (a ledger session edited them), bump `LEDGER_BASELINE` to the
  new snapshot commit and check that the earlier chapters still rebuild unchanged (done once, acff0ca to 323b5fc: four ber- tags).
- `node tools/stage-check.mjs N "<line>"` checks one line at a time, so it reports every spoken form as unlabelled and every
  standard form as untaught; the real verdict on spoken forms is `npm run content:check` (the guard runs the whole sequence).
- `tests/e2e/fun.cjs` seeds `Math.random`, so the practice run is the same every time (it used to need one lucky first-option
  click in 25 steps). A failure now means the content or the app changed.
- The checker also reads written «-lah» joined to a word («takpelah») from chapter 17: a Kata-Kata addition (`tools/stage-rules.mjs`,
  tests in `tests/unit/stage-rules.test.ts`); Cikgu Sensai's Python checker never had it.
- Update `tests/unit/core.test.ts` ("ships the … chapters") with the new chapter number or scene count.
- Cards added after a chapter was finished (a later ledger batch) go in `STEP3E` (or a new dict like it) in `tools/make_vocab_bank_v6.py`, called at the end
  of the chapter's card loop, so no existing card ID moves. Dunia scenes are built in `dunia_3e(b)` (after the chapters, before `mark_seen_twins`);
  `--images <file>` writes the emoji of the new Dunia cards for `tools/import-overrides.json` (`images`, `live_dunia`, `scene_ja`, `world_slugs`, `world_ja`).
- A Dunia scene is checked at the chapter it primes; a practice scene (`practice_scenes` override) primes 18 and is never a Sedia Kelas scene.
- If the guard reads a new row's place before the sheet has the card IDs (the practice pool), put the planned J/K cells in the snapshot in the pack commit, then
  replace the snapshot with the read-back after the write-back.
- Commit the pack, workbook, script and overrides together ("Chapter N pack: …").

### 5. Ledger write-back (only after the pack commit)

1. Read the whole Ledger tab again (the "before" read) and run
   `python3 -I tools/ledger/writeback.py plan <before.json> <map.json>`: one entry per row with the J (card IDs) and K (place)
   cells to write. Stop and ask if a "before" value is not what the snapshot says.
2. Write with `update_values`: `python3 -I tools/ledger/wbcalls.py <before> <map> <calls.json>` prints one `Ledger!J<a>:K<b>` call
   per run of consecutive planned rows (values included). Write only J and K; leave Action ("KD4 check"), "Last changed" and
   "Changed by" alone. Do the "after" read in a separate step, not in the same batch as the writes.
3. Read the whole tab again (the "after" read) and run `python3 -I tools/ledger/writeback.py verify <before> <after> <map>`:
   it must say the changed cells are exactly the planned ones.
4. Add Journal rows with `update_values` at the next free row (read the tab's tail first; do NOT use `append_values`: the blank row 176 makes it insert above that row and shift Sam's rows, as happened once in step 3d; fixed by a row move). Columns: Date, Entry, Field, Before, After, By, Reason / source,
   Pushed to, Status): one row for the new rows' card IDs, one per group of existing rows, one per decision or finding. "Pushed
   to" = "Sheet; Kata-Kata <pack commit>". Read the new Journal rows back.
5. `python3 -I tools/ledger/sheet_to_snapshot.py <after.json>` and commit the snapshot ("Ledger snapshot after the chapter N
   write-back").

### 6. Report and push

- Add the chapter to the report (or a new `docs/STAGE-2-cNN-report.md`): counts, commits, ledger cells and Journal rows,
  anything unverified, questions for Sam. Update this file's "State", the README content section and the CHANGELOG.
- Push only the session branch and open a pull request; never push to `main`, and never push the same commit to `main` and a branch. Claude reviews it and merges it with a merge commit (no fast-forward); Cloudflare Workers Builds deploys `main`, so the deploy starts at the merge. (3 Dec 2026: Cloudflare built a commit pushed to `main` and a branch together only as a branch build, so `main` was not deployed.)

## Lanjutan (`#/lanjut`, 12 Dec 2026)

Sam asked for it (12 Dec 2026): «common simpulan bahasa, the hati, tangan, kaki, etc. Series» and «imbuhan trainers for each type of main imbuhan», placed after Level 2; Kata Majmuk joined on 22 Dec 2026. A home tile «🧩 Lanjutan» opens a hub (`src/views/lanjut.ts`); it opens at chapter 17 (`LANJUT_CHAPTER`, the last chapter with new words, after the last Level 2 opens at 16; chapter 18 has no cards, so a learner's chapter never reaches 18), and a teacher's device sees it at once. Practice only: nothing is written (no record, no mistake log, no review schedule). On the concept ladders since 12 Dec 2026 (Sam: «Add the links»; rule 10, Journal row): `#/lanjut/simpulan` on describing ms B1; all twelve `#/lanjut/imbuhan/<part>` on ms-affixes ms B1 (was a GAP); `#/lanjut/imbuhan/di` on passive ms B1; `#/lanjut/imbuhan/ter` on comparison ms B1 (was a GAP) and mishaps-apology ms B1. B1 because Lanjutan opens after Level 2 (A2). `pointers.mjs` and `concepts-check` check the route, sets and parts; the schema's route pattern now allows capitals (meN, peN, keAn, peNan, perAn); both trainers' lists carry «See the whole ladder» (hubs `simpulan`, `imbuhan` in `src/core/konsep.ts`).

- Simpulan Bahasa (`#/lanjut/simpulan[/<set>]`, data `src/core/simpulan.ts`): 50 idioms in seven sets (hati 10, tangan 9, kaki 7, mata 6, mulut 6, kepala 6, tulang · darah · muka 6). Each has its ledger row, a meaning (the row's Meaning, a «; » part or a sense gloss, the card-gloss rule), a word-for-word picture used as the trap option, an example sentence with en/ja translation, and a usage note where needed. A set screen lists the cards; a round is eight questions (meaning, pick the idiom, fill the sentence, which body word; «tulang» is not a ledger word, so its idioms get a meaning question instead), drawn with `freshRound`. Distractors never share a meaning group (`tag`).
- Sources: every idiom checked in DBP's PRPM (Kamus Dewan Edisi Keempat, else Kamus Pelajar Edisi Kedua); «goyang kaki» from Kamus Peribahasa Melayu as cited in Jurnal Pengajian Melayu (UM, 2025); «kaki bola» from the figurative sense of «kaki» in DBP's Tesaurus. The ledger rows' KD4 check and reference columns say which. Left out because the sources disagree or don't list them: besar hati, ambil hati, ringan tangan, berat tangan, berat kaki, mata keranjang, mulut celupar, kepala angin, pasang telinga (and cakar ayam, not a body word).
- Ledger: 29 new rows L-2067 to L-2095 (chunk), senses S-2508 to S-2536, links R-3097 to R-3125, written to the sheet first (place «Lanjutan · Simpulan bahasa (<set>)», no chapter). Hanashishou's copies re-copied.
- More common idioms (Sam, 22 Dec 2026: «I prefer to focus on the common ones as a priority so if there are other common idioms please add them in»): nine rows L-2417 to L-2425 (senses S-2858 to S-2866, links R-3447 to R-3455), written to the sheet first and read back, Draft, Action «Native check; Kamus Dewan check», Japanese pending: kaki judi, kaki botol, mata air (KD4 marks the sweetheart sense bp; its first sense, a spring, is in the row's Meaning), gelap mata, buah mulut, berat kepala, kepala udang, tangan besi (all KD4 in PRPM), makan hati (Kamus Pelajar Ed. 2). Rows whose Meaning has more senses than the idiom («mata air», «gelap mata», «berat kepala») show the first «; » part, with a note that the sentence decides. Not added: «pandang sebelah mata», «air mata buaya» and «busuk hati» (PRPM showed no entry text, or could not be read that day). Every set now meets the variety floor of six, so `THIN` in `tests/unit/variety.test.ts` is empty.
- Guard `tests/unit/simpulan.test.ts` (ledger rows, meanings, every example word a live ledger word, no retired or Indonesian forms, rounds). Screen test `tests/e2e/lanjut.cjs` (in the e2e workflow). Japanese drafts (ja_review pending).
- Imbuhan (`#/lanjut/imbuhan[/<part>]`, data `src/core/imbuhan.ts`, view `src/views/lanjut-imbuhan.ts`): twelve parts, one per main affix: ber-, meN-, di-, ter-, -kan, -i, pe- / peN-, -an, ke-…-an, peN-…-an, per-…-an, and «Satu akar» (16 word families from one root). Each part has notes (what the affix does, its contrasts), the meN- sound-change table on meN-, and its words with root and meaning; a round is eight questions from the part's kinds: spelling (root + affix, three wrong spellings), root, meaning, pick the word, sort (ter-: «the most» or «by accident»; -kan: for someone, make it so, a meN-…-kan verb), meN- or di- in a sentence (18 sentences, third-person doers only, Tatabahasa Dewan: no «oleh saya»), and pick from a family. Every word is a live ledger row; `src/core/imbuhan-words.ts` holds each one's ID and whole Meaning (EN, JA) and the test checks it against the ledger, so regenerate it if a row's Meaning changes. Spellings come from `nasal()` / `berOf()`, and the test checks the rules give every listed form. Wrong spellings come from the same rules, are never live ledger words or known real words (`REAL_LOOKALIKES`: menari, penyakit and the like), are crossed out once answered and never spoken. No new ledger rows. Guard `tests/unit/imbuhan.test.ts`; screens in `tests/e2e/lanjut.cjs`.
- Kata Majmuk (`#/lanjut/majmuk[/<set>]`, data `src/core/majmuk.ts`, view `src/views/lanjut-majmuk.ts`; Sam, 22 Dec 2026: «Also build a kata majmuk lesson with a thorough coverage for common ones»): 62 common compound words in seven sets (rumah 8, bandar 10, barang 10, orang 8, alam 8, kerja 8, rapat 10; `rapat` holds the compounds written as one word, each with the two words it was built from) and an eighth set `eja`, the spelling rules (Tatabahasa Dewan): apart or joined, affixes (prefix alone apart, prefix and suffix together joined, a joined word as any word) and doubling (first word only; a joined word whole; none after banyak, semua, a number). Cards: compound, its parts, meaning (card-gloss rule), example with en/ja, note. Word rounds: eight questions (meaning with distractors that share a word, pick, fill the sentence, missing last word; the joined set asks the spacing instead). Spelling rounds: three spacing (`JARAK_ITEMS`, made from every compound's own example), three affix and two doubling items (`EJA_ITEMS`); `spellings()` gives the forms the rules allow and the test checks every answer against it and every slip against it. Rounds through `freshRound`, misses through `followUp`. On the concept ladders since 23 Dec 2026 (Sam left the call to Claude: «2 is your call»; rule 10, Journal row), all ms B1: `eja` and `rapat` on ms-affixes, `bandar` and `rumah` on place-direction, `orang` on greetings-self; `pointers.mjs` and `concepts-check` check the set; the trainer's screen has no «See the whole ladder» link yet. Ledger: 34 new rows, written to the sheet first and read back (22 Dec), Draft, «KD4 check» open, place «Lanjutan · Kata majmuk (<set name>)»: L-2426 to L-2451 (senses S-2867 to S-2892, links R-3456 to R-3481) and L-2455 to L-2463 (S-2902 to S-2910, R-3547 to R-3555). The first write was L-2417 to L-2451; the simpulan bahasa batch of the same day then wrote its nine idioms over L-2417 to L-2425 in the sheet, so those nine compounds (bilik tidur, mesin basuh, kipas angin, anak tangga, balai polis, kedai makan, kaki lima, jam tangan, alat tulis) were added again as L-2455 to L-2463, and L-2437 «mata air» was retired as a duplicate of that batch's L-2419 (whose «a spring» part the card uses). 28 compounds use existing rows. Words in the sentences are checked as Tahap 3 (`tools/tahap3-words.mjs`). Guard `tests/unit/majmuk.test.ts`; screens `tests/e2e/majmuk.cjs` (in the e2e workflow; screenshots `docs/majmuk/` locally). For Sam: a native read of the sentences and the KD4 check of the 34 rows.

## Tahap 3 (`#/tahap3`, 22 Dec 2026)

Sam asked for it (22 Dec 2026: «please go ahead and develop everything», the Malay Stage 3 offered in the teaching-apps channel). A home tile «🎓 Tahap 3» opens a hub of six units (`src/views/tahap3.ts`); it opens with Lanjutan at chapter 17 (`TAHAP3_CHAPTER = LANJUT_CHAPTER`, `tahap3Open = lanjutOpen`), and a teacher's device sees it at once. Practice only: nothing is written (no record, no mistake log, no review schedule). B1, after Lanjutan; aimed at the reading and writing of SKBMW-style exams (formal register, letters, notices, news, opinion pieces).

- Content: `content/tahap3/bNN.json` (one file per unit, loaded by `src/core/tahap3.ts`): `words` (ten cards: ledger Malay, the row's Meaning by the card-gloss rule, an example that contains the word, an optional note), `passage` (the Bacaan format of `src/core/bacaan.ts`, `chapter` = the unit number, `ask: 5`) and `laras` (spoken sentence, its spoken words, the formal version, two wrong «formal» versions that each keep something spoken). Units: 1 Di pejabat, 2 Emel dan surat rasmi, 3 Berita dan amaran, 4 Di klinik, 5 Masyarakat dan perayaan, 6 Pendapat dan perbincangan.
- Routes: `#/tahap3`, `#/tahap3/<n>`, `#/tahap3/<n>/kata` (cards, then `wordRound`: meaning, pick, fill the sentence), `#/tahap3/<n>/bacaan` (`renderPassage()` from `src/views/bacaan.ts`, the Bacaan screen made reusable: back route and fresh-round key are arguments), `#/tahap3/<n>/laras` (pairs, then `larasRound`: formal version or spot the spoken word). Rounds through `freshRound` / `freshPick`.
- Ledger: 52 rows L-2365 to L-2416 (senses S-2806 to S-2857, links R-3395 to R-3446), written to the sheet first and read back (22 Dec), Draft, «KD4 check» open, Japanese pending, place «Tahap 3 · Bab N (<title>)» for card words and «…, in the text» for 11 words the texts need (sumber manusia, jalan raya, televisyen, takde, cedera, udang, contoh, kitorang, bawak, hal, jimat). Nine card words use the Level Check rows of the same day (jabatan, bahawa, menurut, sukacita, tersebut, tuan, kerajaan, menyokong, sesetengah) and eleven reuse older rows no chapter teaches (laporan, kerjasama, cuti tahunan, bertanggungjawab, segera, pihak, dijangka, pemeriksaan, pada pendapat saya, kesimpulannya, plus the Level Check ones). A card word may not have a «ChN» place (the test checks).
- Word check: `tools/tahap3-words.mjs` (`wordIndex`, `unknownWords`): every word of every Tahap 3 Malay string is a live ledger form (multi-word forms matched first), a proper noun (`malay-proper-nouns.json` plus the test's `PLACES`), a number, or a standard affixed form of a live one-word root built with the Imbuhan rules (meN-/peN- sound changes, ber-, di-, ter-, ke-…-an, per-…-an, -kan, -i, -an, -nya, -lah, -kah, X-X). The stage checker is not used: Tahap 3 comes after every chapter. «minggu depan» is allowed (nombor's Indonesian list flags «minggu» for day names; the test keeps «hari Minggu» banned).
- Guard `tests/unit/tahap3.test.ts` (cards against the ledger, every word accounted for, passages' shape and builds, register items, rounds, interface strings). Screen test `tests/e2e/tahap3.cjs` (in the e2e workflow; screenshots `docs/tahap3/` locally). Japanese drafts (`ja_review: pending`).
- On the concept ladders (Sam, 22 Dec 2026: «Add to ladders»; Journal row): `#/tahap3/<unit>/laras` for all six units on register ms B1 (the rung was a GAP), `#/tahap3/1` on time-dates, `#/tahap3/2` on requests-politeness and passive, `#/tahap3/3` on passive, `#/tahap3/6` on linking, all ms B1. `src/core/pointers.mjs` resolves `tahap3[/<unit>[/kata|bacaan|laras]]` against `content/tahap3/b*.json`; a line reads «🎓 Tahap 3 · Bab N · <title> · <part>»; the hub carries «See the whole ladder». The router-case scan in `tools/concepts-check.mjs` now takes a digit after the first letter (`tahap3`).
- Not done (for Sam): Guru links; a print export; a native read of the Malay passages and register pairs; the KD4 check of the 52 rows.

## Rules (`content/rules/`)

Kata-Kata maintains the shared stage rules since 30 Nov 2026 (Sam: Cikgu Sensai is frozen and archived; its Python checker is retired). `SOURCE.json` says
"maintained here" and records the origin (Cikgu Sensai `7e436f3`; its files at `d612d1d` were byte-identical when this repo took over).

- Four files: `stage-rules.json` (rules), `stage-rules-fixtures.json` (cases), `malay-roots.json` (Sam's look-alike roots, equal to `lookalike_roots.sam_local`),
  `malay-proper-nouns.json`. Edit them here. A rule change needs Sam's approval, a fixture for it (standard passes, the failing case fails) and a line in `sources`
  of `stage-rules.json`; never edit a rule to make content pass. There is no hash lock: the check is the fixtures plus the ledger check below.
- `tests/unit/stage-rules.test.ts` runs every fixture (226 on 10 Dec 2026; the test asserts the count, so change it when you add cases) and checks the rule data
  against the ledger with `ruleProblems()` in `tools/stage-rules.mjs`, which `npm run content:check` also runs: each whole word is the first ledger row of its form at
  the chapter the rule says (`whole_words`); each `ter_superlatives` form is a chapter 6 whole word, has no live ledger row, or has only «Ch6 (extension)» rows
  («terbaru» L-1779, «tertinggi» L-1780); `malay-roots.json` equals `lookalike_roots.sam_local`.
- Register pairs may carry `except`: phrases removed before the spoken form is looked for («mak cik», the title in L-0035, for «mak»). The spoken label counts only
  for the whole word (a note saying "spoken" about «makan» does not label «mak»).
- `affix_senses` (9 and 10 Dec 2026, Sam, Journal 340 and 342) replaces the `se- comparison` and `se- + classifier` gates: se- counter 8, ter- superlative 16, ter- accident 16 (equal to its gate in `affix_gates`, checked by `ruleProblems`), se- equative and se- + time noun `null` (not taught). `ledger_rows_and_chapters` rule 1 is the refined whole-word rule. To open a sense later, set its `chapter` (Sam's approval, a fixture, a `sources` line).
- Casual pairs from chapter 17 (30 Nov 2026): kasihan / kesian, semakin / makin, emak / mak, mengantuk / ngantuk (standard first, spoken marked). Their ledger rows are
  Ch17 (extension) (L-2028 to L-2034, L-0768); the ⚡ 17 pack teaches each standard card before its spoken card.
- Held for the end-of-project review (not decided): «takkan» (its pair exists; the -kan shape test still needs a ledger row to pass it in core content) and «kira-kira».
- Rules history before 30 Nov 2026 lives in Cikgu Sensai's frozen repository (`HANDOFF.md`, `docs/STAGE-2-*`) and this repo's CHANGELOG.

## Open items

See [STAGE-2-c11-c18-report.md](STAGE-2-c11-c18-report.md) sections 4 to 6 (what is unverified, Sam's questions, the native-read
list, the Cikgu Sensai snapshot refresh), [STAGE-2-c10-report.md](STAGE-2-c10-report.md) sections 4 to 6 and
[CLEANUP-2026-11-12.md](CLEANUP-2026-11-12.md) "Not done".
