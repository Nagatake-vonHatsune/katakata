# Final polish: Sam's native review (first batch) and two teacher-mode answers (report)

**28 Nov 2026 · Claude.** Brief: apply Sam's first batch of native-review fixes, add the review tooling, and apply his teacher-mode answers of 18 Nov. Only this repo was edited; the Google Sheet was read, never written.

`main` was at `3388527` at the start and did not move during the session (fetched before the work and again before the push; nothing to rebase).

## Summary

- **Review:** one Fix note in the sheet (row 14), applied: ⚡ 1's right reply no longer says «Jaga diri». The «Selamat jalan» English is fixed in the frame (row 28) and the matching line (row 18). Nothing else was changed.
- **Tool:** `npm run review:fixes -- <csv>` prints each Fix note beside the source file and key of its string.
- **Teacher mode:** chapter dialogues have reply steps in class, built the same way as the app's; "All chapter words" is a class activity next to Words.
- **Tests:** unit 240 to 261; e2e teacher 61 to 113; every other suite unchanged and passing. Build passes; guard at 0 flags.

## 1. Hashes

| Step | Commit |
| --- | --- |
| Review batch 1 (⚡ 1 fixes, re-exported CSV, before and after screenshots) | `d8644bc` |
| `npm run review:fixes` | `cc7438f` |
| cards e2e: seeded `Math.random` (see section 6) | `4bafab0` |
| Teacher mode: reply steps for chapter dialogues, "All chapter words" | `aa0f4f6` |
| Docs and screenshots (guide, HANDOFF, README, CHANGELOG) | `7352094` |
| **Final `main`** | the commit that adds this report (its parent is `7352094`) |

Every commit was made after `npm run check` and the e2e suites passed on that tree.

## 2. Review fixes applied

The sheet (`13xBQlK39JJZvQTFZqoGIT77aaghaFLL8OoC253_hdck`, tab Review, read as of 28 Nov) has the same 635 rows, in the same order, as `docs/review/stretch-lines.csv`: every ID, Malay and English cell matched before any change. Sheet rows are CSV rows (header = row 1).

| Row | ID | Before | After |
| ---: | --- | --- | --- |
| 14 (Fix note: "Drop 'jaga diri'") | ms-x01-d09, right reply | «Baik. Terima kasih, Cik Mei Ling. Jaga diri.» / All right. Thank you, Ms Mei Ling. Take care. | «Baik. Terima kasih, Cik Mei Ling.» / All right. Thank you, Ms Mei Ling. |
| 28 (gloss fix, from the brief) | ms-x01-f03, frame | Goodbye, Ms Mei Ling (you are leaving). Take care on the way! | Goodbye, Ms Mei Ling (said to her as she leaves). Take care on the way! |
| 18 (consistency with row 28) | ms-x01-d11, right reply | Goodbye, Ms Mei Ling. Take care on the way! | Goodbye, Ms Mei Ling (said to her as she leaves). Take care on the way! |

