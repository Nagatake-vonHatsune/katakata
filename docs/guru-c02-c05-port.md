# Guru chapters 2 to 5: port notes (1 Dec 2026)

Chapters 2 to 5 of Cikgu Sensai (`suite/ms_c02a.py`, `ms_c02b.py`, `ms_c03a/b/c.py`, `ms_c04a/b.py`, `ms_c05.py` and the chapter packs in
`suite/fast.py`, main `53c89c9`, read only) ported into `content/guru/ms/c02.json` to `c05.json`. All four pass `npm run content:check`
with every stage-rule check blocking. The branch is stacked on PR #2 (the chapter 1 port and the Guru area), which contains PR #1; neither
was merged into `main` when this work started.

## How it was ported

- Chapters with several units use the unit tags of [guru-template.md](guru-template.md): `plan.units` lists 2A/2B, 3A/3B/3C, 4A/4B; every
  block, drill, conversation, listening, reading, task, culture note, test, writing block, review block, pattern note and word group carries
  its `unit`. Component IDs carry the unit (`2a-drill-1`). Chapter 5 has one unit and no tags.
- The opener, the pattern note list, the word list and the grammar points are one object per chapter in the format. Their units are kept
  apart by tags (patterns, word groups) or by a unit prefix in the heading (opener sections: «2A · Recall …») and in the lines of
  `plan.before_after`, `plan.listen_for`, the keys and the scene.
- Writing blocks (2B, 3C, 5) are `writing[]` and review blocks (3A, 4B) are `review[]`, as the template says. Their plan blocks are
  `W` and `R`.
- Cikgu Sensai's text is in rendered lines, not in data. A script (not committed) parsed every component, split keys into one answer per
  item, paired Japanese lines with their English lines and wrote the JSON. The Japanese pairing is by shared «…» spans and order; every `ja` string
  is still a Cikgu draft (`ja_review: "pending"`). I checked the output against Cikgu's raw text for every component type and
  counted every type (tables below).
- Component titles: where Cikgu's title is generic (Drill 1 · Pattern table, Model conversation) the Japanese title is the one chapter 1
  already uses; specific titles (Listening focus · …) have English only because Cikgu has no Japanese for them.

## Structural changes (this is a pull request)

1. `content/schema/guru.schema.json`: component IDs may start with a digit (`2a-drill-1`; the template asked for this, the old pattern did not
   allow it); a grammar note's `frame` is optional (2B box 5 teaches pe- and -an and has no frame); drill type `timeline` (4B).
2. `src/views/guru.ts`, `src/core/guru.ts`: a pattern note without a frame shows its grammar point numbers; pattern numbers restart in each unit and
   the unit shows on the card; plan block labels for `W` and `R` («Writing block», «Review block»).
3. `tools/guru-check.mjs`: English words spelt like ledger entries added to the homograph list: `formal`, `digit`, `idea`. No file in `content/rules/` was touched.
4. `i18n/en|ja|ms.json`: `guru.block_writing`, `guru.block_review`.
5. Tests: `tests/unit/guru.test.ts` (counts of chapters 2 to 5, units, no-frame pattern, plan times); `tests/e2e/guru.cjs` (all ported
   chapters open, every section on the phone, no sideways scrolling).

## Counts, Cikgu Sensai against the port

### Chapter 2

