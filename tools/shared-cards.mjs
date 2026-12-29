#!/usr/bin/env node
// content/bridge/shared-cards.json: the Dunia and Jambatan words that a Malay chapter from 19 on teaches (scene card -> chapter card), worked out
// from the packs the way content.ts builds its aliases. src/core/state.ts reads it; tests/unit/core.test.ts checks it against content.alias.
// `node tools/shared-cards.mjs` (npm run cards:shared) rewrites it after a Malay chapter is added or a scene changes.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const files = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? files(join(d, f)) : f.endsWith('.json') ? [join(d, f)] : []));
const norm = (t) => t.toLowerCase().replace(/[.!?,]/g, '').trim();
const byTerm = new Map();
for (const p of files('content/ms/kelas').map(json).sort((a, b) => a.chapter - b.chapter)) for (const c of p.cards) byTerm.set(norm(c.term), c.id);
const out = {};
for (const dir of ['content/ms/dunia', 'content/ms/jambatan'])
  for (const p of files(dir).map(json))
    if (p.kind === 'dunia' && p.status === 'live')
      for (const c of p.cards) {
        const to = byTerm.get(norm(c.term));
        if (to && Number(/^ms-c(\d\d)-/.exec(to)[1]) > 18) out[c.id] = to;
      }
const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })));
writeFileSync('content/bridge/shared-cards.json', JSON.stringify(sorted, null, 2) + '\n');
console.log(`wrote content/bridge/shared-cards.json: ${Object.keys(sorted).length} cards`);
