#!/usr/bin/env node
// Content CI (spec 11.4): schema check, stage-aware affix guard, link check.
// Run: npm run content:check
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { runAffixGuard } from './affix-guard.mjs';
import { isExtensionPlace, loadLedger, placedChapter, ruleProblems } from './stage-rules.mjs';
import { checkGuru } from './guru-check.mjs';
import { checkConcepts } from './concepts-check.mjs';
import { docProblems } from './concepts-doc.mjs';
import { checkVisuals } from './visuals-check.mjs';
import { jaSupport } from './ja-support.mjs';
import { malayCourse } from './ms-course-check.mjs';
import { courseProblems, courses, loadCourse } from './course-check.mjs';
import { checkStories } from './cerita-check.mjs';
import { checkGames } from './games-check.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const contentDir = join(root, 'content', 'ms');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : [];
  });
}

const schema = JSON.parse(readFileSync(join(root, 'content', 'schema', 'pack.schema.json'), 'utf8'));
const validate = new Ajv({ allErrors: true }).compile(schema);

const errors = [];
const packs = [];
// The drill and teacher page of a chapter from Stage 3 on (latihan/, guru/) are not packs: tools/ms-course-check.mjs reads them.
for (const file of walk(contentDir).filter((f) => !/[\\/](latihan|guru)[\\/]c\d\d\.json$/.test(f))) {
  const rel = relative(root, file);
  let pack;
  try {
    pack = JSON.parse(readFileSync(file, 'utf8'));
  } catch (e) {
    errors.push(`${rel}: invalid JSON (${e.message})`);
    continue;
  }
  if (!validate(pack)) {
    for (const err of validate.errors) errors.push(`${rel}: schema ${err.instancePath || '/'} ${err.message}`);
    continue;
  }
  packs.push({ ...pack, _file: rel });
}

// A pack has cards, except a Kelas review chapter (Stage 2, chapter 18): no vocabulary of its own, but Sedia Kelas
// review cards, frames and a scenario.
for (const p of packs) {
  if (p.cards.length) continue;
  const review = p.kind === 'kelas' && p.sedia_kelas?.cards?.length && p.frames?.length && p.scenario?.lines?.length;
  // ⚡ 18 (Build B2, Sam 17 Nov 2026): the review chapter's ⚡ stage has no new words, only harder frames and a longer dialogue.
  const stretchReview = p.kind === 'stretch' && p.chapter === 18 && p.frames?.length && p.scenario?.lines?.length;
  if (!review && !stretchReview) errors.push(`${p._file}: no cards (only a Kelas review chapter or ⚡ 18 may have none)`);
}

// IDs unique across all packs
const cardById = new Map();
const sceneIds = new Set();
for (const p of packs) {
  sceneIds.add(`${p.kind}-${p.id}`);
  for (const c of p.cards) {
    if (cardById.has(c.id)) errors.push(`${p._file}: duplicate card id ${c.id}`);
    cardById.set(c.id, { ...c, _pack: p });
  }
}

// Link check
for (const p of packs) {
  for (const c of p.cards) {
    if (!c.links.some((l) => l.type === 'babak')) errors.push(`${p._file}: ${c.id} has no scene (babak) link`);
    if (!sceneIds.has(c.scene)) errors.push(`${p._file}: ${c.id} scene "${c.scene}" does not exist`);
    for (const l of c.links) {
      if (!l.target) continue;
      if (l.type === 'babak') {
        if (!sceneIds.has(l.target)) errors.push(`${p._file}: ${c.id} links to missing scene ${l.target}`);
        continue;
      }
      const t = cardById.get(l.target);
      if (!t) {
        errors.push(`${p._file}: ${c.id} links to missing card ${l.target}`);
        continue;
      }
      if (l.type === 'pasangan' && t.chapter > c.chapter)
        errors.push(`${p._file}: pair ${c.id} -> ${l.target} points to a later chapter (${t.chapter} > ${c.chapter})`);
    }
  }
  if (p.sedia_kelas) {
    const frameIds = new Set((p.frames ?? []).map((f) => f.id));
    for (const id of p.sedia_kelas.cards) if (!cardById.has(id)) errors.push(`${p._file}: sedia_kelas card ${id} missing`);
    for (const id of p.sedia_kelas.frames) if (!frameIds.has(id)) errors.push(`${p._file}: sedia_kelas frame ${id} missing`);
    if (p.sedia_kelas.scene && !sceneIds.has(`dunia-${p.sedia_kelas.scene}`))
      errors.push(`${p._file}: sedia_kelas scene ${p.sedia_kelas.scene} missing`);
  }
}

