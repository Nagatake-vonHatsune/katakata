#!/usr/bin/env node
// Builds content/concepts/hanashishou-index.json: what exists in Hanashishou, pinned to one commit, so the concept
// ladders' Hanashishou pointers (focus, lesson, talk, email, ep, fw, lf) can be checked without a checkout.
//
//   npm run concepts:index                      (Hanashishou at ../hanashishou)
//   node tools/hanashishou-index.mjs <path>     (any checkout)
//
// The pin works like the Jambatan importer's: the file records the full commit of the checkout it was read from, and the
// tool refuses a checkout with local changes (the index must describe a commit, not a working tree). A second run on the
// same commit gives the same bytes. Re-run it when Hanashishou moves; a changed index shows in the PR diff.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
export const INDEX_PATH = join(root, 'content', 'concepts', 'hanashishou-index.json');
export const SETS_PATH = join(root, 'content', 'concepts', 'hanashishou-sets.json');
export const INDEX_SCHEMA = 'katakata.hanashishou-index/1';

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const sortObj = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
const bandsOf = (items) => [...new Set(items.map((i) => i.band).filter((b) => Number.isInteger(b)))].sort((a, b) => a - b);

/** Hanashishou's grammar packs: English in content/focus, Malay and Japanese in content/focus/targets/<language>. */
function grammarPacks(hana) {
  return [['en', []], ['ms', ['targets', 'ms']], ['ja', ['targets', 'ja']]].flatMap(([lang, rel]) => {
    const dir = join(hana, 'content', 'focus', ...rel);
    return readdirSync(dir)
      .filter((n) => n.endsWith('.json'))
      .sort()
      .map((n) => ({ lang, id: n.slice(0, -5), pack: readJson(join(dir, n)) }))
      .filter(({ pack }) => pack.topics && Array.isArray(pack.items));
  });
}

/** The names a ladder line shows for a grammar pack and its topics, in the three interface languages (content/concepts/hanashishou-sets.json). */
export function buildSets(hana) {
  const names = ({ en, ja, ms }) => ({ en, ja, ms });
  return Object.fromEntries(
    grammarPacks(hana).map(({ id, pack }) => [id, { title: names(pack.title), topics: Object.fromEntries(Object.entries(pack.topics).map(([t, x]) => [t, names(x)])) }]),
  );
}

export function buildIndex(hana) {
  const git = (...args) => execFileSync('git', ['-C', hana, ...args], { encoding: 'utf8' }).trim();
  const commit = git('rev-parse', 'HEAD');
  if (git('status', '--porcelain', '--untracked-files=no')) throw new Error(`${hana} has local changes: the index must describe a commit`);

  // Focus: the grammar packs of each learnt language (items carry topic and band; the Malay and Japanese ones since 24 Dec 2026) plus the
  // English talk cards and emails (band only). `lang` is the language a pack practises.
  const focus = {};
  for (const { lang, id, pack } of grammarPacks(hana)) {
    const topics = Object.fromEntries(Object.keys(pack.topics).map((t) => [t, bandsOf(pack.items.filter((i) => i.topic === t))]));
    focus[id] = { lang, bands: bandsOf(pack.items), topics };
  }
  const talk = readJson(join(hana, 'content', 'focus', 'talk.json')).cards;
  const emails = readJson(join(hana, 'content', 'focus', 'emails.json')).emails;
  focus.talk = { lang: 'en', bands: bandsOf(talk), topics: {} };
  focus.emails = { lang: 'en', bands: bandsOf(emails), topics: {} };

  // Lessons: the bands of their steps.
  const lessons = {};
  const lessonDir = join(hana, 'content', 'focus', 'lessons');
  for (const f of readdirSync(lessonDir).filter((n) => n.endsWith('.json'))) {
    const l = readJson(join(lessonDir, f));
    lessons[l.id] = bandsOf(l.stages.flatMap((s) => s.steps));
  }

  // Episodes: every pack's chapters list them; the Malay course file gives the Kata-Kata chapter that unlocks one.
  const episodes = {};
  const packsDir = join(hana, 'content', 'packs');
  for (const pack of readdirSync(packsDir).sort()) {
    const dir = join(packsDir, pack);
    if (!existsSync(join(dir, 'pack.json'))) continue;
    const course = existsSync(join(dir, 'targets', 'ms', 'course.json')) ? readJson(join(dir, 'targets', 'ms', 'course.json')) : {};
    const eps = {};
    for (const ch of readJson(join(dir, 'pack.json')).chapters) {
      for (const e of ch.episodes) {
        const c = course[e.id] ?? {};
        eps[e.id] = { ms_chapter: c.chapter ?? null, planned_chapter: c.plannedChapter ?? null };
      }
    }
    episodes[pack] = sortObj(eps);
  }

  // Ladder features per target language: how many ladder rungs carry each feature, by band. The English ladders are
  // content/packs/<pack>/ladders.json, the Malay ones content/packs/<pack>/targets/ms/ladders.json.
  const ladder_features = {};
  for (const [lang, rel] of [['en', ['ladders.json']], ['ms', ['targets', 'ms', 'ladders.json']]]) {
    const counts = {};
    for (const pack of Object.keys(episodes)) {
      const file = join(packsDir, pack, ...rel);
      if (!existsSync(file)) continue;
      for (const ladder of Object.values(readJson(file))) {
        for (const [band, rung] of Object.entries(ladder)) {
          for (const feature of rung.features ?? []) {
            counts[feature] ??= {};
            counts[feature][band] = (counts[feature][band] ?? 0) + 1;
          }
        }
      }
    }
    ladder_features[lang] = sortObj(Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, sortObj(v)])));
  }

  return {
    schema: INDEX_SCHEMA,
    source: `hanashishou@${commit}`,
    commit,
    note: 'Generated by tools/hanashishou-index.mjs (npm run concepts:index). Do not edit by hand.',
    focus,
    lessons: sortObj(lessons),
    talk: Object.fromEntries(talk.map((c) => [c.id, c.band])),
    emails: Object.fromEntries(emails.map((c) => [c.id, c.band])),
    episodes,
    frameworks: Object.keys(readJson(join(hana, 'content', 'shared', 'frameworks.json'))).sort(),
    ladder_features,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const hana = resolve(process.argv[2] ?? join(root, '..', 'hanashishou'));
  if (!existsSync(join(hana, 'content', 'focus'))) {
    console.error(`No Hanashishou checkout at ${hana} (usage: node tools/hanashishou-index.mjs <path to Hanashishou>)`);
    process.exit(1);
  }
  const index = buildIndex(hana);
  writeFileSync(INDEX_PATH, JSON.stringify(index, null, 1) + '\n');
  writeFileSync(SETS_PATH, `{\n${Object.entries(buildSets(hana)).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
  const n = Object.values(index.episodes).reduce((s, e) => s + Object.keys(e).length, 0);
  console.log(`wrote ${INDEX_PATH.replace(root, '')} from ${index.source}: ${n} episodes, ${Object.keys(index.lessons).length} lessons, ${index.frameworks.length} frameworks`);
}
