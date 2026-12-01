# Guru chapters 6 to 9 and Stage 1: port notes (1 Dec 2026)

Chapters 6 to 9 of Cikgu Sensai (`suite/ms_c06.py` to `ms_c09.py` and the chapter packs in `suite/fast.py`) and its Stage 1 review, A1 test (versions A
and B), administration sheet and record (`suite/stage1.py`, `stage1_test_a.py`, `stage1_test_b.py`; main `53c89c9`, read only, Sam's authorisation) are
ported into `content/guru/ms/c06.json` to `c09.json` and `content/guru/ms/stage1.json`. Part A of this branch also corrects chapters 2 to 5. Everything
passes `npm run content:check` with every stage-rule check blocking. The branch starts from `main` at `c63bde3` (PRs #1 to #3 are merged; checked with
`gh api`, `merged: true` for all three).

## Part A: changes to chapters 2 to 5

### 1. Pattern notes and fast patterns: Kata-Kata frames decide the link

Every pattern note and every fast-course pattern was checked against the content of the Kata-Kata frame it named. Cikgu Sensai numbers its frames
differently from Kata-Kata in places, and some of its boxes teach something no Kata-Kata frame has. A link now means the frame has the sentence the pattern
drills; where no frame has it, the pattern is unlinked (`frames` absent). Changes (a note is `grammar.notes[]`, a fast pattern is `fast.patterns[]`):

| Chapter | Pattern | Before (Cikgu) | Now | Why |
| --- | --- | --- | --- | --- |
| 2 | note 2B 1 (`kerja di`, `belajar di`) | f04 | f04, f05 | the note and its Q&A drill «Saya belajar di …» (f05) as well as «Saya kerja di …» (f04) |
| 2 | fast pattern 4 | f04 | f04, f05 | its second example is «Saya belajar di Universiti Malaya.» |
| 3 | note 3A 4 (quantity or digits) | f07 | none | «Dua puluh?» «Dua, kosong?» is not «Nombor telefon saya …» |
| 3 | note 3B 3 (paying: «tunai», «kad», «baki») | f02 | none | f02 is «Harganya ___ ringgit (___ sen).» |
| 3 | note 3B 4 («bukan», «betul») | f01 | none | f01 is «Berapa harga ___?» |
| 3 | note 3C 4 (fractions, decimals) | f06 | none | f06 is «Ketinggian ___ ___ meter.» |
| 3 | fast pattern 4 (phone number) | f04 | f07 | Cikgu's fast numbering was one off from here on |
| 3 | fast pattern 5 («Ini kali pertama …») | f05 | f04 | same |
| 3 | fast pattern 6 («Diskaun … peratus») | f06 | f05 | same |
| 3 | fast pattern 7 («Berapa panjang …?») | f07 | f06 | same (the measurement frame) |
| 4 | note 4A 2 (days and dates) | f01 | none | f01 is the clock time |
| 4 | note 4A 4 (`bila`, `jam`) | f01 | none | same |
| 4 | fast pattern 2 («Hari ini hari Khamis.») | f01 | none | same |
| 4 | fast pattern 4 («Bila kelas encik?») | f01 | none | same |
| 4 | fast pattern 6 («sedang», «akan») | f03 | f03, f04 | its second example is «Saya akan balik pukul tujuh.» (f04) |
| 5 | note pattern 4 (`rasa`, `kenapa`) | f04 | f04, f06 | f06 is the «Kenapa / Mengapa / Apa sebab» frame |
| 5 | fast pattern 4 | f04 | f04, f06 | its second example is «Kenapa lambat? Sebab hujan.» |

Checked and kept (the nearest frame, not an exact match): 2A 4 and 2B 4 stay on f08 «Di manakah ___?» (the note teaches «di mana» and the -kah
form; f08 is the only «where» frame); 3C 3 stays on f06 (the measurement frame; the note names the «ketinggian» nouns). Everything else matched.

### 2. Schema: a pattern note links one or more frames

`grammar.notes[].frame` is now `frames`, an array of frame IDs (none when no frame matches). The fast pack's `patterns[].frame` became `frames` for the same
reason (it had the same wrong links). `src/core/guru.ts`, `src/views/guru.ts` (the card shows every linked frame, the heading lists their IDs), the checker
(every ID must exist at or before the chapter, as before) and the unit tests follow. Chapter 1 and every note were converted mechanically.

### 3. Chapter 5 listening

The script has 14 lines. The English said «shadow lines 4, 8 and 12», the Japanese «4・8・10». Both now say 4, 8 and 12: lines 4, 8 and 12 are Tanaka's
adjective, taste and reason sentences (line 10 is the price). I checked every other «shadow lines» sentence in chapters 2 to 9: each English and Japanese
pair agrees and every line number is inside its script (4A 4, 8, 14 of 18; 4B 2, 8, 16 of 19; 6: 2, 4, 10 of 16; 7: 3, 5, 7 of 19; 8: 10, 11, 14 of 18;
9: 4, 6, 12 of 16).

### 4. Culture sources named

- Chapter 3, unit 3B: `Bank «Negara» Malaysia, rounding mechanism for cash payments, 1 April 2008` added to the sources (the paragraph on rounded cash
  totals had only the generic card-notes source). The facts are unchanged.
- Chapter 4, unit 4A: the list already held the Department of Labour line, but Cikgu's source line had been split at the semicolons inside its brackets
  (three sources were cut into fragments). Rebuilt as five sources, the last `Department of Labour Peninsular Malaysia: Employment Act 1955 as amended by the
  Employment (Amendment) Act 2022, in force 1 January 2023 (the 45-hour week)`. The facts are unchanged.
- The same split had also broken the chapter 5 sources (Wikipedia, CIA World Factbook, Britannica: fragments such as «Rank 3, not checked against a primary
  source)»); rebuilt as five sources with a `source_note`. Chapter 4B's register note moved from the source list to `source_note`.

### 5. Japanese pairs (openers, listening, fast packs)

Cikgu Sensai often prints one Japanese line after several English lines (before / after class and the self-study figure; role A and the change of plan; the
three lines of «Your turn»). The earlier ports put that one Japanese line on the first (or the last) English line. Every pair in the openers, listening
sheets and fast packs of chapters 2 to 5 was compared; these were wrong and are fixed (each Cikgu line is split by sentence onto the English line it
translates, nothing rewritten):

- **Chapter 2**: the opener's «Self-study» lines of 2A and 2B (before class / after class, the planning figure: the one Japanese line covered both English lines; now «授業前…» is on «Before class» and
  «授業後…» on «After class»); the listening sheets' «After listening» of the morning meeting and of the Tanaka family (the second sentence belongs to «Then introduce yourself / your own family»); the
  fast pack's task (role A, then «変更：…» on the change of plan) and its self-study guide (before / after / expected study: three lines).
- **Chapter 3**: the fast pack's task (the goal sentence on role A, «途中で品物と支払方法を変えます。» on the change of plan) and guide («授業後…» on «After class», «自習約9〜10時間（目安）。» on «Expected study»).
- **Chapter 4**: the fast pack's task (role A's sentence, «変更：…» on the change of plan; the whole text had sat on the change-of-plan line) and guide; the opener's scene lines (the Japanese had been written
  inside the English; scene names now as Kata-Kata writes them: «Hujan petang» と「海辺で休暇」, «Satu hari Encik Tanaka» と «Bangun pagi»).
- **Chapter 5**: the opener's scene line (「赤ちゃんの写真」と「ママックでのんびり」 for the two scenes whose Malay titles fail the ledger), the fast pack's task and guide, the writing block's «Your turn» (Parts 1 to 3).

