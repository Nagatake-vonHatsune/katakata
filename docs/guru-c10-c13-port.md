# Guru chapters 10 to 13 and the per-chapter chunks: port notes (1 Dec 2026)

Chapters 10 to 13 of Cikgu Sensai (`suite/ms_c10a.py`, `ms_c10b.py`, `ms_c11a.py`, `ms_c11b.py`, `ms_c12a.py`, `ms_c12b.py`, `ms_c13.py` and the chapter packs in `suite/fast.py`; main `53c89c9`,
read only, Sam's authorisation) are ported into `content/guru/ms/c10.json` to `c13.json`, and the Guru data now loads one chapter or stage file at a time. The branch starts from `main` at `4f3a2ee`.
Everything passes `npm run check` with every stage-rule check blocking, and the seven e2e scripts of HANDOFF "Checks" pass.

## Structural changes (this is a pull request, AGENTS.md rule 2)

1. **Per-file chunks.** `virtual:katakata-guru` (`vite.config.ts`, `src/virtual.d.ts`) now exports `index` (chapter numbers, stage ids, numbers and titles; 1.29 kB) and `loaders` (one dynamic `import()` per live
   file, `virtual:katakata-guru/<chapter number or stage id>`). Every chapter and stage file is its own chunk, fetched when its screen opens; the service worker still precaches all of them. `src/core/guru.ts`:
   `loadGuruIndex`, `loadChapter(n)`, `loadStage(id)` replace `loadGuru` / `loadStages`; `guruSequence` is generic over the light references (`GuruChapterRef`, `GuruStageRef`). `src/views/guru.ts`: the list and the
   previous / next buttons use the index only; a chapter or stage screen fetches its own file. Still teacher mode only; nothing reads or writes learner data.
2. `tools/guru/dump_cikgu.py` looked for the fast pack in `PACKS` only; chapters 10 to 18 are in `STAGE2_PACKS` (it now reads both).
3. `tools/guru-check.mjs`: «panel» and «tracking» added to the English homograph list («panel clinic», «tracking number» in English text). No file in `content/rules/` was touched.
4. `content/guru/mentions.json`: 27 new entries, each with its source (23 carried from Cikgu Sensai's `malay-mentions.json`; `be-`, `bel-`, `ke-an` and `-an` written here from the Kata-Kata card notes and Cikgu's Charter note; every source was checked against the card note or ledger row it names).
5. Tests: `tests/unit/guru.test.ts` counts for chapters 10 to 13, every pattern note linked, the fast-pattern frame links, the sequence test no longer assumes 9 chapters; `tests/e2e/guru.cjs` asserts the list loads no chapter chunk and chapter 1 loads exactly its own.

### Chunk sizes (vite build, minified / gzip)

| | Before (`main` 4f3a2ee) | After |
| --- | --- | --- |
| Guru data | **one chunk**, `_virtual_katakata-guru`, chapters 1 to 9 and Stage 1: 872.59 kB / 236.07 kB | index chunk 1.29 kB / 0.46 kB, plus one chunk per file (below) |
| Main bundle `main-*.js` | 155.05 kB / 46.50 kB | 155.33 kB / 46.58 kB (+0.28 kB: the loader code in `src/core/guru.ts` and `src/views/guru.ts`; the content is not in it) |
| `progressreport-*.js` (content packs) | 940.31 kB / 225.29 kB | 940.31 kB / 225.29 kB (same file hash) |

After, per file (kB / gzip kB): c1 57.95 / 18.22, c2 107.13 / 29.93, c3 111.49 / 25.00, c4 109.28 / 29.51, c5 69.94 / 21.65, c6 75.15 / 22.28, c7 84.23 / 24.82, c8 76.25 / 22.46, c9 90.65 / 27.23, stage1 90.72 / 25.76,
**c10 143.79 / 37.13, c11 146.71 / 36.65, c12 154.30 / 37.19, c13 81.54 / 22.93**. The ten old files add up to 872.8 kB; with chapters 10 to 13 added to the old single chunk it would have been about 1,399 kB.
The largest Guru chunk is now 154 kB (c12); a teacher who opens one chapter downloads at most that, plus the 1.3 kB index. The app's main bundle is not unchanged to the byte (the loader code is in it), but the content did not move.

## How chapters 10 to 13 were ported

The same way as 6 to 9: a scratch converter (not committed) reads Cikgu Sensai's own component list (the dump of `tools/guru/dump_cikgu.py`), then every file was read for what a script cannot judge. The converter was checked first: run on
chapters 4 and 9 it reproduces the committed `c04.json` and `c09.json` except for the known hand edits (Malay marks in labels, Dunia scene names written as Kata-Kata writes them, hand-split Japanese pairs, culture source lists).
Two-unit chapters (10, 11, 12) follow chapter 4: `unit` tags, unit-prefixed component IDs (`10a-drill-1`), one opener, one pattern and vocabulary list. Writing blocks: 10B and 12A (`W`), review blocks 11B and 12B (`R`, 45 minutes).
Block times: every block's steps run 0 to 45; the plan time wins over the component: the test is 10 minutes and the culture note 5 in the plan (Cikgu's components say 20 and 10).

