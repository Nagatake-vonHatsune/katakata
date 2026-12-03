# Guru chapters 14 to 18 and Stage 2: port notes (3 Dec 2026)

Chapters 14 to 18 of Cikgu Sensai and its Stage 2 review, tests A and B, scripts, administration sheet and record (`suite/ms_c14.py` to `ms_c18*.py`, `suite/stage2.py`, `stage2_test_a.py`, `stage2_test_b.py`
and the chapter packs in `suite/fast.py`; main `53c89c9`, read only, Sam's authorisation) are ported into `content/guru/ms/c14.json` to `c18.json` and `stage2.json`. **With this, all 18 chapters and both stages
are in Guru; the migration is complete.** Part A (chapters 10 to 12) is the first commit of the branch. Everything passes `npm run check` with every stage-rule check blocking, and the seven e2e scripts of HANDOFF "Checks" pass.

## Part A: two fixes (commit 24d6df9)

1. c11 and c12: where the text said «terima» "is not taught on its own", it now says it is a ⚡ extension card (ms-x09-001), not a class card.
2. c10 10B test: the reading item that used «kakak» (no row at or before chapter 10) now uses «adik» (ledger row in chapter 1 or earlier), the same point and the same key. «kakak» still appears in c10 drills item 9 and
   conversation 1 (changed, line 5); the ledger (L-0034) gives it a chapter 1 row, so the check passes. List for Claude only if that placement is wrong.

## Structural changes (this is a pull request, AGENTS.md rule 2)

1. **A review chapter.** `guru.schema.json` and `guru-check.mjs`: a chapter may have `kind: "review"`, `stage: "stage2"` and a `review_pack` {frames, lines, cards} that must equal the Kata-Kata chapter 18 pack (6 frames,
   22 scenario lines, 20 Sedia Kelas cards). Its teaching sections (grammar, examples, drills, conversations, listening, reading, tasks, culture, tests) are then optional; it has review sheets (`review-18a`, `review-18b`,
   `review-18e`), an opener, a plan with blocks A to E and a fast pack. Plan steps in blocks C and D carry `stage` and `stage_section` (a link to the Stage 2 test tab).
2. **Stage 2.** `guru-stage.schema.json`: `review_chapter` (names c18 and its three sheets; checked both ways), `compulsory_kinds` (request, chapter 12, 2 items; mishap, chapter 16, 2 items), `record.hours` and
   `record.carry_forward`. Stage 2 has no review component of its own (the review is chapter 18).
3. **Checker.** `tools/guru-check.mjs`: the stage checks for marks (20 per section, 80), item-map, compulsory pairs, parallel versions and hours (67 blocks = 50.25 hours: 55 teaching, 3 review, 4 writing, 5 chapter 18).
4. **Engine and view.** `src/core/guru.ts` (optional sections, `kind`, `stage`, `review_pack`, `GStep.stage`, `GStageItem.frames` and compulsory kinds), `src/views/guru.ts` (the review tab, the review pack, the
   «Ulang kaji peringkat» link, Stage 2 after chapter 18).
5. **i18n** (new Malay labels, below), **mentions** (22 entries with sources), **tests** (counts for 14 to 17, writing and review blocks, c18, the four register pairs, Stage 2; e2e: 20 list entries, Stage 2 after
   chapter 18, screenshots 07 to 09).
6. Content: `c14.json` to `c18.json`, `stage2.json`. c14 and c16 have a writing block (W, 45), c15 a review block (R, 45).

No file in `content/rules/` was touched.

### Chunk sizes (vite build, minified / gzip)

| File | kB | gzip kB |
| --- | --- | --- |
| c14 | 92.64 | 25.22 |
| c15 | 87.70 | 25.11 |
| c16 | 91.38 | 26.23 |
| c17 | 85.61 | 24.67 |
| c18 | 56.97 | 18.66 |
| stage2 | 77.54 | 20.11 |
| main-*.js | 157.39 | 47.07 |

The largest Guru chunk is still c12 (154 kB). `progressreport-*.js` (content packs and i18n) is 943.43 / 226.08, against 940.31 / 225.29 before (+3.1 kB: the new i18n labels); its over-500 kB warning is not new. Main bundle before this PR: 155.33 / 46.58.

## How chapters 14 to 18 were ported

By `docs/guru-c10-c13-port.md`: `tools/guru/dump_cikgu.py` dumped each unit; a scratch converter (not committed) turned the dump into the Guru format; each file was then checked by `guru-check.mjs`, and every pattern
note, example and en/ja pair was read. Kata-Kata wins on every difference. Blocks add up to 45 minutes and the plan time wins over a component time. "Before class" lines no longer quote the Sedia Kelas card count.
Chapter 17 uses none of the four register-pair words (kesian, makin, mak, ngantuk; they are ⚡ extension words); the unit test asserts they are absent and that a bare spoken form would fail the check.

## Counts, Cikgu Sensai against the port

Cikgu counts come from independent regexes over the raw dump (`counts.py`), the port counts from `guruCounts`.

| Chapter | Plan blocks / steps | Points | Notes / QA | Examples | Drills / items | Conv. turns / changed | Listening lines / questions | Reading questions | Writing | Review | Task cards | Test items | Fast core words |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| c14 Cikgu | 5 / 22 | 8 | 5 / 30 | 71 | 8 / 73 | 15 / 10 | 1 comp. / 9 | 8 | 1 block | 0 | 2 | 21 | n/a |
| c14 port | 5 / 22 | 8 | 5 / 30 | 71 | 8 / 72 | 15 / 10 | 12 lines / 9 | 8 | 1 block, 2 tasks | 0 | 2 | 21 | 29 |
| c15 Cikgu | 5 / 22 | 8 | 5 / 30 | 60 | 8 / 73 | 16 / 10 | 1 comp. / 9 | 8 | 0 | 1 block | 2 | 21 | n/a |
| c15 port | 5 / 22 | 8 | 5 / 30 | 60 | 8 / 72 | 16 / 10 | 13 lines / 9 | 8 | 1 task (inside the review block's sheet) | 1 block | 2 | 21 | 23 |
| c16 Cikgu | 5 / 22 | 8 | 5 / 30 | 70 | 8 / 73 | 11 / 10 | 1 comp. / 7 | 7 | 1 block | 0 | 2 | 21 | n/a |
| c16 port | 5 / 22 | 8 | 5 / 30 | 70 | 8 / 72 | 11 / 10 | 12 lines / 7 | 7 | 1 block, 2 tasks | 0 | 2 | 21 | 27 |
| c17 Cikgu | 5 / 22 | 8 | 5 / 30 | 72 | 8 / 73 | 16 / 10 | 1 comp. / 8 | 7 | 0 | 0 | 2 | 21 | n/a |
| c17 port | 5 / 22 | 8 | 5 / 30 | 72 | 8 / 72 | 16 / 10 | 14 lines / 8 | 7 | 1 task | 0 | 2 | 21 | 25 |

Differences in the counts, all counting rules and not content: (a) the drill "Frame:" line is not a drill item (72 against 73 in the raw count); (b) Cikgu's gap count is the number of `___` runs
(36, 36, 30, 30), the port counts gapped turns (6, 6, 5, 5); (c) the c15 task count is from the sheet's "Your turn" item.

**Chapter 18 (review chapter).** Cikgu: the teaching plan plus four task components (18A, 18B, 18E and the review chapter's own listing). Port: the plan with blocks A to E (19 steps), three review sheets (18A, 18B, 18E),
`review_pack` 6 frames / 22 lines / 20 cards equal to Kata-Kata's c18 pack, fast pack `core` = the 20 Sedia Kelas cards. Cikgu has no grammar point for chapter 18, and neither has Kata-Kata (no ms-c18-g01).

**Stage 2.** Cikgu: versions A and B, four papers each (listening 12 min, reading 15, writing 18, speaking 7; 20 marks each, 80 per version), 27 items per version (54 in all), the administration sheet and
the record (67 blocks, 50.25 hours). Port: the same, in `katakata.guru.stage/1`; the item counts and marks are asserted by the unit tests and the checker's item-map check.

## Frame links (checked by content, not by number)

Every note, example and fast-pattern frame link was read against the frame's sentence.

- Note-level frames match by content in c14 to c17.
- **Nearest frame, not an exact match** (Kata-Kata has no frame of its own for the sentence, so the note links the closest one): c14 patterns whose second example has no frame; c15, c16 and c17 variants; c16 pattern 5
  second example (f05).
- **c18 18B key line:** the line «Ada kebocoran di siling, jadi kotak itu basah.» is linked to c16-f03, which has no ter- verb. The link is by scene, not by the ter- point; Claude may want to relink or reword.
- A programmatic check of 108 frame sentences gave 43 heuristic mismatches. All but the c16-f03 case are inserted words, alternative slots or different nouns, not wrong links.
- c18: the 18A model equals the 22 scenario lines s01 to s22 word for word (22 of 22). Speaker names follow Kata-Kata («Cik» Mei Ling, «Puan» Aini).

## Japanese pairs

696 new `{en, ja}` pairs scanned: no `ja` lacks Japanese; Japanese appears in `en` only in the Japanese-comparison `contrast` notes and two `explain` fields, where it is quoted on purpose. Span and number mismatches
between the pair halves are cosmetic (names, IDs and counts in repeated lines; Japanese summary lines). A sample of 14 pairs was read for meaning. Japanese stays a draft (`ja_review: "pending"`).
Drafts new in this port: the Japanese for the c18 block goals A to E, the Stage 2 goal and the pass-mark status. A Japanese-only line that closes a section in the writing and review blocks is attached as the `ja` of the
section's first line.

## Kata-Kata against Cikgu Sensai (Kata-Kata wins)

- c17 examples group 4 item 9: Kata-Kata has «Saya sudah makan.» with the label "spoken: «dah»"; Cikgu had «Saya dah makan.».
- c18 `fast.core`: the 20 Kata-Kata Sedia Kelas cards. **Cikgu-only words (9):** juruteknik, walaupun, mendaftar, sudi, bertolak, berwarna, terlupa, tangguhkan, simpankan.
  **Kata-Kata-only words (9):** dompet, temu janji, membaiki, pondok pengawal, mesti, sayangnya, bekerja, jemputan, membaca. No ledger row was added.
- Cikgu has no separate Stage 2 review component: the review is 18A, 18B and 18E in chapter 18, so `stage2.json` has no `review` of its own and names c18 through `review_chapter`.
- The 18D steps (0 to 3 set up, 3 to 45 speaking, six learners at about 7 minutes) are built here from Cikgu's administration text.
- Stage 2 `title` is "Stage 2 · A2 test". The pass-mark status adds the Kata-Kata sentence "teacher guidance, not a gate" (Sam, 30 Nov 2026).
- Item chapters in A-W1 and B-W1 include chapters 3 and 4 (outside the stage), as in Cikgu's map.

## Words and things for Claude and Sam

- No new ledger rows. The Cikgu-only c18 words above are not in Kata-Kata's chapter 18 cards; none is used in the Guru text.
- «kakak» in c10 drills item 9 and conversation 1 (see Part A).
- The Stage 2 text cites "charter section 7" and "Sam's decision A1 / A2 / A3" (13 Nov 2026); Claude to confirm the references against `docs/stage-2-decisions.md`.
- The nearest-frame cases and the c16-f03 link above.

## Culture notes: dated, legal or statistical claims, with their source lines

None of the four culture notes (c14 to c17; the review chapter 18 has none) contains a date, a law or a statistic. They hold four general-knowledge sentences about working life, each labelled "general knowledge,
not source-checked" in the text itself. Source lines are the `sources` entries of each note (the Kata-Kata card notes, the scenario lines, and the plan or Sam's decision of 13 Nov 2026). Claude may verify or soften them.

## New Malay labels

`guru.stage_sec.test` changed to «Ujian {cefr}»; `guru.stage_covers_review_chapter`; `guru.stage_review_link` («Ulang kaji peringkat: bab {n}»); `guru.stage_compulsory_kinds`, `guru.stage_compulsory_request`,
`guru.stage_compulsory_mishap` («pasangan wajib: permintaan / masalah (bab {n})»); `guru.stage_btn.test` («Ujian peringkat»), `.sheet` («Helaian pentadbiran»), `.record` («Rekod»); `guru.review_pack`
(«Pek ulang kaji Kata-Kata»), `guru.review_pack_frames` («Ayat»), `guru.review_pack_cards` («Kad ulang kaji Sedia Kelas ({n})»), `guru.review_pack_lines`; `guru.stage_open` («Ujian peringkat: {title}»);
`guru.stage_frames` («Corak: {f}»). en and ja added for each.

## Checks

`npm run check` and `node tests/e2e/{smoke,fun,nombor,stretch,teacher,cards,guru}.cjs` against `vite preview --port 4173`: results in the pull request. Only the three new screenshots
(`docs/guru/phone-07-c18-plan.png`, `phone-08-stage2-test.png`, `phone-09-c18-review.png`) are committed; regenerated screenshots of unchanged screens were reverted.
