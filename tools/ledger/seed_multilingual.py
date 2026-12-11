"""Seed the multilingual ledger tabs (Senses, English, Japanese, Links, Languages) from the Malay ledger and Hanashishou.

Design: "Multilingual ledger: design note v2" (4 Dec 2026), phase P1, with Sam's decisions of 4 Dec 2026 (Journal 298).
Nothing here writes to the Google Sheet. The output is import-ready UTF-8 CSVs that Sam imports into new tabs.

Usage (from the repo root):
    python3 -I tools/ledger/seed_multilingual.py seed ../hanashishou      # extract + build (the normal run)
    python3 -I tools/ledger/seed_multilingual.py extract ../hanashishou   # only remake hanashishou-input.json
    python3 -I tools/ledger/seed_multilingual.py build [--out DIR] [--review FILE]   # rebuild the CSVs from the committed inputs
    python3 -I tools/ledger/seed_multilingual.py check [DIR]              # the seed's own invariants (exit 1 on a problem)
    python3 -I tools/ledger/seed_multilingual.py report [DIR]             # counts per tab against the design note's estimates
    python3 -I tools/ledger/seed_multilingual.py verify <tab> <read.json> [<read2.json> ...]

Inputs: content/ledger/malay-ledger.csv (never changed here), content/rules/stage-rules.json (register pairs, read only),
content/concepts/concepts.json (concept IDs, read only), content/ledger/seed/hanashishou-input.json (made by `extract`
from a clean Hanashishou checkout; it records the commit) and Sam's verdicts in content/ledger/seed/seed-review.csv.

Outputs in content/ledger/seed/: senses.csv, english.csv, japanese.csv, links.csv, languages.csv (header row = the tab's
columns; IDs pre-assigned; Changed by "Claude (seed)"), seed-review.csv (every decision for Sam, with a verdict column
that the next build applies), seed-report.md (counts against the estimates) and SOURCE.json (source commits and blob
hashes). A second build gives identical bytes.

verify: <tab> is senses, english, japanese, links or languages; <read.json> is the Google Sheets get_values JSON of the
imported tab (A1:<last column><last row>; give several files when the read was split). It exits 1 unless every cell
equals the seed file, like tools/ledger/writeback.py verify.
"""

import csv
import hashlib
import io
import json
import re
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEDGER = ROOT / "content/ledger/malay-ledger.csv"
RULES = ROOT / "content/rules/stage-rules.json"
CONCEPTS = ROOT / "content/concepts/concepts.json"
SEED_DIR = ROOT / "content/ledger/seed"
HS_INPUT = SEED_DIR / "hanashishou-input.json"
REVIEW = SEED_DIR / "seed-review.csv"

SEED_DATE = "2026-12-04"  # "Last changed" of every seeded row; a fixed value so that a second run gives identical bytes
BY = "Claude (seed)"
HS_PACKS = ["daily-life", "health", "home-condo", "office", "social", "tutorial"]

HEADERS = {
    "senses": ["ID", "Gloss (EN)", "Gloss (JA)", "Word class", "Concepts", "Domain", "Distinction", "JA review", "Status",
               "Merged into", "Origin", "Sam's notes", "Last changed", "Changed by"],
    # Design note 1.4 (v2): TSL and TOEIC topic "in practice placed after H" (EVP level).
    "english": ["ID", "English", "POS", "Guideword", "Meaning (EN)", "Meaning (JA)", "Variety", "EVP level", "TSL",
                "TOEIC topic", "EVP checked", "Hanashishou (pack · band)", "Kata-Kata (card IDs)", "Kata-Kata place",
                "Origin", "Review status", "Action (open)", "Sam's notes", "Last changed", "Changed by"],
    "japanese": ["ID", "Japanese", "Reading", "POS", "Register", "Loan", "Level (approx)", "Level source",
                 "Hanashishou (pack · band)", "Origin", "ja_review", "Status", "Action (open)", "Sam's notes",
                 "Last changed", "Changed by"],
    "links": ["ID", "From ID", "From form", "Type", "Fit / subtype", "To ID", "To form", "Trap form", "Correct ID",
              "Note (EN)", "Note (JA)", "Evidence", "Status", "JA review", "Last changed", "Changed by"],
    "languages": ["Code", "Tab", "ID prefix", "Standard", "Level source", "Dictionary of record", "Reviewer",
                  "Snapshot file"],
}
REVIEW_HEADER = ["Review ID", "No.", "Category", "Items", "Forms / words", "Glosses and evidence", "Proposed",
                 "Applied in seed", "Verdict options", "Sam's verdict", "Sam's note"]
TABS = ["senses", "english", "japanese", "links", "languages"]

# Design note section 3, "Expected counts" (low, high).
ESTIMATES = {"senses": (2150, 2350), "english": (400, 400), "japanese": (405, 405), "links": (3000, 3000), "languages": (3, 3)}

LINK_TYPES = {"sense": {"exact", "narrower", "broader", "overlap"},
              "register": {"spoken", "casual", "formal", "written"},
              "variant": {"spelling", "regional"},
              "false_friend": {"katakana", "wasei", "loan", "calque", "local"}}

# ---------------------------------------------------------------------------------------------------------------
# Hand tables (each is checked against the data at build time)
# ---------------------------------------------------------------------------------------------------------------

# M2: two-form rows that hold two meanings. form -> indexes of the row's meanings (split on « / » or, for L-0195, «;»).
M2 = {
    "L-0034": {"Abang": [0], "Kakak": [1]},
    "L-0035": {"Pak cik": [0], "Mak cik": [1]},
    "L-0080": {"isteri": [0], "suami": [1]},
    "L-0152": {"sentimeter": [0], "meter": [1]},
    "L-0195": {"baru": [0, 1], "baharu": [1]},
    "L-0261": {"teh": [0], "kopi": [1]},
    "L-0330": {"pintu masuk": [0], "pintu keluar": [1]},
    "L-0339": {"bas": [0], "teksi": [1]},
}

# M1: two-form rows with one meaning whose forms are not a register pair in content/rules/.
# ("variant", subtype, preferred form) | ("synonym",) | ("withheld", why)
M1 = {
    "L-0041": ("withheld", "«kau» is the short, very casual form of «engkau»; no register pair in content/rules/"),
    "L-0052": ("withheld", "«di manakah» adds the formal question particle -kah; no register pair in content/rules/"),
    "L-0082": ("synonym",), "L-0099": ("synonym",), "L-0120": ("synonym",), "L-0138": ("synonym",),
    "L-0141": ("synonym",), "L-0202": ("synonym",), "L-0227": ("synonym",), "L-0285": ("synonym",),
    "L-0304": ("synonym",), "L-1068": ("synonym",),
    "L-0753": ("synonym",),  # «bagasi tangan» added beside «bagasi kabin» after the seed (Sam, 11 Dec 2026: «Use both»)
    "L-0411": ("variant", "spelling", "selsema"), "L-0502": ("variant", "spelling", "stokin"),
    "L-0526": ("variant", "spelling", "emel"), "L-0708": ("variant", "spelling", "krew"),
    "L-0949": ("variant", "spelling", "kot"),
    "L-1070": ("variant", "spelling", "Tahun Baharu Cina"),  # the ledger's meaning cell: «Tahun Baharu Cina is the official form»
    "L-1200": ("withheld", "«MC» is the spoken form of «cuti sakit» (from \"medical certificate\"); no register pair in content/rules/"),
}

# M3 groups the tool proposes to keep apart (design note: "Refuse when one language distinguishes them").
REFUSE = {
    frozenset(["L-0044", "L-0045"]): "kami excludes the listener; kita includes the listener",
    frozenset(["L-0375", "L-0401"]): "tolong asks for help or a favour; sila invites or tells politely",
}

# Concept tags (content/concepts/concepts.json IDs) on clear function senses. By POS, then by ledger ID.
CONCEPT_BY_POS = {"aspect": ["tense-aspect"], "question": ["questions"], "question word": ["questions"],
                  "number": ["numbers-quantity"], "counter": ["numbers-quantity"], "classifier": ["numbers-quantity"]}
CONCEPT_BY_ID = {
    "frequency": "L-0182 L-0183 L-0184 L-0185 L-0186 L-0188 L-1498 L-1644",
    "time-dates": "L-0026 L-0161 L-0378 L-0379 L-1001 L-1002 L-1007 L-1086 L-1211 L-1212 L-1363 L-1627 L-1632 L-1744",
    "numbers-quantity": "L-0116 L-0216 L-0217 L-0374 L-1343",
    "comparison": "L-0265 L-0266 L-0267 L-0274 L-1572 L-1599 L-2030 L-2031",
    "place-direction": "L-0053 L-0054 L-0296 L-0297 L-0298 L-0299 L-0300 L-0301 L-1060 L-1252 L-1277",
    "describing": "L-0212 L-0271 L-0272 L-0273",
    "questions": "L-0783 L-1253",
    "requests-politeness": "L-0375 L-0401 L-0783 L-1062",
    "linking": "L-0055 L-0214 L-0215 L-0320 L-0341 L-0879 L-0908 L-1050 L-1201 L-1202 L-1203 L-1204 L-1205 L-1206 "
               "L-1207 L-1208 L-1209 L-1210 L-1211 L-1217",
    "modality": "L-0076 L-0213 L-1185 L-1186 L-1199 L-1315 L-1445 L-1738 L-1796",
    "passive": "L-0377",
    "mishaps-apology": "L-0018 L-0787 L-0940 L-0942 L-1261",
    "invitations": "L-0075 L-0541 L-1081",
    "greetings-self": "L-0002 L-0003 L-0004 L-0005 L-0006 L-0007 L-0008 L-0012 L-0014 L-0016 L-0017 L-0028 L-0036 "
                      "L-0048 L-0538 L-0672 L-1698",
}