Also fixed: Japanese that had been left inside an English string (` / 授業前：…`, four lines in 4A and 4B, two in chapter 5, the two writing prompts in
chapter 4, one in chapter 5 and the markers drill's bridge line) now sits in `ja`. Loose but not mismatched, kept: chapter 3 fast task A's Japanese
(«目標：…») summarises the whole task; chapter 4 fast `remember` leaves out one quoted example.

### Found while checking (also fixed, content only)

- **Drill 1 instruction dropped.** In chapters 3, 4 and 5 the Instructions line of «Drill 1 · Pattern table» («Read every combination aloud, then cover the line and
  say it again.» / «Read the numbered combinations aloud.») had been left out; it is back in `parts[0].setup` (six drills).
- **Revision headings.** «Revision · 復習 · …» (Japanese in the middle of an English string) is now `en` «Revision · …» and `ja` «復習» (8 groups, chapters 3 to 5).
- **Reading answers.** The numbers («1. », «2. ») left in the answers of chapter 4 and 5 reading sheets (20 answers) are removed; the page numbers by order.
- **Chapter 5 writing block.** The one Japanese line «パート1：… パート2：… パート3：…» sat on Part 1; each part has its own now.

## Structural changes (this is a pull request, AGENTS.md rule 2)

1. `content/schema/guru.schema.json`: `frames` on pattern notes and fast patterns (above).
2. `content/schema/guru-stage.schema.json` (new): format `katakata.guru.stage/1` for a stage entry (see below).
3. `tools/guru-check.mjs`: chapter files and stage files are loaded separately (`loadGuruFiles`, `loadStageFiles`); the Malay check is one function used by
   both; stage checks (schema, file name, cards at or before the stage's last chapter, marks, parallel versions, item maps, Malay); English words spelt like
   ledger entries added to the homograph list: `cafe`, `platform`, `hall`, `town`, `radio`, `had`, `data`. No file in `content/rules/` was touched.
4. Loader: `vite.config.ts` and `src/virtual.d.ts` export `stages` next to `guru` in the same lazy chunk (`virtual:katakata-guru`, now 872 kB, 236 kB gzip, loaded
   only when a teacher opens Guru); `src/core/guru.ts` (`GuruStage`, `loadStages`, `guruSequence`, `stageSectionsOf`).
5. Route and list: `#/guru/stage1[/section[/component]]` (`src/views/guru.ts`); the Guru list shows «Stage 1 · Review and A1 test» right after chapter 9; the
   previous / next buttons of chapter 9 and Stage 1 lead to each other (teaching order). Teacher mode only, no learner data, as the chapter screens.
6. `i18n/en.json`, `ja.json`, `ms.json`: 29 keys each (`guru.stage_*`); `src/styles.css`: a few rules.
7. Tests: `tests/unit/guru.test.ts` 15 to 21 (chapters 6 to 9, frame links, the stage file and its negative cases), `tests/e2e/guru.cjs` (the list order, chapters 6 to 9
   open on the phone, the Stage 1 screens). `content/guru/mentions.json`: 12 new entries, each with its source.

## How chapters 6 to 9 were ported

The same way as chapters 2 to 5, with a scratch converter (not committed) that reads Cikgu Sensai's own component list. Check: run on chapter 5 it reproduces the
committed `c05.json` (every count in the chapter 5 table of [guru-c02-c05-port.md](guru-c02-c05-port.md): 136 examples, 63 drill items, 27 Q&A pairs, …) apart from the
fixes above. Then every file was read for the places a script cannot judge (Japanese pairs, frame links, culture sources, Kata-Kata names). Component IDs, the `unit`
convention (these chapters have one unit), the block times (plan time wins: the test 10 minutes, the culture note 5; chapter 9's second culture note, «Open houses»,
10 minutes, the «free variation» step that uses it) and the Malay marking follow the template. Unmarked Malay in English text was marked by the checker's own list (grammar
point labels, «Encik» in a title); `‹di-›`, `‹me-›`, `‹ber-›` and the other mentions are listed in `mentions.json`.

## Counts, Cikgu Sensai against the port

"Components in the units" differs only because the opener, vocabulary, pattern and teaching plan became one object each. Nothing was dropped.

### Chapter 6

| Type | Cikgu Sensai | Guru c06 |
| --- | --- | --- |
| Components in the units | 19 | 18 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 5 | 5 |
| Plan steps | 22 | 22 |
| Grammar points | 5 | 5 |
| Grammar notes (patterns) | 5 | 5 |
| Grammar Q&A pairs | 30 | 30 |
| Example sentences (one per word line) | 79 | 79 |
| Drills | 8 | 8 |
| Drill items (numbered items and short-dialogue cases) | 64 | 64 |
| Conversations / model turns | 1 / 15 | 1 / 15 |
| Conversation gaps / changed-facts turns | 5 / 15 | 5 / 15 |
| Listening scripts / script lines / questions | 1 / 16 / 10 | 1 / 16 / 10 |
| Reading sheets / text lines / questions | 1 / 7 / 8 | 1 / 7 / 8 |
| Writing blocks / review blocks | 0 / 1 | 0 / 1 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 1 | 1 |
| Task cards / success criteria | 2 / 4 | 2 / 4 |
| Culture notes (EN / JA paragraphs) | 1 (4 / 4) | 1 (4 / 4) |
| Tests / test items | 1 / 20 | 1 / 20 |
| Test items by type (listening / words+grammar / reading / speaking) | 6/9/4/1 | 6/9/4/1 |
| Self-check lines | 4 | 4 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 5 / 5 / 10 | 4 / 20 / 5 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 5 | 5 |

### Chapter 7

| Type | Cikgu Sensai | Guru c07 |
| --- | --- | --- |
| Components in the units | 19 | 18 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 5 | 5 |
| Plan steps | 22 | 22 |
| Grammar points | 5 | 5 |
| Grammar notes (patterns) | 5 | 5 |
| Grammar Q&A pairs | 30 | 30 |
| Example sentences (one per word line) | 139 | 139 |
| Drills | 8 | 8 |
| Drill items (numbered items and short-dialogue cases) | 73 | 73 |
| Conversations / model turns | 1 / 13 | 1 / 13 |
| Conversation gaps / changed-facts turns | 5 / 13 | 5 / 13 |
| Listening scripts / script lines / questions | 1 / 19 / 9 | 1 / 19 / 9 |
| Reading sheets / text lines / questions | 1 / 6 / 8 | 1 / 6 / 8 |
| Writing blocks / review blocks | 1 / 0 | 1 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 2 | 2 |
| Task cards / success criteria | 2 / 3 | 2 / 3 |
| Culture notes (EN / JA paragraphs) | 1 (4 / 4) | 1 (4 / 4) |
| Tests / test items | 1 / 20 | 1 / 20 |
| Test items by type (listening / words+grammar / reading / speaking) | 6/9/4/1 | 6/9/4/1 |
| Self-check lines | 4 | 4 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 5 / 5 / 10 | 4 / 20 / 5 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 3 | 3 |

### Chapter 8

| Type | Cikgu Sensai | Guru c08 |
| --- | --- | --- |
| Components in the units | 18 | 17 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 5 | 5 |
| Plan steps | 22 | 22 |
| Grammar points | 5 | 5 |
| Grammar notes (patterns) | 5 | 5 |
| Grammar Q&A pairs | 30 | 30 |
| Example sentences (one per word line) | 105 | 105 |
| Drills | 8 | 8 |
| Drill items (numbered items and short-dialogue cases) | 71 | 71 |
| Conversations / model turns | 1 / 11 | 1 / 11 |
| Conversation gaps / changed-facts turns | 5 / 11 | 5 / 11 |
| Listening scripts / script lines / questions | 1 / 18 / 9 | 1 / 18 / 9 |
| Reading sheets / text lines / questions | 1 / 7 / 7 | 1 / 7 / 7 |
| Writing blocks / review blocks | 0 / 0 | 0 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 1 | 1 |
| Task cards / success criteria | 2 / 3 | 2 / 3 |
| Culture notes (EN / JA paragraphs) | 1 (4 / 4) | 1 (4 / 4) |
| Tests / test items | 1 / 20 | 1 / 20 |
| Test items by type (listening / words+grammar / reading / speaking) | 6/9/4/1 | 6/9/4/1 |
| Self-check lines | 4 | 4 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 5 / 5 / 10 | 4 / 20 / 5 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 2 | 2 |

### Chapter 9

| Type | Cikgu Sensai | Guru c09 |
| --- | --- | --- |
| Components in the units | 19 | 18 (opener, vocabulary, pattern and teaching plan merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 5 | 5 |
| Plan steps | 22 | 22 |
| Grammar points | 5 | 5 |
| Grammar notes (patterns) | 5 | 5 |
| Grammar Q&A pairs | 30 | 30 |
| Example sentences (one per word line) | 149 | 149 |
| Drills | 8 | 8 |
| Drill items (numbered items and short-dialogue cases) | 74 | 74 |
| Conversations / model turns | 1 / 12 | 1 / 12 |
| Conversation gaps / changed-facts turns | 5 / 11 | 5 / 11 |
| Listening scripts / script lines / questions | 1 / 16 / 9 | 1 / 16 / 9 |
| Reading sheets / text lines / questions | 1 / 9 / 9 | 1 / 9 / 9 |
| Writing blocks / review blocks | 0 / 0 | 0 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 1 | 1 |
| Task cards / success criteria | 2 / 3 | 2 / 3 |
| Culture notes (EN / JA paragraphs) | 2 (10 / 10) | 2 (10 / 10) |
| Tests / test items | 1 / 21 | 1 / 21 |
| Test items by type (listening / words+grammar / reading / speaking) | 6/10/4/1 | 6/10/4/1 |
| Self-check lines | 4 | 4 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 5 / 5 / 10 | 4 / 20 / 5 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 6 | 6 |

### Stage 1

| Type | Cikgu Sensai | Guru stage1 |
| --- | --- | --- |
| Components | 11 (review, 8 test papers, listening scripts, administration sheet) and the record | 1 review sheet, 8 papers, 1 administration sheet, 1 record; the scripts are in the listening papers (and the Scripts tab) |
| Review sections / lines / key lines | 6 / 167 / 19 | 6 / 167 / 19 |
| Review model turns (six days or places) | 72 | 72 |
| Can-do self-check (chapters / checks) | 9 / 23 | 9 / 23 |
| Test versions / papers per version | 2 / 4 | 2 / 4 |
| Items per version, listening / reading / writing / speaking | 10 / 10 / 2 / 5 (27) | 10 / 10 / 2 / 5 (27) |
| Marks per section / total | 20 / 80 | 20 / 80 |
| Listening tasks / script lines per version | 5 / 27 | 5 / 27 |
| Reading parts / text lines (A, B) | 4 / 22, 19 | 4 / 22, 19 |
| Writing form lines per version | 11 | 11 |
| Compulsory chapter 6 items per version | 1 listening item (L5) and speaking card 2 | 1 listening item (A-L5, B-L5) and card 2, both flagged |
| Administration sheet sections / lines / key lines | 8 / 101 / 2 | 8 / 101 / 2 |
| Pass mark | 48 of 80, at least 10 of 20 in each section | same, shown as teacher guidance; nothing in the app checks it |
| ‹…› mentions | 1 («se-») | 1 |

## The Stage 1 entry

`content/guru/ms/stage1.json`, format `katakata.guru.stage/1` ([schema](../content/schema/guru-stage.schema.json)), shown at `#/guru/stage1` after chapter 9:

- **Stage review** (the 45-minute block): Cikgu's sheet as it is (goal and the week, recall, the model by day, role cards, read and write, the can-do self-check) with
  its teacher key (timing, answers, where every Kata-Kata frame of chapters 1 to 9 comes back).
- **A1 test**: an overview (four sections of 20 marks; the pass mark 48 of 80 with at least 10 of 20 in each section, **teacher guidance, not a gate**; the compulsory
  chapter 6 items), then the eight papers (versions A and B; listening, reading, writing, speaking). Each item has its prompt, marks, the chapters it tests, its
  answer or rubric (hidden until R), the Kata-Kata cards it tests, and for the speaking cards the tasks and the examiner's lines.
- **Listening scripts** (teacher): the texts the teacher reads, by version and task.
- **Administration** (the sheet): what the test is, timing, materials, running it, scoring and the pass mark, the item maps of both versions, the result sheet.
- **Record**: the CEFR level (A1), the completion label «Malay A1 · Stage 1 complete», its rule, and «learner records: none».

Checks (blocking): the schema; the cards the items test exist and are at or before chapter 9; item IDs are unique and belong to their version and paper; every
paper adds up to 20 marks (speaking: the self-introduction, the compulsory card and one other card); the two versions have the same items and marks; every chapter has an item in
each version; each version has one compulsory comparison item and one compulsory card, both testing chapter 6; the administration sheet's item maps equal the items;
the pass mark is not above the marks; and every Malay string passes the shared stage rules at chapter 9 (unit `guru-stage1`, after the core packs of chapters 1 to 9).
All of it passed without a ledger change. `ja_review` is `pending`.

Not carried over: Cikgu's catalogue record listed the paper IDs, the item-to-chapter map and the compulsory item codes; they are derived from the items here, not repeated.

## Cikgu Sensai against Kata-Kata (Kata-Kata wins)

The Guru page shows Kata-Kata's card (term, gloss, Japanese) and frame by ID, so a difference in the card is not copied; the lists below are for the record. Where Cikgu's
line carries a register label the card lacks, the label stays on the example (`spoken`, `formal`). Differences in the text itself:

Every chapter (6 to 9):

- Sedia Kelas card counts left out of «Before class» lines; the counts of «all N cards» in the fast-pack guide were checked against the packs (37, 65, 47, 42: equal).
- Dunia scene names are written «…» when every word passes the ledger at the chapter. «Simpulan bahasa harian» (chapter 9) does not, so the text says "Everyday idioms"
  (Japanese 「毎日の慣用句」). The other Dunia scenes of these chapters pass: «Main badminton», «Di ruang tamu», «Telefon baru», «Lintas jalan», «Beli baju», «Rumah terbuka».
- The Dunia word counts in the fast-pack guide («Main badminton» 14 words, chapter 7's three scenes 33 words, «Beli baju» 11 words) were left out: the Kata-Kata scenes
  have 15, 37 (14 + 12 + 11) and 12 cards. The extra cards are «badminton» (c06), «jumpa» (Di ruang tamu), «tunggu», «cepat», «hati-hati» (Lintas jalan) and «baju» (c08). Chapter 9's
  counts (19 and 14) are equal.
- Japanese scene names are Kata-Kata's (`title.ja`).
- Cikgu joined Dunia scene names in Japanese lines without a separator; they are separated with «、».

Chapter 6: the opener, plan and fast guide name the Kata-Kata Dunia scene «Main badminton»; Cikgu's note «The Kata-Kata scene uses ‹dekat›, ‹jauh› and the abbreviation LRT»
was about the old condo scene: Kata-Kata's scenario was rewritten without them in the chapter 6 clean-up, and the sentence now says so (the mention sources of ‹dekat›
and ‹jauh› too). Fast patterns relinked (above in Part A's spirit): 2 `sama … dengan` f02 → f03, 4 `sangat` / `terlalu` f04 → f06, 1 and 5 gain f02 and f07.

Chapter 7: Cikgu's note «The Kata-Kata card ms-c07-024 and its frame still teach «jalan lurus»; they are being fixed there» is out of date: the card now says to use «terus» for
directions and frame f03 reads «Jalan terus, kemudian belok …»; the sentence says so. The culture note's source `ms-c07-009` was merged into `ms-c04-019` (Cikgu's own text says so; the card list is
`ms-c04-019` and not the removed card).

Chapter 8: nothing beyond the list below. Cikgu's source line named a Sinar Harian column on «Peraturan D-M»; «peraturan» has no ledger row, so the source says "the noun-then-modifier rule" (see
the words below).

Chapter 9: Cikgu lists frames f01 to f05 for every component; Kata-Kata also has f06 (the doer before the verb, no ‹di-›), which Cikgu's own key says «sits inside pattern 3». Pattern 3 now links f03 and f06,
every component's `frames` and the plan text list f01 to f06. «The stage review and the A1 test come after this unit and wait for Sam» (four places) now says "(Guru: Stage 1)". The title and the grammar labels
write the affix as ‹di-›. «The 13 Raya words» is «The 13 «Hari Raya» words» (the ledger has «Hari Raya», not «Raya» alone).

### Vocabulary lines (Cikgu's line against the Kata-Kata card)

Chapter 6:

- vocab L-0268 → ms-c06-004: gloss_en Cikgu «same; «sama» + adjective + «dengan» = as … as» / Kata-Kata «same»
- vocab L-0269 → ms-c06-005: gloss_en Cikgu «as tall as (a whole word; ‹se-› + «tinggi» in the Kata-Kata note)» / Kata-Kata «as tall as»
- vocab L-0270 → ms-c06-006: gloss_en Cikgu «as expensive as (a whole word; ‹se-› + «mahal» in the Kata-Kata note)» / Kata-Kata «as expensive as»
- vocab L-0275 → ms-c06-012: gloss_en Cikgu «cheapest (a whole word; the same as «paling murah»)» / Kata-Kata «cheapest»
- vocab L-0276 → ms-c06-013: gloss_en Cikgu «biggest (a whole word; the same as «paling besar»)» / Kata-Kata «biggest»
- vocab L-0277 → ms-c06-014: gloss_en Cikgu «best (a whole word, from «baik»; the same as «paling baik»)» / Kata-Kata «best»
- vocab L-0278 → ms-c06-015: gloss_en Cikgu «most beautiful (a whole word; the same as «paling cantik»)» / Kata-Kata «most beautiful»
- vocab L-0272 → ms-c06-009: gloss_en Cikgu «very (formal; «sangat» is the everyday word)» / Kata-Kata «very (formal)»
- vocab L-0273 → ms-c06-010: gloss_en Cikgu «too, excessively (more than you want)» / Kata-Kata «too (excessively)»
- vocab L-0279 → ms-c06-016: gloss_en Cikgu «which one, which (in «kondo yang mana?»)» / Kata-Kata «which one»
- vocab L-0284 → ms-c06-022: gloss_en Cikgu «old (things); in chapter 7: long (time)» / Kata-Kata «old (things); long (time)»
- vocab L-0285 → ms-c06-023: gloss_en Cikgu «easy (standard «mudah»; spoken «senang»)» / Kata-Kata «easy»
- vocab L-0497 → ms-c06-025: gloss_en Cikgu «fast, quick» / Kata-Kata «fast»; gloss_ja Cikgu «速い・早く» / Kata-Kata «速い»
- vocab L-1053 → ms-c06-037: gloss_en Cikgu «spacious, roomy (the opposite of «sempit»)» / Kata-Kata «spacious, roomy»
- vocab L-1052 → ms-c06-036: gloss_en Cikgu «room (also in «bilik tidur» = bedroom, «bilik air» = bathroom); counts the rooms of a home» / Kata-Kata «room (bilik tidur = bedroom)»; gloss_ja Cikgu «部屋（«bilik tidur»＝寝室、«bilik air»＝浴室）。家の部屋数を数える» / Kata-Kata «部屋»
- vocab L-1051 → ms-c06-035: gloss_en Cikgu «rent (the money you pay for the home, «sewa … setiap bulan» = rent every month)» / Kata-Kata «rent (sewa sebulan = rent per month)»; gloss_ja Cikgu «家賃・賃貸料（«sewa … setiap bulan»＝毎月の家賃）» / Kata-Kata «家賃・賃貸料»
- vocab L-0982 → ms-d-sukan-badminton-15: gloss_en Cikgu «to win («kalah» is the opposite: to lose)» / Kata-Kata «to win (opposite: kalah)»; gloss_ja Cikgu «勝つ（反対は «kalah»）» / Kata-Kata «勝つ（反対は kalah）»
- vocab L-0195 → ms-c04-041: gloss_en Cikgu «new (chapter 6); just (chapter 4: «baru sampai»)» / Kata-Kata «just (now); new»
- vocab L-0188 → ms-c04-034: gloss_en Cikgu «very, after an adjective (chapter 6); once (chapter 4)» / Kata-Kata «once»; gloss_ja Cikgu «とても（形容詞のあと、第6章）；一回（第4章）» / Kata-Kata «一回»
- vocab L-0215 → ms-c05-007: gloss_en Cikgu «but (spoken «tapi»)» / Kata-Kata «but»
- vocab L-0688 → ms-c05-059: gloss_en Cikgu «because; the reason (an answer to «kenapa»)» / Kata-Kata «Reason; because»
- vocab L-1009 → ms-c05-061: gloss_en Cikgu «why (same as «mengapa» and «apa sebab»)» / Kata-Kata «why (same as mengapa and apa sebab)»
- vocab L-0968 → ms-c02-066: gloss_en Cikgu «the shuttlecock sport» / Kata-Kata «badminton (also: bulu tangkis)»

Chapter 7:

- vocab L-0305 → ms-c07-010: gloss_en Cikgu «behind, at the back» / Kata-Kata «behind, back»
- vocab L-0306 → ms-c07-011: gloss_en Cikgu «above, up, upstairs» / Kata-Kata «above, on, upstairs»
- vocab L-0307 → ms-c07-012: gloss_en Cikgu «below, down, downstairs» / Kata-Kata «below, under, downstairs»
- vocab L-0296 → ms-c07-001: gloss_en Cikgu «to (the place you go to); «pergi ke pejabat» is the standard form, «pergi kerja» the everyday one» / Kata-Kata «to (direction)»
- vocab L-0297 → ms-c07-002: gloss_en Cikgu «where to (answer: «ke» + the place)» / Kata-Kata «where to»
- vocab L-0298 → ms-c07-003: gloss_en Cikgu «where from (answer: «dari» + the place)» / Kata-Kata «where from»
- vocab L-0318 → ms-c07-024: gloss_en Cikgu «straight (of a road or line); for directions say «terus»» / Kata-Kata «straight»; gloss_ja Cikgu «まっすぐな（道や線の形）；道案内では «terus» と言う» / Kata-Kata «まっすぐ»
- vocab L-1059 → ms-c07-062: gloss_en Cikgu «kilometre (for longer distances; «meter» for short ones)» / Kata-Kata «kilometre»; gloss_ja Cikgu «キロメートル（長い距離。短い距離は «meter»）» / Kata-Kata «キロメートル»
- vocab L-1063 → ms-c07-066: gloss_en Cikgu «per month, a month («Tiga ribu ringgit sebulan.»); taught as a whole word» / Kata-Kata «per month; one month (sewa sebulan = rent per month)»; gloss_ja Cikgu «1か月につき・月に（«Tiga ribu ringgit sebulan.»）；ひとかたまりの語として学ぶ» / Kata-Kata «1か月・月に»
- vocab L-0321 → ms-c07-027: gloss_en Cikgu «road; to walk, to go» / Kata-Kata «road; to walk, go»
- vocab L-0323 → ms-c07-029: gloss_en Cikgu «to go up; to ride, take (a bus, train, taxi)» / Kata-Kata «to go up; to ride (transport)»
- vocab L-0341 → ms-c07-048: gloss_en Cikgu «if, when (a condition: «Kalau jauh, naik teksi.»)» / Kata-Kata «if»
- vocab L-1060 → ms-c07-063: gloss_en Cikgu «straight on, straight ahead («jalan terus», «pergi terus», «terus depan»)» / Kata-Kata «straight on; directly (terus depan = straight ahead)»; gloss_ja Cikgu «まっすぐ（«jalan terus»・«pergi terus»・«terus depan»）» / Kata-Kata «まっすぐ・そのまま»
- vocab L-1062 → ms-c07-065: gloss_en Cikgu «do not (before a verb: «Jangan belok kiri.»)» / Kata-Kata «do not (negative command)»; gloss_ja Cikgu «〜しないで（動詞の前：«Jangan belok kiri.»）» / Kata-Kata «〜しないで・〜するな»
- vocab L-1015 → ms-c07-056: gloss_en Cikgu «crossing («lintasan pejalan kaki» = pedestrian crossing)» / Kata-Kata «crossing (lintasan pejalan kaki = pedestrian crossing)»; gloss_ja Cikgu «横断箇所（«lintasan pejalan kaki»＝歩行者用横断歩道）» / Kata-Kata «横断歩道・渡る場所»
- vocab L-0337 → ms-c07-043: gloss_en Cikgu «mosque (a place of worship; here only a landmark)» / Kata-Kata «mosque»; gloss_ja Cikgu «モスク（礼拝の場。ここでは目印として使うだけ）» / Kata-Kata «モスク»
- vocab L-1054 → ms-c07-057: gloss_en Cikgu «church (a place of worship; here only a landmark)» / Kata-Kata «church»; gloss_ja Cikgu «教会（礼拝の場。ここでは目印として使うだけ）» / Kata-Kata «教会»
- vocab L-1055 → ms-c07-058: gloss_en Cikgu «Hindu temple (here only a landmark)» / Kata-Kata «Hindu temple»; gloss_ja Cikgu «ヒンドゥー教寺院（ここでは目印として使うだけ）» / Kata-Kata «ヒンドゥー教寺院»
- vocab L-1056 → ms-c07-059: gloss_en Cikgu «Chinese temple (here only a landmark)» / Kata-Kata «Chinese temple»; gloss_ja Cikgu «中国寺院（廟）（ここでは目印として使うだけ）» / Kata-Kata «中国寺院（廟）»
- vocab L-1057 → ms-c07-060: gloss_en Cikgu «Sikh temple (here only a landmark)» / Kata-Kata «Sikh temple»; gloss_ja Cikgu «シク教寺院（ここでは目印として使うだけ）» / Kata-Kata «シク教寺院（グルドワラ）»
- vocab L-1058 → ms-c07-061: gloss_en Cikgu «a small prayer hall (here only a landmark)» / Kata-Kata «small prayer hall»; gloss_ja Cikgu «スラウ、小さな礼拝所（ここでは目印として使うだけ）» / Kata-Kata «礼拝所（スラウ）»
- vocab L-0342 → ms-c07-049: term Cikgu «jam» / Kata-Kata «jam (spoken)»; gloss_en Cikgu «heavy traffic (spoken; «jam» is also an hour, chapter 4); say «kalau tidak jam / sesak»» / Kata-Kata «traffic jam»; gloss_ja Cikgu «渋滞（話し言葉。«jam» には「時間」の意味もある、第4章）；«kalau tidak jam / sesak» と言う» / Kata-Kata «渋滞»
- vocab L-0620 → ms-c07-050: gloss_en Cikgu «crowded, jammed (of traffic); standard; beside spoken «jam»: «kalau tidak jam / sesak»» / Kata-Kata «Crowded; jammed (of traffic)»; gloss_ja Cikgu «混んでいる・渋滞している；標準の語；話し言葉の «jam» と並べて «kalau tidak jam / sesak»» / Kata-Kata «混んでいる、渋滞している»
- vocab L-0577 → ms-d-rumah-ruang-tamu-14: gloss_en Cikgu «to look, to watch (everyday speech)» / Kata-Kata «to watch, look»; gloss_ja Cikgu «見る（日常の話し言葉）» / Kata-Kata «見る»
- vocab L-0019 → ms-c01-019: gloss_en Cikgu «excuse me, may I ask (to start a question to a stranger)» / Kata-Kata «excuse me, may I ask»; gloss_ja Cikgu «すみません、ちょっとおたずねします（見知らぬ人に声をかける）» / Kata-Kata «ちょっとお尋ねします»
- vocab L-0576 → ms-c01-024: gloss_en Cikgu «to find; to meet» / Kata-Kata «to meet, see (someone)»; gloss_ja Cikgu «見つける・会う» / Kata-Kata «会う»
- vocab L-0065 → ms-c02-030: gloss_en Cikgu «work; to work («pergi kerja» is everyday speech; «pergi ke pejabat» is the standard form)» / Kata-Kata «work; to work (spoken)»
- vocab L-1000 → ms-c03-068: gloss_en Cikgu «only (standard «sahaja»; spoken «saja»)» / Kata-Kata «only (sahaja standard; saja spoken)»
- vocab L-0202 → ms-c04-049: gloss_en Cikgu «to go back, return home («balik rumah» everyday; «balik ke rumah» standard)» / Kata-Kata «to go back, return home»
- vocab L-0158 → ms-c04-004: gloss_en Cikgu «hour (a length of time), clock» / Kata-Kata «hour (duration); clock, watch»
- vocab L-0173 → ms-c04-019: term Cikgu «depan / hadapan» / Kata-Kata «depan»; gloss_en Cikgu «front («hadapan» is the more formal word); in chapter 4: next, «minggu depan»» / Kata-Kata «next (time); front»; gloss_ja Cikgu «前（«hadapan» は改まった言い方）；第4章では「次の」（«minggu depan»）» / Kata-Kata «次の；前»
- vocab L-0213 → ms-c05-005: gloss_en Cikgu «to want (spoken «nak»)» / Kata-Kata «to want»
- vocab L-0215 → ms-c05-007: gloss_en Cikgu «but (spoken «tapi»)» / Kata-Kata «but»
- vocab L-0284 → ms-c06-022: gloss_en Cikgu «old (things; chapter 6); long (time; chapter 7: «Berapa lama?»)» / Kata-Kata «old (things); long (time)»
- vocab L-1052 → ms-c06-036: gloss_en Cikgu «room («bilik tidur» = bedroom, «bilik air» = bathroom)» / Kata-Kata «room (bilik tidur = bedroom)»; gloss_ja Cikgu «部屋（«bilik tidur»＝寝室、«bilik air»＝浴室）» / Kata-Kata «部屋»
- vocab L-0497 → ms-c06-025: gloss_en Cikgu «quick, fast» / Kata-Kata «fast»; gloss_ja Cikgu «速い・早く» / Kata-Kata «速い»
- vocab L-0279 → ms-c06-016: gloss_en Cikgu «which one, which (in «pintu keluar yang mana?»)» / Kata-Kata «which one»

Chapter 8:

- vocab L-0343 → ms-c08-002: gloss_en Cikgu «counter for animals (lit. tail): fish, cats, chickens; one = «seekor» or «satu ekor»» / Kata-Kata «counter: animals (lit. tail)»; gloss_ja Cikgu «動物を数える語（もとは「しっぽ」）：〜匹・〜羽；1つ＝«seekor»または«satu ekor»» / Kata-Kata «〜匹・〜頭・〜羽»
- vocab L-0344 → ms-c08-004: gloss_en Cikgu «counter for small round things (lit. seed): eggs, apples; one = «sebiji» or «satu biji»» / Kata-Kata «counter: small round things (lit. seed)»; gloss_ja Cikgu «小さくて丸いものを数える語（もとは「種」）：〜個；1つ＝«sebiji»または«satu biji»» / Kata-Kata «〜個»
- vocab L-0345 → ms-c08-005: gloss_en Cikgu «counter for long thin things (lit. stem): pens, trees; one = «sebatang» or «satu batang»» / Kata-Kata «counter: long thin things (lit. stem)»; gloss_ja Cikgu «細長いものを数える語（もとは「茎」）：〜本；1つ＝«sebatang»または«satu batang»» / Kata-Kata «〜本»
- vocab L-0346 → ms-c08-006: gloss_en Cikgu «counter for thin sheets and clothing (lit. strand): shirts, paper; one = «sehelai» or «satu helai»» / Kata-Kata «counter: thin sheets, clothing, hair (lit. strand)»; gloss_ja Cikgu «薄いもの・衣類を数える語（もとは「ひとすじ」）：〜枚；1つ＝«sehelai»または«satu helai»» / Kata-Kata «〜枚・〜本（髪）»
- vocab L-0347 → ms-c08-007: gloss_en Cikgu «counter for flat pieces: slices of bread, photos; one = «sekeping» or «satu keping»» / Kata-Kata «counter: flat pieces (paper, photos, slices)»; gloss_ja Cikgu «平たい一片を数える語：〜枚・〜切れ；1つ＝«sekeping»または«satu keping»» / Kata-Kata «〜枚»
- vocab L-0348 → ms-c08-008: gloss_en Cikgu «counter for letters (lit. shoot); a formal counter, mostly seen in writing; one = «sepucuk» or «satu pucuk»» / Kata-Kata «counter: letters (lit. shoot)»; gloss_ja Cikgu «手紙を数える語（もとは「新芽」）：〜通；改まった助数詞で、おもに書き言葉；1つ＝«sepucuk»または«satu pucuk»» / Kata-Kata «〜通»
- vocab L-0349 → ms-c08-009: gloss_en Cikgu «counter for flowers (lit. bud); one = «sekuntum» or «satu kuntum»» / Kata-Kata «counter: flowers (lit. bud)»; gloss_ja Cikgu «花を数える語（もとは「つぼみ」）：〜輪；1つ＝«sekuntum»または«satu kuntum»» / Kata-Kata «〜輪»
- vocab L-0350 → ms-c08-011: gloss_en Cikgu «counter for pairs: shoes, socks; one = «sepasang» or «satu pasang»» / Kata-Kata «counter: pairs»; gloss_ja Cikgu «対のものを数える語：〜足・〜組；1つ＝«sepasang»または«satu pasang»» / Kata-Kata «〜足・〜組»
- vocab L-0351 → ms-c08-012: gloss_en Cikgu «counter for segments or cloves: garlic, fruit; one = «seulas» or «satu ulas»» / Kata-Kata «counter: segments (durian, orange)»; gloss_ja Cikgu «房・かけを数える語：〜かけ・〜房；1つ＝«seulas»または«satu ulas»» / Kata-Kata «〜房»
- vocab L-0352 → ms-c08-013: gloss_en Cikgu «counter for copies of newspapers and books; a formal counter, mostly seen in writing (in a shop people say «surat khabar» alone); one = «senaskhah» or «satu naskhah»» / Kata-Kata «counter: copies of books, newspapers»; gloss_ja Cikgu «新聞や本の部数を数える語；改まった助数詞で、おもに書き言葉（店では «surat khabar» だけで言う）；1つ＝«senaskhah»または«satu naskhah»» / Kata-Kata «〜冊・〜部»
- vocab L-0360 → ms-c08-021: gloss_en Cikgu «one animal; a whole word, the same as «satu ekor»» / Kata-Kata «one (animal)»; gloss_ja Cikgu «動物1匹；ひとかたまりの語（«satu ekor» と同じ）» / Kata-Kata «1匹»
- vocab L-0361 → ms-c08-022: gloss_en Cikgu «one small round thing; a whole word, the same as «satu biji»» / Kata-Kata «one (small round thing)»; gloss_ja Cikgu «小さくて丸いもの1個；ひとかたまりの語（«satu biji» と同じ）» / Kata-Kata «1個»
- vocab L-0362 → ms-c08-023: gloss_en Cikgu «one large or general thing (a shop, a car); the same as «satu buah»» / Kata-Kata «one (large / general object)»; gloss_ja Cikgu «大きいもの・一般のもの1つ（店、車）；«satu buah» と同じ» / Kata-Kata «1台・1軒»
- vocab L-1067 → ms-c08-003: gloss_en Cikgu «counter for large objects, buildings, vehicles and books: «dua buah kereta»; one = «sebuah». «buah» as fruit is a different entry» / Kata-Kata «counter: large objects, buildings, vehicles, books (lit. fruit)»; gloss_ja Cikgu «大きな物・建物・乗り物・本などを数える助数詞：«dua buah kereta»；1つは «sebuah»。果物の «buah» は別の項目» / Kata-Kata «〜台・〜軒・〜冊など»
- vocab L-0353 → ms-c08-014: gloss_en Cikgu «counter for packets and takeaway packs; also the verb to wrap («Tolong bungkus.»); one = «sebungkus» or «satu bungkus»» / Kata-Kata «counter: packets, takeaway packs; to wrap»; gloss_ja Cikgu «包み・持ち帰りの1包みを数える語；動詞「包む」でもある（«Tolong bungkus.»）；1つ＝«sebungkus»または«satu bungkus»» / Kata-Kata «〜包み；包む・持ち帰り»
- vocab L-0354 → ms-c08-015: gloss_en Cikgu «counter for cups; one = «secawan» or «satu cawan»» / Kata-Kata «counter: cups»; gloss_ja Cikgu «カップを数える語：〜杯；1つ＝«secawan»または«satu cawan»» / Kata-Kata «〜杯»
- vocab L-0355 → ms-c08-016: gloss_en Cikgu «counter for plates; one = «sepinggan» or «satu pinggan»» / Kata-Kata «counter: plates»; gloss_ja Cikgu «皿を数える語：〜皿；1つ＝«sepinggan»または«satu pinggan»» / Kata-Kata «〜皿»
- vocab L-0356 → ms-c08-017: gloss_en Cikgu «counter for bowls; one = «semangkuk» or «satu mangkuk»» / Kata-Kata «counter: bowls»; gloss_ja Cikgu «椀・どんぶりを数える語：〜杯；1つ＝«semangkuk»または«satu mangkuk»» / Kata-Kata «〜杯（丼）»
- vocab L-0357 → ms-c08-018: gloss_en Cikgu «counter for bottles; one = «sebotol» or «satu botol»» / Kata-Kata «counter: bottles»; gloss_ja Cikgu «瓶を数える語：〜本；1つ＝«sebotol»または«satu botol»» / Kata-Kata «〜本（瓶）»
- vocab L-0358 → ms-c08-019: gloss_en Cikgu «counter for cans; one = «setin» or «satu tin»» / Kata-Kata «counter: cans»; gloss_ja Cikgu «缶を数える語：〜缶；1つ＝«setin»または«satu tin»» / Kata-Kata «〜缶»
- vocab L-0359 → ms-c08-020: gloss_en Cikgu «counter for boxes; one = «sekotak» or «satu kotak»» / Kata-Kata «counter: boxes»; gloss_ja Cikgu «箱を数える語：〜箱；1つ＝«sekotak»または«satu kotak»» / Kata-Kata «〜箱»
- vocab L-0369 → ms-c08-035: gloss_en Cikgu «newspaper (two words)» / Kata-Kata «newspaper»; gloss_ja Cikgu «新聞（二語）» / Kata-Kata «新聞»
- vocab L-0500 → ms-c08-031: gloss_en Cikgu «shirt, top (also in the Dunia scene "Beli baju")» / Kata-Kata «shirt, top»; gloss_ja Cikgu «シャツ・上着（Dunia の場面にも出る）» / Kata-Kata «シャツ・服»
- vocab L-1064 → ms-c08-044: gloss_en Cikgu «a rice dish: rice cooked in coconut milk, served with sambal and other sides» / Kata-Kata «nasi lemak (rice cooked in coconut milk, with sambal and sides)»; gloss_ja Cikgu «ナシレマ（ココナッツミルクで炊いたご飯。サンバルなどが付く）» / Kata-Kata «ナシレマ（ココナッツミルクで炊いたご飯、サンバルとおかず付き）»
- vocab L-1065 → ms-c08-045: gloss_en Cikgu «stall (a food or market stall)» / Kata-Kata «stall (food or market stall)»; gloss_ja Cikgu «屋台（食べ物や市場の屋台）» / Kata-Kata «屋台»
- vocab L-1066 → ms-c08-046: gloss_en Cikgu «to add; more: «Tambah satu lagi.» = one more» / Kata-Kata «to add; more (tambah satu lagi = one more)»; gloss_ja Cikgu «追加する・もう一つ：«Tambah satu lagi.»＝もう一つ追加» / Kata-Kata «追加する・もう一つ»
- vocab L-1068 → ms-c08-047: term Cikgu «pisang goreng» / Kata-Kata «pisang goreng / goreng pisang»; gloss_en Cikgu «banana fritters. «pisang goreng» is the standard order of the words; «goreng pisang» is the everyday name heard at stalls» / Kata-Kata «banana fritters»; gloss_ja Cikgu «揚げバナナ。標準の語順は «pisang goreng»、屋台では «goreng pisang» とも言う» / Kata-Kata «揚げバナナ»
- vocab L-1069 → ms-c08-048: gloss_en Cikgu «a chewy fish-sausage snack (the ledger calls it a Terengganu speciality)» / Kata-Kata «keropok lekor (chewy fish sausage snack, a Terengganu speciality)»; gloss_ja Cikgu «魚のすり身のソーセージ状のおやつ（台帳ではトレンガヌ名物）» / Kata-Kata «ケロポック・レコール（魚のソーセージ状のおやつ、トレンガヌ名物）»
- vocab L-0374 → ms-c08-041: gloss_en Cikgu «all, everything, altogether («Semua dua puluh ringgit.»)» / Kata-Kata «all, everything»; gloss_ja Cikgu «全部・すべて・合計で（«Semua dua puluh ringgit.»）» / Kata-Kata «全部»
- vocab L-0375 → ms-c08-042: gloss_en Cikgu «please (asking for help or a favour): «Tolong bungkus.»» / Kata-Kata «please (help me)»; gloss_ja Cikgu «〜してください（お願い）：«Tolong bungkus.»» / Kata-Kata «〜してください»
- vocab L-0376 → ms-c08-043: gloss_en Cikgu «Eat here or take away? (what a stall asks you)» / Kata-Kata «Eat here or take away?»; gloss_ja Cikgu «店内ですか、持ち帰りですか（店でたずねられる）» / Kata-Kata «店内ですか、持ち帰りですか»
- vocab L-0502 → ms-d-pakaian-kedai-03: gloss_en Cikgu «socks (both spellings)» / Kata-Kata «socks»; gloss_ja Cikgu «靴下（どちらの綴りも使う）» / Kata-Kata «靴下»
- vocab L-0672 → ms-c01-026: term Cikgu «jumpa lagi» / Kata-Kata «Jumpa lagi!»; gloss_en Cikgu «See you again; see you around» / Kata-Kata «See you again!»; gloss_ja Cikgu «またね、またお会いしましょう» / Kata-Kata «またね»
- vocab L-0100 → ms-c03-002: gloss_en Cikgu «one («satu» + counter: «satu botol»)» / Kata-Kata «one»; gloss_ja Cikgu «1つ（«satu» ＋ 助数詞：«satu botol»）» / Kata-Kata «1»
- vocab L-0118 → ms-c03-020: gloss_en Cikgu «the Malaysian currency (RM)» / Kata-Kata «ringgit (RM)»; gloss_ja Cikgu «マレーシアの通貨（RM）» / Kata-Kata «リンギット»
- vocab L-0119 → ms-c03-021: gloss_en Cikgu «one hundredth of a «ringgit»» / Kata-Kata «sen (1/100 ringgit)»; gloss_ja Cikgu «1リンギットの100分の1» / Kata-Kata «セン»
- vocab L-0058 → ms-c02-023: gloss_en Cikgu «person; also the counter for people: «tiga orang»; one person = «seorang»» / Kata-Kata «person»; gloss_ja Cikgu «人；人を数える語でもある：«tiga orang»；1人は «seorang»» / Kata-Kata «人»
- vocab L-0514 → ms-d-pasar-pagi-03: gloss_en Cikgu «fruit (chapter 3); the counter «buah» is the separate entry L-1067» / Kata-Kata «fruit»; gloss_ja Cikgu «果物（第3章）；助数詞の «buah» は別の項目 L-1067» / Kata-Kata «果物»
- vocab L-0935 → ms-d-lepak-mamak-05: gloss_en Cikgu «a flaky flatbread eaten with curry or gravy» / Kata-Kata «roti canai (flaky flatbread with curry)»; gloss_ja Cikgu «カレーやソースで食べる薄焼きパン» / Kata-Kata «ロティ・チャナイ（カレーで食べる薄焼きパン）»
- vocab L-0937 → ms-d-lepak-mamak-07: gloss_en Cikgu «to take away (food); everyday speech, the same as «bungkus»» / Kata-Kata «to take away (food)»; gloss_ja Cikgu «持ち帰る（日常の話し言葉、«bungkus» と同じ）» / Kata-Kata «持ち帰りにする»
- vocab L-0931 → ms-d-lepak-mamak-01: gloss_en Cikgu «an Indian-Muslim eatery, often open late (a «mamak» stall)» / Kata-Kata «mamak stall (Indian-Muslim eatery, often open late)»; gloss_ja Cikgu «インド系ムスリムの大衆食堂、深夜営業も多い（«mamak» の店）» / Kata-Kata «ママック（インド系ムスリムの大衆食堂、深夜営業も多い）»
- vocab L-0213 → ms-c05-005: gloss_en Cikgu «to want (spoken «nak»)» / Kata-Kata «to want»
- vocab L-0214 → ms-c05-006: gloss_en Cikgu «or (choosing)» / Kata-Kata «or»

Chapter 9:

- vocab L-0380 → ms-c09-004: gloss_en Cikgu «made (‹di-› + «buat»)» / Kata-Kata «made»; gloss_ja Cikgu «作られた（‹di-› ＋ «buat»）» / Kata-Kata «作られた»
- vocab L-0381 → ms-c09-005: gloss_en Cikgu «bought (‹di-› + «beli»)» / Kata-Kata «bought»; gloss_ja Cikgu «買われた（‹di-› ＋ «beli»）» / Kata-Kata «買われた»
- vocab L-0382 → ms-c09-006: gloss_en Cikgu «sold; for sale (‹di-› + «jual»)» / Kata-Kata «sold; for sale»; gloss_ja Cikgu «売られた・売り出し中（‹di-› ＋ «jual»）» / Kata-Kata «売られた・売り出し中»
- vocab L-0383 → ms-c09-007: gloss_en Cikgu «eaten (‹di-› + «makan»)» / Kata-Kata «eaten»; gloss_ja Cikgu «食べられた（‹di-› ＋ «makan»）» / Kata-Kata «食べられた»
- vocab L-0384 → ms-c09-008: gloss_en Cikgu «drunk (‹di-› + «minum»)» / Kata-Kata «drunk»; gloss_ja Cikgu «飲まれた（‹di-› ＋ «minum»）» / Kata-Kata «飲まれた»
- vocab L-0385 → ms-c09-009: gloss_en Cikgu «read (‹di-› + «baca»)» / Kata-Kata «read»; gloss_ja Cikgu «読まれた（‹di-› ＋ «baca»）» / Kata-Kata «読まれた»
- vocab L-0386 → ms-c09-010: gloss_en Cikgu «written (‹di-› + «tulis»)» / Kata-Kata «written»; gloss_ja Cikgu «書かれた（‹di-› ＋ «tulis»）» / Kata-Kata «書かれた»
- vocab L-0387 → ms-c09-011: gloss_en Cikgu «opened; open (‹di-› + «buka»)» / Kata-Kata «opened; open»; gloss_ja Cikgu «開けられた・営業中（‹di-› ＋ «buka»）» / Kata-Kata «開けられた・営業中»
- vocab L-0388 → ms-c09-012: gloss_en Cikgu «closed (‹di-› + «tutup»)» / Kata-Kata «closed»; gloss_ja Cikgu «閉められた・休業（‹di-› ＋ «tutup»）» / Kata-Kata «閉められた・休業»
- vocab L-0389 → ms-c09-013: gloss_en Cikgu «paid (‹di-› + «bayar»)» / Kata-Kata «paid»; gloss_ja Cikgu «支払われた（‹di-› ＋ «bayar»）» / Kata-Kata «支払われた»
- vocab L-0390 → ms-c09-014: gloss_en Cikgu «sent, delivered (‹di-› + «hantar»)» / Kata-Kata «sent, delivered»; gloss_ja Cikgu «送られた・届けられた（‹di-› ＋ «hantar»）» / Kata-Kata «送られた・届けられた»
- vocab L-0391 → ms-c09-015: gloss_en Cikgu «taken (‹di-› + «ambil»)» / Kata-Kata «taken»; gloss_ja Cikgu «取られた（‹di-› ＋ «ambil»）» / Kata-Kata «取られた»
- vocab L-0392 → ms-c09-016: gloss_en Cikgu «called (‹di-› + «panggil»)» / Kata-Kata «called»; gloss_ja Cikgu «呼ばれた（‹di-› ＋ «panggil»）» / Kata-Kata «呼ばれた»
- vocab L-0393 → ms-c09-017: gloss_en Cikgu «cooked (‹di-› + «masak»)» / Kata-Kata «cooked»; gloss_ja Cikgu «料理された（‹di-› ＋ «masak»）» / Kata-Kata «料理された»
- vocab L-0394 → ms-c09-018: gloss_en Cikgu «washed (‹di-› + «cuci»)» / Kata-Kata «washed»; gloss_ja Cikgu «洗われた（‹di-› ＋ «cuci»）» / Kata-Kata «洗われた»
- vocab L-0395 → ms-c09-019: gloss_en Cikgu «brought, carried (‹di-› + «bawa»)» / Kata-Kata «brought, carried»; gloss_ja Cikgu «持ってこられた（‹di-› ＋ «bawa»）» / Kata-Kata «持ってこられた»
- vocab L-0396 → ms-c09-020: gloss_en Cikgu «rented; for rent (‹di-› + «sewa»)» / Kata-Kata «rented; for rent»; gloss_ja Cikgu «貸し出し中（‹di-› ＋ «sewa»）» / Kata-Kata «貸し出し中»
- vocab L-0397 → ms-c09-021: gloss_en Cikgu «forbidden, prohibited (‹di-› + «larang»)» / Kata-Kata «forbidden, prohibited»; gloss_ja Cikgu «禁止（‹di-› ＋ «larang»）» / Kata-Kata «禁止»
- vocab L-1076 → ms-c09-031: gloss_en Cikgu «to make, to do (everyday root; «dibuat» = made)» / Kata-Kata «to make, to do (everyday root; dibuat = made)»; gloss_ja Cikgu «作る・する（日常の語根；«dibuat»＝作られた）» / Kata-Kata «作る・する»
- vocab L-1077 → ms-c09-032: gloss_en Cikgu «to call («dipanggil» = called)» / Kata-Kata «to call (dipanggil = called)»; gloss_ja Cikgu «呼ぶ（«dipanggil»＝呼ばれた）» / Kata-Kata «呼ぶ»
- vocab L-1078 → ms-c09-033: gloss_en Cikgu «to wash («dicuci» = washed)» / Kata-Kata «to wash (dicuci = washed)»; gloss_ja Cikgu «洗う（«dicuci»＝洗われた）» / Kata-Kata «洗う»
- vocab L-1079 → ms-c09-034: gloss_en Cikgu «to forbid («dilarang» = forbidden)» / Kata-Kata «to forbid (dilarang = forbidden)»; gloss_ja Cikgu «禁じる（«dilarang»＝禁止されている）» / Kata-Kata «禁じる»
- vocab L-0377 → ms-c09-001: gloss_en Cikgu «by (the doer in a passive sentence): «dibuat oleh Mei Ling» = made by Mei Ling» / Kata-Kata «by (agent)»; gloss_ja Cikgu «〜によって（受け身の動作主）：«dibuat oleh Mei Ling»＝メイリンによって作られた» / Kata-Kata «〜によって»
- vocab L-0378 → ms-c09-002: gloss_en Cikgu «at, on (a time): «pada pukul lima» = at five o'clock» / Kata-Kata «at, on (time)»; gloss_ja Cikgu «〜に（時刻・日）：«pada pukul lima»＝5時に» / Kata-Kata «〜に（時間）»
- vocab L-0379 → ms-c09-003: gloss_en Cikgu «earlier today, a moment ago: «pagi tadi» = this morning (already past)» / Kata-Kata «earlier (today)»; gloss_ja Cikgu «さっき・先ほど：«pagi tadi»＝けさ（もう過ぎた）» / Kata-Kata «さっき»
- vocab L-0405 → ms-c09-030: gloss_en Cikgu «ready, done: «Kek sudah siap.»» / Kata-Kata «ready, done»; gloss_ja Cikgu «できた・準備ができた：«Kek sudah siap.»» / Kata-Kata «できた・完了»
- vocab L-0398 → ms-c09-022: gloss_en Cikgu «No entry (a sign: «Dilarang» + what is banned)» / Kata-Kata «No entry»; gloss_ja Cikgu «立入禁止（掲示：«Dilarang» ＋禁止されること）» / Kata-Kata «立入禁止»
- vocab L-0400 → ms-c09-024: gloss_en Cikgu «No smoking (a sign to recognise only; the Kata-Kata card note says it contains a ‹me-› verb)» / Kata-Kata «No smoking»; gloss_ja Cikgu «禁煙（見て分かればよい掲示；Kata-Kata のカード注記によると ‹me-› の動詞を含む）» / Kata-Kata «禁煙»
- vocab L-0401 → ms-c09-025: gloss_en Cikgu «please (a polite instruction, with a verb: «Sila masuk.»)» / Kata-Kata «please (polite instruction)»; gloss_ja Cikgu «〜してください（丁寧な指示、動詞とともに：«Sila masuk.»）» / Kata-Kata «〜してください（丁寧）»
- vocab L-1085 → ms-c09-040: gloss_en Cikgu «attention; the heading of a notice, often in capitals: «PERHATIAN: Kedai ditutup hingga hari Isnin.» (learn it as one whole word)» / Kata-Kata «attention; Attention! (on notices)»; gloss_ja Cikgu «注意・お知らせ；掲示の見出し（大文字が多い）：«PERHATIAN: Kedai ditutup hingga hari Isnin.»（一語まるごと覚える）» / Kata-Kata «注意・お知らせ»
- vocab L-1086 → ms-c09-041: gloss_en Cikgu «until (formal, on notices and timetables): «Dibuka Isnin hingga Jumaat.»; in speech people say «sampai»» / Kata-Kata «until (formal; sampai is everyday)»; gloss_ja Cikgu «〜まで（掲示や時刻表で使う改まった語）：«Dibuka Isnin hingga Jumaat.»；話すときは «sampai»» / Kata-Kata «〜まで»
- vocab L-1087 → ms-c09-042: gloss_en Cikgu «push (the sign on a door: «TOLAK»)» / Kata-Kata «push (TOLAK on doors)»; gloss_ja Cikgu «押す（ドアの表示：«TOLAK»）» / Kata-Kata «押す（ドアの表示）»
- vocab L-1088 → ms-c09-043: gloss_en Cikgu «pull (the sign on a door: «TARIK»)» / Kata-Kata «pull (TARIK on doors)»; gloss_ja Cikgu «引く（ドアの表示：«TARIK»）» / Kata-Kata «引く（ドアの表示）»
- vocab L-0404 → ms-c09-029: gloss_en Cikgu «party with food, feast (‹jamu› + ‹-an›, from the Kata-Kata card note)» / Kata-Kata «feast, party with food»; gloss_ja Cikgu «食事つきの集まり・会食（‹jamu› ＋ ‹-an›、Kata-Kata のカード注記より）» / Kata-Kata «パーティー・会食»
- vocab L-1080 → ms-c09-035: gloss_en Cikgu «host (of a gathering or a house): «Terima kasih, tuan rumah.»» / Kata-Kata «host (of a gathering or house)»; gloss_ja Cikgu «主催者・（家の）主人：«Terima kasih, tuan rumah.»» / Kata-Kata «主催者・（家の）主人»
- vocab L-1081 → ms-c09-036: gloss_en Cikgu «come; let's (standard): «Mari makan.» = come and eat; spoken «Jom makan.»» / Kata-Kata «come; let's (Mari makan = come and eat)»; gloss_ja Cikgu «さあ・〜しましょう（標準）：«Mari makan.»＝どうぞ召し上がれ；話し言葉は «Jom makan.»» / Kata-Kata «どうぞ・さあ〜しましょう»
- vocab L-1084 → ms-c09-039: gloss_en Cikgu «festival, feast: «Pesta Kaamatan» (the «Kaamatan» festival), «Selamat Pesta Kaamatan»» / Kata-Kata «festival; feast (Pesta Kaamatan)»; gloss_ja Cikgu «お祭り・祭典：«Pesta Kaamatan»（カアマタン祭）、«Selamat Pesta Kaamatan»» / Kata-Kata «祭り・祭典»
- vocab L-0537 → ms-d-perayaan-raya-01: gloss_en Cikgu «the festival at the end of Ramadan» / Kata-Kata «Hari Raya (the festival at the end of Ramadan)»; gloss_ja Cikgu «断食明けのお祭り» / Kata-Kata «ハリラヤ（断食明けの祭り）»
- vocab L-0538 → ms-d-perayaan-raya-02: gloss_en Cikgu «the greeting for the festival at the end of Ramadan» / Kata-Kata «Happy Hari Raya»; gloss_ja Cikgu «断食明けのお祭りの挨拶» / Kata-Kata «ハリラヤおめでとう»
- vocab L-0543 → ms-d-perayaan-raya-07: gloss_en Cikgu «rice cooked in a woven palm-leaf case» / Kata-Kata «ketupat (rice cooked in a woven palm-leaf case)»; gloss_ja Cikgu «ヤシの葉で編んだ袋で炊いた米» / Kata-Kata «クトゥパット（ヤシの葉で編んだ袋で炊いた米）»
- vocab L-0544 → ms-d-perayaan-raya-08: gloss_en Cikgu «slow-cooked spiced meat» / Kata-Kata «rendang (slow-cooked spiced meat)»; gloss_ja Cikgu «スパイスで煮込んだ肉料理» / Kata-Kata «ルンダン（スパイスで煮込んだ肉料理）»
- vocab L-0546 → ms-d-perayaan-raya-10: gloss_en Cikgu «a Raya money gift, given to children» / Kata-Kata «Raya money gift (for children)»; gloss_ja Cikgu «ハリラヤに子どもへ渡すお年玉» / Kata-Kata «ハリラヤのお年玉»
- vocab L-0549 → ms-d-perayaan-raya-13: gloss_en Cikgu «traditional Malay men's outfit» / Kata-Kata «baju Melayu (traditional Malay men's outfit)»; gloss_ja Cikgu «マレー人男性の伝統衣装» / Kata-Kata «バジュ・ムラユ（男性の民族衣装）»
- vocab L-1070 → ms-d-perayaan-raya-14: gloss_en Cikgu «Chinese New Year: «Tahun Baru Cina» is everyday, «Tahun Baharu Cina» official (greeting: «Selamat Tahun Baru Cina», no «Hari»)» / Kata-Kata «Chinese New Year (Tahun Baharu Cina is the official form)»; gloss_ja Cikgu «旧正月・春節：«Tahun Baru Cina» は日常の形、«Tahun Baharu Cina» は公式の形（挨拶：«Selamat Tahun Baru Cina»、«Hari» は付けない）» / Kata-Kata «旧正月（春節）»
- vocab L-1071 → ms-d-perayaan-raya-15: gloss_en Cikgu «the Hindu festival of lights («Selamat Hari Deepavali»)» / Kata-Kata «Deepavali (the Hindu festival of lights)»; gloss_ja Cikgu «ヒンドゥー教の光のお祭り（«Selamat Hari Deepavali»）» / Kata-Kata «ディーパバリ（ヒンドゥー教の光のお祭り）»
- vocab L-1072 → ms-d-perayaan-raya-16: gloss_en Cikgu «Christmas («Selamat Hari Krismas»)» / Kata-Kata «Christmas»; gloss_ja Cikgu «クリスマス（«Selamat Hari Krismas»）» / Kata-Kata «クリスマス»
- vocab L-1073 → ms-d-perayaan-raya-17: gloss_en Cikgu «the Dayak harvest festival of Sarawak, also called «Gawai Dayak» («Selamat Hari Gawai»)» / Kata-Kata «Gawai (the Dayak harvest festival of Sarawak, Gawai Dayak)»; gloss_ja Cikgu «サラワク州のダヤク族の収穫祭、ガワイ・ダヤクともいう（«Selamat Hari Gawai»）» / Kata-Kata «ガワイ（サラワク州ダヤク族の収穫祭）»
- vocab L-1074 → ms-d-perayaan-raya-18: gloss_en Cikgu «the harvest festival of Sabah and Labuan; the greeting is «Selamat Pesta Kaamatan»» / Kata-Kata «Kaamatan (the harvest festival of Sabah)»; gloss_ja Cikgu «サバ州とラブアンの収穫祭；挨拶は «Selamat Pesta Kaamatan»» / Kata-Kata «カアマタン（サバ州の収穫祭）»
- vocab L-1075 → ms-d-perayaan-raya-19: gloss_en Cikgu «a red packet with money, given at Chinese New Year (the Malay spelling; English-language newspapers often write "ang pow")» / Kata-Kata «angpau (red packet with money, given at Chinese New Year)»; gloss_ja Cikgu «旧正月に渡す、お金入りの赤い封筒（マレー語のつづり。英字紙では英語式のつづりで書かれることが多い）» / Kata-Kata «お年玉の赤い封筒（旧正月）»
- vocab L-0576 → ms-c01-024: gloss_en Cikgu «to find; to meet» / Kata-Kata «to meet, see (someone)»; gloss_ja Cikgu «見つける・会う» / Kata-Kata «会う»
- vocab L-0193 → ms-c04-039: gloss_en Cikgu «already, done (standard «sudah»; spoken «dah»)» / Kata-Kata «already, done»
- vocab L-1023 → ms-c02-078: gloss_en Cikgu «to cook («suka masak» = like cooking)» / Kata-Kata «to cook; cooked (suka masak = like cooking)»
- vocab L-1064 → ms-c08-044: gloss_en Cikgu «a rice dish: rice cooked in coconut milk, with sambal and other sides» / Kata-Kata «nasi lemak (rice cooked in coconut milk, with sambal and sides)»; gloss_ja Cikgu «ナシレマ（ココナッツミルクで炊いたご飯。サンバルなどが付く）» / Kata-Kata «ナシレマ（ココナッツミルクで炊いたご飯、サンバルとおかず付き）»
- vocab L-1066 → ms-c08-046: gloss_en Cikgu «to add; more («Tambah satu lagi.» = one more)» / Kata-Kata «to add; more (tambah satu lagi = one more)»; gloss_ja Cikgu «追加する・もう一つ（«Tambah satu lagi.»＝もう一つ追加）» / Kata-Kata «追加する・もう一つ»
- vocab L-1068 → ms-c08-047: gloss_en Cikgu «banana fritters (standard «pisang goreng»; everyday «goreng pisang»)» / Kata-Kata «banana fritters»; gloss_ja Cikgu «揚げバナナ（標準は «pisang goreng»、日常は «goreng pisang»）» / Kata-Kata «揚げバナナ»
- vocab L-1009 → ms-c05-061: gloss_en Cikgu «why» / Kata-Kata «why (same as mengapa and apa sebab)»
- vocab L-0988 → ms-c02-070: gloss_en Cikgu «yes/no question opener («Adakah …?» = Is it …?)» / Kata-Kata «yes/no question opener (Adakah ...? = Is it ...?)»
- vocab L-0783 → ms-c02-065: gloss_en Cikgu «Can …? / May I …? (polite)» / Kata-Kata «"Can ...?" / "Would it be possible ...?" (polite form of boleh)»; gloss_ja Cikgu «「〜できますか・〜してもいいですか」（«boleh» のていねいな形）» / Kata-Kata «「〜できますか」（boleh のていねいな形）»

