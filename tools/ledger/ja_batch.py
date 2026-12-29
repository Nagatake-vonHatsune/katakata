#!/usr/bin/env python3
"""The shared word sheet rows of Japanese course chapters (Sam, 23 Dec 2026: «Proceed to address the gaps»). The sister of en_batch.py.

  python3 -I tools/ledger/ja_batch.py plan N [N …] --j 407 --s 2996 --r 3980 --date 2026-12-23 --out plan.json
      One Japanese row per card of content/ja/kelas/cNN.json, a Senses row for each meaning the sheet does not have
      ({"new": [en, ja, word class, concept]} in content/source/ja/cNN-senses.json) and a Links row per sense. --j, --s and --r are the
      first free numbers of the live tabs (read the sheet just before: other batches add rows too). A word that already has a
      Japanese row keeps it ("row": "J-0116") and gains its card ID, place and meanings.
      --first 8:52 9:53 plans only the cards from those numbers on (words added to a chapter later).
      --stretch plans the chapters' ⚡ stages (content/ja/stretch/xNN.json, content/source/ja/xNN-senses.json) and places their words
      at «Ja ChN (extension)», like the Malay and English ⚡ words (Sam, 29 Dec 2026: «Yes, both»).
  python3 -I tools/ledger/ja_batch.py paste plan.json Japanese|Senses|Links
      The planned rows as tab-separated text, for a paste into the sheet.
  python3 -I tools/ledger/ja_batch.py verify plan.json Japanese=read.json Senses=read.json Links=read.json
      Checks a read of the sheet (get_values, the planned ranges) against the plan.
  python3 -I tools/ledger/ja_batch.py apply plan.json
      Adds the planned rows to the snapshots in content/ledger/ (sorted by ID, so batches from two branches merge).
"""
import argparse, csv, io, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEDGER = ROOT / 'content' / 'ledger'
FILES = {'Japanese': 'japanese.csv', 'Senses': 'senses.csv', 'Links': 'links.csv'}
WHO = 'Claude (Sam asked)'
RUBY = re.compile(r'\{([^{}|]+)\|([^{}|]+)\}')


def base(t):
    """The word as it is written, without readings, spaces and tile cuts."""
    return re.sub(r'[ ‿]', '', RUBY.sub(r'\1', t))


def reading(t):
    """The word in hiragana (the sheet's Reading column; a katakana word is read in hiragana too)."""
    k = re.sub(r'[ ‿]', '', RUBY.sub(r'\2', t))
    return ''.join(chr(ord(c) - 0x60) if 'ァ' <= c <= 'ヶ' else c for c in k)


def read_csv(name):
    text = (LEDGER / FILES[name]).read_bytes().decode('utf-8')
    return list(csv.reader(io.StringIO(text, newline='')))


def write_csv(name, rows):
    out = io.StringIO(newline='')
    csv.writer(out, lineterminator='\r\n').writerows(rows)
    (LEDGER / FILES[name]).write_bytes(out.getvalue().encode('utf-8'))


