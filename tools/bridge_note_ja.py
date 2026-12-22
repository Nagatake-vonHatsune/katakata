"""Japanese version of the Jambatan card notes («Hanashishou: <line> In N Hanashishou scenes: <titles>.»).

tools/import_hanashishou_bridge.py builds those notes from Hanashishou, so their Japanese is built too: the Malay line stays, the
fixed parts are translated, and each scene has its Japanese title from Hanashishou (targets/ms/lang/ja.json).

    python3 -I tools/bridge_note_ja.py ../hanashishou    refresh note_ja in content/ms/jambatan from the notes as they are

The importer calls note_ja() itself. A scene title Hanashishou no longer has raises an error: re-pin the bridge first.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FIXED = [
    (re.compile(r"Spoken form; standard: ([^.]+)\."), r"話し言葉の形です。標準形：\1。"),
    (re.compile(r"Spoken form: ([^.]+)\."), r"話し言葉の形：\1。"),
    (re.compile(r"Both are fine: ([^.]+)\."), r"どちらを使ってもかまいません：\1。"),
]
SCENES = re.compile(r"(?:^| )In (\d+) Hanashishou scenes?: (.+)\.$", re.S)


def title_map(hana):
    """English scene title → Japanese, from Hanashishou's Malay episodes."""
    out = {}
    for d in sorted((Path(hana) / "content/packs").iterdir()):
        f = d / "targets/ms/lang"
        if not (f / "ja.json").exists():
            continue
        en, ja = (json.loads((f / f"{x}.json").read_text(encoding="utf-8")) for x in ("en", "ja"))
        for k, v in en.items():
            if re.fullmatch(r"episode\.(.+)\.title", k) and ja.get(k):
                out[v] = ja[k]
    return out


def split_titles(text, titles):
    """«A sore throat, Another size, please and 3 more» → (titles, 3). Titles may hold commas, so known titles are matched whole."""
    m = re.search(r" and (\d+) more$", text)
    more, text = (int(m[1]), text[: m.start()]) if m else (0, text)
    names = []
    while text:
        hit = next((t for t in sorted(titles, key=len, reverse=True) if text == t or text.startswith(t + ", ")), None)
        if hit is None:
            raise ValueError(f"no Hanashishou scene title matches {text!r}")
        names.append(hit)
        text = text[len(hit) + 2 :]
    return names, more


def note_ja(note, titles):
    if not note:
        return None
    tail = ""
    m = SCENES.search(note)
    if m:
        names, more = split_titles(m[2], titles)
        shown = "".join(f"「{titles[n]}」" for n in names) + (f"ほか{more}場面" if more else "")
        tail = f"話匠の{m[1]}つの場面に出てきます：{shown}。" if int(m[1]) < 10 else f"話匠の{m[1]}の場面に出てきます：{shown}。"
        note = note[: m.start()]
    for rx, ja in FIXED:
        note = rx.sub(ja, note)
    note = note.replace("Hanashishou: ", "話匠：", 1)
    return f"{note} {tail}".strip()


def main(hana):
    titles = title_map(hana)
    n = 0
    for f in sorted((ROOT / "content/ms/jambatan").glob("jambatan-*.json")):
        pack = json.loads(f.read_text(encoding="utf-8"))
        for i, c in enumerate(pack["cards"]):
            c.pop("note_ja", None)
            ja = note_ja(c.get("note"), titles)
            if ja:  # next to the note it belongs to
                pack["cards"][i] = {k2: v2 for k, v in c.items() for k2, v2 in ([(k, v), ("note_ja", ja)] if k == "note" else [(k, v)])}
                n += 1
        f.write_text(json.dumps(pack, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"note_ja on {n} Jambatan cards")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
