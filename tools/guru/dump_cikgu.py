"""Dump one Cikgu Sensai unit (and its chapter's fast-course pack) as raw JSON: the starting material for a Guru port.

Usage (Cikgu Sensai checked out read-only at main 53c89c9, e.g. ../cikgu-sensai):
    python3 tools/guru/dump_cikgu.py ../cikgu-sensai ms_c02a [--fast 2] > <scratch>/c02a.json

It imports Cikgu Sensai's own suite modules from that checkout (its ledger copy fills the vocabulary lines), so run it on a
checkout you trust, never on a modified one. The output is Cikgu Sensai's component list unchanged (slug, type, block,
minutes, grammar, patterns, explain, sections, key, tests). It is NOT Guru JSON: restructure it by hand into
content/guru/ms/cNN.json as docs/guru-template.md describes. Do not commit the dump.
"""
import json
import sys
from pathlib import Path


def main() -> None:
    args = sys.argv[1:]
    if len(args) < 2:
        sys.exit(__doc__)
    cikgu = Path(args[0]).resolve()
    module = args[1]
    fast = int(args[args.index('--fast') + 1]) if '--fast' in args else None
    sys.path.insert(0, str(cikgu))
    import importlib

    suite = importlib.import_module('suite')
    ledger = suite.Ledger()
    unit = importlib.import_module(f'suite.{module}').UNIT
    out = {
        'cikgu_module': module,
        'unit': {k: v for k, v in unit.items() if k != 'components'},
        'components': unit['components'](ledger),
    }
    if fast is not None:
        fastmod = importlib.import_module('suite.fast')
        packs = fastmod.PACKS + getattr(fastmod, 'STAGE2_PACKS', [])  # chapters 10 to 18 are in STAGE2_PACKS
        pack = next(p for p in packs if p['chapter_id'] == f'ms-c{fast:02d}')
        out['fast'] = {k: v for k, v in pack.items() if k != 'components'} | {'components': pack['components'](ledger)}
    grammar = [g for g in suite.GRAMMAR if g['chapter_id'] == out['unit']['chapter_id']]
    out['grammar_points'] = grammar
    json.dump(out, sys.stdout, ensure_ascii=False, indent=1, default=str)
    sys.stdout.write('\n')


if __name__ == '__main__':
    main()
