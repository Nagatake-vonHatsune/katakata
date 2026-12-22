"""Build the Jambatan (bridge) packs from the ledger and a Hanashishou checkout.

Usage (from the Kata-Kata repo root):
    python3 -I tools/import_hanashishou_bridge.py ../hanashishou [--map <map.json>]

A Jambatan card is owed to every live ledger row that a Hanashishou scene "meets first" (a word in a scene's
`firstMet` list in content/packs/<pack>/targets/ms/course.json that Kata-Kata does not place in a class chapter or a
Dunia scene), so the learner already knows it when the scene comes up (Sam, 14 Nov 2026; Stage 2 build step 6b).
Which scene meets which ledger row is Hanashishou's own audit (scripts/malay-audit.ts), kept in
content/bridge/hanashishou-metfirst.json (remake it with tools/bridge-metfirst.sh when the ledger or Hanashishou's
scenes change). This script does not walk the stories.

Writes:
  content/ms/jambatan/jambatan-<pack>.json  one Dunia scene per Hanashishou pack (the row's pack in the ledger's
                                            "Hanashishou (pack · band)" column; the pack with most scenes where that cell
                                            is empty), cards ordered by how many scenes meet the word.
  content/bridge/hanashishou-ms.json        every Malay word in Hanashishou's deck (word -> band, pack), so Kata-Kata can
                                            mark cards "also in Hanashishou" and the export can say how many words carry over.
  --map <file>                              {ledger id: {"ids": [...], "place": "..."}} for the rows whose card IDs or place
                                            the sheet must now show (tools/ledger/writeback.py plan reads it).

Card text comes from the ledger row (Malay, meanings, POS, affix tag), like a class card. The note gives one real line
from a scene, the standard/spoken partner where the ledger or Sam names one, and the scenes that use the word; its Japanese
(note_ja) comes from tools/bridge_note_ja.py.
Card IDs are permanent (progress is keyed by them): a row keeps the ID it has in the ledger's card column, new cards are
numbered after the highest ID in their pack, and the ID of a dropped card is never reused.
Re-run after the ledger or Hanashishou's Malay scenes change; a second run gives identical files.
"""