### Pattern boxes and frames

Cikgu prints its own box for each pattern; the page shows the Kata-Kata frame. Links, with the box and the frame:

Chapter 6:

- pattern 1 (f01, f02): Cikgu box «(A) «lebih» (adjective) «daripada» (B). / (A) «kurang» (adjective) «daripada» (B).» / Kata-Kata «A lebih ___ daripada B.» (Kondo A lebih besar daripada kondo B.) | «A kurang ___ daripada B.» (Kondo B kurang mahal daripada kondo A.)
- pattern 2 (f03): Cikgu box «(A) «sama» (adjective) «dengan» (B). / (A) «setinggi» (B). / (A) «semahal» (B).» / Kata-Kata «A sama ___ dengan B. / A setinggi / semahal B.» (Kondo D semahal kondo A.)
- pattern 3 (f04): Cikgu box «(A) «paling» (adjective). / (A) «termurah» / «terbesar» / «terbaik» / «tercantik».» / Kata-Kata «___ paling ___. / ___ termurah / terbesar / terbaik / tercantik.» (Kondo C paling murah. Kondo C termurah.)
- pattern 4 (f05, f07): Cikgu box ««Yang mana» («lebih») ___ ? / (noun) «yang mana»? / «Saya pilih» «yang» ___ .» / Kata-Kata «Yang mana lebih ___?» (Yang mana lebih selesa?) | «Saya pilih ___.» (Saya pilih kondo D.)
- pattern 5 (f06): Cikgu box «(noun) «sangat» / «amat» / «terlalu» (adjective). / (adjective) «sekali».» / Kata-Kata «___ ini terlalu ___.» (Kondo ini terlalu bising.)

