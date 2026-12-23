# Malay vocabulary ledger

**Source of truth:** the Google Sheet "2026-11-06_KataKata-Hanashishou_MalayLedger_v1" in Sam's Drive
(spreadsheet ID `1X8t3ENRVUY_NHJ3xEB7UY3OiwwUg_KUZT-ESbtiMC0o`). Sam decided on 6 Nov 2026 that this sheet is
the reference for audit and development of Malay vocabulary in both Kata-Kata and Hanashishou.

- One row per Malay term (permanent ID `L-0001`...), with where it lives in each app, its Kamus Dewan check,
  review status and any open action.
- Changes are logged in the sheet's **Journal** tab (date, entry, field, before → after, who, why, where it was
  pushed and the commit).
- `malay-ledger.csv` here is a snapshot of the Ledger tab at the last sync, so changes made in the sheet can be
  diffed and pushed to the apps.

## Tools

- `tools/ledger/hs_usage.py ../hanashishou <ledger csv> [out.json]` works out columns L (where Hanashishou uses the row: its word card's
  pack and band, else «<pack> · scenes», «Focus · lessons» or «Exam practice · questions») and M (In both); last run 23 Dec 2026.
- `tools/ledger/sheet_to_snapshot.py <values.json>` turns a read of the sheet's Ledger tab (A1:T last row) into
  `malay-ledger.csv` (CRLF, 20 columns), so a diff shows exactly the changed rows. The snapshot is at L-1309 (14 Nov 2026).
- `tools/ledger/join_reads.py` joins the two reads of the tab (A1:T600 and A601:T1400); `tools/ledger/wbcalls.py` turns a plan into
  the `update_values` ranges (J and K only).
- `tools/ledger/writeback.py plan|verify` plans a Kata-Kata write-back (card IDs and places, columns J and K) from a
  `make_vocab_bank_vN.py --map` file, and checks a read-back of the sheet: only the planned cells may change.

- `tools/ledger/build_ledger.py ../hanashishou kd4.txt out.json` builds the rows from both apps and checks each
  term against Kamus Dewan Edisi Keempat. `kd4.txt` is `pdftotext -layout` of the KD4 PDF Sam provided (an
  unofficial text conversion; page numbers are PDF pages). The dictionary text is never committed: only
  whether and where a term was found.
- The sheet's hidden **Check** tab holds a per-row fingerprint used to verify uploads.
- `tools/ledger/seed_multilingual.py` builds the import CSVs for the multilingual tabs (Senses, English, Japanese, Links,
  Languages) beside the Ledger tab, with a review list for Sam and a `verify` mode for the read-back: see
  [seed/README.md](seed/README.md). It never changes `malay-ledger.csv`.
- Since 11 Dec 2026 (P3) those tabs are in the sheet, and `senses.csv`, `english.csv`, `japanese.csv`, `links.csv` and `languages.csv` here are
  their snapshots (CRLF, the tabs' headers). `tools/ledger/sheet_to_snapshot.py --tab <Senses|English|Japanese|Links|Languages> <values.json…>`
  turns a read of a tab (in parts, joined) into its snapshot.
- `tools/ledger/multilingual.mjs` reads the six snapshots, checks the links (`npm run content:check`) and builds
  `shared-meanings.json` (`npm run ledger:shared`), the shared meanings the word cards show.

The ledger is the one word reference for Kata-Kata and Hanashishou (Sam, 11 Dec 2026). `content:check` fails a live card whose `gloss_en` or `gloss_ja` is not its row's whole Meaning, one of its «; » («；») parts, or the gloss of one of the row's senses. To change what a card says, change the row (sheet, then snapshot) first. Hanashishou keeps byte copies of this snapshot and the four tab files (`docs/katakata-malay-ledger.csv`, `docs/katakata-{senses,english,japanese,links}.csv`): copy them over again whenever these change (Sam, 11 Dec 2026).