import csv
import importlib.util
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
_spec = importlib.util.spec_from_file_location("bridge_note_ja", ROOT / "tools/bridge_note_ja.py")  # python3 -I does not search tools/
bridge_ja = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(bridge_ja)
SCENES = {
    "office": ("Pejabat", "At work", "仕事で"),
    "daily-life": ("Kehidupan harian", "Daily life", "毎日の暮らし"),
    "home-condo": ("Rumah dan kondo", "Home and condo", "家とコンド"),
    "health": ("Kesihatan", "Health", "健康"),
    "social": ("Bersosial", "Social life", "人づきあい"),
    "tutorial": ("Cara bermain", "How to play", "遊び方"),
    # Social (118 cards) is split by topic into three scenes (Sam, 15 Nov 2026). The words keep their ID (ms-j-social-NN);
    # only the scene, the card's link and the ledger place change. The Japanese titles are drafts.
    "social-talk": ("Berbual dan menerangkan", "Talking and explaining", "話す・説明する"),
    # Build B3 (Sam, 17 Nov 2026): «Events and outings» (110 cards with placement batch 2) is split in two; the cards keep their IDs.
    "social-parties": ("Parti dan makanan", "Parties and food", "パーティーと食べ物"),
    "social-music": ("Muzik dan persembahan", "Music and shows", "音楽とショー"),
    "social-feelings": ("Perasaan dan pendapat", "Feelings and opinions", "気持ちと意見"),
}
SPLIT_TOPIC = {
    "social-talk": ("the words for saying, explaining and telling", "言う・説明する・伝えることば"),
    "social-parties": ("parties, food, outings and plans", "パーティー・食べ物・お出かけ・計画のことば"),
    "social-music": ("music, films, shows, fireworks and demo days", "音楽・映画・ショー・花火・発表会のことば"),
    "social-feelings": ("feelings, qualities and opinions", "気持ち・人柄・意見のことば"),
}
# The words of the Hanashishou pack «social», by topic (an underscore stands for a space) (Sam, 15 Nov 2026: "choose what the words suggest"). Every social word must be listed.
SOCIAL_SPLIT = {
    "social-talk": """nota ayat beri sebut dapat ia butiran sesuatu tentang cuma cara seorang cerita sendiri ulang begitu terima kena sahkan biar hampir
        maksudnya selama pasal sedia benda sepanjang terakhir terangkan akhir dua-dua uruskan berita gurau dapatkan sediakan sekurang-kurangnya tawarkan
        teruskan mengesan menyusul pembekal peruncitan sedangkan termasuk
        jadikan rumus bentang bentangkan bonus buktikan elok-elok forum garis hubungkan ilmu jelaskan kejuruteraan kenaikan_pangkat kepimpinan
        ketik klik pembentangan pemula penemu_duga penulisan peperiksaan peranan profesional rata sifat""",
    # Build B3: the old «social-events» words, split (Claude's draft for Sam), and placement batch 2's Events and outings words.
    "social-parties": """cadang idea pesan senarai acara kuat lembut pelan rancang angkat baling bersama kahwin pegang projek balkoni jalan_sesak
        ketuai akad_nikah bilik_perbincangan gabungkan gear gula_perang pengantin tanpa_ais
        bertih_jagung bumbung kelingking barbeku bawang_perai capai daun_bawang kacau katering kejutan lapis lipat mengetuai
        merata mewah onde-onde patung pemasa pencuci_mulut penggera petik pustakawan rancak reka renung sengih setimbun tangki teratur
        tumpuan ukuran klip hero""",
    "social-music": """nyanyi suara dewan giliran konsert senarai_lagu menyanyi penyanyi krew raptai belakang_pentas tepuk barisan video diam
        bunga_api bunga_api_tangan nyalakan letupan meletup
        radio aksi berduet dokumentari duet koir korus mikrofon muzikal solo jelajah demo dron pelabur pengunjung laluan pemutar_skru
        bengkel kimpal gogal topeng jelaga roket letupkan api nyala pemetik_api meriam konfeti bersorak""",
    "social-feelings": """mungkin salah tepat betul-betul sebenarnya pasti adil hebat sempurna menarik tentu tetap bijak gementar kisah laju pendapat puji
        ringkas dengan_teliti jujur berbaloi kebetulan melegakan terbawa-bawa jujurnya lenguh
        pujian aman berkilau berseri-seri bertahan fikiran gila ikhlas kagum keadilan kepastian kerisauan keyakinan melampau melenting mengampu
        menunjuk-nunjuk perfeksionis sedap-sedap senyuman tahan""",
}
SPLIT_OF = {w.replace("_", " "): scene for scene, words in SOCIAL_SPLIT.items() for w in words.split()}


# Spoken form and its standard partner (Sam, 14 Nov 2026): both cards say so.
SPOKEN = {"pasal": "tentang", "nyanyi": "menyanyi", "benda": "perkara",
          "bisnes": "perniagaan"}  # Build B3 (Sam, 17 Nov 2026): «bisnes» is a Jambatan card paired with the standard «perniagaan»
STANDARD = {std: spoken for spoken, std in SPOKEN.items()}
# Sam's pairs: both forms are fine; the card for the one in the ledger names the other.
BOTH_FINE = {"pusat beli-belah": "mall", "mall": "pusat beli-belah", "parkir": "tempat letak kereta", "tempat letak kereta": "parkir",
             "pesawat": "kapal terbang", "kapal terbang": "pesawat"}
SHOWN_SCENES = 4
# Words with a ber-/be-/meN- shape are left out of an example from Hanashishou's vocabulary file (the root-word rule of the first Jambatan packs).
ALLOW = {"berat", "bersih", "belok", "belakang", "belas", "belum", "beli", "besar", "bebas", "beliau", "berus", "merah", "meja",
         "meter", "mesyuarat", "mereka", "mendung", "menu", "belanja", "menang", "berapa", "belajar", "melati", "melaka"}


