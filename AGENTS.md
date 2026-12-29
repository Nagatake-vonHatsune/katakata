# Working on Kata-Kata (for Claude, Sonnet and other agents)

1. **Read [docs/HANDOFF.md](docs/HANDOFF.md) first.** It holds the current state, the checks to run and the open items. Then the
   README. Update HANDOFF.md at the end of a session that changes anything.
2. **Structural changes go on a branch with a pull request.** Structural means the format (a JSON schema, the pack or Guru
   file shape, the ledger snapshot's columns), the engine (anything under `src/`, `tools/`, the build or the tests) or the
   routes (`#/…`). Do not merge your own pull request; Sam merges.
3. **Content-only changes may go straight to `main`**: fixing a card, a note, a frame, a Japanese draft or an existing Guru
   string, with `npm run check` passing. A change that needs a new ledger row is not content-only (see 6).
4. **New chapter material goes through a pull request so Claude can review it.** That covers a new Kelas or Dunia pack, a new ⚡
   stage, and every new or newly ported Guru chapter (`content/guru/ms/cNN.json`, [docs/guru-template.md](docs/guru-template.md)).
5. **The shared stage rules in `content/rules/` change only with Sam's approval and a fixture.** The rules are the Malay
   affix gates, register pairs, disallowed forms and the rest that every pack and Guru file is checked against. Cikgu Sensai is
   frozen (30 Nov 2026), so Kata-Kata now holds them: a change needs Sam's approval (written down in HANDOFF.md), a new or
   changed case in `content/rules/stage-rules-fixtures.json` that shows it, a line in `sources` of `stage-rules.json`, and
   `npm run check` passing (there is no hash lock). Never edit a rule to make content pass: change the content.
6. **No new ledger rows without Sam.** If a word you need has no ledger row, or its row is placed in a later chapter, rewrite the
   line or list the word for Sam (and Claude) in your report. The ledger sheet is Sam's.
7. **Malay is Malaysian standard as in Kamus Dewan, never Indonesian.** Standard forms first, spoken forms marked. Japanese is a
   draft until a native speaker has reviewed it (`ja_review: "pending"`). A draft is still open to students: never lock a course or a
   chapter behind teacher mode (Sam, 29 Dec 2026: «no need teacher mode lock let it be open keep this as a standing rule»).
8. **Before you push:** `npm run check`, then the e2e scripts listed in HANDOFF.md ("Checks") against `npx vite preview --port 4173`.
   Do not commit regenerated screenshots unless the screen they show changed.
9. Free, offline, no accounts, no analytics, no runtime services. Class runs and the Guru area write nothing to anyone's learner data by
   themselves. Only while the teacher records a class with a student (`src/core/classlog.ts`, [docs/CLASS-REPORTS.md](docs/CLASS-REPORTS.md)) do they
   go in that student's class record, and a wrong answer in it joins that student's own mistakes and review (Sam, 29 Dec 2026). Student names and
   records stay on the device; they leave it only in a file or link the teacher makes, and never go in the repo or its tests.
   One exception (Sam, 22 Dec 2026): the ⚑ flag posts a report to the teacher's Google Form, only when someone presses
   Send, with the six fields in [docs/FEEDBACK-LEDGER.md](docs/FEEDBACK-LEDGER.md) and nothing else (names redacted).
   Keep it that way: no other address, no automatic sending, no learner record. Fixes from that sheet are made only when
   Sam says "review the ledger".
10. **Changes to `content/concepts/` need Sam's agreement and a Journal row, like rule 5 for `content/rules/`.** That is the concept
   list and its ladders (`concepts.json`), shared with Hanashishou. Adding, removing or moving a concept, rung or pointer is Sam's
   call, written down in HANDOFF.md; Claude keeps the Journal (list each change in your report, one row each). Run
   `npm run concepts:doc` to remake `docs/concepts.md` (`content:check` fails when it is stale). `hanashishou-index.json` is
   generated, never edited: `npm run concepts:index` against a clean Hanashishou checkout at the commit you mean to pin.