def plan(a):
    senses = {r[0]: r for r in read_csv('Senses')[1:]}
    head, *body = read_csv('Japanese')
    old = {r[0]: r + [''] * (20 - len(r)) for r in body}
    out = {'Japanese': [], 'Senses': [], 'Links': [], 'JapaneseCells': []}
    j, s, r = a.j, a.s, a.r
    made = {}
    for chapter in a.chapters:
        n = f'{"x" if a.stretch else "c"}{chapter:02d}'
        pack = json.loads((ROOT / 'content' / 'ja' / ('stretch' if a.stretch else 'kelas') / f'{n}.json').read_text('utf-8'))
        src = json.loads((ROOT / 'content' / 'source' / 'ja' / f'{n}-senses.json').read_text('utf-8'))
        ext = ' (extension)' if a.stretch else ''
        place = f'Ja Ch{chapter}{ext}'
        for c in pack['cards'][dict(a.first).get(chapter, 1) - 1:]:
            info = src[c['id']]
            word = base(c['text'])
            assert info['word'] == word, c['id']
            if info.get('row'):
                jid = info['row']
                assert old[jid][1] == word, (jid, old[jid][1], word)
                cell = {'id': jid, 'cards': c['id'], 'place': place, 'en': c['meaning']['en'], 'ms': c['meaning']['ms'], 'date': a.date, 'who': WHO}
                if not old[jid][2]:
                    cell['reading'] = reading(c['text'])  # the seed left some readings to add
                out['JapaneseCells'].append(cell)
            else:
                jid = f'J-{j:04d}'
                j += 1
                out['Japanese'].append([jid, word, reading(c['text']), c['pos'], '', '', '', '', '', f'Kata-Kata Japanese course ch {chapter}{ext}', 'pending', 'Draft',
                                        'JA native check; MS native check', '', a.date, WHO, c['meaning']['en'], c['meaning']['ms'], c['id'], place])
            for x in info['senses']:
                if isinstance(x, dict):
                    sid, fit = f'S-{s:04d}', 'exact'
                    s += 1
                    en, ja, cls, con = x['new']
                    made[sid] = 1
                    out['Senses'].append([sid, en, ja, cls, con, '', '', 'pending', 'Draft', '', f'From {jid} (Kata-Kata Japanese course)', '', a.date, WHO])
                else:
                    sid, _, fit = x.partition(':')
                    fit = fit or 'exact'
                    assert sid in senses and senses[sid][8] in ('Draft', 'Reviewed'), f'{c["id"]}: {sid} is not a live sense'
                out['Links'].append([f'R-{r:04d}', jid, '', 'sense', fit, sid, '', '', '', '', '', f'Kata-Kata {c["id"]}', 'Draft', '', a.date, WHO])
                r += 1
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    print({k: len(v) for k, v in out.items()}, f'next J-{j:04d} S-{s:04d} R-{r:04d}')


def paste(a):
    p = json.loads(Path(a.plan).read_text('utf-8'))
    for row in p[a.tab]:
        assert not any('\t' in x or '\n' in x for x in row), row
        print('\t'.join(row))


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
        if tab == 'Japanese' and len(head) == 16:
            head += ['Meaning (EN)', 'Meaning (MS)', 'Kata-Kata (card IDs)', 'Kata-Kata place']
            body = [r + [''] * 4 for r in body]
        rows = {r[0]: r for r in body}
        for r in p[tab]:
            assert r[0] not in rows, f'{tab}: {r[0]} is already in the snapshot'
            rows[r[0]] = r
        if tab == 'Japanese':
            for c in p['JapaneseCells']:
                r = rows[c['id']]
                r[14], r[15], r[16], r[17] = c['date'], c['who'], c['en'], c['ms']
                if c.get('reading'):
                    r[2], r[12] = c['reading'], r[12].replace('Reading to add', '').strip('; ')
                r[18] = ', '.join(x for x in [r[18], c['cards']] if x)
                r[19] = '; '.join(x for x in [r[19], c['place']] if x)
        write_csv(tab, [head, *(rows[k] for k in sorted(rows, key=lambda k: (len(k), k)))])
        print(tab, len(rows))


ap = argparse.ArgumentParser()
sub = ap.add_subparsers(dest='cmd', required=True)
x = sub.add_parser('plan')
x.add_argument('chapters', type=int, nargs='+')
for k in 'jsr':
    x.add_argument(f'--{k}', type=int, required=True)
x.add_argument('--date', required=True)
x.add_argument('--first', type=lambda v: tuple(map(int, v.split(':'))), nargs='+', default=[])
x.add_argument('--stretch', action='store_true')
x.add_argument('--out', required=True)
x = sub.add_parser('paste')
x.add_argument('plan')
x.add_argument('tab', choices=FILES)
x = sub.add_parser('verify')
x.add_argument('plan')
x.add_argument('reads', nargs='+')
x = sub.add_parser('apply')
x.add_argument('plan')
a = ap.parse_args()
{'plan': plan, 'paste': paste, 'verify': verify, 'apply': apply}[a.cmd](a)
