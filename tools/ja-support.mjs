#!/usr/bin/env node
// Japanese support text for dialogue lines and card notes (Sam, 22 Dec 2026).
//
//   npm run ja:support            put content/source/ja-support.json into the live packs
//   node tools/ja-support.mjs     check only: what is missing or out of date (content:check prints the same)
//
// The Japanese is written once in content/source/ja-support.json, beside the text it was written for:
//   lines  {"<line id>": {"ms", "ja", "choices"?: [Malay wrong replies], "choices_ja"?: [...]}}
//   notes  {"<card id>": {"en", "ja"}}
// A pack takes the Japanese only while its own Malay line (or English note) still reads the same, so an edited line falls back to
// English instead of showing the wrong Japanese. Run it again after tools/import_vocab_bank.py or tools/build_stretch.py, which
// rewrite the packs. Notes with a Japanese version of their own (import-overrides.json «kelas_note_ja», a ⚡ source note) are not
// in the file, and the Jambatan notes are made by tools/bridge_note_ja.py. All of it is a draft until a native speaker has read it.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
const same = (a, b) => JSON.stringify(a ?? []) === JSON.stringify(b ?? []);

/** Puts the Japanese into one pack (changes it). Returns what is missing or stale. */
export function applyJa(pack, src) {
  const missing = [];
  const stale = [];
  pack.cards = pack.cards.map((c) => {
    const s = src.notes[c.id];
    if (!s) {
      if (c.note && !c.note_ja) missing.push(c.id);
      return c;
    }
    const { note_ja, ...rest } = c;
    if (s.en !== c.note) {
      stale.push(c.id);
      return rest;
    }
    // next to the note it belongs to
    return Object.fromEntries(Object.entries(rest).flatMap(([k, v]) => (k === 'note' ? [[k, v], ['note_ja', s.ja]] : [[k, v]])));
  });
  if (pack.scenario?.lines)
    pack.scenario.lines = pack.scenario.lines.map((l) => {
      const s = src.lines[l.id];
      const { ja, choices_ja, ...rest } = l;
      if (!s) {
        missing.push(l.id);
        return rest;
      }
      if (s.ms !== l.ms || !same(s.choices, l.choices) || (l.choices?.length ?? 0) !== (s.choices_ja?.length ?? 0)) {
        stale.push(l.id);
        return rest;
      }
      return Object.fromEntries(
        Object.entries(rest).flatMap(([k, v]) => (k === 'en' ? [[k, v], ['ja', s.ja]] : k === 'choices_en' ? [[k, v], ['choices_ja', s.choices_ja]] : [[k, v]])),
      );
    });
  return { missing, stale };
}

/** Every pack against the source. `write` saves the packs; otherwise `behind` lists the packs that would change. */
export function jaSupport({ write = false } = {}) {
  const src = JSON.parse(readFileSync(join(root, 'content/source/ja-support.json'), 'utf8'));
  const missing = [];
  const stale = [];
  const behind = [];
  const ids = new Set();
  for (const file of walk(join(root, 'content/ms')).filter((f) => !/[\\/](latihan|guru)[\\/]c\d\d\.json$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    const pack = JSON.parse(text);
    for (const x of [...pack.cards, ...(pack.scenario?.lines ?? [])]) ids.add(x.id);
    const r = applyJa(pack, src);
    missing.push(...r.missing);
    stale.push(...r.stale);
    const out = JSON.stringify(pack, null, 2) + '\n';
    if (out === text) continue;
    if (write) writeFileSync(file, out);
    else behind.push(relative(root, file));
  }
  const gone = [...Object.keys(src.lines), ...Object.keys(src.notes)].filter((id) => !ids.has(id));
  return { missing, stale, behind, gone };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const write = process.argv.includes('--write');
  const r = jaSupport({ write });
  const show = (label, ids) => ids.length && console.log(`${label}: ${ids.length} (${ids.slice(0, 12).join(', ')}${ids.length > 12 ? ', …' : ''})`);
  show('no Japanese yet (English is shown)', r.missing);
  show('Japanese out of date, the line or note has changed', r.stale);
  show('in ja-support.json but in no pack', r.gone);
  show('packs to refresh with npm run ja:support', r.behind);
  if (!r.missing.length && !r.stale.length && !r.behind.length) console.log('Japanese support text: every dialogue line, wrong reply and card note has it');
}