# English rows the false friends need beyond Hanashishou's English vocabulary (design note section 3, "English rows").
# label: (headword, POS, guideword, variety, gloss EN, gloss JA, sense) where sense is "new" (an English-only sense from
# the gloss), "match" (an existing sense by headword, else new) or "same:<label>" (the sense of that English row).
FF_EN = {
    # traps that are real English words
    "small": ("small", "adjective", "SIZE", "standard", "little in size", "大きさが小さい", "new"),
    "consent": ("consent", "noun", "PERMISSION", "standard", "permission to do something", "同意・許可", "new"),
    "service": ("service", "noun", "WORK", "standard", "the work a company does for its customers", "企業が客のために行う仕事・業務", "new"),
    "measure": ("measure", "verb", "SIZE", "standard", "to find the size or length of something", "大きさや長さを測る", "new"),
    "revert (GO BACK)": ("revert", "verb", "GO BACK", "standard", "to go back to an earlier state", "元の状態に戻る", "new"),
    "make": ("make", "verb", "CREATE", "standard", "to create or produce something", "作る・生み出す", "new"),
    "insist": ("insist", "verb", "DEMAND", "standard", "to say something firmly and refuse to give way", "強く言い張る", "new"),
    "surely": ("surely", "adverb", "EXPECTATION", "standard", "used to show you expect something is true", "きっと〜だろう（期待・推測）", "new"),
    "sure": ("sure", "adjective", "PERSON", "standard", "confident that something is true", "（人が）確信している", "new"),
    "slope": ("slope", "noun", "INCLINE", "standard", "a surface that goes up or down, like a hillside", "坂・斜面", "new"),
    "claim": ("claim", "verb", "SAY TRUE", "standard", "to say that something is true", "（事実だと）主張する", "new"),
    "drink": ("drink", "verb", "", "standard", "to take liquid into the mouth and swallow it", "（液体を）飲む", "match"),
    "condition": ("condition", "noun", "ILLNESS", "standard", "a long-term illness", "持病・長く続く病気", "new"),
    "cooler": ("cooler", "noun", "DRINKS BOX", "standard", "an insulated box that keeps drinks cold", "飲み物を冷やしておく箱", "new"),
    "reform": ("reform", "verb", "SYSTEM", "standard", "to change a system or law to improve it", "制度や法律を改革する", "new"),
    "front": ("front", "noun", "FRONT PART", "standard", "the front part of something", "前の部分", "match"),
    "charge": ("charge", "verb", "ASK TO PAY", "standard", "to ask someone to pay an amount", "料金を請求する", "new"),
    "Viking": ("Viking", "noun", "", "standard", "a Norse sea warrior of long ago", "昔の北欧の海の戦士", "new"),
    "tension": ("tension", "noun", "STRESS", "standard", "a feeling of stress or worry", "緊張・不安", "new"),
    "fight": ("fight", "verb", "HIT", "standard", "to hit or argue with someone", "戦う・けんかする", "new"),
    "naive": ("naive", "adjective", "", "standard", "too trusting and lacking experience", "人を信じすぎる・世間知らずな", "new"),
    "mansion": ("mansion", "noun", "", "standard", "a very large, grand house", "大邸宅", "new"),
    "image": ("image", "noun", "PICTURE", "standard", "a picture, or the way others see someone", "画像・（他人からの）評判", "new"),
    # correct words
    "socket": ("socket", "noun", "ELECTRICITY", "standard", "a place in a wall where you plug in electrical equipment", "電気製品のプラグを差し込む口", "new"),
    "cut costs": ("cut costs", "phrase", "", "standard", "to reduce the money spent", "経費を削減する", "new"),
    "free of charge": ("free of charge", "phrase", "", "standard", "without having to pay", "無料で", "new"),
    "custom-made": ("custom-made", "adjective", "", "standard", "made for one particular customer", "注文に合わせて作った", "new"),
    "go-ahead": ("go-ahead", "noun", "", "standard", "permission to start something", "開始の許可", "new"),
    "pay rise": ("pay rise", "noun", "", "British", "an increase in pay", "昇給・賃上げ", "new"),
    "ups and downs": ("ups and downs", "idiom", "", "standard", "a mix of good and bad times", "良い時と悪い時・浮き沈み", "new"),
    "time": ("time", "verb", "MEASURE", "standard", "to measure how long something takes", "時間を計る", "new"),
    "have": ("have", "verb", "HOLD", "standard", "to hold an event such as a meeting or rehearsal", "（会議や練習などを）行う", "new"),
    "suggest": ("suggest", "verb", "INDICATE", "standard", "to point towards a conclusion, as data does", "（データなどが）〜を示唆する", "new"),
    "with certainty": ("with certainty", "phrase", "", "standard", "in a way that is definitely true", "確実に・確信をもって", "new"),
    "certain": ("certain", "adjective", "DEFINITE", "standard", "known to be true; definite", "確かな・確実な", "new"),
    "ramp": ("ramp", "noun", "", "standard", "a built slope, for example for wheelchairs", "車いすなどのための傾斜路", "new"),
    "complain": ("complain", "verb", "", "standard", "to say you are unhappy about something", "不満や苦情を言う", "match"),
    "problem": ("problem", "noun", "", "standard", "a fault or difficulty to be dealt with", "問題・不具合", "match"),
    "take": ("take", "verb", "MEDICINE", "standard", "to swallow medicine", "（薬を）飲む・服用する", "new"),
    "X-ray": ("X-ray", "noun", "", "standard", "a picture of the inside of the body", "レントゲン写真", "match"),
    "not feeling well": ("not feeling well", "phrase", "", "standard", "slightly ill", "体調が悪い", "match"),
    "cast": ("cast", "noun", "BONE", "standard", "a hard cover that holds a broken bone", "骨折した部分を固める覆い", "new"),
    "air conditioner": ("air conditioner", "noun", "", "standard", "a machine that cools a room", "部屋を冷やす機械", "match"),
    "aircon": ("aircon", "noun", "", "Malaysian English", "", "", "same:air conditioner"),
    "renovate": ("renovate", "verb", "", "standard", "to repair and improve a building or room", "建物や部屋を改装する", "match"),
    "intercom": ("intercom", "noun", "", "standard", "a speaker system at a door or between rooms", "玄関や部屋どうしの通話装置", "match"),
    "top up": ("top up", "phrasal verb", "", "standard", "to add money to a card, phone or e-wallet", "カードや電子マネーに入金する", "new"),
    "signature": ("signature", "noun", "", "standard", "your name written in your own way", "署名", "match"),
    "buffet": ("buffet", "noun", "", "standard", "a self-service meal", "セルフサービス式の食事", "match"),
    "toll-free number": ("toll-free number", "noun", "", "standard", "a phone number that is free to call", "無料で通話できる電話番号", "new"),
    "excited": ("excited", "adjective", "", "standard", "very happy and eager", "わくわくしている", "match"),
    "at my own pace": ("at my own pace", "phrase", "", "standard", "at the speed you choose", "自分のペースで", "new"),
    "good luck": ("good luck", "expression", "", "standard", "said to wish someone success", "成功を祈る言葉", "match"),
    "sensitive": ("sensitive", "adjective", "FEELINGS", "standard", "easily hurt or upset", "傷つきやすい・繊細な", "new"),
    "condo": ("condo", "noun", "", "American", "a flat in a building with shared facilities", "共用施設のある集合住宅の一戸", "match"),
    "my feeling is": ("my feeling is", "phrase", "", "standard", "used to give an opinion gently", "私の感じでは〜", "new"),
    "laptop": ("laptop", "noun", "", "standard", "a small computer you can carry", "持ち運べる小型のコンピューター", "match"),
}
FF_EN_ACTION = {"condo": "Variety: \"condo\" is North American and everyday Malaysian English; choose the Variety"}

# Japanese rows the false friends need beyond Hanashishou's Japanese-target vocabulary (phase J1).
# form: (reading, POS, loan, sense label in FF_EN or "hs:<English word>", fit)
FF_JA = {
    "声が小さい": ("こえがちいさい", "expression", "", "hs:quiet", "narrower"),
    "コンセント": ("こんせんと", "noun", "en·wasei", "socket", "exact"),
    "コストダウン": ("こすとだうん", "noun / する verb", "en·wasei", "cut costs", "exact"),
    "サービス": ("さーびす", "noun", "en", "free of charge", "overlap"),
    "オーダーメイド": ("おーだーめいど", "noun", "en·wasei", "custom-made", "exact"),
    "ゴーサイン": ("ごーさいん", "noun", "en·wasei", "go-ahead", "exact"),
    "ベースアップ": ("べーすあっぷ", "noun", "en·wasei", "pay rise", "narrower"),
    "アップダウン": ("あっぷだうん", "noun", "en·wasei", "ups and downs", "overlap"),
    "時間を計る": ("じかんをはかる", "expression", "", "time", "exact"),
    "リハーサルをする": ("りはーさるをする", "expression", "", "have", "narrower"),
    "主張する": ("しゅちょうする", "verb", "", "insist", "overlap"),
    "確実に": ("かくじつに", "adverb", "", "with certainty", "exact"),
    "確か": ("たしか", "na-adjective", "", "certain", "broader"),
    "スロープ": ("すろーぷ", "noun", "en", "ramp", "exact"),
    "クレーム": ("くれーむ", "noun", "en", "complain", "overlap"),
    "トラブル": ("とらぶる", "noun", "en", "problem", "overlap"),
    "薬を飲む": ("くすりをのむ", "expression", "", "take", "exact"),
    "レントゲン": ("れんとげん", "noun", "de", "X-ray", "exact"),
    "ギプス": ("ぎぷす", "noun", "de", "cast", "exact"),
    "クーラー": ("くーらー", "noun", "en", "air conditioner", "exact"),
    "インターホン": ("いんたーほん", "noun", "en·wasei", "intercom", "exact"),
    "チャージ": ("ちゃーじ", "noun / する verb", "en", "top up", "overlap"),
    "サイン": ("さいん", "noun / する verb", "en", "signature", "exact"),
    "バイキング": ("ばいきんぐ", "noun", "en·wasei", "buffet", "exact"),
    "フリーダイヤル": ("ふりーだいやる", "noun", "en·wasei", "toll-free number", "exact"),
    "テンション": ("てんしょん", "noun", "en", "excited", "overlap"),
    "マイペース": ("まいぺーす", "noun / na-adjective", "en·wasei", "at my own pace", "overlap"),
    "ファイト": ("ふぁいと", "expression", "en", "good luck", "overlap"),
    "ナイーブ": ("ないーぶ", "na-adjective", "en", "sensitive", "exact"),
    "マンション": ("まんしょん", "noun", "en", "condo", "exact"),
    "イメージ": ("いめーじ", "noun / する verb", "en", "my feeling is", "overlap"),
    "ノートパソコン": ("のーとぱそこん", "noun", "en·wasei", "laptop", "exact"),
}

# The ≈ 37 Hanashishou false_friend items (design note flag 6; Sam: all of them, with subtypes).
# (subtype, from, trap form, to (English label or None), correct (English label), evidence lesson#step list)
# from/to/correct: "ja:<form>" a Japanese row, "hs:<word>" a Hanashishou English row, else an FF_EN label.
FALSE_FRIENDS = [
    ("calque", "ja:声が小さい", "small", "small", "hs:quiet", ["biz-calls#cal-l11"]),
    ("katakana", "ja:コンセント", "consent", "consent", "socket", ["biz-calls#cal-l23"]),
    ("wasei", "ja:コストダウン", "cost down", None, "cut costs", ["biz-meetings#mtg-l16"]),
    ("katakana", "ja:サービス", "service", "service", "free of charge", ["biz-negotiating#neg-l06", "biz-negotiating#neg-e4", "softening-lesson#sof-l13"]),
    ("wasei", "ja:オーダーメイド", "order-made", None, "custom-made", ["biz-negotiating#neg-l16"]),
    ("wasei", "ja:ゴーサイン", "go sign", None, "go-ahead", ["biz-negotiating#neg-l23"]),
    ("wasei", "ja:ベースアップ", "base up", None, "pay rise", ["biz-numbers#num-l16"]),
    ("wasei", "ja:アップダウン", "up-down", None, "ups and downs", ["biz-numbers#num-l18"]),
    ("calque", "ja:時間を計る", "measure", "measure", "time", ["biz-team-presentation#pres-l17"]),
    ("calque", "ja:約束", "promise", "hs:promise", "hs:appointment", ["biz-team-presentation#pres-l21"]),
    ("local", "hs:revert", "revert", "revert (GO BACK)", "hs:get back to", ["biz-team-presentation#pres-l23"]),
    ("calque", "ja:リハーサルをする", "make", "make", "have", ["biz-team-presentation#pres-e5"]),
    ("calque", "ja:主張する", "insist", "insist", "suggest", ["biz-uncertain-finding#unc-l07"]),
    ("calque", "ja:確実に", "surely", "surely", "with certainty", ["biz-uncertain-finding#unc-l13"]),
    ("calque", "ja:確か", "sure", "sure", "certain", ["biz-uncertain-finding#unc-e1"]),
    ("katakana", "ja:スロープ", "slope", "slope", "ramp", ["biz-workshop-change#wks-l02"]),
    ("katakana", "ja:クレーム", "claim", "claim", "complain", ["biz-workshop-change#wks-l21", "prepositions-lesson#pre-l18"]),
    ("katakana", "ja:トラブル", "trouble", "hs:trouble", "problem", ["biz-workshop-change#wks-e1"]),
    ("calque", "ja:薬を飲む", "drink", "drink", "take", ["daily-health#hlt-l05", "daily-health#hlt-e2"]),
    ("loan", "ja:レントゲン", "rentogen", None, "X-ray", ["daily-health#hlt-l07"]),
    ("calque", "ja:体調", "condition", "condition", "not feeling well", ["daily-health#hlt-l08"]),
    ("loan", "ja:ギプス", "gips", None, "cast", ["daily-health#hlt-l18"]),
    ("katakana", "ja:クーラー", "cooler", "cooler", "aircon", ["daily-home#hom-l01"]),
    ("katakana", "ja:リフォーム", "reform", "reform", "renovate", ["daily-home#hom-l07", "daily-home#hom-e3"]),
    ("wasei", "ja:インターホン", "interphone", None, "intercom", ["daily-home#hom-l12"]),
    ("katakana", "ja:フロント", "front", "front", "hs:guardhouse", ["daily-home#hom-l22"]),
    ("katakana", "ja:チャージ", "charge", "charge", "top up", ["daily-services#svc-l05"]),
    ("katakana", "ja:サイン", "sign", "hs:sign", "signature", ["daily-services#svc-l15"]),
    ("katakana", "ja:バイキング", "viking", "Viking", "buffet", ["daily-services#svc-l20"]),
    ("wasei", "ja:フリーダイヤル", "free dial", None, "toll-free number", ["daily-services#svc-l22"]),
    ("katakana", "ja:テンション", "tension", "tension", "excited", ["daily-social#soc-l01", "daily-social#soc-e1"]),
    ("wasei", "ja:マイペース", "my-pace", None, "at my own pace", ["daily-social#soc-l05"]),
    ("katakana", "ja:ファイト", "fight", "fight", "good luck", ["daily-social#soc-l08"]),
    ("katakana", "ja:ナイーブ", "naive", "naive", "sensitive", ["daily-social#soc-l22"]),
    ("katakana", "ja:マンション", "mansion", "mansion", "condo", ["prepositions-lesson#pre-l23"]),
    ("katakana", "ja:イメージ", "image", "image", "my feeling is", ["softening-lesson#sof-l23"]),
    ("wasei", "ja:ノートパソコン", "note PC", None, "laptop", ["tenses-lesson#ten-l13"]),
]