## Counts, Cikgu Sensai against the port

"Components in the units" differs because the opener, vocabulary, pattern and teaching plan became one object each per chapter (not per unit). Nothing was dropped. The ‹…› row: Cikgu's count leaves out the vocabulary lines (the Guru words list
shows the Kata-Kata card note instead); the port has one more in chapters 11 and 12 because the pattern-point labels, written by hand with Malay marks, name ‹di-› (c11) and ‹pe-›, ‹ke-an›, ‹-an› (c12).

### Chapter 10

| Type | Cikgu Sensai | Guru c10 |
| --- | --- | --- |
| Components in the units | 37 | 32 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 10 | 10 |
| Plan steps | 44 | 44 |
| Grammar points | 7 | 7 |
| Grammar notes (patterns) | 8 | 8 |
| Grammar Q&A pairs | 48 | 48 |
| Example sentences (one per word line) | 115 | 115 |
| Drills | 16 | 16 |
| Drill items (numbered items and short-dialogue cases) | 145 | 145 |
| Conversations / model turns | 2 / 28 | 2 / 28 |
| Conversation gaps / changed-facts turns | 12 / 20 | 12 / 20 |
| Listening scripts / script lines / questions | 2 / 30 / 17 | 2 / 30 / 17 |
| Reading sheets / text lines / questions | 2 / 9 / 14 | 2 / 9 / 14 |
| Writing blocks / review blocks | 1 / 0 | 1 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 3 | 3 |
| Task cards / success criteria | 4 / 6 | 4 / 6 |
| Culture notes (EN / JA paragraphs) | 2 (8 / 8) | 2 (8 / 8) |
| Tests / test items | 2 / 42 | 2 / 42 |
| Test items by type (listening / words+grammar / reading / speaking) | 12/20/8/2 | 12/20/8/2 |
| Self-check lines | 8 | 8 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 44 / 5 / 5 / 10 | 4 / 44 / 5 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 6 | 6 |

### Chapter 11

| Type | Cikgu Sensai | Guru c11 |
| --- | --- | --- |
| Components in the units | 37 | 32 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 10 | 10 |
| Plan steps | 44 | 44 |
| Grammar points | 7 | 7 |
| Grammar notes (patterns) | 8 | 8 |
| Grammar Q&A pairs | 48 | 48 |
| Example sentences (one per word line) | 118 | 118 |
| Drills | 16 | 16 |
| Drill items (numbered items and short-dialogue cases) | 144 | 144 |
| Conversations / model turns | 2 / 26 | 2 / 26 |
| Conversation gaps / changed-facts turns | 12 / 20 | 12 / 20 |
| Listening scripts / script lines / questions | 2 / 28 / 18 | 2 / 28 / 18 |
| Reading sheets / text lines / questions | 2 / 9 / 14 | 2 / 9 / 14 |
| Writing blocks / review blocks | 0 / 1 | 0 / 1 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 2 | 2 |
| Task cards / success criteria | 4 / 6 | 4 / 6 |
| Culture notes (EN / JA paragraphs) | 2 (8 / 8) | 2 (8 / 8) |
| Tests / test items | 2 / 42 | 2 / 42 |
| Test items by type (listening / words+grammar / reading / speaking) | 12/20/8/2 | 12/20/8/2 |
| Self-check lines | 8 | 8 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 45 / 5 / 5 / 11 | 4 / 45 / 5 / 5 / 11 |
| ‹…› mentions with a source (distinct) | 10 | 11 |

### Chapter 12

