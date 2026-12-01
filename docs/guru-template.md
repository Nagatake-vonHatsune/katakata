# Porting a Cikgu Sensai chapter into Guru (chapters 2 to 18)

Cikgu Sensai is frozen (30 Nov 2026). Its classroom material moves, chapter by chapter, into Kata-Kata's Guru area (teacher
mode). Chapter 1 is the model: `content/guru/ms/c01.json` and its notes, [guru-c01-port.md](guru-c01-port.md). One chapter per
session and per pull request (AGENTS.md rule 4).

## 0. Read first

- [HANDOFF.md](HANDOFF.md), [AGENTS.md](../AGENTS.md), this file, `content/schema/guru.schema.json`, and `content/guru/ms/c01.json`.
- Cikgu Sensai, read only, at `53c89c9` (`git clone --depth 1 https://github.com/Nagatake-vonHatsune/cikgu-sensai`; never push):
  the chapter's unit modules and its fast-course pack.

| Chapter | Cikgu Sensai modules | Units | Extra blocks in the module |
| --- | --- | --- | --- |
| 1 | `ms_c01` | 1 | pronunciation (skills) |
| 2 | `ms_c02a`, `ms_c02b` | 2A, 2B | writing block in 2B |
| 3 | `ms_c03a`, `ms_c03b`, `ms_c03c` | 3A, 3B, 3C | review block after 3A, writing in 3C |
| 4 | `ms_c04a`, `ms_c04b` | 4A, 4B | review block after 4B |
| 5 to 9 | `ms_c05` … `ms_c09` | 1 each | writing in 5 and 7, review after 6; chapter 9 also has the Stage 1 review and test (`stage1.py`, `stage1_test_a.py`, `stage1_test_b.py`) |
| 10 to 12 | `ms_c10a/b`, `ms_c11a/b`, `ms_c12a/b` | A, B | |
| 13 to 17 | `ms_c13` … `ms_c17` | 1 each | |
| 18 | `ms_c18` (two UNITs) and `stage2.py`, `stage2_test_a.py`, `stage2_test_b.py` | review chapter | |

The fast-course packs are in `suite/fast.py` (`PACKS`, one per chapter). The Stage 1 and Stage 2 reviews and tests go in their own Guru
entries (Sam, 30 Nov 2026): `content/guru/ms/stage1.json` after chapter 9 (c09) and `content/guru/ms/stage2.json` after chapter 18 (c18), not inside
the chapter files. The pass mark (48 of 80) is teacher guidance shown with the test, not a gate: nothing in the app blocks on it. Stage entries are
supported since the Stage 1 port ([guru-c06-c09-port.md](guru-c06-c09-port.md)): format `katakata.guru.stage/1` (`content/schema/guru-stage.schema.json`), loader
`loadStages`, route `#/guru/stageN`, listed after the stage's last chapter, checked by `tools/guru-check.mjs` (marks, parallel versions, item maps, Malay at the last
chapter). Stage 2 follows the Stage 1 file: review, test versions, administration sheet, record, in `stage2.json` with `after_chapter: 18`.

## 1. Dump the raw material

```bash
python3 tools/guru/dump_cikgu.py ../cikgu-sensai ms_c02a --fast 2 > <scratch>/c02a.json
python3 tools/guru/dump_cikgu.py ../cikgu-sensai ms_c02b > <scratch>/c02b.json
```

The dump is Cikgu Sensai's component list unchanged (it runs Cikgu's own code with its ledger copy). It is raw material, not
Guru JSON. Do not commit it.

## 2. Write `content/guru/ms/cNN.json`

Copy the shape of `c01.json`. Rules:

- **Header:** `schema`, `lang: "ms"`, `id: "gNN"`, `chapter`, `status: "live"`, `ja_review: "pending"`, `source` (repo, `53c89c9`, the
  module files), `title`, `genre`, `goal` (the unit goal; for several units, the chapter goal), `scene`.
- **Several units:** list them in `plan.units` (`{id: "2A", title, goal}`) and put `unit: "2A"` on each plan block and on every
  component from that unit (drills, conversations, listening, reading, tasks, culture, tests, sheets) and on example groups.
  Block IDs may repeat across units (2A A … E, 2B A … E). Component IDs must be unique in the file: prefix them (`2a-drill-1`).