# Readings taken from Hanashishou's furigana that look wrong: kept as the source has them, flagged in Action (open).
READING_FLAGS = {
    "預け荷物": "Check the reading: Hanashishou's furigana gives あづ for 預 (usual: あずけにもつ)",
    "お手数をおかけする": "Check the reading: Hanashishou's furigana gives てかず for 手数 (usual in this phrase: おてすう)",
}

# Hanashishou English rows whose meaning marks a variety, and the one HS row that is two senses (design 1.0 principle 1).
HS_EN_REVERT = ("revert", "REPLY", "hs:get back to")  # Malaysian English «revert» = reply: the sense of «get back to»
ENGLISH_VARIANTS = [("air conditioner", "aircon", "regional")]  # preferred -> other, English rows

# ---------------------------------------------------------------------------------------------------------------
# Small helpers
# ---------------------------------------------------------------------------------------------------------------


def git_blob(data: bytes) -> str:
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


def git(args, cwd):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, check=True).stdout.strip()


def split_top(s, seps):
    """Split on any separator character outside brackets."""
    out, depth, cur = [], 0, ""
    for ch in s:
        if ch in "(（":
            depth += 1
        elif ch in ")）":
            depth = max(0, depth - 1)
        if depth == 0 and ch in seps:
            out.append(cur)
            cur = ""
        else:
            cur += ch
    out.append(cur)
    return [p.strip() for p in out if p.strip()]


USAGE_EN = re.compile(r"spoken|formal|written|casual|polite|standard|lit\.|informal|respectful|friendly|greeting|said |used |"
                      r"also|e\.g\.|see |same as|official|neutral|everyday|junior|children|signs|close friends|malaysia|"
                      r"english|british|american|=|«|\"|'|:|;|after an|before an|at the end|for nouns|separately|"
                      r"loan|borrowed|from |muslim|counter|penjodoh|question\)|ads", re.I)
USAGE_JA = re.compile(r"話し言葉|口語|書き言葉|丁寧|正式|くだけ|呼びかけ|挨拶|後置|略|標準|フォーマル|カジュアル|親しい|目上|子ども|"
                      r"看板|＝|「|：|英語|マレー")


def drop_brackets(s, rx):
    s = re.sub(r"\s*\(([^()]*)\)", lambda m: "" if rx.search(m.group(1)) else m.group(0), s)
    s = re.sub(r"（([^（）]*)）", lambda m: "" if rx.search(m.group(1)) else m.group(0), s)
    return re.sub(r"\s+", " ", s).strip(" .;,")


def en_parts(cell):
    return split_top(cell, ";")


def ja_parts(cell, n):
    parts = split_top(cell, "；;")
    if n > 1 and len(parts) == 1:
        dots = split_top(cell, "・")
        if len(dots) == n:
            parts = dots
    return parts


def norm_en(s):
    s = s.lower().replace("’", "'").replace("-", " ")
    s = re.sub(r"\([^)]*\)", " ", s)
    s = re.sub(r"[.!?\"“”…]", "", s).strip()
    s = re.sub(r"^(to|a|an|the) ", "", s)
    return re.sub(r"\s+", " ", s).strip()


def alts_en(gloss):
    g = re.sub(r"\([^)]*\)", " ", gloss)
    out = []
    for p in re.split(r"[,/;]| or ", g):
        n = norm_en(p)
        if n and n not in out:
            out.append(n)
    return out


def alts_ja(gloss):
    g = re.sub(r"（[^（）]*）|\([^()]*\)", "", gloss)
    out = []
    for p in re.split(r"[・、／/,，;；。]", g):
        p = p.strip().strip("〜~").strip()
        for q in (p, p[:-2] if p.endswith("する") and len(p) > 2 else ""):
            if q and q not in out:
                out.append(q)
    return out


def hira(s):
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in s)


def is_kana(c):
    return "぀" <= c <= "ヿ" or c in "ー〜"


WORD_CLASS = {"noun": "thing", "verb": "action", "phrasal verb": "action", "adj": "quality", "adjective": "quality",
              "i-adjective": "quality", "na-adjective": "quality", "adv": "manner", "adverb": "manner",
              "phrase": "phrase", "expression": "phrase", "idiom": "phrase", "chunk": "phrase"}


def word_class(pos):
    p = pos.split("/")[0].strip().lower()
    if not p:
        return ""
    return WORD_CLASS.get(p, "function")


def compatible(a, b):
    return not a or not b or a == b or "phrase" in (a, b) or {a, b} <= {"quality", "manner"} or {a, b} <= {"function", "manner"}


def write_csv(path, rows):
    buf = io.StringIO()
    csv.writer(buf, lineterminator="\r\n").writerows(rows)
    path.write_bytes(buf.getvalue().encode("utf-8"))


def read_csv(path):
    return list(csv.reader(io.StringIO(path.read_bytes().decode("utf-8"), newline="")))


def col_letter(i):
    s = ""
    i += 1
    while i:
        i, r = divmod(i - 1, 26)
        s = chr(65 + r) + s
    return s


# ---------------------------------------------------------------------------------------------------------------
# extract: Hanashishou checkout -> hanashishou-input.json
# ---------------------------------------------------------------------------------------------------------------


def reading_from(word, fur):
    if all(is_kana(c) for c in word):
        return hira(word)
    for drop in range(0, 3):
        stem, tail = (word[:-drop], word[-drop:]) if drop else (word, "")
        if drop and (not stem or not all(is_kana(c) for c in tail)):
            break
        found = set()
        for s, spans in fur.items():
            by_start = {a: (b, r) for a, b, r in spans}
            i = s.find(stem)
            while i >= 0:
                out, j, ok = [], i, True
                while j < i + len(stem):
                    if j in by_start:
                        b, r = by_start[j]
                        # one span must cover the whole run of kanji: readings joined kanji by kanji miss sound
                        # changes (一票 is いっぴょう, not いち + ひょう)
                        if b > i + len(stem) or (b < len(s) and b < i + len(stem) and not is_kana(s[b])):
                            ok = False
                            break
                        out.append(r)
                        j = b
                    elif is_kana(s[j]):
                        out.append(hira(s[j]))
                        j += 1
                    else:
                        ok = False
                        break
                if ok and (j == i or not any(a < i < b for a, b, _ in spans)):
                    found.add("".join(out) + hira(tail))
                i = s.find(stem, i + 1)
        if len(found) == 1:
            return found.pop()
        if len(found) > 1:
            return ""
    return ""


def extract(hs_dir):
    hs = Path(hs_dir).resolve()
    if git(["status", "--porcelain"], hs):
        raise SystemExit(f"{hs} has uncommitted changes: check out a clean commit")
    commit = git(["rev-parse", "HEAD"], hs)
    load = lambda p: json.loads((hs / p).read_text(encoding="utf-8"))
    fur = {}
    for p in sorted(hs.glob("content/**/furigana.json")):
        fur.update(json.loads(p.read_text(encoding="utf-8")))
    english, japanese = [], []
    for pack in HS_PACKS:
        en_lang, ja_lang = load(f"content/packs/{pack}/lang/en.json"), load(f"content/packs/{pack}/lang/ja.json")
        for w, e in load(f"content/packs/{pack}/vocab.json").items():
            english.append({"pack": pack, "word": w, "band": e["band"], "pos": e["pos"],
                            "meaning_en": en_lang.get(f"vocab.{w}.meaning", ""), "meaning_ja": ja_lang.get(f"vocab.{w}.meaning", "")})
        t_en = load(f"content/packs/{pack}/targets/ja/lang/en.json")
        for w, e in load(f"content/packs/{pack}/targets/ja/vocab.json").items():
            japanese.append({"pack": pack, "word": w, "band": e["band"], "pos": e["pos"],
                             "meaning_en": t_en.get(f"vocab.{w}.meaning", ""), "reading": reading_from(w, fur)})
    ff = []
    for p in sorted((hs / "content/focus/lessons").glob("*.json")):
        d = json.loads(p.read_text(encoding="utf-8"))
        for stage in d["stages"]:
            for step in stage.get("steps", []):
                for o in step.get("options", []):
                    if o.get("error") == "false_friend":
                        ff.append({"ref": f"{d['id']}#{step['id']}", "text": o["text"], "fix": o.get("fix") or "",
                                   "note_en": o["note"]["en"], "note_ja": o["note"]["ja"]})
    out = {"source": f"hanashishou@{commit}", "commit": commit,
           "made_by": "python3 -I tools/ledger/seed_multilingual.py extract ../hanashishou",
           "english": english, "japanese": japanese, "false_friend_options": ff}
    SEED_DIR.mkdir(parents=True, exist_ok=True)
    HS_INPUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {HS_INPUT.relative_to(ROOT)}: {len(english)} English, {len(japanese)} Japanese, {len(ff)} false-friend options, hanashishou@{commit[:7]}")


# ---------------------------------------------------------------------------------------------------------------
# build
# ---------------------------------------------------------------------------------------------------------------


# Ledger rows Sam retired after he reviewed the seed (11 Dec 2026: «set», «lupakan» and «fon» are not in everyday use). They are
# seeded as live rows, so no S-, E-, J- or R- ID moves and his verdicts still apply; then their links get Status "Retired", and
# so does a sense that only they link to (finish()). A row retired before the seed stays out of it (M8).
RETIRED_AFTER_SEED = {"L-0703", "L-1689", "L-1841"}
RETIRED_ON = "2026-12-11"


# Register pairs Sam removed from content/rules/ after the seed (11 Dec 2026: setuju / set went with L-0703). The seed keeps
# them in their old place, so their register links keep their R-IDs (and show Retired with the row) and no later R-ID moves.
RULE_PAIRS_RETIRED_AFTER_SEED = [
    ("tak tahan", {"spoken": "set", "standard": "setuju", "from_chapter": 1, "decision": "R3"}),
]


def seeded_rules(rules):
    """content/rules/ as the seed reads it: each pair removed after the seed goes back after the pair it used to follow."""
    pairs = list(rules["register_pairs"])
    for after, pair in RULE_PAIRS_RETIRED_AFTER_SEED:
        if any(p["spoken"] == pair["spoken"] and p["standard"] == pair["standard"] for p in pairs):
            continue
        i = next(i for i, p in enumerate(pairs) if p["spoken"] == after)
        pairs.insert(i + 1, pair)
    return {**rules, "register_pairs": pairs}


def retired_row(r):
    """True for a Retired ledger row that the seed leaves out (M8); not for the rows retired after the seed."""
    return r["Review status"] == "Retired" and r["ID"] not in RETIRED_AFTER_SEED


