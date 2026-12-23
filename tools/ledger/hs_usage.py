"""Where Hanashishou uses each Malay ledger row: the sheet's columns L («Hanashishou (pack · band)») and M («In both»).

Usage (from the Kata-Kata repo root):
    python3 -I tools/ledger/hs_usage.py ../hanashishou <ledger csv> [out.json]

Reads a Hanashishou checkout, never writes to it. For each live row it works out, in this order:
  1. the word card in Hanashishou's deck:            "<pack> · band <n>"      (content/packs/<pack>/targets/ms/vocab.json)
  2. no card, but used in scenes or role-plays:      "<pack> · scenes"        (the pack with the most episodes that use it)
  3. only in the Focus packs and lessons:            "Focus · lessons"
  4. only in the exam practice:                      "Exam practice · questions"
A cell that already says something is kept, unless it names a pack and band and the card has moved. Rows used nowhere keep an
empty cell. The part before " · " stays a pack name for scene words, which tools/import_hanashishou_bridge.py reads.
Words match as written, with -nya, -lah, -kah, doubling and a di- before the row's word; longest phrase first.
out.json: {"L-0001": {"L": "…", "M": "Yes"|""}, …}, only the rows whose cells change.
"""

import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

PACKS = ["daily-life", "office", "home-condo", "social", "health", "tutorial"]
TOKEN = re.compile(r"[^\W\d_]+(?:['-][^\W\d_]+)*")
HAN_KANA = re.compile(r"[\u3040-\u30ff\u4e00-\u9fff]")
SUPPORT = {"en", "ja", "ja_en"}


def tokens(s):
    return [t.lower() for t in TOKEN.findall(s)]


def ink_lines(text):
    """The words a learner sees or hears in an ink story: no comments, tags, conditions, code or knot names."""
    text = re.sub(r"//.*", "", text)
    for line in text.splitlines():
        line = line.strip()
        if not line or re.match(r"(VAR|~|=|->|INCLUDE|LIST|CONST)", line):
            continue
        line = re.sub(r"#[^#\]]*", "", line)
        line = re.sub(r"\{[^{}]*:", " ", line)
        line = re.sub(r"->.*", "", line)
        line = re.sub(r"^\s*[*+\-(]+(\s*\(\w+\))?", "", line)
        line = re.sub(r"\{[^{}]*\}", " ", line)
        yield re.sub(r"[\[\]{}|]", " ", line)


def strings(v, key=""):
    if isinstance(v, str):
        yield key, v
    elif isinstance(v, list):
        for x in v:
            yield from strings(x, key)
    elif isinstance(v, dict):
        for k, x in v.items():
            if k not in SUPPORT:
                yield from strings(x, k)


def main(hs, ledger_csv, out=None):
    c = Path(hs) / "content"
    rows = list(csv.DictReader(open(ledger_csv, encoding="utf-8", newline="")))
    live = [r for r in rows if r["Review status"] != "Retired"]
    index = {}
    for r in live:
        for alt in r["Malay"].split("/"):
            k = " ".join(tokens(re.sub(r"\([^)]*\)", " ", alt)))
            # Two live rows with one spelling: the one Kata-Kata teaches.
            if k and (k not in index or (r["Kata-Kata (card IDs)"] and not index[k]["Kata-Kata (card IDs)"])):
                index[k] = r
    longest = max(len(k.split()) for k in index)

    def resolve(t):
        tries = [t]
        for suf in ("nya", "lah", "kah"):
            if t.endswith(suf):
                tries.append(t[: -len(suf)])
        if "-" in t:
            a, *b = t.split("-")
            if b and a == b[0]:
                tries.append(a)
        for w in list(tries):
            if w.startswith("di") and len(w) > 4:
                tries.append(w[2:])
        return next((index[w]["ID"] for w in tries if w in index), None)

    def found(text):
        ts, i, ids, known = tokens(text), 0, set(), 0
        while i < len(ts):
            for n in range(min(longest, len(ts) - i), 1, -1):
                k = " ".join(ts[i : i + n])
                if k in index:
                    ids.add(index[k]["ID"])
                    known += n
                    i += n
                    break
            else:
                x = resolve(ts[i])
                if x:
                    ids.add(x)
                    known += 1
                i += 1
        return ids, known, len(ts)

    deck, scenes, focus, exam = {}, defaultdict(lambda: defaultdict(set)), set(), set()
    for p in PACKS:
        t = c / "packs" / p / "targets" / "ms"
        if not t.exists():
            continue
        for w, card in json.loads((t / "vocab.json").read_text("utf-8")).items():
            k = " ".join(tokens(w))
            if k in index:
                deck.setdefault(index[k]["ID"], f"{p} · band {card['band']}")
        for f in sorted((t / "story").glob("*.ink")):
            for line in ink_lines(f.read_text("utf-8")):
                for x in found(line)[0]:
                    scenes[x][p].add(f.stem)
        rp = c / "roleplays" / f"{p}.json"
        if rp.exists():
            data = json.loads(rp.read_text("utf-8"))

            def ms(v):
                if isinstance(v, str):
                    yield v
                elif isinstance(v, list):
                    for x in v:
                        yield from ms(x)
                elif isinstance(v, dict):
                    if "ms" in v:
                        yield from ms(v["ms"])
                    else:
                        for k, x in v.items():
                            if k not in SUPPORT and not isinstance(x, str):
                                yield from ms(x)

            for ep, v in data.items():
                for s in ms(v):
                    if not HAN_KANA.search(s):
                        for x in found(s)[0]:
                            scenes[x][p].add(ep)

    def learnt(files, into):
        for f in files:
            for key, s in strings(json.loads(f.read_text("utf-8"))):
                if key in ("id", "pack", "topic", "type", "icon", "skill", "context", "kind") or HAN_KANA.search(s) or key == "ms":
                    continue
                ids, known, n = found(s)
                # A Malay string: most of its words are ledger words (English prompts and codes are not).
                if n and known / n >= (0.99 if n < 3 else 0.6):
                    into |= ids

    learnt([*sorted((c / "focus/targets/ms").glob("*.json")), *sorted((c / "focus/targets/ms/lessons").glob("*.json"))], focus)
    learnt(sorted((c / "exam/ms").glob("part*.json")), exam)

    change, stats = {}, defaultdict(int)
    for r in live:
        i, old = r["ID"], r["Hanashishou (pack · band)"]
        new = old
        if i in deck and (not old or (re.fullmatch(r"[\w-]+ · band \d", old) and old != deck[i])):
            new = deck[i]
        elif not old and i in scenes:
            new = f"{max(PACKS, key=lambda p: len(scenes[i][p]) if p in scenes[i] else 0)} · scenes"
        elif not old and i in focus:
            new = "Focus · lessons"
        elif not old and i in exam:
            new = "Exam practice · questions"
        both = "Yes" if new and r["Kata-Kata (card IDs)"] else ""
        if new != old:
            stats[("changed " if old else "") + re.sub(r"^.* · ", "", new).replace("band ", "band")] += 1
        if both != r["In both"]:
            stats["In both"] += 1
        if new != old or both != r["In both"]:
            change[i] = {"L": new, "M": both}
    print(len(change), "rows change:", dict(stats), "| still empty:", sum(1 for r in live if not r["Hanashishou (pack · band)"] and r["ID"] not in change))
    if out:
        Path(out).write_text(json.dumps(change, ensure_ascii=False, indent=0), "utf-8")


main(*sys.argv[1:])
