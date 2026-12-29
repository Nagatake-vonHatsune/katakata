#!/usr/bin/env python3
"""The shared word sheet rows of an English course chapter (Sam, 22 Dec 2026: «Yes, add the words»; chapters 10 to 18, 24 Dec 2026: «Yes, add both»; chapters 20 to 36, 29 Dec 2026).

  python3 -I tools/ledger/en_batch.py plan N --e 415 --s 2896 --r 3485 --date 2026-12-22 --out plan.json
      One English row per card of content/en/kelas/cNN.json, a Senses row for each meaning the sheet does not have
      ({"new": [en, ja, word class, concept]} in content/source/en/cNN-senses.json) and a Links row per sense. --e, --s and --r are the
      first free numbers of the live tabs (read the sheet just before: other batches add rows too). A word that already has an
      English row ("row": "E-0093") keeps it and only gains its card ID and place (and the meaning, where the row has none).
  python3 -I tools/ledger/en_batch.py verify plan.json English=read.json Senses=read.json Links=read.json
      Checks a read of the sheet (get_values, the planned ranges) against the plan.
      --first 52 plans only the cards from number 52 on (words added to a chapter later).
      --stretch plans the chapter's ⚡ stage (content/en/stretch/xNN.json, content/source/en/xNN-senses.json) and places its words
      at «En ChN (extension)», like the Malay ⚡ words (Sam, 29 Dec 2026: «Yes, both»).
  python3 -I tools/ledger/en_batch.py apply plan.json
      Adds the planned rows to the snapshots in content/ledger/ (sorted by ID, so batches from two branches merge).
"""
import argparse, csv, io, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEDGER = ROOT / 'content' / 'ledger'
FILES = {'English': 'english.csv', 'Senses': 'senses.csv', 'Links': 'links.csv'}
WHO = 'Claude (Sam asked)'
NOTE = ''


def read_csv(name):
    text = (LEDGER / FILES[name]).read_bytes().decode('utf-8')
    return list(csv.reader(io.StringIO(text, newline='')))


def write_csv(name, rows):
    out = io.StringIO(newline='')
    csv.writer(out, lineterminator='\r\n').writerows(rows)
    (LEDGER / FILES[name]).write_bytes(out.getvalue().encode('utf-8'))


def plan(a):
    n = f'{"x" if a.stretch else "c"}{a.chapter:02d}'
    pack = json.loads((ROOT / 'content' / 'en' / ('stretch' if a.stretch else 'kelas') / f'{n}.json').read_text('utf-8'))
    src = json.loads((ROOT / 'content' / 'source' / 'en' / f'{n}-senses.json').read_text('utf-8'))
    senses = {r[0]: r for r in read_csv('Senses')[1:]}
    english = {r[0]: r for r in read_csv('English')[1:]}
    out = {'English': [], 'Senses': [], 'Links': [], 'EnglishCells': []}
    e, s, r = a.e, a.s, a.r
    origin = 'Sam asked 29 Dec' if a.stretch else 'Sam asked 22 Dec' if a.chapter < 10 and a.first == 1 else 'Sam asked 24 Dec' if a.chapter < 20 else 'Sam asked 29 Dec'
    place = f'En Ch{a.chapter}' + (' (extension)' if a.stretch else '')
    course = f'Kata-Kata English course ch {a.chapter}' + (' (extension)' if a.stretch else '')
    for c in pack['cards'][a.first - 1:]:
        info = src[c['id']]
        assert info['word'] == c['text'], c['id']
        if info['row']:
            eid = info['row']
            old = english[eid]
            assert old[1].lower() == c['text'].lower(), (eid, old[1], c['text'])
            cell = {'id': eid, 'cards': ', '.join(x for x in [old[12], c['id']] if x), 'place': '; '.join(x for x in [old[13], place] if x), 'date': a.date, 'who': WHO}
            # A row with no meaning yet (a false-friend word) takes the card's.
            if not old[4].strip():
                cell |= {'en': c['meaning']['en'], 'ja': c['meaning']['ja']}
            out['EnglishCells'].append(cell)
            continue
        eid = f'E-{e:04d}'
        e += 1
        out['English'].append([eid, c['text'], c['pos'], c.get('guideword', ''), c['meaning']['en'], c['meaning']['ja'], c.get('variety', 'standard'), '', '', '', '', '', c['id'], place,
                               course, 'Draft', 'EVP check; JA native check', NOTE, a.date, WHO])
        for x in info['senses']:
            if isinstance(x, dict):
                sid, fit = f'S-{s:04d}', 'exact'
                s += 1
                en, ja, cls, con = x['new']
                out['Senses'].append([sid, en, ja, cls, con, '', '', 'pending', 'Draft', '', f'From {eid} ({origin}, Kata-Kata English course)', '', a.date, WHO])
            else:
                sid, _, fit = x.partition(':')
                fit = fit or 'exact'
                assert sid in senses and senses[sid][8] in ('Draft', 'Reviewed'), f'{c["id"]}: {sid} is not a live sense'
            out['Links'].append([f'R-{r:04d}', eid, '', 'sense', fit, sid, '', '', '', '', '', f'Kata-Kata {c["id"]}', 'Draft', '', a.date, WHO])
            r += 1
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    print({k: len(v) for k, v in out.items()}, f'next E-{e:04d} S-{s:04d} R-{r:04d}')


def verify(a):
    p = json.loads(Path(a.plan).read_text('utf-8'))
    bad = 0
    for arg in a.reads:
        tab, _, f = arg.partition('=')
        got = {}
        for row in json.loads(Path(f).read_text('utf-8'))['values']:
            if row:
                assert row[0] not in got, f'{tab}: {row[0]} twice'
                got[row[0]] = row
        for want in p[tab]:
            g = got.get(want[0], [])
            if g + [''] * (len(want) - len(g)) != want:
                bad += 1
                print(tab, want[0], 'differs:', g)
        print(tab, len(p[tab]), 'rows checked')
    sys.exit(1 if bad else 0)


def apply(a):
    p = json.loads(Path(a.plan).read_text('utf-8'))
    for tab in FILES:
        head, *body = read_csv(tab)
        rows = {r[0]: r for r in body}
        for r in p[tab]:
            assert r[0] not in rows, f'{tab}: {r[0]} is already in the snapshot'
            rows[r[0]] = r
        if tab == 'English':
            for c in p['EnglishCells']:
                r = rows[c['id']]
                r[12], r[13], r[18], r[19] = c['cards'], c['place'], c['date'], c['who']
                if 'en' in c:
                    r[4], r[5] = c['en'], c['ja']
        write_csv(tab, [head, *(rows[k] for k in sorted(rows, key=lambda k: (len(k), k)))])
        print(tab, len(rows))


ap = argparse.ArgumentParser()
sub = ap.add_subparsers(dest='cmd', required=True)
x = sub.add_parser('plan')
x.add_argument('chapter', type=int)
for k in 'esr':
    x.add_argument(f'--{k}', type=int, required=True)
x.add_argument('--date', required=True)
x.add_argument('--first', type=int, default=1)
x.add_argument('--stretch', action='store_true')
x.add_argument('--out', required=True)
x = sub.add_parser('verify')
x.add_argument('plan')
x.add_argument('reads', nargs='+')
x = sub.add_parser('apply')
x.add_argument('plan')
a = ap.parse_args()
{'plan': plan, 'verify': verify, 'apply': apply}[a.cmd](a)