def affixed(sentence):
    out = []
    for w in re.findall(r"[A-Za-z][A-Za-z'-]*", sentence or ""):
        lw = w.lower()
        if lw not in ALLOW and (lw.startswith("ber") or re.match(r"^be[kl]", lw) or re.match(r"^me[^aeiou\W]", lw)):
            out.append(w)
    return out
# IDs of Jambatan cards dropped since they were first published (step 3c: jiran, pindah, sepupu became class cards): never reused.
# 15 Nov 2026: the 7 rows promoted to the chapter 4 ⚡ stage (beri, semula, bantu, ulang, biasa, hampir, sejam); their schedule moves
# to the new ⚡ card IDs (src/core/state.ts MOVED_CARDS).
RETIRED_IDS = ["ms-j-health-22", "ms-j-social-22", "ms-j-home-condo-29", "ms-j-daily-life-42", "ms-j-social-39", "ms-j-home-condo-30",
               "ms-j-social-49", "ms-j-office-44",
               # Build B1 (17 Nov 2026): promoted to ⚡ 2, 3, 5, 6, 7, 8 and 9
               "ms-j-daily-life-41", "ms-j-office-42", "ms-j-social-31", "ms-j-office-32", "ms-j-daily-life-71",
               "ms-j-social-27", "ms-j-social-30", "ms-j-office-28", "ms-j-social-32", "ms-j-social-35", "ms-j-daily-life-45",
               "ms-j-office-30", "ms-j-social-34", "ms-j-social-52",
               "ms-j-daily-life-43", "ms-j-social-33", "ms-j-social-37", "ms-j-social-43",
               # Build B2 (17 Nov 2026): «hebat» promoted to ⚡ 5 (Sam)
               "ms-j-social-54",
               # Build B2: promoted to ⚡ 10 to 17
               "ms-j-social-36", "ms-j-office-34", "ms-j-daily-life-38", "ms-j-social-23", "ms-j-social-25", "ms-j-health-23", "ms-j-office-35", "ms-j-social-45", "ms-j-office-27", "ms-j-office-31", "ms-j-social-38", "ms-j-social-40", "ms-j-social-46", "ms-j-home-condo-50", "ms-j-social-29", "ms-j-office-26", "ms-j-daily-life-46", "ms-j-home-condo-26",
               # Build B3 (17 Nov 2026): «mengantuk» (L-0768) promoted to ⚡ 17 (it already had a row); and the ⚡ 3 card of the retired
               # row L-1638 «satu per satu», merged into L-1532 (ms-x03-022). ⚡ IDs are listed here so no tool reuses them.
               "ms-j-health-37", "ms-x03-023",
               # S2b (Sam, 10 Dec 2026): «kerap» (L-1498) became core Ch4; its ⚡ 4 card moves to the Kelas card ms-c04-076
               "ms-x04-012",
               # Sam, 11 Dec 2026 (seed review): L-0703 «set», L-1689 «lupakan» and L-1841 «fon» Retired (not in everyday use); their cards
               # go and their schedules move nowhere (no other card is the same word)
               "ms-c17-016", "ms-x12-005", "ms-j-daily-life-102"]


def is_extension(row):
    """A «ChN (extension)» row is taught in a chapter's ⚡ stage: it gets no Jambatan card (the rules' format.extension_rows)."""
    return bool(re.match(r"\s*Ch\s*\d+\s*\(extension\)", row["Kata-Kata place"], re.I))


# Scenes that were split again (Build B3): a card found in one is placed by SOCIAL_SPLIT, like a «social» card.
SPLIT_AGAIN = {"social-events"}