- **Row 14's wrong replies** (rows 15 and 16) are kept as they are: «Baik. Selamat datang, Cik Mei Ling.» (welcome instead of thanks) and «Selamat pagi, Cik Mei Ling. Apa khabar?» (a morning greeting, as she leaves). Both still contrast with the shortened right reply, and a unit test pins them.
- **Rows 18 and 19 (ms-x01-d11 and its wrong reply):** the right reply now carries the same parenthetical as the frame. The wrong reply «Selamat tinggal, Cik Mei Ling. Hati-hati!» already read "(said by the one who leaves)", which agrees with it, so it is unchanged. Row 20 is untouched.
- **Parallel not touched:** ms-x01-d12 (row 21, Mei Ling's «Selamat tinggal!») has the reverse pattern, and its wrong reply (row 22) reads "(said to the one who leaves)" while the right reply has no parenthetical. It was outside the brief; say if you want the same parenthetical on the right reply.
- **Other ⚡ lines that use «Jaga diri» (not changed):** one, row 32, ms-x01-f05, the frame «Selamat malam, Pak cik. Jaga diri, ya!» / Good night, uncle. Take care of yourself! A unit test pins that this is the only one. Outside the ⚡ strings: the ⚡ 12 card note for «jaga» (ms-x12-012) mentions «Jaga diri» (Ch1) = Take care, and chapter 1 itself uses it.
- **CSV:** re-exported with `python3 -I tools/export_stretch_review.py` after rebuilding ⚡ 1 (`python3 -I tools/build_stretch.py 1`): 635 rows, same order, three lines differ from before (rows 14, 18, 28). **The sheet still shows the old text in those three rows;** the tool marks such rows "sheet is out of date", so a later export is not applied twice.

## 3. `npm run review:fixes`

```
npm run review:fixes -- <csv export of the Review tab> [--pending]
```

Reads a CSV export of the sheet (header chapter, type, id, speaker, Malay, English, OK, Fix; BOM, CRLF or LF, OK as TRUE / FALSE all fine) and prints a summary and each row with a Fix note: the sheet row number, ID, type, the note, the Malay and English as the sheet has them, the **source file and key** (`content/source/stretch/x01.json  lines[8].ms`, with the English key beside it), the built pack and key, and the rebuild command. `--pending` also lists the rows with no tick and no note, as ranges. Source: `tools/review-fixes.mjs`.

Example, run on the real sheet as read today (before my edits to the CSV):

```
635 rows: 82 ticked, 1 with a Fix note, 552 with neither

row 14  ms-x01-d09  (reply (right))
  Fix:     Drop 'jaga diri'
  source:  content/source/stretch/x01.json  lines[8].ms  (English: lines[8].en)
  built:   content/ms/stretch/x01.json  scenario.lines[8].ms  (then python3 -I tools/build_stretch.py 1)
```

Workflow for the next batch is in HANDOFF: export the Review tab as CSV, run the tool, edit the source, rebuild, re-export, add a unit test. Unit tests (`tests/unit/review-fixes.test.ts`, 8) cover the CSV parser, the locator for every one of the 635 rows (the located string equals the CSV's Malay and English), the stale-row marker, `--pending`, and running the command.

## 4. Rows for Sam (not changed beyond the gloss fix above)

The sheet at the time of reading had no tick and no note on these rows. **Row 89 is ticked in the sheet now** (ms-x03-d12#w2), so it is not on this list; your message listed it as unreviewed, so check it is as you want.

| Row | ID | Text | Why it is open |
| ---: | --- | --- | --- |
| 18 | ms-x01-d11 | «Selamat jalan, Cik Mei Ling. Hati-hati!» / Goodbye, Ms Mei Ling (said to her as she leaves). Take care on the way! | English changed (section 2); needs your tick |
| 19 | ms-x01-d11#w1 | «Selamat tinggal, Cik Mei Ling. Hati-hati!» / Goodbye, Ms Mei Ling (said by the one who leaves). Take care! | not reviewed; reads consistently with row 18 |
| 28 | ms-x01-f03 | «Selamat jalan, Cik Mei Ling. Hati-hati!» / Goodbye, Ms Mei Ling (said to her as she leaves). Take care on the way! | English changed (section 2); needs your tick |
| 71 | ms-x03-d02#w2 | «Tidak. Saya tarik duit dulu.» / No. I'll withdraw some money first. | not reviewed |
| 80 | ms-x03-d07 | Juruwang: «Ada tawaran, Encik. Pakej ini cuma enam puluh ringgit untuk dua kilogram.» / There's a deal. This package is only sixty ringgit for two kilograms. | not reviewed |
| 90 to 636 | ms-x03-d13 to ms-x18-f06#d1 | everything after row 89 (547 rows: rest of ⚡ 3, ⚡ 4 to ⚡ 18) | not yet reviewed |

(Row 20, ms-x01-d11#w2, is ticked and unchanged.)

## 5. Teacher mode (Sam's answers of 18 Nov)

| Answer | Done |
| --- | --- |
| 1. Chapter dialogues get reply steps in class, as the app does (wrong replies are other lines of the same dialogue) | In a class run of a chapter's Dialogue, the first line opens the scene and every later line is a reply step: three numbered options (the right line and two other lines of the same dialogue), the class calls one out, the number key marks it, Next (or R) reveals the right one and adds the line to the scene, Next again moves on. The picker of wrong replies was moved out of the learner's `replyOptions` into `otherLineReplies` (`src/core/session.ts`), so the app and the class use one rule: by the same speaker where possible, never the prompt, never a line with the same text. Slide count is still the line count (the launcher shows the same number). Options are fixed when the slides are built, so Back shows the same options. Class runs still write nothing (the reply slide only marks the chosen option). ⚡ dialogues are unchanged. |
| 4. "All chapter words" as a class activity | New activity `allwords`, right after Words in the launcher: one word slide per card of the chapter's own pack (`ch.cards`, in pack order; chapter 1 has 44 against 26 Sedia Kelas words, chapter 4 has 71 against 26). Chapter 18 has no cards of its own, so it is not offered there. Labels: en "All chapter words", ja 「この課の全単語」, ms «Semua kata bab» (ja and ms are drafts). Words (the Sedia Kelas list) is unchanged. |
| 2, 3, 5, 6, 7 | Kept as built: translations hidden by default, Next reveals first, a slot update merges (after an auto-save), display settings follow the device, manifest orientation `any`. The Teacher Desk stays in English (the report's question 10 is not acted on). |

Guide updated (`docs/teacher-guide.md`: the chapter dialogue now works like the ⚡ one; "All chapter words" in the words tip).

## 6. Tests

| | Before (`3388527`) | After |
| --- | ---: | ---: |
| Build | pass | pass |
| Unit tests | 240 | 261 (+4 review fixes in `stretch.test.ts`, +8 `review-fixes.test.ts`, +9 teacher: chapter reply steps 5, All chapter words 4; one old assertion, "chapter dialogues are all plain lines", now says the first line is plain) |
| Affix guard | 0 flags | 0 flags (34 derivations; Stage 1 findings that do not block: 8 register, 5 ledger gap, as before) |
| e2e smoke | pass | pass |
| e2e fun | 11 | 11 |
| e2e nombor | 16 | 16 |
| e2e stretch | 116 | 116 |
| e2e teacher | 61 | 113 (the chapter 4 dialogue is now walked as ten steps: a reply step, a number key, a reveal, three replies that are all lines of the dialogue, the right one is the dialogue's own line; "All chapter words" in the launcher in Japanese and English, and walked to its end; the launcher and reply screenshots) |
| e2e cards | 26 | 26 |

Command: `npm run check && node tests/e2e/smoke.cjs && node tests/e2e/fun.cjs && node tests/e2e/nombor.cjs && node tests/e2e/stretch.cjs && node tests/e2e/teacher.cjs && node tests/e2e/cards.cjs` against `vite preview --port 4173`. Counts are the number of `ok:` lines (smoke prints none; it exits 0).

Notes:

- **A flaky check was fixed.** `tests/e2e/cards.cjs` failed once in a full run ("the round counted for Aiko (1 mistakes logged)"): its `playRound` clicks the first option of a shuffled list, so the number of wrong answers was luck. It passed on rerun (six more runs, 26 of 26). Commit `4bafab0` seeds `Math.random` in that suite, as fun, nombor and stretch already do. No other suite changed behaviour.
- `tests/e2e/bridge.cjs` (a cross-app test against Hanashishou on port 4179) was not run: it needs the other app, and it is not in the documented check command. It fails here with `ERR_CONNECTION_REFUSED` before and after.
- Running the e2e suites rewrites the older screenshots in `docs/nombor-masa`, `docs/stretch-stage` and `docs/teacher-mode` (this machine's renderer gives different bytes). I sent those to a scratch folder and did not commit them; only the new screenshots below are in the repo.

## 7. Screenshots (`docs/final-polish/`)

- ⚡ 1 reply step, phone (Pixel 7, English), before and after row 14: [before](final-polish/x01-d09-reply-before.png) (options «Baik. Terima kasih, Cik Mei Ling. Jaga diri.» / «Baik. Selamat datang, Cik Mei Ling.» / «Selamat pagi, Cik Mei Ling. Apa khabar?») and [after](final-polish/x01-d09-reply-after.png) (the same step with «Baik. Terima kasih, Cik Mei Ling.»). Made by `tests/e2e/shots-final-polish.cjs` (`SHOT_NAME=before|after`).
- A chapter dialogue reply step in class view, 1280×720: [the class calls out reply 2 (before the reveal)](final-polish/1280x720-chapter-dialogue-reply-step.png) and [revealed](final-polish/1280x720-chapter-dialogue-reply-revealed.png) (chapter 4, line 4 of 10).
- The launcher with "All chapter words", 1280×720: [chapter 4 selected](final-polish/1280x720-launcher-all-chapter-words.png) (Words 26, All chapter words 71, Frames 7, Dialogue 10, ⚡ activities, Cari Benda 8, Laju! 75). The last two sets are written by `tests/e2e/teacher.cjs` (section 4).

## 8. Questions for Sam

1. Row 89 shows as ticked in the sheet today; your note listed it as unreviewed. Intended?
2. ms-x01-d12 (row 21): give the right reply the same "(said by the one who leaves)" parenthetical as its wrong reply (and as rows 18 and 28 now have)? Left alone.
3. Rows 18, 19 and 28 are changed or tied to a change: please tick them once you have read them. The sheet's rows 14, 18 and 28 still carry the old English until the sheet is refreshed from the CSV.
4. Chapter dialogues in class now have 7 to 21 reply steps per chapter (7 to 12 in chapters 1 to 9, 14 to 21 from chapter 10), one per line after the first, the same as in the app. If a long dialogue is too much for a class, say so and I can offer a "first N lines" option.
5. Still open from earlier reports: the ledger cells `Ledger!D1865` and `D1898` (the «tetapkan» and «letupkan» Japanese), and the native reading of rows 90 to 636.
