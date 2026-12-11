#!/usr/bin/env node
// The multilingual ledger check, part of `npm run content:check`: the tab snapshots in content/ledger/ (headers, IDs, statuses,
// merges), every link (type, fit, both ends) and every live word with a sense; and that content/ledger/shared-meanings.json is the
// index those tabs give for the live cards. `node tools/ledger-links-check.mjs --write` (npm run ledger:shared) rewrites it.
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, SHARED_FILE, linkProblems, loadTabs, sharedJson, sharedMeanings } from './ledger/multilingual.mjs';

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
}

export function liveCardIds(root = ROOT) {
  const ids = new Set();
  for (const f of walk(join(root, 'content', 'ms'))) {
    const p = JSON.parse(readFileSync(f, 'utf8'));
    if (p.status === 'live') for (const c of p.cards ?? []) ids.add(c.id);
  }
  return ids;
}

const tabs = loadTabs();
const problems = linkProblems(tabs);
const want = sharedJson(sharedMeanings(tabs, liveCardIds()));
if (process.argv.includes('--write')) {
  writeFileSync(SHARED_FILE, want);
  console.log(`wrote content/ledger/shared-meanings.json`);
} else if (!existsSync(SHARED_FILE) || readFileSync(SHARED_FILE, 'utf8') !== want)
  problems.push('content/ledger/shared-meanings.json is out of date: run npm run ledger:shared');
const n = (k) => tabs[k].rows.length;
console.log(`ledger links: ${n('senses')} senses, ${n('english')} English, ${n('japanese')} Japanese, ${n('links')} links checked`);
if (problems.length) {
  console.error(problems.map((e) => `  ✗ ${e}`).join('\n'));
  console.error(`ledger links check failed: ${problems.length} problem(s)`);
  process.exit(1);
}
