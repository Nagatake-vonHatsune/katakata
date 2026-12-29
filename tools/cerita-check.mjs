#!/usr/bin/env node
// The checks for the stories (content/cerita/<course>/cNN.json, src/core/cerita.ts), part of `npm run content:check`:
//   - the format (content/schema/cerita.schema.json), and a file name, id, chapter and course that agree;
//   - every word is taught by the story's chapter or an earlier one: Malay through the stage checker with every finding blocking, the other
//     courses through their words gate and structure rules (tools/course-check.mjs);
//   - Japanese has its readings and tile cuts; the meanings are in the two other languages;
//   - three questions or more, each with three different answers or more; a question with no text of its own has a meaning.
// `node tools/cerita-check.mjs` runs it alone.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { STAGE3_FROM } from './affix-guard.mjs';
import { gateFor, loadCourse, ROOT, ruleHits } from './course-check.mjs';
import { bareKanji } from './ja-reader.mjs';
import { Checker } from './stage-rules.mjs';

const LANGS = ['ms', 'en', 'ja'];
/** Words Sam has dropped or ruled out (11 Dec 2026): «set», «lupakan», «fon»; no Arabic greeting in class material. */
const BANNED = /\b(?:set|lupakan|fon|assalamualaikum)\b/i;
const JA = /[\u3040-\u30ff\u4e00-\u9fff]|^[0-9,.\s]+$/;

export function loadStories(root = ROOT) {
  return LANGS.flatMap((lang) => {
    const d = join(root, 'content', 'cerita', lang);
    return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.json')).sort().map((f) => ({ file: `content/cerita/${lang}/${f}`, dir: lang, name: f.slice(0, -5), story: JSON.parse(readFileSync(join(d, f), 'utf8')) })) : [];
  });
}

/** Every text of a story in the language being learnt, with where it is. A speaker is a name or a role, not checked. */
export function storyTexts(s) {
  return [
    { at: 'title', x: s.title },
    ...s.parts.flatMap((p, i) => p.lines.map((x, j) => ({ at: `scene ${i + 1} line ${j + 1}`, x }))),
    ...s.questions.flatMap((q, i) => [{ at: `question ${i + 1}`, x: q.q }, ...q.options.map((x, j) => ({ at: `question ${i + 1} answer ${j + 1}`, x }))]),
  ];
}

/** The problems of Malay texts, each at its own chapter: the stage checker, every finding blocking. From chapter 19 on the ⚡ words of the
 *  chapters before count as taught, as in those chapters' own drills and teacher pages (tools/ms-course-check.mjs). */
export function malayProblems(texts) {
  const r = new Checker().inspect(texts.map((t) => ({ unit: 'cerita', chapter: t.chapter, source: t.at, text: t.text, kind: 'model', extension: t.chapter >= STAGE3_FROM })));
  return [
    ...Object.values(r.violations).map((v) => `${v.evidence[0]?.source ?? ''} ${v.check}: «${v.term}» in «${v.evidence[0]?.text}»: ${v.reasons.join(' ')}`),
    ...Object.values(r.ledger_gaps).map((v) => `${v.evidence[0]?.source ?? ''} «${v.term}» in «${v.evidence[0]?.text}» has no row on the word sheet`),
  ];
}

export function checkStories(root = ROOT, stories = loadStories(root)) {
  const errors = [];
  const ok = new Ajv({ allErrors: true }).compile(JSON.parse(readFileSync(join(root, 'content', 'schema', 'cerita.schema.json'), 'utf8')));
  const good = [];
  for (const x of stories) {
    if (ok(x.story)) good.push(x);
    else errors.push(...ok.errors.map((e) => `${x.file}: schema ${e.instancePath || '/'} ${e.message}`));
  }
  const titles = new Set();
  const malay = [];
  const gates = new Map();
  for (const { file, dir, name, story: s } of good) {
    if (s.lang !== dir || s.id !== name || Number(s.id.slice(1, 3)) !== s.chapter) errors.push(`${file}: lang, id, chapter and file name do not agree`);
    const title = `${s.lang}|${s.title.text}`;
    if (titles.has(title)) errors.push(`${file}: another story has the title «${s.title.text}»`);
    titles.add(title);
    s.questions.forEach((q, i) => {
      if (q.answer >= q.options.length) errors.push(`${file}: question ${i + 1} has no answer ${q.answer}`);
      const shown = q.options.map((o) => o.text || o.meaning.en || o.meaning.ms);
      if (new Set(shown).size !== shown.length) errors.push(`${file}: question ${i + 1} has the same answer twice`);
    });
    // «He wrote: "…"» is one sentence, not a speaker with a line
    for (const [i, part] of s.parts.entries()) for (const [j, l] of part.lines.entries()) if (l.who && (/[“”"«».!?]/.test(l.who) || /^\p{Ll}/u.test(l.text))) errors.push(`${file}: scene ${i + 1} line ${j + 1}: «${l.who}» is part of the sentence, not a speaker`);
    const others = LANGS.filter((l) => l !== s.lang);
    for (const { at, x } of storyTexts(s)) {
      if (others.some((l) => !x.meaning[l])) errors.push(`${file}: ${at} needs a meaning in ${others.join(' and ')}`);
      if (x.meaning.ja && !JA.test(x.meaning.ja)) errors.push(`${file}: ${at}: «${x.meaning.ja}» is not Japanese`);
      if (!x.text) {
        if (!at.startsWith('question')) errors.push(`${file}: ${at} is empty`);
        continue;
      }
      if (s.lang === 'ms') {
        if (BANNED.test(x.text)) errors.push(`${file}: ${at} «${x.text}» uses a dropped word`);
        malay.push({ at: `${file}: ${at}`, chapter: s.chapter, text: x.text });
        continue;
      }
      if (!gates.has(s.lang)) {
        const c = loadCourse(s.lang, root);
        gates.set(s.lang, { rules: c.rules, gate: gateFor(c.rules, c.packs.slice().sort((a, b) => a.chapter - b.chapter)) });
      }
      const { rules, gate } = gates.get(s.lang);
      if (rules.reader === 'ja') {
        const bare = bareKanji(x.text);
        if (bare.length) errors.push(`${file}: ${at} «${x.text}»: ${bare.join('')} has no reading`);
        else if (gate.cut(x.text) !== x.text) errors.push(`${file}: ${at} «${x.text}»: the tiles are cut as «${gate.cut(x.text)}»`);
      }
      for (const h of ruleHits(rules, x.text, s.chapter)) errors.push(`${file}: ${at} «${x.text}»: ${h.id}, ${h.why}`);
      const miss = [...new Set(gate.unknown(x.text, s.chapter))];
      if (miss.length) errors.push(`${file}: ${at} «${x.text}» uses ${miss.map((w) => `«${w}»`).join(', ')}, not taught by chapter ${s.chapter}`);
    }
  }
  if (malay.length) errors.push(...malayProblems(malay));
  return { errors, counts: Object.fromEntries(LANGS.map((l) => [l, stories.filter((x) => x.dir === l).length])) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { errors, counts } = checkStories();
  console.log(`stories: ${Object.entries(counts).map(([l, n]) => `${l} ${n}`).join(', ')}, ${errors.length} problem(s)`);
  for (const e of errors) console.log(`  ✗ ${e}`);
  if (errors.length) process.exit(1);
}