| Type | Cikgu Sensai | Guru c12 |
| --- | --- | --- |
| Components in the units | 38 | 33 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 10 | 10 |
| Plan steps | 44 | 44 |
| Grammar points | 7 | 7 |
| Grammar notes (patterns) | 7 | 7 |
| Grammar Q&A pairs | 42 | 42 |
| Example sentences (one per word line) | 113 | 113 |
| Drills | 16 | 16 |
| Drill items (numbered items and short-dialogue cases) | 140 | 140 |
| Conversations / model turns | 2 / 23 | 2 / 23 |
| Conversation gaps / changed-facts turns | 11 / 20 | 11 / 20 |
| Listening scripts / script lines / questions | 2 / 25 / 18 | 2 / 25 / 18 |
| Reading sheets / text lines / questions | 2 / 5 / 14 | 2 / 6 / 14 (one printed line holds two signs) |
| Writing blocks / review blocks | 1 / 1 | 1 / 1 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 3 | 3 |
| Task cards / success criteria | 4 / 6 | 4 / 6 |
| Culture notes (EN / JA paragraphs) | 2 (8 / 8) | 2 (8 / 8) |
| Tests / test items | 2 / 42 | 2 / 42 |
| Test items by type (listening / words+grammar / reading / speaking) | 12/20/8/2 | 12/20/8/2 |
| Self-check lines | 8 | 8 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 48 / 5 / 5 / 13 | 4 / 48 / 5 / 5 / 13 |
| ‹…› mentions with a source (distinct) | 16 | 17 |

### Chapter 13

| Type | Cikgu Sensai | Guru c13 |
| --- | --- | --- |
| Components in the units | 18 | 17 (opener, vocabulary, pattern and teaching plan become one object each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 5 | 5 |
| Plan steps | 22 | 22 |
| Grammar points | 7 | 7 |
| Grammar notes (patterns) | 5 | 5 |
| Grammar Q&A pairs | 30 | 30 |
| Example sentences (one per word line) | 81 | 81 |
| Drills | 8 | 8 |
| Drill items (numbered items and short-dialogue cases) | 70 | 70 |
| Conversations / model turns | 1 / 14 | 1 / 14 |
| Conversation gaps / changed-facts turns | 6 / 10 | 6 / 10 |
| Listening scripts / script lines / questions | 1 / 12 / 9 | 1 / 12 / 9 |
| Reading sheets / text lines / questions | 1 / 3 / 8 | 1 / 3 / 8 |
| Writing blocks / review blocks | 0 / 0 | 0 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 1 | 1 |
| Task cards / success criteria | 2 / 3 | 2 / 3 |
| Culture notes (EN / JA paragraphs) | 1 (4 / 4) | 1 (4 / 4) |
| Tests / test items | 1 / 21 | 1 / 21 |
| Test items by type (listening / words+grammar / reading / speaking) | 6/10/4/1 | 6/10/4/1 |
| Self-check lines | 4 | 4 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 29 / 5 / 5 / 14 | 4 / 29 / 5 / 5 / 14 |
| ‹…› mentions with a source (distinct) | 6 | 6 |

## Frame links (checked by content, not by number)

Cikgu's frame numbers equal Kata-Kata's in these chapters; every link was still checked against the frame's sentence. No link changed; none is missing. Kept as the nearest frame, not an exact match:
`12b-pattern-4` («Tolong matikan lampu itu», «Tolong hidupkan kipas itu») links f01 («Tolong ___ bungkusan ini»): the same ‹-kan› request, another object.
Fast patterns whose second example is another frame's sentence link both (the chapter 5 rule): c12 pattern 3 f03 + f02 («Boleh ambilkan bungkusan saya?»), 4 f05 + f04 («Juruteknik sedang membaiki paip.»), 5 f06 + f01 («Tolong matikan lampu itu dulu.»);
c13 pattern 5 f05 + f06 («Borang ini wajib diisi.»). c13's pattern 5 links f05 and f06 (Cikgu's heading names both). The «mesti» half of c13 pattern 4 and the 10A «Saya bersenam tiga kali seminggu» example have no frame of their own and keep f04 and f03.
Component `frames` follow Cikgu's unit lists (10A f01 to f04; 10B f05, f06, f04, f03; 11A f01, f02, f03, f05; 11B f04, f06, f01, f03; 12A f01 to f03; 12B f05, f04, f06, f01; 13 f01 to f06); no Kata-Kata frame is left out of every list.

## Japanese pairs

Every `en` / `ja` pair of the four files was compared by meaning, with a script that lists pairs whose Malay spans, numbers or lengths disagree, then read. Where Cikgu prints one Japanese line after several English lines, it was split by sentence or part onto the English line it translates (nothing rewritten):
10B writing block «Your turn» (the one paragraph onto the instruction and the three checklist lines; «家族のことは書かなくても、架空の人物でもかまいません。» stays with the first checklist line, which says "if you wish"), the 11B and 12B review blocks «Your turn» (Part 1 to 3), the 12A writing block «Your turn» and the fast tasks and guides of all four chapters (A / B / change of plan; after the session / expected self-study).
Cikgu's one-line Japanese summary of the **peer check** (10B, 12A: «…を確認し、パートナーが質問を一つします。») cannot sit on one English check; it is cut at its commas onto the four checks in order, and the verb 確認し stays on the third. This is the weakest pairing: the native reader should look at it.
Also fixed: seven «After class» lines whose Japanese held an English parenthetical («the 24 cards … to …») are now Japanese. Loose but kept: the fast task Japanese summarises each role in one sentence.