def split_scene(pack, term):
    """The scene of a card: its Hanashishou pack, except that «social» (and a scene in SPLIT_AGAIN) is split by topic."""
    if pack != "social" and pack not in SPLIT_AGAIN:
        return pack
    key = re.sub(r"\(.*?\)", "", term).split("/")[0].strip().lower()
    if key not in SPLIT_OF:
        raise SystemExit(f"social word {term!r} is not assigned to a Jambatan scene (SOCIAL_SPLIT)")
    return SPLIT_OF[key]


def read_ledger():
    with open(ROOT / "content/ledger/malay-ledger.csv", newline="", encoding="utf-8") as f:
        return {r["ID"]: r for r in csv.DictReader(f)}


def jambatan_ids(row):
    return re.findall(r"ms-j-[a-z0-9-]+", row["Kata-Kata (card IDs)"])


def main(hana, map_out=None):
    hana = Path(hana).resolve()
    commit = subprocess.run(["git", "-C", str(hana), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
    ledger = read_ledger()
    metfirst = json.load(open(ROOT / "content/bridge/hanashishou-metfirst.json", encoding="utf-8"))
    if not metfirst["source"].startswith(f"hanashishou@{commit} "):
        raise SystemExit(f"content/bridge/hanashishou-metfirst.json is from {metfirst['source']}, not hanashishou@{commit}: run tools/bridge-metfirst.sh")
    rows = metfirst["rows"]

    # Hanashishou deck index (every Malay word, any band) and the scenes' English titles.
    index = {}
    titles = {}
    vocab_example = {}  # Hanashishou's own example line for a word (band 1, else band 2), when it has none of the affixed shapes
    for pack in sorted(p.name for p in (hana / "content/packs").iterdir()):
        vf = hana / f"content/packs/{pack}/targets/ms/vocab.json"
        if not vf.exists():
            continue
        for word, card in json.load(open(vf, encoding="utf-8")).items():
            index[word] = {"band": card["band"], "pack": pack}
            ex = card.get("examples", {})
            line = next((ex[b] for b in ("1", "2") if ex.get(b) and not affixed(ex[b])), None)
            if line and word.lower() not in vocab_example:
                vocab_example[word.lower()] = line
        en = json.load(open(hana / f"content/packs/{pack}/targets/ms/lang/en.json", encoding="utf-8"))
        for k, v in en.items():
            m = re.fullmatch(r"episode\.(.+)\.title", k)
            if m:
                titles[m.group(1)] = v

    ja_titles = bridge_ja.title_map(hana)

    # Existing cards: the ledger's card column (the sheet is the registry) says which row owns which ID, so a second run
    # before the write-back numbers the new cards the same way.
    registered = {i for row in ledger.values() for i in jambatan_ids(row)}
    old = {}
    for f in sorted((ROOT / "content/ms/jambatan").glob("jambatan-*.json")):
        pack = f.stem.removeprefix("jambatan-")
        for c in json.load(open(f, encoding="utf-8"))["cards"]:
            if c["id"] in registered:
                old[c["id"]] = (pack, c)
    missing = registered - set(old)
    if missing:
        raise SystemExit(f"ledger lists Jambatan cards that no pack has: {sorted(missing)}")
    next_n = {}
    for cid in list(old) + RETIRED_IDS:
        if not cid.startswith("ms-j-"):
            continue
        pack = cid[len("ms-j-"):].rsplit("-", 1)[0]
        next_n[pack] = max(next_n.get(pack, 0), int(cid.rsplit("-", 1)[1]))

    def home_pack(lid, eps):
        cell = ledger[lid]["Hanashishou (pack · band)"].split(" · ")[0]
        if cell:
            return cell
        count = {}
        for pack, _ in eps:
            count[pack] = count.get(pack, 0) + 1
        return min(count, key=lambda p: (-count[p], p))

    # Which cards exist after this run: (ledger id, pack, card, scene count)
    wanted = {}
    for lid, r in rows.items():
        row = ledger.get(lid)
        if row is None or row["Review status"] == "Retired":
            raise SystemExit(f"{lid} is met first but is not a live ledger row: remake hanashishou-metfirst.json")
        if is_extension(row):
            continue
        wanted[lid] = (split_scene(home_pack(lid, r["eps"]), row["Malay"]), r)
    for lid, row in ledger.items():  # cards that already exist keep their place even if no scene meets the word now
        if lid not in wanted and jambatan_ids(row):
            pack = split_scene(old[jambatan_ids(row)[0]][0], row["Malay"])
            wanted[lid] = (pack, {"eps": [], "example": None, "forms": []})

    def scene_titles(eps):
        names = sorted({titles.get(e, e) for _, e in eps})
        if not names:
            return None
        shown = ", ".join(names[:SHOWN_SCENES]) + (f" and {len(names) - SHOWN_SCENES} more" if len(names) > SHOWN_SCENES else "")
        return f"In {len(eps)} Hanashishou scene{'s' if len(eps) != 1 else ''}: {shown}."

    def note_for(row, r, old_card):
        term = row["Malay"]
        alts = [a.strip().lower() for a in re.sub(r"\(.*?\)", "", term).split("/") if a.strip()]
        parts = []
        ex = next((vocab_example[a] for a in [term.strip().lower()] + alts if a in vocab_example), None)
        if ex is None and r["example"]:
            ex = r["example"]["text"].strip()
        ex = ex.strip() if ex else None
        if ex and term.strip().lower() == "hari bulan":
            # Sam, 15 Nov 2026 (L-1410): two words. Hanashishou writes «hari bulan» since ca7adbf (28 Nov 2026); the
            # replace stays for an older Hanashishou checkout, so the card note always quotes the corrected spelling.
            ex = ex.replace("haribulan", "hari bulan")
        if ex:
            parts.append(f"Hanashishou: {ex}" if ex[-1] in ".!?…»\"" else f"Hanashishou: {ex}.")
        for a in alts:
            if a in SPOKEN:
                parts.append(f"Spoken form; standard: {SPOKEN[a]}.")
            elif a in STANDARD:
                parts.append(f"Spoken form: {STANDARD[a]}.")
            if a in BOTH_FINE:
                parts.append(f"Both are fine: {BOTH_FINE[a]}.")
        sc = scene_titles(r["eps"])
        if sc:
            parts.append(sc)
        if not r["eps"] and old_card and old_card.get("note"):
            # A card no scene meets any more (L-1410 «hari bulan», while Hanashishou still wrote «haribulan»; ca7adbf fixed that)
            # keeps the note it had.
            return old_card["note"]
        return " ".join(parts) or None

    # Build the packs. Existing cards keep their IDs; new cards are numbered in scene-count order.
    packs = {}
    card_of = {}
    for lid, (pack, r) in sorted(wanted.items(), key=lambda kv: (-len(kv[1][1]["eps"]), ledger[kv[0]]["Malay"].lower(), kv[0])):
        if pack not in SCENES:
            raise SystemExit(f"{lid}: no Jambatan scene for Hanashishou pack {pack!r}")
        row = ledger[lid]
        ids = jambatan_ids(row)
        if ids:
            cid, old_card = ids[0], old[ids[0]][1]
            if split_scene(old[cid][0], row["Malay"]) != pack:
                raise SystemExit(f"{lid}: card {cid} is in {old[cid][0]} but the ledger says {pack}")
        else:
            idp = "social" if pack.startswith("social-") else pack  # IDs stay ms-j-social-NN after the split
            next_n[idp] = next_n.get(idp, 0) + 1
            cid, old_card = f"ms-j-{idp}-{next_n[idp]:02d}", None
        term = row["Malay"]
        card_of[lid] = cid
        note = note_for(row, r, old_card)
        packs.setdefault(pack, []).append({
            "id": cid,
            "lang": "ms",
            "term": term,
            "gloss_en": row["Meaning (EN)"].strip(),
            "gloss_ja": row["Meaning (JA)"].strip(),
            "pos": row["POS"].strip(),
            "affix_tag": row["Affix tag"].strip() or ("chunk" if " " in term else "root"),
            "note": note,
            **({"note_ja": bridge_ja.note_ja(note, ja_titles)} if note else {}),
            "links": [{"type": "babak", "target": f"dunia-jambatan-{pack}"}],
            "scene": f"dunia-jambatan-{pack}",
            "chapter": 9,
        })

    plan = {}
    written = set()
    for pack in sorted(packs):
        ms, en, ja = SCENES[pack]
        setting_en = f"Words you will meet in Hanashishou's {en.lower()} episodes, so they are already familiar when you arrive."
        setting_ja = f"話匠の「{ja}」のエピソードに出てくる言葉。先に覚えておけば、話匠に進んだときに見覚えがあります。"
        if pack in SPLIT_TOPIC:
            topic_en, topic_ja = SPLIT_TOPIC[pack]
            setting_en = f"Words you will meet in Hanashishou's social life episodes: {topic_en}. They are already familiar when you arrive."
            setting_ja = f"話匠の「人づきあい」のエピソードに出てくる、{topic_ja}。先に覚えておけば、話匠に進んだときに見覚えがあります。"
        if pack == "tutorial":
            setting_en = "Words you will meet in Hanashishou's how-to-play tutorial, so they are already familiar when you arrive."
            setting_ja = "話匠の「遊び方」チュートリアルに出てくる言葉。先に覚えておけば、話匠に進んだときに見覚えがあります。"
        out = {
            "schema": "katakata.pack/1",
            "lang": "ms",
            "kind": "dunia",
            "id": f"jambatan-{pack}",
            "chapter": 9,
            "status": "live",
            "ja_review": "pending",
            "source": f"hanashishou@{commit} content/packs/{pack.split('-')[0] if pack.startswith('social-') else pack}/targets/ms/course.json firstMet words with a ledger row (content/bridge/hanashishou-metfirst.json)",
            "world": {"id": "jambatan", "ms": "Jambatan", "en": "Bridge to Hanashishou", "ja": "話匠への橋"},
            "title": {"ms": ms, "en": en, "ja": ja},
            "setting": {"en": setting_en, "ja": setting_ja},
            "cards": packs[pack],
        }
        path = ROOT / f"content/ms/jambatan/jambatan-{pack}.json"
        path.write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        written.add(path.name)
        print(f"jambatan-{pack}: {len(packs[pack])} cards")
    print(f"jambatan cards: {sum(len(c) for c in packs.values())}")

    for f in sorted((ROOT / "content/ms/jambatan").glob("jambatan-*.json")):  # a scene that no longer exists (jambatan-social before the split)
        if f.name not in written:
            f.unlink()
            print(f"removed {f.name}")

    (ROOT / "content/bridge/hanashishou-ms.json").write_text(
        json.dumps({"source": f"hanashishou@{commit}", "words": index}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"hanashishou-ms.json: {len(index)} words")

    if map_out:  # the J and K cells the sheet should show for every row with a Jambatan card (writeback.py plan keeps the ones that differ)
        mapping = {}
        for lid, (pack, _) in wanted.items():
            row = ledger[lid]
            ids = [i.strip() for i in row["Kata-Kata (card IDs)"].split(",") if i.strip()]
            if card_of[lid] not in ids:
                ids.append(card_of[lid])
            # the place keeps its other parts; the «Jambatan · <scene>» part names the scene the card is in now
            others = [p.strip() for p in row["Kata-Kata place"].split(";") if p.strip() and not p.strip().startswith("Jambatan · ")]
            mapping[lid] = {"ids": ids, "place": "; ".join(others + [f"Jambatan · {SCENES[pack][1]}"])}
        Path(map_out).write_text(json.dumps(mapping, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"map: {len(mapping)} rows")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:]]
    map_out = None
    if "--map" in args:
        i = args.index("--map")
        map_out = args[i + 1]
        del args[i : i + 2]
    if len(args) != 1:
        raise SystemExit(__doc__)
    main(args[0], map_out)