Chapter 7:

- pattern 1 (f01): Cikgu box ««Saya pergi ke» (place). / (title) «pergi ke mana?» / «datang dari mana?»» / Kata-Kata «(title) mahu pergi ke mana? / Saya mahu pergi ke ___.» (Saya mahu pergi ke stesen.)
- pattern 2 (f02): Cikgu box «(place) «di» (position word) (landmark).» / Kata-Kata «___ di (position) ___.» (Stesen itu di depan bank.)
- pattern 3 (f03): Cikgu box ««Jalan terus, kemudian belok» «kiri» / «kanan» «di» (landmark). / «Jangan belok» «kiri» / «kanan».» / Kata-Kata «Jalan terus, kemudian belok kiri / kanan di ___.» (Jalan terus, kemudian belok kanan di lampu isyarat.)
- pattern 4 (f04): Cikgu box ««Berapa jauh» (place) «dari sini?» / «Lebih kurang» (distance).» / Kata-Kata «Berapa jauh ___ dari sini? / Lebih kurang ___.» (Berapa jauh stesen dari sini? Lebih kurang lima ratus meter.)
- pattern 5 (f05): Cikgu box ««Berapa lama ke» (place)? / «Lebih kurang» (number) «minit» «naik» (transport).» / Kata-Kata «Berapa lama ke ___? / Lebih kurang ___ minit naik ___.» (Berapa lama ke pejabat? Lebih kurang dua puluh minit naik teksi.)