## Kata-Kata against Cikgu Sensai (Kata-Kata wins)

- Titles are Kata-Kata's (`ber- verbs`, `meN- verbs`, `‹-kan› and ‹-i› verbs`, `Health: may, need, should`, with its Japanese).
- Counts and ranges that did not add up in Cikgu's text, corrected to the packs: 10A Block A says «a working day 10, talking and meeting 4, exercise and free time 6» (20 words) while its own Load line, the vocabulary groups and the pack say 11, 4 and 9 (24); the unit 11A to 11B and 12A to 12B previews name cards «ms-c11-021 to ms-c11-043» and «ms-c12-025 to ms-c12-045» but 11B also has ms-c11-045 to -047 and 12B ms-c12-046 to -049 (the «After class» lines were right). Every other count (24 / 21, 21 / 26, 24 / 25, 29 cards; the new / recognition / revision entry counts; the 44, 45, 48 and 29 core words of the fast packs; 45, 47, 49 and 29 cards) was recomputed from the packs: equal.
- «kepada» is a ledger row now (L-1277, Ch11, 11A); Cikgu quotes it as ‹kepada› in chapter 12 («not in the ledger»). It is «kepada» in the three places of c12 (no ‹kepada› mention entry).
- ‹menyapu› is the ledger row L-1304 (practice pool, not core); Cikgu says «not a ledger word». The sentence says so and stays a quoted ‹menyapu›.
- ‹terima›: c11 and c12 say the root is "not taught on its own"; there is a ⚡ card now (L-1349 «Ch9 (extension)», `ms-x09-001`). Kept as written, because Kata-Kata's own card note ms-c11-015 also says "«terima» alone has no class card"; for Sam to decide.
- Statements about Hanashishou scenes («not yet tagged by chapter … do not assign them yet», c10 to c13) are Cikgu's and are not checked here (Hanashishou is outside this repository; the Jambatan importer has since used its scenes).
- «Charter section 5» in culture sources reads «Charter section 5 (Cikgu Sensai, archived repository; …)», as chapter 9's «Charter chapter 9 row» did.
- Dunia: none of chapters 10 to 13 has a Dunia scene to name (c10 has the picture scene `hari-kerja-jiran`, which Cikgu does not mention); no scene name needed changing.

### Vocabulary lines (Cikgu's line against the Kata-Kata card)

Only differences in meaning are listed (Cikgu's gloss also carries the card note's root and spelling remark, which the Guru words list shows from the card). Lines:

