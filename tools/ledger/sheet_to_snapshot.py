"""Turn a read of one of the sheet's tabs into its repo snapshot in content/ledger/.

Usage (from the repo root):
    python3 -I tools/ledger/sheet_to_snapshot.py <values.json> [content/ledger/malay-ledger.csv]
    python3 -I tools/ledger/sheet_to_snapshot.py --tab Senses <values.json> [<values2.json> ...]

Without --tab the read is of the Ledger tab (A1:T last row). With --tab it is of one of the multilingual tabs
(Senses, English, Japanese, Links or Languages, A1 to the last column and row) and goes to that tab's snapshot
(senses.csv and so on); a long tab read in parts is joined in the order given, and only the first part has the header.

<values.json> is the JSON the Google Sheets `get_values` call returns for Ledger!A1:T<last row>
(`{"range": ..., "values": [[...], ...]}`; the connector saves it to a file when it is too large to
show). Short rows are padded to the 20 columns. The snapshot uses CRLF line endings, like the
earlier copies, so a diff shows exactly the changed and new rows.
"""

import csv
import json
import sys
from pathlib import Path

COLUMNS = 20

# tab: (columns, first header cell, ID prefix of its rows, snapshot file)
TABS = {
    "Senses": (14, "ID", "S-", "content/ledger/senses.csv"),
    "English": (20, "ID", "E-", "content/ledger/english.csv"),
    "Japanese": (16, "ID", "J-", "content/ledger/japanese.csv"),
    "Links": (16, "ID", "R-", "content/ledger/links.csv"),
    "Languages": (8, "Code", "", "content/ledger/languages.csv"),
}


def tab_main(tab, srcs):
    if tab not in TABS:
        raise SystemExit(f"unknown tab {tab!r}: one of {', '.join(TABS)}")
    columns, head, prefix, dest = TABS[tab]
    values = []
    for i, src in enumerate(srcs):
        part = json.loads(Path(src).read_text(encoding="utf-8")).get("values", [])
        if i and part and part[0] and part[0][0] == head:
            part = part[1:]
        values.extend(part)
    values = [r for r in values if any(c.strip() for c in r)]
    if any(len(r) > columns for r in values):
        raise SystemExit(f"a row is wider than the {columns} columns of {tab}")
    rows = [r + [""] * (columns - len(r)) for r in values]
    if not rows or rows[0][0] != head or any(not r[0].startswith(prefix) for r in rows[1:]):
        raise SystemExit(f"unexpected shape: the first row must be the header and every other row a {prefix or 'language'} row")
    ids = [r[0] for r in rows[1:]]
    if len(set(ids)) != len(ids):
        raise SystemExit(f"duplicate IDs in the read of {tab}")
    with open(dest, "w", encoding="utf-8", newline="") as f:
        csv.writer(f, lineterminator="\r\n").writerows(rows)
    print(f"wrote {dest}: {len(rows) - 1} rows, {ids[0]} to {ids[-1]}")


def main(src, dest):
    values = json.loads(Path(src).read_text(encoding="utf-8"))["values"]
    rows = [r + [""] * (COLUMNS - len(r)) for r in values]
    if rows[0][0] != "ID" or not rows[-1][0].startswith("L-"):
        raise SystemExit("unexpected shape: the first row must be the header and the last an L-#### row")
    ids = [r[0] for r in rows[1:]]
    if len(set(ids)) != len(ids):
        raise SystemExit("duplicate ledger IDs in the read")
    with open(dest, "w", encoding="utf-8", newline="") as f:
        csv.writer(f, lineterminator="\r\n").writerows(rows)
    print(f"wrote {dest}: {len(rows) - 1} rows, {ids[0]} to {ids[-1]}")


if __name__ == "__main__":
    if len(sys.argv) >= 4 and sys.argv[1] == "--tab":
        tab_main(sys.argv[2], sys.argv[3:])
        raise SystemExit(0)
    if len(sys.argv) not in (2, 3):
        raise SystemExit(__doc__)
    main(sys.argv[1], sys.argv[2] if len(sys.argv) == 3 else "content/ledger/malay-ledger.csv")