Chapter 8:

- pattern 1 (f01): Cikgu box ««Saya mahu» (number) (counter) (noun).» / Kata-Kata «Saya mahu (number) (counter) (noun).» (Saya mahu dua ekor ikan.)
- pattern 2 (f02): Cikgu box «‹se-› + (counter) (noun). / «satu» (counter) (noun).» / Kata-Kata «se-(counter) (noun)» (sebiji telur, seekor ayam)
- pattern 3 (f03): Cikgu box ««Berapa» (counter) (noun)?» / Kata-Kata «Berapa (counter) ___?» (Berapa biji telur?)
- pattern 4 (f04): Cikgu box «(price) «ringgit» ‹se-› (counter). / «Semua» (price).» / Kata-Kata «___ ringgit se-(counter).» (Lima ringgit sekuntum.)
- pattern 5 (f05): Cikgu box ««Tolong bungkus» (number) (food). / «Makan sini atau bungkus?» / «Tambah satu lagi.»» / Kata-Kata «Tolong bungkus (number) ___.» (Tolong bungkus tiga nasi lemak.)

Chapter 9:

- pattern 1 (f01): Cikgu box «___ «dibuat oleh» ___.» / Kata-Kata «___ dibuat oleh ___.» (Kek ini dibuat oleh isteri saya.)
- pattern 2 (f02): Cikgu box «___ «di-»(verb) «di» ___.» / Kata-Kata «___ di-(verb) di ___.» (Nasi lemak ini dibeli di kedai mamak.)
- pattern 3 (f03): Cikgu box «___ «sudah» / «belum» «di-»(verb). / ___ «sudah» «saya» (verb).» / Kata-Kata «___ sudah / belum di-(verb).» (Teh tarik sudah diminum semua.)
- pattern 4 (f04): Cikgu box ««Kedai ini» «dibuka» / «ditutup» «pada» «pukul» ___.» / Kata-Kata «Kedai ini dibuka / ditutup pada pukul ___.» (Kedai ini dibuka pada pukul sembilan pagi.)
- pattern 5 (f05): Cikgu box ««Dilarang» ___. / «Sila» ___.» / Kata-Kata «Dilarang ___.» (Dilarang masuk.)

