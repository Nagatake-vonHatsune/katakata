# Guru chapter 1: port notes (30 Nov 2026)

Chapter 1 of Cikgu Sensai (`suite/ms_c01.py`, unit 1, and the chapter 1 pack in `suite/fast.py`, main `53c89c9`, read only)
ported into `content/guru/ms/c01.json`. It passes `npm run content:check` with every stage-rule check blocking.

## Counts, Cikgu Sensai against the port

| Type | Cikgu Sensai | Guru c01 | Note |
| --- | --- | --- | --- |
| Components (unit 1) | 18 | 18 | opener, vocabulary, pattern and grammar, 7 drills, model conversation, listening, reading and writing, task, culture, test, teaching plan, pronunciation |
| Fast-course pack | 1 | 1 (`fast`) | |
| Can-do goals | chapter + 5 blocks + pronunciation | same | `goal`, `plan.blocks[].goal` |
| Lesson plan blocks (45 min) | 6 (A to E, pronunciation) | 6 | steps 5 + 4 + 4 + 4 + 5 + 5; each block checked to run 0 to 45 |
| Grammar points | 7 (g02 to g08) | 7 | |
| Grammar notes (patterns, one per frame f01 to f05) | 5 | 5 | |
| Grammar Q&A pairs | 23 | 23 | |
| Example sentences | 45 (44 ledger rows, «tidak» / «tak» twice) | 45 | each linked to its Kata-Kata card |
| Drills / drill items | 7 / 54 | 7 / 54 | 10, 10, 8, 8, 8, 4, 6 |
| Model conversation turns / gaps / changed-facts turns | 12 / 11 / 12 | 12 / 11 / 12 | gapped version checked against the model |
| Listening script lines / questions | 24 / 8 | 24 / 8 | teacher-read, no audio |
| Reading lines / questions / writing tasks | 7 / 6 / 2 | 7 / 6 / 2 | |
| Task cards / success criteria | 2 / 6 | 2 / 6 | |
| Culture notes (EN + JA paragraphs) | 1 (4 + 4) | 1 (4 + 4) | sources named |
| Test items (L / V / R / S) | 18 (5 / 8 / 4 / 1) | 18 | each with the card IDs it tests |
| Self-check lines | 5 | 5 | |
| Fast pack: goals / core words / patterns / self-check | 4 / 20 / 5 / 4 | 4 / 20 / 5 / 4 | core words as card IDs |
| ‹…› mentions with a source | 6 | 6 | `content/guru/mentions.json` |

Nothing was dropped. The opener's "Can-do goals" and "The scene" sections became `goal`, the block goals and `scene` (shown at
the top of the Guru page); the listening key's script became `listening[0].script`; answer keys written as one line ("1 … 2 …")
became one answer per item.

## Cikgu Sensai against Kata-Kata (Kata-Kata wins)

Cikgu Sensai's pinned copy of `c01.json` and Kata-Kata's current `content/ms/kelas/c01.json` are identical (cards, frames,
scenario, Sedia Kelas), and the chapter 1 ledger rows are the same in both snapshots. So no card or frame text had to change.
The differences are in Cikgu Sensai's own text:

1. **Dunia scene.** Cikgu said "chapter 1 has no Kata-Kata Dunia scene yet" (Block E plan, fast-pack guide). Kata-Kata has one:
   «Salam di pejabat» (`pejabat-salam`, the chapter 1 Sedia Kelas scene; it was already in Cikgu's pinned copy). Block E,
   minutes 5 to 15 now says: run the chapter 1 Dialogue from the class launcher (scenario "First day at the office",
   ms-c01-s01 to s10) or read it aloud; the Dunia scene is word practice for self-study, not a dialogue. The fast-pack guide
   names the scene.
2. **Sedia Kelas card counts.** Cikgu wrote the count into the text (computed from its pinned file). The Guru text leaves the
   number out; the Guru page shows the live count from the bundled pack (26 cards today) with the chapter deck, the dialogue,
   the Dunia scene and the ⚡ stage.
3. **Glosses.** Cikgu overrode three ledger glosses in its vocabulary list (L-0983 «pun», L-0030 «tidak» and «tak»,
   L-0034/L-0035 display forms). The Guru page shows the Kata-Kata card's term and gloss; only the labels that add information
   stay (`fixed phrase`; `standard` / `spoken form of «tidak»`; `spoken short form: ‹Kak›`; `standard form: ‹dahulu›`).
4. **Vocabulary key.** Cikgu's note on moving «saya», «pagi», «tengah hari», «petang», «malam» in the 12 Nov clean-up and on
   the new «pun» and «oh» cards was history; it now just says which cards they are.
5. **Frame display.** Cikgu printed its own copy of each frame («Selamat» ___ , (title) ___ .). The Guru page shows Kata-Kata's
   frame, example and meaning from the pack by frame ID (same words, Kata-Kata punctuation).
6. **Gapped line 1.** Cikgu's gapped line «Selamat ___ ! Selamat ___ .» had the key «Selamat datang» for its second gap, which
   does not fill it. The gapped line is now «Selamat ___! ___.» with the keys «pagi», «Selamat datang», so filling the gaps
   gives the model line (the checker tests this). «datang» alone could not be the key: its row is chapter 4.

## Words missing ledger rows

None. Every Malay string passes at chapter 1 with no ledger gap. Six words appear only as ‹mentions› (named in a card note, not
taught): «dahulu», «Kak», «kasih», «tumpang» have no ledger row of their own; «terima» (L-1349, ⚡ 9) and «tanya» (L-0535,
chapter 2) have rows placed later. As in Cikgu Sensai, mentions are not checked against the ledger; they are listed with
their sources in `content/guru/mentions.json`. Nothing was added to the ledger.

## Unsure, for Sam

- **Test time.** Cikgu Sensai's test component says 20 minutes, its explainer says "a ten-minute check", and Block D gives it 10
  minutes (15 to 25). Set to 10 everywhere (Sam, 30 Nov 2026).
- **Pronunciation notes** stay marked unverified ("Sam to confirm before teaching"), as in Cikgu.
- **Culture sources** are Kata-Kata card notes and ledger meanings only; not checked against Kamus Dewan. Sam's own etymology
  notes were never supplied.
- **Japanese**: every `ja` string is the Cikgu draft, still awaiting native review (`ja_review: "pending"`; the Guru page says so).
  Some Cikgu items had no Japanese (plan steps, drill prompts, listening questions); they show in English in 日本語 mode.
- **The Malay interface strings** for the Guru screen (`i18n/ms.json`, `guru.*`) are Claude's; they are UI text, not checked by the
  stage rules.