class Seed:
    def __init__(self, review=REVIEW):
        self.ledger_bytes = LEDGER.read_bytes()
        self.ledger = list(csv.DictReader(io.StringIO(self.ledger_bytes.decode("utf-8"), newline="")))
        self.by_lid = {r["ID"]: r for r in self.ledger}
        self.rules = seeded_rules(json.loads(RULES.read_text(encoding="utf-8")))
        self.concept_ids = {c["id"] for c in json.loads(CONCEPTS.read_text(encoding="utf-8"))["concepts"]}
        self.hs = json.loads(HS_INPUT.read_text(encoding="utf-8"))
        self.hs7 = self.hs["commit"][:7]
        # The ledger commit comes from the committed SOURCE.json while the snapshot is unchanged, so `build` needs no git
        # history (CI checks out with fetch-depth 1). git log is asked only when the snapshot has changed since the seed.
        self.ledger_commit = ""
        pinned = SEED_DIR / "SOURCE.json"
        if pinned.exists():
            led = json.loads(pinned.read_text(encoding="utf-8")).get("ledger", {})
            if led.get("blob") == git_blob(self.ledger_bytes):
                self.ledger_commit = led.get("commit", "")
        if not self.ledger_commit:
            try:
                self.ledger_commit = git(["log", "-1", "--format=%H", "--", str(LEDGER.relative_to(ROOT))], ROOT)
            except (subprocess.CalledProcessError, FileNotFoundError):
                self.ledger_commit = ""
        self.l7 = self.ledger_commit[:7] or git_blob(self.ledger_bytes)[:7]
        self.verdicts = {}
        review = Path(review)
        if review.exists():
            for r in csv.DictReader(io.StringIO(review.read_bytes().decode("utf-8"), newline="")):
                if r.get("Sam's verdict", "").strip() or r.get("Sam's note", "").strip():
                    self.verdicts[r["Review ID"]] = (r.get("Sam's verdict", "").strip(), r.get("Sam's note", "").strip())
        self.senses, self.english, self.japanese, self.links, self.review = [], [], [], [], []
        self._idx = {}
        self.sense_of_row = {}   # L-ID -> [S-ID] (primary first)
        self.e_by_label, self.j_by_form = {}, {}
        self.notes = []          # build notes for the report
        self.deferred = []       # senses Sam asked for («New» verdicts), created after the seeded ones
        self.ja_main = []        # (S-ID, Japanese gloss, review ID): Sam's «JA main: …» notes on M6 rows

    # -- senses -------------------------------------------------------------------------------------------------
    def new_sense(self, en, ja, wclass, origin, concepts=(), distinction=""):
        self._idx = {}  # gloss indexes are rebuilt after a new sense
        sid = f"S-{len(self.senses) + 1:04d}"
        self.senses.append({"ID": sid, "Gloss (EN)": en, "Gloss (JA)": ja, "Word class": wclass, "Concepts": list(concepts),
                            "Domain": "", "Distinction": distinction, "JA review": "pending", "Status": "Draft",
                            "Merged into": "", "Origin": origin, "Sam's notes": "", "Last changed": SEED_DATE, "Changed by": BY})
        return sid

    def sense(self, sid):
        return self.senses[int(sid[2:]) - 1]

    def link(self, frm, typ, fit, to, from_form="", to_form="", evidence="", trap="", correct="", note_en="", note_ja="", ja_review=""):
        assert fit in LINK_TYPES[typ], (typ, fit)
        self.links.append({"From ID": frm, "From form": from_form, "Type": typ, "Fit / subtype": fit, "To ID": to or "",
                           "To form": to_form, "Trap form": trap, "Correct ID": correct, "Note (EN)": note_en, "Note (JA)": note_ja,
                           "Evidence": evidence, "Status": "Draft", "JA review": ja_review, "Last changed": SEED_DATE, "Changed by": BY})

    def directives(self, rid):
        """Sam's note on a review row as «EN: …», «JA: …» / «JA new: …» and «JA main: …», separated by « | »."""
        out = {}
        for part in self.verdicts.get(rid, ("", ""))[1].split(" | "):
            m = re.match(r"^\s*(EN|JA new|JA main|JA)\s*:\s*(.+?)\s*$", part)
            if m:
                out["JA new" if m.group(1) == "JA" else m.group(1)] = m.group(2)
        return out

    def add_review(self, rid, category, items, forms, evidence, proposed, applied, options):
        v, note = self.verdicts.get(rid, ("", ""))
        self.review.append([rid, "", category, items, forms, evidence, proposed, applied, options, v, note])
        return v.lower()

    @staticmethod
    def forms(malay):
        parts = [p.strip() for p in malay.split(" / ")] if " / " in malay else [malay.strip()]
        return [re.sub(r"\s*\([^)]*\)", "", p).strip() for p in parts]

    def ledger_senses(self):
        concept_by_id = defaultdict(list)
        for cid, ids in CONCEPT_BY_ID.items():
            for lid in ids.split():
                concept_by_id[lid].append(cid)
        for lid in concept_by_id:
            r = self.by_lid[lid]
            assert not retired_row(r), lid
        for r in self.ledger:
            lid = r["ID"]
            if retired_row(r):  # M8
                continue
            forms = self.forms(r["Malay"])
            en_all, ja_all = en_parts(r["Meaning (EN)"]), None
            origin = f"Seed from {lid} @{self.l7}"
            concepts = []
            for c in CONCEPT_BY_POS.get(r["POS"], []) + concept_by_id.get(lid, []):
                if c not in concepts:
                    concepts.append(c)
            wc = word_class(r["POS"])
            if lid in M2:
                if lid == "L-0195":
                    ens, jas = en_all, split_top(r["Meaning (JA)"], "；;")
                else:
                    ens = [p.strip() for p in drop_brackets(r["Meaning (EN)"], re.compile(".")).split(" / ")]
                    jas = [p.strip() for p in drop_brackets(r["Meaning (JA)"], re.compile(".")).split("／")]
                assert len(ens) == len(jas) == 2 and len(forms) == 2, (lid, ens, jas, forms)
                sids = [self.new_sense(drop_brackets(e, USAGE_EN), drop_brackets(j, USAGE_JA), wc, origin + f" (meaning {i + 1} of 2, M2)",
                                       concepts if i == 0 else ())
                        for i, (e, j) in enumerate(zip(ens, jas))]
                self.sense_of_row[lid] = sids
                assert set(M2[lid]) == set(forms), (lid, forms)
                for f in forms:
                    for i in M2[lid][f]:
                        self.link(lid, "sense", "exact", sids[i], from_form=f, evidence=f"ledger {lid} Meaning (EN/JA)")
                continue
            ja_all = ja_parts(r["Meaning (JA)"], len(en_all))
            en = drop_brackets(en_all[0], USAGE_EN) or en_all[0]
            ja = drop_brackets(ja_all[0], USAGE_JA) or ja_all[0] if ja_all else ""
            if lid == "L-0623":  # the one row where Hanashishou's meaning differs (design note flag 11)
                en = drop_brackets(r["Meaning (EN)"], USAGE_EN)
            sid = self.new_sense(en, ja, wc, origin, concepts)
            self.sense_of_row[lid] = [sid]
            if len(forms) == 1:
                self.link(lid, "sense", "exact", sid, evidence=f"ledger {lid} Meaning (EN/JA)")
            else:
                for f in forms:
                    self.link(lid, "sense", "exact", sid, from_form=f, evidence=f"ledger {lid} Meaning (EN/JA)")
        for lid, forms in M2.items():
            assert lid in self.sense_of_row, lid
        two = [r["ID"] for r in self.ledger if " / " in r["Malay"] and not retired_row(r)]
        self.two_form = two

    # -- register and variant links (Malay) ----------------------------------------------------------------------
    def find_form(self, form):
        hits = []
        for r in self.ledger:
            if retired_row(r):
                continue
            fs = self.forms(r["Malay"])
            for f in fs:
                if f.lower() == form.lower():
                    hits.append((r["ID"], f if len(fs) > 1 else ""))
        return hits

    def register_links(self):
        self.rule_pairs, self.m7 = [], []
        rows_in_pairs = set()
        for p in self.rules["register_pairs"]:
            std, sp = self.find_form(p["standard"]), self.find_form(p["spoken"])
            self.rule_pairs.append((p, std, sp))
            if not std or not sp:
                continue
            s_lid, s_form = std[0]
            for k_lid, k_form in sp:
                self.link(s_lid, "register", "spoken", k_lid, from_form=s_form, to_form=k_form,
                          evidence=f"rules register_pairs {p['spoken']} / {p['standard']} (from chapter {p['from_chapter']})")
                rows_in_pairs.update([s_lid, k_lid])
                if k_lid != s_lid:
                    self.m7.append((s_lid, k_lid, p))
        self.rows_in_pairs = rows_in_pairs

    def m1_m2_review(self):
        rule_rows = {lid for (lid, k, _) in self.m7} | {k for (_, k, _) in self.m7}
        same_row_rule = {l["From ID"] for l in self.links if l["Type"] == "register" and l["From ID"] == l["To ID"]}
        for lid in self.two_form:
            r = self.by_lid[lid]
            forms = self.forms(r["Malay"])
            if lid in M2:
                sids = self.sense_of_row[lid]
                rid = f"M2:{lid}"
                v = self.add_review(rid, "M2 split", f"{lid} -> {', '.join(sids)}", r["Malay"],
                                    f"EN «{r['Meaning (EN)']}» · JA «{r['Meaning (JA)']}»",
                                    "Two senses: " + "; ".join(f"{f} -> " + ", ".join(sids[i] for i in M2[lid][f]) for f in forms),
                                    "Yes", "Accept | Keep one sense")
                if v.startswith("keep"):
                    self.merge(sids[1], sids[0], f"Sam's verdict on {rid}")
                continue
            if lid in same_row_rule:
                continue  # a register pair in content/rules/: no decision needed
            kind = M1.get(lid)
            if kind is None:
                raise SystemExit(f"two-form row {lid} «{r['Malay']}» is in neither M1, M2 nor the rule pairs: add it to a table")
            rid = f"M1:{lid}"
            if kind[0] == "variant":
                pref = kind[2]
                other = [f for f in forms if f != pref]
                assert pref in forms and len(other) == 1, (lid, forms)
                v = self.add_review(rid, "M1 two forms", lid, r["Malay"], f"EN «{r['Meaning (EN)']}»",
                                    f"One sense; variant link ({kind[1]}) {pref} -> {other[0]}", "Yes",
                                    "Accept | Reject (no variant link) | Swap (the other form is preferred)")
                if v.startswith("reject"):
                    continue
                if v.startswith("swap"):
                    pref, other = other[0], [pref]
                self.link(lid, "variant", kind[1], lid, from_form=pref, to_form=other[0], evidence=f"ledger {lid} two-form row")
            elif kind[0] == "synonym":
                self.add_review(rid, "M1 two forms", lid, r["Malay"], f"EN «{r['Meaning (EN)']}»",
                                "One sense; both forms link to it (synonyms: no register or variant link)", "Yes", "Accept | other (say)")
            else:
                self.add_review(rid, "M1 two forms", lid, r["Malay"], f"EN «{r['Meaning (EN)']}»",
                                f"One sense; register link withheld: {kind[1]}. A register link needs a pair in content/rules/ "
                                f"(Sam's approval, a fixture, AGENTS.md rule 5); the next build adds it from the rules", "No",
                                "Add a rules pair (then rebuild) | Keep without link")

    # -- merges ----------------------------------------------------------------------------------------------------
    def merge(self, sid, into, why):
        s = self.sense(sid)
        s["Status"], s["Merged into"] = "Merged", into
        s["Sam's notes"] = why
        t = self.sense(into)
        for c in s["Concepts"]:
            if c not in t["Concepts"]:
                t["Concepts"].append(c)

    def resolve(self, sid):
        seen = set()
        while sid and self.sense(sid)["Status"] == "Merged" and sid not in seen:
            seen.add(sid)
            sid = self.sense(sid)["Merged into"]
        return sid

    def gloss_groups(self):
        def nen(r):
            s = r["Meaning (EN)"].lower()
            s = re.sub(r"\([^)]*\)", "", s)
            s = re.sub(r"[^\w\s;,'/-]", "", s).strip()
            s = re.sub(r"^to ", "", s)
            return re.sub(r"\s+", " ", s).strip()

        def nja(r):
            return re.sub(r"\s+", "", re.sub(r"（[^）]*）|\([^)]*\)", "", r["Meaning (JA)"]))

        live = [r for r in self.ledger if not retired_row(r) and r["ID"] not in M2]
        by_en, by_both = defaultdict(list), defaultdict(list)
        for r in live:
            by_en[nen(r)].append(r)
            by_both[(nen(r), nja(r))].append(r)
        m7_pairs = {frozenset([a, b]) for a, b, _ in self.m7}
        self.m3 = [g for g in by_both.values() if len(g) > 1 and frozenset(r["ID"] for r in g) not in m7_pairs]
        m3_sets = [frozenset(r["ID"] for r in g) for g in by_both.values() if len(g) > 1]
        self.m5 = [g for g in by_en.values() if len(g) > 1 and frozenset(r["ID"] for r in g) not in m3_sets]
        self.counts_groups = {"M3 groups": len(self.m3), "M3 rows": sum(map(len, self.m3)),
                              "same-EN groups": sum(1 for g in by_en.values() if len(g) > 1),
                              "same-EN rows": sum(len(g) for g in by_en.values() if len(g) > 1)}

    def describe(self, g):
        ids = " + ".join(r["ID"] for r in g)
        forms = " · ".join(f"{r['Malay']} ({r['Affix tag'] or 'no tag'})" for r in g)
        gl = " · ".join(f"{r['ID']}: {r['Meaning (EN)']} / {r['Meaning (JA)']}" for r in g)
        return ids, forms, gl

    def m3_m5_m7_review(self):
        for g in self.m3:
            ids, forms, gl = self.describe(g)
            target = self.sense_of_row[g[0]["ID"]][0]
            others = [self.sense_of_row[r["ID"]][0] for r in g[1:]]
            key = frozenset(r["ID"] for r in g)
            rid = "M3:" + "+".join(r["ID"] for r in g)
            roots = {r["Root (KD4)"] or r["Malay"] for r in g}
            affix = [r["Affix tag"] for r in g if r["Affix tag"] not in ("", "root", "lex", "chunk")]
            if key in REFUSE:
                dist = REFUSE[key]
                for r in g:
                    self.sense(self.sense_of_row[r["ID"]][0])["Distinction"] = dist
                self.add_review(rid, "M3 same EN and JA gloss", ids, forms, gl,
                                f"Keep apart: {dist} (Distinction filled on {', '.join([target] + others)})", "Yes",
                                "Accept | Merge into " + target)
                continue
            why = "M4: root and affixed form, voice and affix are grammar" if affix and len(roots) == 1 else "same meaning"
            spoken = [r["ID"] for r in g if re.search(r"spoken|loan|borrowed|everyday", r["Meaning (EN)"] + r["Sam's notes"], re.I)]
            extra = f"; {', '.join(spoken)} marked spoken or loan in the ledger: a register link needs a rules pair" if spoken else ""
            mee = ""
            if {r["Malay"] for r in g} == {"mi", "mee"}:
                mee = "; plus a variant link (spelling) mi -> mee"
            v = self.add_review(rid, "M3 same EN and JA gloss", ids, forms, gl,
                                f"Merge {', '.join(others)} into {target} ({why}){extra}{mee}", "No", "Accept (merge) | Keep apart (say the Distinction)")
            if v.startswith("accept") or v.startswith("merge"):
                for o in others:
                    self.merge(o, target, f"Sam's verdict on {rid}")
                if mee:
                    a = next(r["ID"] for r in g if r["Malay"] == "mi")
                    b = next(r["ID"] for r in g if r["Malay"] == "mee")
                    self.link(a, "variant", "spelling", b, evidence=f"Sam's verdict on {rid}")
            elif v.startswith("keep"):
                note = self.verdicts.get(rid, ("", ""))[1]
                for r in g:
                    if note:
                        self.sense(self.sense_of_row[r["ID"]][0])["Distinction"] = note
        for g in self.m5:
            ids, forms, gl = self.describe(g)
            rid = "M5:" + "+".join(r["ID"] for r in g)
            roots = defaultdict(list)
            for r in g:
                roots[(r["Root (KD4)"] or r["Malay"]).lower()].append(r)
            m4 = [rs for rs in roots.values() if len(rs) > 1 and any(r["Affix tag"] in ("meN-", "di-", "ber-") for r in rs)]
            if m4:
                prop = "; ".join(f"merge {', '.join(self.sense_of_row[r['ID']][0] for r in rs[1:])} into {self.sense_of_row[rs[0]['ID']][0]} (M4)"
                                 for rs in m4) + "; keep the rest apart"
            else:
                prop = "Keep apart (different Japanese: likely different senses)"
            v = self.add_review(rid, "M5 same EN gloss, different JA", ids, forms, gl, prop, "No",
                                "Accept | Merge all into the first | Merge S-…, S-… into S-… | Keep all apart")
            part = re.match(r"^merge (s-\d{4}(?:\s*,\s*s-\d{4})*) into (s-\d{4})\s*$", v)
            if part:
                mine = {self.sense_of_row[r["ID"]][0] for r in g}
                into = part.group(2).upper()
                for o in re.findall(r"s-\d{4}", part.group(1)):
                    assert o.upper() in mine and into in mine, (rid, v)
                    self.merge(o.upper(), into, f"Sam's verdict on {rid}")
            elif v.startswith("accept"):
                for rs in m4:
                    for r in rs[1:]:
                        self.merge(self.sense_of_row[r["ID"]][0], self.sense_of_row[rs[0]["ID"]][0], f"Sam's verdict on {rid}")
            elif v.startswith("merge"):
                for r in g[1:]:
                    self.merge(self.sense_of_row[r["ID"]][0], self.sense_of_row[g[0]["ID"]][0], f"Sam's verdict on {rid}")
        for s_lid, k_lid, p in self.m7:
            s, k = self.by_lid[s_lid], self.by_lid[k_lid]
            rid = f"M7:{s_lid}+{k_lid}"
            a, b = self.sense_of_row[s_lid][0], self.sense_of_row[k_lid][0]
            v = self.add_review(rid, "M7 standard and spoken rows", f"{s_lid} + {k_lid}", f"{s['Malay']} / {k['Malay']}",
                                f"rules pair {p['standard']} / {p['spoken']} · {s_lid}: {s['Meaning (EN)']} / {s['Meaning (JA)']} · "
                                f"{k_lid}: {k['Meaning (EN)']} / {k['Meaning (JA)']}",
                                f"Merge {b} into {a}; the register link {s_lid} -> {k_lid} is in the seed (the rules pair)", "No",
                                "Accept (merge) | Keep apart (say why)")
            if v.startswith("accept") or v.startswith("merge"):
                self.merge(b, a, f"Sam's verdict on {rid}")
            elif v.startswith("keep"):
                note = self.verdicts.get(rid, ("", ""))[1]
                if note:
                    self.sense(a)["Distinction"] = self.sense(b)["Distinction"] = note

    def m6_review(self):
        base_index = self.index_en(include_new=False)
        self.m6_new = []
        for r in self.ledger:
            lid = r["ID"]
            if retired_row(r) or lid in M2:
                continue
            extra = []
            ens = en_parts(r["Meaning (EN)"])
            jas = ja_parts(r["Meaning (JA)"], len(ens))
            if len(ens) > 1:
                for i, e in enumerate(ens[1:], 1):
                    # a Japanese cell with fewer parts covers every meaning with one word (bulan: month; moon -> 月)
                    j = jas[i] if i < len(jas) else r["Meaning (JA)"]
                    extra.append((drop_brackets(e, USAGE_EN) or e, drop_brackets(j, USAGE_JA) or j))
                cat = "M6 extra gloss"
            elif lid == "L-0623":
                extra.append((drop_brackets(r["Hanashishou meaning (if different)"], USAGE_EN), ""))
                cat = "Hanashishou meaning differs"
            else:
                continue
            for i, (e, j) in enumerate(extra, 1):
                rid = f"M6:{lid}:{i}" if cat.startswith("M6") else f"HS:{lid}"
                hits = sorted({sid for a in alts_en(e) for sid in base_index.get(a, []) if sid not in self.sense_of_row[lid]})
                hits = [h for h in hits if compatible(self.sense(h)["Word class"], word_class(r["POS"])) or True][:3]
                prop = (f"Link {lid} to existing {hits[0]} («{self.sense(hits[0])['Gloss (EN)']}»)" if len(hits) == 1
                        else f"New sense «{e}»" + (f" / «{j}»" if j else " (Japanese gloss to write)") +
                        (f"; or one of {', '.join(hits)}" if hits else ""))
                v = self.add_review(rid, cat, lid, r["Malay"], f"EN «{r['Meaning (EN)']}» · JA «{r['Meaning (JA)']}»"
                                    + (f" · Hanashishou «{r['Hanashishou meaning (if different)']}»" if cat.startswith("Hanashishou") else ""),
                                    prop, "No", "Accept | New (a new sense even when one sense matches) | an S-ID to link instead | "
                                    "M6:L-…:n (the sense another row's verdict makes) | Reject (gloss stays on the row only); note: "
                                    "«EN: …», «JA new: …», «JA main: …» (the row's own sense), separated by « | »")
                d = self.directives(rid)
                e, j = d.get("EN", e), d.get("JA new", j)
                if "JA main" in d:
                    self.ja_main.append((self.sense_of_row[lid][0], d["JA main"], rid))
                if v.startswith("accept") or v.startswith("new") or re.match(r"^s-\d{4}$", v) or re.match(r"^(m6|hs):l-\d{4}(:\d+)?$", v):
                    if v.startswith("accept") and len(hits) == 1:
                        to = hits[0]
                    elif v.startswith("s-"):
                        to = v.upper()
                    elif v.startswith(("m6:", "hs:")):
                        to = "REF:" + v.upper()
                    else:
                        to = ""
                    self.m6_new.append((lid, e, j, to, rid))

    def apply_deferred(self):
        made = {}
        for rid, en, ja, wc, origin in self.deferred:
            made[f"NEW:{rid}"] = self.new_sense(en, ja, wc, f"{origin} (Sam's verdict on {rid})")
        for l in self.links:
            if l["To ID"] in made:
                l["To ID"] = made[l["To ID"]]

    def apply_m6(self):
        made = {}
        for lid, e, j, existing, rid in self.m6_new:
            if existing.startswith("REF:"):
                continue
            r = self.by_lid[lid]
            sid = existing or self.new_sense(e, j, word_class(r["POS"]), f"Seed from {lid} @{self.l7} (extra gloss, {rid})")
            made[rid.upper()] = sid
            if not j and not existing:
                self.sense(sid)["Sam's notes"] = "Gloss (JA) to write"
            self.link(lid, "sense", "exact", sid, evidence=f"ledger {lid} Meaning (EN/JA); Sam's verdict on {rid}")
        for lid, e, j, existing, rid in self.m6_new:
            if existing.startswith("REF:"):
                ref = existing[4:]
                if ref not in made:
                    raise SystemExit(f"{rid}: verdict names {ref}, which makes no sense (accept or New it first)")
                self.link(lid, "sense", "exact", made[ref], evidence=f"ledger {lid} Meaning (EN/JA); Sam's verdict on {rid} (sense of {ref})")
        # Japanese glosses Sam corrected on a row's own sense, applied after the English and Japanese words were matched
        for sid, ja, rid in self.ja_main:
            self.sense(sid)["Gloss (JA)"] = ja
            self.sense(sid)["Sam's notes"] = f"Gloss (JA) from Sam's note on {rid}"

    # -- English and Japanese rows ---------------------------------------------------------------------------------
    def index_en(self, include_new=True):
        key = ("en", include_new)
        if key in self._idx:
            return self._idx[key]
        idx = self._idx[key] = defaultdict(list)
        for s in self.senses:
            if not include_new and not s["Origin"].startswith("Seed from L-"):
                continue
            for a in alts_en(s["Gloss (EN)"]):
                if s["ID"] not in idx[a]:
                    idx[a].append(s["ID"])
        return idx

    def index_ja(self):
        if "ja" in self._idx:
            return self._idx["ja"]
        idx = self._idx["ja"] = defaultdict(list)
        for s in self.senses:
            for a in alts_ja(s["Gloss (JA)"]):
                if s["ID"] not in idx[a]:
                    idx[a].append(s["ID"])
        return idx

    def candidates_en(self, word, pos, meaning_en="", use_class=True):
        idx = self.index_en()
        wc = word_class(pos)
        out = []
        for sid in idx.get(norm_en(word), []):
            if use_class and not compatible(self.sense(sid)["Word class"], wc):
                continue
            if meaning_en and not self.qualifier_fits(self.sense(sid)["Gloss (EN)"], meaning_en):
                continue
            out.append(sid)
        return out

    QUAL_STOP = {"something", "someone", "through", "with", "from", "that", "this", "your", "their", "into", "about"}

    def qualifier_fits(self, gloss, meaning):
        """A sense gloss with a bracketed qualifier, «To cover (costs)», fits a meaning only if the meaning names it."""
        words = [w for q in re.findall(r"\(([^)]*)\)", gloss) for w in re.findall(r"[a-z]{4,}", q.lower()) if w not in self.QUAL_STOP]
        return not words or any(w in meaning.lower() for w in words)

    def ja_word_fits(self, sid, word):
        alts = alts_ja(self.sense(sid)["Gloss (JA)"])
        return any(a and (a in word or word in a) for a in alts) or self.ja_confirms(sid, word)

    def ja_confirms(self, sid, meaning_ja):
        """The sense's Japanese gloss, or a two-character run of it holding a kanji or katakana, is in the meaning."""
        alts = alts_ja(self.sense(sid)["Gloss (JA)"])
        if any(a and a in meaning_ja for a in alts):
            return True
        strong = lambda c: "\u4e00" <= c <= "\u9fff" or "\u30a1" <= c <= "\u30fa"
        return any(a[i:i + 2] in meaning_ja for a in alts for i in range(len(a) - 1) if strong(a[i]) or strong(a[i + 1]))

    def pick(self, cands, hint_ja, pos=""):
        """One sense from several: the one whose Japanese gloss appears in the Hanashishou Japanese meaning, then
        the one of the same word class."""
        if len(cands) <= 1:
            return cands
        hit = [c for c in cands if any(a and a in hint_ja for a in alts_ja(self.sense(c)["Gloss (JA)"]))]
        if len(hit) == 1:
            return hit
        cands = hit or cands
        wcs = {word_class(p) for p in pos.split("/") if p.strip()}
        same = [c for c in cands if self.sense(c)["Word class"] in wcs]
        if len(same) == 1:
            return same
        resolved = {self.resolve(c) for c in cands}
        groups = {frozenset(self.sense_of_row[r["ID"]][0] for r in g) for g in self.m3}
        for g in groups:
            if set(cands) <= g:
                return [min(g)]
        return cands if len(resolved) > 1 else [min(cands)]

    def new_e(self, headword, pos, guideword, variety, m_en, m_ja, hs_pack_band, origin, action=""):
        eid = f"E-{len(self.english) + 1:04d}"
        self.english.append({"ID": eid, "English": headword, "POS": pos, "Guideword": guideword, "Meaning (EN)": m_en,
                             "Meaning (JA)": m_ja, "Variety": variety, "EVP level": "", "TSL": "", "TOEIC topic": "",
                             "EVP checked": "", "Hanashishou (pack · band)": hs_pack_band, "Kata-Kata (card IDs)": "",
                             "Kata-Kata place": "", "Origin": origin, "Review status": "Draft", "Action (open)": action,
                             "Sam's notes": "", "Last changed": SEED_DATE, "Changed by": BY})
        return eid

    def new_j(self, form, reading, pos, loan, level, level_src, hs_pack_band, origin, action=""):
        jid = f"J-{len(self.japanese) + 1:04d}"
        self.japanese.append({"ID": jid, "Japanese": form, "Reading": reading, "POS": pos, "Register": "", "Loan": loan,
                              "Level (approx)": level, "Level source": level_src, "Hanashishou (pack · band)": hs_pack_band,
                              "Origin": origin, "ja_review": "pending", "Status": "Draft", "Action (open)": action,
                              "Sam's notes": "", "Last changed": SEED_DATE, "Changed by": BY})
        return jid

    def word_review(self, rid, cat, wid, word, evidence, cands, new_sid, fallback_link, new_gloss=None, only=""):
        """Every E/J row with no or several sense matches: proposed link applied, Sam may give another S-ID."""
        if new_sid:
            prop = f"New sense {new_sid} «{self.sense(new_sid)['Gloss (EN)']}»"
            near = cands[:3]
            if near:
                prop += f"; near: {', '.join(near)}"
            opts = "Accept | an S-ID to link instead (the new sense is then Merged into it)"
        else:
            prop = f"Link to {cands[0]} «{self.sense(cands[0])['Gloss (EN)']} / {self.sense(cands[0])['Gloss (JA)']}»"
            if len(cands) > 1:
                prop += "; other matches: " + ", ".join(f"{c} «{self.sense(c)['Gloss (EN)']}»" for c in cands[1:])
            else:
                prop += f" (only the {only or 'English'} gloss matches: check it is the same sense)"
            opts = "Accept | an S-ID to link instead" + (" | New (a new sense, added after the seeded ones)" if new_gloss else "")
        v = self.add_review(rid, cat, wid, word, evidence, prop, "Yes", opts)
        if v.startswith("new") and new_gloss and not new_sid:
            self.deferred.append((rid, *new_gloss))
            return f"NEW:{rid}"
        m = re.match(r"^s-(\d{4})$", v)
        if m:
            target = "S-" + m.group(1)
            if new_sid:
                self.merge(new_sid, target, f"Sam's verdict on {rid}")
            return target
        return fallback_link

    def english_rows(self):
        hs_by_word = {}
        for w in self.hs["english"]:
            hs_by_word[w["word"]] = w
        # 1. Hanashishou's English words, pack by pack in file order
        pending = []
        for w in self.hs["english"]:
            variety = "standard"
            if re.search(r"Malaysian English|in Malaysia", w["meaning_en"]):
                variety = "Malaysian English" if w["word"] in ("revert", "outstation") else "standard"
            if re.search(r"British", w["meaning_en"]):
                variety = "British"
            guide = HS_EN_REVERT[1] if w["word"] == HS_EN_REVERT[0] else ""
            eid = self.new_e(w["word"], w["pos"], guide, variety, w["meaning_en"], w["meaning_ja"],
                             f"{w['pack']} · band {w['band']}", f"HS en vocab {w['pack']} · {w['word']} @{self.hs7}")
            self.e_by_label["hs:" + w["word"]] = eid
            pending.append((eid, w))
        for eid, w in pending:
            if w["word"] == HS_EN_REVERT[0]:
                continue  # linked after «get back to» below
            # word classes differ across languages (a Malay verb for an English adjective), so a Hanashishou word
            # matches on the gloss alone; the Japanese meaning confirms it, or Sam checks it
            cands = self.candidates_en(w["word"], w["pos"], w["meaning_en"], use_class=False)
            conf = [c for c in cands if self.ja_confirms(c, w["meaning_ja"])]
            if len(cands) > 1 and len(conf) == 1:
                cands = conf
            cands = self.pick(cands, w["meaning_ja"], w["pos"])
            ev = f"HS en vocab {w['pack']} · {w['word']}"
            if len(cands) == 1 and self.ja_confirms(cands[0], w["meaning_ja"]):
                self.link(eid, "sense", "exact", cands[0], evidence=f"{ev}; EN and JA gloss match")
                continue
            if len(cands) == 1:
                to = self.word_review(f"EN:{w['word']}", "English word, sense match to check", eid, w["word"],
                                      f"{ev}: «{w['meaning_en']}» / «{w['meaning_ja']}»", cands, None, cands[0], self.hs_en_gloss(w))
                self.link(eid, "sense", "exact", to, evidence=f"{ev}; EN gloss match (Japanese differs)")
                continue
            if not cands:
                sid = self.new_sense(*self.hs_en_gloss(w))
                near = self.near_en(w["word"], sid)
                to = self.word_review(f"EN:{w['word']}", "English word, no sense match", eid, w["word"],
                                      f"{ev}: «{w['meaning_en']}»", near, sid, sid)
                self.link(eid, "sense", "exact", to, evidence=ev + ("; new sense" if to == sid else "; Sam's verdict"))
            else:
                to = self.word_review(f"EN:{w['word']}", "English word, several sense matches", eid, w["word"],
                                      f"{ev}: «{w['meaning_en']}» / «{w['meaning_ja']}»", cands, None, cands[0], self.hs_en_gloss(w))
                self.link(eid, "sense", "exact", to, evidence=f"{ev}; gloss match (first of {len(cands)})")
        # 2. the false-friend words
        for label, (head, pos, guide, variety, gen, gja, how) in FF_EN.items():
            if "hs:" + label in self.e_by_label:
                raise SystemExit(f"FF_EN {label} is already a Hanashishou English word: use hs:{label}")
            eid = self.new_e(head, pos, guide, variety, "", "", "", "False friend (Hanashishou lessons) @" + self.hs7,
                             FF_EN_ACTION.get(label, ""))
            self.e_by_label[label] = eid
        for label, (head, pos, guide, variety, gen, gja, how) in FF_EN.items():
            eid = self.e_by_label[label]
            if how.startswith("same:"):
                continue
            cands = self.pick(self.candidates_en(head, pos), gja) if how == "match" else []
            if len(cands) == 1:
                self.link(eid, "sense", "exact", cands[0], evidence="false-friend word; gloss match")
            elif len(cands) > 1:
                to = self.word_review(f"EN:{label}", "English word, several sense matches", eid, head, "false-friend word", cands, None, cands[0])
                self.link(eid, "sense", "exact", to, evidence="false-friend word; gloss match")
            else:
                sid = self.new_sense(gen, gja, word_class(pos), f"False friend {label} @{self.hs7}")
                self.link(eid, "sense", "exact", sid, evidence="false-friend word; new sense")
        for label, (head, pos, guide, variety, gen, gja, how) in FF_EN.items():
            if how.startswith("same:"):
                self.link(self.e_by_label[label], "sense", "exact", self.e_sense(how[5:]), evidence=f"false-friend word; same sense as «{how[5:]}»")
        # 3. Malaysian English «revert» (reply) shares the sense of «get back to»
        self.link(self.e_by_label["hs:revert"], "sense", "exact", self.e_sense(HS_EN_REVERT[2]),
                  evidence="HS en vocab office · revert: «In Malaysian English: to reply»; same sense as «get back to»")
        for pref, other, sub in ENGLISH_VARIANTS:
            self.link(self.e_by_label[pref], "variant", sub, self.e_by_label[other], evidence="Hanashishou lesson daily-home#hom-l01 (aircon)")

    def hs_en_gloss(self, w):
        en = re.split(r"(?<=\.)\s", w["meaning_en"])[0].rstrip(".")
        return (en, w["meaning_ja"], word_class(w["pos"]), f"HS en vocab {w['pack']} · {w['word']} @{self.hs7}")

    def e_sense(self, label):
        eid = self.e_by_label[label if label in self.e_by_label else label]
        for l in self.links:
            if l["From ID"] == eid and l["Type"] == "sense":
                return l["To ID"]
        raise SystemExit(f"no sense yet for English {label}")

    NEAR_STOP = {"a", "an", "the", "to", "of", "in", "on", "at", "for", "with", "up", "out", "off", "down", "over", "by",
                 "and", "or", "my", "your", "me", "you", "i", "it", "be", "is", "get", "take", "make", "go", "come", "have",
                 "do", "set", "put", "keep", "one", "that", "this", "all", "away", "back", "about", "into", "so", "not"}

    def near_en(self, word, exclude):
        """Up to three ledger senses for Sam to consider: same gloss first, then most shared content words."""
        idx = self.index_en()
        w = norm_en(word)
        toks = set(w.split()) - self.NEAR_STOP
        scored = {}
        for a, sids in idx.items():
            shared = len(toks & (set(a.split()) - self.NEAR_STOP))
            score = 10 if a == w else shared
            if not score or len(a.split()) > 5:
                continue
            for s in sids:
                if s != exclude and self.sense(s)["Origin"].startswith("Seed from L-"):
                    scored[s] = max(scored.get(s, 0), score)
        return [s for s, _ in sorted(scored.items(), key=lambda kv: (-kv[1], kv[0]))][:3]

    def japanese_rows(self):
        hs_forms = {w["word"] for w in self.hs["japanese"]}
        pending = []
        for w in self.hs["japanese"]:
            jid = self.new_j(w["word"], w["reading"], w["pos"], "", f"band {w['band']}", "HS band",
                             f"{w['pack']} · band {w['band']}", f"HS ja vocab {w['pack']} · {w['word']} @{self.hs7}",
                             READING_FLAGS.get(w["word"], "" if w["reading"] else "Reading to add"))
            self.j_by_form[w["word"]] = jid
            pending.append((jid, w))
        for form, (reading, pos, loan, label, fit) in FF_JA.items():
            if form in hs_forms:
                raise SystemExit(f"FF_JA {form} is already a Hanashishou Japanese word")
            self.j_by_form[form] = self.new_j(form, reading, pos, loan, "", "", "", "False friend (Hanashishou lessons) @" + self.hs7)
        idx_ja = self.index_ja()
        idx_en = self.index_en()
        for jid, w in pending:
            ev = f"HS ja vocab {w['pack']} · {w['word']}"
            wc = word_class(w["pos"])
            word = w["word"]
            by_ja = list(dict.fromkeys(idx_ja.get(word, []) + (idx_ja.get(word[:-2], []) if word.endswith("する") else [])))
            en_first = re.split(r"[;.]", w["meaning_en"])[0]
            by_en = []
            for q in [norm_en(x) for x in re.split(r"[,;]", re.sub(r"\([^)]*\)", "", en_first))]:
                for s in idx_en.get(q, []):
                    if s not in by_en:
                        by_en.append(s)
            both = [s for s in by_ja if s in by_en]
            # a match on one language only is trusted when it is a Japanese match on a ledger gloss (short word glosses),
            # or an English match whose Japanese gloss shares the word; anything else goes to Sam as «match to check»
            ja_ledger = [s for s in by_ja if self.sense(s)["Origin"].startswith("Seed from L-")]
            en_conf = [s for s in by_en if self.ja_word_fits(s, word)]
            cands = list(dict.fromkeys(both or ja_ledger or en_conf))
            weak = [] if cands else list(dict.fromkeys(by_ja + by_en))
            if len(cands) > 1:
                cands = self.pick(cands, word, w["pos"])
            gloss = (en_first.strip(), word, wc, f"HS ja vocab {w['pack']} · {word} @{self.hs7}")
            if len(cands) == 1:
                how = "JA and EN" if both else "JA" if ja_ledger else "EN (the Japanese gloss shares the word)"
                self.link(jid, "sense", "exact", cands[0], evidence=f"{ev}; {how} gloss match", ja_review="pending")
            elif cands:
                to = self.word_review(f"JA:{word}", "Japanese word, several sense matches", jid, word,
                                      f"{ev}: «{w['meaning_en']}»", cands, None, cands[0], gloss)
                self.link(jid, "sense", "exact", to, evidence=f"{ev}; gloss match (first of {len(cands)})", ja_review="pending")
            elif weak:
                to = self.word_review(f"JA:{word}", "Japanese word, sense match to check", jid, word,
                                      f"{ev}: «{w['meaning_en']}»", weak, None, weak[0], gloss,
                                      "English" if weak[0] in by_en and weak[0] not in by_ja else "Japanese")
                self.link(jid, "sense", "exact", to, evidence=f"{ev}; {'EN' if weak[0] in by_en else 'JA'} gloss match only",
                          ja_review="pending")
            else:
                sid = self.new_sense(*gloss)
                to = self.word_review(f"JA:{word}", "Japanese word, no sense match", jid, word,
                                      f"{ev}: «{w['meaning_en']}»", self.near_en(en_first, sid), sid, sid)
                self.link(jid, "sense", "exact", to, evidence=ev + ("; new sense" if to == sid else "; Sam's verdict"), ja_review="pending")
        for form, (reading, pos, loan, label, fit) in FF_JA.items():
            self.link(self.j_by_form[form], "sense", fit, self.e_sense(label), evidence=f"false-friend word; sense of «{label.removeprefix('hs:')}»",
                      ja_review="pending")

    def false_friend_links(self):
        opts = {o["ref"]: o for o in self.hs["false_friend_options"]}
        used = set()
        self.ff_long_notes = []

        def ref(x):
            if x is None:
                return ""
            if x.startswith("ja:"):
                return self.j_by_form[x[3:]]
            return self.e_by_label[x]

        for sub, frm, trap, to, correct, ev in FALSE_FRIENDS:
            for e in ev:
                o = opts.get(e)
                if o is None:
                    raise SystemExit(f"false friend {trap}: {e} is not a false_friend option in Hanashishou @{self.hs7}")
                if trap.lower() not in o["text"].lower():
                    raise SystemExit(f"false friend {trap}: the option text of {e} does not contain the trap form")
                used.add(e)
            first = opts[ev[0]]
            if len(first["note_en"].split()) > 25:
                self.ff_long_notes.append((trap, len(first["note_en"].split())))
            self.link(ref(frm), "false_friend", sub, ref(to), trap=trap, correct=ref(correct), note_en=first["note_en"],
                      note_ja=first["note_ja"], evidence="; ".join(f"lesson:{e}" for e in ev), ja_review="pending")
        missing = sorted(set(opts) - used)
        if missing:
            raise SystemExit(f"Hanashishou false_friend options with no Links row: {', '.join(missing)}")
        self.ff_options = len(used)

    def concept_review(self):
        by_c = defaultdict(list)
        for s in self.senses:
            for c in s["Concepts"]:
                by_c[c].append(s)
        order = [c["id"] for c in json.loads(CONCEPTS.read_text(encoding="utf-8"))["concepts"]]
        for c in order:
            if c not in by_c:
                continue
            ss = by_c[c]
            rid = f"CT:{c}"
            v = self.add_review(rid, "Concept tags", f"{len(ss)} senses", c,
                                "; ".join(f"{s['ID']} {s['Gloss (EN)']}" for s in ss),
                                f"Tag these {len(ss)} senses «{c}» (function words only; AGENTS.md rule 10 Journal row)", "Yes",
                                "Accept | Reject (remove all) | Remove S-…, S-…")
            drop = set(re.findall(r"s-\d{4}", v)) if v.startswith("remove") else ({s["ID"].lower() for s in ss} if v.startswith("reject") else set())
            for s in ss:
                if s["ID"].lower() in drop:
                    s["Concepts"].remove(c)

    # -- output ----------------------------------------------------------------------------------------------------
    def finish(self):
        for l in self.links:  # links to a merged sense point at its target
            if l["Type"] == "sense":
                l["To ID"] = self.resolve(l["To ID"])
        seen, links = set(), []
        for l in self.links:
            k = (l["From ID"], l["From form"], l["Type"], l["To ID"], l["To form"], l["Trap form"])
            if k in seen:
                continue
            seen.add(k)
            links.append(l)
        self.links = links
        for i, l in enumerate(self.links, 1):
            l["ID"] = f"R-{i:04d}"
        gone = {lid for lid in RETIRED_AFTER_SEED if self.by_lid[lid]["Review status"] == "Retired"}
        live_sense = set()
        for l in self.links:
            if gone & {l["From ID"], l["To ID"], l["Correct ID"]}:
                l.update({"Status": "Retired", "Last changed": RETIRED_ON, "Changed by": "Claude (Sam's decision)"})
            elif l["Type"] == "sense":
                live_sense.add(l["To ID"])
        for l in self.links:
            if l["Status"] == "Retired" and l["Type"] == "sense" and l["To ID"] not in live_sense:
                s = self.sense(l["To ID"])
                s.update({"Status": "Retired", "Last changed": RETIRED_ON, "Changed by": "Claude (Sam's decision)"})
                s["Sam's notes"] = "; ".join(x for x in (s["Sam's notes"], f"Retired with {l['From ID']} (Sam, 11 Dec 2026)") if x)
        for i, r in enumerate(self.review, 1):
            r[1] = str(i)

    def languages(self):
        return [
            ["ms", "Ledger", "L-", "Malaysian standard as in Kamus Dewan, never Indonesian; spoken forms marked",
             "Kata-Kata place (Ch1 to 9 = A1, Ch10 to 18 = A2) and Hanashishou band; no external profile above A2", "KD4",
             "Sam (ms first pass; KD4 end-of-project)", "content/ledger/malay-ledger.csv"],
            ["en", "English", "E-", "British spelling; Malaysian English and other local forms marked as a Variety",
             "English Vocabulary Profile, per sense (Hanashishou band beside it); TSL rank for TOEIC relevance, not level",
             "(to decide)", "Sam (native English)", "content/ledger/english.csv"],
            ["ja", "Japanese", "J-", "標準語; casual forms marked",
             "Approximate only: Hanashishou band or a named unofficial list (no official JLPT list since 2010)",
             "(to decide)", "native reviewer, not yet confirmed", "content/ledger/japanese.csv"],
        ]

    def tables(self):
        def rows(objs, tab):
            out = [HEADERS[tab]]
            for o in objs:
                o = dict(o)
                if tab == "senses":
                    o["Concepts"] = "; ".join(o["Concepts"])
                out.append([o[h] for h in HEADERS[tab]])
            return out

        return {"senses": rows(self.senses, "senses"), "english": rows(self.english, "english"),
                "japanese": rows(self.japanese, "japanese"), "links": rows(self.links, "links"),
                "languages": [HEADERS["languages"]] + self.languages()}

    def build(self):
        self.ledger_senses()
        self.register_links()
        self.gloss_groups()
        self.m1_m2_review()
        self.m3_m5_m7_review()
        self.m6_review()
        self.english_rows()
        self.japanese_rows()
        self.false_friend_links()
        self.apply_m6()
        self.apply_deferred()
        self.concept_review()
        self.finish()
        return self.tables()