Partly matching, linked to the nearest frame: chapter 6 pattern 5 (`sangat`, `amat`, `terlalu`, `sekali`; f06 has `terlalu` only), chapter 8 pattern 5 (`Tolong bungkus`; the box also has «Makan sini atau bungkus?» and
«Tambah satu lagi»), chapter 9 pattern 5 («Dilarang ___» is f05; «Sila ___» has no frame). Fast patterns of chapters 7, 8 and 9 follow the same numbers as the notes and match.

## Words missing ledger rows (for Claude and Sam)

No new ledger rows were added and nothing was left out of chapters 6 to 9 or Stage 1: every Malay string passes. The cases that needed a decision:

| Word | Where | What the ledger says | What I did |
| --- | --- | --- | --- |
| «peraturan» | c08 culture source «Sinar Harian column on Peraturan D-M» | no row | the source says "the noun-then-modifier rule" |
| «raya» alone | c09 plan, culture sources | «Hari Raya» (L-0537), «duit raya» (L-0546); no «raya» | «Hari Raya» |
| «merokok» | c09 culture source, card ms-c09-024 «Dilarang merokok» (note: contains me-) | no row of its own | written ‹merokok›, a mention with the card note as its source |
| «Simpulan bahasa harian» | c09 Dunia scene title | words placed later or no row | English scene title |
| English words spelt like ledger entries | `cafe`, `platform`, `hall`, `town`, `radio`, `had`, `data` in English text | rows exist (some placed later) | added to the Guru homograph list in `tools/guru-check.mjs` |

