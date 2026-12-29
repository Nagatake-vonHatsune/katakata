#!/usr/bin/env python3
"""The shared word sheet rows of a Malay chapter from Stage 3 on (Sam, 24 Dec 2026: «Ok go ahead» to a trial chapter 19 and its words;
29 Dec 2026: «you may now resume everything full speed with my authorisation», chapters 20 to 36).

  python3 -I tools/ledger/ms_batch.py plan 19 --l 2464 --s 3277 --r 4976 --date 2026-12-24 --en en-plan.json --out plan.json
      One Ledger row per card of content/ms/kelas/cNN.json, a Links row per meaning and a Senses row for each meaning the sheet does not
      have. The meanings are in content/source/ms/cNN-senses.json: «S-1862», «new:gloss/ja/class», or «en:agent» (the meaning of the English
      card «agent» of the same chapter, so both words share it; «en12:…» is a card of chapter 12). --l, --s and --r are the first free
      numbers of the live tabs after the English plan of the same chapter (--en). A word that already has a row keeps it, meanings and
      all, and only gains its card ID and its place («Ch19; Jambatan · …»), and its affix tag and root where the row has none.
  python3 -I tools/ledger/ms_batch.py apply plan.json
      Adds the planned rows to the snapshots in content/ledger/.
"""
import argparse, csv, io, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
FILES = {'Ledger': 'malay-ledger.csv', 'Senses': 'senses.csv', 'Links': 'links.csv'}
WHO = 'Claude (Sam asked)'


def asked(chapter):
    if chapter == 19:
        return '24 Dec', 'Sam 24 Dec: «Ok go ahead» (trial chapter 19, Malay and English).'
    return '29 Dec', 'Sam 29 Dec: «you may now resume everything full speed with my authorisation» (chapters 20 to 36).'


def read_csv(name):
    return list(csv.reader(io.StringIO((ROOT / 'content' / 'ledger' / name).read_bytes().decode('utf-8'), newline='')))


def plan(a):
    n = f'c{a.chapter:02d}'
    load = lambda p: json.loads((ROOT / 'content' / p).read_text('utf-8'))
    pack, src = load(f'ms/kelas/{n}.json'), load(f'source/ms/{n}-senses.json')
    ledger = {r[0]: r for r in read_csv('malay-ledger.csv')[1:]}
    senses = {r[0]: r for r in read_csv('senses.csv')[1:]}
    links = [r for r in read_csv('links.csv')[1:] if r[3] == 'sense' and r[12] != 'Retired']
    english = read_csv('english.csv')[1:]
    en_plan = json.loads(Path(a.en).read_text('utf-8')) if a.en else {'English': [], 'Links': [], 'EnglishCells': []}

    def sense_of_en(word, chapter):
        card = next(c['id'] for c in load(f'en/kelas/c{chapter:02d}.json')['cards'] if c['text'] == word)
        ids = [r[0] for r in [*en_plan['English'], *english] if card in r[12].split(', ')] + [c['id'] for c in en_plan['EnglishCells'] if card in c['cards'].split(', ')]
        return next(r[5] for r in [*en_plan['Links'], *links] if r[1] == ids[0])

    out = {'Ledger': [], 'Senses': [], 'Links': [], 'LedgerCells': []}
    l, s, r = a.l, a.s, a.r
    for c in pack['cards']:
        info = src[c['id']]
        assert info['word'] == c['term'], c['id']
        if info['row']:
            old = ledger[info['row']]
            assert old[1] == c['term'] and [old[2], old[3]] == [c['gloss_en'], c['gloss_ja']], (info['row'], c['term'])
            place = f'{old[10]}; Ch{a.chapter}' if re.match(r'Ch\d', old[10]) else '; '.join(x for x in [f'Ch{a.chapter}', old[10]] if x)
            out['LedgerCells'].append({'id': old[0], 'cards': ', '.join(x for x in [old[9], c['id']] if x), 'place': place, 'tag': old[5] or c['affix_tag'], 'root': old[6] or info.get('root', ''), 'date': a.date, 'who': WHO})
            continue
        lid = f'L-{l:04d}'
        l += 1
        # A title with a capital is another word («Datuk» the title, «datuk» a grandfather).
        same = [x[0] for x in ledger.values() if x[1].strip().lower() == c['term'].lower() and x[15] != 'Retired' and not (x[4] == 'title' and x[1].strip() != c['term'])]
        assert not same, f'{c["term"]} already has {same}'
        out['Ledger'].append([lid, c['term'], c['gloss_en'], c['gloss_ja'], c['pos'], c['affix_tag'], info.get('root', ''), 'Not yet checked', '', c['id'], f'Ch{a.chapter}', '', '', '',
                              f'Kata-Kata chapter {a.chapter} (Stage 3)', 'Draft', 'KD4 check', asked(a.chapter)[1], a.date, WHO])
        for x in re.split(r',(?=en\d*:|S-|new:)', info['sense']):
            m = re.match(r'en(\d*):(.+)', x)
            if m:
                sid = sense_of_en(m[2], int(m[1] or a.chapter))
            elif x.startswith('new:'):
                sid = f'S-{s:04d}'
                s += 1
                en, ja, cls = x[4:].split('/')
                out['Senses'].append([sid, en, ja, cls, '', '', '', 'pending', 'Draft', '', f'From {lid} (Sam asked {asked(a.chapter)[0]}, Kata-Kata chapter {a.chapter})', '', a.date, WHO])
            else:
                sid = x
                assert senses[sid][8] in ('Draft', 'Reviewed'), sid
            out['Links'].append([f'R-{r:04d}', lid, '', 'sense', 'exact', sid, '', '', '', '', '', f'Kata-Kata {c["id"]}', 'Draft', '', a.date, WHO])
            r += 1
    Path(a.out).write_text(json.dumps(out, ensure_ascii=False, indent=1), 'utf-8')
    print({k: len(v) for k, v in out.items()}, f'next L-{l:04d} S-{s:04d} R-{r:04d}')


def apply(a):
    p = json.loads(Path(a.plan).read_text('utf-8'))
    for tab, name in FILES.items():
        head, *body = read_csv(name)
        rows = {r[0]: r for r in body}
        for r in p[tab]:
            assert r[0] not in rows, f'{tab}: {r[0]} is already in the snapshot'
            rows[r[0]] = r
        if tab == 'Ledger':
            for c in p['LedgerCells']:
                r = rows[c['id']]
                r[9], r[10], r[18], r[19] = c['cards'], c['place'], c['date'], c['who']
                r[5], r[6] = c.get('tag', r[5]), c.get('root', r[6])
        out = io.StringIO(newline='')
        csv.writer(out, lineterminator='\r\n').writerows([head, *(rows[k] for k in sorted(rows, key=lambda k: (len(k), k)))])
        (ROOT / 'content' / 'ledger' / name).write_bytes(out.getvalue().encode('utf-8'))
        print(tab, len(rows))


ap = argparse.ArgumentParser()
sub = ap.add_subparsers(dest='cmd', required=True)
x = sub.add_parser('plan')
x.add_argument('chapter', type=int)
for k in 'lsr':
    x.add_argument(f'--{k}', type=int, required=True)
x.add_argument('--date', required=True)
x.add_argument('--en')
x.add_argument('--out', required=True)
x = sub.add_parser('apply')
x.add_argument('plan')
a = ap.parse_args()
{'plan': plan, 'apply': apply}[a.cmd](a)