- vocab L-1106 → ms-c10-020: gloss_en Cikgu «to set off, to depart (‹ber-› + «tolak»: «tolak» alone means push; with ‹ber-› the meaning changes)» / Kata-Kata «to set off; to depart»
- vocab L-1102 → ms-c10-014: gloss_en Cikgu «to begin, to start (an event: a meeting, a class) (‹ber-› + «mula»)» / Kata-Kata «to begin»
- vocab L-1093 → ms-c10-005: gloss_en Cikgu «to rest, to take a break (‹ber-› + «rehat»; spelt ‹be-› before r)» / Kata-Kata «to rest»; gloss_ja Cikgu «休む・休憩する（‹ber-› ＋ «rehat»；r の前では ‹be-› と書く）» / Kata-Kata «休む»
- vocab L-0916 → ms-c10-017: gloss_en Cikgu «to be ready (the state) (‹ber-› + ‹sedia›)» / Kata-Kata «To be ready or prepared (standard form of "sedia")»
- vocab L-1092 → ms-c10-004: gloss_ja Cikgu «（遊び・スポーツを）する（‹ber-› ＋ «main»）» / Kata-Kata «遊ぶ・スポーツをする»
- vocab L-1094 → ms-c10-006: gloss_en Cikgu «to exercise, to work out (‹ber-› + ‹senam›)» / Kata-Kata «to exercise»
- vocab L-0576 → ms-c01-024: gloss_en Cikgu «to find; to meet» / Kata-Kata «to meet, see (someone)»; gloss_ja Cikgu «見つける・会う» / Kata-Kata «会う»
- vocab L-0968 → ms-c02-066: gloss_en Cikgu «the shuttlecock sport» / Kata-Kata «badminton (also: bulu tangkis)»
- vocab L-1025 → ms-c02-080: gloss_en Cikgu «the club-and-ball sport («main golf» = play golf)» / Kata-Kata «golf (main golf = play golf)»
- vocab L-1110 → ms-c10-024: gloss_en Cikgu «to come from, to be from («berasal dari») (‹ber-› + «asal»)» / Kata-Kata «to originate / come from»
- vocab L-1107 → ms-c10-021: gloss_en Cikgu «to be (a certain age) (formal; everyday «Umur saya …») (‹ber-› + «umur»)» / Kata-Kata «to be aged (standard; Umur saya ... is everyday)»
- vocab L-1108 → ms-c10-022: gloss_en Cikgu «to be married; to get married («sudah berkahwin») (‹ber-› + ‹kahwin›)» / Kata-Kata «to be married / get married»
- vocab L-1112 → ms-c10-026: gloss_en Cikgu «to go to school, to be at school (‹ber-› + «sekolah»)» / Kata-Kata «to attend school»
- vocab L-1122 → ms-c10-040: gloss_en Cikgu «the two together, as a pair (‹ber-› + «dua»)» / Kata-Kata «the two together»; gloss_ja Cikgu «二人で・二人一緒に（‹ber-› ＋ «dua»）» / Kata-Kata «二人で»
- vocab L-0779 → ms-c10-028: gloss_en Cikgu «to be neighbours («Kami berjiran.») (‹ber-› + «jiran»)» / Kata-Kata «To live as neighbours (hidup berjiran = neighbourly living)»; gloss_ja Cikgu «隣同士である（«Kami berjiran.»）（‹ber-› ＋ «jiran»）» / Kata-Kata «隣同士で暮らす（hidup berjiran＝近所付き合い）»
- vocab L-0781 → ms-c10-034: gloss_ja Cikgu «知り合いになる（«berkenalan dengan»）（‹ber-› ＋ ‹kenalan›）» / Kata-Kata «知り合いになる、自己紹介し合う»
- vocab L-1113 → ms-c10-027: gloss_ja Cikgu «友達である（«Kami berkawan.»）（‹ber-› ＋ «kawan»）» / Kata-Kata «友達になる・付き合う»
- vocab L-1118 → ms-c10-033: gloss_en Cikgu «to gather, to get together (‹ber-› + ‹kumpul›)» / Kata-Kata «to gather»
- vocab L-1114 → ms-c10-029: gloss_en Cikgu «to move (home) (standard; spoken «pindah») (‹ber-› + «pindah»)» / Kata-Kata «to move home»
- vocab L-1115 → ms-c10-030: gloss_en Cikgu «to be on leave or on holiday (‹ber-› + «cuti»)» / Kata-Kata «to be on leave / holiday»; gloss_ja Cikgu «休暇をとる・休暇中である（‹ber-› ＋ «cuti»）» / Kata-Kata «休暇をとる»
- vocab L-1116 → ms-c10-031: gloss_en Cikgu «to run a business, to trade (‹ber-› + ‹niaga›)» / Kata-Kata «to trade / run a business»
- vocab L-1117 → ms-c10-032: gloss_en Cikgu «to shop, to spend money (not ‹belanja› alone, which is "treat someone": chapter 17) (‹ber-› + ‹belanja›)» / Kata-Kata «to spend money; to shop (belanja alone means to treat someone)»; gloss_ja Cikgu «買い物をする・お金を使う（‹belanja› だけだと「おごる」：第17章）（‹ber-› ＋ ‹belanja›）» / Kata-Kata «お金を使う・買い物をする»
- vocab L-1120 → ms-c10-036: gloss_en Cikgu «to be dressed («berpakaian kemas» = neatly dressed) (‹ber-› + ‹pakaian›)» / Kata-Kata «to wear clothes / be dressed»; gloss_ja Cikgu «（〜な）服装をしている（«berpakaian kemas»＝きちんとした服装）（‹ber-› ＋ ‹pakaian›）» / Kata-Kata «服を着ている»
- vocab L-0667 → ms-c10-041: gloss_en Cikgu «to move (home) (spoken; standard «berpindah»): recognise it, say «berpindah»» / Kata-Kata «To move (house) (berpindah in standard writing)»; gloss_ja Cikgu «引っ越す（話し言葉；標準は «berpindah»）：聞いて分かればよい、言うときは «berpindah»» / Kata-Kata «引っ越す（標準の書き言葉では berpindah）»
- vocab L-1136 → ms-c11-014: gloss_en Cikgu «to send, to deliver (also: to take or drop someone off) (‹meN-› + «hantar» (Dunia, chapter 2); ‹meng-› before h; passive «dihantar», chapter 9)» / Kata-Kata «to send / deliver»
- vocab L-1130 → ms-c11-008: gloss_en Cikgu «to close, to shut (‹meN-› + «tutup» (Dunia, chapter 4); the t drops: «menutup»; passive «ditutup», chapter 9)» / Kata-Kata «to close»
- vocab L-1277 → ms-c11-044: gloss_en Cikgu «to (a person): «menghantar emel kepada pengurus» («kepada» for a person, «ke» for a place, chapter 7)» / Kata-Kata «to (a person): menghantar emel kepada pengurus»; gloss_ja Cikgu «（人）に：«menghantar emel kepada pengurus»（人には «kepada»、場所には «ke»、第7章）» / Kata-Kata «（人）に：menghantar emel kepada pengurus»
- vocab L-1131 → ms-c11-009: gloss_en Cikgu «to bring, to carry (‹meN-› + «bawa» (Dunia, chapter 4); ‹mem-› before b; passive «dibawa», chapter 9)» / Kata-Kata «to bring / carry»
- vocab L-1127 → ms-c11-005: gloss_en Cikgu «to take, to collect (‹meN-› + «ambil» (Dunia, chapter 4); ‹meng-› before a vowel; passive «diambil», chapter 9)» / Kata-Kata «to take / collect»
- vocab L-1140 → ms-c11-018: gloss_en Cikgu «to hear, to listen to (‹meN-› + «dengar» (Dunia, chapter 4); ‹men-› before d; no taught «di-» partner)» / Kata-Kata «to hear / listen»
- vocab L-1128 → ms-c11-006: gloss_en Cikgu «to make, to do (‹meN-› + «buat» (chapter 9); ‹mem-› before b; passive «dibuat», chapter 9)» / Kata-Kata «to make / do»
- vocab L-0819 → ms-c11-025: gloss_en Cikgu «to check, to review (‹meN-› + «semak» (this chapter); the s drops and ‹meny-› is used: «menyemak»)» / Kata-Kata «To check; to review»
- vocab L-0696 → ms-c11-035: gloss_en Cikgu «a slide (in a presentation)» / Kata-Kata «Slide (in a presentation)»
- vocab L-1154 → ms-c11-039: gloss_en Cikgu «a message («mesej» in a chat or a text)» / Kata-Kata «message»
- vocab L-1145 → ms-c11-026: gloss_en Cikgu «to change, to exchange (standard; everyday «tukar») (‹meN-› + «tukar» (this chapter, spoken); the t drops: «menukar»)» / Kata-Kata «to change / exchange»
- vocab L-1146 → ms-c11-027: gloss_en Cikgu «to count, to calculate (‹meN-› + «kira» (Dunia, chapter 5); the k drops and ‹meng-› is used: «mengira»)» / Kata-Kata «to count / calculate»
- vocab L-1147 → ms-c11-028: gloss_en Cikgu «to fill (in), to put in (‹meN-› + «isi» (Dunia, chapter 3); ‹meng-› before a vowel)» / Kata-Kata «to fill»
- vocab L-0865 → ms-c11-023: gloss_en Cikgu «to hike, to climb a hill (‹meN-› + ‹daki›; ‹men-› before d)» / Kata-Kata «To hike; to climb (a hill)»
- vocab L-1143 → ms-c11-021: gloss_en Cikgu «to rent as a tenant (‹meN-› + «sewa» (chapter 6); the s drops and ‹meny-› is used: «menyewa»; passive «disewa», chapter 9)» / Kata-Kata «to rent as tenant»
- vocab L-1150 → ms-c11-031: gloss_en Cikgu «to order (goods, food) (‹meN-› + ‹pesan›; the p drops: «memesan»)» / Kata-Kata «to order goods / food»
- vocab L-0604 → ms-c11-042: gloss_en Cikgu «to change, to exchange (spoken; standard «menukar»): recognise it, say «menukar»» / Kata-Kata «To change; to exchange (menukar in standard writing)»; gloss_ja Cikgu «替える・交換する（話し言葉；標準は «menukar»）：聞いて分かればよい、言うときは «menukar»» / Kata-Kata «交換する、変える（標準の書き言葉では menukar）»
- vocab L-0678 → ms-c11-043: gloss_en Cikgu «deadline (spoken, borrowed from English; formal and written «tarikh akhir»): recognise it, say «tarikh akhir»» / Kata-Kata «Deadline (the everyday word, borrowed from English)»; gloss_ja Cikgu «締め切り（話し言葉、英語から；あらたまった書き言葉は «tarikh akhir»）：聞いて分かればよい、書くときは «tarikh akhir»» / Kata-Kata «締め切り（英語から入った日常の言葉）»
- vocab L-0935 → ms-d-lepak-mamak-05: gloss_en Cikgu «a flaky flatbread eaten with curry» / Kata-Kata «roti canai (flaky flatbread with curry)»
- vocab L-1157 → ms-c12-001: gloss_en Cikgu «send or deliver for someone (a request) («hantar» (Dunia, chapter 2) + ‹-kan›: send or deliver it for someone)» / Kata-Kata «send / deliver for someone (request)»
- vocab L-1164 → ms-c12-008: gloss_en Cikgu «put, place (a request) («letak» (Dunia, chapter 7) + ‹-kan›: put it somewhere; double k)» / Kata-Kata «put / place (request)»
- vocab L-1169 → ms-c12-019: gloss_en Cikgu «recipient, the name on a parcel label (learn the whole word; the root is ‹terima›)» / Kata-Kata «recipient (on parcel labels)»
- vocab L-0608 → ms-c12-024: gloss_en Cikgu «tracking number (spoken; the written label is «nombor penjejakan»): recognise it, write «nombor penjejakan»» / Kata-Kata «Tracking number (everyday word; formal: nombor penjejakan)»; gloss_ja Cikgu «追跡番号（話し言葉；書き言葉は «nombor penjejakan»）：聞いて分かればよい。書くときは «nombor penjejakan»» / Kata-Kata «追跡番号（日常の言い方。あらたまった言い方は nombor penjejakan）»
- vocab L-0651 → ms-c12-035: gloss_ja Cikgu «水漏れ（一語まるごと覚える；‹ke-an› の語は第3段階；語根は ‹bocor›）» / Kata-Kata «水漏れ、漏れ»
- vocab L-1182 → ms-c12-041: gloss_en Cikgu «damage, fault (learn the whole word; the root is «rosak», Dunia, chapter 7)» / Kata-Kata «damage / fault»
- vocab L-1183 → ms-c12-042: gloss_en Cikgu «complaint, problem report (learn the whole word; the root is ‹adu›)» / Kata-Kata «complaint / problem report»
- vocab L-1281 → ms-c12-046: gloss_en Cikgu «to report something to someone (‹meN-› + ‹lapor› + ‹-kan›: ‹me-› before l; «kepada» for the person, chapter 11)» / Kata-Kata «to report»
- vocab L-0698 → ms-c12-045: gloss_ja Cikgu «取り替える・代わりをする（語根 «ganti»（本章）；語根そのもの：取り替える・代わる）» / Kata-Kata «代わりをする、代わる»
- vocab L-1176 → ms-c12-029: gloss_en Cikgu «booking, reservation (learn the whole word; the root is «tempah», Dunia, chapter 4)» / Kata-Kata «booking / reservation»
- vocab L-1178 → ms-c12-031: gloss_en Cikgu «empty, clear (a request) (root «kosong» (chapter 3); ‹-kan›: make empty, clear)» / Kata-Kata «empty / clear (request)»
- vocab L-0871 → ms-c12-044: gloss_en Cikgu «to lower (the voice), to slow down (root «perlahan» (chapter 6); ‹-kan›: make slower or quieter)» / Kata-Kata «To lower (the voice); to slow down»
- vocab L-1189 → ms-c13-005: gloss_en Cikgu «permission, taught only in this sense: «minta kebenaran» (learn the whole word; ‹ke-an› words come in Stage 3; the root is ‹benar›)» / Kata-Kata «permission (minta kebenaran)»; gloss_ja Cikgu «許可（この意味だけを教える）：«minta kebenaran»（一語まるごと覚える；‹ke-an› の語は第3段階；語根は ‹benar›）» / Kata-Kata «許可»
- vocab L-1196 → ms-c13-016: gloss_en Cikgu «avoid (a request or an instruction; ‹elak› + ‹-kan›, two k, as in chapter 12): «Tolong elakkan …»» / Kata-Kata «avoid (request)»; gloss_ja Cikgu «避けてください（依頼や指示；‹elak› ＋ ‹-kan›、第12章と同じく k が二つ）：«Tolong elakkan …»» / Kata-Kata «避けてください»
- vocab L-1197 → ms-c13-017: gloss_ja Cikgu «都合がよい・適している（一語まるごと覚える；語根は ‹suai›）» / Kata-Kata «適している»
- vocab L-1193 → ms-c13-013: gloss_en Cikgu «instruction, as on a label (learn the whole word; the root is ‹arah›)» / Kata-Kata «instruction»
- vocab L-0783 → ms-c02-065: gloss_en Cikgu «Can …? / May I …? (polite)» / Kata-Kata «"Can ...?" / "Would it be possible ...?" (polite form of boleh)»; gloss_ja Cikgu «「〜できますか・〜してもいいですか」（«boleh» のていねいな形）» / Kata-Kata «「〜できますか」（boleh のていねいな形）»