Mention-only words (‹…›, not taught), new in these chapters: ‹ter-›, ‹dekat›, ‹jauh›, ‹menyewa› (c06); ‹bulat› (c07); ‹penjodoh bilangan› (c08); ‹me-›, ‹ber-›, ‹di-›, ‹jamu›, ‹merokok›, ‹Selamat Menyambut Pesta Kaamatan›
(c09). Sources are Cikgu Sensai's `malay-mentions.json` entries, except ‹di-›, ‹ber-›, ‹merokok› and ‹Selamat Menyambut Pesta Kaamatan›, which Cikgu's file lacks (written here from the ledger rows, the card note, and Cikgu's
culture-note source line).

## New labels

`i18n/en.json`, `ja.json` and `ms.json`, 29 keys each, all `guru.stage_*`. The Malay ones are Claude's (UI text, not checked by the stage rules): `stage_after` «selepas bab {n}», `stage_label` «Peringkat {n}», `stage_covers`
«Bab {a} hingga {b}: ulang kaji peringkat, ujian peringkat dengan dua versinya, helaian guru dan rekod.», `stage_sec.review` «Ulang kaji peringkat», `stage_sec.test` «Ujian A1», `stage_sec.scripts` «Skrip mendengar»,
`stage_sec.sheet` «Pentadbiran», `stage_sec.record` «Rekod», `stage_paper.*` «Mendengar», «Membaca», «Menulis», «Bertutur», `stage_version` «Versi {v}», `stage_marks_line`, `stage_marks_n` «{n} markah», `stage_pass`
«Markah lulus: {total} daripada {of}, dan sekurang-kurangnya {section} daripada {marks} dalam setiap bahagian.», `stage_compulsory`, `stage_compulsory_item` «wajib (bab {n})», `stage_versions`, `stage_examiner`
«Penguji», `stage_chapters`, `stage_scripts_head`, `stage_rec_*` («Tahap CEFR», «Bab», «Label tamat», «Syarat tamat», «Markah lulus», «Rekod pelajar», «Status semakan»). The Japanese ones are drafts too.

