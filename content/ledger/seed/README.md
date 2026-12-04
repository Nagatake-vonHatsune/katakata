# Multilingual ledger seed (phase P1)

Import-ready tabs for the ledger sheet, built from the Malay ledger snapshot and Hanashishou by
`tools/ledger/seed_multilingual.py` (design: "Multilingual ledger: design note v2", 4 Dec 2026; Sam's decisions of 4 Dec,
Journal 298). Nothing here has been written to the sheet. The Ledger tab and `../malay-ledger.csv` are unchanged.

| File | Tab | What |
|---|---|---|
| `senses.csv` | Senses (S-) | One row per meaning: gloss in English, standard Japanese explanation (draft, JA review pending), word class, concept tags on function words |
| `english.csv` | English (E-) | Hanashishou's English words and the false-friend trap and correct words; EVP, TSL and TOEIC topic blank (P5, P5b) |
| `japanese.csv` | Japanese (J-) | Hanashishou's Japanese-target words and the false-friend katakana, wasei and calque forms (phase J1 only); all `ja_review` pending |
| `links.csv` | Links (R-) | `sense` (every live language row), `register` (only pairs in `content/rules/`), `variant`, `false_friend` (the 37 Hanashishou items) |
| `languages.csv` | Languages | ms, en, ja: standard, level source, dictionary, reviewer, snapshot file |
| `seed-review.csv` | (not a tab) | Every decision for Sam, with a proposal and a verdict column |
| `seed-report.md` | (not a tab) | Counts per tab against the design note's estimates, links by type, review counts, rule pairs |
| `SOURCE.json` | (not a tab) | Ledger and Hanashishou commits, blob hashes of the inputs and outputs |
| `hanashishou-input.json` | (not a tab) | What the tool read from Hanashishou (vocabularies, meanings, readings, false-friend options), with the commit |

## Review (P2)

Fill «Sam's verdict» in `seed-review.csv` (each row says which answers it takes: Accept, Reject, Keep, an S-ID, New …), then
`python3 -I tools/ledger/seed_multilingual.py build` applies them. IDs already given never move: a merge marks the sense
`Merged` with «Merged into», and a sense you ask for is added after the seeded ones. Nothing in M3, M5 or M7 is merged
until you accept it.

## Import (P3)

1. In the sheet: File → Import → Upload → the CSV → **Insert new sheet(s)**, separator comma, and **untick «Convert text to
   numbers, dates and formulas»** (glosses such as «-nya» or «+» would otherwise turn into formulas). Name the tabs Senses,
   English, Japanese, Links and Languages; the Ledger tab keeps its name.
2. Read each tab back (`get_values`, A1 to the last column and row; split long tabs into parts) and run
   `python3 -I tools/ledger/seed_multilingual.py verify <tab> <read.json> [<read2.json> …]`: it must report no difference
   (a date shown in the sheet's own format is not counted).
3. One Journal row per tab ("S-0001 to S-nnnn seeded, ledger snapshot <commit>, Hanashishou <commit>").

## Rebuild

`python3 -I tools/ledger/seed_multilingual.py seed ../hanashishou` (Hanashishou checked out clean at the commit to use)
remakes `hanashishou-input.json` and everything above; `build` alone rebuilds from the committed inputs; a second run gives
identical bytes. `check` runs the seed's own checks; `report` prints `seed-report.md`.