def source_record(seed, out_files):
    led = seed.ledger_bytes
    return {
        "made_by": "python3 -I tools/ledger/seed_multilingual.py build",
        "design": "Multilingual ledger: design note v2 (4 Dec 2026), phase P1; Sam's decisions of 4 Dec 2026 (Journal 298)",
        "seed_date": SEED_DATE,
        "ledger": {"path": "content/ledger/malay-ledger.csv", "commit": seed.ledger_commit, "blob": git_blob(led)},
        "hanashishou": {"source": seed.hs["source"], "commit": seed.hs["commit"], "input": "content/ledger/seed/hanashishou-input.json",
                        "input_blob": git_blob(HS_INPUT.read_bytes())},
        "rules_blob": git_blob(RULES.read_bytes()),
        "concepts_blob": git_blob(CONCEPTS.read_bytes()),
        "review_verdicts": len(seed.verdicts),
        "files": {name: {"rows": n, "blob": b} for name, (n, b) in sorted(out_files.items())},
    }


def report_md(seed, tables):
    n = {t: len(tables[t]) - 1 for t in TABS}
    links = tables["links"][1:]
    by_type = Counter((r[3], r[4]) for r in links)
    origin = Counter()
    for r in tables["senses"][1:]:
        o = r[10]
        origin["from the ledger" if o.startswith("Seed from L-") else "English-only (Hanashishou)" if o.startswith("HS en")
               else "false-friend words" if o.startswith("False friend") else "Japanese-only (Hanashishou)" if o.startswith("HS ja") else "other"] += 1
    statuses = Counter(r[8] for r in tables["senses"][1:])
    cats = Counter(r[2] for r in seed.review)
    tagged = sum(1 for r in tables["senses"][1:] if r[4])
    lines = ["# Multilingual ledger seed: report", "",
             f"Built by `python3 -I tools/ledger/seed_multilingual.py build` from the ledger snapshot at `{seed.ledger_commit[:7]}` "
             f"and Hanashishou `{seed.hs['commit'][:7]}` (full commits and blob hashes in `SOURCE.json`). Generated: do not edit.", "",
             "## Rows per tab against the design note's estimates (section 3)", "",
             "| Tab | Rows | Estimate | Note |", "|---|---|---|---|"]
    notes = {
        "senses": f"{origin['from the ledger']} from the ledger, {origin['English-only (Hanashishou)']} English-only, "
                  f"{origin['false-friend words']} false-friend, {origin['Japanese-only (Hanashishou)']} Japanese-only; "
                  f"{statuses.get('Merged', 0)} Merged, each on one of Sam's verdicts (no M3/M5/M7 merge without one)",
        "english": f"{len(seed.hs['english'])} Hanashishou English words + {len(FF_EN)} false-friend trap and correct words",
        "japanese": f"{len(seed.hs['japanese'])} Hanashishou Japanese-target words + {len(FF_JA)} false-friend forms (phase J1 only)",
        "links": ", ".join(f"{t} {sum(v for (tt, _), v in by_type.items() if tt == t)}" for t in ["sense", "register", "variant", "false_friend"]),
        "languages": "ms, en, ja",
    }
    for t in TABS:
        lo, hi = ESTIMATES[t]
        est = f"≈ {lo:,}" if lo == hi else f"≈ {lo:,} to {hi:,}"
        lines.append(f"| {t} | {n[t]:,} | {est} | {notes[t]} |")
    lines += ["", "Links by type and fit / subtype:", "", "| Type | Fit / subtype | Rows |", "|---|---|---|"]
    for (t, f), v in sorted(by_type.items()):
        lines.append(f"| {t} | {f} | {v} |")
    lines += ["", "## Review list (`seed-review.csv`)", "", "| Category | Rows |", "|---|---|"]
    for c, v in sorted(cats.items()):
        lines.append(f"| {c} | {v} |")
    lines += ["", f"Total: {len(seed.review)} rows; {len(seed.verdicts)} with a verdict or note from Sam.", "",
              "## Merge rules applied", "",
              f"- M1: {sum(1 for l in seed.two_form if l not in M2)} two-form rows with one meaning: one sense, a sense link per form (From form); "
              f"register links only for pairs in `content/rules/`.",
              f"- M2: {len(M2)} two-form rows with two meanings: two senses each (+{len(M2)} senses).",
              f"- M3: {seed.counts_groups['M3 groups']} groups / {seed.counts_groups['M3 rows']} rows with the same English and Japanese gloss "
              f"(design note: 38 / 77): proposed, not applied. M7 pairs are listed apart.",
              f"- M5: {len(seed.m5)} groups with the same English gloss and different Japanese "
              f"(all same-English groups: {seed.counts_groups['same-EN groups']} / {seed.counts_groups['same-EN rows']} rows; design note 113 / 243): listed.",
              f"- M6: rows with several glosses seed from the first; the rest are listed as candidate senses.",
              f"- M7: {len(seed.m7)} standard / spoken pairs on separate rows (rules pairs): register link in the seed, merge proposed.",
              f"- M8: {sum(1 for r in seed.ledger if retired_row(r))} Retired rows: no sense"
              f" ({len(RETIRED_AFTER_SEED)} more, retired after the seed, keep their senses with their links marked Retired).",
              f"- Concept tags: {tagged} senses carry at least one (function words only).", "",
              "## Rule pairs (`content/rules/stage-rules.json`, register_pairs)", "",
              "| Spoken | Standard | Standard row | Spoken row |", "|---|---|---|---|"]
    for p, std, sp in seed.rule_pairs:
        f = lambda hits: ", ".join(f"{l}{' «' + fm + '»' if fm else ''}" for l, fm in hits) or "no ledger row"
        lines.append(f"| {p['spoken']} | {p['standard']} | {f(std[:1])} | {f(sp)} |")
    if seed.ff_long_notes:
        lines += ["", "False-friend notes over 25 words (taken from the lesson as written): " +
                  ", ".join(f"{t} ({k})" for t, k in seed.ff_long_notes) + "."]
    no_reading = sum(1 for r in tables["japanese"][1:] if not r[2])
    lines += ["", f"Japanese rows with no reading yet (none in Hanashishou's furigana): {no_reading}.", ""]
    return "\n".join(lines)


