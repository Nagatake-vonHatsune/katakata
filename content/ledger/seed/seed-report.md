# Multilingual ledger seed: report

Built by `python3 -I tools/ledger/seed_multilingual.py build` from the ledger snapshot at `d18aeac` and Hanashishou `0c6cef2` (full commits and blob hashes in `SOURCE.json`). Generated: do not edit.

## Rows per tab against the design note's estimates (section 3)

| Tab | Rows | Estimate | Note |
|---|---|---|---|
| senses | 2,483 | ≈ 2,150 to 2,350 | 2110 from the ledger, 170 English-only, 48 false-friend, 155 Japanese-only; 132 Merged, each on one of Sam's verdicts (no M3/M5/M7 merge without one) |
| english | 414 | ≈ 400 | 357 Hanashishou English words + 57 false-friend trap and correct words |
| japanese | 406 | ≈ 405 | 374 Hanashishou Japanese-target words + 32 false-friend forms (phase J1 only) |
| links | 3,071 | ≈ 3,000 | sense 3002, register 24, variant 8, false_friend 37 |
| languages | 3 | ≈ 3 | ms, en, ja |

Links by type and fit / subtype:

| Type | Fit / subtype | Rows |
|---|---|---|
| false_friend | calque | 9 |
| false_friend | katakana | 16 |
| false_friend | loan | 2 |
| false_friend | local | 1 |
| false_friend | wasei | 9 |
| register | spoken | 24 |
| sense | broader | 1 |
| sense | exact | 2988 |
| sense | narrower | 3 |
| sense | overlap | 10 |
| variant | regional | 1 |
| variant | spelling | 7 |

## Review list (`seed-review.csv`)

| Category | Rows |
|---|---|
| Concept tags | 15 |
| English word, no sense match | 166 |
| English word, sense match to check | 13 |
| English word, several sense matches | 11 |
| Hanashishou meaning differs | 1 |
| Japanese word, no sense match | 148 |
| Japanese word, sense match to check | 35 |
| Japanese word, several sense matches | 12 |
| M1 two forms | 19 |
| M2 split | 8 |
| M3 same EN and JA gloss | 36 |
| M5 same EN gloss, different JA | 73 |
| M6 extra gloss | 245 |
| M7 standard and spoken rows | 18 |

Total: 800 rows; 800 with a verdict or note from Sam.

## Merge rules applied

- M1: 25 two-form rows with one meaning: one sense, a sense link per form (From form); register links only for pairs in `content/rules/`.
- M2: 8 two-form rows with two meanings: two senses each (+8 senses).
- M3: 36 groups / 73 rows with the same English and Japanese gloss (design note: 38 / 77): proposed, not applied. M7 pairs are listed apart.
- M5: 73 groups with the same English gloss and different Japanese (all same-English groups: 105 / 225 rows; design note 113 / 243): listed.
- M6: rows with several glosses seed from the first; the rest are listed as candidate senses.
- M7: 18 standard / spoken pairs on separate rows (rules pairs): register link in the seed, merge proposed.
- M8: 7 Retired rows: no sense (3 more, retired after the seed, keep their senses with their links marked Retired).
- Concept tags: 181 senses carry at least one (function words only).

## Rule pairs (`content/rules/stage-rules.json`, register_pairs)

| Spoken | Standard | Standard row | Spoken row |
|---|---|---|---|
| nak | mahu | L-0213 «mahu» | L-0213 «nak» |
| tak | tidak | L-0030 «tidak» | L-0030 «tak» |
| dah | sudah | L-0193 «sudah» | L-0193 «dah» |
| ni | ini | L-0985 | L-1263 |
| tu | itu | L-0986 | L-1264 |
| sikit | sedikit | L-0216 «sedikit» | L-0216 «sikit» |
| saja | sahaja | L-1000 «sahaja» | L-1000 «saja» |
| tapi | tetapi | L-0215 «tetapi» | L-0215 «tapi» |
| macam mana | bagaimana | L-0210 | L-0211 |
| macam tu | seperti itu | no ledger row | L-1262 |
| tak apa | tidak mengapa | L-1261 | L-0940 |
| takpe | tidak mengapa | L-1261 | L-1266 |
| tak tahan | tidak boleh tahan | L-1267 | L-0690 |
| set | setuju | L-1255 | L-0703 |
| kat | di | L-0053 | L-1252 |
| je | sahaja | L-1000 «sahaja» | L-1802 |
| tau | tahu | L-0477 | L-1804 |
| kejap | sekejap | L-1046 | L-1808 |
| motor | motosikal | L-0489 | L-1811 |
| komplen | aduan | L-1183 | L-1809 |
| bisnes | perniagaan | L-1655 | L-2027 |
| takkan | tidak akan | no ledger row | no ledger row |
| kesian | kasihan | L-2028 | L-2029 |
| makin | semakin | L-2030 | L-2031 |
| mak | emak | L-2032 | L-2033 |
| ngantuk | mengantuk | L-0768 | L-2034 |

Japanese rows with no reading yet (none in Hanashishou's furigana): 47.