- **Map Cikgu components to Guru fields:**

  | Cikgu `type` / slug | Guru field |
  | --- | --- |
  | Teaching plan | `plan` (`before_after`, `blocks` with `steps` `{from, to, do, ref}`, `listen_for`, `key`); each step's `ref` names the component it uses |
  | Opener | `opener` (sheet); its can-do goals and scene go to `goal`, block goals and `scene` |
  | Vocabulary | `examples.groups[].items[]` `{card, ms, label?}`: the card is the ledger row's Kelas card (column J, the `ms-cNN-` ID) |
  | Pattern and grammar | `grammar.points` (from the dump's `grammar_points`), `grammar.notes[]` `{frames, points, qa: [{a, b}], note, contrast}`: `frames` are the Kata-Kata frames whose sentence the pattern drills (one or more; none when no frame has it); check each against the frame's content, not Cikgu's numbering |
  | Drill (all sub-types) | `drills[]` `{type, parts: [{heading, setup, items: [{cue?, prompt, answer?}]}], then, key}`; split a "1 … 2 …" key into one answer per item |
  | Model conversation | `conversations[]` `{model, gapped, gap_key, changed: {setting, lines, then}}`; a cue line is `{cue: {en, ja}}` |
  | Listening | `listening[]` `{read, script, before, questions: [{q, a}], after}` (the script is in Cikgu's key) |
  | Reading and writing | `reading[]` `{text: [{label, ms}], questions, write: [{task, lines, model}], check}` |
  | Writing block | `writing[]` |
  | Review block | `review[]` (sheet) |
  | Task | `tasks[]` `{cards: [{role, brief}], change, criteria, sample}` |
  | Culture note | `culture[]` `{en: [...], ja: [...], sources: [{name, cards?, ledger?, where?}], source_note, prompt}`: name every source Cikgu names |
  | Test | `tests[]` `{reading_text, items: [{id, sub_type, prompt, read?, answer, cards, points}], self_check}`; "Teacher reads: «…»" goes in `read` |
  | Pronunciation or other skills block | `skills[]` (sheet) |
  | Fast-course pack | `fast` (`goals`, `core` as card IDs, `patterns: [{frames, examples}]` (the same rule), `model`, `task`, `self_check`, `guide`, `steps`) |

- **Malay:** a field named `ms`, a `gap_key` entry, a grammar Q&A line, a test item's `read` and a writing `model` are Malay only,
  with no marks. In every other string, wrap Malay in «…» (as Cikgu does). A word quoted only as a root or standard form named in a
  card note is ‹…› and must be listed with its source in `content/guru/mentions.json` (copy the entry from Cikgu's
  `curriculum/malay-mentions.json`). Speakers and labels are names and are not checked.
- **Text:** `{en, ja}` where Cikgu has both; `{en}` alone where Cikgu has only English. Keep Cikgu's wording; do not improve it.
  Leave out numbers that go stale (Sedia Kelas card counts): the Guru page shows them live.
- **Kata-Kata wins.** Compare the dump with Kata-Kata's `content/ms/kelas/cNN.json`, the Dunia scenes that prime the chapter and the
  ledger snapshot. Where Cikgu's text names a card, a frame, a place or a word differently, use Kata-Kata's, and list every such
  difference in the port notes. Cikgu's chapter 1 copy matched Kata-Kata exactly; later chapters may not (cards cleaned up,
  places moved by the B1 to B3 ledger batches).
- **No new ledger rows.** If a Malay string fails because a word has no row (`ledger gap`) or is placed later (`ledger`), and the
  Kata-Kata form does not fix it, leave the item out of the file and list the word in the port notes for Claude and Sam. Never edit
  `content/rules/` to make content pass.

## 3. Check

```bash
npm run content:check          # schema, links, 45-minute blocks, gapped conversations, Malay at the chapter (all blocking)
npx vitest run tests/unit/guru.test.ts
npm run check
npx vite build && npx vite preview --port 4173 &
node tests/e2e/guru.cjs        # chapter 1; also open #/guru/N in teacher mode on a phone and at 1280×720
```

Count every type against Cikgu's (`guruCounts()` in `tools/guru-check.mjs`; the chapter 1 table in
[guru-c01-port.md](guru-c01-port.md) shows how). Nothing may be dropped without a line in the port notes.

## 4. Pull request

Branch, commit `content/guru/ms/cNN.json`, `content/guru/mentions.json` (if changed) and `docs/guru-cNN-port.md` (counts,
Cikgu against Kata-Kata differences, words missing ledger rows, anything unsure), update HANDOFF.md, and open a pull request for
Claude's review. Do not merge it yourself.