def build(out_dir=SEED_DIR, review=REVIEW):
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    seed = Seed(review)
    tables = seed.build()
    problems = check_tables(tables, seed.rules, seed.concept_ids, seed.ledger)
    if problems:
        raise SystemExit("seed check failed:\n" + "\n".join(problems[:50]))
    files = {}
    for t in TABS:
        write_csv(out_dir / f"{t}.csv", tables[t])
        files[f"{t}.csv"] = (len(tables[t]) - 1, git_blob((out_dir / f"{t}.csv").read_bytes()))
    write_csv(out_dir / "seed-review.csv", [REVIEW_HEADER] + seed.review)
    files["seed-review.csv"] = (len(seed.review), git_blob((out_dir / "seed-review.csv").read_bytes()))
    (out_dir / "seed-report.md").write_text(report_md(seed, tables), encoding="utf-8")
    (out_dir / "SOURCE.json").write_text(json.dumps(source_record(seed, files), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {out_dir}: " + ", ".join(f"{t} {len(tables[t]) - 1}" for t in TABS) + f", review {len(seed.review)}")


# ---------------------------------------------------------------------------------------------------------------
# check (also run by build) and verify
# ---------------------------------------------------------------------------------------------------------------


def check_tables(tables, rules, concept_ids, ledger):
    problems = []
    for t in TABS:
        if tables[t][0] != HEADERS[t]:
            problems.append(f"{t}: header differs from the design note's columns")
    ids = {}
    for t, prefix in [("senses", "S-"), ("english", "E-"), ("japanese", "J-"), ("links", "R-")]:
        col = [r[0] for r in tables[t][1:]]
        for i, x in enumerate(col, 1):
            if x != f"{prefix}{i:04d}":
                problems.append(f"{t}: row {i + 1} has ID {x}, expected {prefix}{i:04d}")
                break
        ids.update({x: r for x, r in zip(col, tables[t][1:])})
    live_l = {r["ID"]: r for r in ledger if r["Review status"] != "Retired"}
    retired = {r["ID"] for r in ledger if r["Review status"] == "Retired"}
    malay = {r["ID"]: r["Malay"] for r in ledger}
    pairs = {(p["standard"].lower(), p["spoken"].lower()) for p in rules["register_pairs"]}
    has_sense = set()
    for r in tables["links"][1:]:
        rid, frm, ffm, typ, fit, to, tfm, trap, correct = r[:9]
        if r[12] == "Retired":  # a link of a row retired after the seed (RETIRED_AFTER_SEED): it must name one
            if not ({frm, to, correct} & RETIRED_AFTER_SEED & retired):
                problems.append(f"{rid}: Retired link names no row retired after the seed")
            continue
        if typ not in LINK_TYPES or fit not in LINK_TYPES[typ]:
            problems.append(f"{rid}: type/fit {typ}/{fit} not in the enums")
        for x in (frm, to, correct):
            if not x:
                continue
            if x.startswith("L-"):
                if x in retired:
                    problems.append(f"{rid}: {x} is a Retired ledger row")
                elif x not in live_l:
                    problems.append(f"{rid}: {x} is not a ledger row")
            elif x not in ids:
                problems.append(f"{rid}: {x} does not resolve within the seed")
        if typ == "sense":
            if not to.startswith("S-"):
                problems.append(f"{rid}: a sense link must point to an S- row")
            elif ids[to][8] == "Merged":
                problems.append(f"{rid}: points to Merged sense {to}")
            has_sense.add(frm)
        if ffm and frm.startswith("L-") and ffm not in malay.get(frm, ""):
            problems.append(f"{rid}: From form «{ffm}» is not in {frm} «{malay.get(frm)}»")
        if tfm and to.startswith("L-") and tfm not in malay.get(to, ""):
            problems.append(f"{rid}: To form «{tfm}» is not in {to} «{malay.get(to)}»")
        if typ == "register" and frm.startswith("L-"):
            a = (ffm or malay[frm]).lower()
            b = (tfm or malay[to]).lower()
            if (a, b) not in pairs:
                problems.append(f"{rid}: register link «{a}» -> «{b}» is not a register pair in content/rules/")
        if typ == "false_friend" and (not trap or not correct):
            problems.append(f"{rid}: a false_friend link needs a Trap form and a Correct ID")
    for lid in live_l:
        if lid not in has_sense:
            problems.append(f"{lid}: live ledger row with no sense link")
    for t in ("english", "japanese"):
        for r in tables[t][1:]:
            if r[0] not in has_sense:
                problems.append(f"{r[0]}: no sense link")
    for r in tables["senses"][1:]:
        for c in [c for c in r[4].split("; ") if c]:
            if c not in concept_ids:
                problems.append(f"{r[0]}: concept {c} is not in content/concepts/concepts.json")
        if r[8] == "Merged" and (not r[9] or r[9] not in ids):
            problems.append(f"{r[0]}: Merged without a valid Merged into")
    return problems


def load_seed(d):
    d = Path(d)
    return {t: read_csv(d / f"{t}.csv") for t in TABS}


def check(d=SEED_DIR):
    tables = load_seed(d)
    rules = seeded_rules(json.loads(RULES.read_text(encoding="utf-8")))
    cids = {c["id"] for c in json.loads(CONCEPTS.read_text(encoding="utf-8"))["concepts"]}
    ledger = list(csv.DictReader(io.StringIO(LEDGER.read_bytes().decode("utf-8"), newline="")))
    problems = check_tables(tables, rules, cids, ledger)
    for p in problems:
        print(p)
    print(f"{len(problems)} problems")
    return 1 if problems else 0


DATE_FORMS = [re.compile(r"^(\d{4})-(\d{1,2})-(\d{1,2})$"), re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")]


def same_date(a, b):
    def parse(s):
        m = DATE_FORMS[0].match(s)
        if m:
            return (int(m.group(1)), int(m.group(2)), int(m.group(3)))
        m = DATE_FORMS[1].match(s)
        if m:
            return (int(m.group(3)), int(m.group(2)), int(m.group(1)))
        return None
    pa, pb = parse(a), parse(b)
    return pa is not None and pa == pb


def verify(tab, reads, d=SEED_DIR):
    if tab not in TABS:
        raise SystemExit(f"tab must be one of {', '.join(TABS)}")
    want = read_csv(Path(d) / f"{tab}.csv")
    got = []
    for p in reads:
        got += json.loads(Path(p).read_text(encoding="utf-8"))["values"]
    width = len(HEADERS[tab])
    got = [[str(c) for c in r] + [""] * (width - len(r)) for r in got]
    bad, dates = [], 0
    if len(got) != len(want):
        bad.append(f"row count: sheet {len(got)}, seed {len(want)}")
    for i, (w, g) in enumerate(zip(want, got), 1):
        if len(g) > width and any(g[width:]):
            bad.append(f"row {i}: cells beyond column {col_letter(width - 1)}")
        for c in range(width):
            if w[c] != g[c]:
                if same_date(w[c], g[c]):
                    dates += 1
                    continue
                bad.append(f"{col_letter(c)}{i}: seed «{w[c]}», sheet «{g[c]}»")
    print(f"{tab}: {len(got)} rows read, {len(want)} in the seed; {len(bad)} differences"
          + (f"; {dates} dates shown in another format (not counted)" if dates else ""))
    for b in bad[:200]:
        print(" ", b)
    return 1 if bad else 0


def main(argv):
    if len(argv) >= 2 and argv[0] in ("seed", "extract"):
        extract(argv[1])
        if argv[0] == "seed":
            build()
        return 0
    if argv and argv[0] == "build":
        out = argv[argv.index("--out") + 1] if "--out" in argv else SEED_DIR
        build(out, argv[argv.index("--review") + 1] if "--review" in argv else REVIEW)
        return 0
    if argv and argv[0] == "check":
        return check(argv[1] if len(argv) > 1 else SEED_DIR)
    if argv and argv[0] == "report":
        d = Path(argv[1]) if len(argv) > 1 else SEED_DIR
        print((d / "seed-report.md").read_text(encoding="utf-8"))
        return 0
    if len(argv) >= 3 and argv[0] == "verify":
        return verify(argv[1], argv[2:])
    raise SystemExit(__doc__)


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
