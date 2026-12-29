#!/usr/bin/env node
// The multilingual ledger check, part of `npm run content:check`: the tab snapshots in content/ledger/ (headers, IDs, statuses,
// merges), every link (type, fit, both ends), every live word with a sense, every card's gloss taken from its ledger row; and that content/ledger/shared-meanings.json is the
// index those tabs give for the live cards. `node tools/ledger-links-check.mjs --write` (npm run ledger:shared) rewrites it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { courseRowProblems, courses, loadCourse } from './course-check.mjs';
import { SHARED_FILE, cardGlossProblems, liveCards, linkProblems, loadTabs, sharedJson, sharedMeanings } from './ledger/multilingual.mjs';

const tabs = loadTabs();
const problems = [...linkProblems(tabs), ...cardGlossProblems(tabs, liveCards())];
// The other courses: every card on a row of its language's own tab, its meaning taken from that row.
const TAB = { en: ['english', 'English'], ja: ['japanese', 'Japanese'] };
for (const lang of courses()) {
  const c = loadCourse(lang);
  const [tab, form] = TAB[lang];
  problems.push(...courseRowProblems(c, tabs[tab].rows, form));
  problems.push(...cardGlossProblems(tabs, [...c.packs, ...c.stretch].flatMap((p) => p.cards.map((x) => ({ id: x.id, gloss_en: x.meaning.en, gloss_ja: x.meaning.ja, gloss_ms: x.meaning.ms }))), tab));
}
const want = sharedJson(sharedMeanings(tabs, new Set(liveCards().map((c) => c.id))));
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