// ⚡ packs (kind stretch): one per chapter, holding a card for every «ChN (extension)» ledger row and nothing else; decoys are
// never tiles of their sentence; a reply line has a line before it.
const ledger = loadLedger();
for (const x of packs.filter((p) => p.kind === 'stretch')) {
  if (x.id !== `x${String(x.chapter).padStart(2, '0')}`) errors.push(`${x._file}: a ⚡ pack of chapter ${x.chapter} must be x${String(x.chapter).padStart(2, '0')}`);
  if (!packs.some((p) => p.kind === 'kelas' && p.chapter === x.chapter)) errors.push(`${x._file}: no Kelas chapter ${x.chapter}`);
  const rows = ledger.filter((r) => isExtensionPlace(r['Kata-Kata place']) && placedChapter(r['Kata-Kata place']) === x.chapter && r['Review status'] !== 'Retired');
  const terms = new Set(x.cards.map((c) => c.term));
  for (const r of rows) if (!terms.has(r.Malay.trim())) errors.push(`${x._file}: ledger ${r.ID} «${r.Malay}» is Ch${x.chapter} (extension) but has no ⚡ card`);
  const want = new Set(rows.map((r) => r.Malay.trim()));
  for (const c of x.cards) {
    if (!want.has(c.term)) errors.push(`${x._file}: ${c.id} «${c.term}» has no Ch${x.chapter} (extension) ledger row`);
    if (c.scene !== `stretch-${x.id}`) errors.push(`${x._file}: ${c.id} scene must be stretch-${x.id}`);
  }
  for (const f of x.frames ?? []) for (const d of f.decoys ?? []) if (f.example.split(/\s+/).includes(d)) errors.push(`${x._file}: ${f.id} decoy «${d}» is a tile of the sentence`);
  (x.scenario?.lines ?? []).forEach((l, i) => {
    if (l.choices && (i === 0 || l.choices.length !== 2 || (l.choices_en ?? []).length !== 2)) errors.push(`${x._file}: ${l.id} needs a line before it, two choices and two choices_en`);
  });
}

// Rule data against the ledger (whole words match their ledger rows, ter- superlatives, malay-roots.json = lookalike_roots.sam_local)
for (const p of ruleProblems({ ledger })) errors.push(`rules: ${p}`);

// Affix guard (stage-aware: content/rules/stage-rules.json, each text checked at its own chapter)
const { flags, passes, findings } = runAffixGuard(packs);
for (const f of flags) errors.push(`affix guard: ${f.id} (${f.unit}, ${f.check}) "${f.word}" in "${f.text}": ${f.reason}`);

// Teacher material (content/guru/<lang>/cNN.json, Guru area in teacher mode): schema, links, block timings, the gapped conversation,
// and every Malay string at its chapter with every check blocking (tools/guru-check.mjs).
const guru = checkGuru(packs);
errors.push(...guru.errors.map((e) => `guru: ${e}`));

// The drills and teacher pages of the Malay chapters in the course format (content/ms/latihan, content/ms/guru).
const msCourse = malayCourse(packs);
errors.push(...msCourse.errors);

// Concept ladders (content/concepts/concepts.json): schema, and every Kata-Kata and Hanashishou pointer resolves (tools/concepts-check.mjs).
const conceptErrors = checkConcepts(packs);
errors.push(...conceptErrors.map((e) => `concepts: ${e}`));
if (!conceptErrors.length) errors.push(...docProblems().map((e) => `concepts: ${e}`));

// Reading pictures (content/visuals/bacaan.json, tools/visuals-check.mjs).
const visuals = checkVisuals();
errors.push(...visuals.errors.map((e) => `visuals: ${e}`));

// Japanese support text (content/source/ja-support.json, tools/ja-support.mjs). A pack that disagrees with the source is an error; a line
// or note with no Japanese yet is only counted below (the app shows its English).
const ja = jaSupport();
errors.push(...ja.behind.map((f) => `${f}: Japanese support text is not the one in content/source/ja-support.json, run npm run ja:support`));

// The other courses (content/en …): each with its own format and rules (tools/course-check.mjs).
const others = courses().map((l) => loadCourse(l));
for (const c of others) errors.push(...courseProblems(c));

// The stories (content/cerita, tools/cerita-check.mjs).
const stories = checkStories();
errors.push(...stories.errors);
// Kedai Tanaka and Jaring! (content/kedai, content/jaring, tools/games-check.mjs).
const games = checkGames();
errors.push(...games.errors);

const live = packs.filter((p) => p.status === 'live');
const liveCards = live.reduce((n, p) => n + p.cards.length, 0);
console.log(`content: ${packs.length} packs (${live.length} live, ${liveCards} live cards), ${cardById.size} cards total`);
console.log(`Malay course format: ${msCourse.drills.length} drill pack(s), ${msCourse.pages.length} teacher page(s), ${msCourse.segments} Malay segments checked`);
for (const c of others) console.log(`course ${c.lang}: ${c.packs.length} chapter(s), ${c.packs.reduce((n, p) => n + p.cards.length, 0)} cards, ${c.readings.length} reading(s), ${c.stretch.length} ⚡ stage(s)`);
console.log(`stories: ${Object.entries(stories.counts).map(([l, n]) => `${l} ${n}`).join(', ')}`);
console.log(`games: ${Object.entries(games.counts).map(([k, n]) => `${k} ${n}`).join(', ')}`);
const notBlocking = Object.entries(findings).map(([k, n]) => `${n} ${k}`).join(', ') || 'none';
console.log(
  `guru: ${guru.files.filter((f) => !f.stage).length} chapter file(s) and ${guru.files.filter((f) => f.stage).length} stage file(s), ${guru.files.reduce((n, f) => n + f.segments, 0)} Malay segments checked`,
);
console.log(`visuals: ${visuals.ready} of ${visuals.total} reading picture(s) ready`);
const jaGaps = [...ja.missing, ...ja.stale];
console.log(`Japanese support text: ${jaGaps.length ? `${jaGaps.length} line(s) or note(s) still show English (${jaGaps.slice(0, 8).join(', ')}${jaGaps.length > 8 ? ', …' : ''}): add them to content/source/ja-support.json` : 'every dialogue line, wrong reply and card note has it'}`);
console.log(`affix guard: ${flags.length} flags, ${passes.length} derivations checked; Stage 1 findings that do not block: ${notBlocking}`);
if (errors.length) {
  console.error(errors.map((e) => `  ✗ ${e}`).join('\n'));
  console.error(`content check failed: ${errors.length} problem(s)`);
  process.exit(1);
}
console.log('content check passed');