## Unsure, for Sam

- **Culture notes make factual claims** (Strata Management Act 2013 and the Klang Valley rail network; left-hand traffic and the 2020 census; counters and the «pisang goreng» order; the open-house
  festivals with their dates and greetings). I ported them as Cikgu wrote them and did not check them against sources. Cikgu's own source lines say several are Rank 3, seen in search summaries only, and that
  some pages were never opened; those caveats are in each note's `source_note`. Check before teaching. The warning in the chapter 2 to 5 notes about chapters 3, 4 and 5 still stands, except for the two sources now named (3B, 4A).
- **Japanese**: all `ja` strings are Cikgu's drafts, paired by script (and the Part A re-pairing above); `ja_review: "pending"`. The Japanese of the Stage 1 items and sheet has the same status.
- **Frame links that are the nearest, not exact** (the three above plus 2A 4, 2B 4 and 3C 3 in chapters 2 and 3).
- **Stage 1 pass mark**: shown as «48 of 80, at least 10 of 20 in each section» with the sentence that it is Sam's decision of 12 Nov 2026 and guidance, not a gate. Cikgu's sheet also says it is not taken from a JF,
  Irodori or CEFR document.
- **Stage 1 sheet wording**: «Cikgu Sensai keeps no learner records» stays in the administration sheet as Cikgu wrote it.
- **Open-house note time**: chapter 9's second culture note has 10 minutes (Cikgu's own, and the plan's 10-minute free-variation step uses it); the first culture note has 5.
- **Chunk size**: `virtual:katakata-guru` is 872 kB (236 kB gzip). It loads only in teacher mode at `#/guru`, but chapters 10 to 18 and Stage 2 will add to it; splitting it per chapter is a later decision.