## Words and things for Claude and Sam

- **No ledger row was missing and no item was left out**: every Malay string passes the shared rules at its chapter. No new ledger row is needed.
- The test words list of one 10B item names «kakak» (no ledger row; the Kata-Kata card list of that item simply has no card for it). The speaking and listening items name «depan» for two rows (L-0173, L-0304): both are the one card `ms-c04-019`.
- ‹be-›, ‹bel-› (c10), ‹di-› (c11) and the ‹-kan›, ‹-i›, ‹pe-›, ‹ke-an›, ‹-an› mentions are listed with their sources; ‹bel-› rests on Cikgu's Charter note (Sam, 13 Nov 2026) alone, no Kata-Kata card note says «bel-».
- The Japanese is a draft (`ja_review: "pending"`).

## Culture notes: dated, legal or statistical claims, with their source lines

All seven culture notes (10A, 10B, 11A, 11B, 12A, 12B, 13) were read for dates, laws and numbers. **None states a date, a law, a regulation, an Act or a figure.** What can be checked or is a general claim:

| Note | Claim | Source line in the file |
| --- | --- | --- |
| 10A | In Malaysia the same verb is heard in a ‹ber-› form (news, forms, notices, polite speech) and as the bare root (relaxed chat); the ‹ber-› rule (no nasal changes; ‹be-› before r and in «bekerja», ‹bel-› only in «belajar») | «Charter section 5 (Cikgu Sensai, archived repository; …: Sam, 13 Nov 2026) and plan section 3 (secondary grammar sources, [INFERRED] until the end-of-project Kamus Dewan check)»; Kata-Kata card notes ms-c10-001, -005, -007, -013, -015, -020; ledger L-0473 |
| 10A | «Sudah sarapan?» is a friendly greeting, not a question about food | «chapter 4 unit 4B culture note» |
| 10B | **Many Japanese professionals in Malaysia live in a condominium or a terrace house, with neighbours from several communities** | «That Japanese residents often live in condominiums or terrace houses is general knowledge, no source retrieved» (unsourced, a generalisation) |
| 10B | Open houses welcome neighbours and friends from other communities | «the chapter 9 festival note and its sources (EMGS Connect, Arab News, Malay Mail, seen in search summaries only)» |
| 10B | «hidup berjiran» = neighbourly living; «Kami berjiran» | ledger L-0779 gloss and card ms-c10-028 |
| 11A, 11B | «menerima», «melihat» are whole words; «menghantar» also means to take someone to a place; «mengecas telefon» is the ordinary Malaysian way to say charging a phone; «tarikh akhir» formal, «deadline» spoken | card notes ms-c11-002 to -017, -021, -030, -036, -041 to -043; stage 2 plan sections 2, 3 and 5; decisions W6 (Sam, 13 Nov 2026) |
| 12A | **In many Malaysian condominiums a guard keeps parcels at a guardhouse and may ask to see the delivery message** | «general knowledge of condominium life in Malaysia, labelled as such and not source-checked» (also in the 12A plan notes) |
| 12B | **In many Malaysian condominiums residents report a leak to the management office, which may book a technician for a time slot** | same wording; labelled general knowledge (also in the 12B plan notes) |
| 13 | **Many Malaysian employers have an agreement with a panel clinic, staff may be asked for a company card or letter; a doctor may give sick leave, «cuti sakit» («MC»), but who accepts it differs by employer** | «general knowledge of working in Malaysia, labelled as such and not source-checked» (also in the c13 plan notes). The course gives no medical or dosage advice (stage 2 plan sections 2 and 3, chapter 13 row) |
| 13 | «wajib» is a plain rule on forms and notices (secular use only); «kebenaran» means permission only | card notes ms-c13-001 to -005, -012, -023 to -025; stage 2 plan |

The four bold rows are the ones to verify (or to soften): they are unsourced generalisations about Malaysia, each marked "general knowledge" in the text itself. Chapter 10B also repeats chapter 9's festival sources (seen in search summaries only), which Claude may want to check with the chapter 9 list.

## Checks

`npm run check` (typecheck, 293 unit tests, content check: 17,529 Malay segments, 0 flags) and `node tests/e2e/{smoke,fun,nombor,stretch,teacher,cards,guru}.cjs` against `vite preview --port 4173`: all pass. Regenerated screenshots were not committed (the screens did not change).