| Type | Cikgu Sensai | Guru c02 |
| --- | --- | --- |
| Components in the units | 35 | 30 (opener, vocabulary, pattern and teaching plan of each unit merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 11 | 11 |
| Plan steps | 49 | 49 |
| Grammar points | 13 | 13 |
| Grammar notes (patterns) | 9 | 9 |
| Grammar Q&A pairs | 47 | 47 |
| Example sentences (one per word line) | 113 | 113 |
| Drills | 14 | 14 |
| Drill items (numbered items and short-dialogue cases) | 116 | 116 |
| Conversations / model turns | 2 / 30 | 2 / 30 |
| Conversation gaps / changed-facts turns | 23 / 29 | 23 / 29 |
| Listening scripts / script lines / questions | 2 / 25 / 17 | 2 / 25 / 17 |
| Reading sheets / text lines / questions | 2 / 9 / 13 | 2 / 9 / 13 |
| Writing blocks / review blocks | 1 / 0 | 1 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 5 | 5 |
| Task cards / success criteria | 4 / 11 | 4 / 11 |
| Culture notes (EN / JA paragraphs) | 2 (9 / 9) | 2 (9 / 9) |
| Tests / test items | 2 / 36 | 2 / 36 |
| Test items by type (listening / words+grammar / reading / speaking) | 10 / 16 / 8 / 2 | 10 / 16 / 8 / 2 |
| Self-check lines | 11 | 11 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 7 / 4 / 12 | 4 / 20 / 7 / 4 / 12 |
| ‹…› mentions with a source (distinct) | 23 | 23 |

### Chapter 3

| Type | Cikgu Sensai | Guru c03 |
| --- | --- | --- |
| Components in the units | 53 | 44 (opener, vocabulary, pattern and teaching plan of each unit merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 15 | 15 |
| Plan steps | 66 | 66 |
| Grammar points | 7 | 7 |
| Grammar notes (patterns) | 12 | 12 |
| Grammar Q&A pairs | 48 | 48 |
| Example sentences (one per word line) | 120 | 120 |
| Drills | 21 | 21 |
| Drill items (numbered items and short-dialogue cases) | 153 | 152 (one item left out, see "Words missing ledger rows") |
| Conversations / model turns | 3 / 36 | 3 / 36 |
| Conversation gaps / changed-facts turns | 15 / 36 | 15 / 36 |
| Listening scripts / script lines / questions | 3 / 53 / 24 | 3 / 53 / 24 |
| Reading sheets / text lines / questions | 3 / 6 / 18 | 3 / 6 / 18 |
| Writing blocks / review blocks | 1 / 1 | 1 / 1 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 5 | 5 |
| Task cards / success criteria | 6 / 8 | 6 / 8 |
| Culture notes (EN / JA paragraphs) | 3 (9 / 9) | 3 (9 / 9) |
| Tests / test items | 3 / 54 | 3 / 54 |
| Test items by type (listening / words+grammar / reading / speaking) | 15 / 24 / 12 / 3 | 15 / 24 / 12 / 3 |
| Self-check lines | 12 | 12 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 7 / 5 / 10 | 4 / 20 / 7 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 3 | 4 («ke-» added, see differences) |

### Chapter 4

| Type | Cikgu Sensai | Guru c04 |
| --- | --- | --- |
| Components in the units | 36 | 31 (opener, vocabulary, pattern and teaching plan of each unit merge into one each) |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 10 | 10 |
| Plan steps | 44 | 44 |
| Grammar points | 7 | 7 |
| Grammar notes (patterns) | 9 | 9 |
| Grammar Q&A pairs | 41 | 41 |
| Example sentences (one per word line) | 149 | 149 |
| Drills | 15 | 15 |
| Drill items (numbered items and short-dialogue cases) | 116 | 116 |
| Conversations / model turns | 2 / 24 | 2 / 24 |
| Conversation gaps / changed-facts turns | 10 / 24 | 10 / 24 |
| Listening scripts / script lines / questions | 2 / 37 / 16 | 2 / 37 / 16 |
| Reading sheets / text lines / questions | 2 / 12 / 13 | 2 / 12 / 13 |
| Writing blocks / review blocks | 0 / 1 | 0 / 1 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 2 | 2 |
| Task cards / success criteria | 4 / 6 | 4 / 6 |
| Culture notes (EN / JA paragraphs) | 2 (8 / 8) | 2 (8 / 8) |
| Tests / test items | 2 / 36 | 2 / 36 |
| Test items by type (listening / words+grammar / reading / speaking) | 10 / 16 / 8 / 2 | 10 / 16 / 8 / 2 |
| Self-check lines | 8 | 8 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 8 / 5 / 10 | 4 / 20 / 8 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 4 | 4 |

### Chapter 5

| Type | Cikgu Sensai | Guru c05 |
| --- | --- | --- |
| Components in the units | 19 | 18 |
| Fast-course pack | 1 | 1 |
| Lesson plan blocks (45 min) | 5 | 5 |
| Plan steps | 22 | 22 |
| Grammar points | 5 | 5 |
| Grammar notes (patterns) | 5 | 5 |
| Grammar Q&A pairs | 27 | 27 |
| Example sentences (one per word line) | 136 | 136 |
| Drills | 8 | 8 |
| Drill items (numbered items and short-dialogue cases) | 63 | 63 |
| Conversations / model turns | 1 / 13 | 1 / 13 |
| Conversation gaps / changed-facts turns | 5 / 13 | 5 / 13 |
| Listening scripts / script lines / questions | 1 / 14 / 9 | 1 / 14 / 9 |
| Reading sheets / text lines / questions | 1 / 10 / 7 | 1 / 10 / 7 |
| Writing blocks / review blocks | 1 / 0 | 1 / 0 |
| Writing prompts (reading sheets and writing blocks; model answers given) | 2 | 2 |
| Task cards / success criteria | 2 / 3 | 2 / 3 |
| Culture notes (EN / JA paragraphs) | 1 (4 / 4) | 1 (4 / 4) |
| Tests / test items | 1 / 20 | 1 / 20 |
| Test items by type (listening / words+grammar / reading / speaking) | 6 / 9 / 4 / 1 | 6 / 9 / 4 / 1 |
| Self-check lines | 4 | 4 |
| Fast pack: goals / core words / patterns / self-check / model turns | 4 / 20 / 5 / 5 / 10 | 4 / 20 / 5 / 5 / 10 |
| ‹…› mentions with a source (distinct) | 7 | 7 |

"Components in the units" differs only because the opener, vocabulary, pattern and teaching plan of each unit became one object each.
Nothing was dropped except the one item named in "Words missing ledger rows". Drill items count Cikgu's numbered items and its four short-dialogue
cases per unit.

## Cikgu Sensai against Kata-Kata (Kata-Kata wins)

The Guru page shows Kata-Kata's card (term, gloss, Japanese) and frame by ID, so a difference in the card is not copied. Where Cikgu's line
carries a register label the card lacks, the label stays on the example (`spoken`, `informal`). Differences in the text itself are listed here.

Differences that apply to every chapter:

- Sedia Kelas card counts, "all N cards" and the ledger-batch history in the keys were left out or made live (counts of cards that Cikgu
  gave were checked and match Kata-Kata today: Sedia Kelas 29, 26 and 27 cards in chapters 2, 4 and 5; chapters 3, 4 and 5 hold 73, 71 and 63 cards; scene
  card ranges and scenario line ranges match).
- Dunia scene names are written «…» when every word passes the ledger at the chapter. Five names do not (see below), so the text uses the
  Kata-Kata English title instead ("Chatting in the pantry", "To the bank and post office", "A beach holiday", "Baby photos", "Hanging out at
  the mamak"), and 「…」 the Japanese title in Japanese text.
- Cikgu left some Malay unmarked in English text («ringgit», «sen», «Encik», «kilo», question words, grammar point labels); every such word is now in «…».
- Cikgu's pattern boxes are its own copy of each frame. The Guru page shows Kata-Kata's frame; the boxes that differ are listed per chapter.
- Cikgu's culture note and test minutes disagree with its plan: the culture component says 10 minutes and the plan block 5 (40 to 45 in Block E);
  the test component says 20 and the plan 10 (15 to 25; the rest is self-check). The plan block wins: culture 5, test 10 (as chapter 1).
  In chapters 3, 4 and 5 the six ladder drills add up to 23 minutes (28 in 4B and 5 with the timeline and markers drills) and the plan
  gives the ladder 20, so those drills carry no minutes of their own. In chapter 2 they add up to 20 and stay.

### Chapter 2
- vocab 2A L-0037 → ms-c02-002: gloss_en Cikgu «I, me (casual, close friends; spoken)» / Kata-Kata «I, me (casual, close friends)»
- vocab 2A L-0052 → ms-c02-017: term Cikgu «di mana» / Kata-Kata «di mana / di manakah»
- vocab 2A L-1017 → ms-c02-072: gloss_ja Cikgu «マレー（«bahasa Melayu»＝マレー語）» / Kata-Kata «マレー（語・人）»
- vocab 2A L-0473 → ms-c02-064: gloss_en Cikgu «to speak (everyday form)» / Kata-Kata «to speak, say»
- vocab 2A L-0216 → ms-c05-008: term Cikgu «sedikit» / Kata-Kata «sedikit / sikit»; gloss_en Cikgu «a little («sikit» is the spoken form)» / Kata-Kata «a little»
- vocab 2A L-0944 → ms-d-pejabat-sembang-03: gloss_en Cikgu «really? (spoken)» / Kata-Kata «really?»
- vocab 2A L-0945 → ms-d-pejabat-sembang-04: gloss_en Cikgu «not at all, no way (spoken)» / Kata-Kata «not at all, no way (brushing something off)»
- vocab 2A L-0947 → ms-d-pejabat-sembang-06: gloss_en Cikgu «long time no see (spoken)» / Kata-Kata «long time no see»
- vocab 2A L-0949 → ms-d-pejabat-sembang-08: term Cikgu «kot» / Kata-Kata «kot / kut»; gloss_en Cikgu «maybe, I think (end of a sentence; spoken)» / Kata-Kata «maybe, I think (at the end of a sentence)»
- vocab 2A L-0950 → ms-d-pejabat-sembang-09: gloss_en Cikgu «great, awesome (spoken)» / Kata-Kata «great, awesome»
- vocab 2A L-0951 → ms-d-pejabat-sembang-10: gloss_en Cikgu «really fun, enjoyable (spoken)» / Kata-Kata «really fun, enjoyable»
- vocab 2A L-0952 → ms-d-pejabat-sembang-11: gloss_en Cikgu «group of friends, crew (spoken)» / Kata-Kata «group of friends, crew»
- vocab 2A L-0948 → ms-d-pejabat-sembang-07: gloss_en Cikgu «just a little (spoken)» / Kata-Kata «just a little»
- vocab 2B L-0052 → ms-c02-017: term Cikgu «di manakah» / Kata-Kata «di mana / di manakah»; gloss_en Cikgu «where (formal)» / Kata-Kata «where»
- vocab 2B L-0988 → ms-c02-070: gloss_en Cikgu «yes/no question opener (Is it …?)» / Kata-Kata «yes/no question opener (Adakah ...? = Is it ...?)»
- vocab 2B L-0783 → ms-c02-065: gloss_en Cikgu «Can …? / May I …? (polite)» / Kata-Kata «"Can ...?" / "Would it be possible ...?" (polite form of boleh)»; gloss_ja Cikgu «「〜できますか・〜してもいいですか」（«boleh» のていねいな形）» / Kata-Kata «「〜できますか」（boleh のていねいな形）»
- vocab 2B L-0082 → ms-c02-047: term Cikgu «guru» / Kata-Kata «guru / cikgu»
- vocab 2B L-0080 → ms-c02-045: term Cikgu «isteri» / Kata-Kata «isteri / suami»
- vocab 2B L-1024 → ms-c02-079: gloss_en Cikgu «singing along to recorded music (loan from Japanese)» / Kata-Kata «karaoke»
- vocab 2B L-1020 → ms-c02-075: gloss_en Cikgu «film, movie» / Kata-Kata «film, movie (tengok filem = watch a movie)»
- vocab 2B L-1025 → ms-c02-080: gloss_en Cikgu «the club-and-ball sport («main golf» = play golf)» / Kata-Kata «golf (main golf = play golf)»
- vocab 2B L-0968 → ms-c02-066: gloss_en Cikgu «the shuttlecock sport» / Kata-Kata «badminton (also: bulu tangkis)»
- vocab 2B L-1023 → ms-c02-078: gloss_en Cikgu «to cook («suka masak» = like cooking)» / Kata-Kata «to cook; cooked (suka masak = like cooking)»
- vocab 2B L-1029 → ms-c02-084: gloss_en Cikgu «to go on trips (spoken English loan)» / Kata-Kata «to travel (spoken English loan)»
- vocab 2B L-1030 → ms-c02-085: gloss_en Cikgu «walking in the hills (spoken English loan)» / Kata-Kata «hiking (spoken English loan)»
- vocab 2B L-0526 → ms-d-pejabat-pagi-04: term Cikgu «emel» / Kata-Kata «emel / e-mel»
- vocab 2B L-0532 → ms-d-pejabat-pagi-10: gloss_en Cikgu «boss (informal)» / Kata-Kata «boss»
- frame 2a-pattern-1 ms-c02-f01: Cikgu box ««Nama saya» ___ . / «Ini» ___ . «Namanya» ___ .» / Kata-Kata «Nama saya ___.» (Nama saya Tanaka.)
- frame 2a-pattern-2 ms-c02-f02: Cikgu box ««Siapa nama» (title)? / ___ «siapa»?» / Kata-Kata «Siapa nama (title)?» (Siapa nama encik?)
- frame 2a-pattern-4 ms-c02-f08: Cikgu box «___ «di mana»? / «Di mana» ___ ?  (unit 2B adds «di manakah»)» / Kata-Kata «Di manakah ___?» (Di manakah pejabat encik?)
- frame 2b-pattern-1 ms-c02-f04: Cikgu box ««Saya kerja di» ___ . «Saya» (job) . / «Saya belajar di» ___ .» / Kata-Kata «Saya kerja di ___. Saya (job / pe- word).» (Saya kerja di syarikat Jepun. Saya jurutera.)
- frame 2b-pattern-2 ms-c02-f06: Cikgu box ««Saya tinggal di» ___ ( «dengan» ___ ).» / Kata-Kata «Saya tinggal di ___.» (Saya tinggal di Mont Kiara.)
- frame 2b-pattern-4 ms-c02-f08: Cikgu box ««Di manakah» ___ ? / «Adakah» ___ ? / «Bolehkah» ___ ?» / Kata-Kata «Di manakah ___?» (Di manakah pejabat encik?)
- 2A conversation: Cikgu's gapped lines had a space before punctuation («___ .», «___ ,», «___ ?») and, for the «di mana» gap, a line that already
  held «di» («Kampung encik di ___ ?» with the key «di mana»). Now «Kampung encik ___?» with the key «di mana», and no space before the
  punctuation (lines 10, 15, 16); 2B line 12 the same. The key line "«sedikit» (or «sikit»)" gives one gap, «sedikit».

### Chapter 3
- vocab 3B L-0120 → ms-c03-022: term Cikgu «wang» / Kata-Kata «duit / wang»; gloss_en Cikgu «money (standard vs everyday)» / Kata-Kata «money»
- vocab 3B L-1000 → ms-c03-068: term Cikgu «sahaja» / Kata-Kata «sahaja / saja»; gloss_en Cikgu «only (standard / spoken)» / Kata-Kata «only (sahaja standard; saja spoken)»
- frame 3a-pattern-3 ms-c03-f03: Cikgu box ««Umur saya» [number + «belas» / «puluh»] «tahun».» / Kata-Kata «Berapa umur (title)? / Umur saya ___ tahun.» (Umur saya tiga puluh lima tahun.)
- frame 3a-pattern-4 ms-c03-f07: Cikgu box «Read a number as a quantity or as digits.» / Kata-Kata «Nombor telefon saya ___.» (Nombor telefon saya kosong satu dua...)
- frame 3b-pattern-3 ms-c03-f02: Cikgu box ««Saya bayar» ___ / «Baki» ___ .» / Kata-Kata «Harganya ___ ringgit (___ sen).» (Harganya lapan ringgit lima puluh sen.)
- frame 3b-pattern-4 ms-c03-f01: Cikgu box ««Ini» ___ «bukan» ___ / «Betul?»» / Kata-Kata «Berapa harga ___?» (Berapa harga mangga ini?)
- frame 3c-pattern-1 ms-c03-f04: Cikgu box ««Ini kali» [«pertama» / «kedua» / «ketiga»] «saya di» ___.» / Kata-Kata «Ini kali (ordinal) saya di ___.» (Ini kali kedua saya di Malaysia.)
- frame 3c-pattern-3 ms-c03-f06: Cikgu box ««Berapa» [«panjang» / «lebar» / «tinggi» / «berat»] ___? — ___ «sentimeter» / «kilo».» / Kata-Kata «Ketinggian ___ ___ meter.» (Ketinggian bangunan ini tiga ratus meter.)
- frame 3c-pattern-4 ms-c03-f06: Cikgu box «Fractions and decimals: «setengah», «suku», «perpuluhan».» / Kata-Kata «Ketinggian ___ ___ meter.» (Ketinggian bangunan ini tiga ratus meter.)
- «Satu per tiga untuk saya.» (3C, L-0141): the ledger row now reads «satu pertiga» (Nombor & Masa edit of 15 Nov); the example uses Kata-Kata's form.
- Grammar point label "ke- ordinals and kali" had «ke-» unmarked; it is now ‹ke-› with a source (Ledger L-0135 to L-0137, Affix tag ke-).

### Chapter 4
- vocab 4A L-0188 → ms-c04-034: gloss_en Cikgu «once; very (after an adjective)» / Kata-Kata «once»; gloss_ja Cikgu «一回；とても（後置）» / Kata-Kata «一回»
- vocab 4B L-0190 → ms-c04-036: gloss_en Cikgu «in the middle of (spoken form of «sedang»)» / Kata-Kata «in the middle of (spoken)»
- vocab 4B L-0193 → ms-c04-039: term Cikgu «sudah» / Kata-Kata «sudah / dah»; gloss_en Cikgu «already, done (standard «sudah»; spoken «dah»)» / Kata-Kata «already, done»
- vocab 4B L-0202 → ms-c04-049: term Cikgu «balik» / Kata-Kata «balik / pulang»; gloss_en Cikgu «to go back, return home («balik» everyday; «pulang» also common in writing)» / Kata-Kata «to go back, return home»
- vocab 4B L-0614 → ms-c04-057: gloss_en Cikgu «breakfast; to have breakfast» / Kata-Kata «Breakfast»
- vocab 4B L-0173 → ms-c04-019: gloss_en Cikgu «next (time); front («hadapan» is the formal word)» / Kata-Kata «next (time); front»; gloss_ja Cikgu «次の；前（«hadapan» は改まった言い方）» / Kata-Kata «次の；前»
- frame 4a-pattern-1 ms-c04-f01: Cikgu box ««Pukul berapa sekarang?» / «Sekarang pukul» ___ («pagi» / «tengah hari» / «petang» / «malam»).» / Kata-Kata «Pukul berapa sekarang? / Sekarang pukul ___.» (Sekarang pukul empat suku.)
- frame 4a-pattern-2 ms-c04-f01: Cikgu box ««Hari ini hari apa?» / «Hari ini hari bulan berapa?» / «Apa tarikh hari ini?»» / Kata-Kata «Pukul berapa sekarang? / Sekarang pukul ___.» (Sekarang pukul empat suku.)
- frame 4a-pattern-3 ms-c04-f02: Cikgu box ««Saya» ___ «setiap» ___ . / «Saya» [«selalu» / «biasanya» / «kadang-kadang» / «jarang» / «tidak pernah»] ___ .» / Kata-Kata «Saya ___ setiap ___.» (Saya bangun setiap pagi.)
- frame 4a-pattern-4 ms-c04-f01: Cikgu box ««Bila» ___ ? / «Berapa jam?» («pukul» = clock time, «jam» = how long)» / Kata-Kata «Pukul berapa sekarang? / Sekarang pukul ___.» (Sekarang pukul empat suku.)
- frame 4b-pattern-1 ms-c04-f05: Cikgu box ««Sudah» ___ ? / «Sudah.» / «Belum.» (spoken: «Dah» ___ ?)» / Kata-Kata «Sudah ___? / Sudah. / Belum.» (Sudah makan? Belum.)
- frame 4b-pattern-2 ms-c04-f03: Cikgu box ««Saya sedang» ___ . / «Saya masih» ___ . (spoken: «tengah»)» / Kata-Kata «Saya sedang / masih ___.» (Saya masih makan.)
- frame 4b-pattern-4 ms-c04-f06: Cikgu box ««Saya pernah» ___ . / «Saya belum pernah» ___ . / «Saya tidak pernah» ___ .» / Kata-Kata «Saya pernah / belum pernah ___.» (Saya belum pernah makan mangga.)
- 4B Pattern 4 Q&A line 4 carries a «(spoken)» marker after the answer; the Q&A fields are Malay only, so the marker is not kept (chapter 5 Pattern 2 line 5 too). Cikgu's fast-pack list has eight patterns for seven frames; the frames used are f01, f01, f02, f01, f05, f03, f06, f07 (pattern 6 also
  uses f04).

### Chapter 5
- vocab 5 L-0520 → ms-c05-015: gloss_en Cikgu «bland, unsweetened (in chapter 3: to bargain)» / Kata-Kata «to bargain; bland»
- vocab 5 L-0227 → ms-c05-020: term Cikgu «jingga» / Kata-Kata «oren / jingga»; gloss_en Cikgu «orange (the colour; both forms are used)» / Kata-Kata «orange»
- vocab 5 L-0261 → ms-c05-055: term Cikgu «teh» / Kata-Kata «teh / kopi»
- vocab 5 L-0211 → ms-c05-003: gloss_en Cikgu «how (spoken form of «bagaimana»)» / Kata-Kata «how (spoken)»
- vocab 5 L-0688 → ms-c05-059: gloss_en Cikgu «because; the reason (an answer to «kenapa»)» / Kata-Kata «Reason; because»
- vocab 5 L-1050 → ms-c05-064: gloss_en Cikgu «because (answers «kenapa» like «sebab»)» / Kata-Kata «because»
- vocab 5 L-0215 → ms-c05-007: term Cikgu «tetapi» / Kata-Kata «tetapi / tapi»; gloss_en Cikgu «but (spoken «tapi»)» / Kata-Kata «but»
- vocab 5 L-0213 → ms-c05-005: term Cikgu «mahu» / Kata-Kata «mahu / nak»; gloss_en Cikgu «to want (spoken «nak»)» / Kata-Kata «to want»
- vocab 5 L-0935 → ms-d-lepak-mamak-05: gloss_en Cikgu ««roti canai» (flaky flatbread eaten with curry)» / Kata-Kata «roti canai (flaky flatbread with curry)»
- vocab 5 L-0216 → ms-c05-008: term Cikgu «sedikit» / Kata-Kata «sedikit / sikit»; gloss_en Cikgu «a little («sikit» is the spoken form)» / Kata-Kata «a little»
- vocab 5 L-0099 → ms-c03-001: term Cikgu «kosong» / Kata-Kata «kosong / sifar»; gloss_en Cikgu «zero, empty» / Kata-Kata «zero»
- vocab 5 L-0193 → ms-c04-039: term Cikgu «sudah» / Kata-Kata «sudah / dah»; gloss_en Cikgu «already, done (standard «sudah»; spoken «dah»)» / Kata-Kata «already, done»
- frame pattern-1 ms-c05-f01: Cikgu box «(noun) «ini» / «itu» (adjective). / (noun) «ini» «tidak» (adjective).» / Kata-Kata «(noun) ini (adjective).» (Kopi ini pahit.)
- frame pattern-2 ms-c05-f02: Cikgu box ««Bagaimana rasa» ___ ? / ___ , «tetapi» ___ . (spoken: «Macam mana», «tapi»)» / Kata-Kata «Bagaimana rasa ___? / ___, tetapi ___.» (Bagaimana rasa roti canai ini? Sedap, tetapi pedas.)
- frame pattern-3 ms-c05-f03: Cikgu box ««Saya mahu» ___ «yang» ___ . / ___ «atau» ___ ? (spoken: «nak»)» / Kata-Kata «Saya mahu ___ yang ___.» (Saya mahu kopi yang panas.)
- frame pattern-4 ms-c05-f04: Cikgu box ««Saya rasa» ___ . / «Kenapa» (= «mengapa», «apa sebab») ___ ? «Sebab» (or «kerana») ___ .» / Kata-Kata «Saya rasa ___.» (Saya rasa penat.)
- frame pattern-5 ms-c05-f05: Cikgu box ««Saya mahu» ___ , «kurang manis», «ais sedikit». / «Panas atau sejuk?»» / Kata-Kata «Saya mahu ___, kurang manis, ais sedikit.» (Saya mahu teh tarik, kurang manis, ais sedikit.)
- Pattern 4 covers frames f04 and f06 in Cikgu; the schema allows one frame per note, so the note names f04 and the grammar key keeps the sentence about f06.
- Listening "After": the English says to shadow lines 4, 8 and 12, the Japanese says 4・8・10 (Cikgu's own mismatch, kept; Sam to say which).

## Words missing ledger rows (for Claude and Sam)

No new ledger rows were added. A Malay string failed the check in these cases:

| Word | Where | What the ledger says | What I did |
| --- | --- | --- | --- |
| «penjual» | 3B Drill 5, item 2 (`___ nama penjual?`) | no row | item left out (3B drill 5 has seven items); the key was split before |
| «sembang», «pantri» | Dunia scene «Sembang di pantri» (chapter 2 scene, six places) | «sembang» Ch5; «pantri» no row | English scene title in the text |
| «ke», «bank» | «Ke bank dan pejabat pos» (ch 3 scene), «Cuti ke pantai» (ch 4 scene) | Ch7 | English scene titles |
| «gambar» | «Gambar bayi» (ch 5 scene) | Ch8 | English scene title |
| «kedai» | «Lepak di kedai mamak» (ch 5 scene) | Ch7 | English scene title |
| «per» | «Satu per tiga» (3C) | row is «satu pertiga» | Kata-Kata's form |

Claude/Sam: the five scene titles are Kata-Kata's own Dunia titles; chapters 2, 3, 4 and 5 prime scenes whose Malay titles use words the ledger places
later (or not at all). A ledger decision would let the Malay titles be used. `formal`, `digit` and `idea` in English text are English words;
they are now on the Guru homograph list.

Mention-only words (‹…›, not taught, each with its source in `content/guru/mentions.json`), new in these chapters: chapter 2: ‹tulis›, ‹kerja›,
‹bekerja›, ‹ajar›, ‹lawat›, ‹lancong›, ‹tani›, ‹pandu›, ‹urus›, ‹makan›, ‹minum›, ‹masak›, ‹baca›, ‹soal›, ‹jawab›, ‹latih›, ‹mana›, ‹dari mana›, ‹bukan›,
‹bercakap›, ‹cafe›, ‹melancong›, ‹mendaki›; chapter 3: ‹se-›, ‹ke-›, ‹kesatu›, ‹dalam›; chapter 4: ‹ke›, ‹biasa›, ‹kurang suku›; chapter 5: ‹kurang›,
‹lebih›, ‹paling›, ‹daripada›, ‹jambu›, ‹teh O›, ‹rumah sakit›. Sources are Cikgu Sensai's `malay-mentions.json` entries, except ‹ke-› (written here from
the ledger rows L-0135 to L-0137).

## New labels

No new `skills[]` block: the writing and review blocks are `writing[]` and `review[]`, so there is no `guru.skills.<id>` key. The plan needs labels for block ids `W`
and `R`: `guru.block_writing` en «Writing block», ja «ライティングブロック», ms «Blok penulisan»; `guru.block_review` en «Review block», ja «復習ブロック», ms «Blok ulang kaji».

## Unsure, for Sam

- **Japanese**: all `ja` strings are Cikgu's drafts, paired to the English by script (shared «…» spans, then order). Where Cikgu has no Japanese the page shows English.
  Check the opener, listening and fast-pack pairs first.
- **Culture notes in chapters 3, 4 and 5 make factual claims** (rounding of cash totals since 2008, the Malaysian Standard Time Act 1981, weekend days by state,
  the Employment Act 1955 amendment, the «mamak» stall, the flag colours, climate). I ported them as Cikgu wrote them and did not check them against sources;
  Cikgu's own source line says several are Rank 3 and unchecked. Check before teaching.
- **Pattern-to-frame links**: Cikgu names a frame for every pattern even when the box teaches something else (3A 4, 3B 4, 3C 4, 4A 2 and 4, fast-pack pattern 2 and 4 of chapter 4).
  I kept Cikgu's frame; the card then shows a frame that does not match the box.
- **Test time**: 10 minutes everywhere, from the plan (Cikgu's component said 20).
- **Opener**: three identical «Setting and recall» sections in chapter 3 (one per unit); the format has one opener object.
